'use client';

import React, { useEffect } from 'react';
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
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { LiveTrapPreview } from '@/components/landing/LiveTrapPreview';
import PricingSection from '@/components/PricingSection';
import TestHub from '@/components/TestHub';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { uiCopy } from '@/lib/i18n/uiCopy';
import type { SAMPLE_WEEKLY_REPORT } from '@/data/seed_data';
import type { Question, QuizWithMeta } from '@/types/diagnostic';

const PILLAR_ICONS = [Scale, ShieldAlert, Brain, Mail] as const;

interface LandingPageClientProps {
  initialQuizzes: QuizWithMeta[];
  initialQuestions: Question[];
  sampleReport: typeof SAMPLE_WEEKLY_REPORT;
}

export default function LandingPageClient({
  initialQuizzes,
  initialQuestions,
  sampleReport,
}: LandingPageClientProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang];
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const recoverableMarks = (
    sampleReport.summary_metrics.avg_potential_score -
    sampleReport.summary_metrics.avg_net_score
  ).toFixed(1);

  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (!ref) return;
      if (!localStorage.getItem('sahitick_ref_v1')) {
        localStorage.setItem(
          'sahitick_ref_v1',
          JSON.stringify({ ref, landedAt: new Date().toISOString() })
        );
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      {/* Frosted Archival / Study Lamp Header */}
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
            <span className="sm:hidden">
              <SahiTickLogo compact />
            </span>
            <span className="hidden sm:inline-flex">
              <SahiTickLogo />
            </span>
            <span className="hidden rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E] lg:inline-block">
              {copy.nav.examBadge}
            </span>
          </Link>

          <nav
            className={`hidden items-center gap-6 text-xs font-medium text-[#5C564C] dark:text-[#A39B8E] md:flex ${
              isHi ? 'font-devanagari' : ''
            }`}
          >
            <a
              href="#test-hub"
              className="transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6]"
            >
              {copy.nav.testHub}
            </a>
            <Link
              href="/weekly-reports"
              className="transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6]"
            >
              {copy.nav.weeklyPulse}
            </Link>
            <Link
              href="/mistake-vault"
              className="hidden transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6] lg:inline-block"
            >
              {copy.nav.mistakeVault}
            </Link>
            <Link
              href="/report/demo"
              className="hidden transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6] xl:inline-block"
            >
              {copy.nav.sampleReport}
            </Link>
            <Link
              href="/pricing"
              className="transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6]"
            >
              {copy.nav.pricing}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <AuthHeaderActions hidePricingLink />
            <a
              href="#test-hub"
              className={`hidden items-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-[0_1px_2px_rgba(26,24,21,0.12)] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] sm:inline-flex ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              {copy.nav.freeDiagnostic}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ================================================================= */}
        {/* HERO SECTION (Archival Paper Grid + Editorial Typography)         */}
        {/* ================================================================= */}
        <section className="bg-paper-grid relative border-b border-[#DED5C3]/70 dark:border-[#2E2A24]/80">
          <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              {/* Left Column: Editorial Positioning */}
              <div className="lg:col-span-7">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-3.5 py-1.5 text-[11px] font-medium text-[#5C564C] shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#14532D] dark:bg-[#34A876]" />
                  <span>{copy.hero.badge}</span>
                </div>

                <h1
                  className={`mt-6 text-balance text-4xl leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-5xl lg:text-[56px] ${displayHeadingFont}`}
                >
                  {copy.hero.headlineBefore}
                  <span
                    className={`text-[#14532D] dark:text-[#34A876] ${
                      isHi ? '' : 'italic'
                    }`}
                  >
                    {copy.hero.headlineHighlight}
                  </span>
                  {copy.hero.headlineAfter}
                </h1>

                <p
                  className={`mt-6 max-w-xl text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-[16px] sm:leading-[1.68] ${bodyLangFont}`}
                >
                  {copy.hero.subtext}
                </p>

                {/* Key Precision Capabilities */}
                <div
                  className={`mt-7 grid grid-cols-1 gap-3 text-xs text-[#1A1815] dark:text-[#E5DFD3] sm:grid-cols-2 ${bodyLangFont}`}
                >
                  {copy.hero.bullets.map((item) => (
                    <div key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {/* Hero CTAs */}
                <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="#test-hub"
                    className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-6 py-3.5 text-sm font-semibold text-[#FBF8F1] shadow-[0_2px_6px_rgba(26,24,21,0.16)] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
                      isHi ? 'font-devanagari' : ''
                    }`}
                  >
                    {copy.hero.primaryCta}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <Link
                    href="/pricing"
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-6 py-3.5 text-sm font-medium text-[#1A1815] shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition hover:border-[#B45309]/45 hover:bg-[#EDE6D6]/70 active:scale-[0.98] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#D99B43]/50 dark:hover:bg-[#26231E] ${
                      isHi ? 'font-devanagari' : ''
                    }`}
                  >
                    <span>{copy.hero.secondaryCta}</span>
                    <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums dark:text-[#D99B43]">
                      ₹399 / ₹599
                    </span>
                  </Link>
                </div>

                <p
                  className={`mt-4 text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                >
                  {copy.hero.footnote}
                </p>
              </div>

              {/* Right Column: Archival Diagnostic Telemetry Sheet */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_8px_28px_rgba(26,24,21,0.07)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-6">
                  {/* Hairline Forest Accent */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
                  />

                  <div className="flex items-start justify-between gap-3 border-b border-[#DED5C3] pb-4 dark:border-[#2E2A24]">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C564C] dark:text-[#A39B8E]">
                        {copy.telemetry.eyebrow}
                      </div>
                      <h2
                        className={`mt-1 text-sm font-semibold tracking-[-0.01em] text-[#1A1815] dark:text-[#F3EFE6] ${
                          isHi ? 'font-devanagari' : ''
                        }`}
                      >
                        {copy.telemetry.title}
                      </h2>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#14532D]/25 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#14532D] tabular-nums dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                      <TrendingUp className="h-3 w-3" />+{recoverableMarks} M
                    </span>
                  </div>

                  {/* Actual vs Potential Score */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#DED5C3] bg-[#EDE6D6]/65 p-3.5 dark:border-[#2E2A24] dark:bg-[#26231E]">
                      <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                        {copy.telemetry.actualScore}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                        {sampleReport.summary_metrics.avg_net_score.toFixed(1)}
                        <span className="ml-1 text-xs font-normal text-[#5C564C] dark:text-[#A39B8E]">
                          / 200
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] font-medium text-[#B45309] dark:text-[#D99B43]">
                        {copy.telemetry.borderline}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.07] p-3.5 dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                      <div className="text-[11px] text-[#14532D] dark:text-[#6EE7B7]">
                        {copy.telemetry.potentialScore}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#14532D] tabular-nums dark:text-[#34A876]">
                        {sampleReport.summary_metrics.avg_potential_score.toFixed(
                          1
                        )}
                        <span className="ml-1 text-xs font-normal text-[#14532D]/60 dark:text-[#34A876]/60">
                          / 200
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] font-medium text-[#14532D] dark:text-[#34A876]">
                        {copy.telemetry.safeClearance}
                      </div>
                    </div>
                  </div>

                  {/* Behavioral Breakdown Metrics */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/75 px-3.5 py-2.5 text-xs dark:border-[#2E2A24] dark:bg-[#26231E]/80">
                      <span
                        className={`text-[#5C564C] dark:text-[#A39B8E] ${
                          isHi ? 'font-devanagari' : ''
                        }`}
                      >
                        {copy.telemetry.fiftyFiftyRoi}
                      </span>
                      <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                        +
                        {sampleReport.summary_metrics.fifty_fifty_net_roi_marks.toFixed(
                          2
                        )}{' '}
                        M
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/75 px-3.5 py-2.5 text-xs dark:border-[#2E2A24] dark:bg-[#26231E]/80">
                      <span
                        className={`text-[#5C564C] dark:text-[#A39B8E] ${
                          isHi ? 'font-devanagari' : ''
                        }`}
                      >
                        {copy.telemetry.rightToWrong}
                      </span>
                      <span className="font-mono font-semibold text-[#B91C1C] tabular-nums dark:text-[#E06C65]">
                        {sampleReport.summary_metrics.right_to_wrong_switches}{' '}
                        (-16.0 M)
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/75 px-3.5 py-2.5 text-xs dark:border-[#2E2A24] dark:bg-[#26231E]/80">
                      <span
                        className={`text-[#5C564C] dark:text-[#A39B8E] ${
                          isHi ? 'font-devanagari' : ''
                        }`}
                      >
                        {copy.telemetry.bouncerTrapRate}
                      </span>
                      <span className="font-mono font-semibold text-[#B45309] tabular-nums dark:text-[#D99B43]">
                        {sampleReport.summary_metrics.bouncer_trap_rate_pct}%{' '}
                        {copy.telemetry.attempted}
                      </span>
                    </div>
                  </div>

                  {/* Dominant Root-Cause Callout (No Raw Underscores) */}
                  <div className="mt-4 rounded-xl border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] p-3.5 dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#B91C1C] dark:text-[#E06C65]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{copy.telemetry.leakPrefix}</span>
                      <span className="truncate">
                        {copy.telemetry.dominantLeakLabel}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${bodyLangFont}`}
                    >
                      {copy.telemetry.leakBodyBefore}
                      <strong className="font-mono text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                        +{recoverableMarks} {copy.telemetry.marksSuffix}
                      </strong>
                      {copy.telemetry.leakBodyAfter}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* LIVE PYQ SIGNAL PREVIEW DEMO                                      */}
        {/* ================================================================= */}
        <div className="py-10 sm:py-14">
          <LiveTrapPreview />
        </div>

        {/* ================================================================= */}
        {/* 4 DIAGNOSTIC PILLARS                                              */}
        {/* ================================================================= */}
        <section
          id="diagnostic-pillars"
          className="border-y border-[#DED5C3] bg-[#EDE6D6]/55 py-20 dark:border-[#2E2A24] dark:bg-[#1A1815]/60"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div
                className={`mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876] ${
                  isHi ? 'font-devanagari tracking-normal normal-case' : ''
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                {copy.pillars.eyebrow}
              </div>
              <h2
                className={`text-2xl leading-[1.14] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl lg:text-4xl ${displayHeadingFont}`}
              >
                {copy.pillars.title}
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {copy.pillars.items.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx] ?? Scale;
                return (
                  <div
                    key={pillar.badge}
                    className="flex flex-col justify-between rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/40"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DED5C3] bg-[#EDE6D6] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#34A876]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                          {pillar.badge}
                        </span>
                      </div>
                      <h3
                        className={`mt-5 text-[15px] font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] ${
                          isHi ? 'font-devanagari' : ''
                        }`}
                      >
                        {pillar.title}
                      </h3>
                      <p
                        className={`mt-2.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                      >
                        {pillar.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-[#DED5C3] pt-3.5 font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:border-[#2E2A24] dark:text-[#34A876]">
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
          initialQuestions={initialQuestions}
        />

        {/* ================================================================= */}
        {/* SUNDAY WEEKLY PULSE COACHING PREVIEW                              */}
        {/* ================================================================= */}
        <section
          id="sunday-coaching"
          className="border-y border-[#DED5C3] bg-[#EDE6D6]/55 py-20 dark:border-[#2E2A24] dark:bg-[#1A1815]/60"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-[#DED5C3] pb-6 dark:border-[#2E2A24] sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#14532D]/25 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div
                      className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876] ${
                        isHi ? 'font-devanagari tracking-normal normal-case' : ''
                      }`}
                    >
                      {copy.weeklyPulse.eyebrow}
                    </div>
                    <h3
                      className={`mt-0.5 text-lg text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${displayHeadingFont}`}
                    >
                      {copy.weeklyPulse.title}{' '}
                      <span className="font-mono text-xs font-normal text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                        ({sampleReport.week_start} → {sampleReport.week_end})
                      </span>
                    </h3>
                  </div>
                </div>
                <span className="self-start rounded-full border border-[#DED5C3] bg-[#EDE6D6] px-3 py-1 font-mono text-[11px] font-medium text-[#1A1815] tabular-nums dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6] sm:self-auto">
                  {sampleReport.summary_metrics.questions_analyzed}{' '}
                  {copy.weeklyPulse.qsAudited}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-7">
                  <div
                    className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E] ${
                      isHi ? 'font-devanagari tracking-normal normal-case' : ''
                    }`}
                  >
                    {copy.weeklyPulse.rootCause}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#1A1815] dark:text-[#E5DFD3]">
                    {sampleReport.root_cause_diagnosis}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#26231E] md:col-span-5">
                  <div
                    className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E] ${
                      isHi ? 'font-devanagari tracking-normal normal-case' : ''
                    }`}
                  >
                    {copy.weeklyPulse.weakClusters}
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs text-[#1A1815] dark:text-[#E5DFD3]">
                    {sampleReport.summary_metrics.weakest_concept_clusters.map(
                      (cluster) => (
                        <li key={cluster} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309] dark:bg-[#D99B43]" />
                          <span>{cluster}</span>
                        </li>
                      )
                    )}
                  </ul>
                  <Link
                    href="/weekly-reports"
                    className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
                      isHi ? 'font-devanagari' : ''
                    }`}
                  >
                    {copy.weeklyPulse.cta}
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
