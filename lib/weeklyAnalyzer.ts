import type { SupabaseClient } from '@supabase/supabase-js';
import { MISTAKE_PRIORITY_ORDER, round2 } from '@/lib/diagnosticEngine';
import {
  buildRevisionQueueSummary,
  buildWeeklyDecayAndDigestPayload,
  computeSundayMockAutopsy,
  formatWeeklyAutopsyPayload,
  selectProgressRowsGraceful,
  type RevisionProgressRow,
} from '@/lib/revisionEngine';
import type {
  MistakeCategory,
  QuestionSourceType,
  QuizTier,
  SelectionTier,
  SelectionVerdict,
  WeeklyAnalysis,
  WeeklyClusterLeak,
  WeeklyRootCause,
  WeeklyRootCauseCode,
  WeeklyWin,
  WeeklyWindowMetrics,
} from '@/types/diagnostic';

// ============================================================================
// Constants
// ============================================================================

export const WEEKLY_TIERS: readonly QuizTier[] = [
  'PYQ_ARCHIVE',
  'MINI_DRILL',
  'MODULE_TEST',
  'FULL_MOCK',
  'WEEKLY_CA',
] as const;

export const WEEKLY_THRESHOLDS = {
  PYQ_HIGH_ACCURACY_PCT: 70,
  STATIC_LOW_ACCURACY_PCT: 45,
  MIN_BUCKET_SAMPLE: 5,
  SPEED_AVG_READING_SEC: 20,
  SPEED_MIN_KEYWORD_ERRORS: 3,
  BOUNCER_MIN_TRAPS: 4,
  BOUNCER_MIN_MARKS_LOST: 2.5,
  SECOND_GUESS_MIN_ERRORS: 3,
  UNREVISED_WRONG_SHARE_PCT: 55,
  UNREVISED_MIN_WRONG: 6,
  LOW_VOLUME_QUESTIONS: 30,
  IMPROVING_SCORE_DELTA: 2,
  DECLINING_SCORE_DELTA: -2,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

// ============================================================================
// Input Contracts (plain rows so the analyzer stays pure & testable)
// ============================================================================

export interface WeeklyAttemptRow {
  id: string;
  net_score: number | null;
  potential_score?: number | null;
  /** ISO timestamp used to bucket the attempt into a 7-day window. */
  at: string;
  quiz_tier: QuizTier | null;
  quiz_title?: string | null;
  raw_correct?: number | null;
  raw_wrong?: number | null;
  skipped_count?: number | null;
}

export interface WeeklyTelemetryRow {
  attempt_id: string;
  question_id: string;
  question_order: number;
  time_spent_ms: number;
  selected_option: string | null;
  is_correct: boolean | null;
  mistake_category: MistakeCategory | null;
  selection_verdict: SelectionVerdict | null;
}

export interface WeeklyQuestionRow {
  id: string;
  source_type: QuestionSourceType;
  concept_cluster: string;
  subject: string;
  paper_type: 'GS_1' | 'CSAT';
  selection_tier?: SelectionTier;
  micro_theme_id?: string | null;
  topic?: string | null;
}

export interface WeeklyAnalyzerInput {
  attempts: WeeklyAttemptRow[];
  telemetry: WeeklyTelemetryRow[];
  questions: WeeklyQuestionRow[];
  /** Window end (exclusive). Defaults to now. */
  now?: Date;
  /** Clusters the user has explicitly marked as revised. */
  revisedClusters?: Iterable<string>;
  /** User micro-theme progress rows for Memory Decay Radar & 7/11/21 Revision Digest. */
  progressRows?: ReadonlyArray<RevisionProgressRow>;
  /** Optional UUID -> canonical micro-theme slug map. */
  mtIdToSlug?: ReadonlyMap<string, string>;
  /** Base URL for deep links in Weekly Pulse payload (`https://sahitick.in`). */
  baseUrl?: string;
}

// ============================================================================
// Window Metric Computation
// ============================================================================

interface WindowComputation {
  metrics: WeeklyWindowMetrics;
  clusterLeaks: WeeklyClusterLeak[];
  totalWrong: number;
}

function pct(numerator: number, denominator: number): number {
  return denominator > 0 ? round2((numerator / denominator) * 100) : 0;
}

function computeWindow(
  attempts: WeeklyAttemptRow[],
  telemetry: WeeklyTelemetryRow[],
  questionById: Map<string, WeeklyQuestionRow>,
  revised: Set<string>
): WindowComputation {
  const attemptById = new Map(attempts.map((a) => [a.id, a]));
  const rows = telemetry
    .filter((t) => attemptById.has(t.attempt_id))
    .sort((a, b) => {
      const ta = Date.parse(attemptById.get(a.attempt_id)?.at ?? '') || 0;
      const tb = Date.parse(attemptById.get(b.attempt_id)?.at ?? '') || 0;
      return ta - tb || a.question_order - b.question_order;
    });

  let attempted = 0;
  let correct = 0;
  let wrong = 0;
  let ffWins = 0;
  let ffLosses = 0;
  let bouncerTotal = 0;
  let bouncerTraps = 0;
  let bouncerMarks = 0;
  let keywordErrors = 0;
  let secondGuessErrors = 0;
  let readingMs = 0;
  let readingCount = 0;
  let pyqAttempted = 0;
  let pyqCorrect = 0;
  let staticAttempted = 0;
  let staticCorrect = 0;
  const mistakeCounts = new Map<MistakeCategory, number>();

  interface ClusterAcc {
    subject: string;
    attempted: number;
    wrong: number;
    lastCorrect: boolean;
    everWrong: boolean;
  }
  const clusters = new Map<string, ClusterAcc>();

  for (const t of rows) {
    const q = questionById.get(t.question_id);
    if (t.time_spent_ms > 0) {
      readingMs += t.time_spent_ms;
      readingCount += 1;
    }
    if (t.selection_verdict === 'FIFTY_FIFTY_WIN') ffWins += 1;
    if (t.selection_verdict === 'FIFTY_FIFTY_LOSS') ffLosses += 1;
    if (
      q?.selection_tier === 'BOUNCER' ||
      t.selection_verdict === 'EGO_BOUNCER_TRAP' ||
      t.selection_verdict === 'SMART_BOUNCER_SKIP' ||
      t.selection_verdict === 'SLOW_BOUNCER_SKIP' ||
      t.selection_verdict === 'BOUNCER_LOSS'
    ) {
      bouncerTotal += 1;
    }
    if (t.selection_verdict === 'EGO_BOUNCER_TRAP') {
      bouncerTraps += 1;
      bouncerMarks += q?.paper_type === 'CSAT' ? 0.83 : 0.66;
    }
    if (t.mistake_category) {
      mistakeCounts.set(
        t.mistake_category,
        (mistakeCounts.get(t.mistake_category) ?? 0) + 1
      );
    }
    if (t.mistake_category === 'KEYWORD_BLINDNESS') keywordErrors += 1;
    if (t.mistake_category === 'SECOND_GUESSING_TRAP') secondGuessErrors += 1;

    if (t.selected_option === null) continue;
    attempted += 1;
    const isCorrect = t.is_correct === true;
    if (isCorrect) correct += 1;
    else wrong += 1;

    if (q?.source_type === 'PYQ_15YR') {
      pyqAttempted += 1;
      if (isCorrect) pyqCorrect += 1;
    } else if (q?.source_type === 'STATIC_AROUND_PYQ') {
      staticAttempted += 1;
      if (isCorrect) staticCorrect += 1;
    }

    if (q) {
      const acc = clusters.get(q.concept_cluster) ?? {
        subject: q.subject,
        attempted: 0,
        wrong: 0,
        lastCorrect: false,
        everWrong: false,
      };
      acc.attempted += 1;
      if (!isCorrect) {
        acc.wrong += 1;
        acc.everWrong = true;
      }
      acc.lastCorrect = isCorrect;
      clusters.set(q.concept_cluster, acc);
    }
  }

  const clusterLeaks: WeeklyClusterLeak[] = Array.from(clusters.entries())
    .filter(([, c]) => c.wrong > 0)
    .map(([name, c]) => ({
      concept_cluster: name,
      subject: c.subject,
      wrong: c.wrong,
      attempted: c.attempted,
      accuracy_pct: pct(c.attempted - c.wrong, c.attempted),
      // Revised = user marked it revised, or their latest answer there was correct
      revised: revised.has(name) || c.lastCorrect,
    }))
    .sort(
      (a, b) =>
        b.wrong - a.wrong ||
        a.accuracy_pct - b.accuracy_pct ||
        a.concept_cluster.localeCompare(b.concept_cluster)
    );

  const ffTotal = ffWins + ffLosses;
  const totalNetScore = round2(
    attempts.reduce((sum, a) => sum + (a.net_score ?? 0), 0)
  );
  const hasExplicitPotential = attempts.some(
    (a) => typeof a.potential_score === 'number'
  );
  const totalPotentialScore = hasExplicitPotential
    ? round2(
        attempts.reduce(
          (sum, a) => sum + (a.potential_score ?? a.net_score ?? 0),
          0
        )
      )
    : round2(
        totalNetScore +
          bouncerMarks +
          (keywordErrors + secondGuessErrors) * 2.66
      );

  let dominantMistake: MistakeCategory = 'CONCEPTUAL_GAP';
  let bestMistakeCount = 0;
  for (const cat of MISTAKE_PRIORITY_ORDER) {
    const count = mistakeCounts.get(cat) ?? 0;
    if (count > bestMistakeCount) {
      bestMistakeCount = count;
      dominantMistake = cat;
    }
  }

  const bouncerTrapRatePct =
    bouncerTotal > 0
      ? pct(bouncerTraps, bouncerTotal)
      : pct(bouncerTraps, rows.length);

  return {
    totalWrong: wrong,
    clusterLeaks,
    metrics: {
      attempts: attempts.length,
      questions_practiced: rows.length,
      attempted,
      correct,
      wrong,
      accuracy_pct: pct(correct, attempted),
      net_score: totalNetScore,
      potential_score: Math.max(totalNetScore, totalPotentialScore),
      fifty_fifty_wins: ffWins,
      fifty_fifty_losses: ffLosses,
      fifty_fifty_strike_rate: pct(ffWins, ffTotal),
      bouncer_trap_count: bouncerTraps,
      bouncer_trap_marks_lost: round2(bouncerMarks),
      bouncer_trap_rate_pct: bouncerTrapRatePct,
      dominant_mistake_category: dominantMistake,
      avg_reading_time_sec:
        readingCount > 0 ? round2(readingMs / readingCount / 1000) : 0,
      keyword_blindness_errors: keywordErrors,
      second_guessing_errors: secondGuessErrors,
      pyq_accuracy_pct: pyqAttempted > 0 ? pct(pyqCorrect, pyqAttempted) : null,
      pyq_attempted: pyqAttempted,
      static_around_accuracy_pct:
        staticAttempted > 0 ? pct(staticCorrect, staticAttempted) : null,
      static_around_attempted: staticAttempted,
    },
  };
}

// ============================================================================
// Deterministic Root-Cause Decision Tree
// ============================================================================

export function evaluateRootCauseRules(
  m: WeeklyWindowMetrics,
  leaks: WeeklyClusterLeak[],
  totalWrong: number
): WeeklyRootCause | null {
  const T = WEEKLY_THRESHOLDS;

  // 1. PYQ_MEMORIZATION_TRAP
  if (
    m.pyq_accuracy_pct !== null &&
    m.static_around_accuracy_pct !== null &&
    m.pyq_attempted >= T.MIN_BUCKET_SAMPLE &&
    m.static_around_attempted >= T.MIN_BUCKET_SAMPLE &&
    m.pyq_accuracy_pct > T.PYQ_HIGH_ACCURACY_PCT &&
    m.static_around_accuracy_pct < T.STATIC_LOW_ACCURACY_PCT
  ) {
    return {
      code: 'PYQ_MEMORIZATION_TRAP',
      title: 'PYQ Memorization Trap',
      message:
        'You remember verbatim PYQs, but miss adjacent static concepts tested around them.',
      evidence: `PYQ accuracy ${m.pyq_accuracy_pct}% vs around-PYQ static accuracy ${m.static_around_accuracy_pct}%.`,
    };
  }

  // 2. SPEED_BLINDNESS
  if (
    m.avg_reading_time_sec > 0 &&
    m.avg_reading_time_sec < T.SPEED_AVG_READING_SEC &&
    m.keyword_blindness_errors >= T.SPEED_MIN_KEYWORD_ERRORS
  ) {
    return {
      code: 'SPEED_BLINDNESS',
      title: 'Speed Blindness',
      message: 'You are rushing past extreme/negative trap words.',
      evidence: `Average reading time ${m.avg_reading_time_sec}s with ${m.keyword_blindness_errors} Keyword Blindness errors.`,
    };
  }

  // 3. BOUNCER_BLEED
  if (
    m.bouncer_trap_count >= T.BOUNCER_MIN_TRAPS &&
    m.bouncer_trap_marks_lost > T.BOUNCER_MIN_MARKS_LOST
  ) {
    return {
      code: 'BOUNCER_BLEED',
      title: 'Bouncer Bleed',
      message: 'Stop touching un-eliminable Bouncers.',
      evidence: `${m.bouncer_trap_count} Ego Bouncer traps cost you ${m.bouncer_trap_marks_lost} negative marks.`,
    };
  }

  // 4. SECOND_GUESS_LEAK
  if (m.second_guessing_errors >= T.SECOND_GUESS_MIN_ERRORS) {
    return {
      code: 'SECOND_GUESS_LEAK',
      title: 'Second-Guess Leak',
      message:
        'Trust your first instinct—overthinking is flipping right answers to wrong.',
      evidence: `${m.second_guessing_errors} questions where you switched away from the correct option.`,
    };
  }

  // 5. UNREVISED_CLUSTERS
  const top3 = leaks.slice(0, 3);
  if (top3.length === 3 && totalWrong >= T.UNREVISED_MIN_WRONG) {
    const share = pct(
      top3.reduce((s, c) => s + c.wrong, 0),
      totalWrong
    );
    if (share > T.UNREVISED_WRONG_SHARE_PCT && top3.every((c) => !c.revised)) {
      return {
        code: 'UNREVISED_CLUSTERS',
        title: 'Unrevised Concept Clusters',
        message:
          'The same 3 concept clusters keep costing you marks—revise them before the next test.',
        evidence: `${share}% of wrong answers came from ${top3
          .map((c) => c.concept_cluster)
          .join(', ')}.`,
      };
    }
  }

  // 6. LOW_VOLUME
  if (m.questions_practiced < T.LOW_VOLUME_QUESTIONS) {
    return {
      code: 'LOW_VOLUME',
      title: 'Low Practice Volume',
      message:
        'You practiced too few questions this week for scores to move. Build a daily habit.',
      evidence: `Only ${m.questions_practiced} questions practiced (target: ${T.LOW_VOLUME_QUESTIONS}+).`,
    };
  }

  return null;
}

// ============================================================================
// Positive Reinforcement (when improving)
// ============================================================================

export function buildWin(
  cur: WeeklyWindowMetrics,
  prev: WeeklyWindowMetrics,
  scoreDelta: number
): WeeklyWin {
  const signed = `+${round2(scoreDelta)}`;
  const candidates: Array<{ weight: number; win: WeeklyWin }> = [];

  const bouncerDrop = prev.bouncer_trap_count - cur.bouncer_trap_count;
  if (bouncerDrop >= 1) {
    candidates.push({
      weight: bouncerDrop * 0.66,
      win: {
        habit: 'BOUNCER_DISCIPLINE',
        title: 'Bouncer Discipline',
        message: `Your score jumped ${signed} marks because you cut Ego Bouncer traps from ${prev.bouncer_trap_count} to ${cur.bouncer_trap_count}—saving about ${round2(bouncerDrop * 0.66)} negative marks. Keep skipping Bouncers you can't eliminate.`,
      },
    });
  }

  const sgDrop = prev.second_guessing_errors - cur.second_guessing_errors;
  if (sgDrop >= 2) {
    candidates.push({
      weight: sgDrop * 2.66,
      win: {
        habit: 'TRUST_FIRST_INSTINCT',
        title: 'Trusting Your First Instinct',
        message: `Your score jumped ${signed} marks as right-to-wrong flips fell from ${prev.second_guessing_errors} to ${cur.second_guessing_errors}. Locking your first answer is paying off.`,
      },
    });
  }

  const kwDrop = prev.keyword_blindness_errors - cur.keyword_blindness_errors;
  const slower = cur.avg_reading_time_sec - prev.avg_reading_time_sec;
  if (kwDrop >= 2 && slower >= 3) {
    candidates.push({
      weight: kwDrop * 2.66,
      win: {
        habit: 'CAREFUL_READING',
        title: 'Careful Stem Reading',
        message: `Your score jumped ${signed} marks. You slowed reading by ${round2(slower)}s per question and Keyword Blindness errors dropped from ${prev.keyword_blindness_errors} to ${cur.keyword_blindness_errors}.`,
      },
    });
  }

  const ffGain = cur.fifty_fifty_strike_rate - prev.fifty_fifty_strike_rate;
  const ffTotal = cur.fifty_fifty_wins + cur.fifty_fifty_losses;
  if (ffGain >= 8 && ffTotal >= 3) {
    candidates.push({
      weight: (ffGain / 100) * ffTotal * 2.66,
      win: {
        habit: 'FIFTY_FIFTY_ELIMINATION',
        title: 'Sharper 50-50 Elimination',
        message: `Your score jumped ${signed} marks. Your 50-50 strike rate climbed from ${prev.fifty_fifty_strike_rate}% to ${cur.fifty_fifty_strike_rate}%—your elimination logic is converting.`,
      },
    });
  }

  const volumeGain = cur.questions_practiced - prev.questions_practiced;
  if (volumeGain >= 20) {
    candidates.push({
      weight: volumeGain * 0.05,
      win: {
        habit: 'CONSISTENT_VOLUME',
        title: 'Consistent Practice Volume',
        message: `Your score jumped ${signed} marks as you practiced ${volumeGain} more questions than last week (${cur.questions_practiced} total). Consistency is compounding.`,
      },
    });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.weight - a.weight);
    return candidates[0].win;
  }

  return {
    habit: 'ACCURACY_GAIN',
    title: 'Higher Accuracy',
    message: `Your score jumped ${signed} marks and accuracy moved from ${prev.accuracy_pct}% to ${cur.accuracy_pct}%. Keep the same routine going this week.`,
  };
}

