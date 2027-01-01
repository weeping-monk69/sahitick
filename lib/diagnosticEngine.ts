import type {
  BucketPerformanceMetrics,
  ConfidenceTag,
  DiagnosticSummary,
  FiftyFiftyVerdict,
  MarksLostAudit,
  MistakeCategory,
  OptionKey,
  OptionSwitchEvent,
  PaperType,
  Question,
  QuestionTelemetry,
  SelectionVerdict,
  StatementMarkValue,
  SubjectModuleMetrics,
  ThreeBucketPerformance,
} from '@/types/diagnostic';

// ============================================================================
// Scoring Constants & Rounding Helpers
// ============================================================================

export const UPSC_SCORING = {
  GS_1: {
    correct: 2.0,
    wrong: 0.66,
    skipped: 0,
  },
  CSAT: {
    correct: 2.5,
    wrong: 0.83,
    skipped: 0,
  },
} as const;

export const DIAGNOSTIC_THRESHOLDS = {
  SMART_BOUNCER_SKIP_MAX_MS: 25_000,
  KEYWORD_BLINDNESS_MAX_MS: 18_000,
  TIME_SINKHOLE_PRIOR_MIN_MS: 150_000,
  TIME_SINKHOLE_RUSHED_MAX_MS: 20_000,
  LATE_TEST_LAST_FRACTION: 0.3, // Last 30% of the quiz
  LATE_TEST_FASTER_RATIO: 0.65, // > 35% faster than first-half average
  PYQ_HIGH_ACCURACY_PCT: 65,
  STATIC_LOW_ACCURACY_PCT: 50,
  PYQ_STATIC_GAP_PCT: 20,
} as const;

export const MISTAKE_PRIORITY_ORDER: readonly MistakeCategory[] = [
  'SECOND_GUESSING_TRAP',
  'KEYWORD_BLINDNESS',
  'PAIR_COUNTING_ERROR',
  'FIFTY_FIFTY_CONVERSION_FAIL',
  'TIME_SINKHOLE',
  'LATE_TEST_FATIGUE',
  'BLIND_GUESS_PENALTY',
  'CONCEPTUAL_GAP',
] as const;

export interface MistakeCategoryMeta {
  label: string;
  shortLabel: string;
  description: string;
  remedy: string;
  auditGroup: 'SILLY_RUSHED' | 'KNOWLEDGE_GAP' | 'EGO_BLIND';
  badgeTone: 'rose' | 'amber' | 'orange' | 'purple' | 'sky' | 'slate';
}

export const MISTAKE_CATEGORY_META: Record<MistakeCategory, MistakeCategoryMeta> =
  {
    SECOND_GUESSING_TRAP: {
      label: 'Second-Guessing Trap',
      shortLabel: 'Second-Guessing',
      description:
        'You had selected the correct option earlier, then switched away to a wrong answer.',
      remedy:
        'Lock your first instinct unless you uncover concrete factual proof contradicting it.',
      auditGroup: 'SILLY_RUSHED',
      badgeTone: 'rose',
    },
    KEYWORD_BLINDNESS: {
      label: 'Keyword Blindness',
      shortLabel: 'Keyword Trap',
      description:
        'Rushed through examiner trap words (e.g., "only", "cannot", polarity flips) in under 18s.',
      remedy:
        'Force a 5-second qualifier scan on extreme words and negative stems before clicking.',
      auditGroup: 'SILLY_RUSHED',
      badgeTone: 'rose',
    },
    PAIR_COUNTING_ERROR: {
      label: 'Pair-Counting Error',
      shortLabel: 'Pair Counting',
      description:
        'Your statement-level True/False marks contradicted the final option you clicked.',
      remedy:
        'Recount marked ✓ statements explicitly against option labels before advancing.',
      auditGroup: 'SILLY_RUSHED',
      badgeTone: 'orange',
    },
    FIFTY_FIFTY_CONVERSION_FAIL: {
      label: '50-50 Conversion Fail',
      shortLabel: '50-50 Misfire',
      description:
        'Successfully eliminated 2 options but chose the wrong option out of the final pair.',
      remedy:
        'Compare the remaining two options for subtle constitutional or statutory qualifiers.',
      auditGroup: 'KNOWLEDGE_GAP',
      badgeTone: 'amber',
    },
    TIME_SINKHOLE: {
      label: 'Time Sinkhole Spillover',
      shortLabel: 'Time Sinkhole',
      description:
        'Stalled >2.5 mins on an earlier question, causing panic-rushing (<20s) on this question.',
      remedy:
        'Enforce a hard 90-second walk-away timer so one tough question never wrecks the next.',
      auditGroup: 'SILLY_RUSHED',
      badgeTone: 'purple',
    },
    LATE_TEST_FATIGUE: {
      label: 'Late-Test Fatigue',
      shortLabel: 'Late Fatigue',
      description:
        'Occurred in the final 30% of the paper while moving >35% faster than your first-half pace.',
      remedy:
        'Practice 2-round pacing: harvest Must-Dos cleanly first so the final 30 Qs stay calm.',
      auditGroup: 'SILLY_RUSHED',
      badgeTone: 'sky',
    },
    BLIND_GUESS_PENALTY: {
      label: 'Blind Guess Penalty',
      shortLabel: 'Blind Guess',
      description:
        'Attempted with zero option eliminations and zero statement evaluation—pure negative bleed.',
      remedy:
        'Hard-skip any question where you cannot reliably eliminate at least one option.',
      auditGroup: 'EGO_BLIND',
      badgeTone: 'amber',
    },
    CONCEPTUAL_GAP: {
      label: 'Conceptual Gap',
      shortLabel: 'Conceptual Gap',
      description:
        'Genuine static or current-affairs knowledge gap requiring targeted concept revision.',
      remedy:
        'Revise the parent PYQ concept cluster and surrounding peripheral angles in your Mistake Vault.',
      auditGroup: 'KNOWLEDGE_GAP',
      badgeTone: 'slate',
    },
  };

export interface SelectionVerdictMeta {
  label: string;
  shortLabel: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';
}

export const SELECTION_VERDICT_META: Record<
  SelectionVerdict,
  SelectionVerdictMeta
