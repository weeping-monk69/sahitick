'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Flame,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  calculateDiscountedPricePaise,
  formatPaiseAsRupees,
  isCompleteProProfile,
  isProProfile,
  PLAN_CATALOG,
  PLAN_PRICING_PAISE,
  type PaidPlanTier,
} from '@/lib/accessControl';
import {
  getPersonalizedLeakHook,
  updateLocalDemoProfileTier,
} from '@/lib/attemptStore';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  launchRazorpayCheckout,
  validateCouponCode,
} from '@/lib/razorpayCheckout';
import { getActiveProfile, isSupabaseConfigured } from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

export type UpgradeTriggerFeature =
  | 'QUIZ'
  | 'FIX_MY_LEAKS'
  | 'MISTAKE_VAULT'
  | 'CSAT'
  | 'GENERAL';

export interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  personalizedHook?: string | null;
  recoverableMarks?: number | null;
  triggerFeature?: UpgradeTriggerFeature;
  lockedItemTitle?: string;
  defaultTier?: PaidPlanTier;
  onUpgradeSuccess?: (updatedProfile: Profile) => void;
}

const FEATURE_HEADLINES: Record<
  UpgradeTriggerFeature,
  { badge: string; title: string; subtitle: string }
> = {
  QUIZ: {
    badge: 'SAHITICK FOUNDING SEAT',
    title: 'Unlock Unlimited UPSC Prelims Diagnostics',
    subtitle:
      'Go beyond your free trial with the full 15-Yr PYQ Archive, 20 Signature Mocks, Around-PYQ Satellite Drills, Module Tests, Weekly CA, and Mistake Vault.',
  },
  FIX_MY_LEAKS: {
    badge: 'ADAPTIVE REMEDIATION',
    title: 'Unlock 15-Q "Fix My Leaks" Corrective Drills',
    subtitle:
      'Automatically turn your exact wrong answers, 50-50 misses, and adjacent PYQ satellite concepts into a targeted remediation drill.',
  },
  MISTAKE_VAULT: {
    badge: 'PERSONAL ERROR NOTEBOOK',
    title: 'Unlock Your Auto-Populated Mistake Vault',
    subtitle:
      'Every wrong question organized by Subject, PYQ Concept Cluster, and 8-Signal Mistake Trigger—with trap highlights and revision tracking.',
  },
  CSAT: {
    badge: 'COMPLETE FOUNDING SEAT',
    title: 'Unlock CSAT Paper-II Behavioral Diagnostics',
    subtitle:
      'CSAT quizzes and Reading Comprehension vs Quant ROI diagnostics are included exclusively in the Complete Founding Seat (GS-1 + CSAT).',
  },
  GENERAL: {
    badge: 'SAHITICK FOUNDING SEAT',
    title: 'Stop Leaking 14–20 Marks Before Prelims Day',
    subtitle:
      'Birthday Founding Seat one-time pass through UPSC Prelims 2027 with zero subscriptions. Server-verified instant activation via Razorpay UPI, Cards & NetBanking.',
  },
};

