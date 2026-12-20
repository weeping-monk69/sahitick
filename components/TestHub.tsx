'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Flame,
  HelpCircle,
  Layers,
  Link2,
  Lock,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  evaluateQuizAccess,
  getRemainingFreeTrials,
  isProProfile,
  type PaidPlanTier,
} from '@/lib/accessControl';
import {
  getActiveProfile,
  getQuizzesWithMeta,
  isSupabaseConfigured,
  saveAttemptWithTelemetry,
} from '@/lib/supabaseClient';
import type {
  Attempt,
  ConfidenceTag,
  OptionKey,
  Profile,
  Question,
  QuestionTelemetry,
  QuizTier,
  QuizWithMeta,
  StatementMarkValue,
  TestHubTabKey,
} from '@/types/diagnostic';

interface TestHubProps {
  initialQuizzes: QuizWithMeta[];
  initialQuestions: Question[];
}

interface TabDefinition {
  key: TestHubTabKey;
  label: string;
  shortLabel: string;
  tier: QuizTier;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabDefinition[] = [
  {
    key: 'DIAGNOSTIC_MOCKS',
    label: 'Diagnostic & Full Mocks',
    shortLabel: 'Diagnostic Mocks',
    tier: 'FULL_MOCK',
    subtitle:
      'Calibrated GS-1 mocks that separate Must-Do anchors, 50-50 elimination traps, and Bouncers.',
    icon: Activity,
  },
  {
    key: 'PYQ_ARCHIVE',
    label: '15-Yr Verbatim PYQs',
    shortLabel: '15-Yr PYQs',
    tier: 'PYQ_ARCHIVE',
    subtitle:
      'Authentic verbatim UPSC CSE questions tagged with official keys, peer accuracy, and trap keywords.',
    icon: BookOpen,
  },
  {
    key: 'AROUND_PYQ_DRILLS',
    label: 'Around-PYQ Static Drills',
    shortLabel: 'Around-PYQ Drills',
    tier: 'MINI_DRILL',
    subtitle:
      'Fresh UPSC-style multi-statement questions anchored to past PYQ concept clusters and peripheral clauses.',
    icon: Compass,
  },
  {
    key: 'MODULE_TESTS',
    label: 'Module Tests',
    shortLabel: 'Module Tests',
    tier: 'MODULE_TEST',
    subtitle:
      'Subject & module deep dives blending verbatim PYQs, peripheral satellites, and static-linked news.',
    icon: Layers,
  },
  {
    key: 'WEEKLY_CA',
    label: 'Weekly Current Affairs',
    shortLabel: 'Weekly CA',
    tier: 'WEEKLY_CA',
    subtitle:
      'Zero trivia fluff. High-yield backward static linkage from weekly policy, RBI, and treaty developments.',
    icon: Newspaper,
  },
];

function formatMinutes(seconds: number): string {
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function createUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function TestHub({
  initialQuizzes,
  initialQuestions,
}: TestHubProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const [activeTab, setActiveTab] = useState<TestHubTabKey>('DIAGNOSTIC_MOCKS');
  const [quizzes, setQuizzes] = useState<QuizWithMeta[]>(initialQuizzes);
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');

  // Interactive Blueprint / Sample Question Preview Modal state
  const [previewQuiz, setPreviewQuiz] = useState<QuizWithMeta | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number>(0);
  const [statementMarks, setStatementMarks] = useState<
    Record<string, StatementMarkValue>
  >({});
  const [eliminatedOptions, setEliminatedOptions] = useState<OptionKey[]>([]);
  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [confidenceTag, setConfidenceTag] = useState<ConfidenceTag | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Paywall UpgradeModal state for gated quizzes
  const [upgradeModalQuiz, setUpgradeModalQuiz] = useState<{
    title: string;
    requiredTier: PaidPlanTier;
    isCsat: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [quizRes, profileRes] = await Promise.all([
        getQuizzesWithMeta(),
        getActiveProfile(),
      ]);
      if (!active) return;
      setQuizzes(quizRes.quizzes);
      setQuestions(quizRes.questions);
      setDataSource(quizRes.source);
      setProfile(profileRes.profile);
      setProfileSource(profileRes.source);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const activeTabDef = useMemo(
    () => TABS.find((t) => t.key === activeTab) ?? TABS[0],
    [activeTab]
  );

  const visibleQuizzes = useMemo(
    () => quizzes.filter((q) => q.quiz_tier === activeTabDef.tier),
    [quizzes, activeTabDef]
  );

  const previewQuestions = useMemo(() => {
    if (!previewQuiz) return [];
    return previewQuiz.question_ids
      .map((id) => questionMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [previewQuiz, questionMap]);

  const currentQuestion = previewQuestions[previewIndex] ?? null;
  const parentPyq =
    currentQuestion?.parent_pyq_id
      ? questionMap.get(currentQuestion.parent_pyq_id) ?? null
      : null;

  function openPreview(quiz: QuizWithMeta) {
    setPreviewQuiz(quiz);
    setPreviewIndex(0);
    resetQuestionState();
    setSavedNotice(null);
  }

  function resetQuestionState() {
    setStatementMarks({});
    setEliminatedOptions([]);
    setSelectedOption(null);
    setConfidenceTag(null);
    setRevealed(false);
  }

  function cycleStatementMark(stmtId: string) {
    setStatementMarks((prev) => {
      const current = prev[stmtId];
      const next: StatementMarkValue =
        current === 'TRUE'
          ? 'FALSE'
          : current === 'FALSE'
            ? 'UNSURE'
            : 'TRUE';
      return { ...prev, [stmtId]: next };
    });
  }

  function toggleEliminate(optKey: OptionKey) {
    setEliminatedOptions((prev) =>
      prev.includes(optKey)
        ? prev.filter((k) => k !== optKey)
        : [...prev, optKey]
    );
    if (selectedOption === optKey) {
      setSelectedOption(null);
    }
  }

  async function handleRevealAndLog() {
    if (!previewQuiz || !currentQuestion) return;
    setRevealed(true);

    const isCorrect = selectedOption === currentQuestion.correct_option;
    const nowIso = new Date().toISOString();
    const attemptId = createUuid();
    const isCsatPreview = previewQuiz.paper_type === 'CSAT';
    const posMarks = isCsatPreview ? 2.5 : 2;
    const negMarks = isCsatPreview ? -0.83 : -0.66;

    const sampleAttempt: Attempt = {
      id: attemptId,
      user_id: profile?.id ?? '00000000-0000-4000-8000-000000000001',
      quiz_id: previewQuiz.id,
      started_at: nowIso,
      submitted_at: nowIso,
      net_score: selectedOption ? (isCorrect ? posMarks : negMarks) : 0,
      potential_score: posMarks,
      raw_correct: isCorrect ? 1 : 0,
      raw_wrong: selectedOption && !isCorrect ? 1 : 0,
      skipped_count: selectedOption ? 0 : 1,
      diagnostic_summary: {},
    };

    const telemetryRow: QuestionTelemetry = {
      id: createUuid(),
      attempt_id: attemptId,
      question_id: currentQuestion.id,
      question_order: previewIndex,
      time_spent_ms: 42000,
      first_click_ms: 19000,
      statement_marks: statementMarks,
      eliminated_options: eliminatedOptions,
      option_switch_history: selectedOption
        ? [{ from: null, to: selectedOption, at_ms: 28000 }]
        : [],
      confidence_tag: confidenceTag,
      selected_option: selectedOption,
      is_correct: selectedOption ? isCorrect : null,
      mistake_category:
        selectedOption && !isCorrect
          ? eliminatedOptions.length === 2 || confidenceTag === 'FIFTY_FIFTY'
            ? 'FIFTY_FIFTY_CONVERSION_FAIL'
            : eliminatedOptions.length === 0 &&
                Object.keys(statementMarks).length === 0
              ? 'BLIND_GUESS_PENALTY'
              : 'CONCEPTUAL_GAP'
          : null,
      selection_verdict: !selectedOption
        ? currentQuestion.selection_tier === 'BOUNCER'
          ? 'SMART_BOUNCER_SKIP'
          : 'CUTOFF_LEAK_MISS'
        : isCorrect
          ? eliminatedOptions.length === 2 || confidenceTag === 'FIFTY_FIFTY'
            ? 'FIFTY_FIFTY_WIN'
            : 'OPTIMAL_HIT'
          : currentQuestion.selection_tier === 'BOUNCER' &&
              eliminatedOptions.length === 0
            ? 'EGO_BOUNCER_TRAP'
            : 'FIFTY_FIFTY_LOSS',
    };

    const res = await saveAttemptWithTelemetry(sampleAttempt, [telemetryRow]);
    setSavedNotice(
      `Telemetry logged (${res.savedTo === 'supabase' ? 'Supabase' : 'Local Preview Storage'})`
    );
  }

  return (
    <section
      id="test-hub"
      className="relative mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8"
    >
      {/* Section Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#101217] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-400 ring-1 ring-inset ring-white/[0.04]">
            <Target className="h-3.5 w-3.5" />
            Interactive Behavioral Test Hub
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#F5F5F7] sm:text-3xl">
            Audit Your Prelims Temperament Across 5 Exam Tiers
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#9CA3AF]">
            Every test captures statement-marking logic, option eliminations,
            confidence tags, and switch telemetry—never just a raw score out of
            200.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {(!isSupabaseConfigured || profileSource === 'supabase') &&
            profile &&
            !isProProfile(profile) && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300 tabular-nums">
                <span>
                  Free Left:{' '}
                  {getRemainingFreeTrials(profile).fullMocksRemaining} Mock ·{' '}
                  {getRemainingFreeTrials(profile).miniDrillsRemaining} Drills
                </span>
              </div>
            )}
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-1.5 text-xs text-[#9CA3AF]">
            <span
              className={`h-2 w-2 rounded-full ${
                dataSource === 'supabase' ? 'bg-emerald-400' : 'bg-emerald-500/60'
              }`}
            />
            <span>
              {dataSource === 'supabase'
                ? 'Live Supabase Connected'
                : 'Local Diagnostic Engine Active'}
            </span>
          </div>
        </div>
      </div>

      {/* 5-Tab Bar */}
      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="UPSC Test Hub Categories"
          className="inline-flex min-w-full gap-1.5 rounded-xl border border-white/[0.08] bg-[#101217] p-1.5 ring-1 ring-inset ring-white/[0.04] sm:grid sm:grid-cols-5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            const count = quizzes.filter((q) => q.quiz_tier === tab.tier).length;

            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`group flex shrink-0 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all sm:text-[13px] ${
                  isActive
                    ? 'bg-[#1C202B] text-[#F5F5F7] ring-1 ring-inset ring-emerald-500/35 shadow-sm'
                    : 'text-[#9CA3AF] hover:bg-white/[0.03] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-emerald-400'
                      : 'text-[#6B7280] group-hover:text-[#9CA3AF]'
                  }`}
                />
                <span className="whitespace-nowrap">{tab.shortLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-white/[0.05] text-[#6B7280]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Context Banner */}
      <div className="mb-6 flex flex-col justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#101217]/80 px-4 py-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-[#F5F5F7]">
            {activeTabDef.label}
          </h3>
          <p className="text-xs text-[#9CA3AF]">{activeTabDef.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Must-Do
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            50-50 Trap
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Bouncer
          </span>
        </div>
      </div>

      {/* Quiz Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleQuizzes.map((quiz) => {
          const effectiveProfile =
            !isSupabaseConfigured || profileSource === 'supabase'
              ? profile
              : null;
          const access = evaluateQuizAccess(effectiveProfile, quiz);
          const unlocked = access.allowed;
          const quizQs = quiz.question_ids
            .map((id) => questionMap.get(id))
            .filter((q): q is Question => Boolean(q));

          const mustDoCount =
            quiz.must_do_count && quiz.must_do_count > 0
              ? quiz.must_do_count
              : quizQs.filter((q) => q.selection_tier === 'MUST_DO').length;
          const fiftyCount =
            quiz.fifty_fifty_count && quiz.fifty_fifty_count > 0
              ? quiz.fifty_fifty_count
              : quizQs.filter((q) => q.selection_tier === 'FIFTY_FIFTY').length;
          const bouncerCount =
            quiz.bouncer_count && quiz.bouncer_count > 0
              ? quiz.bouncer_count
              : quizQs.filter((q) => q.selection_tier === 'BOUNCER').length;

          return (
            <div
              key={quiz.id}
              className={`group relative flex flex-col justify-between rounded-2xl border p-5 ring-1 ring-inset ring-white/[0.04] transition-all sm:p-6 ${
                unlocked
                  ? 'border-white/[0.08] bg-[#101217] hover:border-emerald-500/35 hover:bg-[#14171F]'
                  : 'border-white/[0.07] bg-[#0D0F14] hover:border-emerald-500/35'
              }`}
            >
              <div>
                {/* Top Meta Row */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-white/[0.08] bg-[#14171F] px-2 py-0.5 font-mono text-[10px] font-medium text-[#D1D5DB]">
                      {quiz.paper_type === 'GS_1' ? 'GS PAPER I' : 'CSAT II'}
                    </span>
                    {quiz.subject_filter && (
                      <span className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-[#9CA3AF]">
                        {quiz.subject_filter}
                      </span>
                    )}
                  </div>

                  {access.reason === 'ALLOWED_FREE_TRIAL' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-emerald-400">
                      <Sparkles className="h-3 w-3" />
                      FREE TRIAL
                    </span>
                  ) : unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3 w-3" />
                      PRO UNLOCKED
                    </span>
                  ) : access.reason === 'FREE_FULL_MOCK_EXHAUSTED' ||
                    access.reason === 'FREE_MINI_DRILL_EXHAUSTED' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-400">
                      <Lock className="h-3 w-3" />
                      TRIAL USED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-400">
                      <Lock className="h-3 w-3" />
                      FOUNDING SEAT
                    </span>
                  )}
                </div>

                {/* Title & Description */}
                <h4
                  className={`text-base font-semibold tracking-[-0.015em] leading-snug text-[#F5F5F7] sm:text-lg ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  {pickLang(lang, quiz.title, quiz.title_hi)}
                </h4>
                <p
                  className={`mt-2 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  {pickLang(lang, quiz.description, quiz.description_hi)}
                </p>

                {/* Metrics Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.07] bg-[#090A0D]/80 p-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#6B7280]">
                      Questions
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#F5F5F7] tabular-nums">
                      <FileText className="h-3.5 w-3.5 text-emerald-400" />
                      {quiz.question_count} Qs
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#6B7280]">
                      Duration
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#F5F5F7] tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-emerald-400" />
                      {formatMinutes(quiz.duration_seconds)}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#6B7280]">
                      Max Marks
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#F5F5F7] tabular-nums">
                      {quiz.estimated_marks} M
                    </div>
                  </div>
                </div>

                {/* Selection Tier Blueprint */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-[#6B7280]">Tier Mix:</span>
                  <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-400 tabular-nums">
                    {mustDoCount} Must-Do
                  </span>
                  <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-amber-400 tabular-nums">
                    {fiftyCount} 50-50
                  </span>
                  <span className="rounded bg-rose-500/10 px-2 py-0.5 font-mono text-rose-400 tabular-nums">
                    {bouncerCount} Bouncer
                  </span>
                </div>
              </div>

              {/* Action Row */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
                <span className="text-xs text-[#6B7280]">
                  {unlocked
                    ? 'Includes 50-50 ROI & Trap Audit'
                    : 'Included in ₹399 GS-1 & ₹599 Complete Founding Seat'}
                </span>

                {unlocked ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPreview(quiz)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#14171F] px-2.5 py-2 text-xs font-medium text-[#D1D5DB] transition hover:border-emerald-500/35 hover:text-[#F5F5F7]"
                    >
                      Quick Preview
                    </button>
                    <Link
                      href={`/quiz/${quiz.id}?mode=practice`}
                      className={`inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      {isHi ? 'अभ्यास' : 'Practice'}
                    </Link>
                    <Link
                      href={`/quiz/${quiz.id}?mode=exam`}
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      {isHi ? 'परीक्षा मोड' : 'Exam Mode'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setUpgradeModalQuiz({
                        title: quiz.title,
                        requiredTier: access.requiredTier ?? 'COMPLETE_PRO',
                        isCsat: quiz.paper_type === 'CSAT',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600 hover:text-white active:scale-[0.98]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock Seat
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Diagnostic Question & Telemetry Preview Modal */}
      {previewQuiz && currentQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={previewQuiz.title}
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101217] ring-1 ring-inset ring-white/[0.04] shadow-2xl">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#14171F]/80 px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                    FREE TRIAL DIAGNOSTIC PREVIEW
                  </span>
                  <span className="font-mono text-xs text-[#9CA3AF] tabular-nums">
                    Q {previewIndex + 1} / {previewQuestions.length}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#F5F5F7]">
                  {previewQuiz.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuiz(null)}
                className="rounded-lg p-1.5 text-[#9CA3AF] transition hover:bg-white/[0.06] hover:text-[#F5F5F7]"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Scrollable Question Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {/* Question Taxonomy Badges */}
              <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-medium text-indigo-300">
                  {currentQuestion.subject} • {currentQuestion.topic}
                </span>
                <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-slate-300">
                  {currentQuestion.source_type === 'PYQ_15YR'
                    ? `UPSC CSE ${currentQuestion.year ?? ''} Verbatim`
                    : currentQuestion.source_type === 'STATIC_AROUND_PYQ'
                      ? 'Around-PYQ Satellite'
                      : 'Weekly CA Linkage'}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono font-medium ${
                    currentQuestion.selection_tier === 'MUST_DO'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : currentQuestion.selection_tier === 'FIFTY_FIFTY'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {currentQuestion.selection_tier.replace('_', '-')} • Peer{' '}
                  {currentQuestion.peer_accuracy}%
                </span>
              </div>

              {/* Parent PYQ Linkage Badge (if STATIC_AROUND_PYQ) */}
              {parentPyq && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-indigo-500/30 bg-indigo-950/30 px-3.5 py-2.5 text-xs text-indigo-200">
                  <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <span className="font-semibold">
                      Anchored to UPSC CSE {parentPyq.year} PYQ:
                    </span>{' '}
                    {parentPyq.topic} ({parentPyq.concept_cluster})
                  </div>
                </div>
              )}

              {/* Stem */}
              <p className="text-sm font-medium leading-relaxed text-slate-100 sm:text-[15px]">
                {currentQuestion.question_text}
              </p>

              {/* Interactive Statement Marking List */}
              {currentQuestion.statements.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Click a statement badge to mark True / False / Unsure
                  </div>
                  {currentQuestion.statements.map((stmt) => {
                    const mark = statementMarks[stmt.id];
                    return (
                      <div
                        key={stmt.id}
                        className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
                      >
                        <button
                          type="button"
                          onClick={() => cycleStatementMark(stmt.id)}
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition ${
                            mark === 'TRUE'
                              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                              : mark === 'FALSE'
                                ? 'border-rose-500/60 bg-rose-500/20 text-rose-300'
                                : mark === 'UNSURE'
                                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                                  : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-indigo-500/50'
                          }`}
                          title="Toggle statement mark (True / False / Unsure)"
                        >
                          {mark === 'TRUE' ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : mark === 'FALSE' ? (
                            <XCircle className="h-4 w-4" />
                          ) : mark === 'UNSURE' ? (
                            <HelpCircle className="h-4 w-4" />
                          ) : (
                            stmt.id
                          )}
                        </button>
                        <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                          <span className="mr-1.5 font-mono text-slate-500">
                            {stmt.id}.
                          </span>
                          {stmt.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Options + Strike-through Elimination */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="uppercase tracking-wider">
                    Select Answer (or Strike-through to Eliminate)
                  </span>
                  <span className="font-mono">+2.00 / -0.66</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {currentQuestion.options.map((opt) => {
                    const isEliminated = eliminatedOptions.includes(opt.key);
                    const isSelected = selectedOption === opt.key;
                    const isCorrectOpt =
                      revealed && opt.key === currentQuestion.correct_option;
                    const isWrongSelected =
                      revealed &&
                      isSelected &&
                      opt.key !== currentQuestion.correct_option;

                    return (
                      <div
                        key={opt.key}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
                          isCorrectOpt
                            ? 'border-emerald-500 bg-emerald-500/15'
                            : isWrongSelected
                              ? 'border-rose-500 bg-rose-500/15'
                              : isSelected
                                ? 'border-indigo-500 bg-indigo-500/15'
                                : isEliminated
                                  ? 'border-slate-800/60 bg-slate-950/40 opacity-50'
                                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={isEliminated || revealed}
                          onClick={() => setSelectedOption(opt.key)}
                          className="flex flex-1 items-center gap-2.5 text-left text-xs text-slate-100 sm:text-sm"
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                              isSelected
                                ? 'bg-indigo-500 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <span className={isEliminated ? 'line-through' : ''}>
                            {opt.text}
                          </span>
                        </button>
                        {!revealed && (
                          <button
                            type="button"
                            onClick={() => toggleEliminate(opt.key)}
                            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                              isEliminated
                                ? 'bg-slate-800 text-slate-300'
                                : 'text-slate-500 hover:bg-slate-800 hover:text-rose-300'
                            }`}
                            title="Eliminate option"
                          >
                            {isEliminated ? 'Undo' : 'Strike'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Confidence Tagging (Core Behavioral Engine Input) */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#090A0D]/70 p-3">
                <span className="text-xs font-medium text-[#D1D5DB]">
                  Behavioral Confidence Tag:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'SURE', label: '100% Sure' },
                      { key: 'FIFTY_FIFTY', label: '50-50 Eliminated' },
                      { key: 'GUESS', label: 'Blind Guess' },
                    ] as const
                  ).map((tag) => (
                    <button
                      key={tag.key}
                      type="button"
                      disabled={revealed}
                      onClick={() => setConfidenceTag(tag.key)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        confidenceTag === tag.key
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/[0.08] bg-[#101217] text-[#9CA3AF] hover:border-white/20 hover:text-[#F5F5F7]'
                      }`}
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Post-Mortem Reveal */}
              {revealed && (
                <div className="mt-5 rounded-xl border border-emerald-500/25 bg-[#14171F] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {selectedOption === currentQuestion.correct_option ? (
                        <span className="text-emerald-400">
                          ✓ Correct (+2.00 Marks)
                        </span>
                      ) : selectedOption ? (
                        <span className="text-rose-400">
                          ✗ Wrong (-0.66 Marks) • Correct Answer:{' '}
                          {currentQuestion.correct_option}
                        </span>
                      ) : (
                        <span className="text-amber-300">
                          Skipped (0.00) • Correct Answer:{' '}
                          {currentQuestion.correct_option}
                        </span>
                      )}
                    </div>
                    {savedNotice && (
                      <span className="font-mono text-[10px] text-emerald-400">
                        {savedNotice}
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[#D1D5DB] sm:text-sm">
                    {currentQuestion.explanation}
                  </p>

                  {currentQuestion.trap_keywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                        <Flame className="h-3.5 w-3.5" />
                        Examiner Trap Keywords:
                      </span>
                      {currentQuestion.trap_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                        >
                          &ldquo;{kw}&rdquo;
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-[#14171F]/80 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={previewIndex === 0}
                  onClick={() => {
                    setPreviewIndex((i) => Math.max(0, i - 1));
                    resetQuestionState();
                    setSavedNotice(null);
                  }}
                  className="rounded-lg border border-white/[0.09] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:bg-white/[0.05] disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={previewIndex >= previewQuestions.length - 1}
                  onClick={() => {
                    setPreviewIndex((i) =>
                      Math.min(previewQuestions.length - 1, i + 1)
                    );
                    resetQuestionState();
                    setSavedNotice(null);
                  }}
                  className="rounded-lg border border-white/[0.09] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:bg-white/[0.05] disabled:opacity-40"
                >
                  Next Question
                </button>
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={handleRevealAndLog}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                >
                  Check Diagnostic Post-Mortem
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (previewIndex < previewQuestions.length - 1) {
                      setPreviewIndex((i) => i + 1);
                      resetQuestionState();
                      setSavedNotice(null);
                    } else {
                      setPreviewQuiz(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98]"
                >
                  {previewIndex < previewQuestions.length - 1
                    ? 'Next Diagnostic Question'
                    : 'Finish Preview'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* High-Converting Paywall Modal for Locked Quizzes */}
      <UpgradeModal
        open={Boolean(upgradeModalQuiz)}
        onClose={() => setUpgradeModalQuiz(null)}
        triggerFeature={upgradeModalQuiz?.isCsat ? 'CSAT' : 'QUIZ'}
        lockedItemTitle={upgradeModalQuiz?.title}
        defaultTier={upgradeModalQuiz?.requiredTier ?? 'COMPLETE_PRO'}
        onUpgradeSuccess={async (updatedProfile) => {
          setProfile(updatedProfile);
          setProfileSource('supabase');
          setUpgradeModalQuiz(null);
          const refreshed = await getQuizzesWithMeta();
          setQuizzes(refreshed.quizzes);
          setQuestions(refreshed.questions);
        }}
      />
    </section>
  );
}
