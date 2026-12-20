import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Mail,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { LiveTrapPreview } from '@/components/landing/LiveTrapPreview';
import PricingSection from '@/components/PricingSection';
import TestHub from '@/components/TestHub';
import {
  SAMPLE_WEEKLY_REPORT,
  SEED_QUESTIONS,
  SEED_QUIZZES,
} from '@/data/seed_data';
import { enrichQuizWithMeta } from '@/lib/supabaseClient';

const DIAGNOSTIC_PILLARS = [
  {
    icon: Scale,
    badge: '01',
    title: '50-50 ROI Audit',
    metric: '+11.33 Net Marks',
    description:
      'Every time you eliminate 2 options and tag 50-50, SahiTick computes your exact expected value (+2.00 vs -0.66) by subject—proving where instinct pays and where to stop gambling.',
  },
  {
    icon: ShieldAlert,
    badge: '02',
    title: 'Must-Do vs Bouncer Discipline',
    metric: 'Stop -0.66 Bleed',
    description:
      'Every question is calibrated into Must-Do, 50-50, or Bouncer tiers. See how many marks you donate to ego-trap Bouncers versus easy Must-Dos skipped under clock pressure.',
  },
  {
    icon: Brain,
    badge: '03',
    title: '8-Signal Mistake Post-Mortem',
    metric: 'Clickstream Verified',
    description:
      'We log statement marks, option strikes, time-to-first-click, and Right→Wrong switches to diagnose exact failure modes instead of vague "revise Polity" advice.',
  },
  {
    icon: Mail,
    badge: '04',
    title: 'Sunday Weekly Pulse Briefs',
    metric: 'Every Sunday 7 AM',
    description:
      'Receive a 90-second diagnostic brief every Sunday quantifying your week’s behavioral leakage, weakest PYQ concept clusters, and one targeted "Fix My Leaks" drill.',
  },
] as const;