> = {
  EGO_BOUNCER_TRAP: {
    label: 'Ego Bouncer Trap (-0.66)',
    shortLabel: 'Ego Bouncer Trap',
    tone: 'rose',
  },
  SMART_BOUNCER_SKIP: {
    label: 'Smart Bouncer Skip (<25s)',
    shortLabel: 'Smart Bouncer Skip',
    tone: 'indigo',
  },
  SLOW_BOUNCER_SKIP: {
    label: 'Slow Bouncer Skip (≥25s)',
    shortLabel: 'Slow Bouncer Skip',
    tone: 'slate',
  },
  CUTOFF_LEAK_MISS: {
    label: 'Cutoff Leak Miss (Must-Do)',
    shortLabel: 'Missed Must-Do',
    tone: 'rose',
  },
  FIFTY_FIFTY_WIN: {
    label: '50-50 Win (+2.00)',
    shortLabel: '50-50 Win',
    tone: 'emerald',
  },
  FIFTY_FIFTY_LOSS: {
    label: '50-50 Loss (-0.66)',
    shortLabel: '50-50 Loss',
    tone: 'amber',
  },
  OPTIMAL_HIT: {
    label: 'Optimal Hit (+2.00)',
    shortLabel: 'Optimal Hit',
    tone: 'emerald',
  },
  SMART_SKIP: {
    label: 'Disciplined Skip',
    shortLabel: 'Disciplined Skip',
    tone: 'slate',
  },
  BOUNCER_LOSS: {
    label: 'Bouncer Attempt Loss (-0.66)',
    shortLabel: 'Bouncer Loss',
    tone: 'amber',
  },
};

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getScoringScheme(paperType: PaperType = 'GS_1') {
  return paperType === 'CSAT' ? UPSC_SCORING.CSAT : UPSC_SCORING.GS_1;
}

export function calculateNetScore(
  correct: number,
  wrong: number,
  paperType: PaperType = 'GS_1'
): number {
  const scheme = getScoringScheme(paperType);
  return round2(correct * scheme.correct - wrong * scheme.wrong);
}

const DROPPED_QUESTION_TEXT_RE =
  /\[\s*UPSC\s+Official\s+Key\s*:\s*Question\s+Dropped\s*\]|\bQuestion\s+Dropped\b|\bofficially\s+dropped\s+by\s+UPSC\b|\bdropped\s+from\s+evaluation\b/i;

/**
 * Detects officially dropped UPSC PYQs so they are excluded from -0.66 negative
 * penalty calculations and rendered with a neutral "UPSC Dropped · 0 Penalty" badge.
 */
export function isDroppedUpscQuestion(
  question:
    | Pick<
        Question,
        | 'official_key_status'
        | 'correct_option'
        | 'explanation'
        | 'explanation_hi'
        | 'question_text'
      >
    | null
    | undefined
): boolean {
  if (!question) return false;
  if (question.official_key_status === 'DROPPED') return true;

  const rawKey = question.correct_option as string | null | undefined;
  if (!rawKey || !/^[ABCD]$/i.test(String(rawKey).trim())) {
    return true;
  }

  if (
    typeof question.explanation === 'string' &&
    DROPPED_QUESTION_TEXT_RE.test(question.explanation)
  ) {
    return true;
  }
  if (
    typeof question.explanation_hi === 'string' &&
    DROPPED_QUESTION_TEXT_RE.test(question.explanation_hi)
  ) {
    return true;
  }
  if (
    typeof question.question_text === 'string' &&
    DROPPED_QUESTION_TEXT_RE.test(question.question_text)
  ) {
    return true;
  }

  return false;
}

// ============================================================================
// Normalized Telemetry Input Contract (accepts Live OR Persisted Telemetry)
// ============================================================================

export type RawStatementMarkInput =
  | Record<string, StatementMarkValue>
  | Record<number, { mark: 'TRUE' | 'FALSE' | 'DOUBT'; at_ms: number }>;

export type RawSwitchHistoryInput =
  | OptionSwitchEvent[]
  | Array<{ option: OptionKey; at_ms: number }>;

export interface DiagnosticTelemetryInput {
  question_id: string;
  question_order: number;
  time_spent_ms: number;
  first_click_ms: number | null;
  statement_marks: RawStatementMarkInput;
  eliminated_options: OptionKey[];
  option_switch_history: RawSwitchHistoryInput;
  confidence_tag: ConfidenceTag | null;
  selected_option: OptionKey | null;
}

export interface NormalizedTelemetryRow {
  question_id: string;
  question_order: number;
  time_spent_ms: number;
  first_click_ms: number | null;
  statement_marks: Record<string, StatementMarkValue>;
  eliminated_options: OptionKey[];
  option_switch_history: OptionSwitchEvent[];
  confidence_tag: ConfidenceTag | null;
  selected_option: OptionKey | null;
}

export function normalizeStatementMarks(
  raw: RawStatementMarkInput | null | undefined
): Record<string, StatementMarkValue> {
  if (!raw || typeof raw !== 'object') return {};
  const normalized: Record<string, StatementMarkValue> = {};

  for (const [key, val] of Object.entries(raw)) {
    if (!val) continue;
    if (typeof val === 'string') {
      if (val === 'TRUE' || val === 'FALSE' || val === 'UNSURE') {
        normalized[key] = val;
      } else if (val === 'DOUBT') {
        normalized[key] = 'UNSURE';
      }
    } else if (typeof val === 'object' && 'mark' in val) {
      const m = val.mark;
      normalized[key] = m === 'DOUBT' ? 'UNSURE' : m;
    }
  }
  return normalized;
}

export function normalizeSwitchHistory(
  raw: RawSwitchHistoryInput | null | undefined
): OptionSwitchEvent[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  const events: OptionSwitchEvent[] = [];
  let prev: OptionKey | null = null;

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    if ('to' in entry) {
      const ev = entry as OptionSwitchEvent;
      events.push({
        from: ev.from ?? prev,
        to: ev.to ?? null,
        at_ms: Math.max(0, Number(ev.at_ms) || 0),
      });
      prev = ev.to ?? prev;
    } else if ('option' in entry) {
      const click = entry as { option: OptionKey; at_ms: number };
      events.push({
        from: prev,
        to: click.option,
        at_ms: Math.max(0, Number(click.at_ms) || 0),
      });
      prev = click.option;
    }
  }

  return events;
}