// ============================================================================
// Pure Entry Point
// ============================================================================

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function analyzeWeeklyPerformance(
  input: WeeklyAnalyzerInput
): WeeklyAnalysis {
  const now = input.now ?? new Date();
  const currentStart = new Date(now.getTime() - 7 * DAY_MS);
  const previousStart = new Date(now.getTime() - 14 * DAY_MS);

  const revised = new Set(input.revisedClusters ?? []);
  const questionById = new Map(input.questions.map((q) => [q.id, q]));

  const inWindow = (a: WeeklyAttemptRow, from: Date, to: Date) => {
    const t = Date.parse(a.at);
    return (
      Number.isFinite(t) &&
      t >= from.getTime() &&
      t < to.getTime() &&
      (a.quiz_tier === null || WEEKLY_TIERS.includes(a.quiz_tier))
    );
  };

  const currentAttempts = input.attempts.filter((a) =>
    inWindow(a, currentStart, now)
  );
  const previousAttempts = input.attempts.filter((a) =>
    inWindow(a, previousStart, currentStart)
  );

  const cur = computeWindow(
    currentAttempts,
    input.telemetry,
    questionById,
    revised
  );
  const prev = computeWindow(
    previousAttempts,
    input.telemetry,
    questionById,
    revised
  );

  const hasPrevious = prev.metrics.questions_practiced > 0;
  const deltas = {
    net_score: round2(cur.metrics.net_score - prev.metrics.net_score),
    accuracy_pct: round2(cur.metrics.accuracy_pct - prev.metrics.accuracy_pct),
    fifty_fifty_strike_rate: round2(
      cur.metrics.fifty_fifty_strike_rate - prev.metrics.fifty_fifty_strike_rate
    ),
    bouncer_trap_count:
      cur.metrics.bouncer_trap_count - prev.metrics.bouncer_trap_count,
    avg_reading_time_sec: round2(
      cur.metrics.avg_reading_time_sec - prev.metrics.avg_reading_time_sec
    ),
  };

  let trend: WeeklyAnalysis['trend'] = 'STAGNANT';
  if (hasPrevious) {
    if (
      deltas.net_score >= WEEKLY_THRESHOLDS.IMPROVING_SCORE_DELTA ||
      (deltas.net_score > 0 && deltas.accuracy_pct >= 3)
    ) {
      trend = 'IMPROVING';
    } else if (
      deltas.net_score <= WEEKLY_THRESHOLDS.DECLINING_SCORE_DELTA ||
      deltas.accuracy_pct <= -3
    ) {
      trend = 'DECLINING';
    }
  }

  const ruleMatch = evaluateRootCauseRules(
    cur.metrics,
    cur.clusterLeaks,
    cur.totalWrong
  );
  const habitFocus: WeeklyRootCauseCode = ruleMatch?.code ?? 'CONCEPT_GAPS';

  let rootCause: WeeklyRootCause | null = null;
  let win: WeeklyWin | null = null;

  if (trend === 'IMPROVING') {
    win = buildWin(cur.metrics, prev.metrics, deltas.net_score);
  } else {
    rootCause = ruleMatch ?? {
      code: 'CONCEPT_GAPS',
      title: 'Concept Gaps',
      message:
        'No single bad habit stands out—your misses are genuine knowledge gaps. Revise your weakest clusters, then re-test.',
      evidence: `${cur.metrics.wrong} wrong answers at ${cur.metrics.accuracy_pct}% accuracy.`,
    };
  }

  const baseUrl = input.baseUrl ?? 'https://sahitick.in';
  const rawAutopsy = computeSundayMockAutopsy(
    currentAttempts.map((a) => ({
      id: a.id,
      submitted_at: a.at,
      net_score: a.net_score,
      raw_correct: a.raw_correct ?? null,
      raw_wrong: a.raw_wrong ?? null,
      skipped_count: a.skipped_count ?? null,
      quiz_tier: a.quiz_tier,
      quiz_title: a.quiz_title ?? null,
    })),
    input.questions.map((q) => ({
      id: q.id,
      micro_theme_id: q.micro_theme_id ?? null,
      topic: q.topic ?? null,
      concept_cluster: q.concept_cluster,
      subject: q.subject,
      paper_type: q.paper_type,
    })),
    undefined,
    {
      telemetry: input.telemetry.map((t) => ({
        attempt_id: t.attempt_id,
        question_id: t.question_id,
        selected_option: t.selected_option,
        is_correct: t.is_correct,
      })),
      mtIdToSlug: input.mtIdToSlug,
      now,
    }
  );
  const sundayAutopsy = formatWeeklyAutopsyPayload(rawAutopsy, baseUrl);

  const revisionSummary = buildRevisionQueueSummary({
    progressRows: input.progressRows ?? [],
    now,
  });
  const { decayRadar, revisionDigest } = buildWeeklyDecayAndDigestPayload({
    summary: revisionSummary,
    baseUrl,
  });

  return {
    week_start: toIsoDate(currentStart),
    week_end: toIsoDate(new Date(now.getTime() - 1)),
    current: cur.metrics,
    previous: prev.metrics,
    deltas,
    has_previous_data: hasPrevious,
    trend,
    habit_focus: rootCause?.code ?? habitFocus,
    top_leaking_clusters: cur.clusterLeaks.slice(0, 3),
    root_cause: rootCause,
    win,
    sunday_autopsy: sundayAutopsy,
    decay_radar: decayRadar,
    revision_digest: revisionDigest,
  };
}

