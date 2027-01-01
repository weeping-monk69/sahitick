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
  getCachedPlannerCatalog,
  hydratePlannerDashboardServer,
  loadPlannerFullStateServer,
} from '@/lib/plannerServer';
import {
  buildCompletedTopicRevisionUpdate,
  buildManualFlagRevisionUpdate,
  buildWrongLeakRevisionUpdate,
  resolveMicroThemeSlugForQuestion,
  selectProgressRowsGraceful,
  upsertProgressRowsGraceful,
  type RevisionProgressRow,
} from '@/lib/revisionEngine';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

function jsonWithServerTiming<T>(
  payload: T,
  startedAtMs: number,
  status = 200
): NextResponse<T> {
  const durMs = Math.max(0.1, performance.now() - startedAtMs).toFixed(1);
  return NextResponse.json(payload, {
    status,
    headers: {
      'Server-Timing': `planner;dur=${durMs}`,
    },
  });
}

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

const PracticeOutcomeItemSchema = z.object({
  micro_theme_id: z.string().trim().max(160).nullable().optional(),
  micro_theme_slug: z.string().trim().max(120).nullable().optional(),
  topic: z.string().trim().max(200).nullable().optional(),
  concept_cluster: z.string().trim().max(200).nullable().optional(),
  subject: z.string().trim().max(120).nullable().optional(),
  attempted: z.number().int().min(0).max(500),
  correct: z.number().int().min(0).max(500),
  wrong: z.number().int().min(0).max(500),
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
    action: z.literal('mark_revised'),
    micro_theme_slug: z.string().trim().min(1).max(120),
    accuracy_pct: z.number().min(0).max(100).nullable().optional(),
  }),
  z.object({
    action: z.literal('flag_recall'),
    micro_theme_slug: z.string().trim().min(1).max(120),
  }),
  z.object({
    action: z.literal('record_practice_outcomes'),
    source_context: z
      .enum(['QUIZ', 'MICRO_THEME', 'MAPPING'])
      .default('QUIZ'),
    outcomes: z.array(PracticeOutcomeItemSchema).min(1).max(250),
    include_dashboard: z.boolean().optional(),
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
  const t0 = performance.now();
  try {
    const { user, supabase } = await getServerAuthContext({
      skipProfile: true,
    });
    if (!user || !supabase) {
      return jsonWithServerTiming(
        {
          authenticated: false,
          userId: null,
          hasPlan: false,
          dashboard: null,
        },
        t0,
        200
      );
    }

    const result = await loadPlannerFullStateServer({
      supabase,
      userId: user.id,
    });

    if (result.kind === 'migration_required') {
      return jsonWithServerTiming(
        {
          authenticated: true,
          userId: user.id,
          hasPlan: false,
          migrationRequired: true,
          dashboard: null,
        },
        t0,
        200
      );
    }

    if (result.kind === 'plan_error') {
      return jsonWithServerTiming(
        { error: `Failed to load study plan: ${result.message}` },
        t0,
        500
      );
    }

    if (result.kind === 'no_plan') {
      return jsonWithServerTiming(
        {
          authenticated: true,
          userId: user.id,
          hasPlan: false,
          dashboard: null,
          dueVaultCount: result.dueVaultCount,
          totalVaultCount: result.totalVaultCount,
        },
        t0,
        200
      );
    }

    return jsonWithServerTiming(
      {
        authenticated: true,
        userId: user.id,
        hasPlan: true,
        dashboard: result.dashboard,
      },
      t0,
      200
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to hydrate planner.';
    return jsonWithServerTiming({ error: message }, t0, 500);
  }
}

export async function POST(request: Request) {
  const t0 = performance.now();
  try {
    const { user, supabase } = await getServerAuthContext({
      skipProfile: true,
    });
    if (!user || !supabase) {
      return jsonWithServerTiming(
        { code: 'AUTH_REQUIRED', error: 'Sign in required to save your plan.' },
        t0,
        401
      );
    }

    const body: unknown = await request.json();
    const parsed = SavePlanSchema.safeParse(body);
    if (!parsed.success) {
      return jsonWithServerTiming(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid planner survey payload.',
        },
        t0,
        400
      );
    }

    const input = parsed.data;
    const now = new Date();
    const nowIso = now.toISOString();

    const [initialPlanRes, existingProg] = await Promise.all([
      supabase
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
        .single(),
      selectProgressRowsGraceful(supabase, user.id),
    ]);

    let savedPlanRes = initialPlanRes;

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
      return jsonWithServerTiming(
        {
          error:
            savedPlanRes.error?.message ??
            'Could not save your study plan. Ensure planner SQL migration is applied.',
        },
        t0,
        500
      );
    }

    const existingMap = new Map<string, RevisionProgressRow>();
    for (const row of existingProg) {
      existingMap.set(row.micro_theme_id, row);
    }

    const checkedSet = new Set(input.checked_micro_theme_slugs ?? []);
    const rowsToUpsert: RevisionProgressRow[] = [];

    for (const mt of CANONICAL_MICRO_THEMES) {
      const prev = existingMap.get(mt.slug);
      if (prev?.status === 'pyq_verified') {
        continue;
      }

      const subjectLevel: SubjectBaselineLevel =
        input.subject_baselines[mt.subjectSlug] ?? 'not_started';

      if (checkedSet.has(mt.slug)) {
        const completedRow = prev?.next_review_at
          ? {
              ...prev,
              micro_theme_id: mt.slug,
              status: 'self_reported_done' as const,
              effort_remaining_pct: 25,
              last_studied_at: prev.last_studied_at ?? nowIso,
              last_revised_at:
                prev.last_revised_at ?? prev.last_studied_at ?? nowIso,
              updated_at: nowIso,
            }
          : buildCompletedTopicRevisionUpdate({
              userId: user.id,
              microThemeSlug: mt.slug,
              existing: prev ?? null,
              now,
            });
        rowsToUpsert.push(completedRow);
        existingMap.set(mt.slug, completedRow);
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
        const seedRow: RevisionProgressRow = {
          user_id: user.id,
          micro_theme_id: mt.slug,
          status: initialStatus,
          effort_remaining_pct: initialEffort,
          last_studied_at: null,
          last_revised_at: null,
          next_review_at: null,
          revision_stage: 0,
          decay_flagged_at: null,
          revision_trigger: null,
          revision_count: 0,
          updated_at: nowIso,
        };
        rowsToUpsert.push(seedRow);
        existingMap.set(mt.slug, seedRow);
      }
    }

    // Single batched upsert across all 242 micro-themes (eliminates sequential N+1 chunk loops & re-select)
    if (rowsToUpsert.length > 0) {
      await upsertProgressRowsGraceful(supabase, user.id, rowsToUpsert);
    }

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
      progressRows: Array.from(
        existingMap.values()
      ) as UserMicroThemeProgressRow[],
      now,
    });

    return jsonWithServerTiming(
      {
        saved: true,
        userId: user.id,
        dashboard,
      },
      t0,
      200
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save study plan.';
    return jsonWithServerTiming({ error: message }, t0, 500);
  }
}

