import type { PlanTier, Profile, Quiz } from '@/types/diagnostic';

// ============================================================================
// Freemium Trial Quotas & Server-Canonical Pricing (Paise)
// ============================================================================

export type PaidPlanTier = Exclude<PlanTier, 'FREE'>;

export const FREE_TRIAL_LIMITS = {
  FULL_MOCK: 1,
  MINI_DRILL: 2,
} as const;

export const PLAN_PRICING_PAISE: Record<PaidPlanTier, number> = {
  GS_PRO: 39900, // ₹399 GS-1 Foundation Pass
  COMPLETE_PRO: 69900, // ₹699 Complete Prelims Pass
};

export const PLAN_MRP_PAISE: Record<PaidPlanTier, number> = {
  GS_PRO: 99900, // ₹999
  COMPLETE_PRO: 129600, // ₹1,296 total value stack
};

export interface PlanCatalogItem {
  tier: PaidPlanTier;
  name: string;
  shortName: string;
  badge?: string;
  pricePaise: number;
  priceRupees: number;
  mrpPaise: number;
  mrpDisplay: string;
  tagline: string;
  validity: string;
  features: string[];
}

export const PLAN_CATALOG: Record<PaidPlanTier, PlanCatalogItem> = {
  GS_PRO: {
    tier: 'GS_PRO',
    name: 'GS-1 Foundation Pass',
    shortName: 'GS-1 Foundation',
    badge: 'GS-1 OS Core',
    pricePaise: PLAN_PRICING_PAISE.GS_PRO,
    priceRupees: 399,
    mrpPaise: PLAN_MRP_PAISE.GS_PRO,
    mrpDisplay: '₹999',
    tagline:
      'Complete GS-1 Prelims OS: Adaptive 242-topic Planner, 823+ Mapping Atlas, Mistake Vault v2, 1,380+ Canonical GS-1 Questions & Mocks.',
    validity: 'Valid till UPSC Prelims 2027',
    features: [
      'Full Adaptive Prelims Planner across all 242 GS-1 micro-themes (gap recovery, energy modes & consolidation day)',
      'Complete Interactive Mapping Atlas (823+ India & World pins + geological, port, river & biodiversity layers + spatial quizzes)',
      'Auto Mistake Vault v2 (-0.66 leak audit, 50-50 EV diagnosis, spaced recall & unlimited Fix My Leaks drills)',
      'Complete 1,380+ Canonical GS-1 Question Bank (UPSC PYQs + Static-Around-PYQ + Current Affairs, 100% micro-theme tagged)',
      'Full GS-1 Sectional & Signature Mocks + Automated Sunday Weekly Diagnostic Reports',
    ],
  },
  COMPLETE_PRO: {
    tier: 'COMPLETE_PRO',
    name: 'Complete Prelims Pass',
    shortName: 'Complete Prelims',
    badge: 'RECOMMENDED · BEST VALUE',
    pricePaise: PLAN_PRICING_PAISE.COMPLETE_PRO,
    priceRupees: 699,
    mrpPaise: PLAN_MRP_PAISE.COMPLETE_PRO,
    mrpDisplay: '₹1,296',
    tagline:
      'Everything in ₹399 GS-1 Foundation PLUS Complete CSAT Shield, Unlimited GS-1 + CSAT Mock Series, Priority Expansion Packs & AI Mentor early access.',
    validity: 'Valid till UPSC Prelims 2027',
    features: [
      'Everything in the ₹399 GS-1 Foundation Pass (Planner, 823+ Mapping Atlas, Mistake Vault v2 & 1,380+ GS-1 Bank)',
      'Complete CSAT Shield & Qualifier Vault (Full-Length CSAT Mocks 160+ Qs, Official 2023–2025 Series A PYQs & RC/Quant/Reasoning drills)',
      'Unlimited Full-Length GS-1 + CSAT Mock Series & Dual-Paper 66.67% Safety Analytics',
      'Full-Season Current Affairs Engine & Priority Access to Upcoming 2015–2019 PYQ Packs, 2026 CA Sprints & New Map Layers',
      'Early-Access Priority for AI Mentor Check-ins on /planner as rolled out',
    ],
  },
};

export function calculateDiscountedPricePaise(
  planTier: PaidPlanTier,
  discountPercent: number
): {
  originalPaise: number;
  discountPaise: number;
  finalPaise: number;
} {
  const originalPaise = PLAN_PRICING_PAISE[planTier];
  const clampedPct = Math.max(0, Math.min(100, Math.round(discountPercent)));
  if (clampedPct >= 100) {
    return {
      originalPaise,
      discountPaise: originalPaise,
      finalPaise: 0,
    };
  }
  const rawDiscount = Math.round((originalPaise * clampedPct) / 100);
  // Razorpay requires a minimum payable amount of ₹1 (100 paise) for non-free paid orders
  const finalPaise = Math.max(100, originalPaise - rawDiscount);
  const discountPaise = originalPaise - finalPaise;

  return {
    originalPaise,
    discountPaise,
    finalPaise,
  };
}

