import {
  getScoringScheme,
  isDroppedUpscQuestion,
  round2,
} from '@/lib/diagnosticEngine';
import {
  getQuestionSignals,
  SIGNAL_DEFINITIONS,
  type SignalCode,
} from '@/lib/signals';
import type {
  Attempt,
  ConfidenceTag,
  MistakeCategory,
  Question,
  QuestionTelemetry,
} from '@/types/diagnostic';

// ============================================================================
// Mistake Vault v2 Domain Types (Error Tags & 1 -> 3 -> 7 -> 21 Spaced Recall)
// ============================================================================

export type MistakeErrorTag =
  | 'concept_gap'
  | 'extreme_word_trap'
  | 'fifty_fifty_guess'
  | 'option_switch_regret'
  | 'blind_guess';

export type RecallStage =
  | 'new'
  | 'day_1'
  | 'day_3'
  | 'day_7'
  | 'day_11'
  | 'day_21'
  | 'fixed';

export type MistakeCaptureReason =
  | 'wrong'
  | 'low_confidence'
  | 'fifty_fifty_guess';

export interface UserMistakeRecord {
  id?: string;
  user_id?: string | null;
  question_id: string;
  micro_theme_id: string | null;
  source_context: 'QUIZ' | 'MICRO_THEME' | 'MAPPING';
  capture_reason: MistakeCaptureReason;
  error_tag: MistakeErrorTag | null;
  recall_stage: RecallStage;
  trap_keywords: string[];
  signal_tags: string[];
  wrong_count: number;
  correct_streak: number;
  last_attempt_id: string | null;
  last_selected_option: string | null;
  last_confidence_tag: ConfidenceTag | null;
  last_mistake_category: MistakeCategory | null;
  last_seen_at: string;
  next_review_at: string;
  fixed_at: string | null;
  updated_at?: string | null;
}

/**
 * Normalizes UPSC GS-1 subject aliases so duplicate headings never split
 * Mistake Vault groups or filter dropdowns (e.g., "Indian Economy" -> "Economy",
 * "Indian Polity" -> "Polity", "Indian Geography" -> "Geography",
 * "Environment & Ecology" -> "Environment").
 */
export function normalizeSubjectName(
  rawSubject: string | null | undefined
): string {
  const trimmed = (rawSubject ?? '').trim();
  if (!trimmed) return 'General Studies';
  const lower = trimmed.toLowerCase().replace(/\s+/g, ' ');

  if (
    lower === 'indian economy' ||
    lower === 'economy' ||
    lower === 'economics'
  ) {
    return 'Economy';
  }
  if (
    lower === 'indian polity' ||
    lower === 'polity' ||
    lower === 'polity & governance' ||
    lower === 'polity and governance' ||
    lower === 'indian polity & governance' ||
    lower === 'indian polity and governance'
  ) {
    return 'Polity';
  }
  if (
    lower === 'indian geography' ||
    lower === 'geography' ||
    lower === 'physical & indian geography' ||
    lower === 'world & indian geography'
  ) {
    return 'Geography';
  }
  if (
    lower === 'environment & ecology' ||
    lower === 'environment and ecology' ||
    lower === 'ecology & environment' ||
    lower === 'ecology and environment' ||
    lower === 'environment'
  ) {
    return 'Environment';
  }
  if (
    lower === 'science & technology' ||
    lower === 'science and technology' ||
    lower === 'science & tech' ||
    lower === 'science and tech'
  ) {
    return 'Science & Technology';
  }
  if (
    lower === 'art & culture' ||
    lower === 'art and culture' ||
    lower === 'indian art & culture' ||
    lower === 'indian art and culture'
  ) {
    return 'Art & Culture';
  }

  return trimmed;
}

export function formatNextReviewShort(
  nextReviewAt: string | null | undefined,
  stage: RecallStage
): string {
  if (stage === 'fixed') return 'Resolved';
  if (!nextReviewAt) return 'Due today';
  const ms = Date.parse(nextReviewAt);
  if (!Number.isFinite(ms)) return 'Due today';
  if (ms <= Date.now()) return 'Due today';
  return new Date(ms).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
}

