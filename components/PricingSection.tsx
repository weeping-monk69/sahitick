'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import {
  calculateDiscountedPricePaise,
  formatPaiseAsRupees,
  PLAN_CATALOG,
  PLAN_PRICING_PAISE,
  type PaidPlanTier,
} from '@/lib/accessControl';
import { updateLocalDemoProfileTier } from '@/lib/attemptStore';
import {
  launchRazorpayCheckout,
  validateCouponCode,
} from '@/lib/razorpayCheckout';
import { isSupabaseConfigured } from '@/lib/supabaseClient';

export default function PricingSection() {
  const router = useRouter();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [checkoutLoadingTier, setCheckoutLoadingTier] =
    useState<PaidPlanTier | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [authPrompt, setAuthPrompt] = useState(false);
  const [localFallbackHint, setLocalFallbackHint] = useState<string | null>(
    null
  );
  const [activatedTier, setActivatedTier] = useState<PaidPlanTier | null>(null);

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
        setCouponError(
          res.error ?? 'Invalid or expired code. Try EARLY100 for 20% off.'
        );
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
    setCheckoutLoadingTier(planTier);

    await launchRazorpayCheckout({
      planTier,
      couponCode: appliedCoupon?.code ?? null,
      onSuccess: ({ planTier: verifiedTier }) => {
        setCheckoutLoadingTier(null);
        setActivatedTier(verifiedTier);
        router.refresh();
      },
      onAuthRequired: () => {
        setCheckoutLoadingTier(null);
        setAuthPrompt(true);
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
    updateLocalDemoProfileTier(planTier);
    setActivatedTier(planTier);
    setLocalFallbackHint(null);
    router.refresh();
  }

  return (
    <section
      id="pricing"
      className="relative mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="mx-auto max-w-3xl text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <CreditCard className="h-3.5 w-3.5" />
          One-Time Season Pass • Zero Subscriptions
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Priced for Serious Aspirants, Not Coaching Margins
        </h2>
        <p className="mt-3 text-sm text-slate-400 sm:text-base">
          One payment unlocks the entire diagnostic engine through UPSC Prelims
          2026. Recovering even 6 marks from 50-50 and Bouncer leaks pays for
          this pass ten times over.
        </p>
      </div>

      {/* Coupon Bar */}
      <div className="mx-auto mt-8 max-w-md">
        <form onSubmit={handleApplyCoupon} className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Have a coupon? Try EARLY100 (20% off)"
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
              applied ({appliedCoupon.discountPercent}% off)
            </span>
            <button
              type="button"
              onClick={() => {
                setAppliedCoupon(null);
                setCouponInput('');
              }}
              className="text-emerald-200 hover:text-white"
              aria-label="Remove coupon"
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

      {/* Inline Checkout Status Banners */}
      {activatedTier && (
        <div className="mx-auto mt-6 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>{PLAN_CATALOG[activatedTier].name}</strong> is now active!
              Refresh or launch any Pro quiz above.
            </span>
          </div>
          <a
            href="#test-hub"
            className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
          >
            Go to Test Hub
          </a>
        </div>
      )}

      {authPrompt && (
        <div className="mx-auto mt-6 flex max-w-3xl flex-col justify-between gap-3 rounded-xl border border-indigo-500/40 bg-indigo-950/40 p-4 sm:flex-row sm:items-center">
          <span className="text-xs text-indigo-100">
            Sign in first so Razorpay binds your verified Pro pass to your
            account.
          </span>
          <Link
            href="/login?next=/pricing"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Sign In &amp; Upgrade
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
            Local Demo Mode — Live Razorpay Keys Not Configured
          </div>
          <p className="mt-1 text-amber-100/80">{localFallbackHint}</p>
          {!isSupabaseConfigured && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleActivateLocalPreview('COMPLETE_PRO')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/30"
              >
                <Zap className="h-3.5 w-3.5" />
                Activate Local Demo Pro Preview
              </button>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-800"
              >
                View Full Pricing Matrix
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Pricing Cards */}
      <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tier 1: ₹499 GS-1 Prelims Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0b1120]/90 p-6 sm:p-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-300">
                GS_PRO
              </span>
              <span className="text-xs text-slate-400">
                {PLAN_CATALOG.GS_PRO.validity}
              </span>
            </div>

            <h3 className="mt-4 text-xl font-semibold text-white">
              {PLAN_CATALOG.GS_PRO.name}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              {PLAN_CATALOG.GS_PRO.tagline}
            </p>

            <div className="mt-6 flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums">
                {formatPaiseAsRupees(gsPrice.finalPaise)}
              </span>
              {discountPct > 0 && (
                <span className="font-mono text-base text-slate-500 line-through tabular-nums">
                  {formatPaiseAsRupees(PLAN_PRICING_PAISE.GS_PRO)}
                </span>
              )}
              <span className="text-xs text-slate-400">one-time</span>
            </div>

            <ul className="mt-6 space-y-3 border-t border-slate-800/80 pt-6">
              {PLAN_CATALOG.GS_PRO.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-xs text-slate-300 sm:text-sm"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={checkoutLoadingTier !== null}
            onClick={() => handleCheckout('GS_PRO')}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/50 bg-indigo-500/15 py-3 text-sm font-semibold text-indigo-100 transition hover:bg-indigo-600 hover:text-white disabled:opacity-50"
          >
            {checkoutLoadingTier === 'GS_PRO' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Opening Razorpay…
              </>
            ) : (
              `Unlock GS-1 Pass — ${formatPaiseAsRupees(gsPrice.finalPaise)}`
            )}
          </button>
        </div>

        {/* Tier 2: ₹699 Complete GS-1 + CSAT Pass */}
        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-indigo-500/70 bg-gradient-to-b from-[#111936] via-[#0c1328] to-[#0b1120] p-6 shadow-xl shadow-indigo-950/40 sm:p-8">
          <div className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-indigo-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
            <Sparkles className="h-3 w-3" />
            Best Value
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-indigo-500/20 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-200">
                COMPLETE_PRO
              </span>
              <span className="text-xs text-indigo-300/80">
                GS-1 + CSAT Paper II
              </span>
            </div>

            <h3 className="mt-4 text-xl font-semibold text-white">
              {PLAN_CATALOG.COMPLETE_PRO.name}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {PLAN_CATALOG.COMPLETE_PRO.tagline}
            </p>

            <div className="mt-6 flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums">
                {formatPaiseAsRupees(completePrice.finalPaise)}
              </span>
              {discountPct > 0 && (
                <span className="font-mono text-base text-slate-500 line-through tabular-nums">
                  {formatPaiseAsRupees(PLAN_PRICING_PAISE.COMPLETE_PRO)}
                </span>
              )}
              <span className="text-xs text-indigo-200/70">one-time</span>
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

          <button
            type="button"
            disabled={checkoutLoadingTier !== null}
            onClick={() => handleCheckout('COMPLETE_PRO')}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {checkoutLoadingTier === 'COMPLETE_PRO' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Opening Razorpay…
              </>
            ) : (
              `Unlock Complete GS-1 + CSAT Pass — ${formatPaiseAsRupees(
                completePrice.finalPaise
              )}`
            )}
          </button>
        </div>
      </div>

      {/* Trust Strip + Full Comparison Link */}
      <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          UPI, Cards &amp; NetBanking via Razorpay
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          HMAC-SHA256 Verified (RLS Protected)
        </span>
        <Link
          href="/pricing"
          className="font-medium text-indigo-300 underline decoration-indigo-500/40 underline-offset-4 hover:text-indigo-200"
        >
          Full Free vs Pro Comparison →
        </Link>
      </div>
    </section>
  );
}
