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
  Minus,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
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

const COMPARISON_ROWS: {
  feature: string;
  free: string | boolean;
  gsPro: string | boolean;
  completePro: string | boolean;
}[] = [
  {
    feature: 'Full-Length / Diagnostic GS-1 Mocks',
    free: '1 Free Mock',
    gsPro: 'Unlimited',
    completePro: 'Unlimited',
  },
  {
    feature: 'Around-PYQ Static Mini Drills',
    free: '2 Free Drills',
    gsPro: 'Unlimited',
    completePro: 'Unlimited',
  },
  {
    feature: '100% Unlocked 8-Signal Post-Mortem Report',
    free: true,
    gsPro: true,
    completePro: true,
  },
  {
    feature: '15-Yr Verbatim UPSC CSE PYQ Archive',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'Subject & Module Deep-Dive Tests',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'Weekly Current Affairs Static-Linkage Drills',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'Adaptive 15-Q "Fix My Leaks" Quizzes',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'Personal Mistake Vault Error Notebook',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'Sunday Weekly Pulse Coaching Emails',
    free: false,
    gsPro: true,
    completePro: true,
  },
  {
    feature: 'CSAT Paper-II Quizzes & RC/Quant ROI Audit',
    free: false,
    gsPro: false,
    completePro: true,
  },
];

