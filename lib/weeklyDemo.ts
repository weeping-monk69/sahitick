import { SEED_QUESTIONS } from '@/data/seed_data';
import { REVISION_TAXONOMY_LIST, type RevisionProgressRow } from '@/lib/revisionEngine';
import {
  analyzeWeeklyPerformance,
  type WeeklyAttemptRow,
  type WeeklyQuestionRow,
  type WeeklyTelemetryRow,
} from '@/lib/weeklyAnalyzer';
import type {
  MistakeCategory,
  SelectionVerdict,
  WeeklyAnalysis,
} from '@/types/diagnostic';

// ============================================================================
// Deterministic synthetic 3-week history for Local Demo Mode / previews
// ============================================================================

const DAY_MS = 24 * 60 * 60 * 1000;

interface RowSpec {
  correct: boolean;
  skipped?: boolean;
  seconds: number;
  verdict: SelectionVerdict;
  mistake?: MistakeCategory;
}

function repeat(count: number, spec: RowSpec): RowSpec[] {
  return Array.from({ length: count }, () => spec);
}

function buildWeek(
  prefix: string,
  specs: RowSpec[],
  netScore: number,
  daysAgo: number,
  now: Date
): { attempt: WeeklyAttemptRow; rows: WeeklyTelemetryRow[] } {
  const attemptId = `${prefix}-attempt`;
  return {
    attempt: {
      id: attemptId,
      net_score: netScore,
      at: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
      quiz_tier: 'MODULE_TEST',
    },
    rows: specs.map((s, i) => ({
      attempt_id: attemptId,
      question_id: SEED_QUESTIONS[i % SEED_QUESTIONS.length].id,
      question_order: i,
      time_spent_ms: s.seconds * 1000,
      selected_option: s.skipped ? null : 'A',
      is_correct: s.skipped ? null : s.correct,
      mistake_category: s.mistake ?? null,
      selection_verdict: s.verdict,
    })),
  };
}

const OK: RowSpec = { correct: true, seconds: 45, verdict: 'OPTIMAL_HIT' };
const GAP: RowSpec = {
  correct: false,
  seconds: 50,
  verdict: 'FIFTY_FIFTY_LOSS',
  mistake: 'CONCEPTUAL_GAP',
};
const TRAP: RowSpec = {
  correct: false,
  seconds: 30,
  verdict: 'EGO_BOUNCER_TRAP',
  mistake: 'BLIND_GUESS_PENALTY',
};
const SKIP: RowSpec = { correct: false, skipped: true, seconds: 15, verdict: 'SMART_SKIP' };
const FF_WIN: RowSpec = { correct: true, seconds: 40, verdict: 'FIFTY_FIFTY_WIN' };

export function buildDemoWeeklyAnalyses(now: Date = new Date()): WeeklyAnalysis[] {
  const questions: WeeklyQuestionRow[] = SEED_QUESTIONS.map((q) => ({
    id: q.id,
    source_type: q.source_type,
    concept_cluster: q.concept_cluster,
    topic: q.topic,
    micro_theme_id: q.micro_theme_id ?? null,
    subject: q.subject,
    paper_type: q.paper_type,
  }));

  // Week -2: rough (many bouncer traps)
  const w0 = buildWeek(
    'demo-w0',
    [...repeat(20, OK), ...repeat(8, GAP), ...repeat(7, TRAP), ...repeat(5, SKIP)],
    40 - 15 * 0.66,
    17,
    now
  );
  // Week -1: strong (improving; traps cut)
  const w1 = buildWeek(
    'demo-w1',
    [
      ...repeat(24, OK),
      ...repeat(8, FF_WIN),
      ...repeat(5, GAP),
      ...repeat(1, TRAP),
      ...repeat(4, SKIP),
    ],
    64 - 6 * 0.66,
    9,
    now
  );
  // Week 0 (this week): Sunday Full Mock slump - Bouncer Bleed
  const w2Base = buildWeek(
    'demo-w2',
    [...repeat(18, OK), ...repeat(6, GAP), ...repeat(6, TRAP), ...repeat(4, SKIP), ...repeat(6, FF_WIN)],
    48 - 12 * 0.66,
    0.5,
    now
  );
  const w2 = {
    attempt: {
      ...w2Base.attempt,
      quiz_tier: 'FULL_MOCK' as const,
      quiz_title: 'Sunday GS-1 Full-Length Diagnostic Mock',
    },
    rows: w2Base.rows,
  };

  const sampleThemes = REVISION_TAXONOMY_LIST.slice(0, 4);
  const demoProgress: RevisionProgressRow[] = sampleThemes.map((mt, idx) => {
    const daysAgo = idx === 0 ? 18 : idx === 1 ? 13 : idx === 2 ? 7 : 3;
    const revIso = new Date(now.getTime() - daysAgo * DAY_MS).toISOString();
    const nextIso = new Date(
      now.getTime() + (idx <= 2 ? -1 : 4) * DAY_MS
    ).toISOString();
    return {
      micro_theme_id: mt.slug,
      status: 'self_reported_done',
      effort_remaining_pct: 25,
      last_studied_at: revIso,
      last_revised_at: revIso,
      next_review_at: nextIso,
      revision_stage: idx === 0 ? 2 : idx === 1 ? 1 : 2,
      decay_flagged_at: null,
      revision_trigger: 'studied',
      revision_count: 1,
    };
  });

  const attempts = [w0.attempt, w1.attempt, w2.attempt];
  const telemetry = [...w0.rows, ...w1.rows, ...w2.rows];

  return [now, new Date(now.getTime() - 7 * DAY_MS)].map((windowEnd) =>
    analyzeWeeklyPerformance({
      attempts,
      telemetry,
      questions,
      progressRows: demoProgress,
      now: windowEnd,
    })
  );
}
