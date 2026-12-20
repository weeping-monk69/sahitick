'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Flame,
  Loader2,
  Minus,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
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
    feature: '100% Unlocked Post-Mortem Diagnostic Report',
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
    feature: 'Sunday Weekly Root-Cause Coaching Emails',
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
    return <Minus className="mx-auto h-4 w-4 text-slate-600" />;
  }
  return <span className="font-mono text-xs text-slate-200">{value}</span>;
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
    <div className="relative min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,rgba(79,70,229,0.22),transparent)]"
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/40 bg-indigo-600/20 text-indigo-300">
              <Activity className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              PrelimsAudit
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/#test-hub"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white md:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Test Hub
            </Link>
            <AuthHeaderActions />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Hero Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <CreditCard className="h-3.5 w-3.5" />
            One-Time Prelims 2026 Season Pass • Zero Recurring Charges
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Eliminate Negative-Marking Leaks Before Prelims Day
          </h1>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Start free with 1 Full Diagnostic Mock + 2 Around-PYQ Mini Drills
            (with 100% unlocked Post-Mortem Reports). Upgrade once when you are
            ready to unlock the complete behavioral engine.
          </p>
        </div>

        {/* Personalized Leak Hook (if user has completed a diagnostic) */}
        {personalizedHook && !isProProfile(authenticatedProfile) && (
          <div className="mx-auto mt-7 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-emerald-500/10 p-4">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Your Diagnostic Audit Snapshot
              </div>
              <p className="mt-0.5 text-sm font-medium text-amber-50">
                {personalizedHook}
              </p>
            </div>
          </div>
        )}

        {/* Active Plan Banner — strictly shown ONLY for authenticated Supabase users (or offline local demo) */}
        {authenticatedProfile && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b1120]/90 px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="text-slate-400">Current Plan:</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  isProProfile(authenticatedProfile)
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-slate-700 bg-slate-800 text-slate-300'
                }`}
              >
                {getPlanDisplayLabel(authenticatedProfile.plan_tier)}
              </span>
            </div>

            {!isProProfile(authenticatedProfile) ? (
              <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                <span>
                  Free Mock: {trials.fullMocksRemaining}/{trials.fullMocksLimit}{' '}
                  left
                </span>
                <span>•</span>
                <span>
                  Mini Drills: {trials.miniDrillsRemaining}/
                  {trials.miniDrillsLimit} left
                </span>
              </div>
            ) : (
              <span className="font-mono text-[11px] text-emerald-300">
                Server-verified Pro access active
              </span>
            )}
          </div>
        )}

        {/* Activated Success Banner */}
        {activatedTier && (
          <div className="mx-auto mt-6 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3.5 text-xs text-emerald-100">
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
        <div className="mx-auto mt-8 max-w-md">
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Have a coupon code?"
                className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-9 pr-3 font-mono text-xs uppercase text-slate-100 placeholder:normal-case placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={couponLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-700 disabled:opacity-50"
            >
              {couponLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Apply
            </button>
          </form>

          {appliedCoupon && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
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
            <div className="mx-auto mt-6 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-indigo-500/40 bg-indigo-950/40 p-4 sm:flex-row sm:items-center">
              <p className="text-xs text-indigo-100">
                Sign in first so Razorpay activates your Founding Seat pass
                directly on your verified account.
              </p>
              <Link
                href="/login?next=/pricing"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Sign In to Continue
              </Link>
            </div>
          )}

          {checkoutError && (
            <div className="mx-auto mt-6 flex max-w-3xl items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{checkoutError}</span>
            </div>
          )}

          {localFallbackHint && (
            <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100">
              <div className="font-semibold text-amber-200">
                Running in Local Demo Mode
              </div>
              <p className="mt-1 text-amber-100/80">{localFallbackHint}</p>
              {!isSupabaseConfigured && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLocalDemoUpgrade('GS_PRO')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/20 px-3 py-1.5 font-semibold text-indigo-200 hover:bg-indigo-500/30"
                  >
                    <Zap className="h-3.5 w-3.5" />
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

        {/* Two Plan Cards */}
        <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2">
          {/* ₹399 Birthday Founding Seat — GS-1 Full Pass */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0b1120]/95 p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                  BIRTHDAY FOUNDING SEAT
                </span>
                <span className="text-xs text-slate-400">
                  {PLAN_CATALOG.GS_PRO.validity}
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-semibold text-white">
                {PLAN_CATALOG.GS_PRO.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {PLAN_CATALOG.GS_PRO.tagline}
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-4xl font-bold text-white tabular-nums">
                  {formatPaiseAsRupees(gsPrice.finalPaise)}
                </span>
                <span className="font-mono text-base text-slate-500 line-through tabular-nums">
                  {discountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)
                    : PLAN_CATALOG.GS_PRO.mrpDisplay}
                </span>
                <span className="text-xs text-emerald-400 font-medium">
                  Founding Offer • one-time
                </span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-slate-800/80 pt-6">
                {PLAN_CATALOG.GS_PRO.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-xs text-slate-300 sm:text-sm"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              {activeFeedbackTier === 'GS_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'GS_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-500/40 bg-indigo-950/50 p-3 text-xs text-indigo-100">
                  <span>Redirecting to sign in…</span>
                  <Link
                    href="/login?next=/pricing"
                    className="font-semibold text-indigo-300 underline hover:text-white"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-600/20 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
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

          {/* Highlighted "Best Value" ₹599 Complete Founding Seat */}
          <div className="relative flex flex-col justify-between rounded-2xl border-2 border-emerald-500/75 bg-gradient-to-b from-[#121b3b] via-[#0c1328] to-[#0b1120] p-6 shadow-2xl shadow-emerald-950/40 sm:p-8">
            <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
              <Sparkles className="h-3.5 w-3.5" />
              Best Value
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-emerald-500/20 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200">
                  COMPLETE FOUNDING SEAT
                </span>
                <span className="text-xs text-indigo-200/80">
                  GS-1 + CSAT + Pattern Vault
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-semibold text-white">
                {PLAN_CATALOG.COMPLETE_PRO.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {PLAN_CATALOG.COMPLETE_PRO.tagline}
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-4xl font-bold text-white tabular-nums">
                  {formatPaiseAsRupees(completePrice.finalPaise)}
                </span>
                <span className="font-mono text-base text-slate-500 line-through tabular-nums">
                  {discountPct > 0
                    ? formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)
                    : PLAN_CATALOG.COMPLETE_PRO.mrpDisplay}
                </span>
                <span className="text-xs font-medium text-emerald-300">
                  Founding Offer • one-time
                </span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-indigo-500/20 pt-6">
                {PLAN_CATALOG.COMPLETE_PRO.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-xs text-slate-200 sm:text-sm"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              {activeFeedbackTier === 'COMPLETE_PRO' && checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{checkoutError}</span>
                </div>
              )}
              {activeFeedbackTier === 'COMPLETE_PRO' && authPrompt && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-500/40 bg-indigo-950/50 p-3 text-xs text-indigo-100">
                  <span>Redirecting to sign in…</span>
                  <Link
                    href="/login?next=/pricing"
                    className="font-semibold text-indigo-300 underline hover:text-white"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
        <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-slate-400">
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

        {/* Feature Comparison Matrix */}
        <section className="mx-auto mt-16 max-w-5xl">
          <h3 className="text-center text-xl font-semibold text-white">
            Compare Free Trial vs Pro Passes
          </h3>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-800 bg-[#0b1120]/90">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-4 font-semibold">Feature</th>
                  <th className="px-4 py-4 text-center font-semibold">
                    Free Trial
                  </th>
                  <th className="px-4 py-4 text-center font-semibold text-indigo-300">
                    GS-1 Founding (₹399)
                  </th>
                  <th className="px-4 py-4 text-center font-semibold text-emerald-300">
                    Complete Founding (₹599)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-slate-900/40">
                    <td className="px-5 py-3.5 font-medium text-slate-200">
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
    </div>
  );
}
