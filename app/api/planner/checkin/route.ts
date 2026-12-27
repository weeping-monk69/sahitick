import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildPlannerDashboard,
  CANONICAL_SUBJECTS,
  getTodayISTDateString,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import {
  applyMentorActionsToPlan,
  processPlannerCheckin,
} from '@/lib/plannerMentor';
import {
  loadAdaptivePlannerContext,
  loadLivePlannerSignals,
} from '@/lib/plannerServer';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

const CheckinRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, 'Please tell your planner what changed today.')
    .max(600, 'Please keep your check-in under 600 characters.'),
});

export async function POST(request: Request) {
  try {
    const { user, profile, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json(
        { code: 'AUTH_REQUIRED', error: 'Sign in required for planner check-ins.' },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = CheckinRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid check-in message.',
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const todayIST = getTodayISTDateString(now);

    const [planRes, progressRes, signals, adaptive, quotaRes] =
      await Promise.all([
        supabase
          .from('user_study_plans')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('user_micro_theme_progress')
          .select(
            'micro_theme_id, status, effort_remaining_pct, last_studied_at, next_review_at, updated_at'
          )
          .eq('user_id', user.id),
        loadLivePlannerSignals(user.id),
        loadAdaptivePlannerContext(supabase, user.id, todayIST),
        supabase
          .from('user_planner_checkins')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('checkin_date', todayIST)
          .eq('used_llm', true),
      ]);

    if (planRes.error || !planRes.data) {
      return NextResponse.json(
        { error: 'Study plan not found. Complete the baseline survey first.' },
        { status: 404 }
      );
    }

    const currentPlan = planRes.data as UserStudyPlan;
    const progressRows = (progressRes.data ?? []) as UserMicroThemeProgressRow[];

    // Compute current snapshot BEFORE check-in so mentor has accurate gapDays & todaySummary
    const beforeDashboard = buildPlannerDashboard({
      plan: currentPlan,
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

    const usedLlmTodayCount =
      !quotaRes.error && typeof quotaRes.count === 'number'
        ? quotaRes.count
        : 0;

    const checkinResult = await processPlannerCheckin({
      context: {
        userMessage: parsed.data.message,
        currentPlan,
        gapDays: beforeDashboard.gapRecovery?.daysMissed ?? 0,
        activeSubjects: CANONICAL_SUBJECTS.map((s) => s.slug),
        todaySummary: {
          daysLeft: beforeDashboard.daysLeft,
          tier1Locked: beforeDashboard.paceGps.tier1Locked,
          tier1Total: beforeDashboard.paceGps.tier1Total,
          dueVaultCount: beforeDashboard.dueVaultCount,
          falseConfidenceCount: beforeDashboard.paceGps.falseConfidenceCount,
          dailyHours: currentPlan.daily_hours,
          mockScoreBand: currentPlan.mock_score_band ?? 'not_taken',
          activeEnergyMode: beforeDashboard.activeEnergyMode,
          isConsolidationDay: beforeDashboard.isConsolidationDay,
          slotTitles: beforeDashboard.todayQueue.map((s) => s.title),
        },
        todayIST,
      },
      userEmail: user.email ?? profile?.email ?? null,
      planTier: profile?.plan_tier ?? 'FREE',
      usedLlmTodayCount,
    });

    const { nextPlan, appliedChanges } = applyMentorActionsToPlan({
      plan: currentPlan,
      actions: checkinResult.actions,
      todayIST,
      nowIso,
    });

    // Persist plan updates (fallback gracefully if adaptive columns aren't migrated yet)
    const { data: updatedPlanRow, error: updateErr } = await supabase
      .from('user_study_plans')
      .update({
        subject_baselines: nextPlan.subject_baselines,
        csat_shield_enabled: nextPlan.csat_shield_enabled,
        last_rebalanced_at: nextPlan.last_rebalanced_at,
        today_override: nextPlan.today_override ?? null,
        pace_preferences: nextPlan.pace_preferences ?? {},
        last_active_at: nowIso,
      })
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (updateErr) {
      // If migration 04 hasn't been applied yet, still update core columns safely
      await supabase
        .from('user_study_plans')
        .update({
          subject_baselines: nextPlan.subject_baselines,
          csat_shield_enabled: nextPlan.csat_shield_enabled,
          last_rebalanced_at: nextPlan.last_rebalanced_at,
        })
        .eq('user_id', user.id);
    }

    // Log check-in row into user_planner_checkins (for quota tracking + history)
    const { data: insertedCheckin } = await supabase
      .from('user_planner_checkins')
      .insert({
        user_id: user.id,
        checkin_date: todayIST,
        user_message: parsed.data.message,
        parsed_intent: checkinResult.intent,
        applied_actions: checkinResult.actions,
        mentor_reply: checkinResult.mentor_reply,
        used_llm: checkinResult.usedLlm,
      })
      .select(
        'id, checkin_date, user_message, parsed_intent, applied_actions, mentor_reply, used_llm, created_at'
      )
      .maybeSingle();

    const persistedPlan: UserStudyPlan = updatedPlanRow
      ? (updatedPlanRow as UserStudyPlan)
      : nextPlan;

    const updatedRecentCheckins = insertedCheckin
      ? [
          insertedCheckin as (typeof adaptive.recentCheckins)[number],
          ...adaptive.recentCheckins,
        ].slice(0, 5)
      : [
          {
            id: `local-${Date.now()}`,
            checkin_date: todayIST,
            user_message: parsed.data.message,
            parsed_intent: checkinResult.intent,
            applied_actions: checkinResult.actions,
            mentor_reply: checkinResult.mentor_reply,
            used_llm: checkinResult.usedLlm,
            created_at: nowIso,
          },
          ...adaptive.recentCheckins,
        ].slice(0, 5);

    const freshDashboard = buildPlannerDashboard({
      plan: persistedPlan,
      progressRows,
      telemetryBySlug: signals.telemetryBySlug,
      dueVaultCount: signals.dueVaultCount,
      totalVaultCount: signals.totalVaultCount,
      todayLog: adaptive.todayLog,
      previousLog: adaptive.previousLog,
      recentCheckins: updatedRecentCheckins,
      latestAttemptAt: signals.latestAttemptAt,
      now,
    });

    return NextResponse.json({
      ok: true,
      mentor_reply: checkinResult.mentor_reply,
      parsed_intent: checkinResult.intent,
      applied_changes: appliedChanges,
      engine_mode: checkinResult.engine_mode,
      engine_reason: checkinResult.engine_reason,
      remaining_ai_today: checkinResult.remaining_ai_today,
      dashboard: freshDashboard,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to process planner check-in.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
