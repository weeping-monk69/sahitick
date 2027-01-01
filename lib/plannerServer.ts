import type { SupabaseClient } from '@supabase/supabase-js';
import {
  isMistakeDueNow,
  type RecallStage,
} from '@/lib/mistakeVaultEngine';
import {
  buildPlannerDashboard,
  getISTWeekday,
  getTodayISTDateString,
  type DailyPlannerLog,
  type MicroThemeTelemetryStats,
  type PlannerCheckinRecord,
  type PlannerDashboardState,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import {
  buildWrongLeakRevisionUpdate,
  computeSundayMockAutopsy,
  resolveMicroThemeSlugForQuestion,
  selectProgressRowsGraceful,
  upsertProgressRowsGraceful,
  type AutopsyAttemptInput,
  type AutopsyQuestionInput,
  type AutopsyTelemetryInput,
  type RevisionProgressRow,
  type SundayMockAutopsyResult,
} from '@/lib/revisionEngine';
import { createSupabaseAdminClient } from '@/lib/supabaseServer';

// ============================================================================
// In-Memory Lightweight Catalog Cache (Zero `SELECT *` on 2,100 Questions)
// ============================================================================

export interface LightQuestionCatalogRow {
  id: string;
  micro_theme_id: string | null;
  source_type: string | null;
  year: number | null;
  exam_year?: number | null;
  paper_type: string | null;
  subject: string | null;
  topic: string | null;
  concept_cluster: string | null;
}

interface LightQuizMeta {
  id: string;
  title: string;
  quiz_tier: string;
}

export interface CachedPlannerCatalog {
  mtIdToSlug: Map<string, string>;
  questionById: Map<string, LightQuestionCatalogRow>;
  questionSlugById: Map<string, string>;
  quizById: Map<string, LightQuizMeta>;
  loadedAtMs: number;
}

const CATALOG_TTL_MS = 10 * 60 * 1000; // 10 minutes
let cachedCatalog: CachedPlannerCatalog | null = null;
let catalogInFlight: Promise<CachedPlannerCatalog> | null = null;

const EMPTY_CATALOG: CachedPlannerCatalog = {
  mtIdToSlug: new Map<string, string>(),
  questionById: new Map<string, LightQuestionCatalogRow>(),
  questionSlugById: new Map<string, string>(),
  quizById: new Map<string, LightQuizMeta>(),
  loadedAtMs: 0,
};

async function fetchQuestionMetadataPage(
  admin: SupabaseClient,
  from: number,
  to: number
): Promise<LightQuestionCatalogRow[]> {
  const primary = await admin
    .from('questions')
    .select(
      'id, micro_theme_id, source_type, year, exam_year, paper_type, subject, topic, concept_cluster'
    )
    .range(from, to);

  if (!primary.error) {
    return (primary.data ?? []) as unknown as LightQuestionCatalogRow[];
  }

  // Graceful fallback if `exam_year` or `micro_theme_id` column is absent in an older schema
  const fallbackWithMt = await admin
    .from('questions')
    .select(
      'id, micro_theme_id, source_type, year, paper_type, subject, topic, concept_cluster'
    )
    .range(from, to);

  if (!fallbackWithMt.error) {
    return (fallbackWithMt.data ?? []) as unknown as LightQuestionCatalogRow[];
  }

  const minimal = await admin
    .from('questions')
    .select('id, source_type, year, paper_type, subject, topic, concept_cluster')
    .range(from, to);

  return ((minimal.data ?? []) as Array<{
    id: string;
    source_type: string | null;
    year: number | null;
    paper_type: string | null;
    subject: string | null;
    topic: string | null;
    concept_cluster: string | null;
  }>).map((q) => ({
    ...q,
    micro_theme_id: null,
  }));
}

export async function getCachedPlannerCatalog(
  admin?: SupabaseClient | null
): Promise<CachedPlannerCatalog> {
  const client = admin ?? createSupabaseAdminClient();
  if (!client) return EMPTY_CATALOG;

  const nowMs = Date.now();
  if (cachedCatalog && nowMs - cachedCatalog.loadedAtMs < CATALOG_TTL_MS) {
    return cachedCatalog;
  }

  if (catalogInFlight) {
    return catalogInFlight;
  }

  catalogInFlight = (async (): Promise<CachedPlannerCatalog> => {
    try {
      const [mtRes, quizzesRes, qPage0, qPage1, qPage2] = await Promise.all([
        client.from('micro_themes').select('id, slug'),
        client.from('quizzes').select('id, title, quiz_tier'),
        fetchQuestionMetadataPage(client, 0, 999),
        fetchQuestionMetadataPage(client, 1000, 1999),
        fetchQuestionMetadataPage(client, 2000, 2999),
      ]);

      const mtIdToSlug = new Map<string, string>();
      if (!mtRes.error && Array.isArray(mtRes.data)) {
        for (const row of mtRes.data as Array<{ id: string; slug: string }>) {
          if (row.id && row.slug) {
            mtIdToSlug.set(row.id, row.slug);
          }
        }
      }

      const quizById = new Map<string, LightQuizMeta>();
      if (!quizzesRes.error && Array.isArray(quizzesRes.data)) {
        for (const qz of quizzesRes.data as LightQuizMeta[]) {
          if (qz.id) {
            quizById.set(qz.id, qz);
          }
        }
      }

      const questionById = new Map<string, LightQuestionCatalogRow>();
      const questionSlugById = new Map<string, string>();
      const allQuestions = [...qPage0, ...qPage1, ...qPage2];

      for (const q of allQuestions) {
        if (!q.id) continue;
        questionById.set(q.id, q);
        const directSlug = q.micro_theme_id
          ? mtIdToSlug.get(q.micro_theme_id) ?? null
          : null;
        const resolved =
          directSlug ??
          resolveMicroThemeSlugForQuestion({
            microThemeId: q.micro_theme_id,
            topic: q.topic,
            conceptCluster: q.concept_cluster,
            subject: q.subject,
            mtIdToSlug,
          });
        if (resolved) {
          questionSlugById.set(q.id, resolved);
        }
      }

      const built: CachedPlannerCatalog = {
        mtIdToSlug,
        questionById,
        questionSlugById,
        quizById,
        loadedAtMs: Date.now(),
      };
      cachedCatalog = built;
      return built;
    } finally {
      catalogInFlight = null;
    }
  })();

  return catalogInFlight;
}

// ============================================================================
// Live Signals + Sunday Mock Autopsy + Unified Single-Wave Parallel Hydration
// ============================================================================

export interface LivePlannerSignals {
  telemetryBySlug: Record<string, MicroThemeTelemetryStats>;
  dueVaultCount: number;
  totalVaultCount: number;
  latestAttemptAt: string | null;
  sundayAutopsy: SundayMockAutopsyResult | null;
}

export interface AdaptivePlannerContext {
  todayLog: DailyPlannerLog | null;
  previousLog: DailyPlannerLog | null;
  recentCheckins: PlannerCheckinRecord[];
}

interface RawAttemptRow {
  id: string;
  quiz_id: string | null;
  started_at: string;
  submitted_at: string | null;
  net_score: number | null;
  raw_correct: number;
  raw_wrong: number;
  skipped_count: number;
}

interface RawTelemetryRow {
  attempt_id: string;
  question_id: string;
  selected_option: string | null;
  is_correct: boolean | null;
  confidence_tag: string | null;
}

function buildSignalsFromRawData(params: {
  attemptList: RawAttemptRow[];
  allTel: RawTelemetryRow[];
  mistakesRows: Array<{
    question_id: string;
    recall_stage: RecallStage | null;
    next_review_at: string | null;
    fixed_at: string | null;
  }> | null;
  revisionQuestionIds: Set<string>;
  catalog: CachedPlannerCatalog;
  now: Date;
}): LivePlannerSignals {
  const {
    attemptList,
    allTel,
    mistakesRows,
    revisionQuestionIds,
    catalog,
    now,
  } = params;

  const telemetryBySlug: Record<string, MicroThemeTelemetryStats> = {};
  const latestAttemptAt =
    attemptList.length > 0
      ? attemptList[0].submitted_at ?? attemptList[0].started_at
      : null;

  const attemptDateById = new Map<string, string>(
    attemptList.map((a) => [a.id, a.submitted_at ?? a.started_at])
  );

  const vaultedTelemetryQuestionIds = new Set<string>();
  const hasExhaustiveAttemptHistory = attemptList.length < 100;

  if (allTel.length > 0) {
    const latestPerQuestion = new Map<
      string,
      { isCorrect: boolean; at: string; slug: string }
    >();

    for (const t of allTel) {
      const isWrong = t.is_correct === false;
      const isLowConfOrFiftyFifty =
        t.selected_option !== null &&
        (t.confidence_tag === 'GUESS' || t.confidence_tag === 'FIFTY_FIFTY');
      if (isWrong || isLowConfOrFiftyFifty) {
        vaultedTelemetryQuestionIds.add(t.question_id);
      }

      if (t.selected_option === null) continue;
      const slug = catalog.questionSlugById.get(t.question_id);
      if (!slug) continue;

      const at = attemptDateById.get(t.attempt_id) ?? now.toISOString();
      const prev = latestPerQuestion.get(t.question_id);
      if (!prev || at > prev.at) {
        latestPerQuestion.set(t.question_id, {
          isCorrect: t.is_correct === true,
          at,
          slug,
        });
      }
    }

    for (const rec of Array.from(latestPerQuestion.values())) {
      const cur = telemetryBySlug[rec.slug] ?? {
        micro_theme_slug: rec.slug,
        attempted: 0,
        correct: 0,
        wrong: 0,
        accuracy_pct: null,
        last_attempted_at: null,
      };
      cur.attempted += 1;
      if (rec.isCorrect) cur.correct += 1;
      else cur.wrong += 1;
      cur.accuracy_pct =
        cur.attempted > 0
          ? Math.round((cur.correct / cur.attempted) * 1000) / 10
          : null;
      if (!cur.last_attempted_at || rec.at > cur.last_attempted_at) {
        cur.last_attempted_at = rec.at;
      }
      telemetryBySlug[rec.slug] = cur;
    }
  }

  let totalVaultCount = 0;
  let dueVaultCount = 0;

  if (Array.isArray(mistakesRows)) {
    const activeRows = mistakesRows.filter((r) => {
      if (
        hasExhaustiveAttemptHistory &&
        !vaultedTelemetryQuestionIds.has(r.question_id)
      ) {
        return false;
      }
      if (r.fixed_at !== null) return false;
      const stage: RecallStage =
        r.recall_stage ??
        (revisionQuestionIds.has(r.question_id) ? 'fixed' : 'new');
      if (stage === 'fixed') return false;
      if (stage === 'new' && revisionQuestionIds.has(r.question_id)) {
        return false;
      }
      return true;
    });

    totalVaultCount = activeRows.length;
    dueVaultCount = activeRows.filter((r) =>
      isMistakeDueNow(
        {
          recall_stage: r.recall_stage ?? 'new',
          next_review_at: r.next_review_at ?? '',
        },
        now
      )
    ).length;
  }

  // Compute Sunday Mock Autopsy from recent 7-day attempts (zero extra DB calls)
  let sundayAutopsy: SundayMockAutopsyResult | null = null;
  if (attemptList.length > 0 && allTel.length > 0) {
    const autopsyAttempts: AutopsyAttemptInput[] = attemptList.map((a) => {
      const quizMeta = a.quiz_id ? catalog.quizById.get(a.quiz_id) : undefined;
      return {
        id: a.id,
        submitted_at: a.submitted_at,
        started_at: a.started_at,
        net_score: a.net_score,
        raw_correct: a.raw_correct,
        raw_wrong: a.raw_wrong,
        skipped_count: a.skipped_count,
        quiz_tier: quizMeta?.quiz_tier ?? null,
        quiz_title: quizMeta?.title ?? null,
        session_source: a.quiz_id ? 'QUIZ' : 'MICRO_THEME',
      };
    });

    const referencedQuestionIds = Array.from(
      new Set(allTel.map((t) => t.question_id))
    );
    const autopsyQuestions: AutopsyQuestionInput[] = [];
    for (const qId of referencedQuestionIds) {
      const qMeta = catalog.questionById.get(qId);
      const qSlug = catalog.questionSlugById.get(qId) ?? null;
      if (qMeta || qSlug) {
        autopsyQuestions.push({
          id: qId,
          micro_theme_id: qMeta?.micro_theme_id ?? null,
          micro_theme_slug: qSlug,
          topic: qMeta?.topic ?? null,
          concept_cluster: qMeta?.concept_cluster ?? null,
          subject: qMeta?.subject ?? null,
          paper_type: qMeta?.paper_type ?? 'GS_1',
        });
      }
    }

    const autopsyTel: AutopsyTelemetryInput[] = allTel.map((t) => ({
      attempt_id: t.attempt_id,
      question_id: t.question_id,
      selected_option: t.selected_option,
      is_correct: t.is_correct,
    }));

    sundayAutopsy = computeSundayMockAutopsy(
      autopsyAttempts,
      autopsyQuestions,
      undefined,
      {
        telemetry: autopsyTel,
        mtIdToSlug: catalog.mtIdToSlug,
        now,
      }
    );
  }

  return {
    telemetryBySlug,
    dueVaultCount,
    totalVaultCount,
    latestAttemptAt,
    sundayAutopsy,
  };
}

async function fetchTelemetryParallel(
  admin: SupabaseClient,
  attemptIds: string[]
): Promise<RawTelemetryRow[]> {
  if (attemptIds.length === 0) return [];
  const chunks: string[][] = [];
  for (let i = 0; i < attemptIds.length; i += 80) {
    chunks.push(attemptIds.slice(i, i + 80));
  }

  const chunkResults = await Promise.all(
    chunks.map((ids) =>
      admin
        .from('question_telemetry')
        .select(
          'attempt_id, question_id, selected_option, is_correct, confidence_tag'
        )
        .in('attempt_id', ids)
    )
  );

  const allTel: RawTelemetryRow[] = [];
  for (const res of chunkResults) {
    if (!res.error && Array.isArray(res.data)) {
      allTel.push(...(res.data as RawTelemetryRow[]));
    }
  }
  return allTel;
}

export async function loadLivePlannerSignals(
  userId: string,
  now: Date = new Date()
): Promise<LivePlannerSignals> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      telemetryBySlug: {},
      dueVaultCount: 0,
      totalVaultCount: 0,
      latestAttemptAt: null,
      sundayAutopsy: null,
    };
  }

  const [attemptsRes, mistakesRes, revisionsRes, catalog] = await Promise.all([
    admin
      .from('attempts')
      .select(
        'id, quiz_id, started_at, submitted_at, net_score, raw_correct, raw_wrong, skipped_count'
      )
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(100),
    admin
      .from('user_mistakes')
      .select('question_id, recall_stage, next_review_at, fixed_at')
      .eq('user_id', userId),
    admin
      .from('mistake_revisions')
      .select('question_id')
      .eq('user_id', userId),
    getCachedPlannerCatalog(admin),
  ]);

  const attemptList = ((attemptsRes.data ?? []) as RawAttemptRow[]);
  const attemptIds = attemptList.map((a) => a.id);
  const allTel = await fetchTelemetryParallel(admin, attemptIds);

  const revisionQuestionIds = new Set<string>();
  if (!revisionsRes.error && Array.isArray(revisionsRes.data)) {
    for (const rev of revisionsRes.data as Array<{
      question_id: string | null;
    }>) {
      if (rev.question_id) {
        revisionQuestionIds.add(rev.question_id);
      }
    }
  }

  const mistakesRows =
    !mistakesRes.error && Array.isArray(mistakesRes.data)
      ? (mistakesRes.data as Array<{
          question_id: string;
          recall_stage: RecallStage | null;
          next_review_at: string | null;
          fixed_at: string | null;
        }>)
      : null;

  return buildSignalsFromRawData({
    attemptList,
    allTel,
    mistakesRows,
    revisionQuestionIds,
    catalog,
    now,
  });
}

