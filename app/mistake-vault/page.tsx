'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  GitBranch,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import UpgradeModal from '@/components/billing/UpgradeModal';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import LeakDetectorPanel from '@/components/mistake-vault/LeakDetectorPanel';
import PersonalRulebookCard from '@/components/mistake-vault/PersonalRulebookCard';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { SignalPill } from '@/components/signals/SignalPill';
import { QUIZ_IDS, SEED_QUESTIONS, SEED_QUIZZES } from '@/data/seed_data';
import { canAccessMistakeVault } from '@/lib/accessControl';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import {
  buildDemoDiagnosticAttempt,
  createFixMyLeaksQuiz,
  DEMO_ATTEMPT_ID,
  getAllAttemptsWithTelemetry,
  loadMistakeRevisionMap,
  loadUserMistakesMap,
  recordUserMistakeRedrillPersisted,
  toggleMistakeRevisedPersisted,
  updateUserMistakeTagPersisted,
} from '@/lib/attemptStore';
import {
  formatOptionTimeline,
  MISTAKE_CATEGORY_META,
  MISTAKE_PRIORITY_ORDER,
  reanalyzePersistedAttempt,
  type AnalyzedQuestionResult,
} from '@/lib/diagnosticEngine';
import {
  computeLeakDetectorMetrics,
  deriveDefaultErrorTag,
  generatePersonalRulebook,
  isMistakeDueNow,
  MISTAKE_ERROR_TAGS,
  RECALL_STAGE_META,
  type MistakeCaptureReason,
  type MistakeErrorTag,
  type RecallStage,
  type UserMistakeRecord,
} from '@/lib/mistakeVaultEngine';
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
type VaultRecallTab = 'DUE' | 'ACTIVE' | 'FIXED' | 'ALL';

interface MistakeVaultEntry {
  question: Question;
  latestResult: AnalyzedQuestionResult;
  mistakeCategory: MistakeCategory;
  captureReason: MistakeCaptureReason;
  errorTag: MistakeErrorTag;
  recallStage: RecallStage;
  nextReviewAt: string;
  isDueNow: boolean;
  wrongCount: number;
  lastAttemptId: string;
  lastQuizTitle: string;
  lastTimestamp: string;
}

