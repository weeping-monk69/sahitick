import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import {
  calculateDiscountedPricePaise,
  PLAN_PRICING_PAISE,
  type PaidPlanTier,
} from '@/lib/accessControl';
import { validateCouponServerSide } from '@/lib/couponValidation';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
  isSupabaseServerConfigured,
} from '@/lib/supabaseServer';
import type { Profile } from '@/types/diagnostic';

const CreateOrderSchema = z.object({
  planTier: z.enum(['GS_PRO', 'COMPLETE_PRO']),
  couponCode: z.string().trim().max(64).optional().nullable(),
});

function extractRazorpayErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const maybeObj = err as {
      error?: { description?: unknown; reason?: unknown };
      message?: unknown;
    };
    if (
      typeof maybeObj.error?.description === 'string' &&
      maybeObj.error.description.trim()
    ) {
      return maybeObj.error.description.trim();
    }
    if (typeof maybeObj.message === 'string' && maybeObj.message.trim()) {
      return maybeObj.message.trim();
    }
  }
  return 'Failed to create Razorpay order.';
}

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

    if (!isSupabaseServerConfigured() || !admin) {
      return NextResponse.json(
        {
          code: 'BILLING_NOT_CONFIGURED',
          error:
            'Live checkout requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env.local.',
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
          error: 'Please sign in before upgrading to SahiTick Pro.',
        },
        { status: 401 }
      );
    }

    // 2b. Guarantee public.profiles row exists via service_role before creating payment order
    let effectiveProfile: Profile | null = profile;
    if (!effectiveProfile) {
      const { data: existingAdminProfile, error: lookupProfileErr } = await admin
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (lookupProfileErr) {
        console.error(
          '[payments/create-order] Failed to query user profile via admin:',
          lookupProfileErr
        );
      }

      if (existingAdminProfile) {
        effectiveProfile = existingAdminProfile as Profile;
      } else {
        const metaName =
          typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : typeof user.user_metadata?.name === 'string'
              ? user.user_metadata.name
              : null;

        const { error: upsertProfileErr } = await admin.from('profiles').upsert(
          {
            id: user.id,
            email: user.email ?? '',
            full_name: metaName,
            plan_tier: 'FREE',
            is_pro: false,
          },
          { onConflict: 'id', ignoreDuplicates: true }
        );

        if (upsertProfileErr) {
          console.error(
            '[payments/create-order] Failed to upsert missing profile row:',
            upsertProfileErr
          );
          return NextResponse.json(
            {
              error:
                'Could not initialize your account profile for billing. Please try signing out and back in.',
            },
            { status: 500 }
          );
        }

        const { data: reloadedProfile } = await admin
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        effectiveProfile = (reloadedProfile as Profile | null) ?? null;
      }
    }

    // Prevent redundant purchase of already-owned or lower tier
    if (effectiveProfile?.is_pro) {
      if (effectiveProfile.plan_tier === 'COMPLETE_PRO') {
        return NextResponse.json(
          {
            code: 'ALREADY_SUBSCRIBED',
            error:
              'You already have the Complete Prelims Pass (GS-1 + CSAT + Full-Season CA) active on your account.',
          },
          { status: 409 }
        );
      }
      if (effectiveProfile.plan_tier === 'GS_PRO' && planTier === 'GS_PRO') {
        return NextResponse.json(
          {
            code: 'ALREADY_SUBSCRIBED',
            error: 'You already have the GS-1 Foundation Pass active.',
          },
          { status: 409 }
        );
      }
    }

    // 3. Authoritative server-side pricing & coupon validation (never trust client price)
    let validCouponCode: string | null = null;
    let discountPercent = 0;

    if (rawCoupon) {
      const couponCheck = await validateCouponServerSide({
        admin,
        rawCode: rawCoupon,
        planTier,
        userId: user.id,
      });

      if (!couponCheck.valid || !couponCheck.code) {
        return NextResponse.json(
          {
            error:
              couponCheck.error ??
              `Coupon "${rawCoupon}" is invalid, inactive, or exhausted.`,
          },
          { status: couponCheck.statusCode }
        );
      }

      validCouponCode = couponCheck.code;
      discountPercent = couponCheck.discountPercent ?? 0;
    }

    const baseAmountPaise = PLAN_PRICING_PAISE[planTier];
    const { finalPaise: amountPaise } = calculateDiscountedPricePaise(
      planTier,
      discountPercent
    );

    // 3b. If 100% discount coupon yields ₹0, route to server-verified Free Bypass (never call Razorpay with ₹0)
    if (amountPaise === 0 && validCouponCode) {
      return NextResponse.json({
        freeBypassRequired: true,
        code: 'FREE_BYPASS_REQUIRED',
        planTier,
        couponCode: validCouponCode,
        discountPercent: 100,
        originalAmountPaise: baseAmountPaise,
        amount: 0,
      });
    }

    if (!razorpayKeyId || !razorpayKeySecret) {
      return NextResponse.json(
        {
          code: 'BILLING_NOT_CONFIGURED',
          error:
            'Live Razorpay checkout requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.',
        },
        { status: 503 }
      );
    }

    // 4. Create Razorpay Order via official Node SDK
    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    const receipt = `st_${planTier.toLowerCase()}_${Date.now().toString(36)}`.slice(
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
      userName: effectiveProfile?.full_name ?? '',
    });
  } catch (err) {
    console.error('[payments/create-order] Checkout order creation failed:', err);
    const message = extractRazorpayErrorMessage(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
