import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SEED_COUPONS } from '@/data/seed_data';
import {
  calculateDiscountedPricePaise,
  type PaidPlanTier,
} from '@/lib/accessControl';
import { createSupabaseAdminClient } from '@/lib/supabaseServer';
import type { Coupon } from '@/types/diagnostic';

const ValidateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required').max(64),
  planTier: z.enum(['GS_PRO', 'COMPLETE_PRO']).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ValidateCouponSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          valid: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid coupon payload.',
        },
        { status: 400 }
      );
    }

    const normalizedCode = parsed.data.code.toUpperCase();
    const requestedTier: PaidPlanTier = parsed.data.planTier ?? 'COMPLETE_PRO';

    let matchedCoupon: Coupon | null = null;
    let source: 'supabase' | 'local_demo' = 'local_demo';

    const admin = createSupabaseAdminClient();
    if (admin) {
      source = 'supabase';
      const { data, error } = await admin
        .from('coupons')
        .select('code, discount_percent, max_uses, used_count, active')
        .eq('code', normalizedCode)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          {
            valid: false,
            error: 'Unable to validate coupon right now. Please try again.',
          },
          { status: 500 }
        );
      }

      if (data) {
        matchedCoupon = data as Coupon;
      }
    } else {
      // Local Demo Mode fallback (when Supabase env vars are absent)
      matchedCoupon =
        SEED_COUPONS.find((c) => c.code.toUpperCase() === normalizedCode) ??
        null;
    }

    if (!matchedCoupon) {
      return NextResponse.json(
        {
          valid: false,
          error: `Coupon "${normalizedCode}" was not found. Try EARLY100 for 20% off.`,
        },
        { status: 404 }
      );
    }

    if (!matchedCoupon.active) {
      return NextResponse.json(
        {
          valid: false,
          error: `Coupon "${normalizedCode}" is no longer active.`,
        },
        { status: 400 }
      );
    }

    if (matchedCoupon.used_count >= matchedCoupon.max_uses) {
      return NextResponse.json(
        {
          valid: false,
          error: `Coupon "${normalizedCode}" has reached its redemption limit.`,
        },
        { status: 400 }
      );
    }

    const gsPricing = calculateDiscountedPricePaise(
      'GS_PRO',
      matchedCoupon.discount_percent
    );
    const completePricing = calculateDiscountedPricePaise(
      'COMPLETE_PRO',
      matchedCoupon.discount_percent
    );
    const selectedPricing =
      requestedTier === 'GS_PRO' ? gsPricing : completePricing;

    return NextResponse.json({
      valid: true,
      source,
      code: matchedCoupon.code,
      discountPercent: matchedCoupon.discount_percent,
      planTier: requestedTier,
      originalAmountPaise: selectedPricing.originalPaise,
      discountPaise: selectedPricing.discountPaise,
      discountedPricePaise: selectedPricing.finalPaise,
      finalAmountPaise: selectedPricing.finalPaise,
      pricesByPlan: {
        GS_PRO: gsPricing,
        COMPLETE_PRO: completePricing,
      },
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: 'Malformed JSON request body.' },
      { status: 400 }
    );
  }
}
