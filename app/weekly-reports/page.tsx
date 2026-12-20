'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import { SEED_QUESTIONS } from '@/data/seed_data';
import { isProProfile } from '@/lib/accessControl';
import { createFixMyLeaksQuiz } from '@/lib/attemptStore';
import {
  getActiveProfile,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import { buildDemoWeeklyAnalyses } from '@/lib/weeklyDemo';
import type { Profile, WeeklyAnalysis, WeeklyReport } from '@/types/diagnostic';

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
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const profileRes = await getActiveProfile();
    setProfile(profileRes.profile);
    setProfileSource(profileRes.source);

    const effectiveProfile =
      !isSupabaseConfigured || profileRes.source === 'supabase'
        ? profileRes.profile
        : null;
    const entitled = isProProfile(effectiveProfile);

    if (entitled) {
      const client = getSupabaseBrowserClient();
      if (client && profileRes.source === 'supabase') {
        try {
          const { data, error: fetchErr } = await client
            .from('weekly_reports')
            .select('*')
            .eq('user_id', profileRes.profile.id)
            .order('week_start', { ascending: false })
            .limit(26);

          if (!fetchErr && Array.isArray(data)) {
            setReports((data as WeeklyReport[]).map(fromReport));
            setLoading(false);
            return;
          }
        } catch {
          // Handle network error cleanly
        }
        setReports([]);
        setLoading(false);
        return;
      }

      // Offline local demo mode with simulated Pro
      const demo = buildDemoWeeklyAnalyses();
      setReports(
        demo.map((analysis) => ({
          key: analysis.week_start,
          week_start: analysis.week_start,
          week_end: analysis.week_end,
          diagnosis:
            analysis.root_cause?.message ?? analysis.win?.message ?? '',
          analysis,
          recommendedQuizId: null,
          emailed: false,
        }))
      );
      setLoading(false);
      return;
    }

    // Free or signed-out user: prepare 1 sample preview card for locked paywall display
    const sample = buildDemoWeeklyAnalyses().slice(0, 1);
    setReports(
      sample.map((analysis) => ({
        key: `sample-${analysis.week_start}`,
        week_start: analysis.week_start,
        week_end: analysis.week_end,
        diagnosis: analysis.root_cause?.message ?? analysis.win?.message ?? '',
        analysis,
        recommendedQuizId: null,
        emailed: false,
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReports();
    const client = getSupabaseBrowserClient();
    const { data: sub } = client
      ? client.auth.onAuthStateChange(() => {
          void loadReports();
        })
      : { data: { subscription: null } };

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, [loadReports]);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const isEntitledPro = isProProfile(authenticatedProfile);
  const isSignedInSupabase = isSupabaseConfigured && profileSource === 'supabase';

  async function startFixMyLeaks() {
    if (!isEntitledPro) {
      setUpgradeModalOpen(true);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (isSignedInSupabase) {
        const res = await fetch('/api/quizzes/fix-my-leaks', { method: 'POST' });
        const body = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !body.url) {
          throw new Error(body.error ?? 'Could not build quiz.');
        }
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
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back home
      </Link>
      <h1 className="text-2xl font-bold">Weekly Root-Cause Reports</h1>
      <p className="mt-1 text-sm text-slate-400">
        Your Sunday coaching history: week-over-week deltas, your #1 leak, and a
        1-click corrective quiz.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading reports…
        </div>
      ) : !isEntitledPro ? (
        <div className="mt-6 space-y-6">
          {/* Locked Pro Gate Card */}
          <section className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-[#0f1d2d] via-[#0b1120] to-[#080d1a] p-6 shadow-2xl sm:p-8">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/15 text-amber-300">
                <Lock className="h-5 w-5" />
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                SAHITICK PRO COACHING
              </div>
              <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                Unlock Automated Sunday Root-Cause Coaching
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Every Sunday, SahiTick audits your week-over-week score delta,
                50-50 strike rate, Bouncer bleed, and top 3 leaking PYQ concept
                clusters—and generates a personalized 15-question Fix-My-Leaks
                drill.
              </p>

              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500 sm:text-sm"
                >
                  <Sparkles className="h-4 w-4 text-amber-200" />
                  Claim Founding Seat (₹399 / ₹599)
                </button>
                {isSupabaseConfigured && !isSignedInSupabase && (
                  <Link
                    href="/login?next=/weekly-reports"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 sm:text-sm"
                  >
                    <LogIn className="h-4 w-4 text-indigo-400" />
                    Already Pro? Sign In
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Locked Sample Report Preview */}
          {reports[0]?.analysis && (
            <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-300">
                  <Lock className="h-3 w-3" />
                  SAMPLE WEEKLY REPORT PREVIEW
                </span>
                <span className="text-xs text-slate-500">
                  Delivered every Sunday 8 PM IST
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 opacity-80 sm:grid-cols-4">
                <Stat
                  label="Net score"
                  value={String(reports[0].analysis.current.net_score)}
                  sub={`${signed(reports[0].analysis.deltas.net_score)} WoW`}
                  good={reports[0].analysis.deltas.net_score >= 0}
                  icon
                />
                <Stat
                  label="50-50 strike"
                  value={`${reports[0].analysis.current.fifty_fifty_strike_rate}%`}
                  sub={signed(
                    reports[0].analysis.deltas.fifty_fifty_strike_rate,
                    1
                  )}
                  good={reports[0].analysis.deltas.fifty_fifty_strike_rate >= 0}
                />
                <Stat
                  label="Bouncer traps"
                  value={String(reports[0].analysis.current.bouncer_trap_count)}
                  sub={signed(reports[0].analysis.deltas.bouncer_trap_count, 0)}
                  good={reports[0].analysis.deltas.bouncer_trap_count <= 0}
                />
                <Stat
                  label="Avg reading"
                  value={`${reports[0].analysis.current.avg_reading_time_sec}s`}
                  sub={`${signed(reports[0].analysis.deltas.avg_reading_time_sec, 1)}s`}
                  good
                />
              </div>

              {reports[0].analysis.root_cause && (
                <div className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 opacity-80">
                  <div className="text-xs font-bold uppercase tracking-wide text-rose-300">
                    Sample #1 Root-Cause Diagnosis
                  </div>
                  <div className="mt-1 text-base font-semibold">
                    {reports[0].analysis.root_cause.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {reports[0].analysis.root_cause.message}
                  </p>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <span className="text-xs text-slate-400">
                  Upgrade to unlock your personal weekly root-cause history &amp;
                  1-click Fix-My-Leaks drills.
                </span>
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-600 hover:text-white"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Unlock Pro
                </button>
              </div>
            </section>
          )}
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <p className="text-sm text-slate-300">
            No weekly reports generated yet. Your first automated Sunday
            Root-Cause Coaching digest arrives on Sunday at 8 PM IST after you
            complete your weekly practice.
          </p>
          <button
            type="button"
            onClick={startFixMyLeaks}
            disabled={busy}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Generate 15-Question Fix-My-Leaks Quiz Now
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {reports.map((r, idx) => {
            const a = r.analysis;
            const up = (a?.deltas.net_score ?? 0) >= 0;
            return (
              <section
                key={r.key}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-300">
                    {r.week_start} → {r.week_end}
                    {idx === 0 && (
                      <span className="ml-2 rounded bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300">
                        Latest
                      </span>
                    )}
                  </h2>
                  {r.emailed && (
                    <span className="text-xs text-slate-500">Emailed</span>
                  )}
                </div>

                {a ? (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat
                        label="Net score"
                        value={String(a.current.net_score)}
                        sub={`${signed(a.deltas.net_score)} WoW`}
                        good={up}
                        icon
                      />
                      <Stat
                        label="50-50 strike"
                        value={`${a.current.fifty_fifty_strike_rate}%`}
                        sub={signed(a.deltas.fifty_fifty_strike_rate, 1)}
                        good={a.deltas.fifty_fifty_strike_rate >= 0}
                      />
                      <Stat
                        label="Bouncer traps"
                        value={String(a.current.bouncer_trap_count)}
                        sub={signed(a.deltas.bouncer_trap_count, 0)}
                        good={a.deltas.bouncer_trap_count <= 0}
                      />
                      <Stat
                        label="Avg reading"
                        value={`${a.current.avg_reading_time_sec}s`}
                        sub={`${signed(a.deltas.avg_reading_time_sec, 1)}s`}
                        good
                      />
                    </div>

                    {a.root_cause ? (
                      <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                        <div className="text-xs font-bold uppercase tracking-wide text-rose-300">
                          #1 Root-Cause Diagnosis
                        </div>
                        <div className="mt-1 text-lg font-semibold">
                          {a.root_cause.title}
                        </div>
                        <p className="mt-1 text-sm text-slate-200">
                          {a.root_cause.message}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">
                          {a.root_cause.evidence}
                        </p>
                      </div>
                    ) : a.win ? (
                      <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                        <div className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                          Biggest Win
                        </div>
                        <div className="mt-1 text-lg font-semibold">
                          {a.win.title}
                        </div>
                        <p className="mt-1 text-sm text-slate-200">
                          {a.win.message}
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Top 3 weak concept clusters
                      </div>
                      {a.top_leaking_clusters.length === 0 ? (
                        <p className="mt-1 text-sm text-slate-500">
                          No leaking clusters.
                        </p>
                      ) : (
                        <ol className="mt-1 space-y-1 text-sm">
                          {a.top_leaking_clusters.map((c) => (
                            <li
                              key={c.concept_cluster}
                              className="text-slate-200"
                            >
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
                    onClick={() => {
                      if (r.recommendedQuizId) {
                        router.push(`/quiz/${r.recommendedQuizId}?mode=practice`);
                      } else {
                        void startFixMyLeaks();
                      }
                    }}
                    disabled={busy}
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Start My 15-Question Fix-My-Leaks Quiz
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        triggerFeature="GENERAL"
        defaultTier="COMPLETE_PRO"
        onUpgradeSuccess={() => {
          setUpgradeModalOpen(false);
          void loadReports();
        }}
      />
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