export default function HomePage() {
  const seedQuestionMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const initialQuizzes = SEED_QUIZZES.map((quiz) =>
    enrichQuizWithMeta(quiz, seedQuestionMap)
  );
  const report = SAMPLE_WEEKLY_REPORT;
  const recoverableMarks = (
    report.summary_metrics.avg_potential_score -
    report.summary_metrics.avg_net_score
  ).toFixed(1);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#090A0D] text-[#F5F5F7]">
      {/* Subtle Ambient Radial Emerald Spotlight Behind Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[580px] bg-[radial-gradient(ellipse_70%_50%_at_50%_-8%,rgba(16,185,129,0.09),transparent)]"
      />

      {/* Floating Translucent Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
            <span className="sm:hidden">
              <SahiTickLogo compact />
            </span>
            <span className="hidden sm:inline-flex">
              <SahiTickLogo />
            </span>
            <span className="hidden rounded-md border border-white/[0.08] bg-[#101217] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF] tabular-nums lg:inline-block">
              CSE 2026
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[#9CA3AF] md:flex">
            <a href="#test-hub" className="transition hover:text-[#F5F5F7]">
              Test Hub
            </a>
            <Link
              href="/weekly-reports"
              className="transition hover:text-[#F5F5F7]"
            >
              Weekly Pulse
            </Link>
            <Link
              href="/mistake-vault"
              className="hidden transition hover:text-[#F5F5F7] lg:inline-block"
            >
              Mistake Vault
            </Link>
            <Link
              href="/report/demo"
              className="hidden transition hover:text-[#F5F5F7] xl:inline-block"
            >
              Sample Report
            </Link>
            <Link href="/pricing" className="transition hover:text-[#F5F5F7]">
              Pricing
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle compact />
            <AuthHeaderActions />
            <a
              href="#test-hub"
              className="hidden items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] sm:inline-flex"
            >
              Free Diagnostic
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ================================================================= */}
        {/* HERO SECTION                                                      */}
        {/* ================================================================= */}
        <section className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Editorial Positioning */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#101217] px-3.5 py-1.5 text-[11px] font-medium text-[#9CA3AF] ring-1 ring-inset ring-white/[0.04]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>UPSC Prelims 8-Signal Negative-Marking Engine</span>
              </div>

              <h1 className="mt-6 text-balance text-4xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-5xl lg:text-[54px]">
                Audit the{' '}
                <span className="text-emerald-400">16 marks</span> you leak
                every Prelims.
              </h1>

              <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#9CA3AF] sm:text-[16px] sm:leading-[1.65]">
                Serious aspirants stuck at{' '}
                <span className="font-mono font-medium text-[#F5F5F7] tabular-nums">
                  78–86 marks
                </span>{' '}
                rarely fail from a shortage of PDFs—they bleed cutoff points on
                uncalibrated 50-50 guesses, Bouncer ego traps, and last-second
                Right→Wrong switches. SahiTick instruments your elimination
                mechanics on verbatim 15-Year PYQs and Around-PYQ drills.
              </p>

              {/* Key Precision Capabilities */}
              <div className="mt-7 grid grid-cols-1 gap-3 text-xs text-[#D1D5DB] sm:grid-cols-2">
                {[
                  '50-50 Elimination Net-ROI Calculator',
                  'Must-Do vs Bouncer Attempt Discipline',
                  '8-Signal Clickstream Post-Mortem',
                  'Sunday Weekly Pulse Coaching Briefs',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Hero CTAs */}
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#test-hub"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                >
                  Start Free Baseline Diagnostic
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-[#101217] px-6 py-3.5 text-sm font-medium text-[#F5F5F7] ring-1 ring-inset ring-white/[0.04] transition hover:border-emerald-500/35 hover:bg-[#14171F] active:scale-[0.98]"
                >
                  <span>Birthday Founding Seat</span>
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    ₹399 / ₹599
                  </span>
                </Link>
              </div>

              <p className="mt-4 text-xs text-[#6B7280]">
                Includes 1 Free Diagnostic Mock + 2 Around-PYQ Drills with 100%
                unlocked Post-Mortem Reports · No card required.
              </p>
            </div>

            {/* Right Column: Precision Diagnostic Preview Card */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] shadow-[0_24px_64px_rgba(0,0,0,0.55)] sm:p-6">
                {/* Hairline Top Emerald Accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
                />

                <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7280]">
                      Live Telemetry Snapshot
                    </div>
                    <h2 className="mt-1 text-sm font-semibold tracking-[-0.01em] text-[#F5F5F7]">
                      Score Leakage &amp; Behavioral Audit
                    </h2>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                    <TrendingUp className="h-3 w-3" />+{recoverableMarks} M
                  </span>
                </div>

                {/* Actual vs Potential Score */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-3.5">
                    <div className="text-[11px] text-[#9CA3AF]">
                      Actual Net Score
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums">
                      {report.summary_metrics.avg_net_score.toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-[#6B7280]">
                        / 200
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-amber-400">
                      Borderline Cutoff
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3.5">
                    <div className="text-[11px] text-emerald-300/90">
                      Potential Score
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-emerald-400 tabular-nums">
                      {report.summary_metrics.avg_potential_score.toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-emerald-400/50">
                        / 200
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-emerald-400/90">
                      Safe Clearance
                    </div>
                  </div>
                </div>

                {/* Behavioral Breakdown Metrics */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#14171F]/70 px-3.5 py-2.5 text-xs">
                    <span className="text-[#9CA3AF]">
                      50-50 Elimination Net ROI
                    </span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                      +{report.summary_metrics.fifty_fifty_net_roi_marks.toFixed(2)}{' '}
                      M
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#14171F]/70 px-3.5 py-2.5 text-xs">
                    <span className="text-[#9CA3AF]">
                      Right → Wrong Switches
                    </span>
                    <span className="font-mono font-semibold text-rose-400 tabular-nums">
                      {report.summary_metrics.right_to_wrong_switches} (-16.0 M)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#14171F]/70 px-3.5 py-2.5 text-xs">
                    <span className="text-[#9CA3AF]">
                      Bouncer Ego-Trap Rate
                    </span>
                    <span className="font-mono font-semibold text-amber-400 tabular-nums">
                      {report.summary_metrics.bouncer_trap_rate_pct}% attempted
                    </span>
                  </div>
                </div>

                {/* Dominant Root-Cause Callout */}
                <div className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>#1 Behavioral Leak · </span>
                    <span className="truncate">
                      {report.summary_metrics.dominant_mistake_category}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                    Lock first instinct on 50-50s after 55 seconds and hard-skip
                    zero-anchor Bouncers to recover{' '}
                    <strong className="font-mono text-[#F5F5F7] tabular-nums">
                      +{recoverableMarks} marks
                    </strong>{' '}
                    without adding a single new book.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* LIVE PYQ SIGNAL PREVIEW DEMO                                      */}
        {/* ================================================================= */}
        <div className="pb-12 sm:pb-16">
          <LiveTrapPreview />
        </div>

        {/* ================================================================= */}
        {/* 4 DIAGNOSTIC PILLARS                                              */}
        {/* ================================================================= */}
        <section
          id="diagnostic-pillars"
          className="border-y border-white/[0.07] bg-[#0C0E13] py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-400">
                <BarChart3 className="h-3.5 w-3.5" />
                Why Behavioral Telemetry Beats Static Scorecards
              </div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#F5F5F7] sm:text-3xl">
                Four Engines Built Exclusively for UPSC Prelims Elimination
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {DIAGNOSTIC_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] transition hover:border-emerald-500/35"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#14171F] text-emerald-400">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                          {pillar.badge}
                        </span>
                      </div>
                      <h3 className="mt-5 text-[15px] font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#9CA3AF]">
                        {pillar.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-white/[0.06] pt-3.5 font-mono text-xs font-medium text-emerald-400 tabular-nums">
                      {pillar.metric}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* INTERACTIVE TEST HUB (5 TABS)                                     */}
        {/* ================================================================= */}
        <TestHub
          initialQuizzes={initialQuizzes}
          initialQuestions={SEED_QUESTIONS}
        />

        {/* ================================================================= */}
        {/* SUNDAY WEEKLY PULSE COACHING PREVIEW                              */}
        {/* ================================================================= */}
        <section
          id="sunday-coaching"
          className="border-y border-white/[0.07] bg-[#0C0E13] py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
                      Automated Sunday Weekly Pulse
                    </div>
                    <h3 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7] sm:text-lg">
                      Weekly Prelims Behavioral Prescription{' '}
                      <span className="font-mono text-xs font-normal text-[#9CA3AF] tabular-nums">
                        ({report.week_start} → {report.week_end})
                      </span>
                    </h3>
                  </div>
                </div>
                <span className="self-start rounded-full border border-white/[0.08] bg-[#14171F] px-3 py-1 font-mono text-[11px] text-[#D1D5DB] tabular-nums sm:self-auto">
                  {report.summary_metrics.questions_analyzed} Qs Audited
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-7">
                  <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                    Root-Cause Diagnosis
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#D1D5DB]">
                    {report.root_cause_diagnosis}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-4 md:col-span-5">
                  <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                    Weakest PYQ Concept Clusters
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs text-[#D1D5DB]">
                    {report.summary_metrics.weakest_concept_clusters.map(
                      (cluster) => (
                        <li key={cluster} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{cluster}</span>
                        </li>
                      )
                    )}
                  </ul>
                  <Link
                    href="/weekly-reports"
                    className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                  >
                    Open Weekly Pulse Reports
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* PRICING SECTION (₹399 vs ₹599 BIRTHDAY FOUNDING SEAT)             */}
        {/* ================================================================= */}
        <PricingSection />
      </main>

      <Footer />
    </div>
  );
}
