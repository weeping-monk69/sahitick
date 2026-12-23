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
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { SignalPill } from '@/components/signals/SignalPill';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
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
import { uiCopy } from '@/lib/i18n/uiCopy';
import { formatQuestionForDisplay } from '@/lib/questionFormatter';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import {
  ALL_SIGNAL_CODES,
  SIGNAL_DEFINITIONS,
  getQuestionSignals,
  type SignalCode,
} from '@/lib/signals';
import {
  fetchSyllabusTrends,
  getAllLocalPracticeQuestions,
  getLocalMicroThemeLabelMap,
} from '@/lib/exploreData';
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

type GroupByMode =
  | 'subject'
  | 'micro_theme'
  | 'concept_cluster'
  | 'mistake_category';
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
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.mistakeVault;
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [telemetryByAttemptId, setTelemetryByAttemptId] = useState<
    Record<string, QuestionTelemetry[]>
  >({});
  const [allQuestions, setAllQuestions] = useState<Question[]>(() => [
    ...SEED_QUESTIONS,
    ...getAllLocalPracticeQuestions(),
  ]);
  const [microThemeLabels, setMicroThemeLabels] = useState<
    Record<string, { name: string; name_hi: string | null; subject: string; theme: string }>
  >(() => getLocalMicroThemeLabelMap());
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
  const [microThemeFilter, setMicroThemeFilter] = useState<string>('ALL');
  const [mistakeFilter, setMistakeFilter] = useState<'ALL' | MistakeCategory>(
    'ALL'
  );
  const [signalFilter, setSignalFilter] = useState<'ALL' | SignalCode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    async function load() {
      const [attemptsRes, catalogRes, profileRes, revisionsRes, trendsRes] =
        await Promise.all([
          getAllAttemptsWithTelemetry(),
          getQuizzesWithMeta(),
          getActiveProfile(),
          loadMistakeRevisionMap(),
          fetchSyllabusTrends().catch(() => ({
            subjects: [],
            source: 'local' as const,
          })),
        ]);
      if (!active) return;

      setAttempts(attemptsRes.attempts);
      setTelemetryByAttemptId(attemptsRes.telemetryByAttemptId);
      setProfile(profileRes.profile);
      setProfileSource(profileRes.source);
      setRevisionMap(revisionsRes.revisionMap);

      const labelMap = { ...getLocalMicroThemeLabelMap() };
      for (const s of trendsRes.subjects) {
        for (const t of s.themes) {
          for (const mt of t.micro_themes) {
            labelMap[mt.id] = {
              name: mt.name,
              name_hi: mt.name_hi,
              subject: s.name,
              theme: t.name,
            };
          }
        }
      }
      setMicroThemeLabels(labelMap);

      const merged = new Map<string, Question>();
      for (const q of SEED_QUESTIONS) merged.set(q.id, q);
      for (const q of getAllLocalPracticeQuestions()) merged.set(q.id, q);
      for (const q of catalogRes.questions) merged.set(q.id, q);
      setAllQuestions(Array.from(merged.values()));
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

  const vaultEntries = useMemo<MistakeVaultEntry[]>(() => {
    let sourceAttempts = attempts;
    let sourceTelemetry = telemetryByAttemptId;

    if (sourceAttempts.length === 0 && useSamplePreview) {
      const demo = buildDemoDiagnosticAttempt();
      sourceAttempts = [demo.attempt];
      sourceTelemetry = { [demo.attempt.id]: demo.telemetryRows };
    }

    const sortedAttempts = [...sourceAttempts].sort((a, b) =>
      (b.submitted_at ?? b.started_at).localeCompare(
        a.submitted_at ?? a.started_at
      )
    );

    const entryByQuestionId = new Map<string, MistakeVaultEntry>();

    for (const att of sortedAttempts) {
      const rows = sourceTelemetry[att.id] ?? [];
      if (rows.length === 0) continue;

      const quiz = att.quiz_id ? quizLookup.get(att.quiz_id) : undefined;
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
            lastQuizTitle:
              att.session_title ?? quiz?.title ?? 'UPSC Prelims Attempt',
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

  const availableMicroThemes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of vaultEntries) {
      const mtId = entry.question.micro_theme_id;
      if (mtId) {
        counts.set(mtId, (counts.get(mtId) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({
        id,
        label: microThemeLabels[id]?.name ?? 'Micro-Theme',
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [vaultEntries, microThemeLabels]);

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
        microThemeFilter !== 'ALL' &&
        entry.question.micro_theme_id !== microThemeFilter
      ) {
        return false;
      }
      if (
        mistakeFilter !== 'ALL' &&
        entry.mistakeCategory !== mistakeFilter
      ) {
        return false;
      }
      if (signalFilter !== 'ALL') {
        const qSignals = getQuestionSignals(entry.question);
        if (!qSignals.includes(signalFilter)) return false;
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
    microThemeFilter,
    mistakeFilter,
    signalFilter,
    searchQuery,
  ]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        title: string;
        subtitle?: string;
        items: MistakeVaultEntry[];
      }
    >();

    for (const entry of filteredEntries) {
      let key = '';
      let title = '';
      let subtitle: string | undefined;

      if (groupBy === 'subject') {
        key = entry.question.subject;
        title = entry.question.subject;
        subtitle = 'Grouped by UPSC GS-1 Subject';
      } else if (groupBy === 'micro_theme') {
        const mtId = entry.question.micro_theme_id;
        const meta = mtId ? microThemeLabels[mtId] : null;
        key = mtId ?? `topic:${entry.question.topic}`;
        title = meta ? pickLang(lang, meta.name, meta.name_hi) : entry.question.topic;
        subtitle = meta
          ? `${meta.subject} • ${meta.theme}`
          : `${entry.question.subject} • ${entry.question.module_name}`;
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
  }, [filteredEntries, groupBy, microThemeLabels, lang]);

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
        <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
        <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
          Hydrating your personal Mistake Vault…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="hidden items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876] sm:flex">
                <BookMarked className="h-3 w-3" />
                {copy.eyebrow}
              </div>
              <h1
                className={`truncate text-sm font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${
                  isHi ? 'font-devanagari' : ''
                }`}
              >
                {copy.title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href={`/report/${attempts[0]?.id ?? DEMO_ATTEMPT_ID}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 text-xs font-medium text-[#1A1815] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] sm:px-3 ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              <Activity className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              <span className="hidden sm:inline">{copy.latestReport}</span>
              <span className="sm:hidden">{copy.report}</span>
            </Link>
            <Link
              href="/#test-hub"
              className={`inline-flex items-center gap-1.5 rounded-lg bg-[#1A1815] px-2.5 py-1.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] sm:px-3 ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              {copy.testHub}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {!canAccessMistakeVault(authenticatedProfile) ? (
          <section className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_6px_24px_rgba(26,24,21,0.06)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#14532D] dark:bg-[#34A876]"
            />
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                <Lock className="h-5 w-5" />
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                {copy.proFeature}
              </div>
              <h2
                className={`mt-4 text-2xl leading-[1.12] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayHeadingFont}`}
              >
                {copy.unlockTitle}
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm">
                {vaultEntries.length > 0 ? (
                  <>
                    We have already captured{' '}
                    <strong className="font-mono text-[#B45309] tabular-nums dark:text-[#D99B43]">
                      {vaultEntries.length} wrong question
                      {vaultEntries.length === 1 ? '' : 's'}
                    </strong>{' '}
                    from your attempts—classified by 8-Signal Mistake Trigger,
                    Subject, and PYQ Concept Cluster. Upgrade to SahiTick Pro to
                    inspect every trap highlight and track revisions.
                  </>
                ) : (
                  <>
                    Every wrong question across your mocks and drills is
                    automatically organized by Subject, PYQ Concept Cluster, and
                    8-Signal Mistake Trigger with persistent revision tracking.
                  </>
                )}
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(true)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-6 py-3 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] sm:text-sm ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-[#D99B43]" />
                  {copy.unlockCta}
                </button>
                <Link
                  href={`/report/${attempts[0]?.id ?? DEMO_ATTEMPT_ID}`}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-5 py-3 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6] sm:text-sm ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <Activity className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
                  {copy.viewFreeReport}
                </Link>
              </div>
            </div>

            {/* Locked Preview Skeleton Cards */}
            <div className="mt-9 grid grid-cols-1 gap-3 opacity-85 sm:grid-cols-3">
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
                  className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]/75"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    <span>{card.label}</span>
                    <Lock className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    {card.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* Top Overview & Revision Progress Banner */}
            <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#14532D]/25 bg-[#14532D]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                    <Layers className="h-3.5 w-3.5" />
                    Auto-Populated from{' '}
                    {attempts.length > 0
                      ? `${attempts.length} Saved Attempt${attempts.length === 1 ? '' : 's'}`
                      : useSamplePreview
                        ? 'Sample Preview Attempt'
                        : 'All Past Attempts'}
                  </div>
                  <h2
                    className={`mt-3 text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${displayHeadingFont}`}
                  >
                    {copy.heroTitle}
                  </h2>
                  <p
                    className={`mt-1.5 max-w-2xl text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                  >
                    {copy.heroSubtitle}
                  </p>
                </div>

                {/* Revision Progress Widget */}
                <div className="w-full max-w-xs rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]/75">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-medium text-[#1A1815] dark:text-[#E5DFD3] ${
                        isHi ? 'font-devanagari' : ''
                      }`}
                    >
                      {copy.revisionProgress}
                    </span>
                    <span className="font-mono font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                      {revisedCount} / {vaultEntries.length} ({revisionPct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
                    <div
                      className="h-full rounded-full bg-[#14532D] transition-all dark:bg-[#34A876]"
                      style={{ width: `${revisionPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    <span>{vaultEntries.length - revisedCount} Pending</span>
                    <span>{revisedCount} Revised</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Empty State */}
            {vaultEntries.length === 0 ? (
              <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-8 text-center shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#14532D]/25 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                  <BookMarked className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  Your Mistake Vault Is Clean
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                  Complete any diagnostic mock or PYQ drill and every wrong
                  answer will auto-populate here grouped by Subject, Concept
                  Cluster, and Mistake Category.
                </p>
                <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                  <Link
                    href={`/quiz/${QUIZ_IDS.FREE_DIAGNOSTIC_MOCK}?mode=exam`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Take Free Diagnostic Mock
                  </Link>
                  <button
                    type="button"
                    onClick={() => setUseSamplePreview(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-4 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6]"
                  >
                    Preview Sample Mistake Vault
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* Grouping, Search & Filter Controls */}
                <section className="space-y-3.5 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-5">
                  {/* Row 1: Group By Switcher + Search */}
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                        {copy.groupBy}
                      </span>
                      {(
                        [
                          { key: 'subject', label: copy.subject },
                          {
                            key: 'micro_theme',
                            label: isHi ? 'माइक्रो-थीम' : 'Micro-Theme',
                          },
                          {
                            key: 'concept_cluster',
                            label: copy.conceptCluster,
                          },
                          {
                            key: 'mistake_category',
                            label: copy.mistakeCategory,
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setGroupBy(opt.key)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            isHi ? 'font-devanagari' : ''
                          } ${
                            groupBy === opt.key
                              ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
                              : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full md:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search topic, cluster, trap word…"
                        className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-9 pr-3 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
                      />
                    </div>
                  </div>

                  {/* Row 2: Revision Status & Subject Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                    <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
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
                            ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}

                    <span className="mx-2 hidden h-4 w-px bg-[#DED5C3] dark:bg-[#2E2A24] sm:inline-block" />

                    <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                      Subject:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubjectFilter('ALL')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        subjectFilter === 'ALL'
                          ? 'bg-[#EDE6D6] font-semibold text-[#1A1815] ring-1 ring-[#14532D]/40 dark:bg-[#26231E] dark:text-[#F3EFE6] dark:ring-[#34A876]/40'
                          : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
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
                            ? 'bg-[#EDE6D6] font-semibold text-[#1A1815] ring-1 ring-[#14532D]/40 dark:bg-[#26231E] dark:text-[#F3EFE6] dark:ring-[#34A876]/40'
                            : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        {subj} ({count})
                      </button>
                    ))}
                  </div>

                  {/* Row 2b: Micro-Theme Filter Pills (shown when micro-theme mistakes exist) */}
                  {availableMicroThemes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                      <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                        <Layers className="h-3 w-3" />
                        {isHi ? 'माइक्रो-थीम:' : 'Micro-Theme:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMicroThemeFilter('ALL')}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          microThemeFilter === 'ALL'
                            ? 'bg-[#14532D]/15 font-semibold text-[#14532D] ring-1 ring-[#14532D]/35 dark:bg-[#34A876]/20 dark:text-[#6EE7B7] dark:ring-[#34A876]/40'
                            : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        All
                      </button>
                      {availableMicroThemes.map((mt) => (
                        <button
                          key={mt.id}
                          type="button"
                          onClick={() => setMicroThemeFilter(mt.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                            microThemeFilter === mt.id
                              ? 'bg-[#14532D]/15 font-semibold text-[#14532D] ring-1 ring-[#14532D]/35 dark:bg-[#34A876]/20 dark:text-[#6EE7B7] dark:ring-[#34A876]/40'
                              : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }`}
                        >
                          {mt.label} ({mt.count})
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Row 3: Mistake Category Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                    <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                      <Tag className="h-3 w-3" />
                      Mistake:
                    </span>
                    <button
                      type="button"
                      onClick={() => setMistakeFilter('ALL')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        mistakeFilter === 'ALL'
                          ? 'bg-[#B91C1C]/15 font-semibold text-[#991B1B] ring-1 ring-[#B91C1C]/35 dark:bg-[#E06C65]/20 dark:text-[#F2ABA6] dark:ring-[#E06C65]/40'
                          : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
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
                            ? 'bg-[#B91C1C]/15 font-semibold text-[#991B1B] ring-1 ring-[#B91C1C]/35 dark:bg-[#E06C65]/20 dark:text-[#F2ABA6] dark:ring-[#E06C65]/40'
                            : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        {MISTAKE_CATEGORY_META[category].shortLabel} ({count})
                      </button>
                    ))}
                  </div>

                  {/* Row 4: 8-Signal Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3] pt-3 dark:border-[#2E2A24]">
                    <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                      <Sparkles className="h-3 w-3" />
                      Signal:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSignalFilter('ALL')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        signalFilter === 'ALL'
                          ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                          : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      All Signals
                    </button>
                    {ALL_SIGNAL_CODES.map((code) => {
                      const def = SIGNAL_DEFINITIONS[code];
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSignalFilter(code)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                            isHi ? 'font-devanagari' : ''
                          } ${
                            signalFilter === code
                              ? 'bg-[#14532D]/15 font-semibold text-[#14532D] ring-1 ring-[#14532D]/40 dark:bg-[#34A876]/20 dark:text-[#6EE7B7] dark:ring-[#34A876]/40'
                              : 'border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }`}
                        >
                          {isHi ? def.labelHi : def.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Grouped Error Cards */}
                {groupedEntries.length === 0 ? (
                  <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-8 text-center dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                    <p className="text-sm font-medium text-[#1A1815] dark:text-[#E5DFD3]">
                      No mistakes match your current filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRevisionFilter('ALL');
                        setSubjectFilter('ALL');
                        setMistakeFilter('ALL');
                        setSignalFilter('ALL');
                        setSearchQuery('');
                      }}
                      className="mt-3 rounded-lg border border-[#14532D]/35 bg-[#14532D]/10 px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#14532D]/15 dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedEntries.map((group) => (
                      <section key={group.key} className="space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED5C3] pb-2 dark:border-[#2E2A24]">
                          <div>
                            <h3 className="text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-base">
                              {group.title}
                            </h3>
                            {group.subtitle && (
                              <p className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                                {group.subtitle}
                              </p>
                            )}
                          </div>
                          <span className="rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-0.5 font-mono text-[11px] text-[#5C564C] tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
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
                              ? questionLookup.get(question.parent_pyq_id) ??
                                null
                              : null;
                            const signals = getQuestionSignals(question);
                            const formattedQ = formatQuestionForDisplay(
                              question,
                              lang
                            );
                            const activeTrapKeywords = getDisplayTrapKeywords(
                              question,
                              lang,
                              formattedQ
                            );
                            const useHindiOpts =
                              isHi &&
                              Array.isArray(question.options_hi) &&
                              question.options_hi.length > 0;

                            return (
                              <article
                                key={question.id}
                                className={`rounded-2xl border shadow-[0_1px_2px_rgba(26,24,21,0.04)] transition ${
                                  isRevised
                                    ? 'border-[#14532D]/35 bg-[#FBF8F1] dark:border-[#34A876]/35 dark:bg-[#1D1B18]'
                                    : 'border-[#DED5C3] bg-[#FBF8F1] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/40'
                                }`}
                              >
                                {/* Card Header */}
                                <div className="p-4 sm:p-5">
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0 space-y-2">
                                      {/* Tag Row */}
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                                          {question.subject} • {question.topic}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                                          <AlertCircle className="h-3 w-3" />
                                          {mistakeMeta.label}
                                        </span>
                                        <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                                          {verdictMeta.shortLabel}
                                        </span>
                                        {entry.wrongCount > 1 && (
                                          <span className="rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                                            Missed {entry.wrongCount}×
                                          </span>
                                        )}
                                        {signals.map((code) => (
                                          <SignalPill key={code} code={code} />
                                        ))}
                                      </div>

                                      {/* Question Preview Stem */}
                                      <p
                                        className={`whitespace-pre-line text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${
                                          formattedQ.isHindiStem ? langFont : ''
                                        }`}
                                      >
                                        <TrapHighlighter
                                          text={formattedQ.openingStem}
                                          trapKeywords={activeTrapKeywords}
                                          active={true}
                                        />
                                      </p>

                                      {/* Concept Cluster & Meta */}
                                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                                        <span>
                                          Cluster:{' '}
                                          <strong className="text-[#1A1815] dark:text-[#E5DFD3]">
                                            {question.concept_cluster}
                                          </strong>
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                          <Clock className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
                                          {(
                                            latestResult.telemetry
                                              .time_spent_ms / 1000
                                          ).toFixed(1)}
                                          s
                                        </span>
                                        <Link
                                          href={`/report/${entry.lastAttemptId}`}
                                          className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
                                        >
                                          View Attempt Report
                                          <ExternalLink className="h-3 w-3" />
                                        </Link>
                                      </div>
                                    </div>

                                    {/* Right Action Controls */}
                                    <div className="flex shrink-0 items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleRevised(question.id)
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                          isRevised
                                            ? 'border-[#14532D]/40 bg-[#14532D]/12 text-[#14532D] hover:bg-[#14532D]/20 dark:border-[#34A876]/45 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                                            : 'border-[#DED5C3] bg-[#EDE6D6] text-[#1A1815] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                                        }`}
                                      >
                                        {isRevised ? (
                                          <>
                                            <CheckCircle2 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                                            Revised
                                          </>
                                        ) : (
                                          <>
                                            <Circle className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
                                            Mark Revised
                                          </>
                                        )}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleExpand(question.id)
                                        }
                                        className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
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
                                  <div className="space-y-4 border-t border-[#DED5C3] bg-[#F6F1E7]/75 p-4 dark:border-[#2E2A24] dark:bg-[#141311]/70 sm:p-5">
                                    {timelineSteps.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2 font-mono text-[11px] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]">
                                        <History className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                                        {timelineSteps.join(' • ')}
                                      </div>
                                    )}

                                    {formattedQ.displayStatements.length > 0 && (
                                      <div className="space-y-2">
                                        {formattedQ.displayStatements.map(
                                          (stmt) => (
                                            <div
                                              key={stmt.id}
                                              className="flex flex-col gap-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-start sm:justify-between"
                                            >
                                              <p
                                                className={`text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] ${
                                                  formattedQ.isHindiStatements
                                                    ? langFont
                                                    : ''
                                                }`}
                                              >
                                                <span className="mr-2 font-mono font-semibold text-[#14532D] dark:text-[#34A876]">
                                                  {stmt.id}.
                                                </span>
                                                <TrapHighlighter
                                                  text={stmt.text}
                                                  trapKeywords={
                                                    activeTrapKeywords
                                                  }
                                                  active={true}
                                                />
                                              </p>
                                              {typeof stmt.is_correct ===
                                                'boolean' && (
                                                <span
                                                  className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                                    stmt.is_correct
                                                      ? 'border-[#14532D]/30 text-[#14532D] dark:border-[#34A876]/35 dark:text-[#34A876]'
                                                      : 'border-[#B91C1C]/30 text-[#B91C1C] dark:border-[#E06C65]/35 dark:text-[#E06C65]'
                                                  }`}
                                                >
                                                  {stmt.is_correct
                                                    ? 'TRUE'
                                                    : 'FALSE'}
                                                </span>
                                              )}
                                            </div>
                                          )
                                        )}
                                      </div>
                                    )}

                                    {formattedQ.closingPrompt && (
                                      <p
                                        className={`whitespace-pre-line text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${
                                          formattedQ.isHindiStem ? langFont : ''
                                        }`}
                                      >
                                        <TrapHighlighter
                                          text={formattedQ.closingPrompt}
                                          trapKeywords={activeTrapKeywords}
                                          active={true}
                                        />
                                      </p>
                                    )}

                                    {/* Options Comparison */}
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                      {question.options.map((opt, oIdx) => {
                                        const hiOpt = useHindiOpts
                                          ? question.options_hi!.find(
                                              (o) => o.key === opt.key
                                            ) ?? question.options_hi![oIdx]
                                          : null;
                                        const optText =
                                          hiOpt && hiOpt.text.trim().length > 0
                                            ? hiOpt.text
                                            : opt.text;
                                        const isOfficial =
                                          opt.key === question.correct_option;
                                        const isSelected =
                                          opt.key ===
                                          latestResult.telemetry
                                            .selected_option;
                                        return (
                                          <div
                                            key={opt.key}
                                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                              isOfficial
                                                ? 'border-[#14532D]/45 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/45 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                                                : isSelected
                                                  ? 'border-[#B91C1C]/45 bg-[#B91C1C]/10 text-[#991B1B] dark:border-[#E06C65]/45 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]'
                                                  : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]'
                                            }`}
                                          >
                                            <span className={langFont}>
                                              <strong className="mr-1.5 font-mono">
                                                ({opt.key})
                                              </strong>
                                              {optText}
                                            </span>
                                            {isOfficial && (
                                              <span className="rounded bg-[#14532D]/15 px-1.5 py-0.5 font-mono text-[10px] dark:bg-[#34A876]/20">
                                                Correct
                                              </span>
                                            )}
                                            {isSelected && !isOfficial && (
                                              <span className="rounded bg-[#B91C1C]/15 px-1.5 py-0.5 font-mono text-[10px] dark:bg-[#E06C65]/20">
                                                Your Pick
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {/* Explanation & Remedy */}
                                    <div className="rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                                        <BookOpen className="h-3.5 w-3.5" />
                                        Explanation &amp; Behavioral Fix
                                      </div>
                                      <p
                                        className={`mt-1.5 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] ${langFont}`}
                                      >
                                        {pickLang(
                                          lang,
                                          question.explanation,
                                          question.explanation_hi
                                        )}
                                      </p>
                                      <p className="mt-2 rounded-lg border border-[#B45309]/25 bg-[#B45309]/10 px-3 py-2 text-[11px] text-[#92400E] dark:border-[#D99B43]/30 dark:bg-[#D99B43]/12 dark:text-[#F3D19B]">
                                        <strong>Fix Rule:</strong>{' '}
                                        {mistakeMeta.remedy}
                                      </p>
                                    </div>

                                    {parentPyq && (
                                      <div className="rounded-xl border border-[#14532D]/25 bg-[#14532D]/[0.05] p-3.5 dark:border-[#34A876]/30 dark:bg-[#34A876]/10">
                                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
                                          <GitBranch className="h-3.5 w-3.5" />
                                          Linked Parent UPSC PYQ (
                                          {parentPyq.year ?? 'Archive'}) —{' '}
                                          {parentPyq.topic}
                                        </div>
                                        <p className="mt-1 text-xs text-[#1A1815] dark:text-[#E5DFD3]">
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
