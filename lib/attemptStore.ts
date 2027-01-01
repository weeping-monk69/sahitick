import {
  DEMO_LOCAL_PROFILE,
  QUIZ_IDS,
  SEED_QUESTIONS,
  SEED_QUIZZES,
} from '@/data/seed_data';
import type { LiveQuestionTelemetry } from '@/hooks/useQuestionTelemetry';
import {
  analyzeAttemptDiagnostics,
  isDroppedUpscQuestion,
  type DiagnosticTelemetryInput,
} from '@/lib/diagnosticEngine';
import {
  advanceRecallStage,
  deriveDefaultErrorTag,
  resetRecallStage,
  type MistakeCaptureReason,
  type MistakeErrorTag,
  type RecallStage,
  type UserMistakeRecord,
} from '@/lib/mistakeVaultEngine';
import {
  loadGuestMicroThemeProgress,
  saveGuestMicroThemeProgress,
} from '@/lib/plannerEngine';
import { notifyReadinessChanged } from '@/lib/readinessEngine';
import {
  buildCompletedTopicRevisionUpdate,
  buildWrongLeakRevisionUpdate,
  resolveMicroThemeSlugForQuestion,
  type RevisionProgressRow,
} from '@/lib/revisionEngine';
import { getQuestionSignals } from '@/lib/signals';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  getQuizzesWithMeta,
  incrementFreeTrialCounter,
} from '@/lib/supabaseClient';
import type {
  Attempt,
  PlanTier,
  Profile,
  Question,
  QuestionTelemetry,
  Quiz,
} from '@/types/diagnostic';

export const STORAGE_KEYS = {
  ATTEMPTS: 'upsc_diag_attempts_v1',
  TELEMETRY: 'upsc_diag_telemetry_v1',
  MISTAKE_REVISED: 'upsc_diag_mistake_revised_v1',
  USER_MISTAKES_V2: 'sahitick_user_mistakes_v2',
  USER_MISTAKE_QUESTIONS_V1: 'sahitick_mistake_questions_v1',
  CUSTOM_QUIZZES: 'upsc_diag_custom_quizzes_v1',
  PROFILE: 'upsc_diag_profile_v1',
} as const;

export const DEMO_ATTEMPT_ID = 'demo';

function isBrowser(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage quota / privacy mode failures
  }
}

function generateUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================================
// Diagnostic Engine Wiring (`lib/diagnosticEngine.ts`)
// ============================================================================

export interface ComputedAttemptPayload {
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
}

/**
 * Runs the pure deterministic `analyzeAttemptDiagnostics` engine over live quiz
 * telemetry and constructs canonical `Attempt` + `QuestionTelemetry[]` rows.
 */
export function computeAttemptDiagnostics(params: {
  attemptId?: string;
  userId: string;
  quiz: Quiz;
  questions: Question[];
  liveTelemetryList: DiagnosticTelemetryInput[];
  startedAt: string;
  submittedAt?: string;
}): ComputedAttemptPayload {
  const {
    userId,
    quiz,
    questions,
    liveTelemetryList,
    startedAt,
    submittedAt = new Date().toISOString(),
  } = params;
  const attemptId = params.attemptId ?? generateUuid();

  const engineOutput = analyzeAttemptDiagnostics({
    questions,
    telemetryList: liveTelemetryList,
    paperType: quiz.paper_type,
  });

  const telemetryRows: QuestionTelemetry[] = engineOutput.question_results.map(
    (res) => ({
      id: generateUuid(),
      attempt_id: attemptId,
      question_id: res.question.id,
      question_order: res.telemetry.question_order,
      time_spent_ms: res.telemetry.time_spent_ms,
      first_click_ms: res.telemetry.first_click_ms,
      statement_marks: res.telemetry.statement_marks,
      eliminated_options: res.telemetry.eliminated_options,
      option_switch_history: res.telemetry.option_switch_history,
      confidence_tag: res.telemetry.confidence_tag,
      selected_option: res.telemetry.selected_option,
      is_correct: res.is_correct,
      mistake_category: res.mistake_category,
      selection_verdict: res.selection_verdict,
    })
  );

  const attempt: Attempt = {
    id: attemptId,
    user_id: userId,
    quiz_id: quiz.id,
    started_at: startedAt,
    submitted_at: submittedAt,
    net_score: engineOutput.net_score,
    potential_score: engineOutput.potential_score,
    raw_correct: engineOutput.raw_correct,
    raw_wrong: engineOutput.raw_wrong,
    skipped_count: engineOutput.skipped_count,
    diagnostic_summary: engineOutput.summary,
  };

  return { attempt, telemetryRows };
}

// ============================================================================
// Repository Layer: Dual-Write (Supabase if configured + Always Mirror Local)
// ============================================================================

function mirrorToLocalStorage(
  attempt: Attempt,
  telemetryRows: QuestionTelemetry[]
): void {
  const existingAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const nextAttempts = [
    attempt,
    ...existingAttempts.filter((a) => a.id !== attempt.id),
  ];
  writeLocalJson(STORAGE_KEYS.ATTEMPTS, nextAttempts);

  const existingTelemetry = readLocalJson<Record<string, QuestionTelemetry[]>>(
    STORAGE_KEYS.TELEMETRY,
    {}
  );
  existingTelemetry[attempt.id] = telemetryRows;
  writeLocalJson(STORAGE_KEYS.TELEMETRY, existingTelemetry);
}

function isUuidString(val: string | null | undefined): val is string {
  return Boolean(
    val &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val)
  );
}

function cacheMistakeQuestionsLocally(questions: Question[]): void {
  if (!isBrowser() || questions.length === 0) return;
  const existing = readLocalJson<Record<string, Question>>(
    STORAGE_KEYS.USER_MISTAKE_QUESTIONS_V1,
    {}
  );
  let changed = false;
  for (const q of questions) {
    if (q && q.id) {
      existing[q.id] = q;
      changed = true;
    }
  }
  if (changed) {
    writeLocalJson(STORAGE_KEYS.USER_MISTAKE_QUESTIONS_V1, existing);
  }
}

export function loadCachedMistakeQuestions(): Question[] {
  const map = readLocalJson<Record<string, Question>>(
    STORAGE_KEYS.USER_MISTAKE_QUESTIONS_V1,
    {}
  );
  return Object.values(map).filter((q): q is Question =>
    Boolean(q && typeof q.id === 'string' && Array.isArray(q.options))
  );
}

/**
 * Batch-fetches specific `Question` rows by UUID directly from `public.questions`.
 * Defeats PostgREST's default 1,000-row cap on unfiltered `questions` table selects
 * so `PYQ Practice` (`STATIC_AROUND_PYQ`) questions past row 1,000 always hydrate on `/mistake-vault`.
 */
export async function fetchQuestionsByIds(
  questionIds: string[]
): Promise<Question[]> {
  const uniqueUuids = Array.from(
    new Set(questionIds.filter((id) => isUuidString(id)))
  );
  if (uniqueUuids.length === 0) return [];

  const client = getSupabaseBrowserClient();
  if (!client) return [];

  const CHUNK_SIZE = 150;
  const chunks: string[][] = [];
  for (let i = 0; i < uniqueUuids.length; i += CHUNK_SIZE) {
    chunks.push(uniqueUuids.slice(i, i + CHUNK_SIZE));
  }

  try {
    const responses = await Promise.all(
      chunks.map((chunk) =>
        client.from('questions').select('*').in('id', chunk)
      )
    );

    const hydrated: Question[] = [];
    for (const res of responses) {
      if (!res.error && Array.isArray(res.data)) {
        for (const row of res.data as Question[]) {
          hydrated.push(row);
        }
      }
    }

    if (hydrated.length > 0) {
      cacheMistakeQuestionsLocally(hydrated);
    }
    return hydrated;
  } catch {
    return [];
  }
}

/**
 * Universal Auto-Capture into Mistake Vault (`public.user_mistakes` + localStorage):
 * - STRICT WRONG-ONLY CAPTURE: Only auto-inserts `is_correct === false` (non-dropped) questions
 *   into `user_mistakes`. Never inserts `is_correct === true` rows (even `50-50` or `GUESS`)
 *   into the primary Active Mistakes queue.
 * - Links exact `micro_theme_id`, `trap_keywords`, and `signal_tags`, and caches full `Question`
 *   snapshots locally so `PYQ Practice` items always hydrate with stem, 4 options, and explanation.
 * - When a previously wrong question is answered CORRECTLY on retry, cleanly graduates it
 *   (`recall_stage = 'fixed'`) instead of leaving `Selected A (✓ A)` as a red active trap.
 */
