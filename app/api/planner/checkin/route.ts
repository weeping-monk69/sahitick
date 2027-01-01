import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildPlannerDashboard,
  CANONICAL_MICRO_THEME_BY_SLUG,
  CANONICAL_MICRO_THEMES,
  CANONICAL_SUBJECTS,
  getTodayISTDateString,
  type TodayOverride,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import {
  applyMentorActionsToPlan,
  processPlannerCheckin,
} from '@/lib/plannerMentor';
import {
  hydratePlannerDashboardServer,
  loadAdaptivePlannerContext,
  loadLivePlannerSignals,
} from '@/lib/plannerServer';
import {
  buildCompletedTopicRevisionUpdate,
  buildManualFlagRevisionUpdate,
  selectProgressRowsGraceful,
  upsertProgressRowsGraceful,
  type RevisionProgressRow,
} from '@/lib/revisionEngine';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

const MarkDoneCheckinSchema = z.object({
  action: z.enum(['mark_done', 'mark_revised']),
  micro_theme_slug: z.string().trim().min(1).max(120),
  slot_id: z.string().trim().min(1).max(160).optional(),
  accuracy_pct: z.number().min(0).max(100).nullable().optional(),
});

const FlagRecallCheckinSchema = z.object({
  action: z.literal('flag_recall'),
  micro_theme_slug: z.string().trim().min(1).max(120),
});

const MessageCheckinSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, 'Please tell your planner what changed today.')
    .max(600, 'Please keep your check-in under 600 characters.'),
});

