'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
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
import { updateLocalDemoProfileTier } from '@/lib/attemptStore';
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

export default function PricingSection() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [profileLoaded, setProfileLoaded] = useState(false);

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
    async function loadProfile() {
      const res = await getActiveProfile();
      if (!active) return;
      setProfile(res.profile);
      setProfileSource(res.source);
      setProfileLoaded(true);
    }
    void loadProfile();

    const client = getSupabaseBrowserClient();
    const { data: sub } = client
      ? client.auth.onAuthStateChange(() => {
          void loadProfile();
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

  function handleActivateLocalPreview(planTier: PaidPlanTier) {
    const updated = updateLocalDemoProfileTier(planTier);
    setProfile(updated);
    setProfileSource('local');
    setActivatedTier(planTier);
    setLocalFallbackHint(null);
    router.refresh();
  }

  return (
    <section
      id="pricing"
      className="relative mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="relative mx-auto max-w-2xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#B45309]/30 bg-[#FBF8F1] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#B45309] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#D99B43]/35 dark:bg-[#1D1B18] dark:text-[#D99B43]">
          {copy.eyebrow}
        </div>
        <h2
          className={`text-3xl leading-[1.1] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl lg:text-[42px] ${displayHeadingFont}`}
        >
          {copy.title}
        </h2>
        <p
          className={`mt-4 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-base ${bodyLangFont}`}
        >
          {copy.subtitle}
        </p>
      </div>

      {/* Coupon Bar */}
      <div className="relative mx-auto mt-9 max-w-md">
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
              className="hover:opacity-75"
              aria-label="Remove coupon"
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

      {/* Inline Checkout Status Banners */}
      {activatedTier && (
        <div className="relative mx-auto mt-6 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-4 py-3 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              <strong>{PLAN_CATALOG[activatedTier].name}</strong> is now active!
              Launch any Pro quiz above.
            </span>
          </div>
          <a
            href="#test-hub"
            className="shrink-0 rounded-lg bg-[#1A1815] px-3 py-1.5 font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
          >
            Test Hub
          </a>
        </div>
      )}

      <div ref={topAlertRef} className="relative">
        {authPrompt && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-[#14532D]/30 bg-[#FBF8F1] p-4 shadow-sm dark:border-[#34A876]/30 dark:bg-[#1D1B18] sm:flex-row sm:items-center">
            <span
              className={`text-xs text-[#1A1815] dark:text-[#E5DFD3] ${bodyLangFont}`}
            >
              {copy.signInNotice}
            </span>
            <Link
              href="/login?next=/pricing"
              className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
            >
              {copy.signInUpgrade}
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
            <div className="font-semibold">
              Local Demo Mode — Live Razorpay Keys Not Configured
            </div>
            <p className="mt-1 opacity-90">{localFallbackHint}</p>
            {!isSupabaseConfigured && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleActivateLocalPreview('COMPLETE_PRO')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-3 py-1.5 font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Activate Local Demo Pro Preview
                </button>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
                >
                  View Full Pricing Matrix
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pricing Cards — Executive Membership Pass Aesthetic */}
      <div className="relative mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tier 1: ₹399 Birthday Founding Seat — GS-1 Full Pass (Featured Hairline) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14532D]/40 bg-[#FBF8F1] p-7 shadow-[0_8px_28px_rgba(26,24,21,0.07)] transition hover:border-[#14532D]/60 dark:border-[#34A876]/40 dark:bg-[#1D1B18] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-9">
          {/* Crisp Deep Forest / Ochre Hairline Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#14532D] via-[#B45309] to-[#14532D] dark:from-[#34A876] dark:via-[#D99B43] dark:to-[#34A876]"
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                {copy.gsBadge}
              </span>
              <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                {copy.gsValidity}
              </span>
            </div>

            <h3
              className={`mt-5 text-2xl text-[#1A1815] dark:text-[#F3EFE6] ${displayHeadingFont}`}
            >
              {copy.gsName}
            </h3>
            <p
              className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
            >
              {copy.gsTagline}
            </p>

            <div className="mt-7 flex flex-wrap items-baseline gap-2.5">
              <span className="font-mono text-4xl font-semibold tracking-[-0.03em] text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-[42px]">
                {formatPaiseAsRupees(gsPrice.finalPaise)}
              </span>
              <span className="font-mono text-sm text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                {discountPct > 0
                  ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                  : PLAN_CATALOG.GS_PRO.mrpDisplay}
              </span>
              <span className="font-mono text-[11px] font-medium text-[#14532D] dark:text-[#34A876]">
                {copy.oneTimeNote}
              </span>
            </div>

            <ul className="mt-7 space-y-3.5 border-t border-[#DED5C3] pt-7 dark:border-[#2E2A24]">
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

          <div className="mt-9 space-y-2.5">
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
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1A1815] py-3.5 text-sm font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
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

        {/* Tier 2: ₹599 Complete Founding Seat — Executive Pass */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-7 shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/45 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#1A1815] dark:bg-[#F3EFE6]"
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <Sparkles className="h-3 w-3" />
                {copy.completeBadge}
              </span>
              <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                {copy.completeScope}
              </span>
            </div>

            <h3
              className={`mt-5 text-2xl text-[#1A1815] dark:text-[#F3EFE6] ${displayHeadingFont}`}
            >
              {copy.completeName}
            </h3>
            <p
              className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
            >
              {copy.completeTagline}
            </p>

            <div className="mt-7 flex flex-wrap items-baseline gap-2.5">
              <span className="font-mono text-4xl font-semibold tracking-[-0.03em] text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-[42px]">
                {formatPaiseAsRupees(completePrice.finalPaise)}
              </span>
              <span className="font-mono text-sm text-[#5C564C] line-through tabular-nums dark:text-[#A39B8E]">
                {discountPct > 0
                  ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                  : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
              </span>
              <span className="font-mono text-[11px] font-medium text-[#14532D] dark:text-[#34A876]">
                {copy.oneTimeNote}
              </span>
            </div>

            <ul className="mt-7 space-y-3.5 border-t border-[#DED5C3] pt-7 dark:border-[#2E2A24]">
              {copy.completeFeatures.map((feat) => (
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

          <div className="mt-9 space-y-2.5">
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
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1A1815] bg-[#EDE6D6] py-3.5 text-sm font-semibold text-[#1A1815] transition hover:bg-[#1A1815] hover:text-[#FBF8F1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#F3EFE6]/70 dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#F3EFE6] dark:hover:text-[#141311] ${bodyLangFont}`}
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

      {/* Trust Strip + Full Comparison Link */}
      <div
        className={`relative mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
      >
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
          {copy.trustUpi}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
          {copy.trustVerified}
        </span>
        <Link
          href="/pricing"
          className="font-semibold text-[#14532D] underline decoration-[#14532D]/35 underline-offset-4 transition hover:opacity-80 dark:text-[#34A876] dark:decoration-[#34A876]/35"
        >
          {copy.fullComparison}
        </Link>
      </div>
    </section>
  );
}
