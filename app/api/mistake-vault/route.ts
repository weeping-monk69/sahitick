import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  advanceRecallStage,
  resetRecallStage,
  type RecallStage,
} from '@/lib/mistakeVaultEngine';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

const ErrorTagEnum = z.enum([
  'concept_gap',
  'extreme_word_trap',
  'fifty_fifty_guess',
  'option_switch_regret',
  'blind_guess',
]);

const RecallStageEnum = z.enum([
  'new',
  'day_1',
  'day_3',
  'day_7',
  'day_11',
  'day_21',
  'fixed',
]);

const MistakeSeedSchema = z
  .object({
    microThemeId: z.string().uuid().nullable().optional(),
    sourceContext: z.enum(['QUIZ', 'MICRO_THEME', 'MAPPING']).optional(),
    errorTag: ErrorTagEnum.nullable().optional(),
    wrongCount: z.number().int().min(1).optional(),
    lastSelectedOption: z.string().nullable().optional(),
    lastConfidenceTag: z.string().nullable().optional(),
    lastMistakeCategory: z.string().nullable().optional(),
    trapKeywords: z.array(z.string()).optional(),
    signalTags: z.array(z.string()).optional(),
  })
  .optional();

const PatchMistakeSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('set_error_tag'),
    id: z.string().uuid().optional(),
    questionId: z.string().uuid(),
    errorTag: ErrorTagEnum,
    seed: MistakeSeedSchema,
  }),
  z.object({
    action: z.literal('redrill_result'),
    id: z.string().uuid().optional(),
    questionId: z.string().uuid(),
    outcome: z.enum(['correct', 'wrong']),
    currentStage: RecallStageEnum.optional(),
    seed: MistakeSeedSchema,
  }),
  z.object({
    action: z.literal('set_stage'),
    id: z.string().uuid().optional(),
    questionId: z.string().uuid(),
    stage: RecallStageEnum,
    seed: MistakeSeedSchema,
  }),
]);

interface ExistingMistakeRow {
  id?: string;
  question_id: string;
  recall_stage?: string | null;
  wrong_count?: number | null;
  correct_streak?: number | null;
}

async function findExistingMistakeRow(
  supabase: NonNullable<Awaited<ReturnType<typeof getServerAuthContext>>['supabase']>,
  userId: string,
  rowId: string | undefined,
  questionId: string
): Promise<ExistingMistakeRow | null> {
  if (rowId) {
    const byId = await supabase
      .from('user_mistakes')
      .select('id, question_id, recall_stage, wrong_count, correct_streak')
      .eq('id', rowId)
      .eq('user_id', userId)
      .maybeSingle();
    if (!byId.error && byId.data) {
      return byId.data as ExistingMistakeRow;
    }
  }

  const byComposite = await supabase
    .from('user_mistakes')
    .select('id, question_id, recall_stage, wrong_count, correct_streak')
    .eq('user_id', userId)
    .eq('question_id', questionId)
    .maybeSingle();

  if (!byComposite.error && byComposite.data) {
    return byComposite.data as ExistingMistakeRow;
  }
  return null;
}

async function syncLegacyMistakeRevisionRow(
  supabase: NonNullable<Awaited<ReturnType<typeof getServerAuthContext>>['supabase']>,
  userId: string,
  questionId: string,
  isFixed: boolean,
  nowIso: string
): Promise<void> {
  try {
    if (isFixed) {
      await supabase.from('mistake_revisions').upsert(
        {
          user_id: userId,
          question_id: questionId,
          revised_at: nowIso,
        },
        { onConflict: 'user_id,question_id' }
      );
    } else {
      await supabase
        .from('mistake_revisions')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId);
    }
  } catch {
    // Non-blocking mirror to legacy table
  }
}

