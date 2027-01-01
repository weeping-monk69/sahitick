'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  PricingComparisonTable,
  TryFreeReassuranceNote,
} from '@/components/pricing/PricingComparisonTable';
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
import { buildLoginUrl } from '@/lib/authRedirect';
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

function PricingPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [personalizedHook, setPersonalizedHook] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPercent: number;
    eligiblePlans: PaidPlanTier[];
    isFreeBypass: boolean;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const autoAppliedUrlCodeRef = useRef<string | null>(null);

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

  const gsEligible =
    !appliedCoupon || appliedCoupon.eligiblePlans.includes('GS_PRO');
  const completeEligible =
    !appliedCoupon || appliedCoupon.eligiblePlans.includes('COMPLETE_PRO');
  const gsDiscountPct = gsEligible ? (appliedCoupon?.discountPercent ?? 0) : 0;
  const completeDiscountPct = completeEligible
    ? (appliedCoupon?.discountPercent ?? 0)
    : 0;
  const gsPrice = calculateDiscountedPricePaise('GS_PRO', gsDiscountPct);
  const completePrice = calculateDiscountedPricePaise(
    'COMPLETE_PRO',
    completeDiscountPct
  );
  const trials = getRemainingFreeTrials(authenticatedProfile);

  const pricingReturnTo = appliedCoupon?.code
    ? `/pricing?code=${encodeURIComponent(appliedCoupon.code)}`
    : couponInput.trim()
      ? `/pricing?code=${encodeURIComponent(couponInput.trim().toUpperCase())}`
      : '/pricing';
  const loginReturnHref = buildLoginUrl(pricingReturnTo);

  const validateAndApplyCouponCode = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim().toUpperCase();
      if (!cleaned) {
        setAppliedCoupon(null);
        setCouponError(null);
        return;
      }

      setCouponLoading(true);
      setCouponError(null);
      try {
        let res = await validateCouponCode(cleaned, 'COMPLETE_PRO');
        if (
          !res.valid &&
          Array.isArray(res.eligiblePlans) &&
          res.eligiblePlans.includes('GS_PRO') &&
          !res.eligiblePlans.includes('COMPLETE_PRO')
        ) {
          res = await validateCouponCode(cleaned, 'GS_PRO');
        }

        if (!res.valid || !res.code || typeof res.discountPercent !== 'number') {
          setAppliedCoupon(null);
          setCouponError(res.error ?? copy.invalidCoupon);
        } else {
          setAppliedCoupon({
            code: res.code,
            discountPercent: res.discountPercent,
            eligiblePlans:
              res.eligiblePlans && res.eligiblePlans.length > 0
                ? res.eligiblePlans
                : ['GS_PRO', 'COMPLETE_PRO'],
            isFreeBypass: Boolean(
              res.isFreeBypass || res.discountPercent >= 100
            ),
          });
        }
      } catch {
        setCouponError(copy.couponUnavailable);
      } finally {
        setCouponLoading(false);
      }
    },
    [copy.couponUnavailable, copy.invalidCoupon]
  );

  // Auto-fill & instantly validate `?code=XXXX` query param on /pricing
  useEffect(() => {
    const urlCode = searchParams.get('code')?.trim().toUpperCase() ?? '';
    if (!urlCode || autoAppliedUrlCodeRef.current === urlCode) return;
    autoAppliedUrlCodeRef.current = urlCode;
    setCouponInput(urlCode);
    void validateAndApplyCouponCode(urlCode);
  }, [searchParams, validateAndApplyCouponCode]);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    await validateAndApplyCouponCode(couponInput);
  }

  async function handleCheckout(planTier: PaidPlanTier) {
    setCheckoutError(null);
    setAuthPrompt(false);
    setLocalFallbackHint(null);
    setActiveFeedbackTier(planTier);

    if (isSupabaseConfigured && profileLoaded && profileSource !== 'supabase') {
      setAuthPrompt(true);
      router.push(loginHrefForTier(planTier));
      return;
    }

    const couponForTier =
      appliedCoupon && appliedCoupon.eligiblePlans.includes(planTier)
        ? appliedCoupon.code
        : null;

    setCheckoutLoadingTier(planTier);

    await launchRazorpayCheckout({
      planTier,
      couponCode: couponForTier,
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
        router.push(loginHrefForTier(planTier));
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

  const isSignedOut =
    isSupabaseConfigured && profileLoaded && profileSource !== 'supabase';
  const startFreeHref = isSignedOut
    ? `/login?next=${encodeURIComponent('/tests')}`
    : '/tests';

  function loginHrefForTier(planTier: PaidPlanTier): string {
    const urlCode = searchParams.get('code');
    const codePart = urlCode ? `&code=${encodeURIComponent(urlCode)}` : '';
    const intent = planTier === 'GS_PRO' ? 'gs' : 'pro';
    return `/login?next=${encodeURIComponent(
      `/pricing?checkout=${intent}${codePart}`
    )}`;
  }

  const checkoutRef = useRef(handleCheckout);
  checkoutRef.current = handleCheckout;
  const autoCheckoutDoneRef = useRef(false);

  // After login, resume the exact Pro checkout the visitor clicked.
  useEffect(() => {
    const intent = searchParams.get('checkout');
    if (!intent || autoCheckoutDoneRef.current || !profileLoaded) return;
    if (isSupabaseConfigured && profileSource !== 'supabase') return;
    const urlCode = searchParams.get('code');
    if (urlCode && appliedCoupon === null && couponError === null) return;
    autoCheckoutDoneRef.current = true;
    router.replace(
      urlCode ? `/pricing?code=${encodeURIComponent(urlCode)}` : '/pricing'
    );
    if (isProProfile(authenticatedProfile)) return;
    if (intent === 'pro') void checkoutRef.current('COMPLETE_PRO');
    else if (intent === 'gs') void checkoutRef.current('GS_PRO');
  }, [
    searchParams,
    profileLoaded,
    profileSource,
    appliedCoupon,
    couponError,
    authenticatedProfile,
    router,
  ]);

  const freeForeverItems = [
    '13-Year Official UPSC PYQs (2013–2025)',
    '2,100+ mapped GS-1 Qs across 242 micro-themes',
    'Diagnostic -0.66 Trap Audit',
    'Mistake Vault starter',
    'Atlas Mapping preview',
  ];
  const proOnlyItems = [
    'Full Adaptive Study Planner',
    'Automated 1/3/7/11/21 Spaced-Revision & Memory Decay Queue',
    'Sunday Mock Autopsy',
    'Unlimited Fix-My-Leaks Drills',
    'Full Atlas Recall Mode',
    'Weekly Pulse Email',
  ];
  const pricingFaq = [
    {
      q: 'Is SahiTick really free, and do I need a card?',
      a: 'Yes. The Free plan (₹0) needs no card and never expires: PYQs, the -0.66 Trap Audit diagnostic, a starter Mistake Vault and the Atlas preview. Pro only adds the planner, spaced-revision queue and deeper drills.',
    },
    {
      q: 'Are the PYQs official, and is Hindi supported?',
      a: 'Every PYQ is from the official UPSC papers for 2013–2025. Switch between English and हिंदी anywhere in the app.',
    },
    {
      q: 'How long is Pro valid?',
      a: 'Pro is a one-time payment valid through UPSC Prelims 2027. There is no auto-renewal and no recurring charge.',
    },
    {
      q: 'How do payments and refunds work?',
      a: 'Pay instantly by UPI or card via Razorpay. Your progress and Mistake Vault sync automatically. For any payment issue or refund request, email team@sahitick.in.',
    },
  ];

  const freeFeatures = isHi
    ? [
        '1 फ्री फुल-लेंथ डायग्नोस्टिक मॉक + 2 फ्री मिनी ड्रिल्स (100% अनलॉक्ड 8-Signal रिपोर्ट)',
        'सभी 7 GS-1 विषयों के PYQ ट्रेंड हीटमैप और प्रति विषय 1 सैंपल माइक्रो-थीम',
        'भारत की नदियाँ इंटरैक्टिव मैपिंग लेयर व फ़्लैशकार्ड प्रीव्यू',
        'प्रीलिम्स प्लानर प्रीव्यू और बेसिक मिस्टेक ऑडिट',
      ]
    : [
        '13-Year Official UPSC PYQs (2013–2025) — EN + हिंदी, free forever',
        '2,100+ mapped GS-1 Qs across 242 micro-themes',
        'Diagnostic -0.66 Trap Audit with full behavioral report',
        'Mistake Vault starter + Atlas Mapping preview',
      ];

  return (
    <div className="bg-paper-grid relative flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Clean Editorial Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#6EE7B7]">
            {copy.pageEyebrow}
          </div>
          <h1
            className={`text-3xl leading-[1.1] text-[#1A1815] dark:text-[#F3EFE6] sm:text-5xl ${displayHeadingFont}`}
          >
            {copy.pageTitle}
          </h1>
          <p
            className={`mt-3.5 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-base ${bodyLangFont}`}
          >
            {isHi
              ? 'एक बार का पारदर्शी भुगतान — UPSC Prelims 2027 तक पूरा SahiTick UPSC OS, कोई ऑटो-रिन्यूअल नहीं।'
              : 'Simple one-time access to SahiTick UPSC OS through UPSC Prelims 2027. Zero auto-renewal.'}
          </p>
        </div>

        {/* Personalized Leak Hook (Only if diagnostic data exists & user is Free) */}
        {personalizedHook && !isProProfile(authenticatedProfile) && (
          <div className="mx-auto mt-7 flex max-w-3xl items-start gap-2.5 rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.06] px-4 py-3 text-xs dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
            <p className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
              {personalizedHook}
            </p>
          </div>
        )}

        {/* Quiet Active Plan Strip */}
        {authenticatedProfile && (
          <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-2.5 text-xs dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex items-center gap-2">
              <span
                className={`text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {copy.currentPlan}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                  isProProfile(authenticatedProfile)
                    ? 'border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    : 'border border-[#DED5C3] bg-[#EDE6D6] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                }`}
              >
                {getPlanDisplayLabel(
                  authenticatedProfile.plan_tier,
                  authenticatedProfile.email
                )}
              </span>
            </div>

            {!isProProfile(authenticatedProfile) ? (
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                <span>
                  Mock: {trials.fullMocksRemaining}/{trials.fullMocksLimit} left
                </span>
                <span>·</span>
                <span>
                  Drills: {trials.miniDrillsRemaining}/{trials.miniDrillsLimit}{' '}
                  left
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
          <div className="mx-auto mt-5 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-4 py-3 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                <strong>{PLAN_CATALOG[activatedTier].name}</strong> is active on
                your account. Planner, Mapping Atlas, Mistake Vault &amp; Mocks
                are unlocked.
              </span>
            </div>
            <Link
              href="/planner"
              className="shrink-0 rounded-lg bg-[#1A1815] px-3 py-1.5 font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
            >
              Open Study OS
            </Link>
          </div>
        )}

        {/* Subtle Coupon Input Bar */}
        <div className="mx-auto mt-7 max-w-sm">
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={copy.couponPlaceholder}
                className="w-full rounded-xl border border-[#DED5C3] bg-[#FBF8F1] py-2 pl-8 pr-3 font-mono text-xs uppercase text-[#1A1815] placeholder:normal-case placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
              />
            </div>
            <button
              type="submit"
              disabled={couponLoading}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-3.5 py-2 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] disabled:opacity-50 dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#302C25] ${bodyLangFont}`}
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
            <div className="mx-auto mt-5 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-[#14532D]/30 bg-[#FBF8F1] p-4 shadow-sm dark:border-[#34A876]/30 dark:bg-[#1D1B18] sm:flex-row sm:items-center">
              <p
                className={`text-xs text-[#1A1815] dark:text-[#E5DFD3] ${bodyLangFont}`}
              >
                {copy.signInNotice}
              </p>
              <Link
                href={loginReturnHref}
                className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] ${bodyLangFont}`}
              >
                {copy.signInContinue}
              </Link>
            </div>
          )}

          {checkoutError && (
            <div className="mx-auto mt-5 flex max-w-3xl items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}

          {localFallbackHint && (
            <div className="mx-auto mt-5 max-w-3xl rounded-xl border border-[#B45309]/35 bg-[#B45309]/10 p-4 text-xs text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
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

        {/* Clean 3-Tier Pricing Grid: Free (₹0) | GS-1 Foundation (₹399) | Complete Prelims (₹699) */}
        <div className="mx-auto mt-10 grid max-w-6xl grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
          {/* 1. Free Tier (₹0) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  {copy.tableFree}
                </span>
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi ? 'कोई कार्ड नहीं' : '₹0 · No card required'}
                </span>
              </div>

              <h2
                className={`mt-4 text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${displayHeadingFont}`}
              >
                {isHi ? 'स्टार्टर एक्सेस' : 'Free Starter'}
              </h2>
              <p
                className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {isHi
                  ? 'अपग्रेड से पहले असली डायग्नोस्टिक मॉक, PYQ हीटमैप और मैपिंग एटलस खुद परखें।'
                  : 'Experience the diagnostic engine, PYQ trend heatmap, and sample Atlas layers before upgrading.'}
              </p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="metric-num font-mono text-4xl font-semibold tracking-[-0.03em] text-[#1A1815] dark:text-[#F3EFE6]">
                  ₹0
                </span>
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi ? 'हमेशा के लिए फ्री' : 'forever free'}
                </span>
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-[#DED5C3] pt-5 dark:border-[#2E2A24]">
                {freeFeatures.map((feat) => (
                  <li
                    key={feat}
                    className={`flex items-start gap-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${bodyLangFont}`}
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Link
                href={startFreeHref}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-3 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] sm:text-sm ${bodyLangFont}`}
              >
                {isHi ? 'फ्री डायग्नोस्टिक शुरू करें' : 'Start Free Diagnostic'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 2. ₹399 GS-1 Foundation Pass (GS_PRO) */}
          <div className="editorial-card flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-6 dark:border-zinc-800/80 dark:bg-[#1D1B18] sm:p-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/80 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#C5BEB2]">
                  {copy.gsBadge}
                </span>
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {copy.gsValidity}
                </span>
              </div>

              <h2
                className={`mt-4 text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${displayHeadingFont}`}
              >
                {copy.gsName}
              </h2>
              <p
                className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {copy.gsTagline}
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-2">
                <span className="metric-num font-mono text-4xl font-semibold tracking-[-0.03em] text-[#1A1815] dark:text-[#F3EFE6]">
                  {formatPaiseAsRupees(gsPrice.finalPaise)}
                </span>
                <span className="metric-num font-mono text-sm text-[#5C564C] line-through dark:text-[#A39B8E]">
                  {gsDiscountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                    : PLAN_CATALOG.GS_PRO.mrpDisplay}
                </span>
                <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  {copy.oneTimeNote}
                </span>
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-[#DED5C3] pt-5 dark:border-[#2E2A24]">
                {copy.gsFeatures.map((feat) => (
                  <li
                    key={feat}
                    className={`flex items-start gap-2 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] ${bodyLangFont}`}
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2">
              {activeFeedbackTier === 'GS_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'GS_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 p-2.5 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <span>{copy.redirectingSignIn}</span>
                  <Link
                    href={loginReturnHref}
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
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1A1815] bg-[#EDE6D6] py-3 text-xs font-semibold text-[#1A1815] transition hover:bg-[#1A1815] hover:text-[#FBF8F1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#F3EFE6]/60 dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#F3EFE6] dark:hover:text-[#141311] sm:text-sm ${bodyLangFont}`}
              >
                {checkoutLoadingTier === 'GS_PRO' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {gsPrice.finalPaise === 0
                      ? 'Activating Free Pass…'
                      : copy.openingRazorpay}
                  </>
                ) : isProProfile(authenticatedProfile) ? (
                  copy.activePlan
                ) : gsPrice.finalPaise === 0 ? (
                  'Activate Free GS-1 Pass (₹0)'
                ) : (
                  `${copy.gsCtaPrefix} ${formatPaiseAsRupees(
                    gsPrice.finalPaise
                  )}`
                )}
              </button>
              <p className="text-center font-mono text-[10.5px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                Instant UPI / Card via Razorpay · Progress &amp; Mistake Vault
                sync automatically
              </p>
            </div>
          </div>

          {/* 3. ₹699 Complete Prelims Pass (COMPLETE_PRO — Recommended) */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14532D] bg-[#FBF8F1] shadow-[0_6px_22px_rgba(20,83,45,0.09)] ring-1 ring-[#14532D]/15 dark:border-[#34A876] dark:bg-[#1D1B18] dark:shadow-[0_10px_28px_rgba(0,0,0,0.36)] dark:ring-[#34A876]/20">
            <div className="flex items-center justify-center gap-1.5 bg-[#14532D] px-4 py-2 text-center font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span
                className={
                  isHi
                    ? 'font-devanagari text-xs normal-case tracking-normal'
                    : ''
                }
              >
                {copy.completeRibbon}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    {copy.completeScope}
                  </span>
                  <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    {copy.gsValidity}
                  </span>
                </div>

                <h2
                  className={`mt-4 text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${displayHeadingFont}`}
                >
                  {copy.completeName}
                </h2>
                <p
                  className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                >
                  {copy.completeTagline}
                </p>

                <div className="mt-6 flex flex-wrap items-baseline gap-2">
                  <span className="metric-num font-mono text-4xl font-bold tracking-[-0.03em] text-[#14532D] dark:text-[#6EE7B7]">
                    {formatPaiseAsRupees(completePrice.finalPaise)}
                  </span>
                  <span className="metric-num font-mono text-sm text-[#5C564C] line-through dark:text-[#A39B8E]">
                    {completeDiscountPct > 0
                      ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                      : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#14532D] dark:text-[#34A876]">
                    {copy.oneTimeNote}
                  </span>
                </div>

                <ul className="mt-6 space-y-2.5 border-t border-[#DED5C3] pt-5 dark:border-[#2E2A24]">
                  {copy.completeFeatures.map((feat) => (
                    <li
                      key={feat.title}
                      className={`flex items-start gap-2 text-xs leading-relaxed ${bodyLangFont}`}
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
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

              <div className="mt-8 space-y-2">
                {activeFeedbackTier === 'COMPLETE_PRO' && checkoutError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}
                {activeFeedbackTier === 'COMPLETE_PRO' && authPrompt && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 p-2.5 text-xs text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    <span>{copy.redirectingSignIn}</span>
                    <Link
                      href={loginReturnHref}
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
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] py-3 text-xs font-semibold text-[#FBF8F1] shadow-[0_4px_14px_rgba(20,83,45,0.25)] transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B] sm:text-sm ${bodyLangFont}`}
                >
                  {checkoutLoadingTier === 'COMPLETE_PRO' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {completePrice.finalPaise === 0
                        ? 'Activating Free Pass…'
                        : copy.openingRazorpay}
                    </>
                  ) : isCompleteProProfile(authenticatedProfile) ? (
                    copy.activePlan
                  ) : completePrice.finalPaise === 0 ? (
                    'Activate Free Complete Pass (₹0)'
                  ) : (
                    `${copy.completeCtaPrefix} ${formatPaiseAsRupees(
                      completePrice.finalPaise
                    )}`
                  )}
                </button>
                <p className="text-center font-mono text-[10.5px] leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                  Instant UPI / Card via Razorpay · Progress &amp; Mistake Vault
                  sync automatically
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Trust Line */}
        <div
          className={`mx-auto mt-7 flex max-w-4xl flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustUpi}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustVerified}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
            {copy.trustNoRenewal}
          </span>
        </div>

                {/* Free Forever vs Pro breakdown */}
        <section className="mx-auto mt-10 max-w-5xl">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  Free Forever
                </span>
                <span className="metric-num font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  ₹0 · No Card Required
                </span>
              </div>
              <ul className="mt-4 space-y-2 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
                {freeForeverItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[#14532D]/40 bg-[#FBF8F1] p-5 dark:border-[#34A876]/40 dark:bg-[#1D1B18]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#6EE7B7]">
                  Pro adds
                </span>
                <span className="metric-num font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  One-time · valid till Prelims 2027
                </span>
              </div>
              <ul className="mt-4 space-y-2 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
                {proOnlyItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3]"
                  >
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Collapsible "Compare All Features" Accordion (Collapsed by Default) */}
        <PricingComparisonTable
          gsPriceDisplay={formatPaiseAsRupees(gsPrice.finalPaise)}
          completePriceDisplay={formatPaiseAsRupees(completePrice.finalPaise)}
        />

                {/* 4-item FAQ accordion */}
        <section
          aria-label="Pricing FAQ"
          className="mx-auto mt-8 max-w-3xl divide-y divide-[#DED5C3] rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] dark:divide-[#2E2A24] dark:border-[#2E2A24] dark:bg-[#1D1B18]"
        >
          {pricingFaq.map((item) => (
            <details key={item.q} className="group px-5 py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                <span>{item.q}</span>
                <span className="text-[10px] text-[#5C564C] transition-transform group-open:rotate-180 dark:text-[#A39B8E]">
                  ▼
                </span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                {item.a}
              </p>
            </details>
          ))}
        </section>

        {/* Calm "Try Free First" Reassurance Note */}
        <TryFreeReassuranceNote />

        {/* Concise Support Strip */}
        <section className="mx-auto mt-8 max-w-5xl">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] px-5 py-4 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                {copy.founderEyebrow}
              </div>
              <p
                className={`mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {copy.founderP2}
              </p>
            </div>
            <a
              href="mailto:team@sahitick.in"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2 font-mono text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:hover:text-[#34A876]"
            >
              <Mail className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              team@sahitick.in
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F1E7] text-[#5C564C] dark:bg-[#141311] dark:text-[#A39B8E]">
          <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
        </div>
      }
    >
      <PricingPageInner />
    </Suspense>
  );
}
