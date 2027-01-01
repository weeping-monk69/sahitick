'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { SEED_QUESTIONS } from '@/data/seed_data';
import { isProProfile } from '@/lib/accessControl';
import { createFixMyLeaksQuiz } from '@/lib/attemptStore';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import { buildDemoWeeklyAnalyses } from '@/lib/weeklyDemo';
import type { Profile, WeeklyAnalysis, WeeklyReport } from '@/types/diagnostic';

interface DisplayReport {
  key: string;
  week_start: string;
  week_end: string;
  diagnosis: string;
  analysis: WeeklyAnalysis | null;
  recommendedQuizId: string | null;
  emailed: boolean;
}

function signed(n: number, digits = 2): string {
  const v = Number(n.toFixed(digits));
  return v > 0 ? `+${v}` : `${v}`;
}

function fromReport(r: WeeklyReport): DisplayReport {
  return {
    key: r.id,
    week_start: r.week_start,
    week_end: r.week_end,
    diagnosis: r.root_cause_diagnosis,
    analysis: r.summary_metrics?.analysis ?? null,
    recommendedQuizId: r.recommended_quiz_id,
    emailed: Boolean(r.email_sent_at),
  };
}

export default function WeeklyReportsPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.weeklyReports;
  const navCopy = uiCopy[lang].nav;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  const [reports, setReports] = useState<DisplayReport[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const profileRes = await getActiveProfile();
    setProfile(profileRes.profile);
    setProfileSource(profileRes.source);

    const effectiveProfile =
      !isSupabaseConfigured || profileRes.source === 'supabase'
        ? profileRes.profile
        : null;
    const entitled = isProProfile(effectiveProfile);

    if (entitled) {
      const client = getSupabaseBrowserClient();
      if (client && profileRes.source === 'supabase') {
        try {
          const { data, error: fetchErr } = await client
            .from('weekly_reports')
            .select('*')
            .eq('user_id', profileRes.profile.id)
            .order('week_start', { ascending: false })
            .limit(26);

          if (!fetchErr && Array.isArray(data)) {
            setReports((data as WeeklyReport[]).map(fromReport));
            setLoading(false);
            return;
          }
        } catch {
          // Handle network error cleanly
        }
        setReports([]);
        setLoading(false);
        return;
      }

      const demo = buildDemoWeeklyAnalyses();
      setReports(
        demo.map((analysis) => ({
          key: analysis.week_start,
          week_start: analysis.week_start,
          week_end: analysis.week_end,
          diagnosis:
            analysis.root_cause?.message ?? analysis.win?.message ?? '',
          analysis,
          recommendedQuizId: null,
          emailed: false,
        }))
      );
      setLoading(false);
      return;
    }

    const sample = buildDemoWeeklyAnalyses().slice(0, 1);
    setReports(
      sample.map((analysis) => ({
        key: `sample-${analysis.week_start}`,
        week_start: analysis.week_start,
        week_end: analysis.week_end,
        diagnosis: analysis.root_cause?.message ?? analysis.win?.message ?? '',
        analysis,
        recommendedQuizId: null,
        emailed: false,
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReports();
    const client = getSupabaseBrowserClient();
    const { data: sub } = client
      ? client.auth.onAuthStateChange(() => {
          void loadReports();
        })
      : { data: { subscription: null } };

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, [loadReports]);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const isEntitledPro = isProProfile(authenticatedProfile);
  const isSignedInSupabase = isSupabaseConfigured && profileSource === 'supabase';

  async function startFixMyLeaks() {
    if (!isEntitledPro) {
      setUpgradeModalOpen(true);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (isSignedInSupabase) {
        const res = await fetch('/api/quizzes/fix-my-leaks', { method: 'POST' });
        const body = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !body.url) {
          throw new Error(body.error ?? 'Could not build quiz.');
        }
        router.push(body.url);
        return;
      }
      const quiz = createFixMyLeaksQuiz({
        sourceAttemptId: 'weekly-demo',
        wrongQuestionIds: SEED_QUESTIONS.slice(0, 6).map((q) => q.id),
        allQuestions: SEED_QUESTIONS,
      });
      router.push(`/quiz/${quiz.id}?mode=practice`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <SahiTickLogo />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href="/"
              className={`hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] sm:inline-flex ${bodyLangFont}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {navCopy.backHome}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <h1
          className={`text-3xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl ${displayHeadingFont}`}
        >
          {copy.title}
        </h1>
        <p
          className={`mt-2 text-sm text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
        >
          {copy.subtitle}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 p-3 text-sm text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-10 flex items-center gap-2 text-[#5C564C] dark:text-[#A39B8E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#14532D] dark:text-[#34A876]" />{' '}
            Loading reports…
          </div>
        ) : !isEntitledPro ? (
          <div className="mt-6 space-y-6">
            {/* Locked Pro Gate Card */}
            <section className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_4px_20px_rgba(26,24,21,0.06)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
              />
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  {copy.proBadge}
                </div>
                <h2
                  className={`mt-3 text-2xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayHeadingFont}`}
                >
                  {copy.unlockTitle}
                </h2>
                <p
                  className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
                >
                  {copy.unlockSubtitle}
                </p>

                <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setUpgradeModalOpen(true)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-6 py-3 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] sm:text-sm ${bodyLangFont}`}
                  >
                    <Sparkles className="h-4 w-4 text-[#D99B43]" />
                    {copy.claimSeat}
                  </button>
                  {isSupabaseConfigured && !isSignedInSupabase && (
                    <Link
                      href="/login?next=/weekly-reports"
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-5 py-3 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6] sm:text-sm ${bodyLangFont}`}
                    >
                      <LogIn className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
                      {copy.alreadyPro}
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* Locked Sample Report Preview */}
            {reports[0]?.analysis && (
              <section className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                    <Lock className="h-3 w-3" />
                    SAMPLE WEEKLY REPORT PREVIEW
                  </span>
                  <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                    Delivered every Sunday 8 PM IST
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 opacity-90 sm:grid-cols-4">
                  <Stat
                    label="Net score"
                    value={String(reports[0].analysis.current.net_score)}
                    sub={`${signed(reports[0].analysis.deltas.net_score)} WoW`}
                    good={reports[0].analysis.deltas.net_score >= 0}
                    icon
                  />
                  <Stat
                    label="50-50 strike"
                    value={`${reports[0].analysis.current.fifty_fifty_strike_rate}%`}
                    sub={signed(
                      reports[0].analysis.deltas.fifty_fifty_strike_rate,
                      1
                    )}
                    good={
                      reports[0].analysis.deltas.fifty_fifty_strike_rate >= 0
                    }
                  />
                  <Stat
                    label="Bouncer traps"
                    value={String(
                      reports[0].analysis.current.bouncer_trap_count
                    )}
                    sub={signed(
                      reports[0].analysis.deltas.bouncer_trap_count,
                      0
                    )}
                    good={reports[0].analysis.deltas.bouncer_trap_count <= 0}
                  />
                  <Stat
                    label="Avg reading"
                    value={`${reports[0].analysis.current.avg_reading_time_sec}s`}
                    sub={`${signed(reports[0].analysis.deltas.avg_reading_time_sec, 1)}s`}
                    good
                  />
                </div>

                {reports[0].analysis.root_cause && (
                  <div className="mt-4 rounded-xl border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] p-4 dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#B91C1C] dark:text-[#E06C65]">
                      Sample #1 Root-Cause Diagnosis
                    </div>
                    <div className="mt-1 text-base font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                      {reports[0].analysis.root_cause.title}
                    </div>
                    <p className="mt-1 text-xs text-[#5C564C] dark:text-[#C5BEB2]">
                      {reports[0].analysis.root_cause.message}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
                  <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                    Upgrade to unlock your personal weekly root-cause history
                    &amp; 1-click Fix-My-Leaks drills.
                  </span>
                  <button
                    type="button"
                    onClick={() => setUpgradeModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock Pro
                  </button>
                </div>
              </section>
            )}
          </div>
        ) : reports.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <p className="text-sm text-[#5C564C] dark:text-[#C5BEB2]">
              No weekly reports generated yet. Your first automated Sunday
              Root-Cause Coaching digest arrives on Sunday at 8 PM IST after you
              complete your weekly practice.
            </p>
            <button
              type="button"
              onClick={startFixMyLeaks}
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] disabled:opacity-60 dark:bg-[#F3EFE6] dark:text-[#141311]"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate 15-Question Fix-My-Leaks Quiz Now
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {reports.map((r, idx) => {
              const a = r.analysis;
              const up = (a?.deltas.net_score ?? 0) >= 0;
              return (
                <section
                  key={r.key}
                  className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-mono text-sm font-semibold text-[#1A1815] dark:text-[#E5DFD3]">
                      {r.week_start} → {r.week_end}
                      {idx === 0 && (
                        <span className="ml-2 rounded bg-[#14532D]/12 px-2 py-0.5 text-xs text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                          Latest
                        </span>
                      )}
                    </h2>
                    {r.emailed && (
                      <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                        Emailed
                      </span>
                    )}
                  </div>

                  {a ? (
                    <>
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat
                          label="Net score"
                          value={String(a.current.net_score)}
                          sub={`${signed(a.deltas.net_score)} WoW`}
                          good={up}
                          icon
                        />
                        <Stat
                          label="50-50 strike"
                          value={`${a.current.fifty_fifty_strike_rate}%`}
                          sub={signed(a.deltas.fifty_fifty_strike_rate, 1)}
                          good={a.deltas.fifty_fifty_strike_rate >= 0}
                        />
                        <Stat
                          label="Bouncer traps"
                          value={String(a.current.bouncer_trap_count)}
                          sub={signed(a.deltas.bouncer_trap_count, 0)}
                          good={a.deltas.bouncer_trap_count <= 0}
                        />
                        <Stat
                          label="Avg reading"
                          value={`${a.current.avg_reading_time_sec}s`}
                          sub={`${signed(a.deltas.avg_reading_time_sec, 1)}s`}
                          good
                        />
                      </div>

                      {a.root_cause ? (
                        <div className="mt-4 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] p-4 dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
                          <div className="text-xs font-bold uppercase tracking-wide text-[#B91C1C] dark:text-[#E06C65]">
                            #1 Root-Cause Diagnosis
                          </div>
                          <div className="mt-1 text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {a.root_cause.title}
                          </div>
                          <p className="mt-1 text-sm text-[#1A1815] dark:text-[#E5DFD3]">
                            {a.root_cause.message}
                          </p>
                          <p className="mt-2 text-xs text-[#5C564C] dark:text-[#A39B8E]">
                            {a.root_cause.evidence}
                          </p>
                        </div>
                      ) : a.win ? (
                        <div className="mt-4 rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.06] p-4 dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                          <div className="text-xs font-bold uppercase tracking-wide text-[#14532D] dark:text-[#34A876]">
                            Biggest Win
                          </div>
                          <div className="mt-1 text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {a.win.title}
                          </div>
                          <p className="mt-1 text-sm text-[#1A1815] dark:text-[#E5DFD3]">
                            {a.win.message}
                          </p>
                        </div>
                      ) : null}

                      {a.sunday_autopsy && a.sunday_autopsy.leaks.length > 0 && (
                        <div className="mt-4 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.05] p-4 dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F2ABA6]">
                              Sunday Mock Autopsy — Top{' '}
                              {a.sunday_autopsy.leaks.length} Leaks (-
                              {a.sunday_autopsy.top3_negative_marks_lost.toFixed(
                                2
                              )}{' '}
                              Bleed)
                            </span>
                            <span className="font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                              {a.sunday_autopsy.attempt_title}
                            </span>
                          </div>
                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {a.sunday_autopsy.leaks.map((leak, lIdx) => (
                              <Link
                                key={leak.micro_theme_slug}
                                href={`/explore?microTheme=${encodeURIComponent(leak.micro_theme_slug)}&topic=${encodeURIComponent(leak.micro_theme_slug)}`}
                                className="rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2 transition hover:border-[#B91C1C]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                              >
                                <div className="font-mono text-[10px] font-bold text-[#B91C1C] dark:text-[#F2ABA6]">
                                  #{lIdx + 1} · -
                                  {leak.negative_marks_lost.toFixed(2)} marks
                                </div>
                                <div className="mt-0.5 truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                                  {leak.micro_theme_name}
                                </div>
                                <div className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                                  {leak.wrong_count}/{leak.attempted_count}{' '}
                                  wrong · {leak.subject_name}
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {a.decay_radar && a.decay_radar.length > 0 && (
                        <div className="mt-4 rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.05] p-4 dark:border-[#D99B43]/30 dark:bg-[#D99B43]/10">
                          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#92400E] dark:text-[#F3D19B]">
                            Memory Decay Radar (Amber 11–14d &amp; Red 15–21d+)
                          </div>
                          <div className="mt-2 space-y-1.5">
                            {a.decay_radar.map((d) => (
                              <div
                                key={d.micro_theme_slug}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`h-2 w-2 rounded-full ${
                                      d.freshness === 'RED'
                                        ? 'bg-[#B91C1C] dark:bg-[#E06C65]'
                                        : 'bg-[#D97706] dark:bg-[#F59E0B]'
                                    }`}
                                  />
                                  <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                                    {d.micro_theme_name}
                                  </span>
                                  <span className="font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                                    ({d.status_label})
                                  </span>
                                </div>
                                <Link
                                  href={`/explore?microTheme=${encodeURIComponent(d.micro_theme_slug)}&topic=${encodeURIComponent(d.micro_theme_slug)}`}
                                  className="font-mono text-[11px] font-semibold text-[#14532D] hover:underline dark:text-[#6EE7B7]"
                                >
                                  Revise →
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {a.revision_digest && (
                        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311] sm:flex-row sm:items-center">
                          <div className="text-xs text-[#1A1815] dark:text-[#E5DFD3]">
                            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                              Upcoming 7/11/21 Revision Queue:
                            </span>{' '}
                            <strong>
                              {a.revision_digest.upcoming_7d_count}
                            </strong>{' '}
                            due this week ({a.revision_digest.due_now_count} due
                            now · {a.revision_digest.fresh_green_count} fresh ·{' '}
                            {a.revision_digest.fading_amber_count} fading ·{' '}
                            {a.revision_digest.decaying_red_count} decaying)
                          </div>
                          <Link
                            href="/planner"
                            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                          >
                            Open Monday Autopsy Plan →
                          </Link>
                        </div>
                      )}

                      <div className="mt-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-[#5C564C] dark:text-[#A39B8E]">
                          Top 3 weak concept clusters
                        </div>
                        {a.top_leaking_clusters.length === 0 ? (
                          <p className="mt-1 text-sm text-[#5C564C] dark:text-[#A39B8E]">
                            No leaking clusters.
                          </p>
                        ) : (
                          <ol className="mt-1 space-y-1 text-sm">
                            {a.top_leaking_clusters.map((c) => (
                              <li
                                key={c.concept_cluster}
                                className="text-[#1A1815] dark:text-[#E5DFD3]"
                              >
                                {c.concept_cluster}{' '}
                                <span className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                                  · {c.subject} · {c.wrong}/{c.attempted} wrong
                                </span>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-[#5C564C] dark:text-[#C5BEB2]">
                      {r.diagnosis}
                    </p>
                  )}

                  {idx === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (r.recommendedQuizId) {
                          router.push(
                            `/quiz/${r.recommendedQuizId}?mode=practice`
                          );
                        } else {
                          void startFixMyLeaks();
                        }
                      }}
                      disabled={busy}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1A1815] px-4 py-2.5 text-sm font-semibold text-[#FBF8F1] hover:bg-[#2E2A25] disabled:opacity-60 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Start My 15-Question Fix-My-Leaks Quiz
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        )}

        <UpgradeModal
          open={upgradeModalOpen}
          onClose={() => setUpgradeModalOpen(false)}
          triggerFeature="GENERAL"
          defaultTier="COMPLETE_PRO"
          onUpgradeSuccess={() => {
            setUpgradeModalOpen(false);
            void loadReports();
          }}
        />
      </main>

      <Footer />
    </div>
  );
}

function Stat(props: {
  label: string;
  value: string;
  sub: string;
  good: boolean;
  icon?: boolean;
}) {
  const Icon = props.good ? TrendingUp : TrendingDown;
  return (
    <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/75">
      <div className="text-[11px] uppercase tracking-wide text-[#5C564C] dark:text-[#A39B8E]">
        {props.label}
      </div>
      <div className="mt-0.5 font-mono text-xl font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
        {props.value}
      </div>
      <div
        className={`flex items-center gap-1 font-mono text-xs ${
          props.good
            ? 'text-[#14532D] dark:text-[#34A876]'
            : 'text-[#B91C1C] dark:text-[#E06C65]'
        }`}
      >
        {props.icon && <Icon className="h-3 w-3" />}
        {props.sub}
      </div>
    </div>
  );
}
