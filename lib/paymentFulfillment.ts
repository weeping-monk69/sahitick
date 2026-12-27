import crypto from 'crypto';
import { PLAN_PRICING_PAISE, type PaidPlanTier } from '@/lib/accessControl';
import { createSupabaseAdminClient } from '@/lib/supabaseServer';
import type { Payment } from '@/types/diagnostic';

/**
 * Constant-time HMAC-SHA256 signature verification using `crypto.timingSafeEqual`.
 * Used by both `/api/payments/verify` (order_id|payment_id + RAZORPAY_KEY_SECRET)
 * and `/api/payments/webhook` (raw request body + RAZORPAY_WEBHOOK_SECRET).
 */
export function verifyHmacSha256Signature(params: {
  payload: string;
  receivedSignature: string;
  secret: string;
}): boolean {
  const { payload, receivedSignature, secret } = params;
  if (!secret || !receivedSignature) return false;

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(receivedSignature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export interface FulfillPaymentResult {
  ok: boolean;
  alreadyPaid?: boolean;
  planTier?: PaidPlanTier;
  userId?: string;
  orderId?: string;
  paymentId?: string;
  error?: string;
  statusCode?: number;
}

/**
 * Idempotently fulfills a Razorpay-verified payment using Supabase service-role:
 * 1. Atomically transitions `payments.status` from `CREATED` -> `PAID`.
 * 2. Increments `coupons.used_count` exactly once (guarded by atomic transition).
 * 3. Updates `profiles.is_pro = true` and `profiles.plan_tier` (never downgrading `COMPLETE_PRO`).
 */
export async function fulfillVerifiedPayment(params: {
  orderId: string;
  paymentId: string;
  expectedUserId?: string;
}): Promise<FulfillPaymentResult> {
  const { orderId, paymentId, expectedUserId } = params;
  const admin = createSupabaseAdminClient();

  if (!admin) {
    return {
      ok: false,
      error: 'Supabase service-role client is not configured on the server.',
      statusCode: 503,
    };
  }

  // 1. Load canonical payment record created by /api/payments/create-order
  const { data: existingRow, error: lookupError } = await admin
    .from('payments')
    .select('*')
    .eq('razorpay_order_id', orderId)
    .maybeSingle();

  if (lookupError || !existingRow) {
    return {
      ok: false,
      error: 'Payment order record not found.',
      statusCode: 404,
    };
  }

  const payment = existingRow as Payment;

  if (expectedUserId && payment.user_id !== expectedUserId) {
    return {
      ok: false,
      error: 'Payment order does not belong to the authenticated user.',
      statusCode: 403,
    };
  }

  // 2. Atomic transition CREATED -> PAID to prevent race-condition double counting
  //    when both browser verify callback and Razorpay webhook fire simultaneously.
  const { data: transitionedRow, error: transitionError } = await admin
    .from('payments')
    .update({
      status: 'PAID',
      razorpay_payment_id: paymentId,
    })
    .eq('razorpay_order_id', orderId)
    .eq('status', 'CREATED')
    .select('*')
    .maybeSingle();

  if (transitionError) {
    return {
      ok: false,
      error: `Failed to update payment status: ${transitionError.message}`,
      statusCode: 500,
    };
  }

  const alreadyPaid = !transitionedRow && payment.status === 'PAID';

  // If the order was neither CREATED nor PAID (e.g., FAILED), still allow a genuine
  // captured webhook/verified signature to recover it once.
  if (!transitionedRow && payment.status === 'FAILED') {
    const { error: recoverErr } = await admin
      .from('payments')
      .update({
        status: 'PAID',
        razorpay_payment_id: paymentId,
      })
      .eq('razorpay_order_id', orderId)
      .eq('status', 'FAILED');

    if (recoverErr) {
      return {
        ok: false,
        error: `Failed to recover payment status: ${recoverErr.message}`,
        statusCode: 500,
      };
    }
  }

  // 3. Increment coupon used_count ONLY on first transition to PAID (safe & non-blocking)
  if (!alreadyPaid && payment.coupon_code) {
    try {
      const { data: couponRow, error: couponFetchErr } = await admin
        .from('coupons')
        .select('code, used_count, discount_percent')
        .eq('code', payment.coupon_code)
        .maybeSingle();

      if (couponFetchErr) {
        console.error(
          '[paymentFulfillment] Non-blocking coupon lookup failed:',
          couponFetchErr
        );
      } else if (couponRow) {
        const currentUsed = Math.max(
          0,
          Number(couponRow.used_count ?? 0) || 0
        );
        const { error: couponUpdateErr } = await admin
          .from('coupons')
          .update({ used_count: currentUsed + 1 })
          .eq('code', payment.coupon_code);

        if (couponUpdateErr) {
          console.error(
            '[paymentFulfillment] Non-blocking coupon used_count update failed:',
            couponUpdateErr
          );
        }

        // Also record per-user coupon_redemptions ledger row (non-blocking if table not yet migrated)
        await admin.from('coupon_redemptions').upsert(
          {
            coupon_code: payment.coupon_code,
            user_id: payment.user_id,
            plan_tier: payment.plan_tier,
            discount_percent: Number(couponRow.discount_percent ?? 1) || 1,
            original_amount_paise: PLAN_PRICING_PAISE[payment.plan_tier],
            final_amount_paise: payment.amount_paise,
            payment_id: payment.id,
            is_free_bypass: payment.amount_paise === 0,
          },
          { onConflict: 'coupon_code,user_id', ignoreDuplicates: true }
        );
      }
    } catch (couponErr) {
      console.error(
        '[paymentFulfillment] Non-blocking coupon increment exception:',
        couponErr
      );
    }
  }

  // 4. Upgrade profile entitlements via service-role (bypassing non-admin trigger/RLS)
  const { data: currentProfile } = await admin
    .from('profiles')
    .select('plan_tier, is_pro')
    .eq('id', payment.user_id)
    .maybeSingle();

  const resolvedTier: PaidPlanTier =
    currentProfile?.plan_tier === 'COMPLETE_PRO'
      ? 'COMPLETE_PRO'
      : payment.plan_tier;

  const { error: profileError } = await admin
    .from('profiles')
    .update({
      is_pro: true,
      plan_tier: resolvedTier,
    })
    .eq('id', payment.user_id);

  if (profileError) {
    return {
      ok: false,
      error: `Payment recorded, but failed to update profile entitlement: ${profileError.message}`,
      statusCode: 500,
    };
  }

  return {
    ok: true,
    alreadyPaid,
    planTier: resolvedTier,
    userId: payment.user_id,
    orderId,
    paymentId,
  };
}

export async function markPaymentFailedIfCreated(params: {
  orderId: string;
  paymentId?: string | null;
  expectedUserId?: string;
}): Promise<void> {
  const admin = createSupabaseAdminClient();
  if (!admin) return;

  let query = admin
    .from('payments')
    .update({
      status: 'FAILED',
      ...(params.paymentId ? { razorpay_payment_id: params.paymentId } : {}),
    })
    .eq('razorpay_order_id', params.orderId)
    .eq('status', 'CREATED');

  if (params.expectedUserId) {
    query = query.eq('user_id', params.expectedUserId);
  }

  await query;
}
