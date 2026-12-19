import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import {
  calculateDiscountedPricePaise,
  PLAN_PRICING_PAISE,
  type PaidPlanTier,
} from '@/lib/accessControl';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
  isSupabaseServerConfigured,
} from '@/lib/supabaseServer';
import type { Coupon } from '@/types/diagnostic';

const CreateOrderSchema = z.object({
  planTier: z.enum(['GS_PRO', 'COMPLETE_PRO']),
  couponCode: z.string().trim().max(64).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? 'Invalid plan selection.',
        },
        { status: 400 }
      );
    }

    const planTier: PaidPlanTier = parsed.data.planTier;
    const rawCoupon = parsed.data.couponCode?.trim().toUpperCase() || null;

    // 1. Verify server billing configuration
    const razorpayKeyId =
      process.env.RAZORPAY_KEY_ID?.trim() ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
      '';
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    const admin = createSupabaseAdminClient();

    if (
      !isSupabaseServerConfigured() ||
      !admin ||
      !razorpayKeyId ||
      !razorpayKeySecret
    ) {
      return NextResponse.json(
        {
          code: 'BILLING_NOT_CONFIGURED',
          error:
            'Live Razorpay checkout requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_ID, and RAZORPAY_KEY_SECRET in .env.local.',
        },
        { status: 503 }
      );
    }

    // 2. Verify authenticated Supabase user from SSR cookies
    const { user, profile } = await getServerAuthContext();
    if (!user) {
      return NextResponse.json(
        {
          code: 'AUTH_REQUIRED',
          error: 'Please sign in before upgrading to PrelimsAudit Pro.',
        },
        { status: 401 }
      );
    }

    // Prevent redundant purchase of already-owned or lower tier
    if (profile?.is_pro) {
      if (profile.plan_tier === 'COMPLETE_PRO') {
        return NextResponse.json(
          {
            code: 'ALREADY_SUBSCRIBED',
            error:
              'You already have the Complete GS-1 + CSAT Pro pass active on your account.',
          },
          { status: 409 }
        );
      }
      if (profile.plan_tier === 'GS_PRO' && planTier === 'GS_PRO') {
        return NextResponse.json(
          {
            code: 'ALREADY_SUBSCRIBED',
            error: 'You already have the GS-1 Prelims Pro pass active.',
          },
          { status: 409 }
        );
      }
    }

    // 3. Authoritative server-side pricing & coupon validation
    let validCouponCode: string | null = null;
    let discountPercent = 0;

    if (rawCoupon) {
      const { data: couponRow, error: couponErr } = await admin
        .from('coupons')
        .select('code, discount_percent, max_uses, used_count, active')
        .eq('code', rawCoupon)
        .maybeSingle();

      if (couponErr) {
        return NextResponse.json(
          { error: 'Unable to validate coupon code on server.' },
          { status: 500 }
        );
      }

      const coupon = couponRow as Coupon | null;
      if (!coupon || !coupon.active || coupon.used_count >= coupon.max_uses) {
        return NextResponse.json(
          { error: `Coupon "${rawCoupon}" is invalid, inactive, or exhausted.` },
          { status: 400 }
        );
      }

      validCouponCode = coupon.code;
      discountPercent = coupon.discount_percent;
    }

    const baseAmountPaise = PLAN_PRICING_PAISE[planTier];
    const { finalPaise: amountPaise } = calculateDiscountedPricePaise(
      planTier,
      discountPercent
    );

    // 4. Create Razorpay Order via official Node SDK
    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    const receipt = `pa_${planTier.toLowerCase()}_${Date.now().toString(36)}`.slice(
      0,
      40
    );

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        user_id: user.id,
        plan_tier: planTier,
        coupon_code: validCouponCode ?? '',
        original_amount_paise: String(baseAmountPaise),
      },
    });

    // 5. Record canonical CREATED row in public.payments via service-role
    const { error: insertErr } = await admin.from('payments').insert({
      user_id: user.id,
      razorpay_order_id: order.id,
      plan_tier: planTier,
      amount_paise: amountPaise,
      coupon_code: validCouponCode,
      status: 'CREATED',
    });

    if (insertErr) {
      return NextResponse.json(
        {
          error: `Order created with gateway, but failed to persist payment ledger: ${insertErr.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount: amountPaise,
      currency: order.currency ?? 'INR',
      keyId: razorpayKeyId,
      planTier,
      couponCode: validCouponCode,
      discountPercent,
      originalAmountPaise: baseAmountPaise,
      userEmail: user.email ?? '',
      userName: profile?.full_name ?? '',
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create Razorpay order.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