export function normalizeTelemetryInput(
  input: DiagnosticTelemetryInput,
  fallbackOrder: number
): NormalizedTelemetryRow {
  const uniqueEliminated = Array.from(
    new Set(Array.isArray(input.eliminated_options) ? input.eliminated_options : [])
  );

  return {
    question_id: input.question_id,
    question_order:
      typeof input.question_order === 'number' && input.question_order >= 0
        ? input.question_order
        : fallbackOrder,
    time_spent_ms: Math.max(0, Math.round(Number(input.time_spent_ms) || 0)),
    first_click_ms:
      typeof input.first_click_ms === 'number' && input.first_click_ms >= 0
        ? Math.round(input.first_click_ms)
        : null,
    statement_marks: normalizeStatementMarks(input.statement_marks),
    eliminated_options: uniqueEliminated,
    option_switch_history: normalizeSwitchHistory(input.option_switch_history),
    confidence_tag: input.confidence_tag ?? null,
    selected_option: input.selected_option ?? null,
  };
}

// ============================================================================
// Pure Behavioral Signal Detectors
// ============================================================================

/**
 * Returns true if the student previously selected the correct option and
 * subsequently switched away to a wrong final option.
 */
export function detectSecondGuessingTrap(
  question: Question,
  telemetry: Pick<
    NormalizedTelemetryRow,
    'selected_option' | 'option_switch_history'
  >
): boolean {
  if (
    telemetry.selected_option === null ||
    telemetry.selected_option === question.correct_option
  ) {
    return false;
  }
  const history = telemetry.option_switch_history;
  if (history.length < 2) return false;

  // Inspect all selections prior to the final wrong selection
  for (let i = 0; i < history.length - 1; i++) {
    const ev = history[i];
    if (ev.to === question.correct_option || ev.from === question.correct_option) {
      return true;
    }
  }
  // Also check if the last event switched directly FROM the correct option
  const lastEvent = history[history.length - 1];
  return lastEvent?.from === question.correct_option;
}

/**
 * Returns true if the student initially selected a wrong option and later
 * switched to the correct option.
 */
export function detectWrongToRightSwitch(
  question: Question,
  telemetry: Pick<
    NormalizedTelemetryRow,
    'selected_option' | 'option_switch_history'
  >
): boolean {
  if (telemetry.selected_option !== question.correct_option) return false;
  const history = telemetry.option_switch_history;
  if (history.length < 2) return false;
  const firstSelected = history[0]?.to ?? null;
  return firstSelected !== null && firstSelected !== question.correct_option;
}

/**
 * Parses a UPSC pair-counting option string (e.g., "Only one", "Only two pairs",
 * "All three", "None") into its expected integer count, or null if not a
 * pair-counting format.
 */
function parsePairCountFromOptionText(
  optionText: string,
  totalStatements: number
): number | null {
  const normalized = optionText.trim().toLowerCase();

  // Exclude numbered statement options like "1 only", "1 and 2 only"
  if (/\b\d+\s*(only|and|,|nor)\b/.test(normalized)) {
    return null;
  }

  if (
    /\bnone\b/.test(normalized) ||
    /\bno\s+(statement|pair|one)\b/.test(normalized)
  ) {
    return 0;
  }

  if (/\ball\b/.test(normalized)) {
    if (/\btwo\b|\b2\b/.test(normalized)) return 2;
    if (/\bthree\b|\b3\b/.test(normalized)) return 3;
    if (/\bfour\b|\b4\b/.test(normalized)) return 4;
    if (/\bfive\b|\b5\b/.test(normalized)) return 5;
    return totalStatements;
  }

  if (/\bonly\s+one\b|\b1\s+pair\b|\bone\s+pair\b/.test(normalized)) return 1;
  if (/\bonly\s+two\b|\b2\s+pairs?\b|\btwo\s+pairs?\b/.test(normalized))
    return 2;
  if (/\bonly\s+three\b|\b3\s+pairs?\b|\bthree\s+pairs?\b/.test(normalized))
    return 3;
  if (/\bonly\s+four\b|\b4\s+pairs?\b|\bfour\s+pairs?\b/.test(normalized))
    return 4;

  return null;
}

/**
 * Parses numbered combination options (e.g., "1 only", "2 and 3 only",
 * "Both 1 and 2", "Neither 1 nor 2") into the set of statement numbers
 * claimed to satisfy the prompt, or null if not a numbered combination option.
 */
function parseNumberedSelectionFromOptionText(
  optionText: string
): Set<number> | null {
  const normalized = optionText.trim().toLowerCase();
  if (/\bneither\b/.test(normalized)) {
    return new Set<number>();
  }
  const matches = normalized.match(/\b[1-9]\b/g);
  if (!matches || matches.length === 0) {
    return null;
  }
  return new Set(matches.map((m) => Number(m)));
}

function asksForIncorrectStatements(questionText: string): boolean {
  const lower = questionText.toLowerCase();
  return (
    /\bnot\s+correct\b/.test(lower) ||
    /\bincorrect\b/.test(lower) ||
    /\bwrong\b/.test(lower)
  );
}

/**
 * Detects whether a student's statement-level marks contradict or fail to match
 * their selected option on multi-statement / pair-counting UPSC questions.
 */