export async function PATCH(request: Request) {
  const t0 = performance.now();
  try {
    const { user, supabase } = await getServerAuthContext({
      skipProfile: true,
    });
    if (!user || !supabase) {
      return jsonWithServerTiming(
        { code: 'AUTH_REQUIRED', error: 'Sign in required.' },
        t0,
        401
      );
    }

    const body: unknown = await request.json();
    const parsed = PatchPlannerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonWithServerTiming(
        {
          error:
            parsed.error.issues[0]?.message ?? 'Invalid planner patch payload.',
        },
        t0,
        400
      );
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const todayIST = getTodayISTDateString(now);

    // Fast-path: asynchronous practice/quiz revision queue hook (`record_practice_outcomes`)
    if (parsed.data.action === 'record_practice_outcomes') {
      const { source_context, outcomes, include_dashboard } = parsed.data;
      const [existingRows, catalog] = await Promise.all([
        selectProgressRowsGraceful(supabase, user.id),
        getCachedPlannerCatalog(),
      ]);

      const existingMap = new Map<string, RevisionProgressRow>();
      for (const r of existingRows) {
        existingMap.set(r.micro_theme_id, r);
      }

      const aggregated = new Map<
        string,
        { attempted: number; correct: number; wrong: number }
      >();

      for (const item of outcomes) {
        const slug = resolveMicroThemeSlugForQuestion({
          microThemeId: item.micro_theme_id ?? null,
          microThemeSlug: item.micro_theme_slug ?? null,
          topic: item.topic ?? null,
          conceptCluster: item.concept_cluster ?? null,
          subject: item.subject ?? null,
          mtIdToSlug: catalog.mtIdToSlug,
        });
        if (!slug || !CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) continue;

        const cur = aggregated.get(slug) ?? {
          attempted: 0,
          correct: 0,
          wrong: 0,
        };
        cur.attempted += item.attempted;
        cur.correct += item.correct;
        cur.wrong += item.wrong;
        aggregated.set(slug, cur);
      }

      const rowsToUpsert: RevisionProgressRow[] = [];

      for (const [slug, stats] of Array.from(aggregated.entries())) {
        if (stats.attempted <= 0 && stats.wrong <= 0) continue;
        const existing = existingMap.get(slug) ?? null;
        const accuracyPct =
          stats.attempted > 0
            ? Math.round((stats.correct / stats.attempted) * 1000) / 10
            : 0;

        // Auto-Trigger B: Wrong Question / Trap Leak
        // - In QUIZ or MAPPING: any wrong answer triggers urgent recall (+1d, or Due Today if >=2 wrong in session)
        // - In MICRO_THEME drill: >=2 wrong OR accuracy < 70% triggers urgent recall
        const shouldDemoteForLeak =
          source_context === 'QUIZ' || source_context === 'MAPPING'
            ? stats.wrong >= 1
            : stats.wrong >= 2 || (stats.wrong >= 1 && accuracyPct < 70);

        if (shouldDemoteForLeak) {
          const updated = buildWrongLeakRevisionUpdate({
            userId: user.id,
            microThemeSlug: slug,
            existing,
            wrongCountInSession: Math.max(1, stats.wrong),
            source: 'quiz_leak',
            now,
          });
          rowsToUpsert.push(updated);
          existingMap.set(slug, updated);
        } else if (stats.attempted >= 1 && accuracyPct >= 70) {
          // Auto-Trigger A: Completed practice drill with >= 70% accuracy (+3d, or +7d if >= 85%, or next stage)
          const updated = buildCompletedTopicRevisionUpdate({
            userId: user.id,
            microThemeSlug: slug,
            existing,
            accuracyPct,
            attemptedCount: stats.attempted,
            now,
          });
          rowsToUpsert.push(updated);
          existingMap.set(slug, updated);
        }
      }

      if (rowsToUpsert.length > 0) {
        await upsertProgressRowsGraceful(supabase, user.id, rowsToUpsert);
      }

      if (!include_dashboard) {
        return jsonWithServerTiming(
          {
            ok: true,
            updatedCount: rowsToUpsert.length,
          },
          t0,
          200
        );
      }

      const full = await loadPlannerFullStateServer({
        supabase,
        userId: user.id,
        progressOverride: Array.from(
          existingMap.values()
        ) as UserMicroThemeProgressRow[],
        now,
      });

      return jsonWithServerTiming(
        {
          ok: true,
          updatedCount: rowsToUpsert.length,
          dashboard: full.kind === 'ready' ? full.dashboard : null,
        },
        t0,
        200
      );
    }

    // Load current plan + progress in ONE parallel fetch for all interactive planner actions
    const [planRes, existingProg] = await Promise.all([
      supabase
        .from('user_study_plans')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle(),
      selectProgressRowsGraceful(supabase, user.id),
    ]);

    if (planRes.error || !planRes.data) {
      return jsonWithServerTiming(
        {
          error:
            'Study plan not found. Please complete the baseline survey.',
        },
        t0,
        404
      );
    }

    let currentPlan = planRes.data as UserStudyPlan;
    const progressMap = new Map<string, RevisionProgressRow>();
    for (const row of existingProg) {
      progressMap.set(row.micro_theme_id, row);
    }

    if (parsed.data.action === 'toggle_slot_done') {
      const { slot_id, micro_theme_slug, done } = parsed.data;

      const rawExisting = (currentPlan.today_override ??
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

      const writePromises: Array<Promise<unknown>> = [];

      writePromises.push(
        Promise.resolve(
          supabase
            .from('user_study_plans')
            .update({
              today_override: mergedOverride,
              last_active_at: nowIso,
            })
            .eq('user_id', user.id)
        )
      );

      currentPlan = {
        ...currentPlan,
        today_override: mergedOverride,
        last_active_at: nowIso,
      };

      if (
        micro_theme_slug &&
        CANONICAL_MICRO_THEME_BY_SLUG.has(micro_theme_slug)
      ) {
        const existingRow = progressMap.get(micro_theme_slug) ?? null;
        if (done) {
          const updatedRow = buildCompletedTopicRevisionUpdate({
            userId: user.id,
            microThemeSlug: micro_theme_slug,
            existing: existingRow,
            now,
          });
          progressMap.set(micro_theme_slug, updatedRow);
          writePromises.push(
            upsertProgressRowsGraceful(supabase, user.id, [updatedRow])
          );
        } else if (
          existingRow &&
          isSameISTDay(existingRow.last_studied_at, now)
        ) {
          const revertedRow: RevisionProgressRow = {
            ...existingRow,
            last_studied_at: null,
            updated_at: nowIso,
          };
          progressMap.set(micro_theme_slug, revertedRow);
          writePromises.push(
            upsertProgressRowsGraceful(supabase, user.id, [revertedRow])
          );
        }
      }

      const nextPlanned =
        typeof parsed.data.slots_planned === 'number' &&
        parsed.data.slots_planned > 0
          ? parsed.data.slots_planned
          : Math.max(3, nextCompletedIds.length);

      writePromises.push(
        Promise.resolve(
          supabase.from('user_daily_planner_logs').upsert(
            {
              user_id: user.id,
              log_date: todayIST,
              energy_mode:
                parsed.data.energy_mode ??
                baseOverride.energy_mode ??
                'normal',
              slots_planned: nextPlanned,
              slots_completed: nextCompletedIds.length,
              outcome: 'in_progress',
            },
            { onConflict: 'user_id,log_date' }
          )
        )
      );

      await Promise.all(writePromises);
    } else if (parsed.data.action === 'mark_studied') {
      const slug = parsed.data.microThemeSlug;
      if (!CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) {
        return jsonWithServerTiming(
          { error: `Unknown micro-theme slug "${slug}".` },
          t0,
          400
        );
      }

      const existingRow = progressMap.get(slug) ?? null;
      const updatedRow = buildCompletedTopicRevisionUpdate({
        userId: user.id,
        microThemeSlug: slug,
        existing: existingRow,
        now,
      });
      progressMap.set(slug, updatedRow);

      const nextCompleted =
        typeof parsed.data.slotsCompleted === 'number'
          ? Math.max(1, parsed.data.slotsCompleted)
          : 1;
      const nextPlanned =
        typeof parsed.data.slotsPlanned === 'number' &&
        parsed.data.slotsPlanned > 0
          ? parsed.data.slotsPlanned
          : Math.max(3, nextCompleted);

      const [upsertRes] = await Promise.all([
        upsertProgressRowsGraceful(supabase, user.id, [updatedRow]),
        supabase
          .from('user_study_plans')
          .update({ last_active_at: nowIso })
          .eq('user_id', user.id),
        supabase.from('user_daily_planner_logs').upsert(
          {
            user_id: user.id,
            log_date: todayIST,
            energy_mode: parsed.data.energyMode ?? 'normal',
            slots_planned: nextPlanned,
            slots_completed: nextCompleted,
            outcome: 'in_progress',
          },
          { onConflict: 'user_id,log_date' }
        ),
      ]);

      if (upsertRes.error) {
        return jsonWithServerTiming(
          { error: `Failed to mark studied: ${upsertRes.error.message}` },
          t0,
          500
        );
      }

      currentPlan = { ...currentPlan, last_active_at: nowIso };
    } else if (parsed.data.action === 'mark_revised') {
      const slug = parsed.data.micro_theme_slug;
      if (!CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) {
        return jsonWithServerTiming(
          { error: `Unknown micro-theme slug "${slug}".` },
          t0,
          400
        );
      }

      const existingRow = progressMap.get(slug) ?? null;
      const updatedRow = buildCompletedTopicRevisionUpdate({
        userId: user.id,
        microThemeSlug: slug,
        existing: existingRow,
        accuracyPct: parsed.data.accuracy_pct ?? null,
        now,
      });
      progressMap.set(slug, updatedRow);

      // Also mark any matching revision-lock / monday-autopsy slot done for today
      const rawExisting = (currentPlan.today_override ??
        null) as TodayOverride | null;
      const baseOverride: TodayOverride =
        rawExisting && rawExisting.date === todayIST
          ? { ...rawExisting }
          : { date: todayIST };
      const prevIds = Array.isArray(baseOverride.completed_slot_ids)
        ? baseOverride.completed_slot_ids
        : [];
      const nextCompletedIds = Array.from(
        new Set([
          ...prevIds,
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
        return jsonWithServerTiming(
          { error: `Failed to mark revised: ${upsertRes.error.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        today_override: mergedOverride,
        last_active_at: nowIso,
      };
    } else if (parsed.data.action === 'flag_recall') {
      const slug = parsed.data.micro_theme_slug;
      if (!CANONICAL_MICRO_THEME_BY_SLUG.has(slug)) {
        return jsonWithServerTiming(
          { error: `Unknown micro-theme slug "${slug}".` },
          t0,
          400
        );
      }

      const existingRow = progressMap.get(slug) ?? null;
      const flaggedRow = buildManualFlagRevisionUpdate({
        userId: user.id,
        microThemeSlug: slug,
        existing: existingRow,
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
        return jsonWithServerTiming(
          { error: `Failed to flag recall: ${upsertRes.error.message}` },
          t0,
          500
        );
      }

      currentPlan = { ...currentPlan, last_active_at: nowIso };
    } else if (parsed.data.action === 'set_today_energy') {
      const prevOverride = (currentPlan.today_override ??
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
        ...(preservedCompleted
          ? { completed_slot_ids: preservedCompleted }
          : {}),
      };
      const { error: updateErr } = await supabase
        .from('user_study_plans')
        .update({
          today_override: override,
          last_active_at: nowIso,
        })
        .eq('user_id', user.id);

      if (updateErr) {
        return jsonWithServerTiming(
          { error: `Failed to switch energy mode: ${updateErr.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        today_override: override,
        last_active_at: nowIso,
      };
    } else if (parsed.data.action === 'acknowledge_gap') {
      const prevOverride = (currentPlan.today_override ??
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
        return jsonWithServerTiming(
          { error: `Failed to acknowledge gap: ${gapErr.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        today_override: override,
        last_active_at: nowIso,
        ...(preset === 'normal' || preset === 'catchup'
          ? { last_rebalanced_at: nowIso }
          : {}),
      };
    } else if (parsed.data.action === 'close_day') {
      const cleanCarried =
        parsed.data.outcome === 'partial'
          ? parsed.data.carried_forward_slugs.filter((s) =>
              CANONICAL_MICRO_THEME_BY_SLUG.has(s)
            )
          : [];

      const planTouch: Record<string, unknown> = { last_active_at: nowIso };
      if (parsed.data.outcome === 'skipped') {
        planTouch.last_rebalanced_at = nowIso;
      }

      const [logRes] = await Promise.all([
        supabase.from('user_daily_planner_logs').upsert(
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
        ),
        supabase
          .from('user_study_plans')
          .update(planTouch)
          .eq('user_id', user.id),
      ]);

      if (logRes.error) {
        return jsonWithServerTiming(
          { error: `Failed to save day closure: ${logRes.error.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        last_active_at: nowIso,
        ...(parsed.data.outcome === 'skipped'
          ? { last_rebalanced_at: nowIso }
          : {}),
      };
    } else if (
      parsed.data.action === 'smart_rebalance' ||
      parsed.data.action === 'rebalance'
    ) {
      const { error: rebErr } = await supabase
        .from('user_study_plans')
        .update({ last_rebalanced_at: nowIso, last_active_at: nowIso })
        .eq('user_id', user.id);

      if (rebErr) {
        return jsonWithServerTiming(
          { error: `Failed to rebalance plan: ${rebErr.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        last_rebalanced_at: nowIso,
        last_active_at: nowIso,
      };
    } else if (parsed.data.action === 'clear_today_override') {
      const prevOverride = (currentPlan.today_override ??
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
        return jsonWithServerTiming(
          { error: `Failed to reset today override: ${clearErr.message}` },
          t0,
          500
        );
      }

      currentPlan = {
        ...currentPlan,
        today_override: nextOverride,
        last_active_at: nowIso,
      };
    }

    const dashboard = await hydratePlannerDashboardServer({
      supabase,
      userId: user.id,
      plan: currentPlan,
      progressRows: Array.from(
        progressMap.values()
      ) as UserMicroThemeProgressRow[],
      now,
    });

    return jsonWithServerTiming(
      { ok: true, userId: user.id, dashboard },
      t0,
      200
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to update planner.';
    return jsonWithServerTiming({ error: message }, t0, 500);
  }
}