export async function syncMistakesFromTelemetry(params: {
  attemptId: string;
  sourceContext: 'QUIZ' | 'MICRO_THEME' | 'MAPPING';
  questions: Question[];
  telemetryRows: QuestionTelemetry[];
}): Promise<void> {
  const { attemptId, sourceContext, questions, telemetryRows } = params;
  if (telemetryRows.length === 0) return;

  const qById = new Map(questions.map((q) => [q.id, q]));
  const now = new Date();
  const nowIso = now.toISOString();
  const fixedReviewIso = new Date(
    now.getTime() + 90 * 24 * 60 * 60 * 1000
  ).toISOString();

  const client = getSupabaseBrowserClient();
  let activeUserId: string | null = null;
  const existingDbMap: Record<string, UserMistakeRecord> = {};

  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();
      if (user) {
        activeUserId = user.id;
        const answeredUuids = Array.from(
          new Set(
            telemetryRows
              .filter((r) => r.selected_option !== null && isUuidString(r.question_id))
              .map((r) => r.question_id)
          )
        );
        if (answeredUuids.length > 0) {
          const { data: existingRows } = await client
            .from('user_mistakes')
            .select('*')
            .eq('user_id', user.id)
            .in('question_id', answeredUuids);
          if (Array.isArray(existingRows)) {
            for (const r of existingRows as UserMistakeRecord[]) {
              if (r.question_id) {
                existingDbMap[r.question_id] = r;
              }
            }
          }
        }
      }
    } catch {
      // Non-blocking fallback to local mirror
    }
  }

  // 1. Update local mirror map + collect questions to cache locally
  const localMap = readLocalJson<Record<string, UserMistakeRecord>>(
    STORAGE_KEYS.USER_MISTAKES_V2,
    {}
  );
  const dbRowsToUpsert: Array<Record<string, unknown>> = [];
  const questionsToCache: Question[] = [];

  for (const row of telemetryRows) {
    if (row.selected_option === null) continue;
    const q = qById.get(row.question_id);
    if (!q) continue;
    if (isDroppedUpscQuestion(q)) continue;

    const isWrong =
      row.is_correct === false && row.selected_option !== q.correct_option;
    const existingLocalRaw = localMap[q.id];
    const existingLocalForUser =
      existingLocalRaw &&
      (!activeUserId ||
        !existingLocalRaw.user_id ||
        existingLocalRaw.user_id === activeUserId)
        ? existingLocalRaw
        : undefined;
    const existing = existingDbMap[q.id] ?? existingLocalForUser;

    // If question WAS previously wrong in Vault and user answered it RIGHT on retry -> graduate cleanly!
    if (!isWrong) {
      if (existing && existing.recall_stage !== 'fixed') {
        questionsToCache.push(q);
        const updatedRec: UserMistakeRecord = {
          ...existing,
          user_id: activeUserId ?? existing.user_id ?? null,
          recall_stage: 'fixed',
          next_review_at: fixedReviewIso,
          fixed_at: nowIso,
          correct_streak: (existing.correct_streak ?? 0) + 1,
          last_attempt_id: attemptId,
          last_selected_option: row.selected_option,
          last_confidence_tag: row.confidence_tag,
          last_seen_at: nowIso,
          updated_at: nowIso,
        };
        localMap[q.id] = updatedRec;

        if (isUuidString(q.id)) {
          dbRowsToUpsert.push({
            question_id: q.id,
            micro_theme_id: isUuidString(q.micro_theme_id)
              ? q.micro_theme_id
              : null,
            source_context: sourceContext,
            capture_reason: 'wrong',
            error_tag:
              updatedRec.error_tag ??
              deriveDefaultErrorTag(
                existing.last_mistake_category,
                existing.last_confidence_tag
              ),
            recall_stage: 'fixed',
            trap_keywords: q.trap_keywords ?? [],
            signal_tags: getQuestionSignals(q),
            wrong_count: Math.max(1, updatedRec.wrong_count),
            correct_streak: updatedRec.correct_streak,
            last_attempt_id: isUuidString(attemptId) ? attemptId : null,
            last_selected_option: row.selected_option,
            last_confidence_tag: row.confidence_tag,
            last_mistake_category: existing.last_mistake_category,
            last_seen_at: nowIso,
            next_review_at: fixedReviewIso,
            fixed_at: nowIso,
            updated_at: nowIso,
          });
        }
      }
      // Strict Wrong-Only Capture: NEVER auto-insert newly correct answers into Active Mistakes!
      continue;
    }

    // Genuine wrong answer (is_correct === false)
    questionsToCache.push(q);
    const captureReason: MistakeCaptureReason = 'wrong';
    const defaultTag =
      existing?.error_tag ??
      deriveDefaultErrorTag(row.mistake_category, row.confidence_tag);

    const nextStageState = existing
      ? resetRecallStage(now)
      : {
          nextStage: 'new' as RecallStage,
          nextReviewAt: nowIso,
          fixedAt: null,
        };

    const nextRecord: UserMistakeRecord = {
      id: existing?.id,
      user_id: activeUserId ?? existing?.user_id ?? null,
      question_id: q.id,
      micro_theme_id: q.micro_theme_id ?? null,
      source_context: sourceContext,
      capture_reason: captureReason,
      error_tag: defaultTag,
      recall_stage: nextStageState.nextStage,
      trap_keywords: q.trap_keywords ?? [],
      signal_tags: getQuestionSignals(q),
      wrong_count: (existing?.wrong_count ?? 0) + 1,
      correct_streak: 0,
      last_attempt_id: attemptId,
      last_selected_option: row.selected_option,
      last_confidence_tag: row.confidence_tag,
      last_mistake_category: row.mistake_category,
      last_seen_at: nowIso,
      next_review_at: nextStageState.nextReviewAt,
      fixed_at: null,
      updated_at: nowIso,
    };

    localMap[q.id] = nextRecord;

    if (isUuidString(q.id)) {
      dbRowsToUpsert.push({
        question_id: q.id,
        micro_theme_id: isUuidString(q.micro_theme_id)
          ? q.micro_theme_id
          : null,
        source_context: sourceContext,
        capture_reason: nextRecord.capture_reason,
        error_tag: nextRecord.error_tag,
        recall_stage: nextRecord.recall_stage,
        trap_keywords: nextRecord.trap_keywords,
        signal_tags: nextRecord.signal_tags,
        wrong_count: nextRecord.wrong_count,
        correct_streak: 0,
        last_attempt_id: isUuidString(attemptId) ? attemptId : null,
        last_selected_option: nextRecord.last_selected_option,
        last_confidence_tag: nextRecord.last_confidence_tag,
        last_mistake_category: nextRecord.last_mistake_category,
        last_seen_at: nowIso,
        next_review_at: nextRecord.next_review_at,
        fixed_at: null,
        updated_at: nowIso,
      });
    }
  }

  cacheMistakeQuestionsLocally(questionsToCache);
  writeLocalJson(STORAGE_KEYS.USER_MISTAKES_V2, localMap);

  // 2. Persist to Supabase `public.user_mistakes`
  if (dbRowsToUpsert.length === 0 || !client || !activeUserId) return;

  try {
    const payload: Array<Record<string, unknown>> = dbRowsToUpsert.map((r) => ({
      ...r,
      user_id: activeUserId,
    }));

    const { error: upsertErr } = await client
      .from('user_mistakes')
      .upsert(payload, { onConflict: 'user_id,question_id' });

    if (upsertErr && upsertErr.code === '23514') {
      const legacyPayload = payload.map((r) => ({
        ...r,
        recall_stage:
          r['recall_stage'] === 'day_11' ? 'day_21' : r['recall_stage'],
      }));
      await client
        .from('user_mistakes')
        .upsert(legacyPayload, { onConflict: 'user_id,question_id' });
    }
  } catch {
    // Non-blocking: local mirror already updated
  }
}

function invalidatePlannerSessionCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith('sahitick_planner_v2:')) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Non-blocking
  }
}

/**
 * Syncs completed quiz / topic explorer / mapping outcomes into the 3->7->11->21
 * Revision Queue & +1d Wrong-Leak Fast-Track (local guest progress + `/api/planner`).
 */
