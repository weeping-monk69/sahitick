import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { PaidPlanTier } from '@/lib/accessControl';
import { validateCouponServerSide } from '@/lib/couponValidation';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
} from '@/lib/supabaseServer';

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

    const requestedTier: PaidPlanTier = parsed.data.planTier ?? 'COMPLETE_PRO';
    const admin = createSupabaseAdminClient();
    const { user } = await getServerAuthContext();

    const result = await validateCouponServerSide({
      admin,
      rawCode: parsed.data.code,
      planTier: requestedTier,
      userId: user?.id ?? null,
    });

    if (!result.valid || !result.pricesByPlan || !result.code) {
      return NextResponse.json(
        {
          valid: false,
          error: result.error ?? 'Coupon code is not valid.',
          eligiblePlans: result.eligiblePlans,
        },
        { status: result.statusCode }
      );
    }

    const selectedPricing = result.pricesByPlan[requestedTier];

    return NextResponse.json({
      valid: true,
      source: result.source,
      code: result.code,
      discountPercent: result.discountPercent,
      planTier: requestedTier,
      isFreeBypass: selectedPricing.isFreeBypass,
      eligiblePlans: result.eligiblePlans,
      expiresAt: result.expiresAt,
      remainingUses: result.remainingUses,
      originalAmountPaise: selectedPricing.originalPaise,
      discountPaise: selectedPricing.discountPaise,
      discountedPricePaise: selectedPricing.finalPaise,
      finalAmountPaise: selectedPricing.finalPaise,
      pricesByPlan: result.pricesByPlan,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: 'Malformed JSON request body.' },
      { status: 400 }
    );
  }
}
