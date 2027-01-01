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
  Compass,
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
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import { canAccessFixMyLeaks, isProProfile } from '@/lib/accessControl';
import {
  createFixMyLeaksQuiz,
  DEMO_ATTEMPT_ID,
  claimGuestAttemptToSupabase,
  getAttemptWithTelemetry,
  getLocalCustomQuizzes,
  updateLocalDemoProfileTier,
} from '@/lib/attemptStore';
import {
  MISTAKE_CATEGORY_META,
  reanalyzePersistedAttempt,
} from '@/lib/diagnosticEngine';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  ALL_SIGNAL_CODES,
  GOLDEN_RULE,
  getQuestionSignals,
  type SignalCode,
} from '@/lib/signals';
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
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.report;
  const bodyLangFont = isHi ? 'font-devanagari' : '';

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
  const [claimedNotice, setClaimedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      // Guest -> account auto-claim: runs BEFORE loading so the freshly signed-in
      // user can read the attempt that was created while signed out.
      let justClaimed = false;
      const claimTarget = new URLSearchParams(window.location.search).get(
        'claim_guest'
      );
      if (claimTarget && claimTarget === params.attemptId) {
        justClaimed = await claimGuestAttemptToSupabase(params.attemptId);
        if (active) {
          router.replace(`/report/${params.attemptId}`);
        }
      }

      const [attemptRes, catalogRes, profileRes] = await Promise.all([
        getAttemptWithTelemetry(params.attemptId),
        getQuizzesWithMeta(),
        getActiveProfile(),
      ]);
      if (!active) return;

      setClaimedNotice(justClaimed);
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
        <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
        <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
          Running 8-Signal Behavioral Post-Mortem Engine…
        </p>
      </div>
    );
  }

  if (!attempt || !diagnostic) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F1E7] px-4 dark:bg-[#141311]">
        <div className="w-full max-w-md rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 text-center shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <h1 className="text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            Report Not Found
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
            No saved attempt was found for ID{' '}
            <code className="rounded bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[#1A1815] dark:bg-[#141311] dark:text-[#E5DFD3]">
              {params.attemptId}
            </code>
            . Take a free diagnostic mock or open our live sample report.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href={`/report/${DEMO_ATTEMPT_ID}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View Sample Diagnostic Report
            </Link>
            <Link
              href="/#test-hub"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-4 py-2.5 text-xs font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6]"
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

  const mistakeSaveCount = diagnostic.question_results.filter(
    (r) => r.is_correct === false || r.telemetry.confidence_tag === 'GUESS'
  ).length;
  const isGuestViewer =
    isSupabaseConfigured && profileSource !== 'supabase' && source !== 'demo';
  const claimHref = `/login?next=${encodeURIComponent(
    `/report/${params.attemptId}?claim_guest=${params.attemptId}`
  )}`;

  const mustDoHitPct =
    disc.must_do_total > 0
      ? Math.round((disc.must_do_correct / disc.must_do_total) * 100)
      : 0;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/#test-hub"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              aria-label="Back to Test Hub"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                <Activity className="h-3 w-3" />
                {copy.eyebrow}
                {source === 'demo' && (
                  <span className="rounded bg-[#B45309]/15 px-1.5 py-0.5 text-[9px] text-[#B45309] dark:bg-[#D99B43]/18 dark:text-[#D99B43]">
                    {copy.sample}
                  </span>
                )}
              </div>
              <h1
                className={`truncate text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${bodyLangFont}`}
              >
                {quizTitle}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href="/mistake-vault"
              className={`hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#1A1815] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] sm:inline-flex ${bodyLangFont}`}
            >
              <BookMarked className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {copy.mistakeVault}
            </Link>
            <a
              href="#share-score-card"
              className={`hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#1A1815] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] md:inline-flex ${bodyLangFont}`}
            >
              <Share2 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {copy.shareCard}
            </a>
            <Link
              href={
                attempt.quiz_id
                  ? `/quiz/${attempt.quiz_id}?mode=practice`
                  : attempt.session_source === 'MAPPING'
                    ? '/mapping'
                    : '/explore'
              }
              className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copy.reviewPractice}</span>
              <span className="sm:hidden">{copy.practice}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* ================================================================= */}
        {/* 1. HERO REALITY CHECK BANNER                                      */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden rounded-3xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_6px_24px_rgba(26,24,21,0.06)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
          />

          <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Actual vs Potential Score Comparison */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#14532D]/25 bg-[#14532D]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <Flame className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                {copy.realityCheck} • {scoringSchemeLabel}
              </div>

              <div className="mt-4 flex flex-wrap items-end gap-5 sm:gap-8">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                    {copy.actualNetScore}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-5xl">
                      {diagnostic.net_score.toFixed(2)}
                    </span>
                    <span className="font-mono text-sm text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                      / {diagnostic.max_score.toFixed(0)}
                    </span>
                  </div>
                </div>

                <div className="hidden pb-2 text-2xl font-semibold text-[#14532D] dark:text-[#34A876] sm:block">
                  →
                </div>

                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                    {copy.potentialScore}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold tracking-tight text-[#14532D] tabular-nums dark:text-[#34A876] sm:text-5xl">
                      {diagnostic.potential_score.toFixed(2)}
                    </span>
                    <span className="font-mono text-sm text-[#14532D]/60 tabular-nums dark:text-[#34A876]/70">
                      / {diagnostic.max_score.toFixed(0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Raw Stats Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1 font-mono font-semibold text-[#14532D] tabular-nums dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  {diagnostic.raw_correct} Correct (+
                  {(diagnostic.raw_correct * posMark).toFixed(isCsat ? 1 : 0)}{' '}
                  M)
                </span>
                <span className="rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2.5 py-1 font-mono font-semibold text-[#B91C1C] tabular-nums dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                  {diagnostic.raw_wrong} Wrong (-
                  {summary.marks_lost_audit.total_negative_marks_lost.toFixed(
                    2
                  )}{' '}
                  M)
                </span>
                <span className="rounded-lg border border-[#DED5C3] bg-[#EDE6D6] px-2.5 py-1 font-mono text-[#1A1815] tabular-nums dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                  {diagnostic.skipped_count} Skipped
                </span>
                <span className="rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1 font-mono text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                  Avg {(summary.avg_time_per_question_ms / 1000).toFixed(1)}s /
                  Q
                </span>
              </div>
            </div>

            {/* Right Callout Box: Exact Recoverable Gap */}
            <div className="rounded-2xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] p-5 dark:border-[#E06C65]/35 dark:bg-[#E06C65]/10 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C] dark:text-[#E06C65]">
                  {copy.recoverableGap}
                </span>
                <TrendingUp className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
              </div>

              <div className="mt-2 font-mono text-2xl font-extrabold text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-3xl">
                {recoverable > 0 ? (
                  <>
                    <span className="text-[#B91C1C] dark:text-[#E06C65]">
                      +{recoverable.toFixed(2)} Marks
                    </span>{' '}
                    <span
                      className={`block text-base font-semibold text-[#1A1815] dark:text-[#E5DFD3] sm:text-lg ${bodyLangFont}`}
                    >
                      {copy.leftOnTable}
                    </span>
                  </>
                ) : (
                  <span className="text-[#14532D] dark:text-[#34A876]">
                    {copy.zeroTraps}
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1.5 border-t border-[#B91C1C]/20 pt-3 text-xs dark:border-[#E06C65]/20">
                <div className="flex items-center justify-between text-[#1A1815] dark:text-[#E5DFD3]">
                  <span>Avoid Second-Guessing Switches</span>
                  <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                    +
                    {summary.marks_lost_audit.recoverable_breakdown.second_guessing_trap.toFixed(
                      2
                    )}{' '}
                    M
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#1A1815] dark:text-[#E5DFD3]">
                  <span>Avoid Keyword Blindness Slips</span>
                  <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                    +
                    {summary.marks_lost_audit.recoverable_breakdown.keyword_blindness.toFixed(
                      2
                    )}{' '}
                    M
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#1A1815] dark:text-[#E5DFD3]">
                  <span>Skip Ego Bouncer Traps</span>
                  <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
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
        {claimedNotice && (
          <div className="flex justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved to your Mistake Vault
            </span>
          </div>
        )}

        {isGuestViewer && (
          <section className="flex flex-col gap-4 rounded-2xl border border-[#14532D]/35 bg-[#FBF8F1] p-5 dark:border-[#34A876]/35 dark:bg-[#1D1B18] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <BookMarked className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <div>
                <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                  {mistakeSaveCount > 0 ? (
                    <>
                      Save these{' '}
                      <span className="metric-num font-mono">
                        {mistakeSaveCount}
                      </span>{' '}
                      mistakes to your 7/11/21 Mistake Vault (Free)
                    </>
                  ) : (
                    'Save this audit to your 7/11/21 Mistake Vault (Free)'
                  )}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                  Keep this audit, unlock your adaptive Prelims 2027 plan &amp;
                  track -0.66 leaks across 2,100+ PYQs.
                </p>
              </div>
            </div>
            <Link
              href={claimHref}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
            >
              Save Free &amp; Continue →
            </Link>
          </section>
        )}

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
          <div className="flex flex-col justify-between rounded-2xl border border-[#B45309]/30 bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#D99B43]/30 dark:bg-[#1D1B18] lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                  <Scale className="h-3.5 w-3.5" />
                  50-50 Battleground Audit
                </div>
                <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                  Break-even: 24.8%
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                  <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    50-50 Strike Rate
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                    {ff.attempted > 0
                      ? `${ff.fifty_fifty_strike_rate.toFixed(1)}%`
                      : '—'}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {ff.correct} Wins • {ff.wrong} Losses
                  </div>
                </div>

                <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                  <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    50-50 Net ROI Marks
                  </div>
                  <div
                    className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
                      ff.fifty_fifty_net_roi > 0
                        ? 'text-[#14532D] dark:text-[#34A876]'
                        : ff.fifty_fifty_net_roi < 0
                          ? 'text-[#B91C1C] dark:text-[#E06C65]'
                          : 'text-[#5C564C] dark:text-[#A39B8E]'
                    }`}
                  >
                    {ff.fifty_fifty_net_roi > 0 ? '+' : ''}
                    {ff.fifty_fifty_net_roi.toFixed(2)} M
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    ({ff.correct}×{posMark.toFixed(1)}) − ({ff.wrong}×
                    {negMark.toFixed(2)})
                  </div>
                </div>
              </div>

              {/* Visual Strike Rate Bar with 24.8% Break-Even Marker */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                  <span>0%</span>
                  <span className="font-mono font-medium text-[#B45309] dark:text-[#D99B43]">
                    UPSC Positive EV Threshold (24.8%)
                  </span>
                  <span>100%</span>
                </div>
                <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#EDE6D6] ring-1 ring-[#DED5C3] dark:bg-[#26231E] dark:ring-[#2E2A24]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ff.verdict === 'KEEP_TAKING_RISKS'
                        ? 'bg-[#14532D] dark:bg-[#34A876]'
                        : ff.verdict === 'TIGHTEN_ELIMINATION'
                          ? 'bg-[#B91C1C] dark:bg-[#E06C65]'
                          : 'bg-[#A39B8E]'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, ff.fifty_fifty_strike_rate))}%`,
                    }}
                  />
                  <div
                    title="UPSC GS-1 Break-Even (24.8%)"
                    className="absolute bottom-0 top-0 w-0.5 bg-[#B45309] shadow dark:bg-[#D99B43]"
                    style={{ left: '24.8%' }}
                  />
                </div>
              </div>
            </div>

            {/* Actionable Verdict Banner */}
            <div
              className={`mt-5 rounded-xl border p-3.5 ${
                ff.verdict === 'KEEP_TAKING_RISKS'
                  ? 'border-[#14532D]/30 bg-[#14532D]/10 dark:border-[#34A876]/35 dark:bg-[#34A876]/12'
                  : ff.verdict === 'TIGHTEN_ELIMINATION'
                    ? 'border-[#B91C1C]/30 bg-[#B91C1C]/10 dark:border-[#E06C65]/35 dark:bg-[#E06C65]/12'
                    : 'border-[#DED5C3] bg-[#F6F1E7] dark:border-[#2E2A24] dark:bg-[#141311]/70'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {ff.verdict === 'KEEP_TAKING_RISKS' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span className="text-[#14532D] dark:text-[#6EE7B7]">
                      Verdict: Keep taking 50-50 risks
                    </span>
                  </>
                ) : ff.verdict === 'TIGHTEN_ELIMINATION' ? (
                  <>
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-[#E06C65]" />
                    <span className="text-[#991B1B] dark:text-[#F2ABA6]">
                      Verdict: Tighten elimination before guessing
                    </span>
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4 shrink-0 text-[#5C564C] dark:text-[#A39B8E]" />
                    <span className="text-[#1A1815] dark:text-[#E5DFD3]">
                      Verdict: Strike 2 options in exam mode to calibrate 50-50
                      ROI
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
                {ff.verdict === 'KEEP_TAKING_RISKS'
                  ? 'Your elimination intuition beats UPSC’s 24.8% break-even barrier. Trust your first educated pick once 2 options are genuinely eliminated.'
                  : ff.verdict === 'TIGHTEN_ELIMINATION'
                    ? 'Your 50-50 net ROI is currently negative or flat. Avoid forcing eliminations unless you have at least one verified statement anchor.'
                    : 'Use the strike-out button next to options to log genuine 50-50 battles across future mocks.'}
              </p>
            </div>
          </div>

          {/* Selection Discipline Matrix */}
          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Selection Discipline Matrix
              </div>
              <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                Must-Do Accuracy: {mustDoHitPct}%
              </span>
            </div>
            <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
              Paper-Reading &amp; Bouncer Skipping Audit
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.06] p-3.5 text-center dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                <div className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums dark:text-[#34A876] sm:text-3xl">
                  {disc.smart_bouncer_skips}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  Smart Bouncer Skips
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                  Skipped &lt;25s
                </div>
              </div>

              <div className="rounded-xl border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] p-3.5 text-center dark:border-[#E06C65]/30 dark:bg-[#E06C65]/10">
                <div className="font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums dark:text-[#E06C65] sm:text-3xl">
                  {disc.ego_bouncer_traps}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#991B1B] dark:text-[#F2ABA6]">
                  Ego Bouncer Traps
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#B91C1C]/80 dark:text-[#E06C65]/80">
                  0 elim &amp; wrong (-{negMark.toFixed(2)})
                </div>
              </div>

              <div className="rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] p-3.5 text-center dark:border-[#D99B43]/30 dark:bg-[#D99B43]/10">
                <div className="font-mono text-2xl font-semibold text-[#B45309] tabular-nums dark:text-[#D99B43] sm:text-3xl">
                  {disc.must_do_missed}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#92400E] dark:text-[#F3D19B]">
                  Missed Must-Dos
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#B45309]/80 dark:text-[#D99B43]/80">
                  Cutoff Leak Miss
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                <span className="text-[#5C564C] dark:text-[#C5BEB2]">
                  Must-Do Anchors Secured ({disc.must_do_total} total)
                </span>
                <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                  {disc.must_do_correct} / {disc.must_do_total}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                <span className="text-[#5C564C] dark:text-[#C5BEB2]">
                  Total Marks Leaked on Bouncers ({disc.bouncer_attempted_wrong}{' '}
                  wrong)
                </span>
                <span className="font-mono font-semibold text-[#B91C1C] tabular-nums dark:text-[#E06C65]">
                  -{disc.marks_leaked_on_bouncers.toFixed(2)} M
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                <span className="text-[#5C564C] dark:text-[#C5BEB2]">
                  Option Switch Net Impact (
                  {summary.overthinking_switches.right_to_wrong} R→W /{' '}
                  {summary.overthinking_switches.wrong_to_right} W→R)
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    summary.overthinking_switches.net_switch_impact_marks >= 0
                      ? 'text-[#14532D] dark:text-[#34A876]'
                      : 'text-[#B91C1C] dark:text-[#E06C65]'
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
          <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3.5 dark:border-[#2E2A24]">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                  <Sparkles className="h-3.5 w-3.5" />
                  8-Signal Breakdown
                </div>
                <h2
                  className={`mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
                >
                  {copy.eightSignalTitle}
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                {signalBreakdown.length} Signals Encountered
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {signalBreakdown.map((item) => (
                <div
                  key={item.code}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]/75"
                >
                  <SignalPill code={item.code} />
                  <div className="flex items-center justify-between border-t border-[#DED5C3] pt-2.5 font-mono text-xs tabular-nums dark:border-[#2E2A24]">
                    <span className="text-[#B91C1C] dark:text-[#E06C65]">
                      Caught (-ve): <strong>{item.caught}</strong>
                    </span>
                    <span className="text-[#14532D] dark:text-[#34A876]">
                      Navigated (+ve): <strong>{item.navigated}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p
              className={`mt-4 border-t border-[#DED5C3] pt-3 text-xs font-medium text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E] ${bodyLangFont}`}
            >
              <span className="text-[#14532D] dark:text-[#34A876]">★</span>{' '}
              {GOLDEN_RULE[lang]}
            </p>
          </section>
        )}

        {/* ================================================================= */}
        {/* 4. 3-BUCKET PERFORMANCE SPLIT & SUBJECT/MODULE DRILL-DOWN TABLE   */}
        {/* ================================================================= */}
        <section className="space-y-4 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                <Layers className="h-3.5 w-3.5" />
                3-Bucket Content Audit &amp; Subject Drill-Down
              </div>
              <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                Verbatim PYQs vs Around-PYQ Peripheral Static vs Weekly CA
              </h2>
            </div>
          </div>

          {buckets.pyq_memorization_warning && (
            <div className="flex items-start gap-3 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/[0.07] p-4 dark:border-[#E06C65]/40 dark:bg-[#E06C65]/12">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C] dark:text-[#E06C65]" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#B91C1C]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#991B1B] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]">
                    CRITICAL ROTE-PYQ FLAG
                  </span>
                  <span className="text-sm font-bold text-[#991B1B] dark:text-[#F2ABA6]">
                    {buckets.pyq_memorization_message}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
                  You scored{' '}
                  <strong className="font-mono text-[#14532D] dark:text-[#34A876]">
                    {buckets.PYQ_15YR.accuracy_pct.toFixed(0)}%
                  </strong>{' '}
                  on verbatim 15-year PYQs, but dropped to{' '}
                  <strong className="font-mono text-[#B91C1C] dark:text-[#E06C65]">
                    {buckets.STATIC_AROUND_PYQ.accuracy_pct.toFixed(0)}%
                  </strong>{' '}
                  on peripheral Around-PYQ concepts from the exact same
                  clusters. UPSC rarely repeats stems verbatim—drill the
                  adjacent clauses next.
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
                className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]/75"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#34A876]">
                    {bucket.source_type.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {bucket.total} Qs
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  {bucket.label}
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <div className="text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                      Accuracy
                    </div>
                    <div className="font-mono text-2xl font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                      {bucket.attempted > 0
                        ? `${bucket.accuracy_pct.toFixed(0)}%`
                        : '—'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                      Net Score
                    </div>
                    <div
                      className={`font-mono text-xl font-bold tabular-nums ${
                        bucket.net_score > 0
                          ? 'text-[#14532D] dark:text-[#34A876]'
                          : bucket.net_score < 0
                            ? 'text-[#B91C1C] dark:text-[#E06C65]'
                            : 'text-[#5C564C] dark:text-[#A39B8E]'
                      }`}
                    >
                      {bucket.net_score > 0 ? '+' : ''}
                      {bucket.net_score.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[#DED5C3] pt-2 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:text-[#A39B8E]">
                  <span>{bucket.correct}R</span>
                  <span>{bucket.wrong}W</span>
                  <span>{bucket.skipped}S</span>
                  <span>Max {bucket.max_score.toFixed(0)}M</span>
                </div>
              </div>
            ))}
          </div>

          {/* Subject / Module Drill-down Table */}
          <div className="overflow-x-auto rounded-xl border border-[#DED5C3] bg-[#F6F1E7] dark:border-[#2E2A24] dark:bg-[#141311]/75">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#DED5C3] bg-[#EDE6D6]/75 font-mono text-[10px] uppercase tracking-wider text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                  <th className="px-4 py-3">Subject &amp; Module</th>
                  <th className="px-3 py-3 text-center">Qs</th>
                  <th className="px-3 py-3 text-center">R / W / S</th>
                  <th className="px-3 py-3 text-right">Accuracy</th>
                  <th className="px-3 py-3 text-right">Net Score</th>
                  <th className="px-3 py-3 text-right">Avg Time</th>
                  <th className="px-4 py-3">Dominant Leak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED5C3]/75 dark:divide-[#2E2A24]">
                {summary.subject_module_breakdown.map((row) => (
                  <tr
                    key={`${row.subject}-${row.module_name}`}
                    className="transition hover:bg-[#EDE6D6]/40 dark:hover:bg-[#26231E]/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                        {row.subject}
                      </div>
                      <div className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                        {row.module_name}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-[#1A1815] tabular-nums dark:text-[#E5DFD3]">
                      {row.total}
                    </td>
                    <td className="px-3 py-3 text-center font-mono tabular-nums">
                      <span className="text-[#14532D] dark:text-[#34A876]">
                        {row.correct}
                      </span>
                      <span className="text-[#A39B8E]"> / </span>
                      <span className="text-[#B91C1C] dark:text-[#E06C65]">
                        {row.wrong}
                      </span>
                      <span className="text-[#A39B8E]"> / </span>
                      <span className="text-[#5C564C] dark:text-[#A39B8E]">
                        {row.skipped}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-[#1A1815] tabular-nums dark:text-[#E5DFD3]">
                      {row.attempted > 0
                        ? `${row.accuracy_pct.toFixed(0)}%`
                        : '—'}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-mono font-bold tabular-nums ${
                        row.net_score > 0
                          ? 'text-[#14532D] dark:text-[#34A876]'
                          : row.net_score < 0
                            ? 'text-[#B91C1C] dark:text-[#E06C65]'
                            : 'text-[#5C564C] dark:text-[#A39B8E]'
                      }`}
                    >
                      {row.net_score > 0 ? '+' : ''}
                      {row.net_score.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                      {(row.avg_time_ms / 1000).toFixed(1)}s
                    </td>
                    <td className="px-4 py-3">
                      {row.dominant_mistake ? (
                        <span className="inline-flex rounded-md border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                          {
                            MISTAKE_CATEGORY_META[row.dominant_mistake]
                              .shortLabel
                          }
                        </span>
                      ) : (
                        <span className="inline-flex rounded-md border border-[#14532D]/25 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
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
        <section className="relative overflow-hidden rounded-2xl border border-[#14532D]/35 bg-[#EDE6D6]/75 p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#34A876]/35 dark:bg-[#26231E] sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <Zap className="h-3 w-3" />
                Adaptive Behavioral Remediation
              </div>
              <h2 className="mt-2 font-serif text-lg font-medium tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl">
                Turn Your +{recoverable.toFixed(2)} Leaked Marks Into Locked
                Cutoff Points
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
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
                className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-5 py-3 text-sm font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] active:scale-[0.98] disabled:opacity-60 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
              >
                {fixLeaksBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building 15-Q Fix My Leaks…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {copy.launchFixLeaks}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
          {fixLeaksError && (
            <div className="mt-3 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
              {fixLeaksError}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* 6. SHAREABLE REALITY CHECK CARD                                   */}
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
        {/* Atlas Recall Mode next-step card */}
        <section className="flex flex-col gap-3 rounded-2xl border border-[#1A1815]/80 bg-[#1A1815] p-5 text-[#FBF8F1] dark:border-[#F3EFE6]/30 dark:bg-[#F3EFE6] dark:text-[#141311] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Compass className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] opacity-75">
                2-MIN VISUAL DRILL
              </div>
              <h2 className="mt-0.5 text-base font-semibold tracking-[-0.015em]">
                Done auditing? Try 2-Minute Atlas Recall Mode
              </h2>
              <p className="mt-0.5 text-xs opacity-80">
                Pin National Parks, Rivers, Straits &amp; Ramsar Sites asked in
                UPSC PYQs.
              </p>
            </div>
          </div>
          <Link
            href="/mapping"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FBF8F1] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#EDE6D6] active:scale-[0.98] dark:bg-[#1A1815] dark:text-[#F3EFE6]"
          >
            Open Atlas Recall →
          </Link>
        </section>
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
