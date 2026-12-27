import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PLAN_PRICING_PAISE, type PaidPlanTier } from '@/lib/accessControl';
import { validateCouponServerSide } from '@/lib/couponValidation';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
  isSupabaseServerConfigured,
} from '@/lib/supabaseServer';

const RedeemFreeSchema = z.object({
  planTier: z.enum(['GS_PRO', 'COMPLETE_PRO']),
  couponCode: z.string().trim().min(1, 'Coupon code is required').max(64),
});

interface AtomicRedeemRpcResponse {
  ok?: boolean;
  status?: number;
  error?: string;
  planTier?: PaidPlanTier;
  orderId?: string;
  paymentId?: string;
  couponCode?: string;
}

/**
 * Server-Verified 100% Free Coupon Bypass.
 * Atomically logs `coupon_redemptions` + zero-paise `payments` row, increments
 * `coupons.used_count`, and activates the user's paid entitlement immediately
 * without opening Razorpay.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RedeemFreeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          activated: false,
          error:
            parsed.error.issues[0]?.message ??
            'Invalid free-pass redemption payload.',
        },
        { status: 400 }
      );
    }

    const planTier: PaidPlanTier = parsed.data.planTier;
    const rawCode = parsed.data.couponCode.trim().toUpperCase();

    const admin = createSupabaseAdminClient();
    if (!isSupabaseServerConfigured() || !admin) {
      return NextResponse.json(
        {
          activated: false,
          code: 'BILLING_NOT_CONFIGURED',
          error:
            'Supabase service-role credentials are required for server-verified free coupon activation.',
        },
        { status: 503 }
      );
    }

    const { user, profile } = await getServerAuthContext();
    if (!user) {
      return NextResponse.json(
        {
          activated: false,
          code: 'AUTH_REQUIRED',
          error: 'Please sign in before redeeming a 100% free pass coupon.',
        },
        { status: 401 }
      );
    }

    // Re-validate coupon strictly on server before attempting atomic redemption
    const validation = await validateCouponServerSide({
      admin,
      rawCode,
      planTier,
      userId: user.id,
    });

    if (!validation.valid || !validation.code) {
      return NextResponse.json(
        {
          activated: false,
          error: validation.error ?? 'Coupon is not valid.',
        },
        { status: validation.statusCode }
      );
    }

    if (!validation.isFreeBypass || (validation.discountPercent ?? 0) < 100) {
      return NextResponse.json(
        {
          activated: false,
          error: `Coupon "${validation.code}" is a ${validation.discountPercent ?? 0}% discount and requires standard checkout.`,
        },
        { status: 400 }
      );
    }

    const originalAmountPaise = PLAN_PRICING_PAISE[planTier];
    const metaName =
      profile?.full_name ??
      (typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === 'string'
          ? user.user_metadata.name
          : null);

    // 1. Primary path: atomic PostgreSQL RPC (`redeem_free_coupon_atomic`) with FOR UPDATE row locks
    const { data: rpcData, error: rpcError } = await admin.rpc(
      'redeem_free_coupon_atomic',
      {
        p_user_id: user.id,
        p_coupon_code: validation.code,
        p_plan_tier: planTier,
        p_original_amount_paise: originalAmountPaise,
        p_user_email: user.email ?? '',
        p_user_full_name: metaName,
      }
    );

    if (!rpcError && rpcData && typeof rpcData === 'object') {
      const res = rpcData as AtomicRedeemRpcResponse;
      if (!res.ok) {
        return NextResponse.json(
          {
            activated: false,
            error: res.error ?? 'Could not redeem free pass coupon.',
          },
          { status: res.status ?? 400 }
        );
      }

      return NextResponse.json({
        activated: true,
        freeBypass: true,
        planTier: res.planTier ?? planTier,
        orderId: res.orderId ?? `free_coupon_${validation.code}`,
        paymentId: res.paymentId ?? `free_bypass_${validation.code}`,
        couponCode: res.couponCode ?? validation.code,
        isPro: true,
      });
    }

    // 2. Fallback path if migration RPC is not installed yet (still enforces unique coupon_redemptions)
    const isMissingRpc =
      rpcError &&
      (rpcError.code === '42883' ||
        rpcError.code === 'PGRST202' ||
        rpcError.message.includes('redeem_free_coupon_atomic'));

    if (rpcError && !isMissingRpc) {
      return NextResponse.json(
        {
          activated: false,
          error: `Coupon redemption failed: ${rpcError.message}`,
        },
        { status: 500 }
      );
    }

    // Ensure profile row exists
    await admin.from('profiles').upsert(
      {
        id: user.id,
        email: user.email ?? '',
        full_name: metaName,
        plan_tier: 'FREE',
        is_pro: false,
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );

    const { data: currentProfile } = await admin
      .from('profiles')
      .select('plan_tier, is_pro')
      .eq('id', user.id)
      .maybeSingle();

    if (currentProfile?.plan_tier === 'COMPLETE_PRO') {
      return NextResponse.json(
        {
          activated: false,
          error: 'You already have the Complete Prelims Pass active.',
        },
        { status: 409 }
      );
    }

    if (currentProfile?.plan_tier === 'GS_PRO' && planTier === 'GS_PRO') {
      return NextResponse.json(
        {
          activated: false,
          error: 'You already have the GS-1 Foundation Pass active.',
        },
        { status: 409 }
      );
    }

    const syntheticOrderId = `free_coupon_${crypto.randomBytes(12).toString('hex')}`;
    const syntheticPaymentId = `free_bypass_${validation.code}`;

    const { data: insertedPayment, error: payErr } = await admin
      .from('payments')
      .insert({
        user_id: user.id,
        razorpay_order_id: syntheticOrderId,
        razorpay_payment_id: syntheticPaymentId,
        plan_tier: planTier,
        amount_paise: 0,
        coupon_code: validation.code,
        status: 'PAID',
      })
      .select('id')
      .single();

    if (payErr) {
      return NextResponse.json(
        {
          activated: false,
          error: `Failed to record free pass ledger: ${payErr.message}`,
        },
        { status: 500 }
      );
    }

    // Insert into coupon_redemptions (unique constraint guards double redemption)
    const { error: redemptionInsertErr } = await admin
      .from('coupon_redemptions')
      .insert({
        coupon_code: validation.code,
        user_id: user.id,
        plan_tier: planTier,
        discount_percent: 100,
        original_amount_paise: originalAmountPaise,
        final_amount_paise: 0,
        payment_id: insertedPayment?.id ?? null,
        is_free_bypass: true,
      });

    if (
      redemptionInsertErr &&
      redemptionInsertErr.code === '23505'
    ) {
      return NextResponse.json(
        {
          activated: false,
          error: `You have already redeemed coupon "${validation.code}" on this account.`,
        },
        { status: 409 }
      );
    }

    const currentUsed = Math.max(0, Number(validation.coupon?.used_count) || 0);
    await admin
      .from('coupons')
      .update({ used_count: currentUsed + 1 })
      .eq('code', validation.code);

    const { error: profErr } = await admin
      .from('profiles')
      .update({
        is_pro: true,
        plan_tier: planTier,
      })
      .eq('id', user.id);

    if (profErr) {
      return NextResponse.json(
        {
          activated: false,
          error: `Coupon redeemed, but failed to activate profile pass: ${profErr.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      activated: true,
      freeBypass: true,
      planTier,
      orderId: syntheticOrderId,
      paymentId: syntheticPaymentId,
      couponCode: validation.code,
      isPro: true,
    });
  } catch {
    return NextResponse.json(
      { activated: false, error: 'Malformed free-pass redemption payload.' },
      { status: 400 }
    );
  }
}
