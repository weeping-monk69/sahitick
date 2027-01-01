'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Loader2,
  Send,
  Timer,
  X,
} from 'lucide-react';
import GuestSignInGateModal from '@/components/auth/GuestSignInGateModal';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import ConfidenceSelector from '@/components/quiz/ConfidenceSelector';
import OptionEliminator from '@/components/quiz/OptionEliminator';
import PracticeRevealPanel from '@/components/quiz/PracticeRevealPanel';
import StatementTracker from '@/components/quiz/StatementTracker';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
import { submitInlinePracticeAttempt } from '@/lib/attemptStore';
import {
  isDroppedUpscQuestion,
  type DiagnosticEngineOutput,
} from '@/lib/diagnosticEngine';
import {
  getGuestAttemptCount,
  recordGuestAttempt,
  shouldTriggerGuestSignInGate,
} from '@/lib/guestGate';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import {
  containsDevanagariText,
  formatQuestionForDisplay,
} from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { Question } from '@/types/diagnostic';
import type { ExplorePracticeSessionSpec } from '@/types/explore';
import InlineAuditReport from './InlineAuditReport';

interface InlinePracticeRunnerProps {
  session: ExplorePracticeSessionSpec;
  onClose: () => void;
  onSessionCompleted?: (result: {
    diagnostic: DiagnosticEngineOutput;
    savedTo: 'supabase+local' | 'local';
  }) => void;
  onNextMicroTheme?: () => void;
  nextMicroThemeLabel?: string | null;
  reportFooterSlot?: (diagnostic: DiagnosticEngineOutput) => React.ReactNode;
  /** True only for logged-out guest users (never logged-in users or super-admin). */
  isGuest?: boolean;
  /** Optional starting question index (used to restore exact question after OAuth sign-in). */
  initialQuestionIndex?: number;
  /** Internal return path passed to `/auth/callback?next=...` from the soft sign-in gate. */
  guestReturnPath?: string;
  /** Optional hook called right before redirecting to Google/email login so the page can save exact resume state. */
  onBeforeGuestAuthRedirect?: (
    questionIndex: number,
    questionId: string | null
  ) => void;
}