export default function UpgradeModal({
  open,
  onClose,
  personalizedHook,
  recoverableMarks,
  triggerFeature = 'GENERAL',
  lockedItemTitle,
  defaultTier = 'COMPLETE_PRO',
  onUpgradeSuccess,
}: UpgradeModalProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [checkoutLoadingTier, setCheckoutLoadingTier] =
    useState<PaidPlanTier | null>(null);
  const [activeFeedbackTier, setActiveFeedbackTier] =
    useState<PaidPlanTier | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [authRequiredPrompt, setAuthRequiredPrompt] = useState(false);
  const [localFallbackHint, setLocalFallbackHint] = useState<string | null>(
    null
  );
  const [verifiedPlan, setVerifiedPlan] = useState<PaidPlanTier | null>(null);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [profileLoaded, setProfileLoaded] = useState(false);
  const topAlertRef = useRef<HTMLDivElement | null>(null);

  const [autoHook, setAutoHook] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCheckoutError(null);
    setAuthRequiredPrompt(false);
    setLocalFallbackHint(null);
    setVerifiedPlan(null);
    setActiveFeedbackTier(null);

    if (!personalizedHook && typeof recoverableMarks !== 'number') {
      const detected = getPersonalizedLeakHook();
      setAutoHook(detected.hook);
    }

    let mounted = true;
    void getActiveProfile().then((res) => {
      if (!mounted) return;
      setActiveProfile(res.profile);
      setProfileSource(res.source);
      setProfileLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, [open, personalizedHook, recoverableMarks]);

  useEffect(() => {
    if (
      (checkoutError || authRequiredPrompt || localFallbackHint) &&
      topAlertRef.current
    ) {
      topAlertRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [checkoutError, authRequiredPrompt, localFallbackHint]);

  if (!open) return null;

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase'
      ? activeProfile
      : null;

  const effectiveHook =
    personalizedHook ??
    (typeof recoverableMarks === 'number' && recoverableMarks > 0
      ? `You left +${recoverableMarks.toFixed(1)} marks on the table in your free diagnostic test. Fix those exact leaks before Prelims.`
      : autoHook);

  const headline = FEATURE_HEADLINES[triggerFeature];
  const discountPct = appliedCoupon?.discountPercent ?? 0;
  const gsPrice = calculateDiscountedPricePaise('GS_PRO', discountPct);
  const completePrice = calculateDiscountedPricePaise(
    'COMPLETE_PRO',
    discountPct
  );

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    if (!cleaned) {
      setAppliedCoupon(null);
      setCouponError(null);
      return;
    }

    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await validateCouponCode(cleaned, defaultTier);
      if (!res.valid || !res.code || typeof res.discountPercent !== 'number') {
        setAppliedCoupon(null);
        setCouponError(res.error ?? copy.invalidCoupon);
      } else {
        setAppliedCoupon({
          code: res.code,
          discountPercent: res.discountPercent,
        });
        setCouponError(null);
      }
    } catch {
      setCouponError(copy.couponUnavailable);
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleCheckout(planTier: PaidPlanTier) {
    setCheckoutError(null);
    setAuthRequiredPrompt(false);
    setLocalFallbackHint(null);
    setActiveFeedbackTier(planTier);

    if (isSupabaseConfigured && profileLoaded && profileSource !== 'supabase') {
      setAuthRequiredPrompt(true);
      onClose();
      router.push('/login?next=/pricing');
      return;
    }

    setCheckoutLoadingTier(planTier);

    await launchRazorpayCheckout({
      planTier,
      couponCode: appliedCoupon?.code ?? null,
      onSuccess: async ({ planTier: activatedTier }) => {
        setCheckoutLoadingTier(null);
        setVerifiedPlan(activatedTier);
        const res = await getActiveProfile();
        setActiveProfile(res.profile);
        setProfileSource(res.source);
        onUpgradeSuccess?.(res.profile);
        router.refresh();
      },
      onAuthRequired: () => {
        setCheckoutLoadingTier(null);
        setAuthRequiredPrompt(true);
      },
      onBillingNotConfigured: (msg) => {
        setCheckoutLoadingTier(null);
        setLocalFallbackHint(msg);
      },
      onError: (msg) => {
        setCheckoutLoadingTier(null);
        setCheckoutError(msg);
      },
      onDismiss: () => {
        setCheckoutLoadingTier(null);
      },
    });
  }

  function handleActivateLocalDemoPro(planTier: PaidPlanTier) {
    const updated = updateLocalDemoProfileTier(planTier);
    setVerifiedPlan(planTier);
    onUpgradeSuccess?.(updated);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1A1815]/75 p-3 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-upgrade-title"
    >
      <div className="relative my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]">
        {/* Hairline Forest / Ochre Top Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#14532D] via-[#B45309] to-[#14532D] dark:from-[#34A876] dark:via-[#D99B43] dark:to-[#34A876]"
        />

        {/* Top Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade modal"
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="max-h-[90vh] overflow-y-auto p-5 sm:p-7">
          {verifiedPlan ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#14532D]/30 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6]">
                {PLAN_CATALOG[verifiedPlan].name} Activated
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                Your SahiTick entitlement is now unlocked. Enjoy unlimited
                15-Yr PYQs, Signature Mocks, Around-PYQ Satellite Drills,
                Mistake Vault, and Fix-My-Leaks quizzes.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-6 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
              >
                Continue to Unlocked Feature
              </button>
            </div>
          ) : (
            <>
              {/* Header & Personalized Hook */}
              <div className="pr-8">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B45309]/30 bg-[#B45309]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                  <Lock className="h-3 w-3" />
                  {headline.badge}
                </div>

                <h3
                  id="paywall-upgrade-title"
                  className="mt-3 font-serif text-xl font-medium tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl"
                >
                  {headline.title}
                </h3>

                {lockedItemTitle && (
                  <p className="mt-1 text-xs font-semibold text-[#14532D] dark:text-[#34A876]">
                    Locked item: {lockedItemTitle}
                  </p>
                )}

                <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm">
                  {headline.subtitle}
                </p>
              </div>

              {effectiveHook && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
                  <p className="text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px]">
                    {effectiveHook}
                  </p>
                </div>
              )}

              {/* Coupon Input Bar */}
              <div className="mt-5">
                <form
                  onSubmit={handleApplyCoupon}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={copy.couponPlaceholder}
                      className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2.5 pl-9 pr-3 font-mono text-xs uppercase text-[#1A1815] placeholder:normal-case placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] disabled:opacity-50 dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#302C25] ${bodyLangFont}`}
                  >
                    {couponLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {copy.applyCoupon}
                  </button>
                </form>

                {appliedCoupon && (
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1.5 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    <span>
                      <strong className="font-mono">
                        {appliedCoupon.code}
                      </strong>{' '}
                      {copy.codeApplied} — {appliedCoupon.discountPercent}%{' '}
                      {copy.off}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="hover:opacity-75"
                      aria-label="Remove coupon"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {couponError && (
                  <p className="mt-2 text-xs text-[#B91C1C] dark:text-[#E06C65]">
                    {couponError}
                  </p>
                )}
              </div>

              {/* Error / Auth / Local Demo Feedback */}
              <div ref={topAlertRef}>
                {authRequiredPrompt && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#14532D]/30 bg-[#EDE6D6]/70 p-3.5 dark:border-[#34A876]/30 dark:bg-[#26231E] sm:flex-row sm:items-center">
                    <div
                      className={`text-xs text-[#1A1815] dark:text-[#E5DFD3] ${bodyLangFont}`}
                    >
                      {copy.signInNotice}
                    </div>
                    <Link
                      href="/login?next=/pricing"
                      onClick={onClose}
                      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] ${bodyLangFont}`}
                    >
                      {copy.signInUpgrade}
                    </Link>
                  </div>
                )}

                {checkoutError && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {localFallbackHint && (
                  <div className="mt-4 rounded-xl border border-[#B45309]/35 bg-[#B45309]/10 p-3.5 text-xs text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
                    <div className="font-semibold">
                      Local Demo Environment Detected
                    </div>
                    <p className="mt-1 opacity-90">{localFallbackHint}</p>
                  </div>
                )}
              </div>

              {/* Plan Cards: ₹399 GS-1 Founding Seat vs ₹599 Complete Founding Seat */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* GS_PRO Card */}
                <div
                  className={`flex flex-col justify-between rounded-2xl border p-5 ${
                    defaultTier === 'GS_PRO'
                      ? 'border-[#14532D]/45 bg-[#F6F1E7] dark:border-[#34A876]/45 dark:bg-[#26231E]'
                      : 'border-[#DED5C3] bg-[#F6F1E7]/75 dark:border-[#2E2A24] dark:bg-[#141311]/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded border border-[#B45309]/30 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                        {copy.gsBadge}
                      </span>
                      <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                        One-time pass
                      </span>
                    </div>

                    <h4 className="mt-3 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                      {copy.gsName}
                    </h4>

                    <div className="mt-3 flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold tracking-[-0.03em] text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                        {formatPaiseAsRupees(gsPrice.finalPaise)}
                      </span>
                      <span className="font-mono text-xs text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                        {discountPct > 0
                          ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                          : PLAN_CATALOG.GS_PRO.mrpDisplay}
                      </span>
                      <span className="font-mono text-[10px] font-medium text-[#14532D] dark:text-[#34A876]">
                        {copy.tillPrelims}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-[#DED5C3] pt-4 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:text-[#E5DFD3]">
                      {copy.gsFeatures.slice(0, 6).map((feat) => (
                        <li
                          key={feat}
                          className={`flex items-start gap-2 ${bodyLangFont}`}
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 space-y-2">
                    {activeFeedbackTier === 'GS_PRO' && checkoutError && (
                      <div className="flex items-start gap-1.5 rounded-lg border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-2.5 text-[11px] text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{checkoutError}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={
                        checkoutLoadingTier !== null ||
                        isProProfile(authenticatedProfile)
                      }
                      onClick={() => handleCheckout('GS_PRO')}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1A1815] py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
                    >
                      {checkoutLoadingTier === 'GS_PRO' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {copy.openingRazorpay}
                        </>
                      ) : isProProfile(authenticatedProfile) ? (
                        copy.activePlan
                      ) : (
                        <>
                          Pay {formatPaiseAsRupees(gsPrice.finalPaise)} — GS-1
                          Founding Seat
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* COMPLETE_PRO Card */}
                <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14532D]/40 bg-[#F6F1E7] p-5 dark:border-[#34A876]/40 dark:bg-[#26231E]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
                  />

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded border border-[#14532D]/30 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                        <Sparkles className="h-3 w-3" />
                        Best Value
                      </span>
                      <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                        {copy.completeScope}
                      </span>
                    </div>

                    <h4 className="mt-3 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                      {copy.completeName}
                    </h4>

                    <div className="mt-3 flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold tracking-[-0.03em] text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                        {formatPaiseAsRupees(completePrice.finalPaise)}
                      </span>
                      <span className="font-mono text-xs text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                        {discountPct > 0
                          ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                          : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
                      </span>
                      <span className="font-mono text-[10px] font-medium text-[#14532D] dark:text-[#34A876]">
                        {copy.tillPrelims}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2 border-t border-[#DED5C3] pt-4 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:text-[#E5DFD3]">
                      {copy.completeFeatures.map((feat) => (
                        <li
                          key={feat}
                          className={`flex items-start gap-2 ${bodyLangFont}`}
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 space-y-2">
                    {activeFeedbackTier === 'COMPLETE_PRO' && checkoutError && (
                      <div className="flex items-start gap-1.5 rounded-lg border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-2.5 text-[11px] text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{checkoutError}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={
                        checkoutLoadingTier !== null ||
                        isCompleteProProfile(authenticatedProfile)
                      }
                      onClick={() => handleCheckout('COMPLETE_PRO')}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1A1815] bg-[#EDE6D6] py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#1A1815] hover:text-[#FBF8F1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#F3EFE6]/70 dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:bg-[#F3EFE6] dark:hover:text-[#141311] ${bodyLangFont}`}
                    >
                      {checkoutLoadingTier === 'COMPLETE_PRO' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {copy.openingRazorpay}
                        </>
                      ) : isCompleteProProfile(authenticatedProfile) ? (
                        copy.activePlan
                      ) : (
                        <>
                          Pay {formatPaiseAsRupees(completePrice.finalPaise)} —
                          Complete Founding Seat
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Trust Strip + Local Demo Mode Preview Button */}
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24] sm:flex-row">
                <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                    Razorpay HMAC-SHA256 Verified
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                    UPI, Cards &amp; NetBanking
                  </span>
                </div>

                {!isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={() => handleActivateLocalDemoPro('COMPLETE_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1.5 text-[11px] font-semibold text-[#14532D] transition hover:bg-[#14532D]/15 dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Preview Pro Locally (Demo Mode)
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