export async function syncPlannerRevisionFromTelemetry(params: {
  sourceContext: 'QUIZ' | 'MICRO_THEME' | 'MAPPING';
  questions: Question[];
  telemetryRows: QuestionTelemetry[];
}): Promise<void> {
  const { sourceContext, questions, telemetryRows } = params;
  if (telemetryRows.length === 0) return;

  const qById = new Map(questions.map((q) => [q.id, q]));
  const outcomesMap = new Map<
    string,
    {
      micro_theme_id: string | null;
      topic: string | null;
      concept_cluster: string | null;
      subject: string | null;
      attempted: number;
      correct: number;
      wrong: number;
    }
  >();

  for (const row of telemetryRows) {
    if (row.selected_option === null) continue;
    const q = qById.get(row.question_id);
    if (!q || q.paper_type === 'CSAT') continue;

    const bucketKey =
      q.micro_theme_id || `${q.subject}::${q.topic}::${q.concept_cluster}`;
    const cur = outcomesMap.get(bucketKey) ?? {
      micro_theme_id: q.micro_theme_id ?? null,
      topic: q.topic ?? null,
      concept_cluster: q.concept_cluster ?? null,
      subject: q.subject ?? null,
      attempted: 0,
      correct: 0,
      wrong: 0,
    };
    cur.attempted += 1;
    if (row.is_correct === true) cur.correct += 1;
    else cur.wrong += 1;
    outcomesMap.set(bucketKey, cur);
  }

  const outcomes = Array.from(outcomesMap.values());
  if (outcomes.length === 0) return;

  invalidatePlannerSessionCache();

  // 1. Update local guest micro-theme progress immediately
  try {
    const guestRows = loadGuestMicroThemeProgress();
    const guestBySlug = new Map<string, RevisionProgressRow>();
    for (const r of guestRows) {
      guestBySlug.set(r.micro_theme_id, r);
    }

    const bySlug = new Map<
      string,
      { attempted: number; correct: number; wrong: number }
    >();
    for (const item of outcomes) {
      const slug = resolveMicroThemeSlugForQuestion({
        microThemeId: item.micro_theme_id,
        topic: item.topic,
        conceptCluster: item.concept_cluster,
        subject: item.subject,
      });
      if (!slug) continue;
      const cur = bySlug.get(slug) ?? { attempted: 0, correct: 0, wrong: 0 };
      cur.attempted += item.attempted;
      cur.correct += item.correct;
      cur.wrong += item.wrong;
      bySlug.set(slug, cur);
    }

    const now = new Date();
    for (const [slug, stats] of Array.from(bySlug.entries())) {
      const existing = guestBySlug.get(slug) ?? null;
      const accuracyPct =
        stats.attempted > 0
          ? Math.round((stats.correct / stats.attempted) * 1000) / 10
          : 0;
      const shouldDemote =
        sourceContext === 'QUIZ' || sourceContext === 'MAPPING'
          ? stats.wrong >= 1
          : stats.wrong >= 2 || (stats.wrong >= 1 && accuracyPct < 70);

      if (shouldDemote) {
        guestBySlug.set(
          slug,
          buildWrongLeakRevisionUpdate({
            microThemeSlug: slug,
            existing,
            wrongCountInSession: Math.max(1, stats.wrong),
            source: 'quiz_leak',
            now,
          })
        );
      } else if (stats.attempted >= 1 && accuracyPct >= 70) {
        guestBySlug.set(
          slug,
          buildCompletedTopicRevisionUpdate({
            microThemeSlug: slug,
            existing,
            accuracyPct,
            attemptedCount: stats.attempted,
            now,
          })
        );
      }
    }
    saveGuestMicroThemeProgress(Array.from(guestBySlug.values()));
  } catch {
    // Non-blocking guest mirror
  }

  // 2. Sync to server `/api/planner` when running in browser
  if (typeof window !== 'undefined') {
    void fetch('/api/planner', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'record_practice_outcomes',
        source_context: sourceContext,
        outcomes,
      }),
    }).catch(() => {
      // Non-blocking background sync
    });
  }
}

export async function loadUserMistakesMap(): Promise<{
  mistakesMap: Record<string, UserMistakeRecord>;
  source: 'supabase' | 'local';
}> {
  const localMap = readLocalJson<Record<string, UserMistakeRecord>>(
    STORAGE_KEYS.USER_MISTAKES_V2,
    {}
  );

  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data, error } = await client
          .from('user_mistakes')
          .select('*')
          .eq('user_id', user.id);

        if (!error && Array.isArray(data)) {
          const mergedForUser: Record<string, UserMistakeRecord> = {};
          for (const row of data as UserMistakeRecord[]) {
            if (row.question_id) {
              mergedForUser[row.question_id] = row;
            }
          }

          // Reconcile same-user local mirror without ever resurrecting items marked Fixed
          const nextLocalMirror: Record<string, UserMistakeRecord> = {
            ...localMap,
          };
          for (const [qId, localRec] of Object.entries(localMap)) {
            if (!localRec || !qId) continue;
            const belongsToUser = localRec.user_id === user.id;
            const dbRec = mergedForUser[qId];

            if (!dbRec) {
              // Keep non-UUID local-seed practice mistakes owned by this user
              if (belongsToUser && !isUuidString(qId)) {
                mergedForUser[qId] = localRec;
              }
              continue;
            }

            if (belongsToUser) {
              const localTs = Date.parse(
                localRec.updated_at ?? localRec.fixed_at ?? ''
              );
              const dbTs = Date.parse(
                dbRec.updated_at ?? dbRec.fixed_at ?? dbRec.last_seen_at ?? ''
              );
              if (
                Number.isFinite(localTs) &&
                (!Number.isFinite(dbTs) || localTs > dbTs)
              ) {
                mergedForUser[qId] = { ...dbRec, ...localRec, id: dbRec.id };
              }
            }
            nextLocalMirror[qId] = mergedForUser[qId];
          }

          for (const [qId, dbRec] of Object.entries(mergedForUser)) {
            nextLocalMirror[qId] = dbRec;
          }
          writeLocalJson(STORAGE_KEYS.USER_MISTAKES_V2, nextLocalMirror);

          return { mistakesMap: mergedForUser, source: 'supabase' };
        }
        return { mistakesMap: {}, source: 'supabase' };
      }
    } catch {
      // Fallback offline
    }
  }

  return {
    mistakesMap: localMap,
    source: 'local',
  };
}

export interface MistakeMutationResult {
  ok: boolean;
  nextMap: Record<string, UserMistakeRecord>;
  record: UserMistakeRecord;
  error?: string;
}

function buildUpdatedMistakeRecord(
  questionId: string,
  prev: UserMistakeRecord | undefined,
  fallbackSeed: Partial<UserMistakeRecord> | undefined,
  overrides: Partial<UserMistakeRecord>,
  nowIso: string
): UserMistakeRecord {
  return {
    id: overrides.id ?? prev?.id ?? fallbackSeed?.id,
    user_id: overrides.user_id ?? prev?.user_id ?? fallbackSeed?.user_id ?? null,
    question_id: questionId,
    micro_theme_id:
      prev?.micro_theme_id ?? fallbackSeed?.micro_theme_id ?? null,
    source_context:
      prev?.source_context ?? fallbackSeed?.source_context ?? 'QUIZ',
    capture_reason:
      prev?.capture_reason ?? fallbackSeed?.capture_reason ?? 'wrong',
    error_tag:
      overrides.error_tag !== undefined
        ? overrides.error_tag
        : (prev?.error_tag ?? fallbackSeed?.error_tag ?? 'concept_gap'),
    recall_stage:
      overrides.recall_stage ??
      prev?.recall_stage ??
      fallbackSeed?.recall_stage ??
      'new',
    trap_keywords: prev?.trap_keywords ?? fallbackSeed?.trap_keywords ?? [],
    signal_tags: prev?.signal_tags ?? fallbackSeed?.signal_tags ?? [],
    wrong_count:
      overrides.wrong_count ??
      prev?.wrong_count ??
      fallbackSeed?.wrong_count ??
      1,
    correct_streak:
      overrides.correct_streak ??
      prev?.correct_streak ??
      fallbackSeed?.correct_streak ??
      0,
    last_attempt_id:
      prev?.last_attempt_id ?? fallbackSeed?.last_attempt_id ?? null,
    last_selected_option:
      prev?.last_selected_option ?? fallbackSeed?.last_selected_option ?? null,
    last_confidence_tag:
      prev?.last_confidence_tag ?? fallbackSeed?.last_confidence_tag ?? null,
    last_mistake_category:
      prev?.last_mistake_category ?? fallbackSeed?.last_mistake_category ?? null,
    last_seen_at: overrides.last_seen_at ?? prev?.last_seen_at ?? nowIso,
    next_review_at: overrides.next_review_at ?? prev?.next_review_at ?? nowIso,
    fixed_at:
      overrides.fixed_at !== undefined
        ? overrides.fixed_at
        : (prev?.fixed_at ?? null),
    updated_at: nowIso,
  };
}

function mirrorSingleMistakeToLocalStorage(
  questionId: string,
  record: UserMistakeRecord | null
): void {
  const localMap = readLocalJson<Record<string, UserMistakeRecord>>(
    STORAGE_KEYS.USER_MISTAKES_V2,
    {}
  );
  if (record) {
    localMap[questionId] = record;
  } else {
    delete localMap[questionId];
  }
  writeLocalJson(STORAGE_KEYS.USER_MISTAKES_V2, localMap);

  // Keep legacy mistake_revised mirror strictly aligned with recall_stage === 'fixed'
  const revMap = readLocalJson<Record<string, string>>(
    STORAGE_KEYS.MISTAKE_REVISED,
    {}
  );
  if (record && record.recall_stage === 'fixed') {
    revMap[questionId] = record.fixed_at ?? new Date().toISOString();
  } else {
    delete revMap[questionId];
  }
  writeLocalJson(STORAGE_KEYS.MISTAKE_REVISED, revMap);
}

