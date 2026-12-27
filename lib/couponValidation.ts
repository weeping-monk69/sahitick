import type { SupabaseClient } from '@supabase/supabase-js';
import { SEED_COUPONS } from '@/data/seed_data';
import {
  calculateDiscountedPricePaise,
  type PaidPlanTier,
} from '@/lib/accessControl';
import type { Coupon } from '@/types/diagnostic';

export interface ServerCouponRecord extends Coupon {
  expires_at?: string | null;
  max_redemptions?: number | null;
  eligible_plans?: PaidPlanTier[] | null;
  description?: string | null;
}

export interface CouponValidationResult {
  valid: boolean;
  statusCode: number;
  source: 'supabase' | 'local_demo';
  error?: string;
  coupon?: ServerCouponRecord;
  code?: string;
  discountPercent?: number;
  planTier?: PaidPlanTier;
  isFreeBypass?: boolean;
  eligiblePlans?: PaidPlanTier[];
  expiresAt?: string | null;
  remainingUses?: number;
  pricesByPlan?: Record<
    PaidPlanTier,
    {
      originalPaise: number;
      discountPaise: number;
      finalPaise: number;
      isFreeBypass: boolean;
    }
  >;
}

const DEFAULT_ELIGIBLE_PLANS: PaidPlanTier[] = ['GS_PRO', 'COMPLETE_PRO'];

function resolveEligiblePlans(
  raw: string[] | null | undefined
): PaidPlanTier[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...DEFAULT_ELIGIBLE_PLANS];
  }
  const valid = raw.filter(
    (p): p is PaidPlanTier => p === 'GS_PRO' || p === 'COMPLETE_PRO'
  );
  return valid.length > 0 ? valid : [...DEFAULT_ELIGIBLE_PLANS];
}

function getEffectiveRedemptionCap(coupon: ServerCouponRecord): number {
  const maxUses =
    typeof coupon.max_uses === 'number' && coupon.max_uses > 0
      ? coupon.max_uses
      : 0;
  const maxRedemptions =
    typeof coupon.max_redemptions === 'number' && coupon.max_redemptions > 0
      ? coupon.max_redemptions
      : maxUses;
  if (maxUses > 0 && maxRedemptions > 0) {
    return Math.min(maxUses, maxRedemptions);
  }
  return Math.max(maxUses, maxRedemptions);
}

/**
 * Authoritative server-side coupon validation checking:
 * 1. Existence & active flag
 * 2. Expiry timestamp (`expires_at`)
 * 3. Redemption cap (`max_redemptions` / `max_uses`)
 * 4. Plan eligibility (`GS_PRO` ₹399 / `COMPLETE_PRO` ₹699)
 * 5. Per-user single-use check against `public.coupon_redemptions`
 */
