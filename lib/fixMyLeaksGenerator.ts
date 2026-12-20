import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Question,
  Quiz,
  WeeklyAnalysis,
  WeeklyRootCauseCode,
} from '@/types/diagnostic';

// ============================================================================
// Types & Constants
// ============================================================================

export const FIX_MY_LEAKS_TOTAL = 15;
export const FIX_MY_LEAKS_FRESH_COUNT = 9; // 60%
export const FIX_MY_LEAKS_HABIT_COUNT = 6; // 40%
export const FIX_MY_LEAKS_SECONDS_PER_QUESTION = 72;

export type LeakPoolQuestion = Pick<
  Question,
  | 'id'
  | 'source_type'
  | 'concept_cluster'
  | 'subject'
  | 'selection_tier'
  | 'trap_keywords'
  | 'paper_type'
>;

export interface FixMyLeaksPlanInput {
  pool: LeakPoolQuestion[];
  /** Question ids the user has already attempted (used to prefer fresh ones). */
  attemptedIds: ReadonlySet<string>;
  /** Weakest clusters, worst first. */
  weakClusters: string[];
  habit: WeeklyRootCauseCode;
  total?: number;
}

export interface FixMyLeaksPlan {
  question_ids: string[];
  fresh_ids: string[];
  habit_ids: string[];
  weak_clusters: string[];
  habit: WeeklyRootCauseCode;
}

const HABIT_LABELS: Record<WeeklyRootCauseCode, string> = {
  PYQ_MEMORIZATION_TRAP: 'PYQ Memorization Trap',
  SPEED_BLINDNESS: 'Speed Blindness',
  BOUNCER_BLEED: 'Bouncer Bleed',
  SECOND_GUESS_LEAK: 'Second-Guess Leak',
  UNREVISED_CLUSTERS: 'Unrevised Clusters',
  LOW_VOLUME: 'Low Volume',
  CONCEPT_GAPS: 'Concept Gaps',
};

// ============================================================================
// Pure Planner
// ============================================================================

function isFreshSource(q: LeakPoolQuestion): boolean {
  return q.source_type === 'STATIC_AROUND_PYQ' || q.source_type === 'WEEKLY_CA';
}

function habitMatcher(
  habit: WeeklyRootCauseCode
): (q: LeakPoolQuestion) => boolean {
  const hasTrap = (q: LeakPoolQuestion) => q.trap_keywords.length > 0;
  const isFifty = (q: LeakPoolQuestion) => q.selection_tier === 'FIFTY_FIFTY';
  const isBouncer = (q: LeakPoolQuestion) => q.selection_tier === 'BOUNCER';

  switch (habit) {
    case 'SPEED_BLINDNESS':
      return hasTrap;
    case 'BOUNCER_BLEED':
      return isBouncer;
    case 'SECOND_GUESS_LEAK':
      return isFifty;
    case 'PYQ_MEMORIZATION_TRAP':
      return (q) => q.source_type === 'STATIC_AROUND_PYQ' && (isFifty(q) || hasTrap(q));
    case 'UNREVISED_CLUSTERS':
    case 'LOW_VOLUME':
    case 'CONCEPT_GAPS':
    default:
      return (q) => hasTrap(q) || isFifty(q) || isBouncer(q);
  }
}

/** Round-robin across clusters so every weak cluster is represented. */
function interleaveByCluster(
  candidates: LeakPoolQuestion[],
  clusterOrder: string[]
): LeakPoolQuestion[] {
  const buckets = clusterOrder.map((c) =>
    candidates.filter((q) => q.concept_cluster === c)
  );
  const out: LeakPoolQuestion[] = [];
  let added = true;
  for (let i = 0; added; i++) {
    added = false;
    for (const bucket of buckets) {
      if (bucket[i]) {
        out.push(bucket[i]);
        added = true;
      }
    }
  }
  return out;
}

export function planFixMyLeaksQuestions(
  input: FixMyLeaksPlanInput
): FixMyLeaksPlan {
  const total = input.total ?? FIX_MY_LEAKS_TOTAL;
  const freshTarget = Math.round(total * 0.6);
  const habitTarget = total - freshTarget;

  const pool = input.pool.filter((q) => q.paper_type === 'GS_1');
  const weak = input.weakClusters;
  const weakSet = new Set(weak);
  const used = new Set<string>();

  const take = (
    candidates: LeakPoolQuestion[],
    limit: number,
    into: string[]
  ) => {
    for (const q of candidates) {
      if (into.length >= limit) break;
      if (used.has(q.id)) continue;
      used.add(q.id);
      into.push(q.id);
    }
  };

  const fresh = (q: LeakPoolQuestion) => !input.attemptedIds.has(q.id);

  // ---- 60%: fresh STATIC_AROUND_PYQ / WEEKLY_CA from worst clusters ----
  const freshIds: string[] = [];
  const staticOrCa = pool.filter(isFreshSource);
  const inWeak = staticOrCa.filter((q) => weakSet.has(q.concept_cluster));
  take(interleaveByCluster(inWeak.filter(fresh), weak), freshTarget, freshIds);
  // Same subject as weak clusters
  const weakSubjects = new Set(
    pool.filter((q) => weakSet.has(q.concept_cluster)).map((q) => q.subject)
  );
  take(
    staticOrCa.filter((q) => fresh(q) && weakSubjects.has(q.subject)),
    freshTarget,
    freshIds
  );
  // Re-visit seen weak-cluster questions before unrelated ones
  take(inWeak, freshTarget, freshIds);
  take(staticOrCa.filter(fresh), freshTarget, freshIds);

  // ---- 40%: habit-correcting questions (spaced repetition) ----
  const habitIds: string[] = [];
  const matches = habitMatcher(input.habit);
  const habitPool = pool.filter(matches);
  take(
    interleaveByCluster(
      habitPool.filter((q) => fresh(q) && weakSet.has(q.concept_cluster)),
      weak
    ),
    habitTarget,
    habitIds
  );
  take(habitPool.filter(fresh), habitTarget, habitIds);
  take(habitPool, habitTarget, habitIds);

  // ---- Top-up if either bucket came up short ----
  const combined = [...freshIds, ...habitIds];
  if (combined.length < total) {
    const filler: string[] = [];
    take(
      pool.filter((q) => fresh(q) && (isFreshSource(q) || matches(q))),
      total - combined.length,
      filler
    );
    take(pool, total - combined.length, filler);
    habitIds.push(...filler);
  }

  // Interleave fresh (3) and habit (2) so habit drills are spread through the quiz.
  const ordered: string[] = [];
  let fi = 0;
  let hi = 0;
  while (fi < freshIds.length || hi < habitIds.length) {
    for (let k = 0; k < 3 && fi < freshIds.length; k++) ordered.push(freshIds[fi++]);
    for (let k = 0; k < 2 && hi < habitIds.length; k++) ordered.push(habitIds[hi++]);
  }

  return {
    question_ids: ordered.slice(0, total),
    fresh_ids: freshIds,
    habit_ids: habitIds,
    weak_clusters: weak,
    habit: input.habit,
  };
}