export async function setUserMistakeStagePersisted(params: {
  questionId: string;
  stage: RecallStage;
  currentMap: Record<string, UserMistakeRecord>;
  fallbackSeed?: Partial<UserMistakeRecord>;
  userId?: string | null;
  requireServerSync?: boolean;
}): Promise<MistakeMutationResult> {
  const {
    questionId,
    stage,
    currentMap,
    fallbackSeed,
    userId,
    requireServerSync = false,
  } = params;
  const now = new Date();
  const nowIso = now.toISOString();
  const prev = currentMap[questionId];

  const intervalDays =
    stage === 'fixed'
      ? 90
      : stage === 'day_21'
        ? 21
        : stage === 'day_11'
          ? 11
          : stage === 'day_7'
            ? 7
            : stage === 'day_3'
              ? 3
              : stage === 'day_1'
                ? 1
                : 0;
  const nextReviewAt = new Date(
    now.getTime() + intervalDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const updated = buildUpdatedMistakeRecord(
    questionId,
    prev,
    fallbackSeed,
    {
      user_id: userId ?? prev?.user_id ?? fallbackSeed?.user_id ?? null,
      recall_stage: stage,
      next_review_at: nextReviewAt,
      fixed_at: stage === 'fixed' ? nowIso : null,
      last_seen_at: nowIso,
    },
    nowIso
  );

  const optimisticMap = { ...currentMap, [questionId]: updated };
  mirrorSingleMistakeToLocalStorage(questionId, updated);
  notifyReadinessChanged();

  if (!isUuidString(questionId)) {
    return { ok: true, nextMap: optimisticMap, record: updated };
  }

  if (!requireServerSync && !getSupabaseBrowserClient()) {
    return { ok: true, nextMap: optimisticMap, record: updated };
  }

  try {
    const res = await fetch('/api/mistake-vault', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'set_stage',
        id: isUuidString(updated.id) ? updated.id : undefined,
        questionId,
        stage,
        seed: {
          microThemeId: isUuidString(updated.micro_theme_id)
            ? updated.micro_theme_id
            : null,
          sourceContext: updated.source_context,
          errorTag: updated.error_tag,
          wrongCount: updated.wrong_count,
          lastSelectedOption: updated.last_selected_option,
          lastConfidenceTag: updated.last_confidence_tag,
          lastMistakeCategory: updated.last_mistake_category,
          trapKeywords: updated.trap_keywords,
          signalTags: updated.signal_tags,
        },
      }),
    });

    if (res.status === 401 && !requireServerSync) {
      return { ok: true, nextMap: optimisticMap, record: updated };
    }

    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      mistake?: UserMistakeRecord;
      error?: string;
    };

    if (!res.ok || !payload.ok) {
      if (requireServerSync) {
        mirrorSingleMistakeToLocalStorage(questionId, prev ?? null);
        return {
          ok: false,
          nextMap: currentMap,
          record: updated,
          error:
            payload.error ?? 'Could not save Mistake Vault status to cloud.',
        };
      }
      return { ok: true, nextMap: optimisticMap, record: updated };
    }

    const confirmed: UserMistakeRecord = payload.mistake
      ? {
          ...updated,
          ...payload.mistake,
          user_id: userId ?? payload.mistake.user_id ?? updated.user_id ?? null,
          updated_at: payload.mistake.updated_at ?? nowIso,
        }
      : updated;
    const confirmedMap = { ...currentMap, [questionId]: confirmed };
    mirrorSingleMistakeToLocalStorage(questionId, confirmed);
    notifyReadinessChanged();

    return { ok: true, nextMap: confirmedMap, record: confirmed };
  } catch (err) {
    if (requireServerSync) {
      mirrorSingleMistakeToLocalStorage(questionId, prev ?? null);
      return {
        ok: false,
        nextMap: currentMap,
        record: updated,
        error:
          err instanceof Error
            ? err.message
            : 'Network error while saving Mistake Vault status.',
      };
    }
    return { ok: true, nextMap: optimisticMap, record: updated };
  }
}

export async function advanceUserMistakeStagePersisted(params: {
  questionId: string;
  outcome: 'correct' | 'wrong';
  currentMap: Record<string, UserMistakeRecord>;
  fallbackSeed?: Partial<UserMistakeRecord>;
  userId?: string | null;
  requireServerSync?: boolean;
}): Promise<MistakeMutationResult> {
  const {
    questionId,
    outcome,
    currentMap,
    fallbackSeed,
    userId,
    requireServerSync = false,
  } = params;
  const now = new Date();
  const nowIso = now.toISOString();
  const prev = currentMap[questionId];
  const currentStage: RecallStage =
    prev?.recall_stage ?? fallbackSeed?.recall_stage ?? 'new';
  const transition =
    outcome === 'correct'
      ? advanceRecallStage(currentStage, now)
      : resetRecallStage(now);

  const updated = buildUpdatedMistakeRecord(
    questionId,
    prev,
    fallbackSeed,
    {
      user_id: userId ?? prev?.user_id ?? fallbackSeed?.user_id ?? null,
      recall_stage: transition.nextStage,
      next_review_at: transition.nextReviewAt,
      fixed_at: transition.fixedAt,
      wrong_count:
        (prev?.wrong_count ?? fallbackSeed?.wrong_count ?? 1) +
        (outcome === 'wrong' ? 1 : 0),
      correct_streak:
        outcome === 'correct' ? (prev?.correct_streak ?? 0) + 1 : 0,
      last_seen_at: nowIso,
    },
    nowIso
  );

  const optimisticMap = { ...currentMap, [questionId]: updated };
  mirrorSingleMistakeToLocalStorage(questionId, updated);
  notifyReadinessChanged();

  if (!isUuidString(questionId)) {
    return { ok: true, nextMap: optimisticMap, record: updated };
  }

  if (!requireServerSync && !getSupabaseBrowserClient()) {
    return { ok: true, nextMap: optimisticMap, record: updated };
  }

  try {
    const res = await fetch('/api/mistake-vault', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'redrill_result',
        id: isUuidString(updated.id) ? updated.id : undefined,
        questionId,
        outcome,
        currentStage,
        seed: {
          microThemeId: isUuidString(updated.micro_theme_id)
            ? updated.micro_theme_id
            : null,
          sourceContext: updated.source_context,
          errorTag: updated.error_tag,
          wrongCount: updated.wrong_count,
          lastSelectedOption: updated.last_selected_option,
          lastConfidenceTag: updated.last_confidence_tag,
          lastMistakeCategory: updated.last_mistake_category,
          trapKeywords: updated.trap_keywords,
          signalTags: updated.signal_tags,
        },
      }),
    });

    if (res.status === 401 && !requireServerSync) {
      return { ok: true, nextMap: optimisticMap, record: updated };
    }

    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      mistake?: UserMistakeRecord;
      error?: string;
    };

    if (!res.ok || !payload.ok) {
      if (requireServerSync) {
        mirrorSingleMistakeToLocalStorage(questionId, prev ?? null);
        return {
          ok: false,
          nextMap: currentMap,
          record: updated,
          error:
            payload.error ?? 'Could not update spaced recall stage in cloud.',
        };
      }
      return { ok: true, nextMap: optimisticMap, record: updated };
    }

    const confirmed: UserMistakeRecord = payload.mistake
      ? {
          ...updated,
          ...payload.mistake,
          user_id: userId ?? payload.mistake.user_id ?? updated.user_id ?? null,
          updated_at: payload.mistake.updated_at ?? nowIso,
        }
      : updated;
    const confirmedMap = { ...currentMap, [questionId]: confirmed };
    mirrorSingleMistakeToLocalStorage(questionId, confirmed);
    notifyReadinessChanged();

    return { ok: true, nextMap: confirmedMap, record: confirmed };
  } catch (err) {
    if (requireServerSync) {
      mirrorSingleMistakeToLocalStorage(questionId, prev ?? null);
      return {
        ok: false,
        nextMap: currentMap,
        record: updated,
        error:
          err instanceof Error
            ? err.message
            : 'Network error while updating recall stage.',
      };
    }
    return { ok: true, nextMap: optimisticMap, record: updated };
  }
}