export default function MistakeVaultPage() {
  const router = useRouter();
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
    Record<
      string,
      { name: string; name_hi: string | null; subject: string; theme: string }
    >
  >(() => getLocalMicroThemeLabelMap());
  const [allQuizzes, setAllQuizzes] = useState<Quiz[]>(SEED_QUIZZES);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [revisionMap, setRevisionMap] = useState<Record<string, string>>({});
  const [userMistakesMap, setUserMistakesMap] = useState<
    Record<string, UserMistakeRecord>
  >({});
  const [loading, setLoading] = useState(true);
  const [useSamplePreview, setUseSamplePreview] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [launchingFixLeaks, setLaunchingFixLeaks] = useState(false);
  const [fixLeaksError, setFixLeaksError] = useState<string | null>(null);

  // Interactive controls
  const [groupBy, setGroupBy] = useState<GroupByMode>('subject');
  const [recallTab, setRecallTab] = useState<VaultRecallTab>('ACTIVE');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [microThemeFilter, setMicroThemeFilter] = useState<string>('ALL');
  const [mistakeFilter, setMistakeFilter] = useState<'ALL' | MistakeCategory>(
    'ALL'
  );
  const [errorTagFilter, setErrorTagFilter] = useState<
    'ALL' | MistakeErrorTag
  >('ALL');
  const [signalFilter, setSignalFilter] = useState<'ALL' | SignalCode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const moreFiltersRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [
        attemptsRes,
        catalogRes,
        profileRes,
        revisionsRes,
        mistakesRes,
        trendsRes,
      ] = await Promise.all([
        getAllAttemptsWithTelemetry(),
        getQuizzesWithMeta(),
        getActiveProfile(),
        loadMistakeRevisionMap(),
        loadUserMistakesMap(),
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
      setUserMistakesMap(mistakesRes.mistakesMap);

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

  useEffect(() => {
    if (!moreFiltersOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        moreFiltersRef.current &&
        !moreFiltersRef.current.contains(e.target as Node)
      ) {
        setMoreFiltersOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreFiltersOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreFiltersOpen]);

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

  const effectiveAttemptsBundle = useMemo(() => {
    if (attempts.length === 0 && useSamplePreview) {
      const demo = buildDemoDiagnosticAttempt();
      return {
        attempts: [demo.attempt],
        telemetryByAttemptId: { [demo.attempt.id]: demo.telemetryRows },
      };
    }
    return { attempts, telemetryByAttemptId };
  }, [attempts, telemetryByAttemptId, useSamplePreview]);

  const leakMetrics = useMemo(
    () =>
      computeLeakDetectorMetrics({
        attempts: effectiveAttemptsBundle.attempts,
        telemetryByAttemptId: effectiveAttemptsBundle.telemetryByAttemptId,
        questionLookup,
      }),
    [effectiveAttemptsBundle, questionLookup]
  );

  const personalRulebook = useMemo(() => {
    const weakMtId = leakMetrics.weakestMicroTheme?.id ?? null;
    const weakMtName = weakMtId
      ? microThemeLabels[weakMtId]?.name ?? null
      : null;
    return generatePersonalRulebook(leakMetrics, weakMtName);
  }, [leakMetrics, microThemeLabels]);

  const vaultEntries = useMemo<MistakeVaultEntry[]>(() => {
    const sourceAttempts = effectiveAttemptsBundle.attempts;
    const sourceTelemetry = effectiveAttemptsBundle.telemetryByAttemptId;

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
        const isWrong = res.is_correct === false;
        const isLowConfOrFiftyFifty =
          res.telemetry.selected_option !== null &&
          (res.telemetry.confidence_tag === 'GUESS' ||
            res.telemetry.confidence_tag === 'FIFTY_FIFTY');

        if (!isWrong && !isLowConfOrFiftyFifty) continue;

        const category: MistakeCategory =
          res.mistake_category ??
          (res.telemetry.confidence_tag === 'FIFTY_FIFTY'
            ? 'FIFTY_FIFTY_CONVERSION_FAIL'
            : res.telemetry.confidence_tag === 'GUESS'
              ? 'BLIND_GUESS_PENALTY'
              : 'CONCEPTUAL_GAP');

        const captureReason: MistakeCaptureReason = isWrong
          ? 'wrong'
          : res.telemetry.confidence_tag === 'FIFTY_FIFTY'
            ? 'fifty_fifty_guess'
            : 'low_confidence';

        const persisted = userMistakesMap[res.question.id];
        const legacyRevised = Boolean(revisionMap[res.question.id]);
        const recallStage: RecallStage =
          persisted?.recall_stage ?? (legacyRevised ? 'fixed' : 'new');
        const nextReviewAt =
          persisted?.next_review_at ?? (att.submitted_at ?? att.started_at);
        const errorTag: MistakeErrorTag =
          persisted?.error_tag ??
          deriveDefaultErrorTag(category, res.telemetry.confidence_tag);

        const existing = entryByQuestionId.get(res.question.id);
        if (existing) {
          if (isWrong) existing.wrongCount += 1;
        } else {
          entryByQuestionId.set(res.question.id, {
            question: res.question,
            latestResult: res,
            mistakeCategory: category,
            captureReason,
            errorTag,
            recallStage,
            nextReviewAt,
            isDueNow: isMistakeDueNow({
              recall_stage: recallStage,
              next_review_at: nextReviewAt,
            }),
            wrongCount: persisted?.wrong_count ?? 1,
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
    effectiveAttemptsBundle,
    questionLookup,
    quizLookup,
    userMistakesMap,
    revisionMap,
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
      if (recallTab === 'DUE' && !entry.isDueNow) return false;
      if (recallTab === 'ACTIVE' && entry.recallStage === 'fixed') return false;
      if (recallTab === 'FIXED' && entry.recallStage !== 'fixed') return false;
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
      if (errorTagFilter !== 'ALL' && entry.errorTag !== errorTagFilter) {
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
    recallTab,
    subjectFilter,
    microThemeFilter,
    mistakeFilter,
    errorTagFilter,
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
      } else if (groupBy === 'micro_theme') {
        const mtId = entry.question.micro_theme_id;
        const meta = mtId ? microThemeLabels[mtId] : null;
        key = mtId ?? `topic:${entry.question.topic}`;
        title = meta
          ? pickLang(lang, meta.name, meta.name_hi)
          : entry.question.topic;
        subtitle = meta
          ? `${meta.subject} · ${meta.theme}`
          : `${entry.question.subject}`;
      } else if (groupBy === 'concept_cluster') {
        key = entry.question.concept_cluster;
        title = entry.question.concept_cluster;
        subtitle = entry.question.subject;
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

  const dueCount = useMemo(
    () => vaultEntries.filter((e) => e.isDueNow).length,
    [vaultEntries]
  );
  const fixedCount = useMemo(
    () => vaultEntries.filter((e) => e.recallStage === 'fixed').length,
    [vaultEntries]
  );
  const activeCount = vaultEntries.length - fixedCount;

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;

  const trapSelectValue =
    mistakeFilter !== 'ALL'
      ? `cat:${mistakeFilter}`
      : errorTagFilter !== 'ALL'
        ? `tag:${errorTagFilter}`
        : 'ALL';

  const handleTrapSelectChange = (value: string) => {
    if (value === 'ALL') {
      setMistakeFilter('ALL');
      setErrorTagFilter('ALL');
    } else if (value.startsWith('cat:')) {
      setMistakeFilter(value.slice(4) as MistakeCategory);
      setErrorTagFilter('ALL');
    } else if (value.startsWith('tag:')) {
      setErrorTagFilter(value.slice(4) as MistakeErrorTag);
      setMistakeFilter('ALL');
    }
  };

  const moreFilterCount =
    (microThemeFilter !== 'ALL' ? 1 : 0) +
    (signalFilter !== 'ALL' ? 1 : 0) +
    (groupBy !== 'subject' ? 1 : 0);

  const hasAnyFilter =
    subjectFilter !== 'ALL' ||
    mistakeFilter !== 'ALL' ||
    errorTagFilter !== 'ALL' ||
    microThemeFilter !== 'ALL' ||
    signalFilter !== 'ALL' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setRecallTab('ACTIVE');
    setSubjectFilter('ALL');
    setMicroThemeFilter('ALL');
    setMistakeFilter('ALL');
    setErrorTagFilter('ALL');
    setSignalFilter('ALL');
    setGroupBy('subject');
    setSearchQuery('');
    setMoreFiltersOpen(false);
  };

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

  async function handleSelectErrorTag(
    entry: MistakeVaultEntry,
    tag: MistakeErrorTag
  ) {
    const updated = await updateUserMistakeTagPersisted(
      entry.question.id,
      tag,
      userMistakesMap,
      {
        micro_theme_id: entry.question.micro_theme_id ?? null,
        capture_reason: entry.captureReason,
        recall_stage: entry.recallStage,
        trap_keywords: entry.question.trap_keywords ?? [],
        signal_tags: getQuestionSignals(entry.question),
        wrong_count: entry.wrongCount,
        last_attempt_id: entry.lastAttemptId,
        last_selected_option: entry.latestResult.telemetry.selected_option,
        last_confidence_tag: entry.latestResult.telemetry.confidence_tag,
        last_mistake_category: entry.mistakeCategory,
      }
    );
    setUserMistakesMap(updated);
  }

  async function handleRedrillOutcome(
    entry: MistakeVaultEntry,
    outcome: 'correct' | 'wrong'
  ) {
    const updated = await recordUserMistakeRedrillPersisted(
      entry.question.id,
      outcome,
      userMistakesMap,
      {
        micro_theme_id: entry.question.micro_theme_id ?? null,
        capture_reason: entry.captureReason,
        error_tag: entry.errorTag,
        recall_stage: entry.recallStage,
        trap_keywords: entry.question.trap_keywords ?? [],
        signal_tags: getQuestionSignals(entry.question),
        wrong_count: entry.wrongCount,
        last_attempt_id: entry.lastAttemptId,
        last_selected_option: entry.latestResult.telemetry.selected_option,
        last_confidence_tag: entry.latestResult.telemetry.confidence_tag,
        last_mistake_category: entry.mistakeCategory,
      }
    );
    setUserMistakesMap(updated);
  }

  async function handleLaunchFixMyLeaks() {
    setLaunchingFixLeaks(true);
    setFixLeaksError(null);
    try {
      if (isSupabaseConfigured && profileSource === 'supabase') {
        const res = await fetch('/api/quizzes/fix-my-leaks', {
          method: 'POST',
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (res.ok && data.url) {
          router.push(data.url);
          return;
        }
        if (res.status === 403) {
          setUpgradeModalOpen(true);
          return;
        }
        setFixLeaksError(
          data.error ?? 'Could not assemble a Fix-My-Leaks drill right now.'
        );
        return;
      }

      const dueIds = vaultEntries
        .filter((e) => e.recallStage !== 'fixed')
        .map((e) => e.question.id);
      const customQuiz = createFixMyLeaksQuiz({
        sourceAttemptId: attempts[0]?.id ?? 'vault',
        wrongQuestionIds: dueIds,
        allQuestions,
        targetCount: 15,
      });
      router.push(`/quiz/${customQuiz.id}?mode=practice`);
    } catch {
      setFixLeaksError('Network error while creating Fix-My-Leaks drill.');
    } finally {
      setLaunchingFixLeaks(false);
    }
  }

  function handleToggleExpand(questionId: string) {
    setExpandedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
        <SiteNavbar />
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-[#14532D] dark:text-[#34A876]" />
          <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
            Hydrating your Mistake Vault…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper-grid flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8">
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
              <h1
                className={`mt-4 text-2xl leading-[1.12] text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayHeadingFont}`}
              >
                {copy.unlockTitle}
              </h1>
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
                    inspect every trap highlight and run spaced recall.
                  </>
                ) : (
                  <>
                    Every wrong question across your mocks and drills is
                    automatically organized by Subject, PYQ Concept Cluster, and
                    8-Signal Mistake Trigger with spaced recall tracking.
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
          </section>
        ) : (
          <>
            {/* Quiet Editorial Header + Primary Fix My Leaks CTA */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1
                  className={`text-2xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayHeadingFont}`}
                >
                  {copy.title}
                </h1>
                <p
                  className={`mt-1 text-xs text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${langFont}`}
                >
                  {isHi
                    ? 'आपके सभी गलत और 50-50 प्रश्न — -0.66 लीक ऑडिट व स्पेस्ड रिकॉल के साथ।'
                    : 'Auto-captured -0.66 leaks, 50-50 misses, and spaced recall queue.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/report/${attempts[0]?.id ?? DEMO_ATTEMPT_ID}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3 py-2 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                >
                  <Activity className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  <span>{copy.latestReport}</span>
                </Link>

                <button
                  type="button"
                  disabled={launchingFixLeaks || vaultEntries.length === 0}
                  onClick={() => void handleLaunchFixMyLeaks()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] disabled:opacity-50 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
                >
                  {launchingFixLeaks ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {launchingFixLeaks ? 'Building Drill…' : 'Fix My Leaks'}
                  </span>
                </button>
              </div>
            </header>

            {fixLeaksError && (
              <div className="rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-4 py-2.5 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                {fixLeaksError}
              </div>
            )}

            {/* Single Quiet 3-Stat Hairline Strip */}
            <section
              aria-label="Mistake Vault summary"
              className="grid grid-cols-1 divide-y divide-[#DED5C3] rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] dark:divide-[#2E2A24] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
              <div className="px-4 py-3.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  -0.66 Bleed
                </div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-xl font-semibold text-[#B91C1C] dark:text-[#F2ABA6]">
                    -{leakMetrics.totalNegativeMarksLost.toFixed(2)}
                  </span>
                  <span className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    {leakMetrics.totalWrong} wrong
                  </span>
                </div>
              </div>

              <div className="px-4 py-3.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  50-50 Hit Rate &amp; What-If
                </div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-xl font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    {leakMetrics.fiftyFifty.attempted > 0
                      ? `${leakMetrics.fiftyFifty.hitRatePct.toFixed(0)}%`
                      : '—'}
                  </span>
                  {leakMetrics.whatIfScore.deltaPerAttempt > 0 && (
                    <span className="text-[11px] font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                      +{leakMetrics.whatIfScore.deltaPerAttempt.toFixed(1)}M
                      recoverable
                    </span>
                  )}
                </div>
              </div>

              <div className="px-4 py-3.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
                  Spaced Recall Queue
                </div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-xl font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                    {dueCount} due
                  </span>
                  <span className="text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                    {activeCount} active · {fixedCount} fixed
                  </span>
                </div>
              </div>
            </section>

            {/* Collapsible Rulebook & Deep Leak Diagnostics (Collapsed by Default) */}
            {vaultEntries.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                <button
                  type="button"
                  aria-expanded={analyticsOpen}
                  onClick={() => setAnalyticsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#EDE6D6]/40 dark:hover:bg-[#26231E]/50"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    <Sparkles className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                    <span>
                      Exam-Hall Rulebook &amp; Deep Leak Breakdown
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#5C564C] transition-transform dark:text-[#A39B8E] ${
                      analyticsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {analyticsOpen && (
                  <div className="space-y-4 border-t border-[#DED5C3] p-4 dark:border-[#2E2A24]">
                    <LeakDetectorPanel
                      metrics={leakMetrics}
                      dueCount={dueCount}
                      fixedCount={fixedCount}
                      activeCount={activeCount}
                      launchingFixLeaks={launchingFixLeaks}
                      fixLeaksError={fixLeaksError}
                      onLaunchFixMyLeaks={() => void handleLaunchFixMyLeaks()}
                    />
                    <PersonalRulebookCard rulebook={personalRulebook} />
                  </div>
                )}
              </section>
            )}

            {/* Empty State */}
            {vaultEntries.length === 0 ? (
              <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-8 text-center shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#14532D]/25 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#34A876]">
                  <BookMarked className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-base font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  Your Mistake Vault Is Clean
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                  Complete any diagnostic mock or Topic Explorer drill and every
                  wrong or 50-50 answer will auto-populate here for spaced
                  recall.
                </p>
                <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                  <Link
                    href={`/quiz/${QUIZ_IDS.FREE_DIAGNOSTIC_MOCK}?mode=exam`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Take Free Diagnostic Mock
                  </Link>
                  <button
                    type="button"
                    onClick={() => setUseSamplePreview(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#EDE6D6] px-4 py-2 text-xs font-semibold text-[#1A1815] transition hover:bg-[#E4DAC5] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#F3EFE6]"
                  >
                    Preview Sample Vault
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* Single Compact Inline Dropdown Toolbar */}
                <section
                  aria-label="Filter mistakes"
                  className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-2.5 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {/* 1. Subject Dropdown */}
                    <div className="relative min-w-[140px] flex-1 sm:flex-none">
                      <select
                        aria-label="Filter by Subject"
                        value={subjectFilter}
                        onChange={(e) => setSubjectFilter(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-3 pr-8 text-xs font-medium text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                      >
                        <option value="ALL">Subject: All</option>
                        {availableSubjects.map(([subj, count]) => (
                          <option key={subj} value={subj}>
                            {subj} ({count})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    </div>

                    {/* 2. Leak / Trap Type Dropdown */}
                    <div className="relative min-w-[165px] flex-1 sm:flex-none">
                      <select
                        aria-label="Filter by Leak or Trap Type"
                        value={trapSelectValue}
                        onChange={(e) => handleTrapSelectChange(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-3 pr-8 text-xs font-medium text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                      >
                        <option value="ALL">Leak / Trap: All</option>
                        {availableMistakes.length > 0 && (
                          <optgroup label="Diagnostic Leak Pattern">
                            {availableMistakes.map(({ category, count }) => (
                              <option
                                key={category}
                                value={`cat:${category}`}
                              >
                                {MISTAKE_CATEGORY_META[category].shortLabel} (
                                {count})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Error Root Cause">
                          {MISTAKE_ERROR_TAGS.map((tagOpt) => (
                            <option
                              key={tagOpt.key}
                              value={`tag:${tagOpt.key}`}
                            >
                              {tagOpt.label}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    </div>

                    {/* 3. Recall Status Dropdown */}
                    <div className="relative min-w-[140px] flex-1 sm:flex-none">
                      <select
                        aria-label="Filter by Recall Status"
                        value={recallTab}
                        onChange={(e) =>
                          setRecallTab(e.target.value as VaultRecallTab)
                        }
                        className="w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-3 pr-8 text-xs font-semibold text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                      >
                        <option value="DUE">Due Today ({dueCount})</option>
                        <option value="ACTIVE">Active ({activeCount})</option>
                        <option value="FIXED">Fixed ({fixedCount})</option>
                        <option value="ALL">All ({vaultEntries.length})</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    </div>

                    {/* 4. Secondary Controls Popover (Group By, Micro-Theme, 8-Signal) */}
                    <div ref={moreFiltersRef} className="relative">
                      <button
                        type="button"
                        aria-expanded={moreFiltersOpen}
                        onClick={() => setMoreFiltersOpen((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          moreFilterCount > 0 || moreFiltersOpen
                            ? 'border-[#14532D]/45 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/45 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>
                          More{moreFilterCount > 0 ? ` (${moreFilterCount})` : ''}
                        </span>
                      </button>

                      {moreFiltersOpen && (
                        <div className="absolute right-0 top-full z-40 mt-1.5 w-64 space-y-3 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 shadow-[0_14px_36px_rgba(26,24,21,0.14)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                          <div>
                            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                              Group By
                            </label>
                            <select
                              value={groupBy}
                              onChange={(e) =>
                                setGroupBy(e.target.value as GroupByMode)
                              }
                              className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                            >
                              <option value="subject">Subject</option>
                              <option value="micro_theme">Micro-Theme</option>
                              <option value="concept_cluster">
                                Concept Cluster
                              </option>
                              <option value="mistake_category">
                                Mistake Pattern
                              </option>
                            </select>
                          </div>

                          {availableMicroThemes.length > 0 && (
                            <div>
                              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                                Micro-Theme
                              </label>
                              <select
                                value={microThemeFilter}
                                onChange={(e) =>
                                  setMicroThemeFilter(e.target.value)
                                }
                                className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                              >
                                <option value="ALL">All Micro-Themes</option>
                                {availableMicroThemes.map((mt) => (
                                  <option key={mt.id} value={mt.id}>
                                    {mt.label} ({mt.count})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <div>
                            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                              8-Signal Tag
                            </label>
                            <select
                              value={signalFilter}
                              onChange={(e) =>
                                setSignalFilter(
                                  e.target.value as 'ALL' | SignalCode
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                            >
                              <option value="ALL">All Signals</option>
                              {ALL_SIGNAL_CODES.map((code) => {
                                const def = SIGNAL_DEFINITIONS[code];
                                return (
                                  <option key={code} value={code}>
                                    {isHi ? def.labelHi : def.labelEn}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 5. Compact Inline Search */}
                    <div className="relative min-w-[160px] flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search topic or trap word…"
                        className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-8 pr-7 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {hasAnyFilter && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                      >
                        <X className="h-3 w-3" />
                        Clear
                      </button>
                    )}
                  </div>
                </section>

                {/* Grouped Error Cards (Collapsed Explanations by Default) */}
                {groupedEntries.length === 0 ? (
                  <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-8 text-center dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                    <p className="text-sm font-medium text-[#1A1815] dark:text-[#E5DFD3]">
                      No mistakes match your current filters.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRecallTab('ALL');
                        setSubjectFilter('ALL');
                        setMicroThemeFilter('ALL');
                        setMistakeFilter('ALL');
                        setErrorTagFilter('ALL');
                        setSignalFilter('ALL');
                        setSearchQuery('');
                      }}
                      className="mt-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-1.5 text-xs font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                    >
                      Show All Mistakes
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {groupedEntries.map((group) => (
                      <section key={group.key} className="space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2 border-b border-[#DED5C3]/80 pb-1.5 dark:border-[#2E2A24]">
                          <h2 className="text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {group.title}
                            {group.subtitle && (
                              <span className="ml-2 text-xs font-normal text-[#5C564C] dark:text-[#A39B8E]">
                                {group.subtitle}
                              </span>
                            )}
                          </h2>
                          <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                            {group.items.length}
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {group.items.map((entry) => {
                            const { question, latestResult } = entry;
                            const isFixed = entry.recallStage === 'fixed';
                            const stageMeta =
                              RECALL_STAGE_META[entry.recallStage];
                            const isRevised =
                              isFixed || Boolean(revisionMap[question.id]);
                            const isExpanded = Boolean(
                              expandedIds[question.id]
                            );
                            const mistakeMeta =
                              MISTAKE_CATEGORY_META[entry.mistakeCategory];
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
                                className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] transition hover:border-[#14532D]/35 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/35"
                              >
                                {/* Compact Scannable Card Summary */}
                                <div className="p-4">
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      {/* Max 2 quiet metadata tags */}
                                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
                                        <span className="rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                                          {question.subject} · {question.topic}
                                        </span>
                                        {(() => {
                                          const badge = getQuestionSourceBadge({
                                            source_type: question.source_type,
                                            exam_year: question.exam_year,
                                            year: question.year,
                                            lang,
                                          });
                                          if (!badge) return null;
                                          return (
                                            <span
                                              className={getQuestionBadgeClasses(
                                                badge.isOfficialPyq
                                              )}
                                            >
                                              {badge.compactLabel}
                                            </span>
                                          );
                                        })()}
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/[0.07] px-2 py-0.5 font-semibold text-[#991B1B] dark:border-[#E06C65]/30 dark:bg-[#E06C65]/12 dark:text-[#F2ABA6]">
                                          <AlertCircle className="h-3 w-3" />
                                          {mistakeMeta.shortLabel}
                                        </span>
                                        <span
                                          className={`text-[10px] font-semibold ${
                                            isFixed
                                              ? 'text-[#14532D] dark:text-[#6EE7B7]'
                                              : entry.isDueNow
                                                ? 'text-[#B45309] dark:text-[#D99B43]'
                                                : 'text-[#5C564C] dark:text-[#A39B8E]'
                                          }`}
                                        >
                                          {stageMeta.label}
                                          {entry.isDueNow && !isFixed
                                            ? ' · Due'
                                            : ''}
                                        </span>
                                      </div>

                                      {/* Clean Question Stem */}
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
                                    </div>

                                    {/* Compact Action Buttons */}
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      {!isFixed ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleRedrillOutcome(
                                              entry,
                                              'correct'
                                            )
                                          }
                                          className="inline-flex items-center gap-1 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-2.5 py-1.5 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                                        >
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          {entry.recallStage === 'day_21'
                                            ? 'Mark Fixed'
                                            : 'Recalled'}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleRedrillOutcome(
                                              entry,
                                              'wrong'
                                            )
                                          }
                                          className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs font-medium text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
                                        >
                                          <RotateCcw className="h-3 w-3" />
                                          Reopen
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleExpand(question.id)
                                        }
                                        className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                                      >
                                        <span>
                                          {isExpanded ? 'Hide' : 'Inspect'}
                                        </span>
                                        {isExpanded ? (
                                          <ChevronUp className="h-3.5 w-3.5" />
                                        ) : (
                                          <ChevronDown className="h-3.5 w-3.5" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Expanded Deep-Dive Panel (Hidden by Default) */}
                                {isExpanded && (
                                  <div className="space-y-4 border-t border-[#DED5C3] bg-[#F6F1E7]/70 p-4 dark:border-[#2E2A24] dark:bg-[#141311]/70">
                                    {/* Root-Cause Tag Editor & Telemetry Meta */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                                          Cause:
                                        </span>
                                        {MISTAKE_ERROR_TAGS.map((tagOpt) => {
                                          const active =
                                            entry.errorTag === tagOpt.key;
                                          return (
                                            <button
                                              key={tagOpt.key}
                                              type="button"
                                              onClick={() =>
                                                void handleSelectErrorTag(
                                                  entry,
                                                  tagOpt.key
                                                )
                                              }
                                              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition ${
                                                active
                                                  ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                                                  : 'border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]'
                                              }`}
                                            >
                                              {tagOpt.label}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <Clock className="h-3 w-3" />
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
                                          Report
                                          <ExternalLink className="h-3 w-3" />
                                        </Link>
                                        {!isFixed && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleRedrillOutcome(
                                                entry,
                                                'wrong'
                                              )
                                            }
                                            className="text-[#991B1B] hover:underline dark:text-[#F2ABA6]"
                                          >
                                            Reset D1
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleToggleRevised(
                                              question.id
                                            )
                                          }
                                          className="inline-flex items-center gap-1 hover:text-[#14532D] dark:hover:text-[#34A876]"
                                        >
                                          {isRevised ? (
                                            <CheckCircle2 className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
                                          ) : (
                                            <Circle className="h-3 w-3" />
                                          )}
                                          {isRevised ? 'Revised' : 'Mark Revised'}
                                        </button>
                                      </div>
                                    </div>

                                    {signals.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {signals.map((code) => (
                                          <SignalPill key={code} code={code} />
                                        ))}
                                      </div>
                                    )}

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

                                    {/* Explanation & Fix Rule */}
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
                                          {parentPyq.exam_year ??
                                            parentPyq.year ??
                                            'Archive'}
                                          ) — {parentPyq.topic}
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

      <Footer />

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        triggerFeature="MISTAKE_VAULT"
        defaultTier="COMPLETE_PRO"
        onUpgradeSuccess={async (updatedProfile) => {
          setProfile(updatedProfile);
          setProfileSource('supabase');
          setUpgradeModalOpen(false);
          const [attemptsRes, revisionsRes, mistakesRes] = await Promise.all([
            getAllAttemptsWithTelemetry(),
            loadMistakeRevisionMap(),
            loadUserMistakesMap(),
          ]);
          setAttempts(attemptsRes.attempts);
          setTelemetryByAttemptId(attemptsRes.telemetryByAttemptId);
          setRevisionMap(revisionsRes.revisionMap);
          setUserMistakesMap(mistakesRes.mistakesMap);
        }}
      />
    </div>
  );
}