export async function loadAdaptivePlannerContext(
  supabase: SupabaseClient,
  userId: string,
  todayIST: string
): Promise<AdaptivePlannerContext> {
  const [logsRes, checkinsRes] = await Promise.all([
    supabase
      .from('user_daily_planner_logs')
      .select(
        'id, log_date, energy_mode, slots_planned, slots_completed, outcome, carried_forward_slugs, updated_at'
      )
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .limit(5),
    supabase
      .from('user_planner_checkins')
      .select(
        'id, checkin_date, user_message, parsed_intent, applied_actions, mentor_reply, used_llm, created_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  let todayLog: DailyPlannerLog | null = null;
  let previousLog: DailyPlannerLog | null = null;

  if (!logsRes.error && Array.isArray(logsRes.data)) {
    const rows = logsRes.data as DailyPlannerLog[];
    for (const row of rows) {
      if (row.log_date === todayIST && !todayLog) {
        todayLog = row;
      } else if (row.log_date < todayIST && !previousLog) {
        previousLog = row;
      }
    }
  }

  const recentCheckins: PlannerCheckinRecord[] =
    !checkinsRes.error && Array.isArray(checkinsRes.data)
      ? (checkinsRes.data as PlannerCheckinRecord[])
      : [];

  return { todayLog, previousLog, recentCheckins };
}

/**
 * Syncs unaddressed Sunday Mock Autopsy leaks into the Revision Queue in ONE
 * single batched upsert (and skips DB writes completely when already queued).
 */
async function ensureAutopsyLeaksQueued(params: {
  supabase: SupabaseClient;
  userId: string;
  progressRows: UserMicroThemeProgressRow[];
  sundayAutopsy: SundayMockAutopsyResult | null;
  now: Date;
}): Promise<UserMicroThemeProgressRow[]> {
  const { supabase, userId, progressRows, sundayAutopsy, now } = params;
  if (!sundayAutopsy || sundayAutopsy.topLeaks.length === 0) {
    return progressRows;
  }

  const isMondayOrSundayMock =
    getISTWeekday(now) === 1 || sundayAutopsy.isSundayMock;
  if (!isMondayOrSundayMock) {
    return progressRows;
  }

  const mockMs = Date.parse(sundayAutopsy.submittedAt);
  if (!Number.isFinite(mockMs)) return progressRows;

  const bySlug = new Map<string, UserMicroThemeProgressRow>();
  for (const row of progressRows) {
    if (row.micro_theme_id) {
      bySlug.set(row.micro_theme_id, row);
    }
  }

  const toUpsert: RevisionProgressRow[] = [];

  for (const leak of sundayAutopsy.topLeaks) {
    const existing = bySlug.get(leak.microThemeSlug);
    const revAnchor = existing?.last_revised_at ?? existing?.last_studied_at ?? null;
    const revisedAfterMock = Boolean(
      revAnchor && Date.parse(revAnchor) >= mockMs
    );
    const queuedAfterMock = Boolean(
      (existing?.decay_flagged_at &&
        Date.parse(existing.decay_flagged_at) >= mockMs) ||
        (existing?.updated_at &&
          Date.parse(existing.updated_at) >= mockMs &&
          existing?.next_review_at !== null)
    );

    if (!revisedAfterMock && !queuedAfterMock) {
      const updated = buildWrongLeakRevisionUpdate({
        userId,
        microThemeSlug: leak.microThemeSlug,
        existing: existing ?? null,
        wrongCountInSession: leak.wrongCount,
        source: 'sunday_autopsy',
        now,
      });
      toUpsert.push(updated);
      bySlug.set(leak.microThemeSlug, updated);
    }
  }

  if (toUpsert.length === 0) {
    return progressRows;
  }

  await upsertProgressRowsGraceful(supabase, userId, toUpsert);
  return Array.from(bySlug.values());
}

/**
 * Fast Single-Wave Parallel Planner Loader (<800ms target):
 * Fires study plan, 242 micro-theme progress, attempts, vault counts, daily logs,
 * check-ins, and cached catalog metadata concurrently in one `Promise.all`.
 */
export async function loadPlannerFullStateServer(params: {
  supabase: SupabaseClient;
  userId: string;
  planOverride?: UserStudyPlan | null;
  progressOverride?: UserMicroThemeProgressRow[] | null;
  now?: Date;
}): Promise<
  | { kind: 'migration_required' }
  | { kind: 'plan_error'; message: string }
  | {
      kind: 'no_plan';
      dueVaultCount: number;
      totalVaultCount: number;
    }
  | {
      kind: 'ready';
      dashboard: PlannerDashboardState;
    }
> {
  const {
    supabase,
    userId,
    planOverride = null,
    progressOverride = null,
    now = new Date(),
  } = params;
  const todayIST = getTodayISTDateString(now);
  const admin = createSupabaseAdminClient();

  const [
    planRes,
    loadedProgress,
    attemptsRes,
    mistakesRes,
    revisionsRes,
    logsRes,
    checkinsRes,
    catalog,
  ] = await Promise.all([
    planOverride
      ? Promise.resolve({ data: planOverride, error: null })
      : supabase
          .from('user_study_plans')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
    progressOverride
      ? Promise.resolve(progressOverride)
      : selectProgressRowsGraceful(supabase, userId),
    admin
      ? admin
          .from('attempts')
          .select(
            'id, quiz_id, started_at, submitted_at, net_score, raw_correct, raw_wrong, skipped_count'
          )
          .eq('user_id', userId)
          .order('started_at', { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
    admin
      ? admin
          .from('user_mistakes')
          .select('question_id, recall_stage, next_review_at, fixed_at')
          .eq('user_id', userId)
      : Promise.resolve({ data: [], error: null }),
    admin
      ? admin
          .from('mistake_revisions')
          .select('question_id')
          .eq('user_id', userId)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from('user_daily_planner_logs')
      .select(
        'id, log_date, energy_mode, slots_planned, slots_completed, outcome, carried_forward_slugs, updated_at'
      )
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .limit(5),
    supabase
      .from('user_planner_checkins')
      .select(
        'id, checkin_date, user_message, parsed_intent, applied_actions, mentor_reply, used_llm, created_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
    admin ? getCachedPlannerCatalog(admin) : Promise.resolve(EMPTY_CATALOG),
  ]);

  if (planRes.error) {
    if (
      planRes.error.code === '42P01' ||
      planRes.error.message.includes('user_study_plans')
    ) {
      return { kind: 'migration_required' };
    }
    return { kind: 'plan_error', message: planRes.error.message };
  }

  const attemptList = ((attemptsRes.data ?? []) as RawAttemptRow[]);
  const allTel =
    admin && attemptList.length > 0
      ? await fetchTelemetryParallel(
          admin,
          attemptList.map((a) => a.id)
        )
      : [];

  const revisionQuestionIds = new Set<string>();
  if (!revisionsRes.error && Array.isArray(revisionsRes.data)) {
    for (const rev of revisionsRes.data as Array<{
      question_id: string | null;
    }>) {
      if (rev.question_id) {
        revisionQuestionIds.add(rev.question_id);
      }
    }
  }

  const mistakesRows =
    !mistakesRes.error && Array.isArray(mistakesRes.data)
      ? (mistakesRes.data as Array<{
          question_id: string;
          recall_stage: RecallStage | null;
          next_review_at: string | null;
          fixed_at: string | null;
        }>)
      : null;

  const signals = buildSignalsFromRawData({
    attemptList,
    allTel,
    mistakesRows,
    revisionQuestionIds,
    catalog,
    now,
  });

  if (!planRes.data) {
    return {
      kind: 'no_plan',
      dueVaultCount: signals.dueVaultCount,
      totalVaultCount: signals.totalVaultCount,
    };
  }

  let todayLog: DailyPlannerLog | null = null;
  let previousLog: DailyPlannerLog | null = null;
  if (!logsRes.error && Array.isArray(logsRes.data)) {
    for (const row of logsRes.data as DailyPlannerLog[]) {
      if (row.log_date === todayIST && !todayLog) {
        todayLog = row;
      } else if (row.log_date < todayIST && !previousLog) {
        previousLog = row;
      }
    }
  }

  const recentCheckins: PlannerCheckinRecord[] =
    !checkinsRes.error && Array.isArray(checkinsRes.data)
      ? (checkinsRes.data as PlannerCheckinRecord[])
      : [];

  const syncedProgress = await ensureAutopsyLeaksQueued({
    supabase,
    userId,
    progressRows: loadedProgress as UserMicroThemeProgressRow[],
    sundayAutopsy: signals.sundayAutopsy,
    now,
  });

  const dashboard = buildPlannerDashboard({
    plan: planRes.data as UserStudyPlan,
    progressRows: syncedProgress,
    telemetryBySlug: signals.telemetryBySlug,
    dueVaultCount: signals.dueVaultCount,
    totalVaultCount: signals.totalVaultCount,
    todayLog,
    previousLog,
    recentCheckins,
    latestAttemptAt: signals.latestAttemptAt,
    sundayAutopsy: signals.sundayAutopsy,
    now,
  });

  return { kind: 'ready', dashboard };
}

export async function hydratePlannerDashboardServer(params: {
  supabase: SupabaseClient;
  userId: string;
  plan: UserStudyPlan;
  progressRows: UserMicroThemeProgressRow[];
  now?: Date;
}): Promise<PlannerDashboardState> {
  const { supabase, userId, plan, progressRows, now = new Date() } = params;
  const res = await loadPlannerFullStateServer({
    supabase,
    userId,
    planOverride: plan,
    progressOverride: progressRows,
    now,
  });

  if (res.kind === 'ready') {
    return res.dashboard;
  }

  return buildPlannerDashboard({
    plan,
    progressRows,
    telemetryBySlug: {},
    dueVaultCount: 0,
    totalVaultCount: 0,
    now,
  });
}