function CellValue({ value }: { value: string | boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (value === false) {
    return <Minus className="mx-auto h-4 w-4 text-[#4B5563]" />;
  }
  return (
    <span className="font-mono text-xs text-[#E5E7EB] tabular-nums">
      {value}
    </span>
  );
}

export default function PricingPage() {
  const router = useRouter();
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
    if ((checkoutError || authPrompt || localFallbackHint) && topAlertRef.current) {
      topAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [checkoutError, authPrompt, localFallbackHint]);

  // Only treat profile as authenticated user when backed by Supabase (or in offline local demo mode)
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
        setCouponError(res.error ?? 'Invalid or expired coupon code.');
      } else {
        setAppliedCoupon({
          code: res.code,
          discountPercent: res.discountPercent,
        });
      }
    } catch {
      setCouponError('Unable to validate coupon right now.');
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
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#090A0D] text-[#F5F5F7]">
      {/* Subtle Ambient Emerald Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-5%,rgba(16,185,129,0.09),transparent)]"
      />

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center">
            <span className="sm:hidden">
              <SahiTickLogo compact />
            </span>
            <span className="hidden sm:inline-flex">
              <SahiTickLogo />
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle compact />
            <Link
              href="/#test-hub"
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-2 text-xs font-medium text-[#9CA3AF] transition hover:border-emerald-500/35 hover:text-[#F5F5F7] md:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Test Hub
            </Link>
            <AuthHeaderActions />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        {/* Hero Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#101217] px-3.5 py-1.5 font-mono text-[11px] font-medium text-emerald-400 ring-1 ring-inset ring-white/[0.04]">
            SAHITICK FOUNDING SEAT · ZERO AUTO-RENEWAL
          </div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-5xl">
            Eliminate Negative-Marking Leaks Before Prelims Day
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
            Start free with 1 Full Diagnostic Mock + 2 Around-PYQ Mini Drills
            (with 100% unlocked Post-Mortem Reports). Claim a one-time Founding
            Seat to unlock the entire 8-Signal engine through Prelims 2026.
          </p>
        </div>

        {/* Personalized Leak Hook (if user has completed a diagnostic) */}
        {personalizedHook && !isProProfile(authenticatedProfile) && (
          <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 ring-1 ring-inset ring-white/[0.04]">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-400">
                Your Diagnostic Audit Snapshot
              </div>
              <p className="mt-1 text-sm font-medium text-[#F5F5F7]">
                {personalizedHook}
              </p>
            </div>
          </div>
        )}

        {/* Active Plan Banner */}
        {authenticatedProfile && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#101217] px-4 py-3 text-xs ring-1 ring-inset ring-white/[0.04]">
            <div className="flex items-center gap-2.5">
              <span className="text-[#9CA3AF]">Current Plan:</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  isProProfile(authenticatedProfile)
                    ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    : 'border border-white/[0.08] bg-[#14171F] text-[#D1D5DB]'
                }`}
              >
                {getPlanDisplayLabel(authenticatedProfile.plan_tier)}
              </span>
            </div>

            {!isProProfile(authenticatedProfile) ? (
              <div className="flex items-center gap-3 font-mono text-[11px] text-[#9CA3AF] tabular-nums">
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
              <span className="font-mono text-[11px] text-emerald-400">
                Server-verified Founding Seat active
              </span>
            )}
          </div>
        )}

        {/* Activated Success Banner */}
        {activatedTier && (
          <div className="mx-auto mt-6 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3.5 text-xs text-emerald-100">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>
                <strong>{PLAN_CATALOG[activatedTier].name}</strong> is now
                active on your account! All Pro quizzes, Mistake Vault, and
                Fix-My-Leaks drills are unlocked.
              </span>
            </div>
            <Link
              href="/#test-hub"
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
            >
              Start Practicing
            </Link>
          </div>
        )}

        {/* Coupon Input Bar */}
        <div className="mx-auto mt-9 max-w-md">
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Have a coupon code?"
                className="w-full rounded-xl border border-white/[0.08] bg-[#101217] py-2.5 pl-9 pr-3 font-mono text-xs uppercase text-[#F5F5F7] placeholder:normal-case placeholder:text-[#6B7280] focus:border-emerald-500/50 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={couponLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#14171F] px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] transition hover:border-emerald-500/35 hover:bg-[#1C202B] disabled:opacity-50"
            >
              {couponLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Apply
            </button>
          </form>

          {appliedCoupon && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
              <span>
                Code <strong className="font-mono">{appliedCoupon.code}</strong>{' '}
                applied ({appliedCoupon.discountPercent}% off verified)
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput('');
                }}
                aria-label="Remove coupon"
                className="text-emerald-200 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {couponError && (
            <p className="mt-2 text-center text-xs text-rose-400">
              {couponError}
            </p>
          )}
        </div>

        {/* Auth / Checkout Feedback Alerts */}
        <div ref={topAlertRef}>
          {authPrompt && (
            <div className="mx-auto mt-6 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-emerald-500/30 bg-[#101217] p-4 sm:flex-row sm:items-center">
              <p className="text-xs text-[#D1D5DB]">
                Sign in first so Razorpay activates your Founding Seat pass
                directly on your verified SahiTick account.
              </p>
              <Link
                href="/login?next=/pricing"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-emerald-500"
              >
                Sign In to Continue
              </Link>
            </div>
          )}

          {checkoutError && (
            <div className="mx-auto mt-6 flex max-w-3xl items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{checkoutError}</span>
            </div>
          )}

          {localFallbackHint && (
            <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
              <div className="font-semibold text-amber-200">
                Running in Local Demo Mode
              </div>
              <p className="mt-1 text-amber-100/80">{localFallbackHint}</p>
              {!isSupabaseConfigured && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLocalDemoUpgrade('GS_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#14171F] px-3 py-1.5 font-semibold text-[#F5F5F7] hover:border-emerald-500/40"
                  >
                    <Zap className="h-3.5 w-3.5 text-emerald-400" />
                    Simulate GS_PRO Locally
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLocalDemoUpgrade('COMPLETE_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Simulate COMPLETE_PRO Locally
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Two Executive Founding Seat Cards */}
        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2">
          {/* ₹399 Birthday Founding Seat — GS-1 Full Pass */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101217] p-7 ring-1 ring-inset ring-white/[0.04] transition hover:border-emerald-500/35 sm:p-9">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-400">
                  Birthday Founding Seat
                </span>
                <span className="font-mono text-[11px] text-[#6B7280]">
                  {PLAN_CATALOG.GS_PRO.validity}
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-[#F5F5F7]">
                {PLAN_CATALOG.GS_PRO.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                {PLAN_CATALOG.GS_PRO.tagline}
              </p>

              <div className="mt-7 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-4xl font-semibold tracking-[-0.03em] text-[#F5F5F7] tabular-nums sm:text-[42px]">
                  {formatPaiseAsRupees(gsPrice.finalPaise)}
                </span>
                <span className="font-mono text-sm text-[#6B7280] line-through tabular-nums">
                  {discountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                    : PLAN_CATALOG.GS_PRO.mrpDisplay}
                </span>
                <span className="font-mono text-[11px] text-emerald-400">
                  one-time · zero renewal
                </span>
              </div>

              <ul className="mt-7 space-y-3.5 border-t border-white/[0.07] pt-7">
                {PLAN_CATALOG.GS_PRO.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-xs text-[#D1D5DB] sm:text-[13px]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-9 space-y-2.5">
              {activeFeedbackTier === 'GS_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'GS_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <span>Redirecting to sign in…</span>
                  <Link
                    href="/login?next=/pricing"
                    className="font-semibold text-emerald-300 underline hover:text-white"
                  >
                    Sign In →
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-3.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-600 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {checkoutLoadingTier === 'GS_PRO' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening Razorpay…
                  </>
                ) : isProProfile(authenticatedProfile) ? (
                  'Active Plan'
                ) : (
                  `Claim GS-1 Founding Seat — ${formatPaiseAsRupees(
                    gsPrice.finalPaise
                  )}`
                )}
              </button>
            </div>
          </div>

          {/* Featured ₹599 Complete Founding Seat */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-500/35 bg-[#14171F] p-7 ring-1 ring-inset ring-white/[0.06] shadow-[0_24px_70px_rgba(0,0,0,0.6)] sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
            />

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  Best Value · Complete Seat
                </span>
                <span className="font-mono text-[11px] text-[#9CA3AF]">
                  GS-1 + CSAT + Vault
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-[#F5F5F7]">
                {PLAN_CATALOG.COMPLETE_PRO.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                {PLAN_CATALOG.COMPLETE_PRO.tagline}
              </p>

              <div className="mt-7 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-4xl font-semibold tracking-[-0.03em] text-[#F5F5F7] tabular-nums sm:text-[42px]">
                  {formatPaiseAsRupees(completePrice.finalPaise)}
                </span>
                <span className="font-mono text-sm text-[#6B7280] line-through tabular-nums">
                  {discountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                    : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
                </span>
                <span className="font-mono text-[11px] text-emerald-400">
                  one-time · zero renewal
                </span>
              </div>

              <ul className="mt-7 space-y-3.5 border-t border-white/[0.08] pt-7">
                {PLAN_CATALOG.COMPLETE_PRO.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-xs text-[#E5E7EB] sm:text-[13px]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-9 space-y-2.5">
              {activeFeedbackTier === 'COMPLETE_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'COMPLETE_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <span>Redirecting to sign in…</span>
                  <Link
                    href="/login?next=/pricing"
                    className="font-semibold text-emerald-300 underline hover:text-white"
                  >
                    Sign In →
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {checkoutLoadingTier === 'COMPLETE_PRO' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening Razorpay…
                  </>
                ) : isCompleteProProfile(authenticatedProfile) ? (
                  'Active Plan'
                ) : (
                  `Claim Complete Founding Seat — ${formatPaiseAsRupees(
                    completePrice.finalPaise
                  )}`
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Security & Trust Strip */}
        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            UPI, RuPay, Cards &amp; NetBanking via Razorpay
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            HMAC-SHA256 Server Verification + Webhook Backup
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Zero Auto-Renewal or Hidden Charges
          </span>
        </div>

        {/* Restrained, High-Trust Founder's Note */}
        <section className="mx-auto mt-14 max-w-4xl">
          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-400">
                  Founder&apos;s Note · Why ₹399?
                </div>
                <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-[#F5F5F7]">
                  Built to replace ₹15,000 test-series anxiety with surgical
                  clarity
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                  Serious UPSC aspirants already spend enough on books and
                  coaching. We priced the{' '}
                  <strong className="text-[#F5F5F7]">
                    Birthday Founding Seat at ₹399
                  </strong>{' '}
                  so any committed candidate can access the complete 15-Year
                  verbatim PYQ archive, our progressive rollout of 20 Signature
                  GS-1 Mocks, and the 8-Signal negative-marking diagnostic
                  engine without financial friction.
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                  Every Founding Seat member gets direct founder support for
                  billing, question flags, or diagnostic queries.
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-4 sm:w-56">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
                  <Mail className="h-3.5 w-3.5 text-emerald-400" />
                  Direct Founder Desk
                </div>
                <a
                  href="mailto:teamsahitick@gmail.com"
                  className="mt-2 block font-mono text-xs font-medium text-[#F5F5F7] transition hover:text-emerald-400"
                >
                  teamsahitick@gmail.com
                </a>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#6B7280]">
                  24–48h response · 7-day transparent refund policy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Comparison Matrix */}
        <section className="mx-auto mt-16 max-w-5xl">
          <h3 className="text-center text-xl font-semibold tracking-[-0.02em] text-[#F5F5F7]">
            Compare Free Trial vs Founding Seats
          </h3>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#101217] ring-1 ring-inset ring-white/[0.04]">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#14171F]/80 font-mono text-[10px] uppercase tracking-[0.1em] text-[#9CA3AF]">
                  <th className="px-5 py-4 font-semibold">Feature</th>
                  <th className="px-4 py-4 text-center font-semibold">
                    Free Trial
                  </th>
                  <th className="px-4 py-4 text-center font-semibold text-[#F5F5F7] tabular-nums">
                    GS-1 Founding (₹399)
                  </th>
                  <th className="px-4 py-4 text-center font-semibold text-emerald-400 tabular-nums">
                    Complete Founding (₹599)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[#E5E7EB]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <CellValue value={row.free} />
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <CellValue value={row.gsPro} />
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <CellValue value={row.completePro} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
