import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  advanceRecallStage,
  resetRecallStage,
  type RecallStage,
} from '@/lib/mistakeVaultEngine';
import { getServerAuthContext } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

const PatchMistakeSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('set_error_tag'),
    questionId: z.string().uuid(),
    errorTag: z.enum([
      'concept_gap',
      'extreme_word_trap',
      'fifty_fifty_guess',
      'option_switch_regret',
      'blind_guess',
    ]),
  }),
  z.object({
    action: z.literal('redrill_result'),
    questionId: z.string().uuid(),
    outcome: z.enum(['correct', 'wrong']),
  }),
  z.object({
    action: z.literal('set_stage'),
    questionId: z.string().uuid(),
    stage: z.enum([
      'new',
      'day_1',
      'day_3',
      'day_7',
      'day_11',
      'day_21',
      'fixed',
    ]),
  }),
]);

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
      const { data, error } = await supabase
        .from('user_mistakes')
        .upsert(
          {
            user_id: user.id,
            question_id: parsed.data.questionId,
            error_tag: parsed.data.errorTag,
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
      const { data: existing } = await supabase
        .from('user_mistakes')
        .select('recall_stage, wrong_count, correct_streak')
        .eq('user_id', user.id)
        .eq('question_id', parsed.data.questionId)
        .maybeSingle();

      const currentStage =
        (existing?.recall_stage as RecallStage | undefined) ?? 'new';
      const currentWrong = Number(existing?.wrong_count ?? 1) || 1;
      const currentStreak = Number(existing?.correct_streak ?? 0) || 0;

      const transition =
        parsed.data.outcome === 'correct'
          ? advanceRecallStage(currentStage, now)
          : resetRecallStage(now);

      const upsertPayload = {
        user_id: user.id,
        question_id: parsed.data.questionId,
        recall_stage: transition.nextStage,
        next_review_at: transition.nextReviewAt,
        fixed_at: transition.fixedAt,
        wrong_count:
          parsed.data.outcome === 'wrong' ? currentWrong + 1 : currentWrong,
        correct_streak:
          parsed.data.outcome === 'correct' ? currentStreak + 1 : 0,
        last_seen_at: nowIso,
        updated_at: nowIso,
      };

      let { data, error } = await supabase
        .from('user_mistakes')
        .upsert(upsertPayload, { onConflict: 'user_id,question_id' })
        .select('*')
        .single();

      // Graceful fallback if `day_11` check constraint migration has not been run yet
      if (error && error.code === '23514' && transition.nextStage === 'day_11') {
        const retry = await supabase
          .from('user_mistakes')
          .upsert(
            { ...upsertPayload, recall_stage: 'day_7' },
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
      return NextResponse.json({ ok: true, mistake: data });
    }

    // Direct stage update (e.g., mark fixed / reopen)
    const targetStage = parsed.data.stage;
    const nextReviewAt =
      targetStage === 'fixed'
        ? new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString()
        : new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    let { data, error } = await supabase
      .from('user_mistakes')
      .upsert(
        {
          user_id: user.id,
          question_id: parsed.data.questionId,
          recall_stage: targetStage,
          next_review_at: nextReviewAt,
          fixed_at: targetStage === 'fixed' ? nowIso : null,
          updated_at: nowIso,
        },
        { onConflict: 'user_id,question_id' }
      )
      .select('*')
      .single();

    if (error && error.code === '23514' && targetStage === 'day_11') {
      const retry = await supabase
        .from('user_mistakes')
        .upsert(
          {
            user_id: user.id,
            question_id: parsed.data.questionId,
            recall_stage: 'day_7',
            next_review_at: nextReviewAt,
            fixed_at: null,
            updated_at: nowIso,
          },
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

    return NextResponse.json({ ok: true, mistake: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
