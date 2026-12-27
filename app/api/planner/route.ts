import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  CANONICAL_MICRO_THEME_BY_SLUG,
  CANONICAL_MICRO_THEMES,
  DEFAULT_TARGET_EXAM_DATE,
  getTodayISTDateString,
  isSameISTDay,
  type SubjectBaselineLevel,
  type TodayOverride,
  type UserMicroThemeProgressRow,
  type UserStudyPlan,
} from '@/lib/plannerEngine';
import {
  hydratePlannerDashboardServer,
  loadLivePlannerSignals,
} from '@/lib/plannerServer';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

const SubjectBaselineEnum = z.enum([
  'not_started',
  'basic_done',
  'revised_once',
  'strong',
]);

const MockScoreBandEnum = z.enum([
  'not_taken',
  'below_70',
  '70_to_85',
  '85_to_100',
  'above_100',
]);

const ConsolidationDaySchema = z.union([
  z.literal(-1),
  z.literal(0),
  z.literal(6),
]);

const EnergyModeEnum = z.enum([
  'warmup',
  'light',
  'normal',
  'deep',
  'revision_only',
]);

const SavePlanSchema = z.object({
  target_exam_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Target exam date must be YYYY-MM-DD')
    .default(DEFAULT_TARGET_EXAM_DATE),
  daily_hours: z.union([z.literal(2), z.literal(4), z.literal(6)]),
  attempt_stage: z.enum([
    'first_attempt',
    'repeater',
    'restarting_after_gap',
  ]),
  subject_baselines: z.record(z.string(), SubjectBaselineEnum),
  focus_leaks: z.array(z.string().trim().min(1).max(64)).max(12).default([]),
  csat_shield_enabled: z.boolean().default(false),
  mock_score_band: MockScoreBandEnum.default('not_taken'),
  consolidation_day: ConsolidationDaySchema.default(0),
  checked_micro_theme_slugs: z
    .array(z.string().trim().min(1))
    .max(300)
    .optional(),
});

const PatchPlannerSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('toggle_slot_done'),
    slot_id: z.string().trim().min(1).max(160),
    micro_theme_slug: z.string().trim().min(1).max(120).nullable().optional(),
    done: z.boolean(),
    slots_planned: z.number().int().min(0).max(10).optional(),
    energy_mode: EnergyModeEnum.optional(),
  }),
  z.object({
    action: z.literal('mark_studied'),
    microThemeSlug: z.string().trim().min(1).max(120),
    slotsPlanned: z.number().int().min(0).max(10).optional(),
    slotsCompleted: z.number().int().min(0).max(10).optional(),
    energyMode: EnergyModeEnum.optional(),
  }),
  z.object({
    action: z.literal('set_today_energy'),
    energy_mode: EnergyModeEnum,
    hours_override: z.number().min(0.75).max(8).optional(),
  }),
  z.object({
    action: z.literal('acknowledge_gap'),
    preset: z.enum(['warmup', 'normal', 'catchup']),
  }),
  z.object({
    action: z.literal('close_day'),
    outcome: z.enum(['done', 'partial', 'skipped']),
    carried_forward_slugs: z
      .array(z.string().trim().min(1).max(120))
      .max(10)
      .default([]),
    slots_planned: z.number().int().min(0).max(10).optional(),
    slots_completed: z.number().int().min(0).max(10).optional(),
    energy_mode: EnergyModeEnum.optional(),
  }),
  z.object({
    action: z.literal('smart_rebalance'),
  }),
  z.object({
    action: z.literal('rebalance'),
  }),
  z.object({
    action: z.literal('clear_today_override'),
  }),
]);

