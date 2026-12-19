'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { SEED_QUESTIONS } from '@/data/seed_data';
import { createFixMyLeaksQuiz } from '@/lib/attemptStore';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { buildDemoWeeklyAnalyses } from '@/lib/weeklyDemo';
import type { WeeklyAnalysis, WeeklyReport } from '@/types/diagnostic';

interface DisplayReport {
  key: string;
  week_start: string;
  week_end: string;
  diagnosis: string;
  analysis: WeeklyAnalysis | null;
  recommendedQuizId: string | null;
  emailed: boolean;
}

function signed(n: number, digits = 2): string {
  const v = Number(n.toFixed(digits));
  return v > 0 ? `+${v}` : `${v}`;
}

function fromReport(r: WeeklyReport): DisplayReport {
  return {
    key: r.id,
    week_start: r.week_start,
    week_end: r.week_end,
    diagnosis: r.root_cause_diagnosis,
    analysis: r.summary_metrics?.analysis ?? null,
    recommendedQuizId: r.recommended_quiz_id,
    emailed: Boolean(r.email_sent_at),
  };
}

export default function WeeklyReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<DisplayReport[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const client = getSupabaseBrowserClient();
      if (client) {
        try {
          const {
            data: { user },
          } = await client.auth.getUser();
          if (user) {
            const { data } = await client
              .from('weekly_reports')
              .select('*')
              .eq('user_id', user.id)
              .order('week_start', { ascending: false })
              .limit(26);
            if (active && data && data.length > 0) {
              setReports((data as WeeklyReport[]).map(fromReport));
              setLoading(false);
              return;
            }
          }
        } catch {
          // fall through to demo preview
        }
      }
      if (!active) return;
      const demo = buildDemoWeeklyAnalyses();
      setReports(
        demo.map((analysis) => ({
          key: analysis.week_start,
          week_start: analysis.week_start,
          week_end: analysis.week_end,
          diagnosis: analysis.root_cause?.message ?? analysis.win?.message ?? '',
          analysis,
          recommendedQuizId: null,
          emailed: false,
        }))
      );
      setIsDemo(true);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function startFixMyLeaks() {
    setBusy(true);
    setError(null);
    try {
      if (!isDemo) {
        const res = await fetch('/api/quizzes/fix-my-leaks', { method: 'POST' });
        const body = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !body.url) throw new Error(body.error ?? 'Could not build quiz.');
        router.push(body.url);
        return;
      }
      const quiz = createFixMyLeaksQuiz({
        sourceAttemptId: 'weekly-demo',
        wrongQuestionIds: SEED_QUESTIONS.slice(0, 6).map((q) => q.id),
        allQuestions: SEED_QUESTIONS,
      });
      router.push(`/quiz/${quiz.id}?mode=practice`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 text-slate-100">
      <Link href="/" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back home
      </Link>
      <h1 className="text-2xl font-bold">Weekly Root-Cause Reports</h1>
      <p className="mt-1 text-sm text-slate-400">
        Your Sunday coaching history: week-over-week deltas, your #1 leak, and a 1-click corrective quiz.
      </p>
      {isDemo && (
        <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          Preview mode: showing synthetic sample data. Sign in with a Pro account to see your real reports.
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading reports…
        </div>
      ) : reports.length === 0 ? (
        <p className="mt-10 text-slate-400">No weekly reports yet. Your first arrives on Sunday at 8 PM IST.</p>
      ) : (
        <div className="mt-6 space-y-6">
          {reports.map((r, idx) => {
            const a = r.analysis;
            const up = (a?.deltas.net_score ?? 0) >= 0;
            return (
              <section key={r.key} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-300">
                    {r.week_start} → {r.week_end}
                    {idx === 0 && <span className="ml-2 rounded bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300">Latest</span>}
                  </h2>
                  {r.emailed && <span className="text-xs text-slate-500">Emailed</span>}
                </div>

                {a ? (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat label="Net score" value={String(a.current.net_score)} sub={`${signed(a.deltas.net_score)} WoW`} good={up} icon />
                      <Stat label="50-50 strike" value={`${a.current.fifty_fifty_strike_rate}%`} sub={signed(a.deltas.fifty_fifty_strike_rate, 1)} good={a.deltas.fifty_fifty_strike_rate >= 0} />
                      <Stat label="Bouncer traps" value={String(a.current.bouncer_trap_count)} sub={signed(a.deltas.bouncer_trap_count, 0)} good={a.deltas.bouncer_trap_count <= 0} />
                      <Stat label="Avg reading" value={`${a.current.avg_reading_time_sec}s`} sub={`${signed(a.deltas.avg_reading_time_sec, 1)}s`} good />
                    </div>

                    {a.root_cause ? (
                      <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                        <div className="text-xs font-bold uppercase tracking-wide text-rose-300">#1 Root-Cause Diagnosis</div>
                        <div className="mt-1 text-lg font-semibold">{a.root_cause.title}</div>
                        <p className="mt-1 text-sm text-slate-200">{a.root_cause.message}</p>
                        <p className="mt-2 text-xs text-slate-400">{a.root_cause.evidence}</p>
                      </div>
                    ) : a.win ? (
                      <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                        <div className="text-xs font-bold uppercase tracking-wide text-emerald-300">Biggest Win</div>
                        <div className="mt-1 text-lg font-semibold">{a.win.title}</div>
                        <p className="mt-1 text-sm text-slate-200">{a.win.message}</p>
                      </div>
                    ) : null}

                    <div className="mt-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Top 3 weak concept clusters</div>
                      {a.top_leaking_clusters.length === 0 ? (
                        <p className="mt-1 text-sm text-slate-500">No leaking clusters.</p>
                      ) : (
                        <ol className="mt-1 space-y-1 text-sm">
                          {a.top_leaking_clusters.map((c) => (
                            <li key={c.concept_cluster} className="text-slate-200">
                              {c.concept_cluster}{' '}
                              <span className="text-xs text-slate-500">
                                · {c.subject} · {c.wrong}/{c.attempted} wrong
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-slate-300">{r.diagnosis}</p>
                )}

                {idx === 0 && (
                  <button
                    type="button"
                    onClick={startFixMyLeaks}
                    disabled={busy}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Start My 15-Question Fix-My-Leaks Quiz
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

function Stat(props: { label: string; value: string; sub: string; good: boolean; icon?: boolean }) {
  const Icon = props.good ? TrendingUp : TrendingDown;
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{props.label}</div>
      <div className="mt-0.5 text-xl font-bold tabular-nums">{props.value}</div>
      <div className={`flex items-center gap-1 text-xs ${props.good ? 'text-emerald-400' : 'text-rose-400'}`}>
        {props.icon && <Icon className="h-3 w-3" />}
        {props.sub}
      </div>
    </div>
  );
}
