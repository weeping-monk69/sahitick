'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calendar,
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
import { uiCopy } from '@/lib/i18n/uiCopy';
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

interface TabConfig {
  key: TestHubTabKey;
  tier: QuizTier;
  icon: React.ComponentType<{ className?: string }>;
}

const TAB_CONFIGS: TabConfig[] = [
  { key: 'DIAGNOSTIC_MOCKS', tier: 'FULL_MOCK', icon: Activity },
  { key: 'PYQ_ARCHIVE', tier: 'PYQ_ARCHIVE', icon: BookOpen },
  { key: 'AROUND_PYQ_DRILLS', tier: 'MINI_DRILL', icon: Compass },
  { key: 'MODULE_TESTS', tier: 'MODULE_TEST', icon: Layers },
  { key: 'WEEKLY_CA', tier: 'WEEKLY_CA', icon: Newspaper },
];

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
  const copy = uiCopy[lang].testHub;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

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

  const activeTabConfig = useMemo(
    () => TAB_CONFIGS.find((t) => t.key === activeTab) ?? TAB_CONFIGS[0],
    [activeTab]
  );

  const activeTabCopy = copy.tabs[activeTabConfig.key];

  const visibleQuizzes = useMemo(
    () => quizzes.filter((q) => q.quiz_tier === activeTabConfig.tier),
    [quizzes, activeTabConfig]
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
          <div
            className={`mb-3 inline-flex items-center gap-2 rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#34A876] ${
              isHi ? 'font-devanagari normal-case tracking-normal text-[11px]' : ''
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            {copy.eyebrow}
          </div>
          <h2
            className={`text-2xl leading-[1.14] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl lg:text-4xl ${displayHeadingFont}`}
          >
            {copy.title}
          </h2>
          <p
            className={`mt-2 max-w-2xl text-sm text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
          >
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {(!isSupabaseConfigured || profileSource === 'supabase') &&
            profile &&
            !isProProfile(profile) && (
              <div className="flex items-center gap-2 rounded-lg border border-[#14532D]/25 bg-[#14532D]/10 px-3 py-1.5 font-mono text-[11px] font-medium text-[#14532D] tabular-nums dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <span>
                  {copy.freeLeft}{' '}
                  {getRemainingFreeTrials(profile).fullMocksRemaining}{' '}
                  {copy.mockUnit} ·{' '}
                  {getRemainingFreeTrials(profile).miniDrillsRemaining}{' '}
                  {copy.drillsUnit}
                </span>
              </div>
            )}
          <div
            className={`flex items-center gap-2 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] ${bodyLangFont}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                dataSource === 'supabase'
                  ? 'bg-[#14532D] dark:bg-[#34A876]'
                  : 'bg-[#B45309] dark:bg-[#D99B43]'
              }`}
            />
            <span>
              {dataSource === 'supabase' ? copy.supabaseLive : copy.localActive}
            </span>
          </div>
        </div>
      </div>

      {/* 5-Tab Bar */}
      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="UPSC Test Hub Categories"
          className="inline-flex min-w-full gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6]/75 p-1.5 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:grid sm:grid-cols-5"
        >
          {TAB_CONFIGS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            const count = quizzes.filter((q) => q.quiz_tier === tab.tier).length;
            const tabCopy = copy.tabs[tab.key];

            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`group flex shrink-0 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all sm:text-[13px] ${bodyLangFont} ${
                  isActive
                    ? 'bg-[#FBF8F1] text-[#1A1815] shadow-sm ring-1 ring-inset ring-[#DED5C3] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:ring-[#3A352D]'
                    : 'text-[#5C564C] hover:bg-[#FBF8F1]/60 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E]/60 dark:hover:text-[#F3EFE6]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-[#14532D] dark:text-[#34A876]'
                      : 'text-[#5C564C] group-hover:text-[#1A1815] dark:text-[#A39B8E] dark:group-hover:text-[#F3EFE6]'
                  }`}
                />
                <span className="whitespace-nowrap">{tabCopy.shortLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    isActive
                      ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]'
                      : 'bg-[#DED5C3]/70 text-[#5C564C] dark:bg-[#2E2A24] dark:text-[#A39B8E]'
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
      <div className="mb-6 flex flex-col justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-4 py-3 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center">
        <div>
          <h3
            className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
          >
            {activeTabCopy.label}
          </h3>
          <p
            className={`text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
          >
            {activeTabCopy.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#14532D] dark:bg-[#34A876]" />
            {copy.legendMustDo}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#B45309] dark:bg-[#D99B43]" />
            {copy.legendFiftyFifty}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#B91C1C] dark:bg-[#E06C65]" />
            {copy.legendBouncer}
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

          const durationMins = Math.round(quiz.duration_seconds / 60);

          return (
            <div
              key={quiz.id}
              className={`group relative flex flex-col justify-between rounded-2xl border p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition-all sm:p-6 ${
                unlocked
                  ? 'border-[#DED5C3] bg-[#FBF8F1] hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/45'
                  : 'border-[#DED5C3]/85 bg-[#FBF8F1]/80 hover:border-[#B45309]/45 dark:border-[#2E2A24] dark:bg-[#1A1815] dark:hover:border-[#D99B43]/45'
              }`}
            >
              <div>
                {/* Top Meta Row */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                      {quiz.paper_type === 'GS_1' ? 'GS PAPER I' : 'CSAT II'}
                    </span>
                    {quiz.subject_filter && (
                      <span className="rounded-md border border-[#DED5C3]/80 bg-[#F6F1E7] px-2 py-0.5 text-[11px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                        {quiz.subject_filter}
                      </span>
                    )}
                  </div>

                  {access.reason === 'ALLOWED_FREE_TRIAL' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                      <Sparkles className="h-3 w-3" />
                      {copy.badges.freeTrial}
                    </span>
                  ) : unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                      <ShieldCheck className="h-3 w-3" />
                      {copy.badges.proUnlocked}
                    </span>
                  ) : access.reason === 'FREE_FULL_MOCK_EXHAUSTED' ||
                    access.reason === 'FREE_MINI_DRILL_EXHAUSTED' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                      <Lock className="h-3 w-3" />
                      {copy.badges.trialUsed}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                      <Lock className="h-3 w-3" />
                      {copy.badges.foundingSeat}
                    </span>
                  )}
                </div>

                {/* Title & Description */}
                <h4
                  className={`text-base font-semibold tracking-[-0.015em] leading-snug text-[#1A1815] dark:text-[#F3EFE6] sm:text-lg ${bodyLangFont}`}
                >
                  {pickLang(lang, quiz.title, quiz.title_hi)}
                </h4>
                <p
                  className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
                >
                  {pickLang(lang, quiz.description, quiz.description_hi)}
                </p>

                {/* Metrics Strip */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                  <div>
                    <div
                      className={`font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C564C] dark:text-[#A39B8E] ${
                        isHi ? 'font-devanagari normal-case tracking-normal' : ''
                      }`}
                    >
                      {copy.metrics.questions}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                      <FileText className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                      {quiz.question_count} {copy.metrics.qsSuffix}
                    </div>
                  </div>
                  <div>
                    <div
                      className={`font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C564C] dark:text-[#A39B8E] ${
                        isHi ? 'font-devanagari normal-case tracking-normal' : ''
                      }`}
                    >
                      {copy.metrics.duration}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                      <Clock className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                      {durationMins} {copy.metrics.minSuffix}
                    </div>
                  </div>
                  <div>
                    <div
                      className={`font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C564C] dark:text-[#A39B8E] ${
                        isHi ? 'font-devanagari normal-case tracking-normal' : ''
                      }`}
                    >
                      {copy.metrics.maxMarks}
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                      {quiz.estimated_marks} {copy.metrics.marksSuffix}
                    </div>
                  </div>
                </div>

                {/* Selection Tier Blueprint */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                  >
                    {copy.metrics.tierMix}
                  </span>
                  <span className="rounded bg-[#14532D]/10 px-2 py-0.5 font-mono font-medium text-[#14532D] tabular-nums dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    {mustDoCount} Must-Do
                  </span>
                  <span className="rounded bg-[#B45309]/10 px-2 py-0.5 font-mono font-medium text-[#B45309] tabular-nums dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                    {fiftyCount} 50-50
                  </span>
                  <span className="rounded bg-[#B91C1C]/10 px-2 py-0.5 font-mono font-medium text-[#B91C1C] tabular-nums dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                    {bouncerCount} Bouncer
                  </span>
                </div>
              </div>

              {/* Action Row */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
                <span
                  className={`text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                >
                  {unlocked
                    ? copy.actions.unlockedNote
                    : copy.actions.lockedNote}
                </span>

                {unlocked ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPreview(quiz)}
                      className={`inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-2 text-xs font-medium text-[#5C564C] transition hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] ${bodyLangFont}`}
                    >
                      {copy.actions.quickPreview}
                    </button>
                    <Link
                      href={`/quiz/${quiz.id}?mode=practice`}
                      className={`inline-flex items-center gap-1 rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-2 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D]/15 dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876]/25 ${bodyLangFont}`}
                    >
                      {copy.actions.practice}
                    </Link>
                    <Link
                      href={`/quiz/${quiz.id}?mode=exam`}
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${bodyLangFont}`}
                    >
                      {copy.actions.examMode}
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
                    className={`inline-flex items-center gap-1.5 rounded-lg border border-[#1A1815]/25 bg-[#EDE6D6] px-3.5 py-2 text-xs font-semibold text-[#1A1815] transition hover:bg-[#1A1815] hover:text-[#FBF8F1] active:scale-[0.98] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#F3EFE6] dark:hover:text-[#141311] ${bodyLangFont}`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {copy.actions.unlockSeat}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 20-Mock Founding Seat Rollout Calendar (Diagnostic Mocks tab) */}
      {activeTab === 'DIAGNOSTIC_MOCKS' && (
        <div className="mt-6 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3 dark:border-[#2E2A24]">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <h3
                className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
              >
                {isHi
                  ? '20 सिग्नेचर मॉक्स · रिलीज़ शेड्यूल'
                  : '20 Signature Mocks · Rollout Schedule'}
              </h3>
            </div>
            <span className="rounded-full border border-[#DED5C3] bg-[#EDE6D6]/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
              CSE 2027 · FOUNDING SEAT
            </span>
          </div>

          <div className="mt-3 space-y-2">
            <div className="flex flex-col gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/80 px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/70 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  Mocks #01 – #05
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] tabular-nums dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#14532D] dark:bg-[#34A876]" />
                  {isHi ? 'Live / अभी लॉन्च हो रहे हैं' : 'Live / Launching Now'}
                </span>
              </div>
              <span
                className={`text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {isHi
                  ? 'फाउंडेशनल + फुल-लेंथ GS-1'
                  : 'Foundational + Full-Length GS-1'}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/80 px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/70 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  Mocks #06 – #12
                </span>
                <span className="inline-flex items-center rounded-full border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309] tabular-nums dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                  {isHi
                    ? 'वीकली ड्रॉप्स (Jan – Feb 2027)'
                    : 'Weekly Drops (Jan – Feb 2027)'}
                </span>
              </div>
              <span
                className={`text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {isHi
                  ? 'सब्जेक्ट डेप्थ + करंट अफेयर्स फ्यूज़न'
                  : 'Subject Depth + Current Affairs Fusion'}
              </span>
            </div>

            <div className="flex flex-col gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/80 px-3.5 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311]/70 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  Mocks #13 – #20
                </span>
                <span className="inline-flex items-center rounded-full border border-[#DED5C3] bg-[#EDE6D6]/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                  {isHi
                    ? 'प्री-प्रीलिम्स स्प्रिंट (Mar – Apr 2027)'
                    : 'Pre-Prelims Sprint (Mar – Apr 2027)'}
                </span>
              </div>
              <span
                className={`text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
              >
                {isHi
                  ? 'फुल UPSC सिमुलेशन + CSAT'
                  : 'Full UPSC Simulation + CSAT'}
              </span>
            </div>
          </div>

          <p
            className={`mt-3 border-t border-[#DED5C3]/80 pt-3 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:text-[#A39B8E] ${
              isHi ? 'font-devanagari text-xs' : ''
            }`}
          >
            {isHi
              ? '₹399 / ₹599 Founding Seat में सभी 20 मॉक्स अपने-आप अनलॉक होंगे—कोई एक्स्ट्रा चार्ज नहीं।'
              : 'All 20 mocks unlock automatically inside your ₹399 / ₹599 Founding Seat—zero extra fees.'}
          </p>
        </div>
      )}

      {/* Interactive Diagnostic Question & Telemetry Preview Modal */}
      {previewQuiz && currentQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1815]/70 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={previewQuiz.title}
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between border-b border-[#DED5C3] bg-[#EDE6D6]/70 px-5 py-3.5 dark:border-[#2E2A24] dark:bg-[#26231E]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#14532D]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    FREE TRIAL DIAGNOSTIC PREVIEW
                  </span>
                  <span className="font-mono text-xs text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    Q {previewIndex + 1} / {previewQuestions.length}
                  </span>
                </div>
                <h3
                  className={`mt-1 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
                >
                  {pickLang(lang, previewQuiz.title, previewQuiz.title_hi)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuiz(null)}
                className="rounded-lg p-1.5 text-[#5C564C] transition hover:bg-[#DED5C3]/60 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#2E2A24] dark:hover:text-[#F3EFE6]"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Scrollable Question Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {/* Question Taxonomy Badges */}
              <div className="mb-4 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                  {currentQuestion.subject} • {currentQuestion.topic}
                </span>
                <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                  {currentQuestion.source_type === 'PYQ_15YR'
                    ? `UPSC CSE ${currentQuestion.year ?? ''} Verbatim`
                    : currentQuestion.source_type === 'STATIC_AROUND_PYQ'
                      ? 'Around-PYQ Satellite'
                      : 'Weekly CA Linkage'}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono font-medium ${
                    currentQuestion.selection_tier === 'MUST_DO'
                      ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                      : currentQuestion.selection_tier === 'FIFTY_FIFTY'
                        ? 'bg-[#B45309]/12 text-[#B45309] dark:bg-[#D99B43]/15 dark:text-[#D99B43]'
                        : 'bg-[#B91C1C]/12 text-[#B91C1C] dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]'
                  }`}
                >
                  {currentQuestion.selection_tier.replace('_', '-')} • Peer{' '}
                  {currentQuestion.peer_accuracy}%
                </span>
              </div>

              {/* Parent PYQ Linkage Badge (if STATIC_AROUND_PYQ) */}
              {parentPyq && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.06] px-3.5 py-2.5 text-xs text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/10 dark:text-[#6EE7B7]">
                  <Link2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <span className="font-semibold">
                      Anchored to UPSC CSE {parentPyq.year} PYQ:
                    </span>{' '}
                    {parentPyq.topic} ({parentPyq.concept_cluster})
                  </div>
                </div>
              )}

              {/* Stem */}
              <p
                className={`text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-[15px] ${bodyLangFont}`}
              >
                {pickLang(
                  lang,
                  currentQuestion.question_text,
                  currentQuestion.question_text_hi
                )}
              </p>

              {/* Interactive Statement Marking List */}
              {currentQuestion.statements.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    Click a statement badge to mark True / False / Unsure
                  </div>
                  {currentQuestion.statements.map((stmt) => {
                    const mark = statementMarks[stmt.id];
                    return (
                      <div
                        key={stmt.id}
                        className="flex items-start gap-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/70"
                      >
                        <button
                          type="button"
                          onClick={() => cycleStatementMark(stmt.id)}
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition ${
                            mark === 'TRUE'
                              ? 'border-[#14532D] bg-[#14532D]/15 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]'
                              : mark === 'FALSE'
                                ? 'border-[#B91C1C] bg-[#B91C1C]/15 text-[#B91C1C] dark:border-[#E06C65] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]'
                                : mark === 'UNSURE'
                                  ? 'border-[#B45309] bg-[#B45309]/15 text-[#B45309] dark:border-[#D99B43] dark:bg-[#D99B43]/20 dark:text-[#D99B43]'
                                  : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#1A1815]/40 dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]'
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
                        <p className="text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] sm:text-sm">
                          <span className="mr-1.5 font-mono text-[#5C564C] dark:text-[#A39B8E]">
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
                <div className="mb-2 flex items-center justify-between text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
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
                            ? 'border-[#14532D] bg-[#14532D]/12 dark:border-[#34A876] dark:bg-[#34A876]/15'
                            : isWrongSelected
                              ? 'border-[#B91C1C] bg-[#B91C1C]/12 dark:border-[#E06C65] dark:bg-[#E06C65]/15'
                              : isSelected
                                ? 'border-[#14532D] bg-[#14532D]/[0.08] dark:border-[#34A876] dark:bg-[#34A876]/12'
                                : isEliminated
                                  ? 'border-[#DED5C3]/50 bg-[#EDE6D6]/40 opacity-50 dark:border-[#2E2A24]/50 dark:bg-[#141311]/40'
                                  : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#1A1815]/35 dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:hover:border-[#F3EFE6]/30'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={isEliminated || revealed}
                          onClick={() => setSelectedOption(opt.key)}
                          className="flex flex-1 items-center gap-2.5 text-left text-xs text-[#1A1815] dark:text-[#F3EFE6] sm:text-sm"
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                              isSelected
                                ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                                : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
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
                                ? 'bg-[#EDE6D6] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                                : 'text-[#5C564C] hover:bg-[#B91C1C]/10 hover:text-[#B91C1C] dark:text-[#A39B8E] dark:hover:bg-[#E06C65]/15 dark:hover:text-[#E06C65]'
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

              {/* Confidence Tagging */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#141311]/70">
                <span className="text-xs font-medium text-[#1A1815] dark:text-[#E5DFD3]">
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
                          ? 'border-[#14532D] bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                          : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Post-Mortem Reveal */}
              {revealed && (
                <div className="mt-5 rounded-xl border border-[#14532D]/30 bg-[#EDE6D6]/55 p-4 dark:border-[#34A876]/30 dark:bg-[#26231E]">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {selectedOption === currentQuestion.correct_option ? (
                        <span className="text-[#14532D] dark:text-[#34A876]">
                          ✓ Correct (+2.00 Marks)
                        </span>
                      ) : selectedOption ? (
                        <span className="text-[#B91C1C] dark:text-[#E06C65]">
                          ✗ Wrong (-0.66 Marks) • Correct Answer:{' '}
                          {currentQuestion.correct_option}
                        </span>
                      ) : (
                        <span className="text-[#B45309] dark:text-[#D99B43]">
                          Skipped (0.00) • Correct Answer:{' '}
                          {currentQuestion.correct_option}
                        </span>
                      )}
                    </div>
                    {savedNotice && (
                      <span className="font-mono text-[10px] text-[#14532D] dark:text-[#34A876]">
                        {savedNotice}
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] sm:text-sm">
                    {pickLang(
                      lang,
                      currentQuestion.explanation,
                      currentQuestion.explanation_hi
                    )}
                  </p>

                  {currentQuestion.trap_keywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309] dark:text-[#D99B43]">
                        <Flame className="h-3.5 w-3.5" />
                        Examiner Trap Keywords:
                      </span>
                      {currentQuestion.trap_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-[#B45309]/12 px-2 py-0.5 font-mono text-[11px] text-[#92400E] dark:bg-[#D99B43]/15 dark:text-[#F3D19B]"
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED5C3] bg-[#EDE6D6]/70 px-5 py-3.5 dark:border-[#2E2A24] dark:bg-[#26231E]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={previewIndex === 0}
                  onClick={() => {
                    setPreviewIndex((i) => Math.max(0, i - 1));
                    resetQuestionState();
                    setSavedNotice(null);
                  }}
                  className="rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6] disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] dark:hover:bg-[#2E2A24]"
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
                  className="rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6] disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] dark:hover:bg-[#2E2A24]"
                >
                  Next Question
                </button>
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={handleRevealAndLog}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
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

      {/* Paywall Modal for Locked Quizzes */}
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