export function detectPairCountingError(
  question: Question,
  telemetry: Pick<NormalizedTelemetryRow, 'statement_marks' | 'selected_option'>
): boolean {
  if (question.statements.length < 2) return false;
  if (!telemetry.selected_option) return false;

  const markEntries = Object.entries(telemetry.statement_marks);
  if (markEntries.length === 0) return false;

  const selectedOptionObj = question.options.find(
    (opt) => opt.key === telemetry.selected_option
  );
  if (!selectedOptionObj) return false;

  const targetVal: StatementMarkValue = asksForIncorrectStatements(
    question.question_text
  )
    ? 'FALSE'
    : 'TRUE';
  const oppositeVal: StatementMarkValue =
    targetVal === 'TRUE' ? 'FALSE' : 'TRUE';

  // Map statement number (1-based) -> user's mark
  const markByStmtNum = new Map<number, StatementMarkValue>();
  question.statements.forEach((stmt, idx) => {
    const stmtNum = Number(stmt.id) || idx + 1;
    const directMark =
      telemetry.statement_marks[String(stmtNum)] ??
      telemetry.statement_marks[stmt.id];
    if (directMark) {
      markByStmtNum.set(stmtNum, directMark);
    }
  });

  if (markByStmtNum.size === 0) return false;

  // Case A: Pair-counting options ("Only one", "Only two", "All three", "None")
  const expectedPairCount = parsePairCountFromOptionText(
    selectedOptionObj.text,
    question.statements.length
  );
  if (expectedPairCount !== null) {
    let matchingCount = 0;
    let oppositeCount = 0;

    markByStmtNum.forEach((mark) => {
      if (mark === targetVal) matchingCount += 1;
      else if (mark === oppositeVal) oppositeCount += 1;
    });

    const minPossible = matchingCount;
    const maxPossible = question.statements.length - oppositeCount;

    if (expectedPairCount < minPossible || expectedPairCount > maxPossible) {
      return true;
    }

    // If user explicitly marked all statements TRUE/FALSE without UNSURE
    if (
      matchingCount + oppositeCount === question.statements.length &&
      expectedPairCount !== matchingCount
    ) {
      return true;
    }
  }

  // Case B: Numbered combination options ("1 only", "1 and 3 only", "Neither 1 nor 2")
  const claimedSet = parseNumberedSelectionFromOptionText(
    selectedOptionObj.text
  );
  if (claimedSet !== null) {
    let contradicted = false;
    markByStmtNum.forEach((mark, stmtNum) => {
      if (mark === targetVal && !claimedSet.has(stmtNum)) {
        contradicted = true;
      } else if (mark === oppositeVal && claimedSet.has(stmtNum)) {
        contradicted = true;
      }
    });
    if (contradicted) {
      return true;
    }
  }

  // Case C: Student evaluated EVERY statement accurately against ground truth
  // yet still picked a wrong final option
  let evaluatedDefinitively = 0;
  let allAccurate = true;
  question.statements.forEach((stmt, idx) => {
    const stmtNum = Number(stmt.id) || idx + 1;
    const mark = markByStmtNum.get(stmtNum);
    if (!mark || mark === 'UNSURE') {
      allAccurate = false;
      return;
    }
    evaluatedDefinitively += 1;
    if (typeof stmt.is_correct === 'boolean') {
      const markedBool = mark === 'TRUE';
      if (markedBool !== stmt.is_correct) {
        allAccurate = false;
      }
    } else {
      allAccurate = false;
    }
  });

  if (evaluatedDefinitively === question.statements.length && allAccurate) {
    return true;
  }

  return false;
}

// ============================================================================
// 8-Factor Mistake Classifier (Strict Priority Order 1 -> 8)
// ============================================================================

export interface MistakeClassificationContext {
  questionIndex: number;
  totalQuestions: number;
  hasPriorTimeSinkhole: boolean;
  firstHalfAvgTimeMs: number;
}

export function classifyMistakeCategory(
  question: Question,
  telemetry: NormalizedTelemetryRow,
  context: MistakeClassificationContext
): MistakeCategory | null {
  if (isDroppedUpscQuestion(question)) {
    return null;
  }
  // Only classify wrong attempts
  if (
    telemetry.selected_option === null ||
    telemetry.selected_option === question.correct_option
  ) {
    return null;
  }

  // 1. SECOND_GUESSING_TRAP: switched away from correct_option to a wrong option
  if (detectSecondGuessingTrap(question, telemetry)) {
    return 'SECOND_GUESSING_TRAP';
  }

  // 2. KEYWORD_BLINDNESS: trap_keywords present AND time_spent_ms < 18000 AND wrong
  if (
    question.trap_keywords.length > 0 &&
    telemetry.time_spent_ms < DIAGNOSTIC_THRESHOLDS.KEYWORD_BLINDNESS_MAX_MS
  ) {
    return 'KEYWORD_BLINDNESS';
  }

  // 3. PAIR_COUNTING_ERROR: statements >= 2, marks exist, marks contradict selected option
  if (detectPairCountingError(question, telemetry)) {
    return 'PAIR_COUNTING_ERROR';
  }

  // 4. FIFTY_FIFTY_CONVERSION_FAIL: eliminated exactly 2 options AND wrong
  if (telemetry.eliminated_options.length === 2) {
    return 'FIFTY_FIFTY_CONVERSION_FAIL';
  }

  // 5. TIME_SINKHOLE: a prior question took > 150000ms AND this question was rushed (< 20000ms) AND wrong
  if (
    context.hasPriorTimeSinkhole &&
    telemetry.time_spent_ms < DIAGNOSTIC_THRESHOLDS.TIME_SINKHOLE_RUSHED_MAX_MS
  ) {
    return 'TIME_SINKHOLE';
  }

  // 6. LATE_TEST_FATIGUE: last 30% of quiz, > 35% faster than first-half avg, AND wrong
  const isLast30Percent =
    context.totalQuestions >= 3 &&
    (context.questionIndex + 1) / context.totalQuestions >
      1 - DIAGNOSTIC_THRESHOLDS.LATE_TEST_LAST_FRACTION;

  if (
    isLast30Percent &&
    context.firstHalfAvgTimeMs > 0 &&
    telemetry.time_spent_ms <
      context.firstHalfAvgTimeMs * DIAGNOSTIC_THRESHOLDS.LATE_TEST_FASTER_RATIO
  ) {
    return 'LATE_TEST_FATIGUE';
  }

  // 7. BLIND_GUESS_PENALTY: 0 eliminations AND 0 statement marks AND wrong
  if (
    telemetry.eliminated_options.length === 0 &&
    Object.keys(telemetry.statement_marks).length === 0
  ) {
    return 'BLIND_GUESS_PENALTY';
  }

  // 8. CONCEPTUAL_GAP: fallback for genuine knowledge gap
  return 'CONCEPTUAL_GAP';
}

