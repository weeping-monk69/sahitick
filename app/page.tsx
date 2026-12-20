import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Mail,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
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
    badge: 'Pillar 01',
    title: '50-50 ROI Audit',
    metric: '+11.33 Net Marks',
    description:
      'Every time you eliminate 2 options and tag 50-50, we compute your exact expected value (+2.00 vs -0.66) by subject—proving where to trust instinct and where to stop gambling.',
  },
  {
    icon: ShieldAlert,
    badge: 'Pillar 02',
    title: 'Must-Do vs Bouncer Discipline',
    metric: 'Stop -0.66 Bleed',
    description:
      'Every question is calibrated into Must-Do, 50-50, or Bouncer tiers. See how many marks you donate to ego-trap Bouncers versus easy Must-Dos skipped under pressure.',
  },
  {
    icon: Brain,
    badge: 'Pillar 03',
    title: '8-Factor Mistake Post-Mortem',
    metric: 'Clickstream Verified',
    description:
      'We log statement marks, option strikes, time-to-first-click, and Right→Wrong option switches to diagnose exact failure modes instead of vague "revise Polity" advice.',
  },
  {
    icon: Mail,
    badge: 'Pillar 04',
    title: 'Sunday Root-Cause Coaching Emails',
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
    <div className="relative min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      {/* Subtle Top Indigo Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(79,70,229,0.22),transparent)]"
      />

      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/40 bg-indigo-600/20 text-indigo-300">
              <Activity className="h-4 w-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-semibold tracking-tight text-white">
                PrelimsAudit
              </span>
              <span className="hidden rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block">
                CSE 2026
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-400 md:flex">
            <a
              href="#diagnostic-pillars"
              className="transition hover:text-white"
            >
              Diagnostic Engine
            </a>
            <a href="#test-hub" className="transition hover:text-white">
              Test Hub
            </a>
            <Link
              href="/report/demo"
              className="transition hover:text-white"
            >
              Sample Report
            </Link>
            <Link
              href="/mistake-vault"
              className="transition hover:text-white"
            >
              Mistake Vault
            </Link>
            <Link href="/pricing" className="transition hover:text-white">
              Pricing (₹399 / ₹599)
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <AuthHeaderActions />
            <a
              href="#test-hub"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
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
        <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Column: Positioning & Core Value Prop */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                UPSC Prelims Score-Booster &amp; Behavioral Diagnostic Engine
              </div>

              <h1 className="mt-5 text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
                Not Another Generic Test Series.{' '}
                <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  Audit the 16 Marks You Leak Every Prelims.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Most serious aspirants stuck at{' '}
                <span className="font-mono font-semibold text-white">
                  78–86 marks
                </span>{' '}
                don&apos;t fail from a shortage of PDFs—they bleed marks on
                uncalibrated 50-50 guesses, Bouncer ego traps, and last-second
                Right→Wrong option switches. PrelimsAudit instruments your
                elimination mechanics on authentic 15-Year PYQs and Around-PYQ
                satellite drills.
              </p>

              {/* Key Contrast Strip */}
              <div className="mt-6 grid grid-cols-1 gap-2.5 text-xs text-slate-300 sm:grid-cols-2">
                {[
                  '50-50 Elimination Net-ROI Calculator',
                  'Must-Do vs Bouncer Attempt Discipline',
                  '8-Factor Clickstream Mistake Post-Mortem',
                  'Sunday Root-Cause Coaching Emails',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Hero CTAs */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#test-hub"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 transition hover:bg-indigo-500"
                >
                  Start Free Baseline Diagnostic
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#pricing"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800 hover:text-white"
                >
                  Compare Passes (₹399 / ₹599)
                </a>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Includes 3 Free Trial Sets (Diagnostic Mock, 15-Yr PYQ Audit &amp;
                Around-PYQ Drill) • No credit card required.
              </p>
            </div>

            {/* Right Column: Live Behavioral Diagnostic Output Snapshot */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-[#0b1120]/95 p-5 shadow-2xl shadow-indigo-950/30 sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-indigo-400">
                      Sample Post-Mortem Telemetry
                    </div>
                    <h2 className="mt-0.5 text-sm font-semibold text-white">
                      Score Leakage &amp; Behavioral Audit
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                    <TrendingUp className="h-3 w-3" />+{recoverableMarks} M
                    Recoverable
                  </span>
                </div>

                {/* Actual vs Potential Score */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="text-[11px] text-slate-400">
                      Actual Net Score
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                      {report.summary_metrics.avg_net_score.toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        / 200
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-amber-400">
                      Borderline Cutoff Zone
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-3.5">
                    <div className="text-[11px] text-indigo-300">
                      Potential Score
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                      {report.summary_metrics.avg_potential_score.toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-indigo-300/60">
                        / 200
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-emerald-400">
                      Safe Prelims Clearance
                    </div>
                  </div>
                </div>

                {/* Behavioral Breakdown Metrics */}
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-300">
                      50-50 Elimination Net ROI
                    </span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                      +{report.summary_metrics.fifty_fifty_net_roi_marks.toFixed(
                        2
                      )}{' '}
                      marks
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-300">
                      Right → Wrong Option Switches
                    </span>
                    <span className="font-mono font-semibold text-rose-400 tabular-nums">
                      {report.summary_metrics.right_to_wrong_switches} switches
                      (-16.0 M swing)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-300">
                      Bouncer Ego-Trap Attempt Rate
                    </span>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums">
                      {report.summary_metrics.bouncer_trap_rate_pct}% attempted
                    </span>
                  </div>
                </div>

                {/* Dominant Root-Cause Callout */}
                <div className="mt-4 rounded-xl border border-rose-500/25 bg-rose-950/20 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    #1 Behavioral Leak:{' '}
                    <span className="font-mono">
                      {report.summary_metrics.dominant_mistake_category}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    Lock first instinct on 50-50s after 55 seconds and hard-skip
                    zero-anchor Bouncers to unlock{' '}
                    <strong className="text-white">
                      +{recoverableMarks} marks
                    </strong>{' '}
                    without reading a single new book.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 4 DIAGNOSTIC PILLARS                                              */}
        {/* ================================================================= */}
        <section
          id="diagnostic-pillars"
          className="border-y border-slate-800/80 bg-[#080d1a]/70 py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-indigo-400">
                <BarChart3 className="h-3.5 w-3.5" />
                Why Behavioral Telemetry Beats Static Scorecards
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Four Engines Built Exclusively for UPSC Prelims Elimination
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {DIAGNOSTIC_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0b1120] p-5 transition hover:border-indigo-500/40"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                          {pillar.badge}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {pillar.description}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-slate-800/80 pt-3 font-mono text-xs font-medium text-indigo-300">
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
        {/* SUNDAY ROOT-CAUSE COACHING EMAIL PREVIEW                          */}
        {/* ================================================================= */}
        <section
          id="sunday-coaching"
          className="border-y border-slate-800/80 bg-[#080d1a]/70 py-16"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-indigo-400">
                      Automated Sunday Root-Cause Coaching Digest
                    </div>
                    <h3 className="text-base font-semibold text-white sm:text-lg">
                      Weekly Prelims Behavioral Prescription ({report.week_start}{' '}
                      → {report.week_end})
                    </h3>
                  </div>
                </div>
                <span className="self-start rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300 sm:self-auto">
                  {report.summary_metrics.questions_analyzed} Qs Audited
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-7">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Root-Cause Diagnosis
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {report.root_cause_diagnosis}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 md:col-span-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Weakest PYQ Concept Clusters
                  </div>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                    {report.summary_metrics.weakest_concept_clusters.map(
                      (cluster) => (
                        <li key={cluster} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{cluster}</span>
                        </li>
                      )
                    )}
                  </ul>
                  <a
                    href="#test-hub"
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-600 hover:text-white"
                  >
                    Launch Recommended Fix-My-Leaks Drill
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* PRICING COMPARISON SECTION (₹499 vs ₹699)                         */}
        {/* ================================================================= */}
        <PricingSection />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#050811] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity className="h-4 w-4 text-indigo-400" />
            <span className="font-semibold text-slate-200">PrelimsAudit</span>
            <span>— UPSC Prelims Behavioral &amp; Elimination Engine</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#test-hub" className="hover:text-slate-300">
              Test Hub
            </a>
            <Link href="/pricing" className="hover:text-slate-300">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-slate-300">
              Sign In
            </Link>
            <span>Built for UPSC CSE 2026 Aspirants</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