export async function updateUserMistakeTagPersisted(
  questionId: string,
  errorTag: MistakeErrorTag,
  currentMap: Record<string, UserMistakeRecord>,
  fallbackSeed?: Partial<UserMistakeRecord>
): Promise<Record<string, UserMistakeRecord>> {
  const nowIso = new Date().toISOString();
  const prev = currentMap[questionId];
  const updated = buildUpdatedMistakeRecord(
    questionId,
    prev,
    fallbackSeed,
    { error_tag: errorTag },
    nowIso
  );

  const nextMap = { ...currentMap, [questionId]: updated };
  mirrorSingleMistakeToLocalStorage(questionId, updated);

  if (isUuidString(questionId)) {
    try {
      await fetch('/api/mistake-vault', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_error_tag',
          id: isUuidString(updated.id) ? updated.id : undefined,
          questionId,
          errorTag,
        }),
      });
    } catch {
      // Optimistic local state preserved
    }
  }

  return nextMap;
}

export async function recordUserMistakeRedrillPersisted(
  questionId: string,
  outcome: 'correct' | 'wrong',
  currentMap: Record<string, UserMistakeRecord>,
  fallbackSeed?: Partial<UserMistakeRecord>
): Promise<Record<string, UserMistakeRecord>> {
  const res = await advanceUserMistakeStagePersisted({
    questionId,
    outcome,
    currentMap,
    fallbackSeed,
  });
  return res.nextMap;
}

export async function submitQuizAttempt(params: {
  quiz: Quiz;
  questions: Question[];
  liveTelemetryList: LiveQuestionTelemetry[];
  startedAt: string;
}): Promise<{
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
  savedTo: 'supabase+local' | 'local';
}> {
  const { profile } = await getActiveProfile();
  const { attempt, telemetryRows } = computeAttemptDiagnostics({
    userId: profile.id,
    quiz: params.quiz,
    questions: params.questions,
    liveTelemetryList: params.liveTelemetryList,
    startedAt: params.startedAt,
  });

  // 1. Always mirror locally first for instant report rendering & offline resilience
  mirrorToLocalStorage(attempt, telemetryRows);

  // 1b. Increment free trial usage counter for FREE users completing a free mock/mini drill
  if (!profile.is_pro && params.quiz.is_free_trial) {
    await incrementFreeTrialCounter(profile, params.quiz.quiz_tier);
  }

  // 2. Write to Supabase if configured and an authenticated session is active
  const client = getSupabaseBrowserClient();
  if (client) {
    const {
      data: { user },
    } = await client.auth.getUser();

    if (user) {
      const isUuidQuiz =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          params.quiz.id
        );

      if (isUuidQuiz) {
        const supabaseAttempt: Attempt = { ...attempt, user_id: user.id };
        const { data: savedAttempt, error: attemptErr } = await client
          .from('attempts')
          .upsert(supabaseAttempt)
          .select('id')
          .single();

        if (attemptErr || !savedAttempt) {
          throw new Error(
            attemptErr?.message
              ? `Failed to save your attempt to SahiTick cloud: ${attemptErr.message}`
              : 'Failed to save your attempt to SahiTick cloud. Please retry.'
          );
        }

        if (telemetryRows.length > 0) {
          const rowsForDb = telemetryRows.map((row) => ({
            ...row,
            attempt_id: savedAttempt.id,
          }));
          const { error: telemetryErr } = await client
            .from('question_telemetry')
            .upsert(rowsForDb, { onConflict: 'attempt_id,question_id' });

          if (telemetryErr) {
            throw new Error(
              `Failed to save question telemetry: ${telemetryErr.message}`
            );
          }
        }

        const canonicalAttempt: Attempt = {
          ...supabaseAttempt,
          id: savedAttempt.id,
        };
        const canonicalTelemetry = telemetryRows.map((r) => ({
          ...r,
          attempt_id: savedAttempt.id,
        }));
        mirrorToLocalStorage(canonicalAttempt, canonicalTelemetry);
        await syncMistakesFromTelemetry({
          attemptId: canonicalAttempt.id,
          sourceContext: 'QUIZ',
          questions: params.questions,
          telemetryRows: canonicalTelemetry,
        });
        void syncPlannerRevisionFromTelemetry({
          sourceContext: 'QUIZ',
          questions: params.questions,
          telemetryRows: canonicalTelemetry,
        });
        notifyReadinessChanged();

        return {
          attempt: canonicalAttempt,
          telemetryRows: canonicalTelemetry,
          savedTo: 'supabase+local',
        };
      }
    }
  }

  await syncMistakesFromTelemetry({
    attemptId: attempt.id,
    sourceContext: 'QUIZ',
    questions: params.questions,
    telemetryRows,
  });
  void syncPlannerRevisionFromTelemetry({
    sourceContext: 'QUIZ',
    questions: params.questions,
    telemetryRows,
  });
  notifyReadinessChanged();

  return {
    attempt,
    telemetryRows,
    savedTo: 'local',
  };
}

/**
 * Persists an inline Micro-Theme or Mapping practice session using the exact
 * 8-Factor Negative-Marking Diagnostic Engine and syncs wrong/guessed questions
 * automatically into Mistake Vault (Supabase + localStorage mirror).
 */
export async function submitInlinePracticeAttempt(params: {
  sessionTitle: string;
  sessionSource: 'MICRO_THEME' | 'MAPPING';
  microThemeId?: string | null;
  questions: Question[];
  liveTelemetryList: LiveQuestionTelemetry[];
  startedAt: string;
}): Promise<{
  attempt: Attempt;
  telemetryRows: QuestionTelemetry[];
  diagnostic: ReturnType<typeof analyzeAttemptDiagnostics>;
  savedTo: 'supabase+local' | 'local';
}> {
  const { profile } = await getActiveProfile();
  const attemptId = generateUuid();
  const submittedAt = new Date().toISOString();

  const diagnostic = analyzeAttemptDiagnostics({
    questions: params.questions,
    telemetryList: params.liveTelemetryList,
    paperType: 'GS_1',
  });

  const telemetryRows: QuestionTelemetry[] = diagnostic.question_results.map(
    (res) => ({
      id: generateUuid(),
      attempt_id: attemptId,
      question_id: res.question.id,
      question_order: res.telemetry.question_order,
      time_spent_ms: res.telemetry.time_spent_ms,
      first_click_ms: res.telemetry.first_click_ms,
      statement_marks: res.telemetry.statement_marks,
      eliminated_options: res.telemetry.eliminated_options,
      option_switch_history: res.telemetry.option_switch_history,
      confidence_tag: res.telemetry.confidence_tag,
      selected_option: res.telemetry.selected_option,
      is_correct: res.is_correct,
      mistake_category: res.mistake_category,
      selection_verdict: res.selection_verdict,
    })
  );

  const isUuid = (val: string | null | undefined): val is string =>
    Boolean(
      val &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          val
        )
    );

  const attempt: Attempt = {
    id: attemptId,
    user_id: profile.id,
    quiz_id: null,
    micro_theme_id: params.microThemeId ?? null,
    session_source: params.sessionSource,
    session_title: params.sessionTitle,
    started_at: params.startedAt,
    submitted_at: submittedAt,
    net_score: diagnostic.net_score,
    potential_score: diagnostic.potential_score,
    raw_correct: diagnostic.raw_correct,
    raw_wrong: diagnostic.raw_wrong,
    skipped_count: diagnostic.skipped_count,
    diagnostic_summary: diagnostic.summary,
  };

  // 1. Always mirror locally for instant Mistake Vault & personal mastery sync
  mirrorToLocalStorage(attempt, telemetryRows);

  // 2. Persist to Supabase when signed in (saving all UUID-backed telemetry rows even in mixed sessions)
  const client = getSupabaseBrowserClient();

  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const dbAttempt = {
          id: attempt.id,
          user_id: user.id,
          quiz_id: null,
          micro_theme_id: isUuid(params.microThemeId)
            ? params.microThemeId
            : null,
          session_source: params.sessionSource,
          session_title: params.sessionTitle,
          started_at: attempt.started_at,
          submitted_at: attempt.submitted_at,
          net_score: attempt.net_score,
          potential_score: attempt.potential_score,
          raw_correct: attempt.raw_correct,
          raw_wrong: attempt.raw_wrong,
          skipped_count: attempt.skipped_count,
          diagnostic_summary: attempt.diagnostic_summary,
        };

        const { data: savedAttempt, error: attemptErr } = await client
          .from('attempts')
          .upsert(dbAttempt)
          .select('id')
          .single();

        if (!attemptErr && savedAttempt) {
          const uuidTelemetryRows = telemetryRows.filter((row) =>
            isUuid(row.question_id)
          );
          if (uuidTelemetryRows.length > 0) {
            await client.from('question_telemetry').upsert(
              uuidTelemetryRows.map((row) => ({
                ...row,
                attempt_id: savedAttempt.id,
              })),
              { onConflict: 'attempt_id,question_id' }
            );
          }

          const canonicalAttempt: Attempt = {
            ...attempt,
            id: savedAttempt.id,
            user_id: user.id,
          };
          const canonicalTelemetry = telemetryRows.map((r) => ({
            ...r,
            attempt_id: savedAttempt.id,
          }));
          mirrorToLocalStorage(canonicalAttempt, canonicalTelemetry);
          await syncMistakesFromTelemetry({
            attemptId: canonicalAttempt.id,
            sourceContext: params.sessionSource,
            questions: params.questions,
            telemetryRows: canonicalTelemetry,
          });
          void syncPlannerRevisionFromTelemetry({
            sourceContext: params.sessionSource,
            questions: params.questions,
            telemetryRows: canonicalTelemetry,
          });
          notifyReadinessChanged();

          return {
            attempt: canonicalAttempt,
            telemetryRows: canonicalTelemetry,
            diagnostic,
            savedTo: 'supabase+local',
          };
        }
      }
    } catch {
      // Keep local mirror gracefully without blocking the instant inline report
    }
  }

  await syncMistakesFromTelemetry({
    attemptId: attempt.id,
    sourceContext: params.sessionSource,
    questions: params.questions,
    telemetryRows,
  });
  void syncPlannerRevisionFromTelemetry({
    sourceContext: params.sessionSource,
    questions: params.questions,
    telemetryRows,
  });
  notifyReadinessChanged();

  return {
    attempt,
    telemetryRows,
    diagnostic,
    savedTo: 'local',
  };
}