// ============================================================================
// Question Selection Audit (`selection_tier` vs User Behavior)
// ============================================================================

export function isFiftyFiftyBattle(
  question: Question,
  telemetry: Pick<NormalizedTelemetryRow, 'eliminated_options'>
): boolean {
  return (
    question.selection_tier === 'FIFTY_FIFTY' ||
    telemetry.eliminated_options.length === 2
  );
}

export function classifySelectionVerdict(
  question: Question,
  telemetry: NormalizedTelemetryRow,
  isCorrect: boolean | null
): SelectionVerdict {
  const skipped = telemetry.selected_option === null;
  const fiftyFifty = isFiftyFiftyBattle(question, telemetry);

  // BOUNCER audit
  if (question.selection_tier === 'BOUNCER') {
    if (skipped) {
      return telemetry.time_spent_ms <
        DIAGNOSTIC_THRESHOLDS.SMART_BOUNCER_SKIP_MAX_MS
        ? 'SMART_BOUNCER_SKIP'
        : 'SLOW_BOUNCER_SKIP';
    }
    if (!isCorrect) {
      if (telemetry.eliminated_options.length === 0) {
        return 'EGO_BOUNCER_TRAP';
      }
      if (telemetry.eliminated_options.length === 2) {
        return 'FIFTY_FIFTY_LOSS';
      }
      return 'BOUNCER_LOSS';
    }
    return telemetry.eliminated_options.length === 2
      ? 'FIFTY_FIFTY_WIN'
      : 'OPTIMAL_HIT';
  }

  // MUST_DO audit
  if (question.selection_tier === 'MUST_DO') {
    if (skipped || !isCorrect) {
      return 'CUTOFF_LEAK_MISS';
    }
    return telemetry.eliminated_options.length === 2
      ? 'FIFTY_FIFTY_WIN'
      : 'OPTIMAL_HIT';
  }

  // FIFTY_FIFTY tier audit
  if (skipped) {
    return 'SMART_SKIP';
  }

  if (fiftyFifty) {
    return isCorrect ? 'FIFTY_FIFTY_WIN' : 'FIFTY_FIFTY_LOSS';
  }

  return isCorrect ? 'OPTIMAL_HIT' : 'FIFTY_FIFTY_LOSS';
}

// ============================================================================
// Full Deterministic Attempt Diagnostic Analyzer
// ============================================================================

export interface AnalyzedQuestionResult {
  question: Question;
  telemetry: NormalizedTelemetryRow;
  is_correct: boolean | null;
  is_dropped?: boolean;
  mistake_category: MistakeCategory | null;
  selection_verdict: SelectionVerdict;
  marks_delta: number;
  recoverable_marks: number;
  is_fifty_fifty_battle: boolean;
}

export interface DiagnosticEngineOutput {
  paper_type: PaperType;
  net_score: number;
  potential_score: number;
  max_score: number;
  raw_correct: number;
  raw_wrong: number;
  skipped_count: number;
  dropped_count?: number;
  summary: DiagnosticSummary;
  question_results: AnalyzedQuestionResult[];
}

