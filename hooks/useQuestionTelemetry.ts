'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ConfidenceTag,
  OptionKey,
  Question,
  RoundTag,
} from '@/types/diagnostic';

// ============================================================================
// Behavioral Telemetry Types (Live Interactive Engine)
// ============================================================================

export type QuizMode = 'exam' | 'practice';

export type LiveStatementMark = 'TRUE' | 'FALSE' | 'DOUBT';

export interface StatementMarkEntry {
  mark: LiveStatementMark;
  at_ms: number;
}

export interface OptionClickEntry {
  option: OptionKey;
  at_ms: number;
}

export interface LiveQuestionTelemetry {
  question_id: string;
  question_order: number;
  time_spent_ms: number;
  first_click_ms: number | null;
  statement_marks: Record<number, StatementMarkEntry>;
  eliminated_options: OptionKey[];
  option_switch_history: OptionClickEntry[];
  confidence_tag: ConfidenceTag | null;
  selected_option: OptionKey | null;
  marked_for_review: boolean;
  visited: boolean;
  practice_checked: boolean;
  round_tag?: RoundTag;
}

export interface PersistedQuizSession {
  version: 1;
  quiz_id: string;
  started_at: string;
  current_index: number;
  remaining_seconds: number;
  questions: Record<string, LiveQuestionTelemetry>;
  last_saved_at: number;
}

export interface UseQuestionTelemetryOptions {
  quizId: string;
  questions: Question[];
  durationSeconds: number;
  mode: QuizMode;
  isSubmitted?: boolean;
  initialIndex?: number;
  onTimeExpired?: () => void;
}

const SESSION_KEY_PREFIX = 'prelims_audit_quiz_session_v1:';

function getSessionKey(quizId: string): string {
  return `${SESSION_KEY_PREFIX}${quizId}`;
}

function createInitialQuestionTelemetry(
  question: Question,
  order: number,
  isFirst: boolean
): LiveQuestionTelemetry {
  return {
    question_id: question.id,
    question_order: order,
    time_spent_ms: 0,
    first_click_ms: null,
    statement_marks: {},
    eliminated_options: [],
    option_switch_history: [],
    confidence_tag: null,
    selected_option: null,
    marked_for_review: false,
    visited: isFirst,
    practice_checked: false,
    round_tag: null,
  };
}

function buildInitialSession(
  quizId: string,
  questions: Question[],
  durationSeconds: number,
  initialIndex = 0
): PersistedQuizSession {
  const safeInitialIndex =
    questions.length > 0
      ? Math.max(0, Math.min(initialIndex, questions.length - 1))
      : 0;
  const map: Record<string, LiveQuestionTelemetry> = {};
  questions.forEach((q, idx) => {
    map[q.id] = createInitialQuestionTelemetry(q, idx, idx === safeInitialIndex);
  });

  return {
    version: 1,
    quiz_id: quizId,
    started_at: new Date().toISOString(),
    current_index: safeInitialIndex,
    remaining_seconds: durationSeconds,
    questions: map,
    last_saved_at: Date.now(),
  };
}