export async function GET() {
  try {
    const { user, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json({ authenticated: false, mistakes: [] });
    }

    const { data, error } = await supabase
      .from('user_mistakes')
      .select('*')
      .eq('user_id', user.id)
      .order('next_review_at', { ascending: true });

    if (error) {
      if (
        error.code === '42P01' ||
        error.message.includes('user_mistakes')
      ) {
        return NextResponse.json({
          authenticated: true,
          migrationRequired: true,
          mistakes: [],
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      authenticated: true,
      mistakes: data ?? [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user, supabase } = await getServerAuthContext();
    if (!user || !supabase) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = PatchMistakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid payload.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const nowIso = now.toISOString();

    if (parsed.data.action === 'set_error_tag') {
      const existing = await findExistingMistakeRow(
        supabase,
        user.id,
        parsed.data.id,
        parsed.data.questionId
      );

      if (existing) {
        let query = supabase
          .from('user_mistakes')
          .update({
            error_tag: parsed.data.errorTag,
            updated_at: nowIso,
          })
          .eq('user_id', user.id);

        query = existing.id
          ? query.eq('id', existing.id)
          : query.eq('question_id', parsed.data.questionId);

        const { data, error } = await query.select('*').single();
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
        return NextResponse.json({ ok: true, mistake: data });
      }

      const seed = parsed.data.seed;
      const { data, error } = await supabase
        .from('user_mistakes')
        .upsert(
          {
            user_id: user.id,
            question_id: parsed.data.questionId,
            micro_theme_id: seed?.microThemeId ?? null,
            source_context: seed?.sourceContext ?? 'QUIZ',
            capture_reason: 'wrong',
            error_tag: parsed.data.errorTag,
            recall_stage: 'new',
            trap_keywords: seed?.trapKeywords ?? [],
            signal_tags: seed?.signalTags ?? [],
            wrong_count: seed?.wrongCount ?? 1,
            correct_streak: 0,
            last_selected_option: seed?.lastSelectedOption ?? null,
            last_confidence_tag: seed?.lastConfidenceTag ?? null,
            last_mistake_category: seed?.lastMistakeCategory ?? null,
            last_seen_at: nowIso,
            next_review_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'user_id,question_id' }
        )
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, mistake: data });
    }

    if (parsed.data.action === 'redrill_result') {
      const existing = await findExistingMistakeRow(
        supabase,
        user.id,
        parsed.data.id,
        parsed.data.questionId
      );

      const currentStage =
        (existing?.recall_stage as RecallStage | undefined) ??
        parsed.data.currentStage ??
        'new';
      const currentWrong =
        Number(existing?.wrong_count ?? parsed.data.seed?.wrongCount ?? 1) || 1;
      const currentStreak = Number(existing?.correct_streak ?? 0) || 0;

      const transition =
        parsed.data.outcome === 'correct'
          ? advanceRecallStage(currentStage, now)
          : resetRecallStage(now);

      const nextWrongCount =
        parsed.data.outcome === 'wrong' ? currentWrong + 1 : currentWrong;
      const nextStreak =
        parsed.data.outcome === 'correct' ? currentStreak + 1 : 0;

      if (existing) {
        const runUpdate = async (stageToWrite: RecallStage) => {
          let q = supabase
            .from('user_mistakes')
            .update({
              recall_stage: stageToWrite,
              next_review_at: transition.nextReviewAt,
              fixed_at: stageToWrite === 'fixed' ? nowIso : transition.fixedAt,
              wrong_count: nextWrongCount,
              correct_streak: nextStreak,
              last_seen_at: nowIso,
              updated_at: nowIso,
            })
            .eq('user_id', user.id);
          q = existing.id
            ? q.eq('id', existing.id)
            : q.eq('question_id', parsed.data.questionId);
          return q.select('*').single();
        };

        let { data, error } = await runUpdate(transition.nextStage);
        // If DB check constraint lacks `day_11`, advance forward to `day_21` instead of looping back to `day_7`
        if (
          error &&
          error.code === '23514' &&
          transition.nextStage === 'day_11'
        ) {
          const retry = await runUpdate('day_21');
          data = retry.data;
          error = retry.error;
        }

        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }

        await syncLegacyMistakeRevisionRow(
          supabase,
          user.id,
          parsed.data.questionId,
          transition.nextStage === 'fixed',
          nowIso
        );
        return NextResponse.json({ ok: true, mistake: data });
      }

      const seed = parsed.data.seed;
      const upsertPayload = {
        user_id: user.id,
        question_id: parsed.data.questionId,
        micro_theme_id: seed?.microThemeId ?? null,
        source_context: seed?.sourceContext ?? 'QUIZ',
        capture_reason: 'wrong',
        error_tag: seed?.errorTag ?? 'concept_gap',
        recall_stage: transition.nextStage,
        trap_keywords: seed?.trapKeywords ?? [],
        signal_tags: seed?.signalTags ?? [],
        next_review_at: transition.nextReviewAt,
        fixed_at: transition.fixedAt,
        wrong_count: nextWrongCount,
        correct_streak: nextStreak,
        last_selected_option: seed?.lastSelectedOption ?? null,
        last_confidence_tag: seed?.lastConfidenceTag ?? null,
        last_mistake_category: seed?.lastMistakeCategory ?? null,
        last_seen_at: nowIso,
        updated_at: nowIso,
      };

      let { data, error } = await supabase
        .from('user_mistakes')
        .upsert(upsertPayload, { onConflict: 'user_id,question_id' })
        .select('*')
        .single();

      if (
        error &&
        error.code === '23514' &&
        transition.nextStage === 'day_11'
      ) {
        const retry = await supabase
          .from('user_mistakes')
          .upsert(
            { ...upsertPayload, recall_stage: 'day_21' },
            { onConflict: 'user_id,question_id' }
          )
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      await syncLegacyMistakeRevisionRow(
        supabase,
        user.id,
        parsed.data.questionId,
        transition.nextStage === 'fixed',
        nowIso
      );
      return NextResponse.json({ ok: true, mistake: data });
    }

    // Direct stage update (e.g., ✓ Mark Fixed / Undo / Reopen)
    const targetStage = parsed.data.stage;
    const intervalDays =
      targetStage === 'fixed'
        ? 90
        : targetStage === 'day_21'
          ? 21
          : targetStage === 'day_11'
            ? 11
            : targetStage === 'day_7'
              ? 7
              : targetStage === 'day_3'
                ? 3
                : targetStage === 'day_1'
                  ? 1
                  : 0;
    const nextReviewAt = new Date(
      now.getTime() + intervalDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const fixedAt = targetStage === 'fixed' ? nowIso : null;

    const existing = await findExistingMistakeRow(
      supabase,
      user.id,
      parsed.data.id,
      parsed.data.questionId
    );

    if (existing) {
      const runStageUpdate = async (stageToWrite: RecallStage) => {
        let q = supabase
          .from('user_mistakes')
          .update({
            recall_stage: stageToWrite,
            next_review_at: nextReviewAt,
            fixed_at: stageToWrite === 'fixed' ? nowIso : null,
            last_seen_at: nowIso,
            updated_at: nowIso,
          })
          .eq('user_id', user.id);
        q = existing.id
          ? q.eq('id', existing.id)
          : q.eq('question_id', parsed.data.questionId);
        return q.select('*').single();
      };

      let { data, error } = await runStageUpdate(targetStage);
      if (error && error.code === '23514' && targetStage === 'day_11') {
        const retry = await runStageUpdate('day_21');
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      await syncLegacyMistakeRevisionRow(
        supabase,
        user.id,
        parsed.data.questionId,
        targetStage === 'fixed',
        nowIso
      );
      return NextResponse.json({ ok: true, mistake: data });
    }

    const seed = parsed.data.seed;
    const stageUpsertPayload = {
      user_id: user.id,
      question_id: parsed.data.questionId,
      micro_theme_id: seed?.microThemeId ?? null,
      source_context: seed?.sourceContext ?? 'QUIZ',
      capture_reason: 'wrong',
      error_tag: seed?.errorTag ?? 'concept_gap',
      recall_stage: targetStage,
      trap_keywords: seed?.trapKeywords ?? [],
      signal_tags: seed?.signalTags ?? [],
      wrong_count: seed?.wrongCount ?? 1,
      correct_streak: targetStage === 'fixed' ? 1 : 0,
      last_selected_option: seed?.lastSelectedOption ?? null,
      last_confidence_tag: seed?.lastConfidenceTag ?? null,
      last_mistake_category: seed?.lastMistakeCategory ?? null,
      last_seen_at: nowIso,
      next_review_at: nextReviewAt,
      fixed_at: fixedAt,
      updated_at: nowIso,
    };

    let { data, error } = await supabase
      .from('user_mistakes')
      .upsert(stageUpsertPayload, { onConflict: 'user_id,question_id' })
      .select('*')
      .single();

    if (error && error.code === '23514' && targetStage === 'day_11') {
      const retry = await supabase
        .from('user_mistakes')
        .upsert(
          { ...stageUpsertPayload, recall_stage: 'day_21' },
          { onConflict: 'user_id,question_id' }
        )
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await syncLegacyMistakeRevisionRow(
      supabase,
      user.id,
      parsed.data.questionId,
      targetStage === 'fixed',
      nowIso
    );
    return NextResponse.json({ ok: true, mistake: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