export async function GET() {
  try {
    const { user, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json(
        { authenticated: false, hasPlan: false, dashboard: null },
        { status: 200 }
      );
    }

    // Read stored user_study_plans BEFORE any write so last_active_at drives gap detection accurately
    const [planRes, progressRes] = await Promise.all([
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
    ]);

    if (planRes.error) {
      if (
        planRes.error.code === '42P01' ||
        planRes.error.message.includes('user_study_plans')
      ) {
        return NextResponse.json(
          {
            authenticated: true,
            hasPlan: false,
            migrationRequired: true,
            dashboard: null,
          },
          { status: 200 }
        );
      }
      return NextResponse.json(
        { error: `Failed to load study plan: ${planRes.error.message}` },
        { status: 500 }
      );
    }

    if (!planRes.data) {
      const signals = await loadLivePlannerSignals(user.id);
      return NextResponse.json(
        {
          authenticated: true,
          hasPlan: false,
          dashboard: null,
          dueVaultCount: signals.dueVaultCount,
          totalVaultCount: signals.totalVaultCount,
        },
        { status: 200 }
      );
    }

    const plan = planRes.data as UserStudyPlan;
    const progressRows = (progressRes.data ?? []) as UserMicroThemeProgressRow[];

    const dashboard = await hydratePlannerDashboardServer({
      supabase,
      userId: user.id,
      plan,
      progressRows,
    });

    return NextResponse.json({
      authenticated: true,
      hasPlan: true,
      dashboard,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to hydrate planner.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { user, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json(
        { code: 'AUTH_REQUIRED', error: 'Sign in required to save your plan.' },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = SavePlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid planner survey payload.',
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const nowIso = new Date().toISOString();

    let savedPlanRes = await supabase
      .from('user_study_plans')
      .upsert(
        {
          user_id: user.id,
          target_exam_date: input.target_exam_date,
          daily_hours: input.daily_hours,
          attempt_stage: input.attempt_stage,
          subject_baselines: input.subject_baselines,
          focus_leaks: input.focus_leaks,
          csat_shield_enabled: input.csat_shield_enabled,
          mock_score_band: input.mock_score_band,
          consolidation_day: input.consolidation_day,
          last_active_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    // Graceful fallback if migration 04 columns aren't applied yet
    if (savedPlanRes.error && savedPlanRes.error.code === '42703') {
      savedPlanRes = await supabase
        .from('user_study_plans')
        .upsert(
          {
            user_id: user.id,
            target_exam_date: input.target_exam_date,
            daily_hours: input.daily_hours,
            attempt_stage: input.attempt_stage,
            subject_baselines: input.subject_baselines,
            focus_leaks: input.focus_leaks,
            csat_shield_enabled: input.csat_shield_enabled,
            updated_at: nowIso,
          },
          { onConflict: 'user_id' }
        )
        .select('*')
        .single();
    }

    if (savedPlanRes.error || !savedPlanRes.data) {
      return NextResponse.json(
        {
          error:
            savedPlanRes.error?.message ??
            'Could not save your study plan. Ensure planner SQL migration is applied.',
        },
        { status: 500 }
      );
    }

    // Load existing micro-theme progress so we never downgrade already `pyq_verified` items
    const { data: existingProg } = await supabase
      .from('user_micro_theme_progress')
      .select('micro_theme_id, status, last_studied_at, next_review_at')
      .eq('user_id', user.id);

    const existingMap = new Map<
      string,
      {
        status: string;
        last_studied_at: string | null;
        next_review_at: string | null;
      }
    >();
    for (const row of (existingProg ?? []) as Array<{
      micro_theme_id: string;
      status: string;
      last_studied_at: string | null;
      next_review_at: string | null;
    }>) {
      existingMap.set(row.micro_theme_id, row);
    }

    const checkedSet = new Set(input.checked_micro_theme_slugs ?? []);
    const reviewIn7Days = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const rowsToUpsert: Array<{
      user_id: string;
      micro_theme_id: string;
      status:
        | 'not_started'
        | 'in_progress'
        | 'self_reported_done'
        | 'pyq_verified';
      effort_remaining_pct: number;
      last_studied_at: string | null;
      next_review_at: string | null;
    }> = [];

    for (const mt of CANONICAL_MICRO_THEMES) {
      const prev = existingMap.get(mt.slug);
      if (prev?.status === 'pyq_verified') {
        continue;
      }

      const subjectLevel: SubjectBaselineLevel =
        input.subject_baselines[mt.subjectSlug] ?? 'not_started';

      if (checkedSet.has(mt.slug)) {
        rowsToUpsert.push({
          user_id: user.id,
          micro_theme_id: mt.slug,
          status: 'self_reported_done',
          effort_remaining_pct: 25,
          last_studied_at: prev?.last_studied_at ?? nowIso,
          next_review_at: prev?.next_review_at ?? reviewIn7Days,
        });
      } else if (!prev) {
        const initialStatus =
          subjectLevel === 'strong' || subjectLevel === 'revised_once'
            ? 'self_reported_done'
            : subjectLevel === 'basic_done'
              ? 'in_progress'
              : 'not_started';
        const initialEffort =
          subjectLevel === 'strong'
            ? 20
            : subjectLevel === 'revised_once'
              ? 35
              : subjectLevel === 'basic_done'
                ? 65
                : 100;
        rowsToUpsert.push({
          user_id: user.id,
          micro_theme_id: mt.slug,
          status: initialStatus,
          effort_remaining_pct: initialEffort,
          last_studied_at: null,
          next_review_at: null,
        });
      }
    }

    for (let i = 0; i < rowsToUpsert.length; i += 100) {
      await supabase
        .from('user_micro_theme_progress')
        .upsert(rowsToUpsert.slice(i, i + 100), {
          onConflict: 'user_id,micro_theme_id',
        });
    }

    const { data: progressData } = await supabase
      .from('user_micro_theme_progress')
      .select(
        'micro_theme_id, status, effort_remaining_pct, last_studied_at, next_review_at, updated_at'
      )
      .eq('user_id', user.id);

    const savedPlan: UserStudyPlan = {
      ...(savedPlanRes.data as UserStudyPlan),
      mock_score_band:
        (savedPlanRes.data as UserStudyPlan).mock_score_band ??
        input.mock_score_band,
      consolidation_day:
        (savedPlanRes.data as UserStudyPlan).consolidation_day ??
        input.consolidation_day,
    };

    const dashboard = await hydratePlannerDashboardServer({
      supabase,
      userId: user.id,
      plan: savedPlan,
      progressRows: (progressData ?? []) as UserMicroThemeProgressRow[],
    });

    return NextResponse.json({
      saved: true,
      dashboard,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save study plan.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json(
        { code: 'AUTH_REQUIRED', error: 'Sign in required.' },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = PatchPlannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid planner patch payload.',
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const todayIST = getTodayISTDateString(now);

    if (parsed.data.action === 'toggle_slot_done') {
      const { slot_id, micro_theme_slug, done } = parsed.data;

      const { data: currentPlanRow } = await supabase
        .from('user_study_plans')
        .select('today_override')
        .eq('user_id', user.id)
        .maybeSingle();

      const rawExisting = (currentPlanRow?.today_override ??
        null) as TodayOverride | null;
      const baseOverride: TodayOverride =
        rawExisting && rawExisting.date === todayIST
          ? { ...rawExisting }
          : { date: todayIST };

      const existingIds = Array.isArray(baseOverride.completed_slot_ids)
        ? baseOverride.completed_slot_ids.filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          )
        : [];

      const nextCompletedIds = done
        ? Array.from(new Set([...existingIds, slot_id]))
        : existingIds.filter((id) => id !== slot_id);

      const mergedOverride: TodayOverride = {
        ...baseOverride,
        date: todayIST,
        completed_slot_ids: nextCompletedIds,
      };

      const { error: planErr } = await supabase
        .from('user_study_plans')
        .update({
          today_override: mergedOverride,
          last_active_at: nowIso,
        })
        .eq('user_id', user.id);

      if (planErr) {
        return NextResponse.json(
          { error: `Failed to update slot status: ${planErr.message}` },
          { status: 500 }
        );
      }

      // Sync linked micro-theme progress when applicable
      if (
        micro_theme_slug &&
        CANONICAL_MICRO_THEME_BY_SLUG.has(micro_theme_slug)
      ) {
        const { data: existingProg } = await supabase
          .from('user_micro_theme_progress')
          .select('status, last_studied_at')
          .eq('user_id', user.id)
          .eq('micro_theme_id', micro_theme_slug)
          .maybeSingle();

        if (done) {
          const nextStatus =
            existingProg?.status === 'pyq_verified'
              ? 'pyq_verified'
              : 'self_reported_done';
          const nextReviewAt = new Date(
            now.getTime() + 7 * 24 * 60 * 60 * 1000
          ).toISOString();

          await supabase.from('user_micro_theme_progress').upsert(
            {
              user_id: user.id,
              micro_theme_id: micro_theme_slug,
              status: nextStatus,
              effort_remaining_pct: nextStatus === 'pyq_verified' ? 0 : 25,
              last_studied_at: nowIso,
              next_review_at: nextReviewAt,
            },
            { onConflict: 'user_id,micro_theme_id' }
          );
        } else if (
          existingProg &&
          isSameISTDay(existingProg.last_studied_at, now)
        ) {
          await supabase
            .from('user_micro_theme_progress')
            .update({ last_studied_at: null })
            .eq('user_id', user.id)
            .eq('micro_theme_id', micro_theme_slug);
        }
      }

      // Sync today's daily planner log `slots_completed`
      const { data: existingLog } = await supabase
        .from('user_daily_planner_logs')
        .select('slots_completed, slots_planned, energy_mode, outcome')
        .eq('user_id', user.id)
        .eq('log_date', todayIST)
        .maybeSingle();

      const nextPlanned =
        typeof parsed.data.slots_planned === 'number' &&
        parsed.data.slots_planned > 0
          ? parsed.data.slots_planned
          : typeof existingLog?.slots_planned === 'number' &&
              existingLog.slots_planned > 0
            ? existingLog.slots_planned
            : Math.max(3, nextCompletedIds.length);

      const nextOutcome =
        !done && existingLog?.outcome === 'done'
          ? 'in_progress'
          : (existingLog?.outcome ?? 'in_progress');

      await supabase.from('user_daily_planner_logs').upsert(
        {
          user_id: user.id,
          log_date: todayIST,
          energy_mode:
            parsed.data.energy_mode ??
            baseOverride.energy_mode ??
            existingLog?.energy_mode ??
            'normal',
          slots_planned: nextPlanned,
          slots_completed: nextCompletedIds.length,
          outcome: nextOutcome,
        },
        { onConflict: 'user_id,log_date' }
      );
    } else if (parsed.data.action === 'mark_studied') {
      const slug = parsed.data.microThemeSlug;
      if (!CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) {
        return NextResponse.json(
          { error: `Unknown micro-theme slug "${slug}".` },
          { status: 400 }
        );
      }

      const { data: existing } = await supabase
        .from('user_micro_theme_progress')
        .select('status')
        .eq('user_id', user.id)
        .eq('micro_theme_id', slug)
        .maybeSingle();

      const nextStatus =
        existing?.status === 'pyq_verified'
          ? 'pyq_verified'
          : 'self_reported_done';
      const nextReviewAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString();

      const { error: upsertErr } = await supabase
        .from('user_micro_theme_progress')
        .upsert(
          {
            user_id: user.id,
            micro_theme_id: slug,
            status: nextStatus,
            effort_remaining_pct: nextStatus === 'pyq_verified' ? 0 : 25,
            last_studied_at: nowIso,
            next_review_at: nextReviewAt,
          },
          { onConflict: 'user_id,micro_theme_id' }
        );

      if (upsertErr) {
        return NextResponse.json(
          { error: `Failed to mark studied: ${upsertErr.message}` },
          { status: 500 }
        );
      }

      // Touch last_active_at and upsert today's daily log
      await supabase
        .from('user_study_plans')
        .update({ last_active_at: nowIso })
        .eq('user_id', user.id);

      const { data: existingLog } = await supabase
        .from('user_daily_planner_logs')
        .select('slots_completed, slots_planned, energy_mode, outcome')
        .eq('user_id', user.id)
        .eq('log_date', todayIST)
        .maybeSingle();

      const prevCompleted =
        typeof existingLog?.slots_completed === 'number'
          ? existingLog.slots_completed
          : 0;
      const nextCompleted =
        typeof parsed.data.slotsCompleted === 'number'
          ? Math.max(prevCompleted + 1, parsed.data.slotsCompleted)
          : prevCompleted + 1;
      const nextPlanned =
        typeof parsed.data.slotsPlanned === 'number'
          ? parsed.data.slotsPlanned
          : typeof existingLog?.slots_planned === 'number' &&
              existingLog.slots_planned > 0
            ? existingLog.slots_planned
            : Math.max(3, nextCompleted);

      await supabase.from('user_daily_planner_logs').upsert(
        {
          user_id: user.id,
          log_date: todayIST,
          energy_mode:
            parsed.data.energyMode ?? existingLog?.energy_mode ?? 'normal',
          slots_planned: nextPlanned,
          slots_completed: nextCompleted,
          outcome: existingLog?.outcome ?? 'in_progress',
        },
        { onConflict: 'user_id,log_date' }
      );
    } else if (parsed.data.action === 'set_today_energy') {
      const { data: existingPlan } = await supabase
        .from('user_study_plans')
        .select('today_override')
        .eq('user_id', user.id)
        .maybeSingle();
      const prevOverride = (existingPlan?.today_override ??
        null) as TodayOverride | null;
      const preservedCompleted =
        prevOverride &&
        prevOverride.date === todayIST &&
        Array.isArray(prevOverride.completed_slot_ids) &&
        prevOverride.completed_slot_ids.length > 0
          ? prevOverride.completed_slot_ids
          : undefined;

      const override: TodayOverride = {
        date: todayIST,
        energy_mode: parsed.data.energy_mode,
        ...(parsed.data.hours_override !== undefined
          ? { hours_override: parsed.data.hours_override }
          : {}),
        ...(preservedCompleted ? { completed_slot_ids: preservedCompleted } : {}),
      };
      const { error: updateErr } = await supabase
        .from('user_study_plans')
        .update({
          today_override: override,
          last_active_at: nowIso,
        })
        .eq('user_id', user.id);

      if (updateErr) {
        return NextResponse.json(
          { error: `Failed to switch energy mode: ${updateErr.message}` },
          { status: 500 }
        );
      }
    } else if (parsed.data.action === 'acknowledge_gap') {
      const { data: existingPlan } = await supabase
        .from('user_study_plans')
        .select('today_override')
        .eq('user_id', user.id)
        .maybeSingle();
      const prevOverride = (existingPlan?.today_override ??
        null) as TodayOverride | null;
      const preservedCompleted =
        prevOverride &&
        prevOverride.date === todayIST &&
        Array.isArray(prevOverride.completed_slot_ids) &&
        prevOverride.completed_slot_ids.length > 0
          ? prevOverride.completed_slot_ids
          : undefined;

      const preset = parsed.data.preset;
      const override: TodayOverride =
        preset === 'warmup'
          ? {
              date: todayIST,
              energy_mode: 'warmup',
              hours_override: 1,
              mentor_note: 'Gentle 60-min momentum restart after gap.',
              ...(preservedCompleted
                ? { completed_slot_ids: preservedCompleted }
                : {}),
            }
          : preset === 'catchup'
            ? {
                date: todayIST,
                energy_mode: 'deep',
                mentor_note:
                  'Focused Tier-1 catch-up sprint — zero Tier-3 clutter.',
                ...(preservedCompleted
                  ? { completed_slot_ids: preservedCompleted }
                  : {}),
              }
            : {
                date: todayIST,
                energy_mode: 'normal',
                mentor_note:
                  'Normal balanced rhythm — missed days silently absorbed.',
                ...(preservedCompleted
                  ? { completed_slot_ids: preservedCompleted }
                  : {}),
              };

      const updatePayload: Record<string, unknown> = {
        today_override: override,
        last_active_at: nowIso,
      };
      if (preset === 'normal' || preset === 'catchup') {
        updatePayload.last_rebalanced_at = nowIso;
      }

      const { error: gapErr } = await supabase
        .from('user_study_plans')
        .update(updatePayload)
        .eq('user_id', user.id);

      if (gapErr) {
        return NextResponse.json(
          { error: `Failed to acknowledge gap: ${gapErr.message}` },
          { status: 500 }
        );
      }
    } else if (parsed.data.action === 'close_day') {
      const cleanCarried =
        parsed.data.outcome === 'partial'
          ? parsed.data.carried_forward_slugs.filter((s) =>
              CANONICAL_MICRO_THEME_BY_SLUG.has(s)
            )
          : [];

      const { error: logErr } = await supabase
        .from('user_daily_planner_logs')
        .upsert(
          {
            user_id: user.id,
            log_date: todayIST,
            energy_mode: parsed.data.energy_mode ?? 'normal',
            slots_planned: parsed.data.slots_planned ?? 4,
            slots_completed:
              parsed.data.outcome === 'done'
                ? (parsed.data.slots_planned ??
                  parsed.data.slots_completed ??
                  4)
                : (parsed.data.slots_completed ?? 0),
            outcome: parsed.data.outcome,
            carried_forward_slugs: cleanCarried,
          },
          { onConflict: 'user_id,log_date' }
        );

      if (logErr) {
        return NextResponse.json(
          { error: `Failed to save day closure: ${logErr.message}` },
          { status: 500 }
        );
      }

      const planTouch: Record<string, unknown> = { last_active_at: nowIso };
      if (parsed.data.outcome === 'skipped') {
        planTouch.last_rebalanced_at = nowIso;
      }
      await supabase
        .from('user_study_plans')
        .update(planTouch)
        .eq('user_id', user.id);
    } else if (
      parsed.data.action === 'smart_rebalance' ||
      parsed.data.action === 'rebalance'
    ) {
      const { error: rebErr } = await supabase
        .from('user_study_plans')
        .update({ last_rebalanced_at: nowIso, last_active_at: nowIso })
        .eq('user_id', user.id);

      if (rebErr) {
        return NextResponse.json(
          { error: `Failed to rebalance plan: ${rebErr.message}` },
          { status: 500 }
        );
      }
    } else if (parsed.data.action === 'clear_today_override') {
      const { data: existingPlan } = await supabase
        .from('user_study_plans')
        .select('today_override')
        .eq('user_id', user.id)
        .maybeSingle();
      const prevOverride = (existingPlan?.today_override ??
        null) as TodayOverride | null;
      const preservedCompleted =
        prevOverride &&
        prevOverride.date === todayIST &&
        Array.isArray(prevOverride.completed_slot_ids) &&
        prevOverride.completed_slot_ids.length > 0
          ? prevOverride.completed_slot_ids
          : null;

      const nextOverride: TodayOverride | null = preservedCompleted
        ? { date: todayIST, completed_slot_ids: preservedCompleted }
        : null;

      const { error: clearErr } = await supabase
        .from('user_study_plans')
        .update({ today_override: nextOverride, last_active_at: nowIso })
        .eq('user_id', user.id);

      if (clearErr) {
        return NextResponse.json(
          { error: `Failed to reset today override: ${clearErr.message}` },
          { status: 500 }
        );
      }
    }

    const [planRes, progressRes] = await Promise.all([
      supabase
        .from('user_study_plans')
        .select('*')
        .eq('user_id', user.id)
        .single(),
      supabase
        .from('user_micro_theme_progress')
        .select(
          'micro_theme_id, status, effort_remaining_pct, last_studied_at, next_review_at, updated_at'
        )
        .eq('user_id', user.id),
    ]);

    if (planRes.error || !planRes.data) {
      return NextResponse.json(
        { error: 'Study plan not found. Please complete the baseline survey.' },
        { status: 404 }
      );
    }

    const dashboard = await hydratePlannerDashboardServer({
      supabase,
      userId: user.id,
      plan: planRes.data as UserStudyPlan,
      progressRows: (progressRes.data ?? []) as UserMicroThemeProgressRow[],
      now,
    });

    return NextResponse.json({ ok: true, dashboard });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to update planner.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