function readPersistedSession(
  quizId: string,
  questions: Question[],
  durationSeconds: number
): PersistedQuizSession | null {
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(getSessionKey(quizId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedQuizSession>;
    if (
      parsed.version !== 1 ||
      parsed.quiz_id !== quizId ||
      !parsed.questions ||
      typeof parsed.questions !== 'object'
    ) {
      return null;
    }

    // Reconcile stored questions with current quiz question list
    const reconciled: Record<string, LiveQuestionTelemetry> = {};
    questions.forEach((q, idx) => {
      const existing = parsed.questions?.[q.id];
      if (existing) {
        reconciled[q.id] = {
          ...createInitialQuestionTelemetry(q, idx, idx === 0),
          ...existing,
          question_id: q.id,
          question_order: idx,
          time_spent_ms:
            typeof existing.time_spent_ms === 'number' && existing.time_spent_ms >= 0
              ? existing.time_spent_ms
              : 0,
          statement_marks: existing.statement_marks ?? {},
          eliminated_options: Array.isArray(existing.eliminated_options)
            ? existing.eliminated_options
            : [],
          option_switch_history: Array.isArray(existing.option_switch_history)
            ? existing.option_switch_history
            : [],
        };
      } else {
        reconciled[q.id] = createInitialQuestionTelemetry(q, idx, idx === 0);
      }
    });

    const safeIndex =
      typeof parsed.current_index === 'number' &&
      parsed.current_index >= 0 &&
      parsed.current_index < questions.length
        ? parsed.current_index
        : 0;

    const safeRemaining =
      typeof parsed.remaining_seconds === 'number' && parsed.remaining_seconds >= 0
        ? Math.min(durationSeconds, parsed.remaining_seconds)
        : durationSeconds;

    return {
      version: 1,
      quiz_id: quizId,
      started_at: parsed.started_at ?? new Date().toISOString(),
      current_index: safeIndex,
      remaining_seconds: safeRemaining,
      questions: reconciled,
      last_saved_at: Date.now(),
    };
  } catch {
    return null;
  }
}

function writePersistedSession(session: PersistedQuizSession): void {
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(
      getSessionKey(session.quiz_id),
      JSON.stringify({ ...session, last_saved_at: Date.now() })
    );
  } catch {
    // Gracefully ignore sessionStorage quota / privacy errors
  }
}

export function clearPersistedQuizSession(quizId: string): void {
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(getSessionKey(quizId));
  } catch {
    // Ignore storage removal errors
  }
}

// ============================================================================
// Main Hook: useQuestionTelemetry
// ============================================================================

