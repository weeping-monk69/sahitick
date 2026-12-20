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
import { submitQuizAttempt } from '@/lib/attemptStore';
import type { Question, Quiz } from '@/types/diagnostic';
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
      if (e.key === 'ArrowRight' && telemetry.currentIndex < questions.length - 1) {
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

  if (!currentQuestion || !currentTelemetry) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] px-4 text-sm text-slate-400">
        No questions available in this test.
      </div>
    );
  }

  const isFirst = telemetry.currentIndex === 0;
  const isLast = telemetry.currentIndex === questions.length - 1;
  const isRevealed = mode === 'practice' && currentTelemetry.practice_checked;
  const isFiftyFiftyActive = currentTelemetry.eliminated_options.length === 2;
  const parentPyq = currentQuestion.parent_pyq_id
    ? questionLookup.get(currentQuestion.parent_pyq_id) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#060913] pb-24 text-slate-100 lg:pb-10">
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
        <div className="border-b border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-center text-xs font-medium text-rose-200">
          Exam countdown expired — automatically finalizing your responses and
          generating your behavioral diagnostic report…
        </div>
      )}

      {/* Submission Failure Inline Error Banner + Retry CTA */}
      {submitError && (
        <div
          role="alert"
          className="border-b border-rose-500/50 bg-rose-950/70 px-4 py-3"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-xs text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <span className="font-semibold text-white">
                  Could not submit test:{' '}
                </span>
                <span>{submitError}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleFinalSubmit(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Submission
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Exam Workspace */}
      <main className="mx-auto max-w-7xl px-3 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Active Question Card */}
          <section className="lg:col-span-8">
            <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120] p-4 shadow-xl sm:p-6">
              {/* Question Top Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 font-mono text-xs font-bold text-indigo-200 tabular-nums">
                    Q {telemetry.currentIndex + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                    {currentQuestion.subject}
                  </span>
                  <span className="hidden rounded-md border border-slate-800/80 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-400 sm:inline-block">
                    {currentQuestion.topic}
                  </span>
                  {currentQuestion.source_type === 'PYQ_15YR' &&
                    currentQuestion.year && (
                      <span className="rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        CSE {currentQuestion.year}
                      </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Mobile Per-Question Timer */}
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950/70 px-2 py-1 font-mono text-[11px] text-slate-400 tabular-nums md:hidden">
                    <Timer className="h-3 w-3 text-slate-500" />
                    {formatClock(Math.floor(telemetry.activeQuestionElapsedMs / 1000))}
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
                        ? 'border-violet-500/60 bg-violet-500/20 text-violet-200'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        currentTelemetry.marked_for_review
                          ? 'fill-violet-400 text-violet-300'
                          : ''
                      }`}
                    />
                    <span className="hidden sm:inline">
                      {currentTelemetry.marked_for_review
                        ? 'Marked for Review'
                        : 'Mark for Review'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Question Stem */}
              <div className="mt-4">
                <p className="text-[15px] font-medium leading-relaxed text-white sm:text-base">
                  <TrapHighlighter
                    text={currentQuestion.question_text}
                    trapKeywords={currentQuestion.trap_keywords}
                    active={isRevealed}
                  />
                </p>
              </div>

              {/* Statement-Level Reading Tracker */}
              <StatementTracker
                statements={currentQuestion.statements}
                statementMarks={currentTelemetry.statement_marks}
                trapKeywords={currentQuestion.trap_keywords}
                isRevealed={isRevealed}
                onToggleMark={(stmtNum, mark) =>
                  telemetry.toggleStatementMark(
                    currentQuestion.id,
                    stmtNum,
                    mark
                  )
                }
              />

              {/* 50-50 Option Elimination Engine */}
              <OptionEliminator
                options={currentQuestion.options}
                paperType={quiz.paper_type}
                selectedOption={currentTelemetry.selected_option}
                eliminatedOptions={currentTelemetry.eliminated_options}
                correctOption={currentQuestion.correct_option}
                isRevealed={isRevealed}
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

              {/* Confidence Calibration Selector (directly above Next/Save action) */}
              <ConfidenceSelector
                confidenceTag={currentTelemetry.confidence_tag}
                isFiftyFiftyAutoActive={isFiftyFiftyActive}
                disabled={isRevealed || isSubmitting}
                onSelect={(tag) =>
                  telemetry.setConfidenceTag(currentQuestion.id, tag)
                }
              />

              {/* Practice Mode Post-Check Reveal Panel */}
              {isRevealed && (
                <PracticeRevealPanel
                  question={currentQuestion}
                  paperType={quiz.paper_type}
                  selectedOption={currentTelemetry.selected_option}
                  parentPyq={parentPyq}
                  timeSpentMs={telemetry.activeQuestionElapsedMs}
                />
              )}

              {/* Desktop Action Bar (Prev / Practice Check / Save & Next) */}
              <div className="mt-6 hidden items-center justify-between gap-3 border-t border-slate-800/90 pt-4 lg:flex">
                <button
                  type="button"
                  disabled={isFirst || isSubmitting}
                  onClick={() =>
                    telemetry.goToQuestion(telemetry.currentIndex - 1)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <div className="flex items-center gap-2.5">
                  {mode === 'practice' && !isRevealed && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        telemetry.markPracticeChecked(currentQuestion.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                    >
                      <Eye className="h-4 w-4" />
                      Check Answer
                    </button>
                  )}

                  {!isLast ? (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        telemetry.goToQuestion(telemetry.currentIndex + 1)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-950/60 transition hover:bg-indigo-500"
                    >
                      Save &amp; Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setConfirmOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit &amp; View Audit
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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/90 bg-[#060913]/95 px-3 py-2.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst || isSubmitting}
            onClick={() => telemetry.goToQuestion(telemetry.currentIndex - 1)}
            className="inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 transition active:scale-[0.98] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          {mode === 'practice' && !isRevealed && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => telemetry.markPracticeChecked(currentQuestion.id)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Check Answer
            </button>
          )}

          {!isLast ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => telemetry.goToQuestion(telemetry.currentIndex + 1)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition active:scale-[0.98] hover:bg-indigo-500"
            >
              Save &amp; Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition active:scale-[0.98] hover:bg-emerald-500"
            >
              <Send className="h-3.5 w-3.5" />
              Submit
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Collapsible Palette Drawer */}
      {mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-950/80 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Question palette drawer"
          onClick={() => setMobilePaletteOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <QuestionPalette
              questions={questions}
              currentIndex={telemetry.currentIndex}
              telemetryByQuestionId={telemetry.telemetryByQuestionId}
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