const CheckinRequestSchema = z.union([
  MarkDoneCheckinSchema,
  FlagRecallCheckinSchema,
  MessageCheckinSchema,
]);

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

    // Direct Spaced-Repetition Check-In Actions (`mark_done` / `mark_revised` & `flag_recall`)
    if ('action' in parsed.data) {
      const slug = parsed.data.micro_theme_slug;
      if (!CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) {
        return NextResponse.json(
          { error: `Unknown micro-theme slug "${slug}".` },
          { status: 400 }
        );
      }

      const [planRes, loadedProgressRows] = await Promise.all([
        supabase
          .from('user_study_plans')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        selectProgressRowsGraceful(supabase, user.id),
      ]);

      if (planRes.error || !planRes.data) {
        return NextResponse.json(
          {
            error: 'Study plan not found. Complete the baseline survey first.',
          },
          { status: 404 }
        );
      }

      const currentPlan = planRes.data as UserStudyPlan;
      const progressMap = new Map<string, RevisionProgressRow>();
      for (const row of loadedProgressRows) {
        progressMap.set(row.micro_theme_id, row);
      }

      if (parsed.data.action === 'flag_recall') {
        const flaggedRow = buildManualFlagRevisionUpdate({
          userId: user.id,
          microThemeSlug: slug,
          existing: progressMap.get(slug) ?? null,
          now,
        });
        progressMap.set(slug, flaggedRow);

        const [upsertRes] = await Promise.all([
          upsertProgressRowsGraceful(supabase, user.id, [flaggedRow]),
          supabase
            .from('user_study_plans')
            .update({ last_active_at: nowIso })
            .eq('user_id', user.id),
        ]);

        if (upsertRes.error) {
          return NextResponse.json(
            { error: `Failed to flag recall: ${upsertRes.error.message}` },
            { status: 500 }
          );
        }

        const dashboard = await hydratePlannerDashboardServer({
          supabase,
          userId: user.id,
          plan: { ...currentPlan, last_active_at: nowIso },
          progressRows: Array.from(
            progressMap.values()
          ) as UserMicroThemeProgressRow[],
          now,
        });

        return NextResponse.json({
          ok: true,
          action: 'flag_recall',
          micro_theme_slug: slug,
          next_review_at: flaggedRow.next_review_at,
          dashboard,
        });
      }

      const updatedRow = buildCompletedTopicRevisionUpdate({
        userId: user.id,
        microThemeSlug: slug,
        existing: progressMap.get(slug) ?? null,
        accuracyPct: parsed.data.accuracy_pct ?? null,
        now,
      });
      progressMap.set(slug, updatedRow);

      const rawExisting = (currentPlan.today_override ??
        null) as TodayOverride | null;
      const baseOverride: TodayOverride =
        rawExisting && rawExisting.date === todayIST
          ? { ...rawExisting }
          : { date: todayIST };
      const prevIds = Array.isArray(baseOverride.completed_slot_ids)
        ? baseOverride.completed_slot_ids.filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          )
        : [];
      const nextCompletedIds = Array.from(
        new Set([
          ...prevIds,
          ...(parsed.data.slot_id ? [parsed.data.slot_id] : []),
          `revision-lock-${slug}`,
          `monday-autopsy-${slug}`,
        ])
      );
      const mergedOverride: TodayOverride = {
        ...baseOverride,
        date: todayIST,
        completed_slot_ids: nextCompletedIds,
      };

      const [upsertRes] = await Promise.all([
        upsertProgressRowsGraceful(supabase, user.id, [updatedRow]),
        supabase
          .from('user_study_plans')
          .update({
            today_override: mergedOverride,
            last_active_at: nowIso,
          })
          .eq('user_id', user.id),
      ]);

      if (upsertRes.error) {
        return NextResponse.json(
          { error: `Failed to advance revision stage: ${upsertRes.error.message}` },
          { status: 500 }
        );
      }

      const dashboard = await hydratePlannerDashboardServer({
        supabase,
        userId: user.id,
        plan: {
          ...currentPlan,
          today_override: mergedOverride,
          last_active_at: nowIso,
        },
        progressRows: Array.from(
          progressMap.values()
        ) as UserMicroThemeProgressRow[],
        now,
      });

      return NextResponse.json({
        ok: true,
        action: parsed.data.action,
        micro_theme_slug: slug,
        revision_stage: updatedRow.revision_stage ?? 1,
        interval_days: updatedRow.intervalDays,
        last_revised_at: updatedRow.last_revised_at ?? nowIso,
        next_review_at: updatedRow.next_review_at,
        dashboard,
      });
    }

    const [planRes, loadedProgressRows, signals, adaptive, quotaRes] =
      await Promise.all([
        supabase
          .from('user_study_plans')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        selectProgressRowsGraceful(supabase, user.id),
        loadLivePlannerSignals(user.id, now),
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
    let progressRows = loadedProgressRows as UserMicroThemeProgressRow[];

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
      sundayAutopsy: signals.sundayAutopsy,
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

    // Auto-Trigger A via Check-In: if a subject was newly marked completed/revised, seed its Tier-1 topics into the +3d Revision Queue
    if (checkinResult.intent === 'subject_completed') {
      const upgradedSubjects = CANONICAL_SUBJECTS.map((s) => s.slug).filter(
        (slug) => {
          const prev = currentPlan.subject_baselines[slug] ?? 'not_started';
          const next = nextPlan.subject_baselines[slug] ?? 'not_started';
          return (
            prev !== next && (next === 'revised_once' || next === 'strong')
          );
        }
      );

      if (upgradedSubjects.length > 0) {
        const progBySlug = new Map<string, RevisionProgressRow>();
        for (const r of progressRows) {
          progBySlug.set(r.micro_theme_id, r as RevisionProgressRow);
        }
        const batchToQueue: RevisionProgressRow[] = [];
        for (const subjSlug of upgradedSubjects) {
          const tier1ForSubj = CANONICAL_MICRO_THEMES.filter(
            (m) => m.subjectSlug === subjSlug && m.priority_tier === 'high'
          ).slice(0, 4);
          for (const mt of tier1ForSubj) {
            const existing = progBySlug.get(mt.slug) ?? null;
            if (!existing?.next_review_at) {
              const queued = buildCompletedTopicRevisionUpdate({
                userId: user.id,
                microThemeSlug: mt.slug,
                existing,
                now,
              });
              batchToQueue.push(queued);
              progBySlug.set(mt.slug, queued);
            }
          }
        }
        if (batchToQueue.length > 0) {
          await upsertProgressRowsGraceful(supabase, user.id, batchToQueue);
          progressRows = Array.from(
            progBySlug.values()
          ) as UserMicroThemeProgressRow[];
        }
      }
    }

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
      sundayAutopsy: signals.sundayAutopsy,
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
