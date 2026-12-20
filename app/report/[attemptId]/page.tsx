'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Flame,
  Layers,
  Loader2,
  RotateCcw,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import FixLeaksUpgradeModal from '@/components/report/FixLeaksUpgradeModal';
import MarksLostChart from '@/components/report/MarksLostChart';
import QuestionReviewSection from '@/components/report/QuestionReviewSection';
import ShareScoreCard from '@/components/report/ShareScoreCard';
import { SignalPill } from '@/components/signals/SignalPill';
import { SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import {
  ALL_SIGNAL_CODES,
  GOLDEN_RULE,
  getQuestionSignals,
  type SignalCode,
} from '@/lib/signals';
import { canAccessFixMyLeaks, isProProfile } from '@/lib/accessControl';
import {
  createFixMyLeaksQuiz,
  DEMO_ATTEMPT_ID,
  getAttemptWithTelemetry,
  getLocalCustomQuizzes,
  updateLocalDemoProfileTier,
} from '@/lib/attemptStore';
import {
  MISTAKE_CATEGORY_META,
  reanalyzePersistedAttempt,
} from '@/lib/diagnosticEngine';
import {
  getActiveProfile,
  getQuizzesWithMeta,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type {
  Attempt,
  MistakeCategory,
  Profile,
  Question,
  QuestionTelemetry,
  Quiz,
  SelectionTier,
} from '@/types/diagnostic';

interface ReportPageProps {
  params: {
    attemptId: string;
  };
}

export default function AttemptReportPage({ params }: ReportPageProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [telemetry, setTelemetry] = useState<QuestionTelemetry[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>(SEED_QUESTIONS);
  const [allQuizzes, setAllQuizzes] = useState<Quiz[]>(SEED_QUIZZES);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [source, setSource] = useState<'supabase' | 'local' | 'demo' | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [fixLeaksBusy, setFixLeaksBusy] = useState(false);
  const [fixLeaksError, setFixLeaksError] = useState<string | null>(null);
  const [mistakeFilter, setMistakeFilter] = useState<
    'ALL' | 'WRONG_ONLY' | MistakeCategory
  >('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | SelectionTier>('ALL');

  useEffect(() => {
    let active = true;
    async function load() {
      const [attemptRes, catalogRes, profileRes] = await Promise.all([
        getAttemptWithTelemetry(params.attemptId),
        getQuizzesWithMeta(),
        getActiveProfile(),
      ]);
      if (!active) return;

      setAttempt(attemptRes.attempt);
      setTelemetry(attemptRes.telemetry);
      setSource(attemptRes.source);

      if (catalogRes.questions.length > 0) {
        const mergedQMap = new Map<string, Question>();
        for (const q of SEED_QUESTIONS) mergedQMap.set(q.id, q);
        for (const q of catalogRes.questions) mergedQMap.set(q.id, q);
        setAllQuestions(Array.from(mergedQMap.values()));
      }

      const customQuizzes = getLocalCustomQuizzes();
      const quizMap = new Map<string, Quiz>();
      for (const qz of SEED_QUIZZES) quizMap.set(qz.id, qz);
      for (const qz of catalogRes.quizzes) quizMap.set(qz.id, qz);
      for (const qz of customQuizzes) quizMap.set(qz.id, qz);
      setAllQuizzes(Array.from(quizMap.values()));

      setProfile(profileRes.profile);
      setProfileSource(profileRes.source);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [params.attemptId]);

  const questionLookup = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const quiz = useMemo(() => {
    if (!attempt) return null;
    return allQuizzes.find((q) => q.id === attempt.quiz_id) ?? null;
  }, [attempt, allQuizzes]);

  // Deterministically compute full engine output from questions + telemetry so
  // both fresh and historical attempts always get all analytics cards populated.
  const diagnostic = useMemo(() => {
    if (!attempt) return null;

    const orderedQuestions: Question[] = [];
    const seen = new Set<string>();

    if (telemetry.length > 0) {
      const sortedTelemetry = [...telemetry].sort(
        (a, b) => a.question_order - b.question_order
      );
      for (const row of sortedTelemetry) {
        const q = questionLookup.get(row.question_id);
        if (q && !seen.has(q.id)) {
          seen.add(q.id);
          orderedQuestions.push(q);
        }
      }
    }

    if (orderedQuestions.length === 0 && quiz) {
      for (const qId of quiz.question_ids) {
        const q = questionLookup.get(qId);
        if (q && !seen.has(q.id)) {
          seen.add(q.id);
          orderedQuestions.push(q);
        }
      }
    }

    return reanalyzePersistedAttempt(
      orderedQuestions,
      telemetry,
      quiz?.paper_type ?? 'GS_1'
    );
  }, [attempt, telemetry, questionLookup, quiz]);

  const signalBreakdown = useMemo(() => {
    if (!diagnostic) return [];
    const map = new Map<
      SignalCode,
      { code: SignalCode; total: number; caught: number; navigated: number }
    >();

    for (const res of diagnostic.question_results) {
      const codes = getQuestionSignals(res.question);
      for (const code of codes) {
        const entry = map.get(code) ?? {
          code,
          total: 0,
          caught: 0,
          navigated: 0,
        };
        entry.total += 1;
        if (res.is_correct === false) {
          entry.caught += 1;
        } else if (
          res.is_correct === true ||
          code === 'PURE_ROTE_SMART_SKIP'
        ) {
          entry.navigated += 1;
        }
        map.set(code, entry);
      }
    }

    return ALL_SIGNAL_CODES.map((code) => map.get(code)).filter(
      (item): item is NonNullable<typeof item> => Boolean(item)
    );
  }, [diagnostic]);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;

  async function launchFixMyLeaks(overridePro = false) {
    if (!attempt || !diagnostic) return;
    setFixLeaksError(null);
    const isProUser = overridePro || canAccessFixMyLeaks(authenticatedProfile);

    if (!isProUser) {
      setUpgradeModalOpen(true);
      return;
    }

    // Authenticated Supabase Pro user: generate canonical UUID quiz via server API
    if (profileSource === 'supabase' && isProProfile(profile)) {
      setFixLeaksBusy(true);
      try {
        const res = await fetch('/api/quizzes/fix-my-leaks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
        const body = (await res.json()) as {
          quizId?: string;
          url?: string;
          error?: string;
        };

        if (!res.ok || (!body.url && !body.quizId)) {
          throw new Error(
            body.error ?? 'Could not generate your Fix-My-Leaks quiz.'
          );
        }

        router.push(body.url ?? `/quiz/${body.quizId}?mode=practice`);
        return;
      } catch (err) {
        setFixLeaksBusy(false);
        setFixLeaksError(
          err instanceof Error
            ? err.message
            : 'Unable to build Fix-My-Leaks quiz right now. Please retry.'
        );
        return;
      }
    }

    // Strictly signed-out / offline local demo fallback
    const wrongQuestionIds = diagnostic.question_results
      .filter(
        (r) =>
          r.is_correct === false || r.selection_verdict === 'CUTOFF_LEAK_MISS'
      )
      .map((r) => r.question.id);

    const correctiveQuiz = createFixMyLeaksQuiz({
      sourceAttemptId: attempt.id,
      wrongQuestionIds,
      allQuestions,
      targetCount: 15,
    });

    router.push(`/quiz/${correctiveQuiz.id}?mode=practice`);
  }

  function handlePreviewProLocally() {
    const upgraded = updateLocalDemoProfileTier('COMPLETE_PRO');
    setProfile(upgraded);
    setProfileSource('local');
    setUpgradeModalOpen(false);
    void launchFixMyLeaks(true);
  }

  function handleJumpToMistakeFilter(category: MistakeCategory) {
    setMistakeFilter(category);
    setTierFilter('ALL');
    const el = document.getElementById('question-review');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#090A0D] text-[#D1D5DB]">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
        <p className="text-xs text-[#9CA3AF]">
          Running 8-Signal Behavioral Post-Mortem Engine…
        </p>
      </div>
    );
  }

  if (!attempt || !diagnostic) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090A0D] px-4">
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#101217] p-6 text-center ring-1 ring-inset ring-white/[0.04]">
          <h1 className="text-lg font-semibold text-[#F5F5F7]">
            Report Not Found
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
            No saved attempt was found for ID{' '}
            <code className="rounded bg-[#090A0D] px-1.5 py-0.5 font-mono text-[#D1D5DB]">
              {params.attemptId}
            </code>
            . Take a free diagnostic mock or open our live sample report.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href={`/report/${DEMO_ATTEMPT_ID}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View Sample Diagnostic Report
            </Link>
            <Link
              href="/#test-hub"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#14171F] px-4 py-2.5 text-xs font-semibold text-[#F5F5F7] transition hover:border-emerald-500/35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Test Hub
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { summary } = diagnostic;
  const recoverable = summary.marks_lost_audit.recoverable_marks_gap;
  const ff = summary.fifty_fifty_roi;
  const disc = summary.selection_discipline;
  const buckets = summary.bucket_performance;
  const paperType = quiz?.paper_type ?? 'GS_1';
  const isCsat = paperType === 'CSAT';
  const posMark = isCsat ? 2.5 : 2.0;
  const negMark = isCsat ? 0.83 : 0.66;
  const scoringSchemeLabel = isCsat
    ? 'UPSC CSAT (+2.5 / -0.83)'
    : 'UPSC GS-1 (+2.0 / -0.66)';
  const quizTitle = pickLang(
    lang,
    quiz?.title ?? 'UPSC Prelims Behavioral Diagnostic Audit',
    quiz?.title_hi
  );

  const mustDoHitPct =
    disc.must_do_total > 0
      ? Math.round((disc.must_do_correct / disc.must_do_total) * 100)
      : 0;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090A0D] text-[#F5F5F7]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/#test-hub"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#101217] text-[#9CA3AF] transition hover:border-emerald-500/35 hover:text-[#F5F5F7]"
              aria-label="Back to Test Hub"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                <Activity className="h-3 w-3" />
                Post-Mortem Audit
                {source === 'demo' && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] text-amber-300">
                    SAMPLE
                  </span>
                )}
              </div>
              <h1 className="truncate text-sm font-semibold text-[#F5F5F7] sm:text-base">
                {quizTitle}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle compact />
            <Link
              href="/mistake-vault"
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:border-emerald-500/35 hover:text-[#F5F5F7] sm:inline-flex"
            >
              <BookMarked className="h-3.5 w-3.5 text-emerald-400" />
              Mistake Vault
            </Link>
            <a
              href="#share-score-card"
              className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:border-emerald-500/35 hover:text-[#F5F5F7] md:inline-flex"
            >
              <Share2 className="h-3.5 w-3.5 text-emerald-400" />
              Share Card
            </a>
            <Link
              href={`/quiz/${attempt.quiz_id}?mode=practice`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Review in Practice</span>
              <span className="sm:hidden">Practice</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* ================================================================= */}
        {/* 1. HERO REALITY CHECK BANNER                                      */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/[0.08] blur-3xl"
          />

          <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Actual vs Potential Score Comparison */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-400">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Prelims Reality Check • {scoringSchemeLabel}
              </div>

              <div className="mt-4 flex flex-wrap items-end gap-5 sm:gap-8">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF]">
                    Actual Net Score
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums sm:text-5xl">
                      {diagnostic.net_score.toFixed(2)}
                    </span>
                    <span className="font-mono text-sm text-[#6B7280] tabular-nums">
                      / {diagnostic.max_score.toFixed(0)}
                    </span>
                  </div>
                </div>

                <div className="hidden pb-2 text-2xl font-semibold text-emerald-400 sm:block">
                  →
                </div>

                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                    Potential Score
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-emerald-400 tabular-nums sm:text-5xl">
                      {diagnostic.potential_score.toFixed(2)}
                    </span>
                    <span className="font-mono text-sm text-emerald-500/70 tabular-nums">
                      / {diagnostic.max_score.toFixed(0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Raw Stats Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono font-semibold text-emerald-300 tabular-nums">
                  {diagnostic.raw_correct} Correct (+
                  {(diagnostic.raw_correct * posMark).toFixed(isCsat ? 1 : 0)} M)
                </span>
                <span className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-mono font-semibold text-rose-300 tabular-nums">
                  {diagnostic.raw_wrong} Wrong (-
                  {summary.marks_lost_audit.total_negative_marks_lost.toFixed(2)}{' '}
                  M)
                </span>
                <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-slate-300 tabular-nums">
                  {diagnostic.skipped_count} Skipped
                </span>
                <span className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 font-mono text-slate-400 tabular-nums">
                  Avg {(summary.avg_time_per_question_ms / 1000).toFixed(1)}s / Q
                </span>
              </div>
            </div>

            {/* Right Callout Box: Exact Recoverable Gap */}
            <div className="rounded-2xl border border-rose-500/35 bg-gradient-to-b from-rose-950/35 to-slate-950/80 p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                  Recoverable Score Gap
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="mt-2 font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                {recoverable > 0 ? (
                  <>
                    <span className="text-rose-400">
                      +{recoverable.toFixed(2)} Marks
                    </span>{' '}
                    <span className="block text-base font-semibold text-slate-200 sm:text-lg">
                      Left on the Table
                    </span>
                  </>
                ) : (
                  <span className="text-emerald-300">
                    Zero Recoverable Traps
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1.5 border-t border-slate-800/90 pt-3 text-xs">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Avoid Second-Guessing Switches</span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    +
                    {summary.marks_lost_audit.recoverable_breakdown.second_guessing_trap.toFixed(
                      2
                    )}{' '}
                    M
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Avoid Keyword Blindness Slips</span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    +
                    {summary.marks_lost_audit.recoverable_breakdown.keyword_blindness.toFixed(
                      2
                    )}{' '}
                    M
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Skip Ego Bouncer Traps</span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                    +
                    {summary.marks_lost_audit.recoverable_breakdown.ego_bouncer_traps.toFixed(
                      2
                    )}{' '}
                    M
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 2. MARKS LOST AUDIT (RECHARTS DONUT/BAR) & 8-FACTOR CLASSIFIER    */}
        {/* ================================================================= */}
        <MarksLostChart
          summary={summary}
          paperType={paperType}
          onSelectMistakeFilter={handleJumpToMistakeFilter}
        />

        {/* ================================================================= */}
        {/* 3. 50-50 BATTLEGROUND CARD & SELECTION DISCIPLINE MATRIX          */}
        {/* ================================================================= */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* 50-50 Battleground Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber-400">
                  <Scale className="h-3.5 w-3.5" />
                  50-50 Battleground Audit
                </div>
                <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  Break-even: 24.8%
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">
                    50-50 Strike Rate
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
                    {ff.attempted > 0
                      ? `${ff.fifty_fifty_strike_rate.toFixed(1)}%`
                      : '—'}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                    {ff.correct} Wins • {ff.wrong} Losses
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">
                    50-50 Net ROI Marks
                  </div>
                  <div
                    className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
                      ff.fifty_fifty_net_roi > 0
                        ? 'text-emerald-400'
                        : ff.fifty_fifty_net_roi < 0
                          ? 'text-rose-400'
                          : 'text-slate-300'
                    }`}
                  >
                    {ff.fifty_fifty_net_roi > 0 ? '+' : ''}
                    {ff.fifty_fifty_net_roi.toFixed(2)} M
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                    ({ff.correct}×{posMark.toFixed(1)}) − ({ff.wrong}×
                    {negMark.toFixed(2)})
                  </div>
                </div>
              </div>

              {/* Visual Strike Rate Bar with 24.8% Break-Even Marker */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>0%</span>
                  <span className="font-mono text-amber-300">
                    UPSC Positive EV Threshold (24.8%)
                  </span>
                  <span>100%</span>
                </div>
                <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ff.verdict === 'KEEP_TAKING_RISKS'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : ff.verdict === 'TIGHTEN_ELIMINATION'
                          ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                          : 'bg-slate-700'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, ff.fifty_fifty_strike_rate))}%`,
                    }}
                  />
                  {/* Break-even vertical marker at 24.8% */}
                  <div
                    title="UPSC GS-1 Break-Even (24.8%)"
                    className="absolute bottom-0 top-0 w-0.5 bg-amber-300 shadow"
                    style={{ left: '24.8%' }}
                  />
                </div>
              </div>
            </div>

            {/* Clear Actionable Verdict Banner */}
            <div
              className={`mt-5 rounded-xl border p-3.5 ${
                ff.verdict === 'KEEP_TAKING_RISKS'
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : ff.verdict === 'TIGHTEN_ELIMINATION'
                    ? 'border-rose-500/35 bg-rose-500/10'
                    : 'border-slate-800 bg-slate-950/60'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {ff.verdict === 'KEEP_TAKING_RISKS' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span className="text-emerald-200">
                      Verdict: Keep taking 50-50 risks
                    </span>
                  </>
                ) : ff.verdict === 'TIGHTEN_ELIMINATION' ? (
                  <>
                    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                    <span className="text-rose-200">
                      Verdict: Tighten elimination before guessing
                    </span>
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="text-slate-200">
                      Verdict: Strike 2 options in exam mode to calibrate 50-50
                      ROI
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {ff.verdict === 'KEEP_TAKING_RISKS'
                  ? 'Your elimination intuition beats UPSC’s 24.8% break-even barrier. Trust your first educated pick once 2 options are genuinely eliminated.'
                  : ff.verdict === 'TIGHTEN_ELIMINATION'
                    ? 'Your 50-50 net ROI is currently negative or flat. Avoid forcing eliminations unless you have at least one verified statement anchor.'
                    : 'Use the strike-out button next to options to log genuine 50-50 battles across future mocks.'}
              </p>
            </div>
          </div>

          {/* Selection Discipline Matrix */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Selection Discipline Matrix
              </div>
              <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                Must-Do Accuracy: {mustDoHitPct}%
              </span>
            </div>
            <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
              Paper-Reading &amp; Bouncer Skipping Audit
            </h2>

            {/* 3 Core Matrix Counters (Responsive for narrow mobile viewports) */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3.5 text-center">
                <div className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums sm:text-3xl">
                  {disc.smart_bouncer_skips}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#F5F5F7]">
                  Smart Bouncer Skips
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#9CA3AF]">
                  Skipped &lt;25s
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-3.5 text-center">
                <div className="font-mono text-2xl font-semibold text-rose-400 tabular-nums sm:text-3xl">
                  {disc.ego_bouncer_traps}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-rose-100">
                  Ego Bouncer Traps
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-rose-300/80">
                  0 elim &amp; wrong (-{negMark.toFixed(2)})
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 text-center">
                <div className="font-mono text-2xl font-semibold text-amber-400 tabular-nums sm:text-3xl">
                  {disc.must_do_missed}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-amber-100">
                  Missed Must-Dos
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-amber-200/75">
                  Cutoff Leak Miss
                </div>
              </div>
            </div>

            {/* Detailed Discipline Metrics */}
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5">
                <span className="text-slate-300">
                  Must-Do Anchors Secured ({disc.must_do_total} total)
                </span>
                <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                  {disc.must_do_correct} / {disc.must_do_total}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5">
                <span className="text-slate-300">
                  Total Marks Leaked on Bouncers ({disc.bouncer_attempted_wrong}{' '}
                  wrong)
                </span>
                <span className="font-mono font-semibold text-rose-400 tabular-nums">
                  -{disc.marks_leaked_on_bouncers.toFixed(2)} M
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5">
                <span className="text-slate-300">
                  Option Switch Net Impact ({summary.overthinking_switches.right_to_wrong}{' '}
                  R→W / {summary.overthinking_switches.wrong_to_right} W→R)
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    summary.overthinking_switches.net_switch_impact_marks >= 0
                      ? 'text-emerald-300'
                      : 'text-rose-400'
                  }`}
                >
                  {summary.overthinking_switches.net_switch_impact_marks > 0
                    ? '+'
                    : ''}
                  {summary.overthinking_switches.net_switch_impact_marks.toFixed(
                    2
                  )}{' '}
                  M
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 3B. SAHITICK 8-SIGNAL BREAKDOWN                                   */}
        {/* ================================================================= */}
        {signalBreakdown.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3.5">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  8-Signal Breakdown
                </div>
                <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                  {lang === 'hi'
                    ? 'इस टेस्ट में 8-सिग्नल प्रदर्शन'
                    : 'How You Handled Each SahiTick Signal'}
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                {signalBreakdown.length} Signals Encountered
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {signalBreakdown.map((item) => (
                <div
                  key={item.code}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-3.5"
                >
                  <SignalPill code={item.code} />
                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-xs tabular-nums">
                    <span className="text-rose-400">
                      Caught (-ve): <strong>{item.caught}</strong>
                    </span>
                    <span className="text-emerald-400">
                      Navigated (+ve): <strong>{item.navigated}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p
              className={`mt-4 border-t border-white/[0.07] pt-3 text-xs font-medium text-[#9CA3AF] ${
                lang === 'hi' ? 'font-devanagari' : ''
              }`}
            >
              <span className="text-emerald-400">★</span> {GOLDEN_RULE[lang]}
            </p>
          </section>
        )}

        {/* ================================================================= */}
        {/* 4. 3-BUCKET PERFORMANCE SPLIT & SUBJECT/MODULE DRILL-DOWN TABLE   */}
        {/* ================================================================= */}
        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04] sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                <Layers className="h-3.5 w-3.5" />
                3-Bucket Content Audit &amp; Subject Drill-Down
              </div>
              <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                Verbatim PYQs vs Around-PYQ Peripheral Static vs Weekly CA
              </h2>
            </div>
          </div>

          {/* Explicit PYQ Memorization Flag */}
          {buckets.pyq_memorization_warning && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/45 bg-rose-500/10 p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-rose-200">
                    CRITICAL ROTE-PYQ FLAG
                  </span>
                  <span className="text-sm font-bold text-rose-200">
                    {buckets.pyq_memorization_message}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  You scored{' '}
                  <strong className="font-mono text-emerald-300">
                    {buckets.PYQ_15YR.accuracy_pct.toFixed(0)}%
                  </strong>{' '}
                  on verbatim 15-year PYQs, but dropped to{' '}
                  <strong className="font-mono text-rose-300">
                    {buckets.STATIC_AROUND_PYQ.accuracy_pct.toFixed(0)}%
                  </strong>{' '}
                  on peripheral Around-PYQ concepts from the exact same clusters.
                  UPSC rarely repeats stems verbatim—drill the adjacent clauses
                  next.
                </p>
              </div>
            </div>
          )}

          {/* 3-Bucket Cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {(
              [
                buckets.PYQ_15YR,
                buckets.STATIC_AROUND_PYQ,
                buckets.WEEKLY_CA,
              ] as const
            ).map((bucket) => (
              <div
                key={bucket.source_type}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                    {bucket.source_type}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {bucket.total} Qs
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-white">
                  {bucket.label}
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400">Accuracy</div>
                    <div className="font-mono text-2xl font-bold text-white tabular-nums">
                      {bucket.attempted > 0
                        ? `${bucket.accuracy_pct.toFixed(0)}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">Net Score</div>
                    <div
                      className={`font-mono text-xl font-bold tabular-nums ${
                        bucket.net_score > 0
                          ? 'text-emerald-400'
                          : bucket.net_score < 0
                            ? 'text-rose-400'
                            : 'text-slate-300'
                      }`}
                    >
                      {bucket.net_score > 0 ? '+' : ''}
                      {bucket.net_score.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2 font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>{bucket.correct}R</span>
                  <span>{bucket.wrong}W</span>
                  <span>{bucket.skipped}S</span>
                  <span>Max {bucket.max_score.toFixed(0)}M</span>
                </div>
              </div>
            ))}
          </div>

          {/* Subject / Module Drill-down Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Subject &amp; Module</th>
                  <th className="px-3 py-3 text-center">Qs</th>
                  <th className="px-3 py-3 text-center">R / W / S</th>
                  <th className="px-3 py-3 text-right">Accuracy</th>
                  <th className="px-3 py-3 text-right">Net Score</th>
                  <th className="px-3 py-3 text-right">Avg Time</th>
                  <th className="px-4 py-3">Dominant Leak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {summary.subject_module_breakdown.map((row) => (
                  <tr
                    key={`${row.subject}-${row.module_name}`}
                    className="transition hover:bg-slate-900/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">
                        {row.subject}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {row.module_name}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-slate-300 tabular-nums">
                      {row.total}
                    </td>
                    <td className="px-3 py-3 text-center font-mono tabular-nums">
                      <span className="text-emerald-400">{row.correct}</span>
                      <span className="text-slate-600"> / </span>
                      <span className="text-rose-400">{row.wrong}</span>
                      <span className="text-slate-600"> / </span>
                      <span className="text-slate-400">{row.skipped}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-200 tabular-nums">
                      {row.attempted > 0 ? `${row.accuracy_pct.toFixed(0)}%` : '—'}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold tabular-nums ${
                        row.net_score > 0
                          ? 'text-emerald-400'
                          : row.net_score < 0
                            ? 'text-rose-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {row.net_score > 0 ? '+' : ''}
                      {row.net_score.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-400 tabular-nums">
                      {(row.avg_time_ms / 1000).toFixed(1)}s
                    </td>
                    <td className="px-4 py-3">
                      {row.dominant_mistake ? (
                        <span className="inline-flex rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                          {MISTAKE_CATEGORY_META[row.dominant_mistake].shortLabel}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                          Clean
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 5. ACTION CTA BANNER — LAUNCH 15-Q FIX MY LEAKS QUIZ              */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#14171F] p-5 ring-1 ring-inset ring-white/[0.05] sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-400">
                <Zap className="h-3 w-3" />
                Adaptive Behavioral Remediation
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-[#F5F5F7] sm:text-xl">
                Turn Your +{recoverable.toFixed(2)} Leaked Marks Into Locked
                Cutoff Points
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                Auto-assembles a targeted 15-question corrective drill from your
                wrong answers, missed Must-Dos, and surrounding Around-PYQ
                concept clusters—with trap-keyword practice coaching built in.
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={fixLeaksBusy}
                onClick={() => void launchFixMyLeaks()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-60"
              >
                {fixLeaksBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building 15-Q Fix My Leaks…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Launch 15-Q Fix My Leaks Quiz
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
          {fixLeaksError && (
            <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {fixLeaksError}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* 6. SHAREABLE REALITY CHECK CARD (HTML5 CANVAS PNG GENERATOR)      */}
        {/* ================================================================= */}
        <ShareScoreCard
          quizTitle={quizTitle}
          netScore={diagnostic.net_score}
          potentialScore={diagnostic.potential_score}
          maxScore={diagnostic.max_score}
          rawCorrect={diagnostic.raw_correct}
          rawWrong={diagnostic.raw_wrong}
          skippedCount={diagnostic.skipped_count}
          summary={summary}
          submittedAt={attempt.submitted_at}
        />

        {/* ================================================================= */}
        {/* 7. TRAP-HIGHLIGHTED QUESTION REVIEW                               */}
        {/* ================================================================= */}
        <QuestionReviewSection
          results={diagnostic.question_results}
          questionLookup={questionLookup}
          mistakeFilter={mistakeFilter}
          onMistakeFilterChange={setMistakeFilter}
          tierFilter={tierFilter}
          onTierFilterChange={setTierFilter}
        />
      </main>

      <FixLeaksUpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        recoverableMarks={recoverable}
        wrongCount={diagnostic.raw_wrong}
        onUpgradeSuccess={(updatedProfile) => {
          setProfile(updatedProfile);
          setProfileSource('supabase');
          setUpgradeModalOpen(false);
          void launchFixMyLeaks(true);
        }}
        onPreviewProLocally={handlePreviewProLocally}
      />
    </div>
  );
}
