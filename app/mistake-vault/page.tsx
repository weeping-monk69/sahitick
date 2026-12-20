'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  Filter,
  GitBranch,
  History,
  Layers,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import UpgradeModal from '@/components/billing/UpgradeModal';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { QUIZ_IDS, SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import { canAccessMistakeVault } from '@/lib/accessControl';
import {
  buildDemoDiagnosticAttempt,
  DEMO_ATTEMPT_ID,
  getAllAttemptsWithTelemetry,
  loadMistakeRevisionMap,
  toggleMistakeRevisedPersisted,
} from '@/lib/attemptStore';
import {
  formatOptionTimeline,
  MISTAKE_CATEGORY_META,
  MISTAKE_PRIORITY_ORDER,
  reanalyzePersistedAttempt,
  SELECTION_VERDICT_META,
  type AnalyzedQuestionResult,
} from '@/lib/diagnosticEngine';
import {
  getActiveProfile,
  getQuizzesWithMeta,
  isSupabaseConfigured,
} from '@/lib/supabaseClient';
import type {
  Attempt,
  MistakeCategory,
  Profile,
  Question,
  QuestionTelemetry,
  Quiz,
} from '@/types/diagnostic';

type GroupByMode = 'subject' | 'concept_cluster' | 'mistake_category';
type RevisionFilter = 'ALL' | 'UNREVISED' | 'REVISED';

interface MistakeVaultEntry {
  question: Question;
  latestResult: AnalyzedQuestionResult;
  mistakeCategory: MistakeCategory;
  wrongCount: number;
  lastAttemptId: string;
  lastQuizTitle: string;
  lastTimestamp: string;
}

export default function MistakeVaultPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [telemetryByAttemptId, setTelemetryByAttemptId] = useState<
    Record<string, QuestionTelemetry[]>
  >({});
  const [allQuestions, setAllQuestions] = useState<Question[]>(SEED_QUESTIONS);
  const [allQuizzes, setAllQuizzes] = useState<Quiz[]>(SEED_QUIZZES);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [revisionMap, setRevisionMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [useSamplePreview, setUseSamplePreview] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  // Interactive controls
  const [groupBy, setGroupBy] = useState<GroupByMode>('subject');
  const [revisionFilter, setRevisionFilter] = useState<RevisionFilter>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [mistakeFilter, setMistakeFilter] = useState<'ALL' | MistakeCategory>(
    'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    async function load() {
      const [attemptsRes, catalogRes, profileRes, revisionsRes] =
        await Promise.all([
          getAllAttemptsWithTelemetry(),
          getQuizzesWithMeta(),
          getActiveProfile(),
          loadMistakeRevisionMap(),
        ]);
      if (!active) return;

      setAttempts(attemptsRes.attempts);
      setTelemetryByAttemptId(attemptsRes.telemetryByAttemptId);
      setProfile(profileRes.profile);
      setProfileSource(profileRes.source);
      setRevisionMap(revisionsRes.revisionMap);

      if (catalogRes.questions.length > 0) {
        const merged = new Map<string, Question>();
        for (const q of SEED_QUESTIONS) merged.set(q.id, q);
        for (const q of catalogRes.questions) merged.set(q.id, q);
        setAllQuestions(Array.from(merged.values()));
      }
      if (catalogRes.quizzes.length > 0) {
        const mergedQz = new Map<string, Quiz>();
        for (const qz of SEED_QUIZZES) mergedQz.set(qz.id, qz);
        for (const qz of catalogRes.quizzes) mergedQz.set(qz.id, qz);
        setAllQuizzes(Array.from(mergedQz.values()));
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const questionLookup = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const quizLookup = useMemo(() => {
    const map = new Map<string, Quiz>();
    for (const qz of allQuizzes) map.set(qz.id, qz);
    return map;
  }, [allQuizzes]);

  // Build deduplicated Mistake Vault entries from real attempts (or sample preview)
  const vaultEntries = useMemo<MistakeVaultEntry[]>(() => {
    let sourceAttempts = attempts;
    let sourceTelemetry = telemetryByAttemptId;

    if (sourceAttempts.length === 0 && useSamplePreview) {
      const demo = buildDemoDiagnosticAttempt();
      sourceAttempts = [demo.attempt];
      sourceTelemetry = { [demo.attempt.id]: demo.telemetryRows };
    }

    // Sort newest first so latest telemetry wins when deduplicating by question_id
    const sortedAttempts = [...sourceAttempts].sort((a, b) =>
      (b.submitted_at ?? b.started_at).localeCompare(
        a.submitted_at ?? a.started_at
      )
    );

    const entryByQuestionId = new Map<string, MistakeVaultEntry>();

    for (const att of sortedAttempts) {
      const rows = sourceTelemetry[att.id] ?? [];
      if (rows.length === 0) continue;

      const quiz = quizLookup.get(att.quiz_id);
      const attemptQuestions: Question[] = [];
      const seen = new Set<string>();
      const sortedRows = [...rows].sort(
        (a, b) => a.question_order - b.question_order
      );
      for (const r of sortedRows) {
        const q = questionLookup.get(r.question_id);
        if (q && !seen.has(q.id)) {
          seen.add(q.id);
          attemptQuestions.push(q);
        }
      }

      if (attemptQuestions.length === 0) continue;

      const analyzed = reanalyzePersistedAttempt(
        attemptQuestions,
        rows,
        quiz?.paper_type ?? 'GS_1'
      );

      for (const res of analyzed.question_results) {
        if (res.is_correct !== false) continue;
        const category: MistakeCategory =
          res.mistake_category ?? 'CONCEPTUAL_GAP';

        const existing = entryByQuestionId.get(res.question.id);
        if (existing) {
          existing.wrongCount += 1;
        } else {
          entryByQuestionId.set(res.question.id, {
            question: res.question,
            latestResult: res,
            mistakeCategory: category,
            wrongCount: 1,
            lastAttemptId: att.id,
            lastQuizTitle: quiz?.title ?? 'UPSC Prelims Attempt',
            lastTimestamp: att.submitted_at ?? att.started_at,
          });
        }
      }
    }

    return Array.from(entryByQuestionId.values());
  }, [
    attempts,
    telemetryByAttemptId,
    useSamplePreview,
    questionLookup,
    quizLookup,
  ]);

  const availableSubjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of vaultEntries) {
      counts.set(
        entry.question.subject,
        (counts.get(entry.question.subject) ?? 0) + 1
      );
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [vaultEntries]);

  const availableMistakes = useMemo(() => {
    const counts = new Map<MistakeCategory, number>();
    for (const entry of vaultEntries) {
      counts.set(
        entry.mistakeCategory,
        (counts.get(entry.mistakeCategory) ?? 0) + 1
      );
    }
    return MISTAKE_PRIORITY_ORDER.filter((c) => (counts.get(c) ?? 0) > 0).map(
      (c) => ({ category: c, count: counts.get(c) ?? 0 })
    );
  }, [vaultEntries]);

  const filteredEntries = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return vaultEntries.filter((entry) => {
      const isRevised = Boolean(revisionMap[entry.question.id]);
      if (revisionFilter === 'REVISED' && !isRevised) return false;
      if (revisionFilter === 'UNREVISED' && isRevised) return false;
      if (subjectFilter !== 'ALL' && entry.question.subject !== subjectFilter) {
        return false;
      }
      if (
        mistakeFilter !== 'ALL' &&
        entry.mistakeCategory !== mistakeFilter
      ) {
        return false;
      }
      if (qLower) {
        const haystack = [
          entry.question.subject,
          entry.question.module_name,
          entry.question.topic,
          entry.question.concept_cluster,
          entry.question.question_text,
          ...entry.question.statements.map((s) => s.text),
          ...entry.question.trap_keywords,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      return true;
    });
  }, [
    vaultEntries,
    revisionMap,
    revisionFilter,
    subjectFilter,
    mistakeFilter,
    searchQuery,
  ]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<
      string,
      { key: string; title: string; subtitle?: string; items: MistakeVaultEntry[] }
    >();

    for (const entry of filteredEntries) {
      let key = '';
      let title = '';
      let subtitle: string | undefined;

      if (groupBy === 'subject') {
        key = entry.question.subject;
        title = entry.question.subject;
        subtitle = 'Grouped by UPSC GS-1 Subject';
      } else if (groupBy === 'concept_cluster') {
        key = entry.question.concept_cluster;
        title = entry.question.concept_cluster;
        subtitle = `${entry.question.subject} • ${entry.question.module_name}`;
      } else {
        key = entry.mistakeCategory;
        const meta = MISTAKE_CATEGORY_META[entry.mistakeCategory];
        title = meta.label;
        subtitle = meta.remedy;
      }

      const existing = groups.get(key);
      if (existing) {
        existing.items.push(entry);
      } else {
        groups.set(key, { key, title, subtitle, items: [entry] });
      }
    }

    const list = Array.from(groups.values());
    if (groupBy === 'mistake_category') {
      list.sort(
        (a, b) =>
          MISTAKE_PRIORITY_ORDER.indexOf(a.key as MistakeCategory) -
          MISTAKE_PRIORITY_ORDER.indexOf(b.key as MistakeCategory)
      );
    } else {
      list.sort((a, b) => b.items.length - a.items.length);
    }
    return list;
  }, [filteredEntries, groupBy]);

  const revisedCount = useMemo(
    () => vaultEntries.filter((e) => Boolean(revisionMap[e.question.id])).length,
    [vaultEntries, revisionMap]
  );
  const revisionPct =
    vaultEntries.length > 0
      ? Math.round((revisedCount / vaultEntries.length) * 100)
      : 0;

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;

  async function handleToggleRevised(questionId: string) {
    const prevMap = revisionMap;
    const optimistic = { ...prevMap };
    if (optimistic[questionId]) {
      delete optimistic[questionId];
    } else {
      optimistic[questionId] = new Date().toISOString();
    }
    setRevisionMap(optimistic);

    const persisted = await toggleMistakeRevisedPersisted(questionId, prevMap);
    setRevisionMap(persisted);
  }

  function handleToggleExpand(questionId: string) {
    setExpandedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#060913] text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
        <p className="text-xs text-slate-400">
          Hydrating your personal Mistake Vault…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 transition hover:text-white"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-400">
                <BookMarked className="h-3 w-3" />
                Personal Error Notebook
              </div>
              <h1 className="text-sm font-semibold text-white sm:text-base">
                Mistake Vault
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/report/${attempts[0]?.id ?? DEMO_ATTEMPT_ID}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
            >
              <Activity className="h-3.5 w-3.5 text-indigo-400" />
              Latest Report
            </Link>
            <Link
              href="/#test-hub"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              Test Hub
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {!canAccessMistakeVault(authenticatedProfile) ? (
          <section className="rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-[#101836] via-[#0b1120] to-[#080d1a] p-6 shadow-2xl sm:p-8">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/15 text-amber-300">
                <Lock className="h-5 w-5" />
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-indigo-300">
                PRELIMSAUDIT PRO FEATURE
              </div>
              <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                Unlock Your Auto-Populated Mistake Vault
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {vaultEntries.length > 0 ? (
                  <>
                    We have already captured{' '}
                    <strong className="font-mono text-amber-300">
                      {vaultEntries.length} wrong question
                      {vaultEntries.length === 1 ? '' : 's'}
                    </strong>{' '}
                    from your attempts—classified by 8-Factor Mistake Trigger,
                    Subject, and PYQ Concept Cluster. Upgrade to Pro to inspect
                    every trap highlight and track revisions.
                  </>
                ) : (
                  <>
                    Every wrong question across your mocks and drills is
                    automatically organized by Subject, PYQ Concept Cluster, and
                    8-Factor Mistake Trigger with persistent revision tracking.
                  </>
                )}
              </p>

              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-indigo-950/60 transition hover:bg-indigo-500 sm:text-sm"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  Unlock Mistake Vault (₹399 / ₹599)
                </button>
                <Link
                  href={`/report/${attempts[0]?.id ?? DEMO_ATTEMPT_ID}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 sm:text-sm"
                >
                  <Activity className="h-4 w-4 text-indigo-400" />
                  View Free Post-Mortem Report
                </Link>
              </div>
            </div>

            {/* Locked Preview Skeleton Cards */}
            <div className="mt-8 grid grid-cols-1 gap-3 opacity-55 sm:grid-cols-3">
              {[
                {
                  label: 'Second-Guessing Trap',
                  detail: 'Right → Wrong switches with clickstream timestamps',
                },
                {
                  label: 'Keyword Blindness',
                  detail: 'Inline highlighted UPSC trap words ("only", "all")',
                },
                {
                  label: 'PYQ Concept Clusters',
                  detail: 'Parent CSE PYQ linked with surrounding satellite notes',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                    <span>{card.label}</span>
                    <Lock className="h-3.5 w-3.5 text-amber-400" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {card.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : (
        <>
        {/* Top Overview & Revision Progress Banner */}
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0e152c] via-[#0b1120] to-[#080d1a] p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-indigo-300">
                <Layers className="h-3.5 w-3.5" />
                Auto-Populated from {attempts.length > 0 ? `${attempts.length} Saved Attempt${attempts.length === 1 ? '' : 's'}` : useSamplePreview ? 'Sample Preview Attempt' : 'All Past Attempts'}
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-white sm:text-2xl">
                Eliminate Repeat Mistakes Before Prelims Day
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
                Every wrong question across your mocks and drills lands here
                automatically with its 8-Factor mistake trigger, trap keywords,
                and concept cluster. Mark items revised as you close each leak.
              </p>
            </div>

            {/* Revision Progress Widget */}
            <div className="w-full max-w-xs rounded-xl border border-slate-800 bg-slate-950/80 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  Revision Progress
                </span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {revisedCount} / {vaultEntries.length} ({revisionPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all"
                  style={{ width: `${revisionPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
                <span>{vaultEntries.length - revisedCount} Pending</span>
                <span>{revisedCount} Revised</span>
              </div>
            </div>
          </div>
        </section>

        {/* Empty State (no wrong questions logged yet) */}
        {vaultEntries.length === 0 ? (
          <section className="rounded-2xl border border-slate-800 bg-[#0b1120] p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
              <BookMarked className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-white">
              Your Mistake Vault Is Clean
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              Complete any diagnostic mock or PYQ drill and every wrong answer
              will auto-populate here grouped by Subject, Concept Cluster, and
              Mistake Category.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link
                href={`/quiz/${QUIZ_IDS.FREE_DIAGNOSTIC_MOCK}?mode=exam`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Take Free Diagnostic Mock
              </Link>
              <button
                type="button"
                onClick={() => setUseSamplePreview(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/40 hover:bg-slate-800"
              >
                Preview Sample Mistake Vault
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Grouping, Search & Filter Controls */}
            <section className="space-y-3.5 rounded-2xl border border-slate-800 bg-[#0b1120] p-4 sm:p-5">
              {/* Row 1: Group By Switcher + Search + Sample Preview indicator */}
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Group By:
                  </span>
                  {(
                    [
                      { key: 'subject', label: 'Subject' },
                      { key: 'concept_cluster', label: 'Concept Cluster' },
                      { key: 'mistake_category', label: 'Mistake Category' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setGroupBy(opt.key)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        groupBy === opt.key
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search topic, cluster, trap word…"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 2: Revision Status & Subject Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3">
                <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <Filter className="h-3 w-3" />
                  Status:
                </span>
                {(
                  [
                    { key: 'ALL', label: `All (${vaultEntries.length})` },
                    {
                      key: 'UNREVISED',
                      label: `Unrevised (${vaultEntries.length - revisedCount})`,
                    },
                    { key: 'REVISED', label: `Revised (${revisedCount})` },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setRevisionFilter(st.key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      revisionFilter === st.key
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}

                <span className="mx-2 hidden h-4 w-px bg-slate-800 sm:inline-block" />

                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Subject:
                </span>
                <button
                  type="button"
                  onClick={() => setSubjectFilter('ALL')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    subjectFilter === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  All
                </button>
                {availableSubjects.map(([subj, count]) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubjectFilter(subj)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      subjectFilter === subj
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {subj} ({count})
                  </button>
                ))}
              </div>

              {/* Row 3: Mistake Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3">
                <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <Tag className="h-3 w-3" />
                  Mistake:
                </span>
                <button
                  type="button"
                  onClick={() => setMistakeFilter('ALL')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    mistakeFilter === 'ALL'
                      ? 'bg-rose-600 text-white'
                      : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  All Patterns
                </button>
                {availableMistakes.map(({ category, count }) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setMistakeFilter(category)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      mistakeFilter === category
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {MISTAKE_CATEGORY_META[category].shortLabel} ({count})
                  </button>
                ))}
              </div>
            </section>

            {/* Grouped Error Cards */}
            {groupedEntries.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0b1120] p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No mistakes match your current filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRevisionFilter('ALL');
                    setSubjectFilter('ALL');
                    setMistakeFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-3 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedEntries.map((group) => (
                  <section key={group.key} className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800/90 pb-2">
                      <div>
                        <h3 className="text-sm font-bold text-white sm:text-base">
                          {group.title}
                        </h3>
                        {group.subtitle && (
                          <p className="text-[11px] text-slate-400">
                            {group.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-[11px] text-slate-300 tabular-nums">
                        {group.items.length} mistake
                        {group.items.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {group.items.map((entry) => {
                        const { question, latestResult } = entry;
                        const isRevised = Boolean(revisionMap[question.id]);
                        const isExpanded = Boolean(expandedIds[question.id]);
                        const mistakeMeta =
                          MISTAKE_CATEGORY_META[entry.mistakeCategory];
                        const verdictMeta =
                          SELECTION_VERDICT_META[
                            latestResult.selection_verdict
                          ];
                        const timelineSteps = formatOptionTimeline(
                          latestResult.telemetry.option_switch_history,
                          latestResult.telemetry.first_click_ms
                        );
                        const parentPyq = question.parent_pyq_id
                          ? questionLookup.get(question.parent_pyq_id) ?? null
                          : null;

                        return (
                          <article
                            key={question.id}
                            className={`rounded-2xl border transition ${
                              isRevised
                                ? 'border-emerald-500/30 bg-[#0a131f]'
                                : 'border-slate-800 bg-[#0b1120]'
                            }`}
                          >
                            {/* Card Header */}
                            <div className="p-4 sm:p-5">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 space-y-2">
                                  {/* Tag Row */}
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                                      {question.subject} • {question.topic}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                                      <AlertCircle className="h-3 w-3" />
                                      {mistakeMeta.label}
                                    </span>
                                    <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] text-indigo-300">
                                      {verdictMeta.shortLabel}
                                    </span>
                                    {entry.wrongCount > 1 && (
                                      <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                        Missed {entry.wrongCount}×
                                      </span>
                                    )}
                                  </div>

                                  {/* Question Preview Stem */}
                                  <p className="text-sm font-medium leading-relaxed text-slate-100">
                                    <TrapHighlighter
                                      text={question.question_text}
                                      trapKeywords={question.trap_keywords}
                                      active={true}
                                    />
                                  </p>

                                  {/* Concept Cluster & Meta */}
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                                    <span>
                                      Cluster:{' '}
                                      <strong className="text-slate-200">
                                        {question.concept_cluster}
                                      </strong>
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                      <Clock className="h-3 w-3 text-indigo-400" />
                                      {(
                                        latestResult.telemetry.time_spent_ms /
                                        1000
                                      ).toFixed(1)}
                                      s
                                    </span>
                                    <Link
                                      href={`/report/${entry.lastAttemptId}`}
                                      className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200"
                                    >
                                      View Attempt Report
                                      <ExternalLink className="h-3 w-3" />
                                    </Link>
                                  </div>
                                </div>

                                {/* Right Action Controls: Mark Revised + Expand */}
                                <div className="flex shrink-0 items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleRevised(question.id)
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                      isRevised
                                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-500/40 hover:text-emerald-200'
                                    }`}
                                  >
                                    {isRevised ? (
                                      <>
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                        Revised
                                      </>
                                    ) : (
                                      <>
                                        <Circle className="h-3.5 w-3.5 text-slate-400" />
                                        Mark Revised
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleExpand(question.id)
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                                  >
                                    {isExpanded ? (
                                      <>
                                        Hide
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      </>
                                    ) : (
                                      <>
                                        Inspect
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Expanded Deep-Dive Panel */}
                            {isExpanded && (
                              <div className="space-y-4 border-t border-slate-800/80 bg-slate-950/50 p-4 sm:p-5">
                                {/* Timeline */}
                                {timelineSteps.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-[11px] text-slate-300">
                                    <History className="h-3.5 w-3.5 text-amber-400" />
                                    {timelineSteps.join(' • ')}
                                  </div>
                                )}

                                {/* Statements */}
                                {question.statements.length > 0 && (
                                  <div className="space-y-2">
                                    {question.statements.map((stmt) => (
                                      <div
                                        key={stmt.id}
                                        className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:flex-row sm:items-start sm:justify-between"
                                      >
                                        <p className="text-xs leading-relaxed text-slate-200">
                                          <span className="mr-2 font-mono font-bold text-indigo-300">
                                            {stmt.id}.
                                          </span>
                                          <TrapHighlighter
                                            text={stmt.text}
                                            trapKeywords={
                                              question.trap_keywords
                                            }
                                            active={true}
                                          />
                                        </p>
                                        {typeof stmt.is_correct ===
                                          'boolean' && (
                                          <span
                                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                              stmt.is_correct
                                                ? 'border-emerald-500/30 text-emerald-300'
                                                : 'border-rose-500/30 text-rose-300'
                                            }`}
                                          >
                                            {stmt.is_correct
                                              ? 'TRUE'
                                              : 'FALSE'}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Options Comparison */}
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {question.options.map((opt) => {
                                    const isOfficial =
                                      opt.key === question.correct_option;
                                    const isSelected =
                                      opt.key ===
                                      latestResult.telemetry.selected_option;
                                    return (
                                      <div
                                        key={opt.key}
                                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                          isOfficial
                                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100'
                                            : isSelected
                                              ? 'border-rose-500/50 bg-rose-500/10 text-rose-100'
                                              : 'border-slate-800 bg-slate-900/40 text-slate-400'
                                        }`}
                                      >
                                        <span>
                                          <strong className="mr-1.5 font-mono">
                                            ({opt.key})
                                          </strong>
                                          {opt.text}
                                        </span>
                                        {isOfficial && (
                                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200">
                                            Correct
                                          </span>
                                        )}
                                        {isSelected && !isOfficial && (
                                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] text-rose-200">
                                            Your Pick
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>

                                {/* Explanation & Remedy */}
                                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                                    <BookOpen className="h-3.5 w-3.5" />
                                    Explanation &amp; Behavioral Fix
                                  </div>
                                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                                    {question.explanation}
                                  </p>
                                  <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                                    <strong>Fix Rule:</strong>{' '}
                                    {mistakeMeta.remedy}
                                  </p>
                                </div>

                                {parentPyq && (
                                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-3.5">
                                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                                      <GitBranch className="h-3.5 w-3.5" />
                                      Linked Parent UPSC PYQ (
                                      {parentPyq.year ?? 'Archive'}) —{' '}
                                      {parentPyq.topic}
                                    </div>
                                    <p className="mt-1 text-xs text-slate-300">
                                      {parentPyq.question_text}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
        </>
        )}
      </main>

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        triggerFeature="MISTAKE_VAULT"
        defaultTier="COMPLETE_PRO"
        onUpgradeSuccess={async (updatedProfile) => {
          setProfile(updatedProfile);
          setProfileSource('supabase');
          setUpgradeModalOpen(false);
          const [attemptsRes, revisionsRes] = await Promise.all([
            getAllAttemptsWithTelemetry(),
            loadMistakeRevisionMap(),
          ]);
          setAttempts(attemptsRes.attempts);
          setTelemetryByAttemptId(attemptsRes.telemetryByAttemptId);
          setRevisionMap(revisionsRes.revisionMap);
        }}
      />
    </div>
  );
}