// ============================================================================
// Deterministic Sample Demo Attempt (Powers `/report/demo` & Vault Preview)
// ============================================================================

export function buildDemoDiagnosticAttempt(): ComputedAttemptPayload {
  const quiz =
    SEED_QUIZZES.find((q) => q.id === QUIZ_IDS.FREE_DIAGNOSTIC_MOCK) ??
    SEED_QUIZZES[0];
  const qMap = new Map(SEED_QUESTIONS.map((q) => [q.id, q]));
  const questions = quiz.question_ids
    .map((id) => qMap.get(id))
    .filter((q): q is Question => Boolean(q));

  // Hand-crafted realistic aspirant clickstream demonstrating all engine triggers:
  // - High PYQ_15YR accuracy (4/5 = 80%) vs Low STATIC_AROUND_PYQ (0/2 = 0%) -> Rote PYQ alert
  // - SECOND_GUESSING_TRAP (Q3), KEYWORD_BLINDNESS (Q7), PAIR_COUNTING_ERROR (Q8),
  //   EGO_BOUNCER_TRAP (Q6), FIFTY_FIFTY_WIN (Q5) + FIFTY_FIFTY_CONVERSION_FAIL (Q10)
  const demoLiveTelemetry: DiagnosticTelemetryInput[] = [
    {
      // Q1: PYQ_POLITY_MINISTERS (MUST_DO, key B) -> Correct
      question_id: questions[0]?.id ?? '',
      question_order: 0,
      time_spent_ms: 42_000,
      first_click_ms: 14_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE' },
      eliminated_options: ['A', 'C'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 36_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q2: PYQ_POLITY_ANTIDEFECTION (MUST_DO, key B) -> Correct
      question_id: questions[1]?.id ?? '',
      question_order: 1,
      time_spent_ms: 48_000,
      first_click_ms: 19_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE' },
      eliminated_options: ['A', 'C'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 43_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q3: PYQ_ECONOMY_NEER_REER (FIFTY_FIFTY, key C) -> Switched C -> A at 68s (SECOND_GUESSING_TRAP)
      question_id: questions[2]?.id ?? '',
      question_order: 2,
      time_spent_ms: 74_000,
      first_click_ms: 21_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['B', 'D'],
      option_switch_history: [
        { from: null, to: 'C', at_ms: 32_000 },
        { from: 'C', to: 'A', at_ms: 68_000 },
      ],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
    {
      // Q4: PYQ_ECONOMY_TBILLS_GSEC (MUST_DO, key C) -> Correct
      question_id: questions[3]?.id ?? '',
      question_order: 3,
      time_spent_ms: 51_000,
      first_click_ms: 16_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['A', 'B'],
      option_switch_history: [{ from: null, to: 'C', at_ms: 47_000 }],
      confidence_tag: 'SURE',
      selected_option: 'C',
    },
    {
      // Q5: PYQ_ENV_ELEPHANTS (FIFTY_FIFTY, key A) -> 50-50 WIN!
      question_id: questions[4]?.id ?? '',
      question_order: 4,
      time_spent_ms: 64_000,
      first_click_ms: 22_000,
      statement_marks: { '1': 'TRUE', '2': 'TRUE', '3': 'FALSE', '4': 'FALSE' },
      eliminated_options: ['C', 'D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 59_000 }],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
    {
      // Q6: PYQ_HISTORY_MITAKSHARA (BOUNCER, key B) -> 0 eliminations & wrong = EGO_BOUNCER_TRAP + BLIND_GUESS_PENALTY
      question_id: questions[5]?.id ?? '',
      question_order: 5,
      time_spent_ms: 34_000,
      first_click_ms: 28_000,
      statement_marks: {},
      eliminated_options: [],
      option_switch_history: [{ from: null, to: 'C', at_ms: 31_000 }],
      confidence_tag: 'GUESS',
      selected_option: 'C',
    },
    {
      // Q7: AROUND_POLITY_MINISTERS (STATIC_AROUND_PYQ, FIFTY_FIFTY, key B) -> Rushed <18s with trap_keywords = KEYWORD_BLINDNESS
      question_id: questions[6]?.id ?? '',
      question_order: 6,
      time_spent_ms: 14_200,
      first_click_ms: 9_000,
      statement_marks: { '1': 'TRUE' },
      eliminated_options: ['D'],
      option_switch_history: [{ from: null, to: 'C', at_ms: 13_000 }],
      confidence_tag: 'SURE',
      selected_option: 'C',
    },
    {
      // Q8: AROUND_ECONOMY_NEER_REER (STATIC_AROUND_PYQ, MUST_DO, key B) -> Marks contradict selected option = PAIR_COUNTING_ERROR + CUTOFF_LEAK_MISS
      question_id: questions[7]?.id ?? '',
      question_order: 7,
      time_spent_ms: 46_000,
      first_click_ms: 18_000,
      statement_marks: { '1': 'FALSE', '2': 'TRUE', '3': 'TRUE' },
      eliminated_options: ['D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 42_000 }],
      confidence_tag: 'SURE',
      selected_option: 'A',
    },
    {
      // Q9: CA_POLITY_FINANCE_COMM (WEEKLY_CA, MUST_DO, key B) -> Correct
      question_id: questions[8]?.id ?? '',
      question_order: 8,
      time_spent_ms: 39_000,
      first_click_ms: 15_000,
      statement_marks: { '1': 'TRUE', '2': 'FALSE', '3': 'TRUE' },
      eliminated_options: ['A', 'D'],
      option_switch_history: [{ from: null, to: 'B', at_ms: 35_000 }],
      confidence_tag: 'SURE',
      selected_option: 'B',
    },
    {
      // Q10: CA_ECONOMY_SDF_MPC (WEEKLY_CA, FIFTY_FIFTY, key B) -> Eliminated 2 & wrong = FIFTY_FIFTY_CONVERSION_FAIL
      question_id: questions[9]?.id ?? '',
      question_order: 9,
      time_spent_ms: 52_000,
      first_click_ms: 21_000,
      statement_marks: { '1': 'TRUE', '2': 'UNSURE' },
      eliminated_options: ['C', 'D'],
      option_switch_history: [{ from: null, to: 'A', at_ms: 49_000 }],
      confidence_tag: 'FIFTY_FIFTY',
      selected_option: 'A',
    },
  ];

  return computeAttemptDiagnostics({
    attemptId: DEMO_ATTEMPT_ID,
    userId: DEMO_LOCAL_PROFILE.id,
    quiz,
    questions,
    liveTelemetryList: demoLiveTelemetry,
    startedAt: '2026-12-14T08:15:00.000Z',
    submittedAt: '2026-12-14T08:22:30.000Z',
  });
}

// ============================================================================
// Guest -> Account Single-Attempt Claim (`/report/[attemptId]?claim_guest=...`)
// ============================================================================

const CLAIMED_GUEST_ATTEMPTS_KEY = 'sahitick_claimed_guest_attempts_v1';
const inflightGuestClaims: Record<string, Promise<boolean> | undefined> = {};

async function runGuestAttemptClaim(attemptId: string): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;

  let userId: string | null = null;
  try {
    const {
      data: { user },
    } = await client.auth.getUser();
    userId = user ? user.id : null;
  } catch {
    return false;
  }
  if (!userId) return false;

  // Idempotent: this exact attempt was already claimed by this exact account.
  const ledger = readLocalJson<Record<string, string>>(
    CLAIMED_GUEST_ATTEMPTS_KEY,
    {}
  );
  if (ledger[attemptId] === userId) return true;

  // Read ONLY the requested attempt from localStorage (never the full set).
  const localAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const guestAttempt = localAttempts.find((a) => a.id === attemptId) ?? null;
  if (!guestAttempt) return false;

  // Anti cross-account bleed: only attempts created by the anonymous local guest
  // profile (or already owned by this very user) may be claimed. An attempt
  // stamped with ANOTHER authenticated account's Supabase UUID is refused.
  const ownerId = guestAttempt.user_id;
  const isGuestOwned =
    ownerId === DEMO_LOCAL_PROFILE.id || !isUuidString(ownerId);
  if (ownerId !== userId && !isGuestOwned) return false;

  const telemetryMap = readLocalJson<Record<string, QuestionTelemetry[]>>(
    STORAGE_KEYS.TELEMETRY,
    {}
  );
  const claimedTelemetry: QuestionTelemetry[] = (
    telemetryMap[attemptId] ?? []
  ).map((row) => ({ ...row, attempt_id: attemptId }));
  const claimedAttempt: Attempt = { ...guestAttempt, user_id: userId };

  const quizIsDbBacked =
    !guestAttempt.quiz_id || isUuidString(guestAttempt.quiz_id);
  const questionsAreDbBacked = claimedTelemetry.every((row) =>
    isUuidString(row.question_id)
  );

  if (quizIsDbBacked && questionsAreDbBacked) {
    const dbAttempt: Attempt = {
      ...claimedAttempt,
      micro_theme_id: isUuidString(guestAttempt.micro_theme_id)
        ? guestAttempt.micro_theme_id
        : null,
    };
    const { error: attemptErr } = await client
      .from('attempts')
      .upsert(dbAttempt);
    if (attemptErr) return false;

    if (claimedTelemetry.length > 0) {
      const { error: telemetryErr } = await client
        .from('question_telemetry')
        .upsert(claimedTelemetry, { onConflict: 'attempt_id,question_id' });
      if (telemetryErr) return false;
    }
  }

  // Re-stamp the local mirror so the report keeps loading for the new account.
  mirrorToLocalStorage(claimedAttempt, claimedTelemetry);

  const questionMap = new Map<string, Question>();
  for (const q of SEED_QUESTIONS) questionMap.set(q.id, q);
  try {
    const catalog = await getQuizzesWithMeta();
    for (const q of catalog.questions) questionMap.set(q.id, q);
  } catch {
    // Seed questions are enough for local-only attempts
  }
  const claimedQuestions: Question[] = [];
  for (const row of claimedTelemetry) {
    const q = questionMap.get(row.question_id);
    if (q) claimedQuestions.push(q);
  }

  const sourceContext =
    guestAttempt.session_source === 'MAPPING'
      ? 'MAPPING'
      : guestAttempt.session_source === 'MICRO_THEME'
        ? 'MICRO_THEME'
        : 'QUIZ';

  await syncMistakesFromTelemetry({
    attemptId,
    sourceContext,
    questions: claimedQuestions,
    telemetryRows: claimedTelemetry,
  });
  void syncPlannerRevisionFromTelemetry({
    sourceContext,
    questions: claimedQuestions,
    telemetryRows: claimedTelemetry,
  });

  // Clear the guest marker: record the claim so repeat calls are no-ops.
  ledger[attemptId] = userId;
  writeLocalJson(CLAIMED_GUEST_ATTEMPTS_KEY, ledger);
  return true;
}

/**
 * Claims ONE guest attempt (by id) into the freshly authenticated account:
 * upserts attempt + question_telemetry, syncs Mistake Vault + planner revision
 * and marks the guest attempt as claimed. Idempotent; never touches any other
 * local attempt. Returns true when the attempt belongs to the signed-in user.
 */
export async function claimGuestAttemptToSupabase(
  attemptId: string
): Promise<boolean> {
  if (!isBrowser() || !attemptId || attemptId === DEMO_ATTEMPT_ID) {
    return false;
  }
  const existing = inflightGuestClaims[attemptId];
  if (existing) return existing;

  const task = runGuestAttemptClaim(attemptId).then(
    (ok) => {
      delete inflightGuestClaims[attemptId];
      return ok;
    },
    () => {
      delete inflightGuestClaims[attemptId];
      return false;
    }
  );
  inflightGuestClaims[attemptId] = task;
  return task;
}

export async function getAttemptWithTelemetry(attemptId: string): Promise<{
  attempt: Attempt | null;
  telemetry: QuestionTelemetry[];
  source: 'supabase' | 'local' | 'demo' | null;
}> {
  if (attemptId === DEMO_ATTEMPT_ID) {
    const demo = buildDemoDiagnosticAttempt();
    return {
      attempt: demo.attempt,
      telemetry: demo.telemetryRows,
      source: 'demo',
    };
  }

  // When authenticated with Supabase, check Supabase first (prevents cross-account localStorage bleed)
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const [attemptRes, telemetryRes] = await Promise.all([
          client
            .from('attempts')
            .select('*')
            .eq('id', attemptId)
            .eq('user_id', user.id)
            .maybeSingle(),
          client
            .from('question_telemetry')
            .select('*')
            .eq('attempt_id', attemptId)
            .order('question_order', { ascending: true }),
        ]);

        if (!attemptRes.error && attemptRes.data) {
          return {
            attempt: attemptRes.data as Attempt,
            telemetry: (telemetryRes.data ?? []) as QuestionTelemetry[],
            source: 'supabase',
          };
        }

        // Only allow local mirror fallback if it explicitly belongs to this authenticated user
        const localAttemptsForUser = readLocalJson<Attempt[]>(
          STORAGE_KEYS.ATTEMPTS,
          []
        );
        const ownLocalAttempt =
          localAttemptsForUser.find(
            (a) => a.id === attemptId && a.user_id === user.id
          ) ?? null;
        if (ownLocalAttempt) {
          const localTelemetryMap = readLocalJson<
            Record<string, QuestionTelemetry[]>
          >(STORAGE_KEYS.TELEMETRY, {});
          return {
            attempt: ownLocalAttempt,
            telemetry: localTelemetryMap[attemptId] ?? [],
            source: 'local',
          };
        }

        return { attempt: null, telemetry: [], source: null };
      }
    } catch {
      // Fall through to local mirror when offline
    }
  }

  // Signed-out / local demo mode: read from localStorage
  const localAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const localAttempt = localAttempts.find((a) => a.id === attemptId) ?? null;
  if (localAttempt) {
    const localTelemetryMap = readLocalJson<
      Record<string, QuestionTelemetry[]>
    >(STORAGE_KEYS.TELEMETRY, {});
    return {
      attempt: localAttempt,
      telemetry: localTelemetryMap[attemptId] ?? [],
      source: 'local',
    };
  }

  return { attempt: null, telemetry: [], source: null };
}

/**
 * Loads all persisted attempts and their telemetry rows (for Mistake Vault).
 * Strict isolation: when authenticated with Supabase, NEVER merges anonymous or
 * cross-account `localStorage` attempts into Mistake Vault.
 */
export async function getAllAttemptsWithTelemetry(): Promise<{
  attempts: Attempt[];
  telemetryByAttemptId: Record<string, QuestionTelemetry[]>;
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data: dbAttempts, error } = await client
          .from('attempts')
          .select('*')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false });

        if (!error && dbAttempts) {
          const ownLocalAttempts = readLocalJson<Attempt[]>(
            STORAGE_KEYS.ATTEMPTS,
            []
          ).filter((a) => a.user_id === user.id);
          const localTelemetryMap = readLocalJson<
            Record<string, QuestionTelemetry[]>
          >(STORAGE_KEYS.TELEMETRY, {});

          const dbAttemptIdSet = new Set<string>(
            dbAttempts.map((a) => String(a.id))
          );

          const dbTelemetryByAttemptId: Record<string, QuestionTelemetry[]> =
            {};

          if (dbAttempts.length > 0) {
            const attemptIds = dbAttempts.map((a) => a.id as string);
            const ATTEMPT_CHUNK = 80;
            const idChunks: string[][] = [];
            for (let i = 0; i < attemptIds.length; i += ATTEMPT_CHUNK) {
              idChunks.push(attemptIds.slice(i, i + ATTEMPT_CHUNK));
            }

            const chunkResults = await Promise.all(
              idChunks.map((chunk) =>
                client
                  .from('question_telemetry')
                  .select('*')
                  .in('attempt_id', chunk)
                  .order('question_order', { ascending: true })
                  .limit(5000)
              )
            );

            for (const res of chunkResults) {
              for (const row of (res.data ?? []) as QuestionTelemetry[]) {
                if (!dbTelemetryByAttemptId[row.attempt_id]) {
                  dbTelemetryByAttemptId[row.attempt_id] = [];
                }
                dbTelemetryByAttemptId[row.attempt_id].push(row);
              }
            }
          }

          // Merge any same-user local attempts or non-UUID local telemetry rows
          const combinedAttempts: Attempt[] = [...(dbAttempts as Attempt[])];
          for (const localAtt of ownLocalAttempts) {
            if (!dbAttemptIdSet.has(localAtt.id)) {
              combinedAttempts.push(localAtt);
              dbTelemetryByAttemptId[localAtt.id] =
                localTelemetryMap[localAtt.id] ?? [];
            } else if (
              !dbTelemetryByAttemptId[localAtt.id] ||
              dbTelemetryByAttemptId[localAtt.id].length === 0
            ) {
              dbTelemetryByAttemptId[localAtt.id] =
                localTelemetryMap[localAtt.id] ?? [];
            }
          }

          return {
            attempts: combinedAttempts.sort((a, b) =>
              (b.submitted_at ?? b.started_at).localeCompare(
                a.submitted_at ?? a.started_at
              )
            ),
            telemetryByAttemptId: dbTelemetryByAttemptId,
            source: 'supabase',
          };
        }
      }
    } catch {
      // Fall through only on network failure
    }
  }

  const localAttempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  const localTelemetry = readLocalJson<Record<string, QuestionTelemetry[]>>(
    STORAGE_KEYS.TELEMETRY,
    {}
  );

  return {
    attempts: localAttempts,
    telemetryByAttemptId: localTelemetry,
    source: 'local',
  };
}