export const MISTAKE_ERROR_TAGS: ReadonlyArray<{
  key: MistakeErrorTag;
  label: string;
  shortLabel: string;
}> = [
  { key: 'concept_gap', label: 'Concept Gap', shortLabel: 'Concept Gap' },
  {
    key: 'extreme_word_trap',
    label: 'Extreme Word Trap',
    shortLabel: 'Extreme Word',
  },
  { key: 'fifty_fifty_guess', label: '50-50 Guess', shortLabel: '50-50 Guess' },
  {
    key: 'option_switch_regret',
    label: 'Option-Switch Regret',
    shortLabel: 'Option Switch',
  },
  { key: 'blind_guess', label: 'Blind Guess', shortLabel: 'Blind Guess' },
] as const;

export const RECALL_STAGE_META: Record<
  RecallStage,
  { label: string; intervalDays: number | null; stepIndex: number }
> = {
  new: { label: 'New', intervalDays: 0, stepIndex: 0 },
  day_1: { label: 'Day 1', intervalDays: 1, stepIndex: 1 },
  day_3: { label: 'Day 3', intervalDays: 3, stepIndex: 2 },
  day_7: { label: 'Day 7', intervalDays: 7, stepIndex: 3 },
  day_11: { label: 'Day 11', intervalDays: 11, stepIndex: 4 },
  day_21: { label: 'Day 21', intervalDays: 21, stepIndex: 5 },
  fixed: { label: 'Fixed', intervalDays: null, stepIndex: 6 },
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function deriveDefaultErrorTag(
  mistakeCategory: MistakeCategory | null | undefined,
  confidenceTag: ConfidenceTag | null | undefined
): MistakeErrorTag {
  switch (mistakeCategory) {
    case 'SECOND_GUESSING_TRAP':
      return 'option_switch_regret';
    case 'KEYWORD_BLINDNESS':
      return 'extreme_word_trap';
    case 'FIFTY_FIFTY_CONVERSION_FAIL':
      return 'fifty_fifty_guess';
    case 'BLIND_GUESS_PENALTY':
      return 'blind_guess';
    default:
      if (confidenceTag === 'GUESS') return 'blind_guess';
      if (confidenceTag === 'FIFTY_FIFTY') return 'fifty_fifty_guess';
      return 'concept_gap';
  }
}

/**
 * Advances spaced recall state machine:
 * `new -> day_1 (+1d) -> day_3 (+3d) -> day_7 (+7d) -> day_11 (+11d) -> day_21 (+21d) -> fixed`
 */
export function advanceRecallStage(
  current: RecallStage,
  now: Date = new Date()
): {
  nextStage: RecallStage;
  nextReviewAt: string;
  fixedAt: string | null;
} {
  const nowMs = now.getTime();
  switch (current) {
    case 'new':
      return {
        nextStage: 'day_1',
        nextReviewAt: new Date(nowMs + 1 * DAY_MS).toISOString(),
        fixedAt: null,
      };
    case 'day_1':
      return {
        nextStage: 'day_3',
        nextReviewAt: new Date(nowMs + 3 * DAY_MS).toISOString(),
        fixedAt: null,
      };
    case 'day_3':
      return {
        nextStage: 'day_7',
        nextReviewAt: new Date(nowMs + 7 * DAY_MS).toISOString(),
        fixedAt: null,
      };
    case 'day_7':
      return {
        nextStage: 'day_11',
        nextReviewAt: new Date(nowMs + 11 * DAY_MS).toISOString(),
        fixedAt: null,
      };
    case 'day_11':
      return {
        nextStage: 'day_21',
        nextReviewAt: new Date(nowMs + 21 * DAY_MS).toISOString(),
        fixedAt: null,
      };
    case 'day_21':
    case 'fixed':
      return {
        nextStage: 'fixed',
        nextReviewAt: new Date(nowMs + 90 * DAY_MS).toISOString(),
        fixedAt: now.toISOString(),
      };
  }
}

/**
 * Resets spaced recall to `day_1` (+24h) on a missed re-drill.
 */
export function resetRecallStage(now: Date = new Date()): {
  nextStage: RecallStage;
  nextReviewAt: string;
  fixedAt: null;
} {
  return {
    nextStage: 'day_1',
    nextReviewAt: new Date(now.getTime() + 1 * DAY_MS).toISOString(),
    fixedAt: null,
  };
}

export function isMistakeDueNow(
  record: Pick<UserMistakeRecord, 'recall_stage' | 'next_review_at'>,
  now: Date = new Date()
): boolean {
  if (record.recall_stage === 'fixed') return false;
  if (record.recall_stage === 'new') return true;
  const reviewMs = Date.parse(record.next_review_at);
  if (!Number.isFinite(reviewMs)) return true;
  return reviewMs <= now.getTime();
}

// ============================================================================
// -0.66 Leak Detector & "What-If Score" Analytics
// ============================================================================

export interface RecurringTrapItem {
  label: string;
  kind: 'trap_keyword' | 'signal_tag';
  wrongCount: number;
  marksLost: number;
}

export interface LeakDetectorMetrics {
  attemptsAnalyzed: number;
  questionsAttempted: number;
  totalCorrect: number;
  totalWrong: number;
  totalNegativeMarksLost: number;
  fiftyFifty: {
    attempted: number;
    correct: number;
    wrong: number;
    hitRatePct: number;
    netMarks: number;
    actualEvPerQuestion: number;
  };
  blindGuess: {
    attempted: number;
    wrong: number;
    marksLost: number;
  };
  optionSwitchRegret: {
    count: number;
    marksLost: number;
  };
  extremeWordBlindness: {
    count: number;
    marksLost: number;
  };
  topRecurringTraps: RecurringTrapItem[];
  weakestMicroTheme: {
    id: string;
    wrongCount: number;
    attempted: number;
    accuracyPct: number;
  } | null;
  whatIfScore: {
    currentNetAvg: number;
    whatIfNetAvg: number;
    deltaPerAttempt: number;
    totalRecoverableMarks: number;
    withoutBlindGuessMarks: number;
    withoutRepeatedTrapMarks: number;
  };
}

export function computeLeakDetectorMetrics(params: {
  attempts: Attempt[];
  telemetryByAttemptId: Record<string, QuestionTelemetry[]>;
  questionLookup: Map<string, Question>;
}): LeakDetectorMetrics {
  const { attempts, telemetryByAttemptId, questionLookup } = params;

  let questionsAttempted = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalNegativeMarksLost = 0;
  let totalNetMarks = 0;

  let ffAttempted = 0;
  let ffCorrect = 0;
  let ffWrong = 0;
  let ffNetMarks = 0;

  let blindAttempted = 0;
  let blindWrong = 0;
  let blindMarksLost = 0;

  let switchRegretCount = 0;
  let switchRegretMarksLost = 0;

  let extremeWordCount = 0;
  let extremeWordMarksLost = 0;

  const trapKeywordWrong = new Map<string, { count: number; marks: number }>();
  const signalWrong = new Map<SignalCode, { count: number; marks: number }>();
  const microThemeStats = new Map<
    string,
    { attempted: number; wrong: number }
  >();

  let validAttempts = 0;

  for (const att of attempts) {
    const rows = telemetryByAttemptId[att.id] ?? [];
    if (rows.length === 0) continue;
    validAttempts += 1;

    for (const row of rows) {
      if (row.selected_option === null) continue;
      const q = questionLookup.get(row.question_id);
      if (q && isDroppedUpscQuestion(q)) continue;
      const scheme = getScoringScheme(q?.paper_type ?? 'GS_1');

      questionsAttempted += 1;
      const isCorrect = row.is_correct === true;
      if (isCorrect) {
        totalCorrect += 1;
        totalNetMarks += scheme.correct;
      } else {
        totalWrong += 1;
        totalNegativeMarksLost += scheme.wrong;
        totalNetMarks -= scheme.wrong;
      }

      if (q?.micro_theme_id) {
        const cur = microThemeStats.get(q.micro_theme_id) ?? {
          attempted: 0,
          wrong: 0,
        };
        cur.attempted += 1;
        if (!isCorrect) cur.wrong += 1;
        microThemeStats.set(q.micro_theme_id, cur);
      }

      const isFiftyFifty =
        row.confidence_tag === 'FIFTY_FIFTY' ||
        row.eliminated_options.length === 2 ||
        row.selection_verdict === 'FIFTY_FIFTY_WIN' ||
        row.selection_verdict === 'FIFTY_FIFTY_LOSS';

      if (isFiftyFifty) {
        ffAttempted += 1;
        if (isCorrect) {
          ffCorrect += 1;
          ffNetMarks += scheme.correct;
        } else {
          ffWrong += 1;
          ffNetMarks -= scheme.wrong;
        }
      }

      const isBlindGuess =
        row.confidence_tag === 'GUESS' ||
        row.mistake_category === 'BLIND_GUESS_PENALTY' ||
        row.selection_verdict === 'EGO_BOUNCER_TRAP';

      if (isBlindGuess) {
        blindAttempted += 1;
        if (!isCorrect) {
          blindWrong += 1;
          blindMarksLost += scheme.wrong;
        }
      }

      if (!isCorrect) {
        if (row.mistake_category === 'SECOND_GUESSING_TRAP') {
          switchRegretCount += 1;
          switchRegretMarksLost += scheme.correct + scheme.wrong;
        }
        if (row.mistake_category === 'KEYWORD_BLINDNESS') {
          extremeWordCount += 1;
          extremeWordMarksLost += scheme.correct + scheme.wrong;
        }

        if (q) {
          for (const kw of q.trap_keywords ?? []) {
            const clean = kw.trim().toLowerCase();
            if (!clean) continue;
            const prev = trapKeywordWrong.get(clean) ?? { count: 0, marks: 0 };
            prev.count += 1;
            prev.marks += scheme.wrong;
            trapKeywordWrong.set(clean, prev);
          }
          for (const sig of getQuestionSignals(q)) {
            const prev = signalWrong.get(sig) ?? { count: 0, marks: 0 };
            prev.count += 1;
            prev.marks += scheme.wrong;
            signalWrong.set(sig, prev);
          }
        }
      }
    }
  }

  const topRecurringTraps: RecurringTrapItem[] = [
    ...Array.from(trapKeywordWrong.entries()).map(([kw, v]) => ({
      label: `"${kw}"`,
      kind: 'trap_keyword' as const,
      wrongCount: v.count,
      marksLost: round2(v.marks),
    })),
    ...Array.from(signalWrong.entries()).map(([code, v]) => ({
      label: SIGNAL_DEFINITIONS[code].labelEn,
      kind: 'signal_tag' as const,
      wrongCount: v.count,
      marksLost: round2(v.marks),
    })),
  ]
    .sort((a, b) => b.wrongCount - a.wrongCount || b.marksLost - a.marksLost)
    .slice(0, 6);

  let weakestMicroTheme: LeakDetectorMetrics['weakestMicroTheme'] = null;
  for (const [id, st] of Array.from(microThemeStats.entries())) {
    if (st.wrong === 0) continue;
    const acc = round2(((st.attempted - st.wrong) / st.attempted) * 100);
    if (
      !weakestMicroTheme ||
      st.wrong > weakestMicroTheme.wrongCount ||
      (st.wrong === weakestMicroTheme.wrongCount &&
        acc < weakestMicroTheme.accuracyPct)
    ) {
      weakestMicroTheme = {
        id,
        wrongCount: st.wrong,
        attempted: st.attempted,
        accuracyPct: acc,
      };
    }
  }

  const denomAttempts = Math.max(1, validAttempts);
  const currentNetAvg = round2(totalNetMarks / denomAttempts);

  // Repeated trap leaks = option-switch regret + extreme-word rushed traps (counted once without double-counting blind guesses)
  const withoutBlindGuessMarks = round2(blindMarksLost);
  const withoutRepeatedTrapMarks = round2(
    switchRegretMarksLost + extremeWordMarksLost
  );
  const totalRecoverableMarks = round2(
    withoutBlindGuessMarks + withoutRepeatedTrapMarks
  );
  const whatIfNetAvg = round2(
    (totalNetMarks + totalRecoverableMarks) / denomAttempts
  );

  return {
    attemptsAnalyzed: validAttempts,
    questionsAttempted,
    totalCorrect,
    totalWrong,
    totalNegativeMarksLost: round2(totalNegativeMarksLost),
    fiftyFifty: {
      attempted: ffAttempted,
      correct: ffCorrect,
      wrong: ffWrong,
      hitRatePct: ffAttempted > 0 ? round2((ffCorrect / ffAttempted) * 100) : 0,
      netMarks: round2(ffNetMarks),
      actualEvPerQuestion:
        ffAttempted > 0 ? round2(ffNetMarks / ffAttempted) : 0,
    },
    blindGuess: {
      attempted: blindAttempted,
      wrong: blindWrong,
      marksLost: round2(blindMarksLost),
    },
    optionSwitchRegret: {
      count: switchRegretCount,
      marksLost: round2(switchRegretMarksLost),
    },
    extremeWordBlindness: {
      count: extremeWordCount,
      marksLost: round2(extremeWordMarksLost),
    },
    topRecurringTraps,
    weakestMicroTheme,
    whatIfScore: {
      currentNetAvg,
      whatIfNetAvg,
      deltaPerAttempt: round2(whatIfNetAvg - currentNetAvg),
      totalRecoverableMarks,
      withoutBlindGuessMarks,
      withoutRepeatedTrapMarks,
    },
  };
}

// ============================================================================
// Personal Exam-Hall Rulebook (3–5 Data-Backed Rules, Zero Fake Stats)
// ============================================================================

export interface ExamHallRule {
  id: string;
  title: string;
  metricBadge: string;
  ruleText: string;
  evidence: string;
}

export interface PersonalRulebookResult {
  hasEnoughData: boolean;
  attemptedCount: number;
  minRequired: number;
  rules: ExamHallRule[];
}

export const RULEBOOK_MIN_ATTEMPTS = 10;

export function generatePersonalRulebook(
  metrics: LeakDetectorMetrics,
  weakestMicroThemeName?: string | null
): PersonalRulebookResult {
  if (metrics.questionsAttempted < RULEBOOK_MIN_ATTEMPTS) {
    return {
      hasEnoughData: false,
      attemptedCount: metrics.questionsAttempted,
      minRequired: RULEBOOK_MIN_ATTEMPTS,
      rules: [],
    };
  }

  const rules: ExamHallRule[] = [];

  // Rule 1: 50-50 Expected Value Calibration (Breakeven in GS-1 is 25% accuracy: 0.25*2 - 0.75*0.66 = 0)
  if (metrics.fiftyFifty.attempted >= 2) {
    const ev = metrics.fiftyFifty.actualEvPerQuestion;
    const hitRate = metrics.fiftyFifty.hitRatePct;
    if (ev >= 0.25) {
      rules.push({
        id: 'rule-5050-positive-ev',
        title: 'Take Verified 50-50 Eliminations',
        metricBadge: `50-50 EV: +${ev.toFixed(2)}/Q (${hitRate}%)`,
        ruleText:
          'Whenever you genuinely eliminate 2 options, ALWAYS attempt — your 50-50 strike rate is comfortably above the 25% UPSC breakeven.',
        evidence: `${metrics.fiftyFifty.correct} wins vs ${metrics.fiftyFifty.wrong} losses across ${metrics.fiftyFifty.attempted} 50-50 battles (net ${metrics.fiftyFifty.netMarks >= 0 ? '+' : ''}${metrics.fiftyFifty.netMarks} marks).`,
      });
    } else {
      rules.push({
        id: 'rule-5050-tighten',
        title: 'Audit Both Remaining Options Before Clicking 50-50',
        metricBadge: `50-50 EV: ${ev >= 0 ? '+' : ''}${ev.toFixed(2)}/Q (${hitRate}%)`,
        ruleText:
          'Pause 10 seconds on final 50-50 pairs to check constitutional/statutory qualifiers — your current 50-50 conversion is leaking margin.',
        evidence: `${metrics.fiftyFifty.correct}/${metrics.fiftyFifty.attempted} hit rate (${metrics.fiftyFifty.netMarks >= 0 ? '+' : ''}${metrics.fiftyFifty.netMarks} net marks).`,
      });
    }
  }

  // Rule 2: Blind Guess / Zero-Anchor Hard Skip
  if (metrics.blindGuess.wrong >= 1) {
    rules.push({
      id: 'rule-blind-skip',
      title: 'Hard-Skip Zero-Elimination Questions',
      metricBadge: `-${metrics.blindGuess.marksLost.toFixed(2)} Blind Bleed`,
      ruleText:
        'If you cannot strike out at least 1 option with factual proof in 25 seconds, mark SKIP and walk away. Zero blind guesses in Round 3.',
      evidence: `${metrics.blindGuess.wrong} blind/ego-bouncer misses cost you -${metrics.blindGuess.marksLost.toFixed(2)} marks directly.`,
    });
  }

  // Rule 3: Option-Switch Regret Lock
  if (metrics.optionSwitchRegret.count >= 1) {
    rules.push({
      id: 'rule-lock-first-instinct',
      title: 'Lock First Instinct Unless Concrete Proof Appears',
      metricBadge: `${metrics.optionSwitchRegret.count} R→W Flip${metrics.optionSwitchRegret.count === 1 ? '' : 's'}`,
      ruleText:
        'Never change an already-marked answer during final review unless you spot a factual contradiction in a specific word or statement.',
      evidence: `Switching away from the right option cost you ${metrics.optionSwitchRegret.marksLost.toFixed(2)} swing marks across ${metrics.optionSwitchRegret.count} question${metrics.optionSwitchRegret.count === 1 ? '' : 's'}.`,
    });
  }

  // Rule 4: Extreme Word / Recurring Trap Qualifier Scan
  const topTrap = metrics.topRecurringTraps[0];
  if (metrics.extremeWordBlindness.count >= 1 || topTrap !== undefined) {
    const evidenceText =
      metrics.extremeWordBlindness.count > 0
        ? `${metrics.extremeWordBlindness.count} rushed (<18s) trap misses cost ${metrics.extremeWordBlindness.marksLost.toFixed(2)} swing marks.`
        : topTrap !== undefined
          ? `${topTrap.label} appeared in ${topTrap.wrongCount} wrong answers (-${topTrap.marksLost.toFixed(2)} negative marks).`
          : 'Qualifier-induced traps detected across your attempts.';

    rules.push({
      id: 'rule-trap-scan',
      title: 'Run a 5-Second Qualifier Scan Before Clicking',
      metricBadge: topTrap
        ? `Top Trap: ${topTrap.label} (${topTrap.wrongCount}×)`
        : `${metrics.extremeWordBlindness.count} Rushed Traps`,
      ruleText:
        'Underline absolute qualifiers ("only", "all", "mandatorily", swapped bodies/lists) before locking any statement-based MCQ.',
      evidence: evidenceText,
    });
  }

  // Rule 5: Weakest Atomic Micro-Theme Priority Surgery
  if (metrics.weakestMicroTheme && weakestMicroThemeName) {
    rules.push({
      id: 'rule-weak-micro-theme',
      title: `Revise "${weakestMicroThemeName}" Before Next Mock`,
      metricBadge: `${metrics.weakestMicroTheme.accuracyPct}% Acc (${metrics.weakestMicroTheme.wrongCount} wrong)`,
      ruleText:
        'Re-read crisp boundary notes and clear all due Vault cards in this micro-theme before taking another full-length paper.',
      evidence: `${metrics.weakestMicroTheme.wrongCount} misses across ${metrics.weakestMicroTheme.attempted} attempts in ${weakestMicroThemeName}.`,
    });
  }

  // Ensure 3–5 concrete data-backed rules when >= 10 attempts exist (strictly derived from real telemetry)
  const accuracyPct =
    metrics.questionsAttempted > 0
      ? round2((metrics.totalCorrect / metrics.questionsAttempted) * 100)
      : 0;

  if (rules.length < 3) {
    rules.push({
      id: 'rule-overall-bleed-ceiling',
      title: 'Keep Wrong Answers Below 25% of Attempts',
      metricBadge: `${accuracyPct}% Accuracy · -${metrics.totalNegativeMarksLost.toFixed(2)} Bleed`,
      ruleText:
        'Protect your positive score by skipping low-confidence fringe statements in Round 1 and returning only for verified 50-50 eliminations.',
      evidence: `Across ${metrics.questionsAttempted} attempts (${metrics.totalCorrect}✓ / ${metrics.totalWrong}✕), negative marking subtracted -${metrics.totalNegativeMarksLost.toFixed(2)} marks.`,
    });
  }

  if (rules.length < 3) {
    rules.push({
      id: 'rule-what-if-floor',
      title: 'Protect Your Clean Net-Average Floor',
      metricBadge: `Net Avg: ${metrics.whatIfScore.currentNetAvg.toFixed(1)}`,
      ruleText:
        'Maintain your current zero-blind-guess discipline in Round 1 and use the 2-option strike-out tool on every uncertain question to track real 50-50 EV.',
      evidence: `Measured across ${metrics.attemptsAnalyzed} attempt${metrics.attemptsAnalyzed === 1 ? '' : 's'} with ${metrics.whatIfScore.totalRecoverableMarks.toFixed(2)} recoverable trap marks.`,
    });
  }

  if (rules.length < 3) {
    rules.push({
      id: 'rule-spaced-recall-lock',
      title: 'Run 1→3→7→21 Recall Before Adding Fresh Mocks',
      metricBadge: `${metrics.totalWrong} Vault Item${metrics.totalWrong === 1 ? '' : 's'}`,
      ruleText:
        'Clear due Mistake Vault cards before opening a new mock so previously seen UPSC statement patterns never cost -0.66 twice.',
      evidence: `You currently have ${metrics.totalCorrect} verified hits and ${metrics.totalWrong} misses logged across ${metrics.questionsAttempted} questions.`,
    });
  }

  return {
    hasEnoughData: true,
    attemptedCount: metrics.questionsAttempted,
    minRequired: RULEBOOK_MIN_ATTEMPTS,
    rules: rules.slice(0, 5),
  };
}
