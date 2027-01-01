'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Minimize2,
  RotateCcw,
  Send,
  Timer,
} from 'lucide-react';
import {
  useQuestionTelemetry,
  type QuizMode,
} from '@/hooks/useQuestionTelemetry';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { submitQuizAttempt } from '@/lib/attemptStore';
import { isDroppedUpscQuestion } from '@/lib/diagnosticEngine';
import { uiCopy } from '@/lib/i18n/uiCopy';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import {
  containsDevanagariText,
  formatQuestionForDisplay,
} from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { OptionKey, Question, Quiz, RoundTag } from '@/types/diagnostic';
import ConfidenceSelector from './ConfidenceSelector';
import OptionEliminator from './OptionEliminator';
import PracticeRevealPanel from './PracticeRevealPanel';
import QuestionPalette from './QuestionPalette';
import QuizHeader, { formatClock } from './QuizHeader';
import StatementTracker from './StatementTracker';
import SubmitConfirmModal from './SubmitConfirmModal';
import TrapHighlighter from './TrapHighlighter';

interface QuizPlayerProps {
  quiz: Quiz;
  questions: Question[];
  allKnownQuestions?: Question[];
  mode: QuizMode;
}

export default function QuizPlayer({
  quiz,
  questions,
  allKnownQuestions,
  mode,
}: QuizPlayerProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isPaper = theme === 'light';
  const copy = uiCopy[lang].pages.quiz;

  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const [earlyExitOpen, setEarlyExitOpen] = useState(false);

  // Lookup map for resolving parent_pyq_id metadata on STATIC_AROUND_PYQ questions
  const questionLookup = useMemo(() => {
    const map = new Map<string, Question>();
    if (allKnownQuestions) {
      for (const q of allKnownQuestions) map.set(q.id, q);
    }
    for (const q of questions) map.set(q.id, q);
    return map;
  }, [allKnownQuestions, questions]);

  const handleFinalSubmitRef = useRef<(isAutoExpire?: boolean) => Promise<void>>(
    async () => {}
  );

  const handleTimeExpired = useCallback(() => {
    if (mode !== 'exam') return;
    setAutoSubmitNotice(true);
    void handleFinalSubmitRef.current(true);
  }, [mode]);

  const telemetry = useQuestionTelemetry({
    quizId: quiz.id,
    questions,
    durationSeconds: quiz.duration_seconds,
    mode,
    isSubmitted,
    onTimeExpired: handleTimeExpired,
  });

  const handleFinalSubmit = useCallback(
    async (isAutoExpire = false) => {
      if (submitLockRef.current) return;
      submitLockRef.current = true;
      setSubmitError(null);
      setIsSubmitting(true);
      setIsSubmitted(true);
      setConfirmOpen(false);
      setMobilePaletteOpen(false);
      if (isAutoExpire) setAutoSubmitNotice(true);

      try {
        const snapshot = telemetry.finalizeSnapshot();
        const result = await submitQuizAttempt({
          quiz,
          questions,
          liveTelemetryList: snapshot.telemetryList,
          startedAt: snapshot.startedAt,
        });
        telemetry.clearSession();
        router.push(`/report/${result.attempt.id}`);
      } catch (err) {
        submitLockRef.current = false;
        setIsSubmitting(false);
        setIsSubmitted(false);
        setAutoSubmitNotice(false);
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Submission failed due to a network error. Your answers are safely preserved — please click Retry.'
        );
      }
    },
    [telemetry, quiz, questions, router]
  );

  handleFinalSubmitRef.current = handleFinalSubmit;

  // Sync global Zen / Focus Mode class and ALWAYS reset on unmount
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('sahitick-focus-mode', focusMode);
    return () => {
      document.body.classList.remove('sahitick-focus-mode');
    };
  }, [focusMode]);

  // Keyboard shortcuts on desktop (1-4 / A-D select, Enter check/next, Arrows navigate, Esc exits Focus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmOpen || mobilePaletteOpen || isSubmitting) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' && focusMode) {
        e.preventDefault();
        setFocusMode(false);
        return;
      }

      const activeQ = telemetry.currentQuestion;
      const activeT = telemetry.currentTelemetry;
      const activeRevealed =
        mode === 'practice' && Boolean(activeT?.practice_checked);

      const lowerKey = e.key.toLowerCase();
      const optionKeyMap: Record<string, OptionKey> = {
        '1': 'A',
        '2': 'B',
        '3': 'C',
        '4': 'D',
        a: 'A',
        b: 'B',
        c: 'C',
        d: 'D',
      };
      const mappedOpt = optionKeyMap[lowerKey];
      if (mappedOpt && activeQ && !activeRevealed) {
        if (activeQ.options.some((o) => o.key === mappedOpt)) {
          e.preventDefault();
          telemetry.selectOption(activeQ.id, mappedOpt);
        }
        return;
      }

      if (e.key === 'Enter' && activeQ) {
        e.preventDefault();
        if (mode === 'practice' && !activeRevealed && activeT?.selected_option) {
          telemetry.markPracticeChecked(activeQ.id);
        } else if (telemetry.currentIndex < questions.length - 1) {
          telemetry.goToQuestion(telemetry.currentIndex + 1);
        } else {
          setConfirmOpen(true);
        }
        return;
      }

      if (
        e.key === 'ArrowRight' &&
        telemetry.currentIndex < questions.length - 1
      ) {
        telemetry.goToQuestion(telemetry.currentIndex + 1);
      } else if (e.key === 'ArrowLeft' && telemetry.currentIndex > 0) {
        telemetry.goToQuestion(telemetry.currentIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmOpen,
    mobilePaletteOpen,
    isSubmitting,
    focusMode,
    mode,
    telemetry,
    questions.length,
  ]);

  const currentQuestion = telemetry.currentQuestion;
  const currentTelemetry = telemetry.currentTelemetry;

  const roundTags = useMemo(() => {
    const map: Record<string, RoundTag> = {};
    for (const [qId, t] of Object.entries(telemetry.telemetryByQuestionId)) {
      map[qId] = t.round_tag ?? null;
    }
    return map;
  }, [telemetry.telemetryByQuestionId]);

  if (!currentQuestion || !currentTelemetry) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F1E7] px-4 text-sm text-[#5C564C] dark:bg-[#141311] dark:text-[#A39B8E]">
        No questions available in this test.
      </div>
    );
  }

  const isHi = lang === 'hi';
  const isFirst = telemetry.currentIndex === 0;
  const isLast = telemetry.currentIndex === questions.length - 1;
  const answeredCount = telemetry.summaryCounts.answered;
  const remainingQs = questions.length - (telemetry.currentIndex + 1);
  const minsLeft = Math.max(1, Math.ceil((remainingQs * 40) / 60));
  const paceLabel =
    remainingQs > 0 ? ` · ~${minsLeft} min left` : ' · last question';
  const canFinishEarly = answeredCount >= 5 && !isLast;
  const isRevealed = mode === 'practice' && currentTelemetry.practice_checked;
  const isFiftyFiftyActive = currentTelemetry.eliminated_options.length === 2;
  const parentPyq = currentQuestion.parent_pyq_id
    ? questionLookup.get(currentQuestion.parent_pyq_id) ?? null
    : null;
  const formattedQuestion = formatQuestionForDisplay(currentQuestion, lang);
  const activeTrapKeywords = getDisplayTrapKeywords(
    currentQuestion,
    lang,
    formattedQuestion
  );
  const currentQuestionIsDropped = isDroppedUpscQuestion(currentQuestion);
  const showHindiSourcePill =
    !isHi &&
    (formattedQuestion.hasUnexpectedHindiInEn ||
      currentQuestion.options.some((o) => containsDevanagariText(o.text)));
  const currentRoundTag = currentTelemetry.round_tag ?? null;

  const roundButtons: { value: 1 | 2 | 3; label: string }[] = [
    { value: 1, label: 'R1 · Sure' },
    { value: 2, label: 'R2 · 50-50' },
    { value: 3, label: 'R3 · Final' },
  ];

  return (
    <div className="bg-paper-grid min-h-screen overflow-x-hidden bg-[#F6F1E7] pb-32 text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6] lg:pb-10">
      {/* Top Distraction-Free Exam Header */}
      <QuizHeader
        quiz={quiz}
        mode={mode}
        remainingSeconds={telemetry.remainingSeconds}
        activeQuestionElapsedMs={telemetry.activeQuestionElapsedMs}
        answeredCount={telemetry.summaryCounts.answered}
        totalQuestions={telemetry.summaryCounts.total}
        isSubmitting={isSubmitting}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((prev) => !prev)}
        onOpenMobilePalette={() => setMobilePaletteOpen(true)}
        onRequestSubmit={() => setConfirmOpen(true)}
      />

      {/* Floating Exit Focus Pill (Zen Mode Only) */}
      {focusMode && (
        <div className="animate-popover-in fixed right-4 top-3 z-40 flex items-center gap-2">
          <span className="metric-num inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-[#FBF8F1]/95 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#1A1815] shadow-sm backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#1D1B18]/95 dark:text-[#F3EFE6]">
            {mode === 'exam' ? (
              <>
                <Clock className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
                {formatClock(telemetry.remainingSeconds)}
              </>
            ) : (
              <>
                <Timer className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
                {formatClock(
                  Math.floor(telemetry.activeQuestionElapsedMs / 1000)
                )}
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-[#FBF8F1]/95 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#1A1815] shadow-sm backdrop-blur-md transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-zinc-800/80 dark:bg-[#1D1B18]/95 dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50 dark:hover:text-[#6EE7B7]"
          >
            <Minimize2 className="h-3 w-3" />
            <span>{isHi ? 'फोकस बंद (Esc)' : 'Exit Focus (Esc)'}</span>
          </button>
        </div>
      )}

      {/* Auto-Submit Banner (Exam Mode Expiry) */}
      {autoSubmitNotice && (
        <div className="border-b border-[#B91C1C]/35 bg-[#B91C1C]/12 px-4 py-2.5 text-center text-xs font-medium text-[#991B1B] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
          Exam countdown expired — automatically finalizing your responses and
          generating your behavioral diagnostic report…
        </div>
      )}

      {/* Submission Failure Inline Error Banner + Retry CTA */}
      {submitError && (
        <div
          role="alert"
          className="border-b border-[#B91C1C]/40 bg-[#B91C1C]/12 px-4 py-3 dark:border-[#E06C65]/45 dark:bg-[#E06C65]/15"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-xs text-[#991B1B] dark:text-[#F2ABA6]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <span className="font-semibold">Could not submit test: </span>
                <span>{submitError}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleFinalSubmit(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Submission
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Exam Workspace */}
      <main
        className={`mx-auto max-w-6xl px-4 sm:px-6 ${
          focusMode ? 'pt-14 sm:pt-12' : 'pt-4 sm:pt-6'
        }`}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Left Column: Active Question Sheet */}
          <section
            className={
              focusMode ? 'mx-auto w-full max-w-3xl lg:col-span-12' : 'lg:col-span-8'
            }
          >
            <div className="editorial-card rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-4 dark:border-zinc-800/80 dark:bg-[#1D1B18] sm:p-6 lg:p-8">
              {/* Question Top Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3.5 dark:border-[#2E2A24]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="metric-num rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    Q {telemetry.currentIndex + 1} / {questions.length}
                    {paceLabel}
                  </span>
                  <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                    {currentQuestion.subject}
                  </span>
                  <span className="hidden rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] sm:inline-block">
                    {currentQuestion.topic}
                  </span>
                  {(() => {
                    const badge = getQuestionSourceBadge({
                      source_type: currentQuestion.source_type,
                      exam_year: currentQuestion.exam_year,
                      year: currentQuestion.year,
                      lang,
                    });
                    if (!badge) return null;
                    return (
                      <span
                        className={getQuestionBadgeClasses(badge.isOfficialPyq)}
                      >
                        {badge.label}
                      </span>
                    );
                  })()}
                  {currentQuestionIsDropped && (
                    <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#C5BEB2]">
                      UPSC Dropped · 0 Penalty
                    </span>
                  )}
                  {showHindiSourcePill && (
                    <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/70 px-2 py-0.5 font-mono text-[10px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                      Hindi source text
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Mobile Per-Question Timer */}
                  <span className="metric-num inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] md:hidden">
                    <Timer className="h-3 w-3" />
                    {formatClock(
                      Math.floor(telemetry.activeQuestionElapsedMs / 1000)
                    )}
                  </span>

                  {/* Mark for Review Toggle */}
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      telemetry.toggleMarkForReview(currentQuestion.id)
                    }
                    aria-pressed={currentTelemetry.marked_for_review}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      currentTelemetry.marked_for_review
                        ? 'border-[#B45309]/45 bg-[#B45309]/12 text-[#92400E] dark:border-[#D99B43]/50 dark:bg-[#D99B43]/18 dark:text-[#F3D19B]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        currentTelemetry.marked_for_review
                          ? 'fill-[#B45309] text-[#B45309] dark:fill-[#D99B43] dark:text-[#D99B43]'
                          : ''
                      }`}
                    />
                    <span
                      className={`hidden sm:inline ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      {currentTelemetry.marked_for_review
                        ? copy.markedReview
                        : copy.markReview}
                    </span>
                  </button>
                </div>
              </div>

              {/* Question Stem (Opening Context / Premise) */}
              <div className="mt-5">
                <div
                  className={`whitespace-pre-line text-[15px] font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-base md:text-[17px] ${
                    formattedQuestion.isHindiStem
                      ? 'font-devanagari leading-relaxed'
                      : ''
                  }`}
                >
                  <TrapHighlighter
                    text={formattedQuestion.openingStem}
                    trapKeywords={activeTrapKeywords}
                    active={isRevealed}
                    lightSurface={isPaper}
                  />
                </div>
              </div>

              {/* Statement-Level Reading Tracker */}
              <StatementTracker
                statements={formattedQuestion.statements}
                statementsHi={formattedQuestion.statementsHi}
                statementMarks={currentTelemetry.statement_marks}
                trapKeywords={activeTrapKeywords}
                isRevealed={isRevealed}
                isPaper={isPaper}
                onToggleMark={(stmtNum, mark) =>
                  telemetry.toggleStatementMark(
                    currentQuestion.id,
                    stmtNum,
                    mark
                  )
                }
              />

              {/* Closing Interrogative / Code Prompt (below statements, above options) */}
              {formattedQuestion.closingPrompt && (
                <div
                  className={`mt-5 whitespace-pre-line text-[15px] font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-base md:text-[17px] ${
                    formattedQuestion.isHindiStem
                      ? 'font-devanagari leading-relaxed'
                      : ''
                  }`}
                >
                  <TrapHighlighter
                    text={formattedQuestion.closingPrompt}
                    trapKeywords={activeTrapKeywords}
                    active={isRevealed}
                    lightSurface={isPaper}
                  />
                </div>
              )}

              {/* 50-50 Option Elimination Engine */}
              <OptionEliminator
                options={currentQuestion.options}
                optionsHi={currentQuestion.options_hi}
                paperType={quiz.paper_type}
                selectedOption={currentTelemetry.selected_option}
                eliminatedOptions={currentTelemetry.eliminated_options}
                correctOption={currentQuestion.correct_option}
                isRevealed={isRevealed}
                isDropped={currentQuestionIsDropped}
                isPaper={isPaper}
                onSelectOption={(optKey) =>
                  telemetry.selectOption(currentQuestion.id, optKey)
                }
                onToggleEliminate={(optKey) =>
                  telemetry.toggleEliminateOption(currentQuestion.id, optKey)
                }
                onClearSelection={() =>
                  telemetry.clearSelectedOption(currentQuestion.id)
                }
              />

              {/* Practice: inline Show Answer (mobile/tablet) */}
              {mode === 'practice' && !isRevealed && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    telemetry.markPracticeChecked(currentQuestion.id)
                  }
                  className={`mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-4 text-sm font-semibold text-[#14532D] transition active:scale-[0.98] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] lg:hidden ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <Eye className="h-4 w-4" />
                  {copy.checkAnswer}
                </button>
              )}

              {/* Secondary calibration tools (collapsed by default) */}
              <details className="group mt-5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/60 dark:border-[#2E2A24] dark:bg-[#141311]/50">
                <summary
                  className={`flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 text-xs font-semibold text-[#5C564C] dark:text-[#A39B8E] ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <span>
                    {isHi
                      ? 'कॉन्फिडेंस और राउंड टैग (वैकल्पिक)'
                      : 'Confidence & round tags (optional)'}
                  </span>
                  <span className="text-[10px] transition-transform group-open:rotate-180">
                    ▼
                  </span>
                </summary>
                <div className="space-y-3 px-3 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                      Round:
                    </span>
                    {roundButtons.map((rb) => {
                      const active = currentRoundTag === rb.value;
                      return (
                        <button
                          key={rb.value}
                          type="button"
                          disabled={isSubmitting}
                          aria-pressed={active}
                          onClick={() =>
                            telemetry.setRoundTag(
                              currentQuestion.id,
                              active ? null : rb.value
                            )
                          }
                          className={`min-h-[40px] rounded-full border px-3 font-mono text-[11px] font-medium transition ${
                            active
                              ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] shadow-sm dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                              : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#1A1815]/35 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }`}
                        >
                          {rb.label}
                        </button>
                      );
                    })}
                  </div>
                  <ConfidenceSelector
                    confidenceTag={currentTelemetry.confidence_tag}
                    isFiftyFiftyAutoActive={isFiftyFiftyActive}
                    disabled={isRevealed || isSubmitting}
                    onSelect={(tag) =>
                      telemetry.setConfidenceTag(currentQuestion.id, tag)
                    }
                  />
                </div>
              </details>

              {/* Practice Mode Post-Check Reveal Panel */}
              {isRevealed && (
                <PracticeRevealPanel
                  question={currentQuestion}
                  paperType={quiz.paper_type}
                  selectedOption={currentTelemetry.selected_option}
                  parentPyq={parentPyq}
                  timeSpentMs={telemetry.activeQuestionElapsedMs}
                  isPaper={isPaper}
                />
              )}

              {/* Subtle Early Audit Exit (after 5 answered Qs) */}
              {canFinishEarly && (
                <div className="mt-5 border-t border-dashed border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                  {earlyExitOpen ? (
                    <div
                      role="group"
                      aria-label="Confirm early audit"
                      className="flex flex-col gap-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-3 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span>
                        Submit{' '}
                        <span className="metric-num font-mono font-semibold">
                          {answeredCount}
                        </span>{' '}
                        answered Qs &amp; view your -0.66 Trap Audit now?
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => void handleFinalSubmit(false)}
                          className="inline-flex items-center rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311]"
                        >
                          Yes, view audit
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => setEarlyExitOpen(false)}
                          className="inline-flex items-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                        >
                          Keep going
                        </button>
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setEarlyExitOpen(true)}
                      className="text-xs font-medium text-[#5C564C] underline-offset-2 transition hover:text-[#14532D] hover:underline dark:text-[#A39B8E] dark:hover:text-[#6EE7B7]"
                    >
                      Finish &amp; View Audit Early
                    </button>
                  )}
                </div>
              )}

              {/* Desktop Action Bar */}
              <div className="mt-6 hidden items-center justify-between gap-3 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24] lg:flex">
                <button
                  type="button"
                  disabled={isFirst || isSubmitting}
                  onClick={() =>
                    telemetry.goToQuestion(telemetry.currentIndex - 1)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#EDE6D6] disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6] dark:hover:bg-[#302C25] ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {copy.previous}
                </button>

                <div className="flex items-center gap-2.5">
                  {mode === 'practice' && !isRevealed && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        telemetry.markPracticeChecked(currentQuestion.id)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-4 py-2.5 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D]/15 dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876]/25 ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      <Eye className="h-4 w-4" />
                      {copy.checkAnswer}
                    </button>
                  )}

                  {!isLast ? (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        telemetry.goToQuestion(telemetry.currentIndex + 1)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      {copy.saveNext}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setConfirmOpen(true)}
                      className={`inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {copy.submitAudit}
                    </button>
                  )}
                </div>
              </div>

              {/* Quiet Desktop Keyboard Shortcut Hint */}
              <div className="mt-3 hidden items-center justify-between font-mono text-[10.5px] text-[#5C564C]/80 dark:text-[#A39B8E]/75 lg:flex">
                <span>
                  {isHi
                    ? 'कीबोर्ड: 1–4 चुनें · Enter आगे · ←/→ बदलें · Esc फोकस'
                    : 'Keys: 1–4 select · Enter next · Esc focus'}
                </span>
                <button
                  type="button"
                  onClick={() => setFocusMode((prev) => !prev)}
                  className="underline-offset-2 transition hover:text-[#1A1815] hover:underline dark:hover:text-[#F3EFE6]"
                >
                  {focusMode
                    ? isHi
                      ? 'फोकस बंद करें'
                      : 'Exit Focus'
                    : isHi
                      ? 'ज़ेन फोकस मोड'
                      : 'Zen Focus Mode'}
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Sticky Desktop Question Palette */}
          <aside
            className={
              focusMode
                ? 'hidden'
                : 'hidden lg:sticky lg:top-20 lg:col-span-4 lg:block'
            }
          >
            <QuestionPalette
              questions={questions}
              currentIndex={telemetry.currentIndex}
              telemetryByQuestionId={telemetry.telemetryByQuestionId}
              roundTags={roundTags}
              isPaper={isPaper}
              summaryCounts={telemetry.summaryCounts}
              isSubmitting={isSubmitting}
              onSelectQuestion={telemetry.goToQuestion}
              onRequestSubmit={() => setConfirmOpen(true)}
            />
          </aside>
        </div>
      </main>

      {/* Mobile-First Thumb-Friendly Fixed Bottom Bar */}
      <nav
        aria-label="Mobile question controls"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DED5C3] bg-[#F6F1E7]/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#141311]/95 lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst || isSubmitting}
            onClick={() => telemetry.goToQuestion(telemetry.currentIndex - 1)}
            className="inline-flex h-12 items-center justify-center gap-1 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3.5 text-xs font-semibold text-[#1A1815] transition active:scale-[0.98] disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
          >
            <ChevronLeft className="h-4 w-4" />
            {copy.previous}
          </button>

          <button
            type="button"
            onClick={() => setMobilePaletteOpen(true)}
            aria-label="Open question palette"
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#14532D]/30 bg-[#14532D]/10 px-2 font-mono text-xs font-semibold text-[#14532D] tabular-nums transition active:scale-[0.98] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Q {telemetry.currentIndex + 1}/{questions.length}
            </span>
          </button>

          {!isLast ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => telemetry.goToQuestion(telemetry.currentIndex + 1)}
              className="inline-flex h-12 items-center justify-center gap-1 rounded-xl bg-[#1A1815] px-4 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
            >
              {copy.saveNext}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
            >
              <Send className="h-3.5 w-3.5" />
              {copy.submitTest}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Collapsible Palette Drawer */}
      {mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-[#1A1815]/70 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Question palette drawer"
          onClick={() => setMobilePaletteOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <QuestionPalette
              questions={questions}
              currentIndex={telemetry.currentIndex}
              telemetryByQuestionId={telemetry.telemetryByQuestionId}
              roundTags={roundTags}
              isPaper={isPaper}
              summaryCounts={telemetry.summaryCounts}
              isSubmitting={isSubmitting}
              onSelectQuestion={telemetry.goToQuestion}
              onRequestSubmit={() => setConfirmOpen(true)}
              onCloseMobile={() => setMobilePaletteOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      <SubmitConfirmModal
        open={confirmOpen}
        isSubmitting={isSubmitting}
        summaryCounts={telemetry.summaryCounts}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleFinalSubmit(false)}
      />
    </div>
  );
}