// ============================================================================
// Mistake Vault Revision State Persistence (Supabase `mistake_revisions` + Local Demo Fallback)
// ============================================================================

export function getMistakeRevisionMap(): Record<string, string> {
  return readLocalJson<Record<string, string>>(STORAGE_KEYS.MISTAKE_REVISED, {});
}

export async function loadMistakeRevisionMap(): Promise<{
  revisionMap: Record<string, string>;
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        const { data, error } = await client
          .from('mistake_revisions')
          .select('question_id, revised_at')
          .eq('user_id', user.id);

        if (!error && Array.isArray(data)) {
          const map: Record<string, string> = {};
          for (const row of data as Array<{
            question_id: string;
            revised_at: string;
          }>) {
            if (row.question_id) {
              map[row.question_id] = row.revised_at;
            }
          }
          return { revisionMap: map, source: 'supabase' };
        }

        // Authenticated user, even if table migration hasn't run yet: do not bleed cross-account localStorage
        return { revisionMap: {}, source: 'supabase' };
      }
    } catch {
      // Offline fallback
    }
  }

  return { revisionMap: getMistakeRevisionMap(), source: 'local' };
}

export function toggleMistakeRevised(questionId: string): Record<string, string> {
  const current = getMistakeRevisionMap();
  const next = { ...current };
  if (next[questionId]) {
    delete next[questionId];
  } else {
    next[questionId] = new Date().toISOString();
  }
  writeLocalJson(STORAGE_KEYS.MISTAKE_REVISED, next);
  notifyReadinessChanged();
  return next;
}