export function analyzeAttemptDiagnostics(params: {
  questions: Question[];
  telemetryList: DiagnosticTelemetryInput[];
  paperType?: PaperType;
}): DiagnosticEngineOutput {
  const { questions, telemetryList, paperType = 'GS_1' } = params;
  const scheme = getScoringScheme(paperType);

  const rawByQuestionId = new Map<string, DiagnosticTelemetryInput>();
  for (const row of telemetryList) {
    rawByQuestionId.set(row.question_id, row);
  }

  // Build ordered normalized rows aligned with question sequence
  const orderedPairs = questions.map((question, idx) => {
    const raw = rawByQuestionId.get(question.id);
    const normalized: NormalizedTelemetryRow = raw
      ? normalizeTelemetryInput(raw, idx)
      : {
          question_id: question.id,
          question_order: idx,
          time_spent_ms: 0,
          first_click_ms: null,
          statement_marks: {},
          eliminated_options: [],
          option_switch_history: [],
          confidence_tag: null,
          selected_option: null,
        };
    return { question, telemetry: normalized };
  });

  // Sort strictly by question_order for sequence-dependent rules (TIME_SINKHOLE & LATE_TEST_FATIGUE)
  orderedPairs.sort(
    (a, b) => a.telemetry.question_order - b.telemetry.question_order
  );

  const totalQuestions = orderedPairs.length;

  // Compute user's first-half average time (ms) for LATE_TEST_FATIGUE
  const firstHalfCount = Math.floor(totalQuestions / 2);
  let firstHalfTimeSum = 0;
  let firstHalfMeasured = 0;
  for (let i = 0; i < firstHalfCount; i++) {
    const tMs = orderedPairs[i].telemetry.time_spent_ms;
    if (tMs > 0) {
      firstHalfTimeSum += tMs;
      firstHalfMeasured += 1;
    }
  }
  const firstHalfAvgTimeMs =
    firstHalfMeasured > 0
      ? Math.round(firstHalfTimeSum / firstHalfMeasured)
      : 0;

  // Aggregates
  let rawCorrect = 0;
  let rawWrong = 0;
  let skippedCount = 0;
  let droppedCount = 0;
  let totalTimeMs = 0;

  // 50-50 Battleground
  let ffWins = 0;
  let ffLosses = 0;

  // Selection Discipline
  let mustDoTotal = 0;
  let mustDoCorrect = 0;
  let mustDoMissed = 0;
  let bouncerTotal = 0;
  let bouncerSkipped = 0;
  let smartBouncerSkips = 0;
  let slowBouncerSkips = 0;
  let bouncerAttemptedWrong = 0;
  let egoBouncerTraps = 0;

  // Option Switches
  let rightToWrongSwitches = 0;
  let wrongToRightSwitches = 0;

  // Mistake Breakdown & Marks Lost Audit
  const mistakeBreakdown: Partial<Record<MistakeCategory, number>> = {};
  let knowledgeGapsCount = 0;
  let knowledgeGapsMarks = 0;
  let sillyRushedCount = 0;
  let sillyRushedMarks = 0;
  let egoBouncerAuditCount = 0;
  let egoBouncerAuditMarks = 0;

  // Recoverable potential score components (no double-counting per question)
  let recoverableFromEgoBouncer = 0;
  let recoverableFromKeywordBlindness = 0;
  let recoverableFromSecondGuessing = 0;

  // Topic leaks
  const topicLeakCount = new Map<string, number>();

  // 3-Bucket Accumulators
  const bucketAcc: Record<
    'PYQ_15YR' | 'STATIC_AROUND_PYQ' | 'WEEKLY_CA',
    {
      label: string;
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      skipped: number;
    }
  > = {
    PYQ_15YR: {
      label: '15-Yr Verbatim PYQs',
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
    },
    STATIC_AROUND_PYQ: {
      label: 'Around-PYQ Peripheral Static',
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
    },
    WEEKLY_CA: {
      label: 'Weekly CA Backward-Linkage',
      total: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
    },
  };

  // Subject / Module Drill-down Accumulator
  const subjectModuleAcc = new Map<
    string,
    {
      subject: string;
      module_name: string;
      total: number;
      attempted: number;
      correct: number;
      wrong: number;
      skipped: number;
      timeSumMs: number;
      mistakes: Partial<Record<MistakeCategory, number>>;
    }
  >();

  let hasPriorTimeSinkhole = false;
  const questionResults: AnalyzedQuestionResult[] = [];

  for (let i = 0; i < totalQuestions; i++) {
    const { question, telemetry } = orderedPairs[i];
    totalTimeMs += telemetry.time_spent_ms;

    const selected = telemetry.selected_option;
    const isDropped = isDroppedUpscQuestion(question);

    if (isDropped) {
      droppedCount += 1;
      if (
        telemetry.time_spent_ms >
        DIAGNOSTIC_THRESHOLDS.TIME_SINKHOLE_PRIOR_MIN_MS
      ) {
        hasPriorTimeSinkhole = true;
      }

      questionResults.push({
        question,
        telemetry,
        is_correct: null,
        is_dropped: true,
        mistake_category: null,
        selection_verdict: 'SMART_SKIP',
        marks_delta: 0,
        recoverable_marks: 0,
        is_fifty_fifty_battle: false,
      });
      continue;
    }

    const isCorrect: boolean | null =
      selected === null ? null : selected === question.correct_option;
    const fiftyFifty = isFiftyFiftyBattle(question, telemetry);

    if (question.selection_tier === 'MUST_DO') mustDoTotal += 1;
    if (question.selection_tier === 'BOUNCER') bouncerTotal += 1;

    const selectionVerdict = classifySelectionVerdict(
      question,
      telemetry,
      isCorrect
    );

    const mistakeCategory = classifyMistakeCategory(question, telemetry, {
      questionIndex: i,
      totalQuestions,
      hasPriorTimeSinkhole,
      firstHalfAvgTimeMs,
    });

    // Update sinkhole flag AFTER evaluating current question so only PRIOR questions trigger it
    if (
      telemetry.time_spent_ms > DIAGNOSTIC_THRESHOLDS.TIME_SINKHOLE_PRIOR_MIN_MS
    ) {
      hasPriorTimeSinkhole = true;
    }

    let marksDelta = 0;
    let recoverableForQuestion = 0;

    if (selected === null) {
      skippedCount += 1;
      marksDelta = scheme.skipped;

      if (question.selection_tier === 'MUST_DO') {
        mustDoMissed += 1;
        topicLeakCount.set(
          question.topic,
          (topicLeakCount.get(question.topic) ?? 0) + 1
        );
      }
      if (question.selection_tier === 'BOUNCER') {
        bouncerSkipped += 1;
        if (selectionVerdict === 'SMART_BOUNCER_SKIP') {
          smartBouncerSkips += 1;
        } else {
          slowBouncerSkips += 1;
        }
      }
    } else if (isCorrect) {
      rawCorrect += 1;
      marksDelta = scheme.correct;

      if (question.selection_tier === 'MUST_DO') mustDoCorrect += 1;
      if (fiftyFifty) ffWins += 1;
      if (detectWrongToRightSwitch(question, telemetry)) {
        wrongToRightSwitches += 1;
      }
    } else {
      rawWrong += 1;
      marksDelta = -scheme.wrong;

      if (mistakeCategory) {
        mistakeBreakdown[mistakeCategory] =
          (mistakeBreakdown[mistakeCategory] ?? 0) + 1;
      }

      topicLeakCount.set(
        question.topic,
        (topicLeakCount.get(question.topic) ?? 0) + 1
      );

      if (question.selection_tier === 'MUST_DO') {
        mustDoMissed += 1;
      }
      if (question.selection_tier === 'BOUNCER') {
        bouncerAttemptedWrong += 1;
        if (selectionVerdict === 'EGO_BOUNCER_TRAP') {
          egoBouncerTraps += 1;
        }
      }
      if (fiftyFifty) {
        ffLosses += 1;
      }

      if (detectSecondGuessingTrap(question, telemetry)) {
        rightToWrongSwitches += 1;
      }

      // Marks Lost Audit Buckets (mutually exclusive per wrong question, measuring negative bleed + swing)
      if (selectionVerdict === 'EGO_BOUNCER_TRAP') {
        egoBouncerAuditCount += 1;
        egoBouncerAuditMarks = round2(egoBouncerAuditMarks + scheme.wrong);
      } else if (
        mistakeCategory === 'SECOND_GUESSING_TRAP' ||
        mistakeCategory === 'KEYWORD_BLINDNESS' ||
        mistakeCategory === 'PAIR_COUNTING_ERROR' ||
        mistakeCategory === 'TIME_SINKHOLE' ||
        mistakeCategory === 'LATE_TEST_FATIGUE'
      ) {
        sillyRushedCount += 1;
        sillyRushedMarks = round2(sillyRushedMarks + scheme.wrong);
      } else {
        knowledgeGapsCount += 1;
        knowledgeGapsMarks = round2(knowledgeGapsMarks + scheme.wrong);
      }

      // Potential Score Recovery (avoid double-counting a single question):
      // Avoiding SECOND_GUESSING_TRAP or KEYWORD_BLINDNESS turns -0.66 into +2.00 (+2.66 swing).
      // Skipping EGO_BOUNCER_TRAP turns -0.66 into 0 (+0.66 recovery).
      if (mistakeCategory === 'SECOND_GUESSING_TRAP') {
        recoverableForQuestion = round2(scheme.correct + scheme.wrong);
        recoverableFromSecondGuessing = round2(
          recoverableFromSecondGuessing + recoverableForQuestion
        );
      } else if (mistakeCategory === 'KEYWORD_BLINDNESS') {
        recoverableForQuestion = round2(scheme.correct + scheme.wrong);
        recoverableFromKeywordBlindness = round2(
          recoverableFromKeywordBlindness + recoverableForQuestion
        );
      } else if (selectionVerdict === 'EGO_BOUNCER_TRAP') {
        recoverableForQuestion = scheme.wrong;
        recoverableFromEgoBouncer = round2(
          recoverableFromEgoBouncer + recoverableForQuestion
        );
      }
    }

    // 3-Bucket Accumulation
    if (
      question.source_type === 'PYQ_15YR' ||
      question.source_type === 'STATIC_AROUND_PYQ' ||
      question.source_type === 'WEEKLY_CA'
    ) {
      const bucket = bucketAcc[question.source_type];
      bucket.total += 1;
      if (selected === null) {
        bucket.skipped += 1;
      } else {
        bucket.attempted += 1;
        if (isCorrect) bucket.correct += 1;
        else bucket.wrong += 1;
      }
    }

    // Subject & Module Accumulation
    const smKey = `${question.subject}::${question.module_name}`;
    let sm = subjectModuleAcc.get(smKey);
    if (!sm) {
      sm = {
        subject: question.subject,
        module_name: question.module_name,
        total: 0,
        attempted: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        timeSumMs: 0,
        mistakes: {},
      };
      subjectModuleAcc.set(smKey, sm);
    }
    sm.total += 1;
    sm.timeSumMs += telemetry.time_spent_ms;
    if (selected === null) {
      sm.skipped += 1;
    } else {
      sm.attempted += 1;
      if (isCorrect) sm.correct += 1;
      else {
        sm.wrong += 1;
        if (mistakeCategory) {
          sm.mistakes[mistakeCategory] =
            (sm.mistakes[mistakeCategory] ?? 0) + 1;
        }
      }
    }

    questionResults.push({
      question,
      telemetry,
      is_correct: isCorrect,
      mistake_category: mistakeCategory,
      selection_verdict: selectionVerdict,
      marks_delta: round2(marksDelta),
      recoverable_marks: recoverableForQuestion,
      is_fifty_fifty_battle: fiftyFifty && selected !== null,
    });
  }

  // Final Score Calculations (exclude officially dropped questions from max_score & penalty)
  const effectiveScoredQuestions = Math.max(0, totalQuestions - droppedCount);
  const netScore = calculateNetScore(rawCorrect, rawWrong, paperType);
  const maxScore = round2(effectiveScoredQuestions * scheme.correct);
  const totalRecoverableRaw = round2(
    recoverableFromEgoBouncer +
      recoverableFromKeywordBlindness +
      recoverableFromSecondGuessing
  );
  const potentialScore = round2(
    Math.min(maxScore, netScore + totalRecoverableRaw)
  );
  const recoverableMarksGap = round2(Math.max(0, potentialScore - netScore));

  // 50-50 Battleground Metrics
  const ffAttempted = ffWins + ffLosses;
  const ffStrikeRate =
    ffAttempted > 0 ? round2((ffWins / ffAttempted) * 100) : 0;
  const ffNetRoi = round2(ffWins * scheme.correct - ffLosses * scheme.wrong);
  const ffVerdict: FiftyFiftyVerdict =
    ffAttempted === 0
      ? 'NO_DATA'
      : ffNetRoi > 0
        ? 'KEEP_TAKING_RISKS'
        : 'TIGHTEN_ELIMINATION';

  // Option Switch Net Impact
  const swingPerSwitch = round2(scheme.correct + scheme.wrong);
  const netSwitchImpactMarks = round2(
    wrongToRightSwitches * swingPerSwitch -
      rightToWrongSwitches * swingPerSwitch
  );

  // Build 3-Bucket Performance & PYQ Rote-Memorization Warning
  const buildBucket = (
    key: 'PYQ_15YR' | 'STATIC_AROUND_PYQ' | 'WEEKLY_CA'
  ): BucketPerformanceMetrics => {
    const b = bucketAcc[key];
    return {
      source_type: key,
      label: b.label,
      total: b.total,
      attempted: b.attempted,
      correct: b.correct,
      wrong: b.wrong,
      skipped: b.skipped,
      accuracy_pct:
        b.attempted > 0 ? round2((b.correct / b.attempted) * 100) : 0,
      net_score: calculateNetScore(b.correct, b.wrong, paperType),
      max_score: round2(b.total * scheme.correct),
    };
  };

  const pyqBucket = buildBucket('PYQ_15YR');
  const staticBucket = buildBucket('STATIC_AROUND_PYQ');
  const caBucket = buildBucket('WEEKLY_CA');

  const pyqMemorizationWarning =
    pyqBucket.attempted > 0 &&
    staticBucket.attempted > 0 &&
    pyqBucket.accuracy_pct >= DIAGNOSTIC_THRESHOLDS.PYQ_HIGH_ACCURACY_PCT &&
    (staticBucket.accuracy_pct <=
      DIAGNOSTIC_THRESHOLDS.STATIC_LOW_ACCURACY_PCT ||
      pyqBucket.accuracy_pct - staticBucket.accuracy_pct >=
        DIAGNOSTIC_THRESHOLDS.PYQ_STATIC_GAP_PCT);

  const bucketPerformance: ThreeBucketPerformance = {
    PYQ_15YR: pyqBucket,
    STATIC_AROUND_PYQ: staticBucket,
    WEEKLY_CA: caBucket,
    pyq_memorization_warning: pyqMemorizationWarning,
    pyq_memorization_message: pyqMemorizationWarning
      ? 'Memorizing PYQs without mastering surrounding concepts'
      : null,
  };

  // Build Subject/Module Drill-down
  const subjectModuleBreakdown: SubjectModuleMetrics[] = Array.from(
    subjectModuleAcc.values()
  )
    .map((sm) => {
      const domEntry = Object.entries(sm.mistakes).sort(
        (a, b) => (b[1] ?? 0) - (a[1] ?? 0)
      )[0];
      return {
        subject: sm.subject,
        module_name: sm.module_name,
        total: sm.total,
        attempted: sm.attempted,
        correct: sm.correct,
        wrong: sm.wrong,
        skipped: sm.skipped,
        accuracy_pct:
          sm.attempted > 0 ? round2((sm.correct / sm.attempted) * 100) : 0,
        net_score: calculateNetScore(sm.correct, sm.wrong, paperType),
        avg_time_ms: sm.total > 0 ? Math.round(sm.timeSumMs / sm.total) : 0,
        dominant_mistake: domEntry ? (domEntry[0] as MistakeCategory) : null,
      };
    })
    .sort((a, b) => a.net_score - b.net_score); // Weakest modules first

  // Dominant Mistake Category (deterministic tie-break using priority order)
  let dominantMistake: MistakeCategory | null = null;
  let dominantCount = 0;
  for (const category of MISTAKE_PRIORITY_ORDER) {
    const count = mistakeBreakdown[category] ?? 0;
    if (count > dominantCount) {
      dominantCount = count;
      dominantMistake = category;
    }
  }

  const topLeakTopics = Array.from(topicLeakCount.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([topic]) => topic);

  const marksLostAudit: MarksLostAudit = {
    knowledge_gaps_count: knowledgeGapsCount,
    knowledge_gaps_marks: knowledgeGapsMarks,
    silly_rushed_count: sillyRushedCount,
    silly_rushed_marks: sillyRushedMarks,
    ego_bouncer_count: egoBouncerAuditCount,
    ego_bouncer_marks: egoBouncerAuditMarks,
    total_negative_marks_lost: round2(rawWrong * scheme.wrong),
    recoverable_marks_gap: recoverableMarksGap,
    recoverable_breakdown: {
      ego_bouncer_traps: recoverableFromEgoBouncer,
      keyword_blindness: recoverableFromKeywordBlindness,
      second_guessing_trap: recoverableFromSecondGuessing,
    },
  };

  const summary: DiagnosticSummary = {
    fifty_fifty_roi: {
      attempted: ffAttempted,
      correct: ffWins,
      wrong: ffLosses,
      accuracy_pct: ffStrikeRate,
      fifty_fifty_strike_rate: ffStrikeRate,
      net_marks: ffNetRoi,
      fifty_fifty_net_roi: ffNetRoi,
      verdict: ffVerdict,
    },
    selection_discipline: {
      must_do_total: mustDoTotal,
      must_do_correct: mustDoCorrect,
      must_do_missed: mustDoMissed,
      bouncer_total: bouncerTotal,
      bouncer_skipped: bouncerSkipped,
      smart_bouncer_skips: smartBouncerSkips,
      slow_bouncer_skips: slowBouncerSkips,
      bouncer_attempted_wrong: bouncerAttemptedWrong,
      ego_bouncer_traps: egoBouncerTraps,
      marks_leaked_on_bouncers: round2(bouncerAttemptedWrong * scheme.wrong),
    },
    overthinking_switches: {
      right_to_wrong: rightToWrongSwitches,
      wrong_to_right: wrongToRightSwitches,
      net_switch_impact_marks: netSwitchImpactMarks,
    },
    mistake_breakdown: mistakeBreakdown,
    marks_lost_audit: marksLostAudit,
    bucket_performance: bucketPerformance,
    subject_module_breakdown: subjectModuleBreakdown,
    dominant_mistake_category: dominantMistake,
    avg_time_per_question_ms:
      totalQuestions > 0 ? Math.round(totalTimeMs / totalQuestions) : 0,
    first_half_avg_time_ms: firstHalfAvgTimeMs,
    top_leak_topics: topLeakTopics,
    max_score: maxScore,
  };

  return {
    paper_type: paperType,
    net_score: netScore,
    potential_score: potentialScore,
    max_score: maxScore,
    raw_correct: rawCorrect,
    raw_wrong: rawWrong,
    skipped_count: skippedCount,
    dropped_count: droppedCount,
    summary,
    question_results: questionResults,
  };
}