export async function validateCouponServerSide(params: {
  admin: SupabaseClient | null;
  rawCode: string;
  planTier: PaidPlanTier;
  userId?: string | null;
}): Promise<CouponValidationResult> {
  const normalizedCode = params.rawCode.trim().toUpperCase();
  const { admin, planTier, userId } = params;

  if (!normalizedCode) {
    return {
      valid: false,
      statusCode: 400,
      source: admin ? 'supabase' : 'local_demo',
      error: 'Coupon code is required.',
    };
  }

  let matchedCoupon: ServerCouponRecord | null = null;
  const source: 'supabase' | 'local_demo' = admin ? 'supabase' : 'local_demo';

  if (admin) {
    // Query extended columns first; fall back cleanly to legacy columns if migration 01 is not applied yet
    const extendedQuery = await admin
      .from('coupons')
      .select(
        'code, discount_percent, max_uses, max_redemptions, used_count, active, expires_at, eligible_plans, description'
      )
      .eq('code', normalizedCode)
      .maybeSingle();

    if (extendedQuery.error) {
      const isMissingCol =
        extendedQuery.error.code === '42703' ||
        extendedQuery.error.message.includes('column');
      if (!isMissingCol) {
        return {
          valid: false,
          statusCode: 500,
          source,
          error: 'Unable to validate coupon right now. Please try again.',
        };
      }

      const legacyQuery = await admin
        .from('coupons')
        .select('code, discount_percent, max_uses, used_count, active')
        .eq('code', normalizedCode)
        .maybeSingle();

      if (legacyQuery.error) {
        return {
          valid: false,
          statusCode: 500,
          source,
          error: 'Unable to validate coupon right now. Please try again.',
        };
      }
      matchedCoupon = (legacyQuery.data as ServerCouponRecord | null) ?? null;
    } else {
      matchedCoupon = (extendedQuery.data as ServerCouponRecord | null) ?? null;
    }
  } else {
    matchedCoupon =
      (SEED_COUPONS.find(
        (c) => c.code.toUpperCase() === normalizedCode
      ) as ServerCouponRecord | undefined) ?? null;
  }

  if (!matchedCoupon) {
    return {
      valid: false,
      statusCode: 404,
      source,
      error: `Coupon "${normalizedCode}" is invalid or was not found.`,
    };
  }

  if (!matchedCoupon.active) {
    return {
      valid: false,
      statusCode: 400,
      source,
      error: `Coupon "${normalizedCode}" is no longer active.`,
    };
  }

  if (matchedCoupon.expires_at) {
    const expiresMs = Date.parse(matchedCoupon.expires_at);
    if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
      return {
        valid: false,
        statusCode: 400,
        source,
        error: `Coupon "${normalizedCode}" has expired.`,
      };
    }
  }

  const cap = getEffectiveRedemptionCap(matchedCoupon);
  const usedCount = Math.max(0, Number(matchedCoupon.used_count) || 0);
  if (cap > 0 && usedCount >= cap) {
    return {
      valid: false,
      statusCode: 400,
      source,
      error: `Coupon "${normalizedCode}" has reached its redemption limit.`,
    };
  }

  const eligiblePlans = resolveEligiblePlans(matchedCoupon.eligible_plans);
  if (!eligiblePlans.includes(planTier)) {
    const eligibleNames = eligiblePlans
      .map((p) => (p === 'GS_PRO' ? 'GS-1 Foundation (₹399)' : 'Complete Prelims Pass (₹699)'))
      .join(' or ');
    return {
      valid: false,
      statusCode: 400,
      source,
      error: `Coupon "${normalizedCode}" is only eligible for ${eligibleNames}.`,
      eligiblePlans,
    };
  }

  // Per-user single-use check against coupon_redemptions (gracefully ignored if table not yet migrated)
  if (admin && userId) {
    const { data: priorRedemption, error: redemptionErr } = await admin
      .from('coupon_redemptions')
      .select('id')
      .eq('coupon_code', matchedCoupon.code)
      .eq('user_id', userId)
      .maybeSingle();

    if (!redemptionErr && priorRedemption) {
      return {
        valid: false,
        statusCode: 409,
        source,
        error: `You have already redeemed coupon "${normalizedCode}" on this account.`,
      };
    }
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
    planTier === 'GS_PRO' ? gsPricing : completePricing;

  return {
    valid: true,
    statusCode: 200,
    source,
    coupon: matchedCoupon,
    code: matchedCoupon.code,
    discountPercent: matchedCoupon.discount_percent,
    planTier,
    isFreeBypass: selectedPricing.finalPaise === 0,
    eligiblePlans,
    expiresAt: matchedCoupon.expires_at ?? null,
    remainingUses: Math.max(0, cap - usedCount),
    pricesByPlan: {
      GS_PRO: {
        ...gsPricing,
        isFreeBypass: gsPricing.finalPaise === 0,
      },
      COMPLETE_PRO: {
        ...completePricing,
        isFreeBypass: completePricing.finalPaise === 0,
      },
    },
  };
}
