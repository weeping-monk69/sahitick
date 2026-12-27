import type { SupabaseClient } from '@supabase/supabase-js';
import {
  isMistakeDueNow,
  type RecallStage,
} from '@/lib/mistakeVaultEngine';
import {
  buildPlannerDashboard,
  getTodayISTDateString,
  type DailyPlannerLog,
  type MicroThemeTelemetryStats,
  type PlannerCheckinRecord,
  type PlannerDashboardState,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import { createSupabaseAdminClient } from '@/lib/supabaseServer';

export interface LivePlannerSignals {
  telemetryBySlug: Record<string, MicroThemeTelemetryStats>;
  dueVaultCount: number;
  totalVaultCount: number;
  latestAttemptAt: string | null;
}

export interface AdaptivePlannerContext {
  todayLog: DailyPlannerLog | null;
  previousLog: DailyPlannerLog | null;
  recentCheckins: PlannerCheckinRecord[];
}

export async function loadLivePlannerSignals(
  userId: string,
  now: Date = new Date()
): Promise<LivePlannerSignals> {
  const admin = createSupabaseAdminClient();
  const telemetryBySlug: Record<string, MicroThemeTelemetryStats> = {};
  let dueVaultCount = 0;
  let totalVaultCount = 0;
  let latestAttemptAt: string | null = null;

  if (!admin) {
    return { telemetryBySlug, dueVaultCount, totalVaultCount, latestAttemptAt };
  }

  // 1. Load user's attempts & telemetry joined with micro_themes slug
  const { data: attempts } = await admin
    .from('attempts')
    .select('id, submitted_at, started_at')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .limit(150);

  const attemptList = (attempts ?? []) as Array<{
    id: string;
    submitted_at: string | null;
    started_at: string;
  }>;

  if (attemptList.length > 0) {
    latestAttemptAt = attemptList[0].submitted_at ?? attemptList[0].started_at;
  }

  const attemptIds = attemptList.map((a) => a.id);
  const attemptDateById = new Map<string, string>(
    attemptList.map((a) => [a.id, a.submitted_at ?? a.started_at])
  );

  const vaultedTelemetryQuestionIds = new Set<string>();
  const hasExhaustiveAttemptHistory = attemptList.length < 150;

  if (attemptIds.length > 0) {
    const allTel: Array<{
      attempt_id: string;
      question_id: string;
      selected_option: string | null;
      is_correct: boolean | null;
      confidence_tag: string | null;
    }> = [];

    for (let i = 0; i < attemptIds.length; i += 80) {
      const { data: rows } = await admin
        .from('question_telemetry')
        .select('attempt_id, question_id, selected_option, is_correct, confidence_tag')
        .in('attempt_id', attemptIds.slice(i, i + 80));
      if (Array.isArray(rows)) {
        allTel.push(
          ...(rows as Array<{
            attempt_id: string;
            question_id: string;
            selected_option: string | null;
            is_correct: boolean | null;
            confidence_tag: string | null;
          }>)
        );
      }
    }

    for (const t of allTel) {
      const isWrong = t.is_correct === false;
      const isLowConfOrFiftyFifty =
        t.selected_option !== null &&
        (t.confidence_tag === 'GUESS' || t.confidence_tag === 'FIFTY_FIFTY');
      if (isWrong || isLowConfOrFiftyFifty) {
        vaultedTelemetryQuestionIds.add(t.question_id);
      }
    }

    const qIds = Array.from(new Set(allTel.map((t) => t.question_id)));
    const qToMicroThemeId = new Map<string, string>();
    for (let i = 0; i < qIds.length; i += 100) {
      const { data: qRows } = await admin
        .from('questions')
        .select('id, micro_theme_id')
        .in('id', qIds.slice(i, i + 100));
      for (const q of (qRows ?? []) as Array<{
        id: string;
        micro_theme_id: string | null;
      }>) {
        if (q.micro_theme_id) {
          qToMicroThemeId.set(q.id, q.micro_theme_id);
        }
      }
    }

    const mtIds = Array.from(new Set(Array.from(qToMicroThemeId.values())));
    const mtIdToSlug = new Map<string, string>();
    for (let i = 0; i < mtIds.length; i += 100) {
      const { data: mtRows } = await admin
        .from('micro_themes')
        .select('id, slug')
        .in('id', mtIds.slice(i, i + 100));
      for (const mt of (mtRows ?? []) as Array<{ id: string; slug: string }>) {
        mtIdToSlug.set(mt.id, mt.slug);
      }
    }

    const latestPerQuestion = new Map<
      string,
      { isCorrect: boolean; at: string; slug: string }
    >();

    for (const t of allTel) {
      if (t.selected_option === null) continue;
      const mtId = qToMicroThemeId.get(t.question_id);
      if (!mtId) continue;
      const slug = mtIdToSlug.get(mtId);
      if (!slug) continue;
      const at = attemptDateById.get(t.attempt_id) ?? new Date().toISOString();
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

  // 2. Load due Mistake Vault count using the exact same `isMistakeDueNow` logic as `/mistake-vault`
  const [mistakesRes, revisionsRes] = await Promise.all([
    admin
      .from('user_mistakes')
      .select('question_id, recall_stage, next_review_at, fixed_at')
      .eq('user_id', userId),
    admin
      .from('mistake_revisions')
      .select('question_id')
      .eq('user_id', userId),
  ]);

  const revisedQuestionIds = new Set<string>();
  if (!revisionsRes.error && Array.isArray(revisionsRes.data)) {
    for (const rev of revisionsRes.data as Array<{
      question_id: string | null;
    }>) {
      if (rev.question_id) {
        revisedQuestionIds.add(rev.question_id);
      }
    }
  }

  if (!mistakesRes.error && Array.isArray(mistakesRes.data)) {
    const rows = mistakesRes.data as Array<{
      question_id: string;
      recall_stage: RecallStage | null;
      next_review_at: string | null;
      fixed_at: string | null;
    }>;

    const activeRows = rows.filter((r) => {
      if (
        hasExhaustiveAttemptHistory &&
        !vaultedTelemetryQuestionIds.has(r.question_id)
      ) {
        return false;
      }
      if (r.fixed_at !== null) return false;
      const stage: RecallStage =
        r.recall_stage ??
        (revisedQuestionIds.has(r.question_id) ? 'fixed' : 'new');
      if (stage === 'fixed') return false;
      if (stage === 'new' && revisedQuestionIds.has(r.question_id)) {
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

  return { telemetryBySlug, dueVaultCount, totalVaultCount, latestAttemptAt };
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

export async function hydratePlannerDashboardServer(params: {
  supabase: SupabaseClient;
  userId: string;
  plan: UserStudyPlan;
  progressRows: UserMicroThemeProgressRow[];
  now?: Date;
}): Promise<PlannerDashboardState> {
  const { supabase, userId, plan, progressRows, now = new Date() } = params;
  const todayIST = getTodayISTDateString(now);

  const [signals, adaptive] = await Promise.all([
    loadLivePlannerSignals(userId, now),
    loadAdaptivePlannerContext(supabase, userId, todayIST),
  ]);

  return buildPlannerDashboard({
    plan,
    progressRows,
    telemetryBySlug: signals.telemetryBySlug,
    dueVaultCount: signals.dueVaultCount,
    totalVaultCount: signals.totalVaultCount,
    todayLog: adaptive.todayLog,
    previousLog: adaptive.previousLog,
    recentCheckins: adaptive.recentCheckins,
    latestAttemptAt: signals.latestAttemptAt,
    now,
  });
}
