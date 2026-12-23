'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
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
import { uiCopy } from '@/lib/i18n/uiCopy';
import { formatQuestionForDisplay } from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { Question, Quiz, RoundTag } from '@/types/diagnostic';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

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

  // Keyboard navigation on desktop (ArrowLeft / ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmOpen || mobilePaletteOpen || isSubmitting) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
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
        onOpenMobilePalette={() => setMobilePaletteOpen(true)}
        onRequestSubmit={() => setConfirmOpen(true)}
      />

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
      <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Left Column: Active Question Sheet */}
          <section className="lg:col-span-8">
            <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6 lg:p-8">
              {/* Question Top Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3.5 dark:border-[#2E2A24]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#14532D] tabular-nums dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    Q {telemetry.currentIndex + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                    {currentQuestion.subject}
                  </span>
                  <span className="hidden rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] sm:inline-block">
                    {currentQuestion.topic}
                  </span>
                  {currentQuestion.source_type === 'PYQ_15YR' &&
                    currentQuestion.year && (
                      <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                        CSE {currentQuestion.year}
                      </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Mobile Per-Question Timer */}
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] md:hidden">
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
            </div>
          </section>

          {/* Right Column: Sticky Desktop Question Palette */}
          <aside className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block">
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
