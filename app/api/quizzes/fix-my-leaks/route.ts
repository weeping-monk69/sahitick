import { NextResponse } from 'next/server';
import { isProProfile } from '@/lib/accessControl';
import { createFixMyLeaksQuizForUser } from '@/lib/fixMyLeaksGenerator';
import { analyzeUserWeek } from '@/lib/weeklyAnalyzer';
import {
  createSupabaseAdminClient,
  getServerAuthContext,
} from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const { user, profile } = await getServerAuthContext();
    if (!user) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    if (!isProProfile(profile)) {
      return NextResponse.json(
        { error: 'Fix-My-Leaks quizzes are available on SahiTick Pro plans.' },
        { status: 403 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: 'Server is not configured for quiz generation.' },
        { status: 503 }
      );
    }

    const analysis = await analyzeUserWeek(admin, user.id);
    const { quiz, plan, url } = await createFixMyLeaksQuizForUser(
      admin,
      user.id,
      analysis
    );

    return NextResponse.json({
      quizId: quiz.id,
      url,
      questionCount: quiz.question_ids.length,
      habit: analysis.habit_focus,
      freshCount: plan.fresh_ids.length,
      habitCount: plan.habit_ids.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