function formatSec(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function InlinePracticeRunner({
  session,
  onClose,
  onSessionCompleted,
  onNextMicroTheme,
  nextMicroThemeLabel,
  reportFooterSlot,
  isGuest = false,
  initialQuestionIndex = 0,
  guestReturnPath = '/explore?resume=1',
  onBeforeGuestAuthRedirect,
}: InlinePracticeRunnerProps) {
  const [activeQuestions, setActiveQuestions] = useState<Question[]>(
    session.questions
  );
  const [attemptKey, setAttemptKey] = useState<string>(session.id);

  // Cleanly reset active question set & runner instance whenever topic/session switches (e.g. "Next: <Topic> →")
  useEffect(() => {
    setActiveQuestions(session.questions);
    setAttemptKey(session.id);
  }, [session.id, session.microThemeId, session.themeId, session.questions]);

  return (
    <InlinePracticeRunnerCore
      key={attemptKey}
      session={{ ...session, id: attemptKey, questions: activeQuestions }}
      onClose={onClose}
      onSessionCompleted={onSessionCompleted}
      onNextMicroTheme={onNextMicroTheme}
      nextMicroThemeLabel={nextMicroThemeLabel}
      reportFooterSlot={reportFooterSlot}
      isGuest={isGuest}
      initialQuestionIndex={initialQuestionIndex}
      guestReturnPath={guestReturnPath}
      onBeforeGuestAuthRedirect={onBeforeGuestAuthRedirect}
      onRetryMistakes={(mistakeQs) => {
        setActiveQuestions(mistakeQs);
        setAttemptKey(`${session.id}-retry-${Date.now()}`);
      }}
    />
  );
}

interface InlinePracticeRunnerCoreProps extends InlinePracticeRunnerProps {
  onRetryMistakes: (mistakeQuestions: Question[]) => void;
}

function InlinePracticeRunnerCore({
  session,
  onClose,
  onSessionCompleted,
  onNextMicroTheme,
  nextMicroThemeLabel,
  reportFooterSlot,
  isGuest = false,
  initialQuestionIndex = 0,
  guestReturnPath = '/explore?resume=1',
  onBeforeGuestAuthRedirect,
  onRetryMistakes,
}: InlinePracticeRunnerCoreProps) {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isHi = lang === 'hi';
  const isPaper = theme === 'light';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [guestGateOpen, setGuestGateOpen] = useState(false);
  const [guestGateTargetIndex, setGuestGateTargetIndex] = useState<number>(
    initialQuestionIndex
  );
  const [guestAttemptCount, setGuestAttemptCount] = useState<number>(() =>
    getGuestAttemptCount()
  );
  const [reportState, setReportState] = useState<{
    diagnostic: DiagnosticEngineOutput;
    submittedAt: string;
    savedTo: 'supabase+local' | 'local';
  } | null>(null);
  const submitLockRef = useRef(false);

  const telemetry = useQuestionTelemetry({
    quizId: session.id,
    questions: session.questions,
    durationSeconds: Math.max(300, session.questions.length * 75),
    mode: 'practice',
    isSubmitted: Boolean(reportState),
    initialIndex: initialQuestionIndex,
  });

  // Defense-in-depth reset if parent topic/session updates without remounting
  const prevSessionIdRef = useRef<string>(session.id);
  useEffect(() => {
    if (prevSessionIdRef.current !== session.id) {
      prevSessionIdRef.current = session.id;
      submitLockRef.current = false;
      setIsSubmitting(false);
      setReportState(null);
      telemetry.clearSession();
      telemetry.goToQuestion(initialQuestionIndex);
    }
  }, [session.id, initialQuestionIndex, telemetry]);

  const guardGuestQuestionAttempt = useCallback(
    (questionId: string, targetIndex: number, recordOnAllow: boolean): boolean => {
      if (!isGuest) return true;
      if (shouldTriggerGuestSignInGate(questionId)) {
        setGuestGateTargetIndex(targetIndex);
        setGuestAttemptCount(getGuestAttemptCount());
        setGuestGateOpen(true);
        return false;
      }
      if (recordOnAllow) {
        const count = recordGuestAttempt(questionId);
        setGuestAttemptCount(count);
      }
      return true;
    },
    [isGuest]
  );

  const handleNavigateToIndex = useCallback(
    (nextIndex: number) => {
      const targetQ = session.questions[nextIndex];
      if (!targetQ) return;
      if (!guardGuestQuestionAttempt(targetQ.id, nextIndex, false)) {
        return;
      }
      telemetry.goToQuestion(nextIndex);
    },
    [session.questions, guardGuestQuestionAttempt, telemetry]
  );

  const handleFinishSession = useCallback(async () => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const snapshot = telemetry.finalizeSnapshot();
      const res = await submitInlinePracticeAttempt({
        sessionTitle: session.title,
        sessionSource: session.source,
        microThemeId: session.microThemeId ?? null,
        questions: session.questions,
        liveTelemetryList: snapshot.telemetryList,
        startedAt: snapshot.startedAt,
      });
      telemetry.clearSession();
      setReportState({
        diagnostic: res.diagnostic,
        submittedAt: res.attempt.submitted_at ?? new Date().toISOString(),
        savedTo: res.savedTo,
      });
      onSessionCompleted?.({
        diagnostic: res.diagnostic,
        savedTo: res.savedTo,
      });
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  }, [telemetry, session, onSessionCompleted]);

  const currentQuestion = telemetry.currentQuestion;
  const currentTelemetry = telemetry.currentTelemetry;

  const formattedQuestion = useMemo(
    () =>
      currentQuestion ? formatQuestionForDisplay(currentQuestion, lang) : null,
    [currentQuestion, lang]
  );

  const activeTrapKeywords = useMemo(() => {
    if (!currentQuestion) return [];
    return getDisplayTrapKeywords(currentQuestion, lang, formattedQuestion);
  }, [currentQuestion, lang, formattedQuestion]);

  const activeLogicSteps = useMemo(() => {
    if (!currentQuestion) return [];
    return isHi &&
      currentQuestion.step_by_step_logic_hi &&
      currentQuestion.step_by_step_logic_hi.length > 0
      ? currentQuestion.step_by_step_logic_hi
      : currentQuestion.step_by_step_logic ?? [];
  }, [currentQuestion, isHi]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]"
      role="dialog"
      aria-modal="true"
      aria-label={session.title}
    >
      {/* Top Sticky Compact Runner Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DED5C3] bg-[#FBF8F1]/95 px-3 py-2.5 backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/95 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#14532D]/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                {session.source === 'MAPPING'
                  ? isHi
                    ? 'मैप ड्रिल'
                    : 'MAP DRILL'
                  : isHi
                    ? 'माइक्रो-थीम ड्रिल'
                    : 'MICRO-THEME'}
              </span>
              {!reportState && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                  <Timer className="h-3 w-3" />
                  {formatSec(
                    Math.floor(telemetry.activeQuestionElapsedMs / 1000)
                  )}
                </span>
              )}
            </div>
            <h2
              className={`mt-0.5 truncate text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {pickLang(lang, session.title, session.title_hi)}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle compact />
            {!reportState && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleFinishSession()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isHi ? 'रिपोर्ट देखें' : 'Submit & Audit'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close practice runner"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 pb-28 sm:px-6 sm:py-6 sm:pb-12">
        <div className="mx-auto max-w-4xl">
          {reportState ? (
            <InlineAuditReport
              sessionTitle={pickLang(lang, session.title, session.title_hi)}
              subjectName={session.subjectName}
              themeName={session.themeName}
              microThemeName={session.microThemeName}
              diagnostic={reportState.diagnostic}
              submittedAt={reportState.submittedAt}
              savedTo={reportState.savedTo}
              onRetryMistakes={onRetryMistakes}
              onNextMicroTheme={onNextMicroTheme}
              nextMicroThemeLabel={nextMicroThemeLabel}
              onClose={onClose}
              footerSlot={reportFooterSlot?.(reportState.diagnostic)}
            />
          ) : !currentQuestion || !currentTelemetry ? (
            <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-8 text-center text-sm text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
              {isHi
                ? 'इस फ़िल्टर के लिए अभी कोई प्रश्न उपलब्ध नहीं है।'
                : 'No questions available for this filter yet.'}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Compact Question Stepper Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {session.questions.map((q, idx) => {
                  const t = telemetry.telemetryByQuestionId[q.id];
                  const isCurrent = idx === telemetry.currentIndex;
                  const isAnswered = Boolean(t?.selected_option);
                  const isChecked = Boolean(t?.practice_checked);
                  const qIsDropped = isDroppedUpscQuestion(q);
                  const isRight =
                    !qIsDropped &&
                    isChecked &&
                    t?.selected_option === q.correct_option;
                  const isWrong =
                    !qIsDropped &&
                    isChecked &&
                    t?.selected_option !== null &&
                    t?.selected_option !== q.correct_option;

                  let pillClass =
                    'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]';
                  if (isRight) {
                    pillClass =
                      'border-[#14532D] bg-[#14532D]/15 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]';
                  } else if (isWrong) {
                    pillClass =
                      'border-[#B91C1C] bg-[#B91C1C]/15 text-[#B91C1C] dark:border-[#E06C65] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]';
                  } else if (isAnswered) {
                    pillClass =
                      'border-[#B45309]/45 bg-[#B45309]/12 text-[#B45309] dark:border-[#D99B43]/50 dark:bg-[#D99B43]/15 dark:text-[#D99B43]';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleNavigateToIndex(idx)}
                      className={`inline-flex h-8 min-w-[34px] shrink-0 items-center justify-center rounded-lg border px-2 font-mono text-xs font-semibold tabular-nums transition ${pillClass} ${
                        isCurrent
                          ? 'ring-2 ring-[#14532D] ring-offset-1 ring-offset-[#F6F1E7] dark:ring-[#34A876] dark:ring-offset-[#141311]'
                          : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Card */}
              <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-sm dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
                {/* Metadata Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3] pb-3 dark:border-[#2E2A24]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#14532D] tabular-nums dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                      Q {telemetry.currentIndex + 1} / {session.questions.length}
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
                          className={getQuestionBadgeClasses(
                            badge.isOfficialPyq
                          )}
                        >
                          {badge.compactLabel}
                        </span>
                      );
                    })()}
                    <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                      {currentQuestion.topic}
                    </span>
                    {isDroppedUpscQuestion(currentQuestion) && (
                      <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#C5BEB2]">
                        UPSC Dropped · 0 Penalty
                      </span>
                    )}
                    {!isHi &&
                      (formattedQuestion?.hasUnexpectedHindiInEn ||
                        currentQuestion.options.some((o) =>
                          containsDevanagariText(o.text)
                        )) && (
                        <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6]/70 px-2 py-0.5 font-mono text-[10px] font-medium text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                          Hindi source text
                        </span>
                      )}
                  </div>

                  <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    {telemetry.summaryCounts.answered}/{session.questions.length}{' '}
                    {isHi ? 'उत्तरित' : 'answered'}
                  </span>
                </div>

                {/* Question Stem (Opening Context / Premise) */}
                <div
                  className={`mt-4 whitespace-pre-line text-[15px] font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${
                    formattedQuestion?.isHindiStem
                      ? 'font-devanagari leading-relaxed'
                      : langFont
                  }`}
                >
                  <TrapHighlighter
                    text={
                      formattedQuestion?.openingStem ??
                      pickLang(
                        lang,
                        currentQuestion.question_text,
                        currentQuestion.question_text_hi
                      )
                    }
                    trapKeywords={activeTrapKeywords}
                    active={currentTelemetry.practice_checked}
                    lightSurface={isPaper}
                  />
                </div>

                {/* Statement Tracker */}
                <StatementTracker
                  statements={
                    formattedQuestion?.statements ?? currentQuestion.statements
                  }
                  statementsHi={
                    formattedQuestion
                      ? formattedQuestion.statementsHi
                      : currentQuestion.statements_hi
                  }
                  statementMarks={currentTelemetry.statement_marks}
                  trapKeywords={activeTrapKeywords}
                  isRevealed={currentTelemetry.practice_checked}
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
                {formattedQuestion?.closingPrompt && (
                  <div
                    className={`mt-5 whitespace-pre-line text-[15px] font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${
                      formattedQuestion.isHindiStem ? langFont : ''
                    }`}
                  >
                    <TrapHighlighter
                      text={formattedQuestion.closingPrompt}
                      trapKeywords={activeTrapKeywords}
                      active={currentTelemetry.practice_checked}
                      lightSurface={isPaper}
                    />
                  </div>
                )}

                {/* 50-50 Option Eliminator */}
                <OptionEliminator
                  options={currentQuestion.options}
                  optionsHi={currentQuestion.options_hi}
                  paperType={currentQuestion.paper_type}
                  selectedOption={currentTelemetry.selected_option}
                  eliminatedOptions={currentTelemetry.eliminated_options}
                  correctOption={currentQuestion.correct_option}
                  isRevealed={currentTelemetry.practice_checked}
                  isDropped={isDroppedUpscQuestion(currentQuestion)}
                  isPaper={isPaper}
                  onSelectOption={(opt) => {
                    if (
                      !guardGuestQuestionAttempt(
                        currentQuestion.id,
                        telemetry.currentIndex,
                        true
                      )
                    ) {
                      return;
                    }
                    telemetry.selectOption(currentQuestion.id, opt);
                  }}
                  onToggleEliminate={(opt) =>
                    telemetry.toggleEliminateOption(currentQuestion.id, opt)
                  }
                  onClearSelection={() =>
                    telemetry.clearSelectedOption(currentQuestion.id)
                  }
                />

                {/* Confidence Calibration */}
                <ConfidenceSelector
                  confidenceTag={currentTelemetry.confidence_tag}
                  isFiftyFiftyAutoActive={
                    currentTelemetry.eliminated_options.length === 2
                  }
                  disabled={currentTelemetry.practice_checked}
                  onSelect={(tag) =>
                    telemetry.setConfidenceTag(currentQuestion.id, tag)
                  }
                />

                {/* Instant Check / Reveal CTA */}
                {!currentTelemetry.practice_checked && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#DED5C3] pt-4 dark:border-[#2E2A24]">
                    <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
                      {isHi
                        ? 'ट्रैप शब्द और स्टेप-बाय-स्टेप लॉजिक देखने के लिए उत्तर जाँचें।'
                        : 'Reveal yellow/red trap keywords and step-by-step elimination logic.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !guardGuestQuestionAttempt(
                            currentQuestion.id,
                            telemetry.currentIndex,
                            true
                          )
                        ) {
                          return;
                        }
                        telemetry.markPracticeChecked(currentQuestion.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#14532D] bg-[#14532D]/10 px-4 py-2 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {isHi ? 'उत्तर व लॉजिक देखें' : 'Check Answer & Logic'}
                    </button>
                  </div>
                )}

                {/* Revealed Diagnostic Panel + Step-by-Step Logic */}
                {currentTelemetry.practice_checked && (
                  <>
                    {activeLogicSteps.length > 0 && (
                      <div className="mt-5 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] p-3.5 dark:border-amber-400/35 dark:bg-amber-400/10">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                          <Lightbulb className="h-3.5 w-3.5" />
                          {isHi
                            ? 'स्टेप-बाय-स्टेप एलिमिनेशन लॉजिक'
                            : 'Step-by-Step Elimination Logic'}
                        </div>
                        <ol
                          className={`mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                        >
                          {activeLogicSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <PracticeRevealPanel
                      question={currentQuestion}
                      paperType={currentQuestion.paper_type}
                      selectedOption={currentTelemetry.selected_option}
                      parentPyq={null}
                      timeSpentMs={currentTelemetry.time_spent_ms}
                      isPaper={isPaper}
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Mobile-First Navigation Bar (while solving) */}
      {!reportState && currentQuestion && (
        <footer className="sticky bottom-0 z-20 border-t border-[#DED5C3] bg-[#FBF8F1]/95 px-3 py-3 backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/95 sm:px-6">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
            <button
              type="button"
              disabled={telemetry.currentIndex === 0}
              onClick={() =>
                handleNavigateToIndex(telemetry.currentIndex - 1)
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#EDE6D6] disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
            >
              <ChevronLeft className="h-4 w-4" />
              {isHi ? 'पिछला' : 'Prev'}
            </button>

            <div className="flex items-center gap-2">
              {telemetry.currentIndex < session.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    handleNavigateToIndex(telemetry.currentIndex + 1)
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1A1815] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
                >
                  {isHi ? 'अगला प्रश्न' : 'Next'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleFinishSession()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311]"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {isHi ? 'सबमिट करें व ऑडिट देखें' : 'Finish & View Audit'}
                </button>
              )}
            </div>
          </div>
        </footer>
      )}
      {/* Calm 5-Question Soft Sign-In Gate for Logged-Out Guest Users */}
      <GuestSignInGateModal
        open={guestGateOpen}
        onClose={() => setGuestGateOpen(false)}
        returnPath={guestReturnPath}
        attemptedCount={guestAttemptCount}
        onBeforeAuthRedirect={() => {
          const targetQ =
            session.questions[guestGateTargetIndex] ?? currentQuestion ?? null;
          onBeforeGuestAuthRedirect?.(
            guestGateTargetIndex,
            targetQ?.id ?? null
          );
        }}
      />
    </div>
  );
}