export async function toggleMistakeRevisedPersisted(
  questionId: string,
  currentMap: Record<string, string>
): Promise<Record<string, string>> {
  const wasRevised = Boolean(currentMap[questionId]);
  const nowIso = new Date().toISOString();
  const next = { ...currentMap };
  if (wasRevised) {
    delete next[questionId];
  } else {
    next[questionId] = nowIso;
  }

  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        if (wasRevised) {
          await client
            .from('mistake_revisions')
            .delete()
            .eq('user_id', user.id)
            .eq('question_id', questionId);
        } else {
          await client.from('mistake_revisions').upsert(
            {
              user_id: user.id,
              question_id: questionId,
              revised_at: nowIso,
            },
            { onConflict: 'user_id,question_id' }
          );
        }
        return next;
      }
    } catch {
      // Return optimistic state safely
      return next;
    }
  }

  writeLocalJson(STORAGE_KEYS.MISTAKE_REVISED, next);
  notifyReadinessChanged();
  return next;
}

// ============================================================================
// Custom "Fix My Leaks" Adaptive Quiz Persistence
// ============================================================================

export function getLocalCustomQuizzes(): Quiz[] {
  return readLocalJson<Quiz[]>(STORAGE_KEYS.CUSTOM_QUIZZES, []);
}

export function createFixMyLeaksQuiz(params: {
  sourceAttemptId: string;
  wrongQuestionIds: string[];
  allQuestions: Question[];
  targetCount?: number;
}): Quiz {
  const { sourceAttemptId, wrongQuestionIds, allQuestions, targetCount = 15 } =
    params;
  const qById = new Map(allQuestions.map((q) => [q.id, q]));

  const pickedIds: string[] = [];
  const pickedSet = new Set<string>();

  const pushUnique = (id: string) => {
    if (pickedSet.has(id) || !qById.has(id) || pickedIds.length >= targetCount) {
      return;
    }
    pickedSet.add(id);
    pickedIds.push(id);
  };

  // 1. Directly leaked wrong questions first
  for (const id of wrongQuestionIds) {
    pushUnique(id);
  }

  // 2. Surrounding satellite / parent PYQ questions sharing concept_cluster or parent_pyq_id
  const leakedQuestions = wrongQuestionIds
    .map((id) => qById.get(id))
    .filter((q): q is Question => Boolean(q));
  const leakedSubjects = new Set(leakedQuestions.map((q) => q.subject));
  const leakedClusters = new Set(leakedQuestions.map((q) => q.concept_cluster));

  for (const q of allQuestions) {
    if (
      (q.parent_pyq_id && pickedSet.has(q.parent_pyq_id)) ||
      leakedClusters.has(q.concept_cluster)
    ) {
      pushUnique(q.id);
    }
  }

  // 3. Same-subject questions to reach up to 15 questions
  for (const q of allQuestions) {
    if (leakedSubjects.has(q.subject)) {
      pushUnique(q.id);
    }
  }

  // 4. Fill remaining slots up to targetCount from available pool
  for (const q of allQuestions) {
    pushUnique(q.id);
  }

  const quizId = `fix-leaks-${sourceAttemptId.slice(0, 8)}-${Date.now().toString(36)}`;
  const quiz: Quiz = {
    id: quizId,
    title: `Fix My Leaks Corrective Drill (${pickedIds.length} Qs)`,
    description:
      'Auto-assembled corrective drill prioritizing your wrong answers, missed Must-Dos, and surrounding Around-PYQ satellite concepts.',
    quiz_tier: 'FIX_MY_LEAKS',
    paper_type: 'GS_1',
    subject_filter:
      leakedSubjects.size > 0 ? Array.from(leakedSubjects).join(', ') : 'GS-1',
    module_filter: 'Targeted Behavioral Remediation',
    duration_seconds: pickedIds.length * 75,
    is_free_trial: false,
    question_ids: pickedIds,
    created_at: new Date().toISOString(),
  };

  const existing = getLocalCustomQuizzes();
  writeLocalJson(STORAGE_KEYS.CUSTOM_QUIZZES, [
    quiz,
    ...existing.filter((q) => q.id !== quiz.id).slice(0, 14),
  ]);

  return quiz;
}

/**
 * Local-preview helper to toggle DEMO_LOCAL_PROFILE between FREE and PRO
 * when running without Supabase credentials. Never bypasses server RLS when
 * Supabase is connected.
 */
export function updateLocalDemoProfileTier(planTier: PlanTier): Profile {
  const current = readLocalJson<Profile>(
    STORAGE_KEYS.PROFILE,
    DEMO_LOCAL_PROFILE
  );
  const updated: Profile = {
    ...current,
    plan_tier: planTier,
    is_pro: planTier !== 'FREE',
  };
  writeLocalJson(STORAGE_KEYS.PROFILE, updated);
  return updated;
}

/**
 * Inspects local attempt history to craft a high-converting personalized
 * paywall hook whenever the user has completed a diagnostic test.
 */
export function getPersonalizedLeakHook(): {
  hook: string | null;
  recoverableMarks: number | null;
} {
  const attempts = readLocalJson<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
  if (attempts.length === 0) {
    return { hook: null, recoverableMarks: null };
  }

  for (const att of attempts) {
    const net = att.net_score;
    const pot = att.potential_score;
    if (typeof net === 'number' && typeof pot === 'number') {
      const gap = Number(Math.max(0, pot - net).toFixed(1));
      if (gap > 0) {
        return {
          recoverableMarks: gap,
          hook: `You left +${gap.toFixed(1)} marks on the table in your free diagnostic test. Fix those exact leaks before Prelims.`,
        };
      }
    }
  }

  return { hook: null, recoverableMarks: null };
}