export function formatPaiseAsRupees(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

// ============================================================================
// Central Access Control Engine
// ============================================================================

export type AccessDenyReason =
  | 'ALLOWED_PRO'
  | 'ALLOWED_FREE_TRIAL'
  | 'FREE_FULL_MOCK_EXHAUSTED'
  | 'FREE_MINI_DRILL_EXHAUSTED'
  | 'REQUIRES_PRO'
  | 'REQUIRES_COMPLETE_PRO';

export interface QuizAccessDecision {
  allowed: boolean;
  reason: AccessDenyReason;
  requiredTier: PaidPlanTier | null;
  message: string;
}

export interface RemainingFreeTrials {
  fullMocksRemaining: number;
  miniDrillsRemaining: number;
  fullMocksLimit: number;
  miniDrillsLimit: number;
}

// ============================================================================
// Founder / Super Admin Override (Case-Insensitive, Env + Built-In)
// ============================================================================

const BUILTIN_SUPER_ADMIN_EMAILS = ['anmoly72@gmail.com'] as const;

function getSuperAdminEmailSet(): Set<string> {
  const set = new Set<string>(BUILTIN_SUPER_ADMIN_EMAILS);
  const envRaw = process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAILS ?? '';
  for (const part of envRaw.split(/[,;\s]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned) set.add(cleaned);
  }
  return set;
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getSuperAdminEmailSet().has(email.trim().toLowerCase());
}

export function isSuperAdminProfile(
  profile: Profile | null | undefined
): boolean {
  return isSuperAdminEmail(profile?.email);
}

/**
 * Elevates a Super Admin profile cleanly to lifetime COMPLETE_PRO in memory
 * so downstream code paths always observe `is_pro: true` and `plan_tier: 'COMPLETE_PRO'`.
 */
export function applySuperAdminOverride(profile: Profile): Profile {
  if (!isSuperAdminProfile(profile)) return profile;
  return {
    ...profile,
    is_pro: true,
    plan_tier: 'COMPLETE_PRO',
  };
}

export function isProProfile(profile: Profile | null | undefined): boolean {
  if (!profile) return false;
  if (isSuperAdminProfile(profile)) return true;
  return (
    profile.is_pro === true &&
    (profile.plan_tier === 'GS_PRO' || profile.plan_tier === 'COMPLETE_PRO')
  );
}

export function isCompleteProProfile(
  profile: Profile | null | undefined
): boolean {
  if (!profile) return false;
  if (isSuperAdminProfile(profile)) return true;
  return profile.is_pro === true && profile.plan_tier === 'COMPLETE_PRO';
}

export function hasFullAccess(profile: Profile | null | undefined): boolean {
  return isCompleteProProfile(profile);
}

export function canAccessAllExplore(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

export function canAccessAllMapping(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

export function getRemainingFreeTrials(
  profile: Profile | null | undefined
): RemainingFreeTrials {
  const fullUsed = Math.max(0, profile?.free_full_mocks_used ?? 0);
  const miniUsed = Math.max(0, profile?.free_mini_drills_used ?? 0);

  return {
    fullMocksRemaining: Math.max(0, FREE_TRIAL_LIMITS.FULL_MOCK - fullUsed),
    miniDrillsRemaining: Math.max(0, FREE_TRIAL_LIMITS.MINI_DRILL - miniUsed),
    fullMocksLimit: FREE_TRIAL_LIMITS.FULL_MOCK,
    miniDrillsLimit: FREE_TRIAL_LIMITS.MINI_DRILL,
  };
}

/**
 * Evaluates full quiz entitlement with structured denial reason so UI paywalls
 * can render targeted hooks (e.g., CSAT requires COMPLETE_PRO vs free mock used).
 */
export function evaluateQuizAccess(
  profile: Profile | null | undefined,
  quiz: Quiz
): QuizAccessDecision {
  // 1. COMPLETE_PRO unlocks everything (all GS-1 + CSAT quizzes across all tiers)
  if (isCompleteProProfile(profile)) {
    return {
      allowed: true,
      reason: 'ALLOWED_PRO',
      requiredTier: null,
      message: 'Unlocked via Complete GS-1 + CSAT Pass.',
    };
  }

  // 2. CSAT quizzes always require COMPLETE_PRO (even for GS_PRO subscribers)
  if (quiz.paper_type === 'CSAT') {
    return {
      allowed: false,
      reason: 'REQUIRES_COMPLETE_PRO',
      requiredTier: 'COMPLETE_PRO',
      message:
        'CSAT Paper-II quizzes require the ₹699 Complete Prelims Pass.',
    };
  }

  // 3. GS_PRO unlocks all GS-1 quizzes (Full Mocks, 15-Yr PYQ Archive,
  //    Around-PYQ Mini Drills, Module Tests, Weekly CA, Fix-My-Leaks)
  if (isProProfile(profile) && quiz.paper_type === 'GS_1') {
    return {
      allowed: true,
      reason: 'ALLOWED_PRO',
      requiredTier: null,
      message: 'Unlocked via GS-1 Prelims Pass.',
    };
  }

  // 4. Free tier gating:
  //    - 1 Full-Length / Diagnostic Mock free (with 100% unlocked Post-Mortem)
  //    - 2 Mini Drills free (with 100% unlocked Post-Mortem)
  //    - All other tiers (PYQ_ARCHIVE, MODULE_TEST, WEEKLY_CA, FIX_MY_LEAKS) require Pro
  const { fullMocksRemaining, miniDrillsRemaining } =
    getRemainingFreeTrials(profile);

  if (quiz.quiz_tier === 'FULL_MOCK' && quiz.is_free_trial) {
    if (fullMocksRemaining > 0) {
      return {
        allowed: true,
        reason: 'ALLOWED_FREE_TRIAL',
        requiredTier: null,
        message: 'Included in your 1 free Full-Length Diagnostic Mock trial.',
      };
    }
    return {
      allowed: false,
      reason: 'FREE_FULL_MOCK_EXHAUSTED',
      requiredTier: 'GS_PRO',
      message:
        'You have used your 1 free Full-Length Diagnostic Mock. Upgrade to Pro for unlimited mocks and drills.',
    };
  }

  if (quiz.quiz_tier === 'MINI_DRILL' && quiz.is_free_trial) {
    if (miniDrillsRemaining > 0) {
      return {
        allowed: true,
        reason: 'ALLOWED_FREE_TRIAL',
        requiredTier: null,
        message: `Included in your free Mini Drills (${miniDrillsRemaining} of ${FREE_TRIAL_LIMITS.MINI_DRILL} remaining).`,
      };
    }
    return {
      allowed: false,
      reason: 'FREE_MINI_DRILL_EXHAUSTED',
      requiredTier: 'GS_PRO',
      message:
        'You have used both free Mini Drills. Upgrade to Pro for unlimited Around-PYQ static drills.',
    };
  }

  return {
    allowed: false,
    reason: 'REQUIRES_PRO',
    requiredTier: 'GS_PRO',
    message:
      'Unlock unlimited 15-Yr PYQ Archive, 20 Signature Mocks, 8-Signal Diagnostics, Fix-My-Leaks, and Mistake Vault with SahiTick Pro.',
  };
}

/**
 * Central boolean helper matching `canAccessQuiz(profile, quiz)`.
 * Free users get 1 Full-Length/Diagnostic Mock + 2 Mini Drills completely free
 * with 100% unlocked Post-Mortem Reports. Pro users unlock all GS-1 tiers,
 * and COMPLETE_PRO additionally unlocks CSAT paper quizzes.
 */
export function canAccessQuiz(
  profile: Profile | null | undefined,
  quiz: Quiz
): boolean {
  return evaluateQuizAccess(profile, quiz).allowed;
}

// ============================================================================
// Feature-Level Entitlement Helpers
// ============================================================================

/** Post-Mortem Diagnostic Reports are ALWAYS 100% unlocked, including free trials. */
export function canAccessPostMortemReport(profile?: Profile | null): boolean {
  void profile;
  return true;
}

/** Personal Mistake Vault Error Notebook requires GS_PRO or COMPLETE_PRO. */
export function canAccessMistakeVault(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

/** Adaptive 15-Q "Fix My Leaks" drills require GS_PRO or COMPLETE_PRO. */
export function canAccessFixMyLeaks(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

/** Automated Sunday Root-Cause Coaching Emails require GS_PRO or COMPLETE_PRO. */
export function canAccessSundayEmails(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

/** CSAT Paper-II quizzes & diagnostics require COMPLETE_PRO. */
export function canAccessCsat(profile: Profile | null | undefined): boolean {
  return isCompleteProProfile(profile);
}

/**
 * Year-Wise PYQ Trend Heatmap is ALWAYS 100% open (high-value SEO & sharing hook).
 * Practicing a micro-theme is free if `is_free_sample` is true; otherwise requires GS_PRO or COMPLETE_PRO.
 */
export function canAccessMicroTheme(
  profile: Profile | null | undefined,
  microTheme: { is_free_sample?: boolean }
): boolean {
  if (microTheme.is_free_sample) return true;
  return isProProfile(profile);
}

/**
 * Free users get the 1 Free Sample Interactive Map Layer (`is_free_sample === true`, e.g. India Rivers).
 * All additional India & World map layers require GS_PRO or COMPLETE_PRO.
 */
export function canAccessMapLocation(
  profile: Profile | null | undefined,
  location: { is_free_sample?: boolean }
): boolean {
  if (location.is_free_sample) return true;
  return isProProfile(profile);
}

/** Active Recall Map Quiz Mode (Pin-Drop ID & Spatial Order Drills) requires GS_PRO or COMPLETE_PRO. */
export function canAccessMapQuizMode(
  profile: Profile | null | undefined
): boolean {
  return isProProfile(profile);
}

export function getPlanDisplayLabel(
  tier: PlanTier | null | undefined,
  email?: string | null
): string {
  if (isSuperAdminEmail(email)) {
    return 'FOUNDER / PRO';
  }
  switch (tier) {
    case 'COMPLETE_PRO':
      return 'Complete Prelims Pass';
    case 'GS_PRO':
      return 'GS-1 Foundation Pass';
    default:
      return 'Free Trial';
  }
}
