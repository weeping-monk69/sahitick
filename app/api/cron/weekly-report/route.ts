import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { round2 } from '@/lib/diagnosticEngine';
import { renderWeeklyPulseEmail } from '@/lib/emailTemplates/weeklyPulseEmail';
import {
  createFixMyLeaksQuizForUser,
  fixMyLeaksQuizUrl,
} from '@/lib/fixMyLeaksGenerator';
import { createSupabaseAdminClient } from '@/lib/supabaseServer';
import { analyzeUserWeek, summarizeDiagnosis } from '@/lib/weeklyAnalyzer';
import type {
  MistakeCategory,
  WeeklyRootCauseCode,
  WeeklySummaryMetrics,
} from '@/types/diagnostic';

function mapHabitToMistakeCategory(
  habit: WeeklyRootCauseCode
): MistakeCategory {
  switch (habit) {
    case 'SECOND_GUESS_LEAK':
      return 'SECOND_GUESSING_TRAP';
    case 'SPEED_BLINDNESS':
      return 'KEYWORD_BLINDNESS';
    case 'BOUNCER_BLEED':
      return 'BLIND_GUESS_PENALTY';
    default:
      return 'CONCEPTUAL_GAP';
  }
}

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const PAGE_SIZE = 200;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get('authorization') ?? '';
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function getBaseUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return new URL(request.url).origin;
}

interface ProBatchRow {
  id: string;
  email: string;
  full_name: string | null;
}

async function handle(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!admin || !resendKey) {
    return NextResponse.json(
      { error: 'Supabase admin or Resend is not configured.' },
      { status: 503 }
    );
  }

  const resend = new Resend(resendKey);
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'SahiTick <team@sahitick.in>';
  const baseUrl = getBaseUrl(request);

  const result = { processed: 0, sent: 0, skipped: 0, failed: 0 };
  const errors: Array<{ userId: string; error: string }> = [];

  for (let page = 0; ; page++) {
    const { data, error } = await admin
      .from('profiles')
      .select('id, email, full_name')
      .eq('is_pro', true)
      .in('plan_tier', ['GS_PRO', 'COMPLETE_PRO'])
      .eq('email_opt_in', true)
      .order('id')
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    if (error) {
      return NextResponse.json({ error: error.message, ...result }, { status: 500 });
    }
    const users = (data ?? []) as ProBatchRow[];
    if (users.length === 0) break;

    for (const user of users) {
      result.processed += 1;
      try {
        const analysis = await analyzeUserWeek(
          admin,
          user.id,
          new Date(),
          baseUrl
        );

        // Idempotency: skip if this week's email already went out
        const { data: existing } = await admin
          .from('weekly_reports')
          .select('id, email_sent_at')
          .eq('user_id', user.id)
          .eq('week_start', analysis.week_start)
          .eq('week_end', analysis.week_end)
          .maybeSingle();
        if (existing?.email_sent_at) {
          result.skipped += 1;
          continue;
        }

        // Nothing practiced in either window: nothing to coach
        if (
          analysis.current.questions_practiced === 0 &&
          analysis.previous.questions_practiced === 0
        ) {
          result.skipped += 1;
          continue;
        }

        const { quiz } = await createFixMyLeaksQuizForUser(
          admin,
          user.id,
          analysis
        );

        const { subject, html, text } = renderWeeklyPulseEmail({
          name: user.full_name,
          analysis,
          quizUrl: fixMyLeaksQuizUrl(quiz.id, baseUrl),
          reportsUrl: `${baseUrl}/weekly-reports`,
          plannerUrl: `${baseUrl}/planner`,
        });

        const sendResult = await resend.emails.send({
          from,
          to: user.email,
          subject,
          html,
          text,
        });
        if (sendResult.error) {
          throw new Error(sendResult.error.message);
        }

        const attemptsCount = Math.max(1, analysis.current.attempts);
        const avgNetScore = round2(analysis.current.net_score / attemptsCount);
        const totalPotential =
          analysis.current.potential_score ??
          round2(
            analysis.current.net_score +
              analysis.current.bouncer_trap_marks_lost +
              (analysis.current.second_guessing_errors +
                analysis.current.keyword_blindness_errors) *
                2.66
          );
        const avgPotentialScore = Math.max(
          avgNetScore,
          round2(totalPotential / attemptsCount)
        );
        const dominantCategory: MistakeCategory =
          analysis.current.dominant_mistake_category &&
          analysis.current.dominant_mistake_category !== 'CONCEPTUAL_GAP'
            ? analysis.current.dominant_mistake_category
            : analysis.root_cause
              ? mapHabitToMistakeCategory(analysis.root_cause.code)
              : (analysis.current.dominant_mistake_category ??
                'CONCEPTUAL_GAP');

        const summary: WeeklySummaryMetrics = {
          attempts_completed: analysis.current.attempts,
          questions_analyzed: analysis.current.questions_practiced,
          avg_net_score: avgNetScore,
          avg_potential_score: avgPotentialScore,
          fifty_fifty_net_roi_marks: round2(
            analysis.current.fifty_fifty_wins * 2 -
              analysis.current.fifty_fifty_losses * 0.66
          ),
          bouncer_trap_rate_pct: analysis.current.bouncer_trap_rate_pct ?? 0,
          right_to_wrong_switches: analysis.current.second_guessing_errors,
          dominant_mistake_category: dominantCategory,
          weakest_concept_clusters: analysis.top_leaking_clusters.map(
            (c) => c.concept_cluster
          ),
          analysis,
        };

        const { error: logError } = await admin.from('weekly_reports').upsert(
          {
            user_id: user.id,
            week_start: analysis.week_start,
            week_end: analysis.week_end,
            summary_metrics: summary,
            root_cause_diagnosis: summarizeDiagnosis(analysis),
            recommended_quiz_id: quiz.id,
            email_sent_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,week_start,week_end' }
        );
        if (logError) throw new Error(`weekly_reports log failed: ${logError.message}`);

        result.sent += 1;
      } catch (err) {
        result.failed += 1;
        errors.push({
          userId: user.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    if (users.length < PAGE_SIZE) break;
  }

  return NextResponse.json({ ok: true, ...result, errors });
}

// Vercel Cron invokes GET; POST is supported for manual triggers.
export const GET = handle;
export const POST = handle;