// ============================================================================
// Persistence (service-role client; `quizzes` writes are service_role only)
// ============================================================================

export interface CreatedFixMyLeaksQuiz {
  quiz: Quiz;
  plan: FixMyLeaksPlan;
  url: string;
}

export function fixMyLeaksQuizUrl(quizId: string, baseUrl = ''): string {
  return `${baseUrl}/quiz/${quizId}?mode=practice`;
}

export async function createFixMyLeaksQuizForUser(
  admin: SupabaseClient,
  userId: string,
  analysis: WeeklyAnalysis
): Promise<CreatedFixMyLeaksQuiz> {
  const { data: poolData, error: poolError } = await admin
    .from('questions')
    .select(
      'id, source_type, concept_cluster, subject, selection_tier, trap_keywords, paper_type'
    )
    .eq('paper_type', 'GS_1')
    .limit(2000);
  if (poolError) throw new Error(`question pool query failed: ${poolError.message}`);
  const pool = (poolData ?? []) as LeakPoolQuestion[];

  // Everything the user has ever attempted (to serve fresh questions first)
  const attemptedIds = new Set<string>();
  const { data: attemptRows } = await admin
    .from('attempts')
    .select('id')
    .eq('user_id', userId);
  const attemptIds = ((attemptRows ?? []) as { id: string }[]).map((a) => a.id);
  for (let i = 0; i < attemptIds.length; i += 100) {
    const { data: telRows } = await admin
      .from('question_telemetry')
      .select('question_id')
      .in('attempt_id', attemptIds.slice(i, i + 100));
    for (const row of (telRows ?? []) as { question_id: string }[]) {
      attemptedIds.add(row.question_id);
    }
  }

  const plan = planFixMyLeaksQuestions({
    pool,
    attemptedIds,
    weakClusters: analysis.top_leaking_clusters.map((c) => c.concept_cluster),
    habit: analysis.habit_focus,
  });

  if (plan.question_ids.length === 0) {
    throw new Error('No eligible questions available to build a Fix-My-Leaks quiz.');
  }

  const subjects = Array.from(
    new Set(
      plan.question_ids
        .map((id) => pool.find((q) => q.id === id)?.subject)
        .filter((s): s is string => Boolean(s))
    )
  );

  const baseQuizPayload = {
    title: `Fix My Leaks: ${HABIT_LABELS[plan.habit]} (${plan.question_ids.length} Qs)`,
    description: `Personalized drill: ${plan.fresh_ids.length} fresh questions from your weakest clusters plus ${plan.habit_ids.length} habit-correction questions for "${HABIT_LABELS[plan.habit]}".`,
    quiz_tier: 'FIX_MY_LEAKS' as const,
    paper_type: 'GS_1' as const,
    subject_filter: subjects.slice(0, 4).join(', ') || null,
    module_filter: 'Weekly Habit Correction',
    duration_seconds:
      plan.question_ids.length * FIX_MY_LEAKS_SECONDS_PER_QUESTION,
    is_free_trial: false,
    question_ids: plan.question_ids,
  };

  let { data: inserted, error: insertError } = await admin
    .from('quizzes')
    .insert({
      ...baseQuizPayload,
      user_id: userId,
    })
    .select('*')
    .single();

  // Graceful fallback if migration_launch_v1.sql has not added quizzes.user_id yet
  if (
    insertError &&
    (insertError.code === '42703' || insertError.message.includes('user_id'))
  ) {
    const retry = await admin
      .from('quizzes')
      .insert(baseQuizPayload)
      .select('*')
      .single();
    inserted = retry.data;
    insertError = retry.error;
  }

  if (insertError || !inserted) {
    throw new Error(`quiz insert failed: ${insertError?.message ?? 'unknown error'}`);
  }

  const quiz = inserted as Quiz;
  return { quiz, plan, url: fixMyLeaksQuizUrl(quiz.id) };
}