export function useQuestionTelemetry({
  quizId,
  questions,
  durationSeconds,
  mode,
  isSubmitted = false,
  initialIndex = 0,
  onTimeExpired,
}: UseQuestionTelemetryOptions) {
  const [session, setSession] = useState<PersistedQuizSession>(() => {
    const restored = readPersistedSession(quizId, questions, durationSeconds);
    return (
      restored ??
      buildInitialSession(quizId, questions, durationSeconds, initialIndex)
    );
  });

  // Live tick counter so UI displays fresh per-question time without mutating state every frame
  const [liveTickMs, setLiveTickMs] = useState<number>(0);

  // Refs for millisecond-accurate non-double-counting timer spans
  const sessionRef = useRef<PersistedQuizSession>(session);
  sessionRef.current = session;

  const activeQuestionIdRef = useRef<string | null>(
    questions[session.current_index]?.id ?? null
  );
  const activeSpanStartRef = useRef<number | null>(null);
  const isPausedRef = useRef<boolean>(false);
  const hasExpiredTriggeredRef = useRef<boolean>(false);
  const onTimeExpiredRef = useRef(onTimeExpired);
  onTimeExpiredRef.current = onTimeExpired;

  // Hydrate when quizId or questions change (e.g., async load finishes)
  const initializedKeyRef = useRef<string>('');
  useEffect(() => {
    if (questions.length === 0) return;
    const sig = `${quizId}:${questions.map((q) => q.id).join(',')}`;
    if (initializedKeyRef.current === sig) return;
    initializedKeyRef.current = sig;

    const restored = readPersistedSession(quizId, questions, durationSeconds);
    const nextSession =
      restored ??
      buildInitialSession(quizId, questions, durationSeconds, initialIndex);
    sessionRef.current = nextSession;
    setSession(nextSession);

    const activeQ = questions[nextSession.current_index];
    activeQuestionIdRef.current = activeQ?.id ?? null;
    activeSpanStartRef.current = isSubmitted ? null : performance.now();
    isPausedRef.current = isSubmitted;
    setLiveTickMs(0);
  }, [quizId, questions, durationSeconds, isSubmitted, initialIndex]);

  /**
   * Computes the exact live millisecond total for a question without mutating state.
   */
  const getLiveTimeMs = useCallback((questionId: string): number => {
    const base = sessionRef.current.questions[questionId]?.time_spent_ms ?? 0;
    if (
      !isPausedRef.current &&
      activeQuestionIdRef.current === questionId &&
      activeSpanStartRef.current !== null
    ) {
      const delta = Math.max(0, Math.round(performance.now() - activeSpanStartRef.current));
      return base + delta;
    }
    return base;
  }, []);

  /**
   * Flushes the current active timing span into `time_spent_ms` and synchronously
   * resets `activeSpanStartRef` so elapsed milliseconds can NEVER be double-counted.
   */
  const flushActiveSpan = useCallback(
    (resumeAfterFlush: boolean): PersistedQuizSession => {
      const currentSession = sessionRef.current;
      const activeQId = activeQuestionIdRef.current;
      const spanStart = activeSpanStartRef.current;

      let nextSession = currentSession;

      if (activeQId && spanStart !== null && !isPausedRef.current) {
        const now = performance.now();
        const deltaMs = Math.max(0, Math.round(now - spanStart));
        // Synchronously reset span start BEFORE state commit to eliminate any double-count window
        activeSpanStartRef.current = resumeAfterFlush ? now : null;

        const existing = currentSession.questions[activeQId];
        if (existing && deltaMs > 0) {
          nextSession = {
            ...currentSession,
            questions: {
              ...currentSession.questions,
              [activeQId]: {
                ...existing,
                time_spent_ms: existing.time_spent_ms + deltaMs,
              },
            },
            last_saved_at: Date.now(),
          };
          sessionRef.current = nextSession;
        }
      } else if (!resumeAfterFlush) {
        activeSpanStartRef.current = null;
      }

      if (!resumeAfterFlush) {
        isPausedRef.current = true;
      }

      return nextSession;
    },
    []
  );

  // Start / pause active timer span on mount, unmount, and submission state changes
  useEffect(() => {
    if (questions.length === 0) return;

    if (isSubmitted) {
      const flushed = flushActiveSpan(false);
      setSession(flushed);
      setLiveTickMs(0);
      return;
    }

    const activeQ = questions[sessionRef.current.current_index];
    activeQuestionIdRef.current = activeQ?.id ?? null;
    isPausedRef.current = false;
    activeSpanStartRef.current = performance.now();

    const handleVisibilityChange = () => {
      if (document.hidden) {
        const flushed = flushActiveSpan(false);
        writePersistedSession(flushed);
        setSession(flushed);
        setLiveTickMs(0);
      } else if (!isSubmitted) {
        isPausedRef.current = false;
        activeSpanStartRef.current = performance.now();
      }
    };

    const handleBeforeUnload = () => {
      const flushed = flushActiveSpan(true);
      writePersistedSession(flushed);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      const flushed = flushActiveSpan(false);
      writePersistedSession(flushed);
    };
  }, [questions, isSubmitted, flushActiveSpan]);

  // Persist every session update to sessionStorage
  useEffect(() => {
    if (questions.length === 0 || isSubmitted) return;
    writePersistedSession(session);
  }, [session, questions.length, isSubmitted]);

  // 1-second heartbeat for live question timer UI + exam countdown clock
  useEffect(() => {
    if (questions.length === 0 || isSubmitted) return;

    const intervalId = window.setInterval(() => {
      if (isPausedRef.current) return;

      if (activeSpanStartRef.current !== null) {
        setLiveTickMs(
          Math.max(0, Math.round(performance.now() - activeSpanStartRef.current))
        );
      }

      if (mode === 'exam') {
        setSession((prev) => {
          if (prev.remaining_seconds <= 1) {
            if (!hasExpiredTriggeredRef.current) {
              hasExpiredTriggeredRef.current = true;
              window.setTimeout(() => {
                onTimeExpiredRef.current?.();
              }, 0);
            }
            const next = { ...prev, remaining_seconds: 0, last_saved_at: Date.now() };
            sessionRef.current = next;
            return next;
          }
          const next = {
            ...prev,
            remaining_seconds: prev.remaining_seconds - 1,
            last_saved_at: Date.now(),
          };
          sessionRef.current = next;
          return next;
        });
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [mode, questions.length, isSubmitted]);

  // ==========================================================================
  // Navigation (Pause Old Question Timer -> Resume Target Question Timer)
  // ==========================================================================

  const goToQuestion = useCallback(
    (targetIndex: number) => {
      if (
        targetIndex < 0 ||
        targetIndex >= questions.length ||
        targetIndex === sessionRef.current.current_index
      ) {
        return;
      }

      // 1. Pause & commit elapsed ms for leaving question
      const flushed = flushActiveSpan(false);
      const targetQuestion = questions[targetIndex];
      if (!targetQuestion) return;

      const existingTarget =
        flushed.questions[targetQuestion.id] ??
        createInitialQuestionTelemetry(targetQuestion, targetIndex, false);

      const nextSession: PersistedQuizSession = {
        ...flushed,
        current_index: targetIndex,
        questions: {
          ...flushed.questions,
          [targetQuestion.id]: {
            ...existingTarget,
            visited: true,
          },
        },
        last_saved_at: Date.now(),
      };

      sessionRef.current = nextSession;
      setSession(nextSession);

      // 2. Resume timer for entering question
      activeQuestionIdRef.current = targetQuestion.id;
      if (!isSubmitted) {
        isPausedRef.current = false;
        activeSpanStartRef.current = performance.now();
      }
      setLiveTickMs(0);
    },
    [questions, flushActiveSpan, isSubmitted]
  );

  // ==========================================================================
  // Behavioral Mutation Handlers
  // ==========================================================================

  const mutateQuestion = useCallback(
    (
      questionId: string,
      updater: (
        prev: LiveQuestionTelemetry,
        elapsedMs: number
      ) => LiveQuestionTelemetry
    ) => {
      if (isSubmitted) return;

      const flushed = flushActiveSpan(true);
      const current = flushed.questions[questionId];
      if (!current) return;

      const elapsedMs = current.time_spent_ms;
      const updated = updater(current, elapsedMs);

      const nextSession: PersistedQuizSession = {
        ...flushed,
        questions: {
          ...flushed.questions,
          [questionId]: updated,
        },
        last_saved_at: Date.now(),
      };

      sessionRef.current = nextSession;
      setSession(nextSession);
      setLiveTickMs(0);
    },
    [flushActiveSpan, isSubmitted]
  );

  const toggleStatementMark = useCallback(
    (questionId: string, statementIndex: number, mark: LiveStatementMark) => {
      mutateQuestion(questionId, (prev, elapsedMs) => {
        const nextMarks = { ...prev.statement_marks };
        if (nextMarks[statementIndex]?.mark === mark) {
          delete nextMarks[statementIndex];
        } else {
          nextMarks[statementIndex] = { mark, at_ms: elapsedMs };
        }
        return {
          ...prev,
          first_click_ms: prev.first_click_ms ?? elapsedMs,
          statement_marks: nextMarks,
        };
      });
    },
    [mutateQuestion]
  );

  const toggleEliminateOption = useCallback(
    (questionId: string, optionKey: OptionKey) => {
      mutateQuestion(questionId, (prev, elapsedMs) => {
        const isAlreadyEliminated = prev.eliminated_options.includes(optionKey);
        const nextEliminated = isAlreadyEliminated
          ? prev.eliminated_options.filter((k) => k !== optionKey)
          : [...prev.eliminated_options, optionKey];

        // Clear selected option if it was just struck out
        const nextSelected =
          !isAlreadyEliminated && prev.selected_option === optionKey
            ? null
            : prev.selected_option;

        // Auto-default confidence to FIFTY_FIFTY when exactly 2 options are struck out
        const nextConfidence: ConfidenceTag | null =
          nextEliminated.length === 2 ? 'FIFTY_FIFTY' : prev.confidence_tag;

        return {
          ...prev,
          first_click_ms: prev.first_click_ms ?? elapsedMs,
          eliminated_options: nextEliminated,
          selected_option: nextSelected,
          confidence_tag: nextConfidence,
        };
      });
    },
    [mutateQuestion]
  );

  const selectOption = useCallback(
    (questionId: string, optionKey: OptionKey) => {
      mutateQuestion(questionId, (prev, elapsedMs) => {
        // Guard: struck-out options cannot be selected until un-struck
        if (prev.eliminated_options.includes(optionKey)) {
          return prev;
        }
        // Avoid duplicate consecutive switch log if already selected
        if (prev.selected_option === optionKey) {
          return prev;
        }

        const nextHistory: OptionClickEntry[] = [
          ...prev.option_switch_history,
          { option: optionKey, at_ms: elapsedMs },
        ];

        return {
          ...prev,
          first_click_ms: prev.first_click_ms ?? elapsedMs,
          selected_option: optionKey,
          option_switch_history: nextHistory,
        };
      });
    },
    [mutateQuestion]
  );

  const clearSelectedOption = useCallback(
    (questionId: string) => {
      mutateQuestion(questionId, (prev) => ({
        ...prev,
        selected_option: null,
      }));
    },
    [mutateQuestion]
  );

  const setConfidenceTag = useCallback(
    (questionId: string, tag: ConfidenceTag) => {
      mutateQuestion(questionId, (prev, elapsedMs) => ({
        ...prev,
        first_click_ms: prev.first_click_ms ?? elapsedMs,
        confidence_tag: prev.confidence_tag === tag ? null : tag,
      }));
    },
    [mutateQuestion]
  );

  const toggleMarkForReview = useCallback(
    (questionId: string) => {
      mutateQuestion(questionId, (prev) => ({
        ...prev,
        marked_for_review: !prev.marked_for_review,
      }));
    },
    [mutateQuestion]
  );

  const markPracticeChecked = useCallback(
    (questionId: string) => {
      mutateQuestion(questionId, (prev) => ({
        ...prev,
        practice_checked: true,
      }));
    },
    [mutateQuestion]
  );

  const setRoundTag = useCallback(
    (questionId: string, round: RoundTag) => {
      mutateQuestion(questionId, (prev) => ({
        ...prev,
        round_tag: round,
      }));
    },
    [mutateQuestion]
  );

  /**
   * Flushes the live timer on the active question and returns the final
   * ordered telemetry snapshot ready for submission & diagnostic computation.
   */
  const finalizeSnapshot = useCallback((): {
    startedAt: string;
    telemetryList: LiveQuestionTelemetry[];
    remainingSeconds: number;
  } => {
    const flushed = flushActiveSpan(false);
    setSession(flushed);
    setLiveTickMs(0);

    const telemetryList = questions.map((q, idx) => {
      const existing = flushed.questions[q.id];
      return existing ?? createInitialQuestionTelemetry(q, idx, idx === 0);
    });

    return {
      startedAt: flushed.started_at,
      telemetryList,
      remainingSeconds: flushed.remaining_seconds,
    };
  }, [flushActiveSpan, questions]);

  const currentQuestion = questions[session.current_index] ?? null;
  const currentTelemetry = currentQuestion
    ? session.questions[currentQuestion.id] ?? null
    : null;

  const activeQuestionElapsedMs = useMemo(() => {
    if (!currentTelemetry) return 0;
    return currentTelemetry.time_spent_ms + liveTickMs;
  }, [currentTelemetry, liveTickMs]);

  const summaryCounts = useMemo(() => {
    let answered = 0;
    let markedForReview = 0;
    let fiftyFiftyActive = 0;
    let skipped = 0;

    for (const q of questions) {
      const t = session.questions[q.id];
      if (!t) continue;
      if (t.selected_option !== null) answered += 1;
      if (t.marked_for_review) markedForReview += 1;
      if (t.eliminated_options.length === 2) fiftyFiftyActive += 1;
      if (t.visited && t.selected_option === null) skipped += 1;
    }

    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
      markedForReview,
      fiftyFiftyActive,
      skipped,
    };
  }, [questions, session.questions]);

  return {
    currentIndex: session.current_index,
    currentQuestion,
    currentTelemetry,
    telemetryByQuestionId: session.questions,
    remainingSeconds: session.remaining_seconds,
    startedAt: session.started_at,
    activeQuestionElapsedMs,
    summaryCounts,
    getLiveTimeMs,
    goToQuestion,
    toggleStatementMark,
    toggleEliminateOption,
    selectOption,
    clearSelectedOption,
    setConfidenceTag,
    toggleMarkForReview,
    markPracticeChecked,
    setRoundTag,
    finalizeSnapshot,
    clearSession: () => clearPersistedQuizSession(quizId),
  };
}
