'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Flame,
  Loader2,
  Mail,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import {
  PricingComparisonTable,
  TryFreeReassuranceNote,
} from '@/components/pricing/PricingComparisonTable';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import {
  calculateDiscountedPricePaise,
  formatPaiseAsRupees,
  getPlanDisplayLabel,
  getRemainingFreeTrials,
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
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';

export default function PricingPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const navCopy = uiCopy[lang].nav;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [personalizedHook, setPersonalizedHook] = useState<string | null>(null);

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
  const [authPrompt, setAuthPrompt] = useState(false);
  const [localFallbackHint, setLocalFallbackHint] = useState<string | null>(
    null
  );
  const [activatedTier, setActivatedTier] = useState<PaidPlanTier | null>(null);
  const topAlertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await getActiveProfile();
      if (!active) return;
      setProfile(res.profile);
      setProfileSource(res.source);
      setProfileLoaded(true);
      const hookData = getPersonalizedLeakHook();
      setPersonalizedHook(hookData.hook);
    }
    void load();

    const client = getSupabaseBrowserClient();
    const { data: sub } = client
      ? client.auth.onAuthStateChange(() => {
          void load();
        })
      : { data: { subscription: null } };

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (
      (checkoutError || authPrompt || localFallbackHint) &&
      topAlertRef.current
    ) {
      topAlertRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [checkoutError, authPrompt, localFallbackHint]);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;

  const discountPct = appliedCoupon?.discountPercent ?? 0;
  const gsPrice = calculateDiscountedPricePaise('GS_PRO', discountPct);
  const completePrice = calculateDiscountedPricePaise(
    'COMPLETE_PRO',
    discountPct
  );
  const trials = getRemainingFreeTrials(authenticatedProfile);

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
      const res = await validateCouponCode(cleaned, 'COMPLETE_PRO');
      if (!res.valid || !res.code || typeof res.discountPercent !== 'number') {
        setAppliedCoupon(null);
        setCouponError(res.error ?? copy.invalidCoupon);
      } else {
        setAppliedCoupon({
          code: res.code,
          discountPercent: res.discountPercent,
        });
      }
    } catch {
      setCouponError(copy.couponUnavailable);
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleCheckout(planTier: PaidPlanTier) {
    setCheckoutError(null);
    setAuthPrompt(false);
    setLocalFallbackHint(null);
    setActiveFeedbackTier(planTier);

    if (isSupabaseConfigured && profileLoaded && profileSource !== 'supabase') {
      setAuthPrompt(true);
      router.push('/login?next=/pricing');
      return;
    }

    setCheckoutLoadingTier(planTier);

    await launchRazorpayCheckout({
      planTier,
      couponCode: appliedCoupon?.code ?? null,
      onSuccess: async ({ planTier: verifiedTier }) => {
        setCheckoutLoadingTier(null);
        setActivatedTier(verifiedTier);
        const res = await getActiveProfile();
        setProfile(res.profile);
        setProfileSource(res.source);
        router.refresh();
      },
      onAuthRequired: () => {
        setCheckoutLoadingTier(null);
        setAuthPrompt(true);
        router.push('/login?next=/pricing');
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

  function handleLocalDemoUpgrade(planTier: PaidPlanTier) {
    const updated = updateLocalDemoProfileTier(planTier);
    setProfile(updated);
    setProfileSource('local');
    setActivatedTier(planTier);
    setLocalFallbackHint(null);
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center">
            <span className="sm:hidden">
              <SahiTickLogo compact />
            </span>
            <span className="hidden sm:inline-flex">
              <SahiTickLogo />
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href="/#test-hub"
              className={`hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] md:inline-flex ${bodyLangFont}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {navCopy.backToTestHub}
            </Link>
            <AuthHeaderActions hidePricingLink />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        {/* Hero Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#B45309]/30 bg-[#FBF8F1] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#B45309] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#D99B43]/35 dark:bg-[#1D1B18] dark:text-[#D99B43]">
            {copy.pageEyebrow}
          </div>
          <h1
            className={`text-3xl leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-5xl ${displayHeadingFont}`}
          >
            {copy.pageTitle}
          </h1>
          <p
            className={`mt-4 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-base ${bodyLangFont}`}
          >
            {copy.pageSubtitle}
          </p>
        </div>

        {/* Personalized Leak Hook */}
        {personalizedHook && !isProProfile(authenticatedProfile) && (
          <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-[#B45309]/35 bg-[#B45309]/[0.07] p-4 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B45309] dark:text-[#D99B43]">
                Your Diagnostic Audit Snapshot
              </div>
              <p className="mt-1 text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                {personalizedHook}
              </p>
            </div>
          </div>
        )}

        {/* Active Plan Banner */}
        {authenticatedProfile && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-3 text-xs shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex items-center gap-2.5">
              <span
                className={`text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {copy.currentPlan}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  isProProfile(authenticatedProfile)
                    ? 'border border-[#14532D]/35 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    : 'border border-[#DED5C3] bg-[#EDE6D6] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                }`}
              >
                {getPlanDisplayLabel(authenticatedProfile.plan_tier)}
              </span>
            </div>

            {!isProProfile(authenticatedProfile) ? (
              <div className="flex items-center gap-3 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                <span>
                  Free Mock: {trials.fullMocksRemaining}/{trials.fullMocksLimit}{' '}
                  left
                </span>
                <span>·</span>
                <span>
                  Mini Drills: {trials.miniDrillsRemaining}/
                  {trials.miniDrillsLimit} left
                </span>
              </div>
            ) : (
              <span className="font-mono text-[11px] font-medium text-[#14532D] dark:text-[#34A876]">
                {copy.serverVerified}
              </span>
            )}
          </div>
        )}

        {/* Activated Success Banner */}
        {activatedTier && (
          <div className="mx-auto mt-6 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-4 py-3.5 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                <strong>{PLAN_CATALOG[activatedTier].name}</strong> is now
                active on your account! All Pro quizzes, Mistake Vault, and
                Fix-My-Leaks drills are unlocked.
              </span>
            </div>
            <Link
              href="/#test-hub"
              className="shrink-0 rounded-lg bg-[#1A1815] px-3 py-1.5 font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
            >
              Test Hub
            </Link>
          </div>
        )}

        {/* Coupon Input Bar */}
        <div className="mx-auto mt-9 max-w-md">
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={copy.couponPlaceholder}
                className="w-full rounded-xl border border-[#DED5C3] bg-[#FBF8F1] py-2.5 pl-9 pr-3 font-mono text-xs uppercase text-[#1A1815] placeholder:normal-case placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
              />
            </div>
            <button
              type="submit"
              disabled={couponLoading}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] disabled:opacity-50 dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#302C25] ${bodyLangFont}`}
            >
              {couponLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {copy.apply}
            </button>
          </form>

          {appliedCoupon && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1.5 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              <span>
                <strong className="font-mono">{appliedCoupon.code}</strong>{' '}
                {copy.codeApplied} ({appliedCoupon.discountPercent}% {copy.off})
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput('');
                }}
                aria-label="Remove coupon"
                className="hover:opacity-75"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {couponError && (
            <p className="mt-2 text-center text-xs text-[#B91C1C] dark:text-[#E06C65]">
              {couponError}
            </p>
          )}
        </div>

        {/* Auth / Checkout Feedback Alerts */}
        <div ref={topAlertRef}>
          {authPrompt && (
            <div className="mx-auto mt-6 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-[#14532D]/30 bg-[#FBF8F1] p-4 shadow-sm dark:border-[#34A876]/30 dark:bg-[#1D1B18] sm:flex-row sm:items-center">
              <p
                className={`text-xs text-[#1A1815] dark:text-[#E5DFD3] ${bodyLangFont}`}
              >
                {copy.signInNotice}
              </p>
              <Link
                href="/login?next=/pricing"
                className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
              >
                {copy.signInContinue}
              </Link>
            </div>
          )}

          {checkoutError && (
            <div className="mx-auto mt-6 flex max-w-3xl items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}

          {localFallbackHint && (
            <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-[#B45309]/35 bg-[#B45309]/10 p-4 text-xs text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
              <div className="font-semibold">Running in Local Demo Mode</div>
              <p className="mt-1 opacity-90">{localFallbackHint}</p>
              {!isSupabaseConfigured && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLocalDemoUpgrade('GS_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
                  >
                    <Zap className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                    Simulate GS_PRO Locally
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLocalDemoUpgrade('COMPLETE_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-3 py-1.5 font-semibold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Simulate COMPLETE_PRO Locally
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Two Pricing Cards: ₹399 GS-1 Foundation vs Elevated ₹699 Complete Prelims Pass */}
        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-7">
          {/* ₹399 GS-1 Foundation Pass */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-7 shadow-[0_2px_10px_rgba(26,24,21,0.04)] transition hover:border-[#1A1815]/30 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#5C564C] sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#C5BEB2]">
                  {copy.gsBadge}
                </span>
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {copy.gsValidity}
                </span>
              </div>

              <h2
                className={`mt-5 text-2xl text-[#1A1815] dark:text-[#F3EFE6] ${displayHeadingFont}`}
              >
                {copy.gsName}
              </h2>
              <p
                className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
              >
                {copy.gsTagline}
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-4xl font-semibold tracking-[-0.03em] text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-[42px]">
                  {formatPaiseAsRupees(gsPrice.finalPaise)}
                </span>
                <span className="font-mono text-sm text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                  {discountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                    : PLAN_CATALOG.GS_PRO.mrpDisplay}
                </span>
                <span className="font-mono text-[11px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
                  {copy.oneTimeNote}
                </span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-[#DED5C3] pt-6 dark:border-[#2E2A24]">
                {copy.gsFeatures.map((feat) => (
                  <li
                    key={feat}
                    className={`flex items-start gap-2.5 text-xs text-[#1A1815] dark:text-[#E5DFD3] sm:text-[13px] ${bodyLangFont}`}
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              {activeFeedbackTier === 'GS_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'GS_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 p-3 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <span>{copy.redirectingSignIn}</span>
                  <Link
                    href="/login?next=/pricing"
                    className="font-semibold underline"
                  >
                    {copy.signInArrow}
                  </Link>
                </div>
              )}

              <button
                type="button"
                disabled={
                  checkoutLoadingTier !== null ||
                  isProProfile(authenticatedProfile)
                }
                onClick={() => handleCheckout('GS_PRO')}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1A1815] bg-[#EDE6D6] py-3.5 text-sm font-semibold text-[#1A1815] transition hover:bg-[#1A1815] hover:text-[#FBF8F1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#F3EFE6]/65 dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#F3EFE6] dark:hover:text-[#141311] ${bodyLangFont}`}
              >
                {checkoutLoadingTier === 'GS_PRO' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {copy.openingRazorpay}
                  </>
                ) : isProProfile(authenticatedProfile) ? (
                  copy.activePlan
                ) : (
                  `${copy.gsCtaPrefix} ${formatPaiseAsRupees(
                    gsPrice.finalPaise
                  )}`
                )}
              </button>
            </div>
          </div>

          {/* ₹699 Complete Prelims Pass — Visually Elevated Hero Card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#14532D] bg-[#FBF8F1] shadow-[0_14px_40px_rgba(20,83,45,0.13)] transition dark:border-[#34A876] dark:bg-[#1D1B18] dark:shadow-[0_24px_64px_rgba(52,168,118,0.16)]">
            {/* MOST POPULAR · BEST VALUE Ribbon */}
            <div className="flex items-center justify-center gap-2 bg-[#14532D] px-4 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className={isHi ? 'font-devanagari normal-case tracking-normal text-xs' : ''}>
                {copy.completeRibbon}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-7 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    {copy.completeScope}
                  </span>
                  <span className="rounded-full border border-[#B45309]/35 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                    {copy.valueStackSavingsBadge}
                  </span>
                </div>

                <h2
                  className={`mt-4 text-2xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-[26px] ${displayHeadingFont}`}
                >
                  {copy.completeName}
                </h2>
                <p
                  className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
                >
                  {copy.completeTagline}
                </p>

                {/* Price Row */}
                <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-4xl font-bold tracking-[-0.03em] text-[#14532D] tabular-nums dark:text-[#6EE7B7] sm:text-[44px]">
                    {formatPaiseAsRupees(completePrice.finalPaise)}
                  </span>
                  <span className="font-mono text-base text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                    {discountPct > 0
                      ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                      : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#14532D] dark:text-[#34A876]">
                    {copy.oneTimeNote}
                  </span>
                </div>

                {/* Compact Inline Value-Stack Breakdown (₹1,296 → ₹699 · 46% savings) */}
                <div className="mt-4 rounded-xl border border-[#14532D]/20 bg-[#14532D]/[0.05] p-3.5 dark:border-[#34A876]/25 dark:bg-[#34A876]/[0.08]">
                  <div className="space-y-1.5 text-[11px]">
                    {copy.valueStackItems.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-baseline justify-between gap-2 text-[#5C564C] dark:text-[#C5BEB2]"
                      >
                        <span className={`leading-snug ${bodyLangFont}`}>
                          {item.label}
                        </span>
                        <span className="shrink-0 font-mono font-medium text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#14532D]/20 pt-2.5 font-mono text-xs dark:border-[#34A876]/25">
                    <span className="text-[#5C564C] dark:text-[#A39B8E]">
                      {copy.valueStackTotalLabel}:{' '}
                      <span className="line-through tabular-nums">
                        {copy.valueStackTotalValue}
                      </span>{' '}
                      →{' '}
                      <strong className="text-[#14532D] tabular-nums dark:text-[#6EE7B7]">
                        {copy.valueStackTodayLabel}{' '}
                        {formatPaiseAsRupees(completePrice.finalPaise)}
                      </strong>
                    </span>
                    <span className="rounded bg-[#14532D] px-2 py-0.5 text-[10px] font-bold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                      {copy.valueStackSavingsBadge}
                    </span>
                  </div>
                </div>

                {/* Flagship Headline Pillar: Full-Season Current Affairs Prelims Engine */}
                <div className="mt-5 rounded-xl border border-[#B45309]/35 bg-[#B45309]/[0.08] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/[0.11]">
                  <div className="flex items-start gap-2.5">
                    <Newspaper className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
                    <div className="min-w-0">
                      <span className="inline-block rounded bg-[#B45309]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#92400E] dark:bg-[#D99B43]/20 dark:text-[#F3D19B]">
                        {copy.completeFlagshipBadge}
                      </span>
                      <div
                        className={`mt-1 text-xs font-bold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${bodyLangFont}`}
                      >
                        {copy.completeFlagshipTitle}
                      </div>
                      <p
                        className={`mt-0.5 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] sm:text-xs ${bodyLangFont}`}
                      >
                        {copy.completeFlagshipDesc}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Remaining Core Pillars */}
                <ul className="mt-5 space-y-3 border-t border-[#DED5C3] pt-5 dark:border-[#2E2A24]">
                  {copy.completeFeatures.map((feat) => (
                    <li
                      key={feat.title}
                      className={`flex items-start gap-2.5 text-xs sm:text-[13px] ${bodyLangFont}`}
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                      <span>
                        <strong className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {feat.title}
                        </strong>
                        <span className="text-[#5C564C] dark:text-[#A39B8E]">
                          {' '}
                          — {feat.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-2.5">
                {activeFeedbackTier === 'COMPLETE_PRO' && checkoutError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}
                {activeFeedbackTier === 'COMPLETE_PRO' && authPrompt && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 p-3 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    <span>{copy.redirectingSignIn}</span>
                    <Link
                      href="/login?next=/pricing"
                      className="font-semibold underline"
                    >
                      {copy.signInArrow}
                    </Link>
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    checkoutLoadingTier !== null ||
                    isCompleteProProfile(authenticatedProfile)
                  }
                  onClick={() => handleCheckout('COMPLETE_PRO')}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] py-3.5 text-sm font-semibold text-[#FBF8F1] shadow-[0_4px_14px_rgba(20,83,45,0.28)] transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B] ${bodyLangFont}`}
                >
                  {checkoutLoadingTier === 'COMPLETE_PRO' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {copy.openingRazorpay}
                    </>
                  ) : isCompleteProProfile(authenticatedProfile) ? (
                    copy.activePlan
                  ) : (
                    `${copy.completeCtaPrefix} ${formatPaiseAsRupees(
                      completePrice.finalPaise
                    )}`
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Calm "Try Free First" Reassurance Note */}
        <TryFreeReassuranceNote />

        {/* Payment Security Strip */}
        <div
          className={`mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustUpi}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustVerified}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustNoRenewal}
          </span>
        </div>

        {/* Bold Always-Visible Side-by-Side Comparison Table Directly Below Pricing Cards */}
        <PricingComparisonTable
          gsPriceDisplay={formatPaiseAsRupees(gsPrice.finalPaise)}
          completePriceDisplay={formatPaiseAsRupees(completePrice.finalPaise)}
        />

        {/* SahiTick Support & Honest Pricing Note */}
        <section className="mx-auto mt-14 max-w-5xl">
          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
                  {copy.founderEyebrow}
                </div>
                <h3
                  className={`mt-2 text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${displayHeadingFont}`}
                >
                  {copy.founderTitle}
                </h3>
                <p
                  className={`mt-3 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
                >
                  {copy.founderP1Before}
                  <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
                    {copy.founderP1Bold}
                  </strong>
                  {copy.founderP1After}
                </p>
                <p
                  className={`mt-3 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
                >
                  {copy.founderP2}
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#26231E] sm:w-60">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  <Mail className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  {copy.founderDesk}
                </div>
                <a
                  href="mailto:team@sahitick.in"
                  className="mt-2 block font-mono text-xs font-semibold text-[#1A1815] transition hover:text-[#14532D] dark:text-[#F3EFE6] dark:hover:text-[#34A876]"
                >
                  team@sahitick.in
                </a>
                <p
                  className={`mt-1.5 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                >
                  {copy.founderSla}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