/** One-line summary stored in `weekly_reports.root_cause_diagnosis`. */
export function summarizeDiagnosis(analysis: WeeklyAnalysis): string {
  if (analysis.root_cause) {
    return `${analysis.root_cause.title}: ${analysis.root_cause.message} ${analysis.root_cause.evidence}`;
  }
  if (analysis.win) {
    return `Biggest Win — ${analysis.win.title}: ${analysis.win.message}`;
  }
  return 'No diagnosis available.';
}

// ============================================================================
// Supabase Loader (service-role or RLS-scoped client)
// ============================================================================

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export async function loadWeeklyAnalyzerInput(
  supabase: SupabaseClient,
  userId: string,
  now: Date = new Date(),
  baseUrl = 'https://sahitick.in'
): Promise<WeeklyAnalyzerInput> {
  const since = new Date(now.getTime() - 14 * DAY_MS).toISOString();

  const [attemptRes, progressRows, mtRes] = await Promise.all([
    supabase
      .from('attempts')
      .select(
        'id, net_score, potential_score, raw_correct, raw_wrong, skipped_count, submitted_at, quiz:quizzes(quiz_tier, title)'
      )
      .eq('user_id', userId)
      .not('submitted_at', 'is', null)
      .gte('submitted_at', since),
    selectProgressRowsGraceful(supabase, userId),
    supabase.from('micro_themes').select('id, slug'),
  ]);

  if (attemptRes.error) {
    throw new Error(`attempts query failed: ${attemptRes.error.message}`);
  }

  const mtIdToSlug = new Map<string, string>();
  if (!mtRes.error && Array.isArray(mtRes.data)) {
    for (const row of mtRes.data as Array<{ id: string; slug: string }>) {
      if (row.id && row.slug) {
        mtIdToSlug.set(row.id, row.slug);
      }
    }
  }

  type RawAttempt = {
    id: string;
    net_score: number | null;
    potential_score: number | null;
    raw_correct?: number | null;
    raw_wrong?: number | null;
    skipped_count?: number | null;
    submitted_at: string;
    quiz:
      | { quiz_tier: QuizTier; title?: string }
      | Array<{ quiz_tier: QuizTier; title?: string }>
      | null;
  };

  const attempts: WeeklyAttemptRow[] = (
    (attemptRes.data ?? []) as unknown as RawAttempt[]
  ).map((a) => {
    const quiz = Array.isArray(a.quiz) ? a.quiz[0] : a.quiz;
    return {
      id: a.id,
      net_score: a.net_score,
      potential_score: a.potential_score,
      raw_correct: a.raw_correct ?? null,
      raw_wrong: a.raw_wrong ?? null,
      skipped_count: a.skipped_count ?? null,
      at: a.submitted_at,
      quiz_tier: quiz?.quiz_tier ?? null,
      quiz_title: quiz?.title ?? null,
    };
  });

  const telemetryChunks = await Promise.all(
    chunk(
      attempts.map((a) => a.id),
      100
    ).map((ids) =>
      supabase
        .from('question_telemetry')
        .select(
          'attempt_id, question_id, question_order, time_spent_ms, selected_option, is_correct, mistake_category, selection_verdict'
        )
        .in('attempt_id', ids)
    )
  );

  const telemetry: WeeklyTelemetryRow[] = [];
  for (const res of telemetryChunks) {
    if (res.error) throw new Error(`telemetry query failed: ${res.error.message}`);
    telemetry.push(...((res.data ?? []) as WeeklyTelemetryRow[]));
  }

  const questionIds = Array.from(new Set(telemetry.map((t) => t.question_id)));
  const questions: WeeklyQuestionRow[] = [];
  for (const ids of chunk(questionIds, 100)) {
    const primaryQRes = await supabase
      .from('questions')
      .select(
        'id, micro_theme_id, topic, source_type, concept_cluster, subject, paper_type, selection_tier'
      )
      .in('id', ids);

    if (!primaryQRes.error) {
      questions.push(
        ...((primaryQRes.data ?? []) as unknown as WeeklyQuestionRow[])
      );
    } else if (primaryQRes.error.code === '42703') {
      const fallbackQRes = await supabase
        .from('questions')
        .select(
          'id, topic, source_type, concept_cluster, subject, paper_type, selection_tier'
        )
        .in('id', ids);
      if (fallbackQRes.error) {
        throw new Error(
          `questions query failed: ${fallbackQRes.error.message}`
        );
      }
      questions.push(
        ...((fallbackQRes.data ?? []) as unknown as WeeklyQuestionRow[])
      );
    } else {
      throw new Error(`questions query failed: ${primaryQRes.error.message}`);
    }
  }

  // Hydrate revised clusters from public.mistake_revisions if table exists
  const revisedClusters = new Set<string>();
  try {
    const { data: revRows, error: revErr } = await supabase
      .from('mistake_revisions')
      .select('question_id')
      .eq('user_id', userId);
    if (!revErr && Array.isArray(revRows) && revRows.length > 0) {
      const revQIds = new Set(
        (revRows as Array<{ question_id: string }>).map((r) => r.question_id)
      );
      for (const q of questions) {
        if (revQIds.has(q.id)) {
          revisedClusters.add(q.concept_cluster);
        }
      }
    }
  } catch {
    // Graceful fallback if mistake_revisions is not yet migrated
  }

  return {
    attempts,
    telemetry,
    questions,
    now,
    revisedClusters,
    progressRows,
    mtIdToSlug,
    baseUrl,
  };
}

export async function analyzeUserWeek(
  supabase: SupabaseClient,
  userId: string,
  now: Date = new Date(),
  baseUrl = 'https://sahitick.in'
): Promise<WeeklyAnalysis> {
  return analyzeWeeklyPerformance(
    await loadWeeklyAnalyzerInput(supabase, userId, now, baseUrl)
  );
}