/**
 * Convenience re-analyzer that takes persisted `QuestionTelemetry[]` rows and
 * `Question[]` and deterministically recomputes the full `DiagnosticEngineOutput`.
 * Useful for upgrading legacy stored attempts or validating reports client-side.
 */
export function reanalyzePersistedAttempt(
  questions: Question[],
  telemetryRows: QuestionTelemetry[],
  paperType: PaperType = 'GS_1'
): DiagnosticEngineOutput {
  return analyzeAttemptDiagnostics({
    questions,
    telemetryList: telemetryRows,
    paperType,
  });
}

/**
 * Formats a click/switch timeline for a question into a human-readable string
 * such as "Selected B at 32s -> Switched B -> D at 68s".
 */
export function formatOptionTimeline(
  history: OptionSwitchEvent[],
  firstClickMs: number | null
): string[] {
  const steps: string[] = [];
  if (history.length === 0) {
    if (firstClickMs !== null) {
      steps.push(`First interaction at ${Math.round(firstClickMs / 1000)}s`);
    }
    return steps;
  }

  history.forEach((ev, idx) => {
    const sec = Math.round((ev.at_ms || 0) / 1000);
    if (idx === 0 || !ev.from) {
      if (ev.to) steps.push(`Selected ${ev.to} at ${sec}s`);
    } else if (ev.to && ev.from !== ev.to) {
      steps.push(`Switched ${ev.from} → ${ev.to} at ${sec}s`);
    }
  });

  return steps;
}
