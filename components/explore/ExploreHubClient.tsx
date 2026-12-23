'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Flame,
  Globe2,
  Landmark,
  Layers,
  Leaf,
  Loader2,
  Lock,
  Play,
  Scale,
  ScrollText,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import UpgradeModal from '@/components/billing/UpgradeModal';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  canAccessMicroTheme,
  isProProfile,
} from '@/lib/accessControl';
import {
  MISTAKE_CATEGORY_META,
  type DiagnosticEngineOutput,
} from '@/lib/diagnosticEngine';
import {
  fetchMicroThemeQuestions,
  fetchSyllabusTrends,
  fetchThemeQuestions,
  getCountForYearFilter,
  RECENT_PYQ_MIN_YEAR,
} from '@/lib/exploreData';
import {
  consumeGuestResumeState,
  isGuestVisitor,
  saveGuestResumeState,
} from '@/lib/guestGate';
import { getActiveProfile, isSupabaseConfigured } from '@/lib/supabaseClient';
import type { Profile } from '@/types/diagnostic';
import type {
  ExploreModeTab,
  ExplorePracticeSessionSpec,
  MicroThemeNode,
  SubjectNode,
  ThemeNode,
  YearFilterValue,
} from '@/types/explore';
import InlinePracticeRunner from './InlinePracticeRunner';
import YearHeatmapStrip from './YearHeatmapStrip';

type ExploreFilterKey = 'ALL' | 'HIGH_YIELD' | 'WEAK' | 'UNATTEMPTED';

function getSubjectIcon(iconName: string) {
  switch (iconName) {
    case 'Landmark':
      return Landmark;
    case 'TrendingUp':
      return TrendingUp;
    case 'Leaf':
      return Leaf;
    case 'Compass':
      return Compass;
    case 'ScrollText':
      return ScrollText;
    case 'Cpu':
      return Cpu;
    case 'Globe2':
      return Globe2;
    case 'Scale':
      return Scale;
    default:
      return BookOpen;
  }
}

function formatYearFilterLabel(
  yearFilter: YearFilterValue,
  isHi: boolean
): string {
  if (yearFilter === 'ALL') return isHi ? 'सभी वर्ष' : 'All Years';
  if (yearFilter === 'PRE_2020') return isHi ? '2020 से पूर्व' : 'Pre-2020';
  return String(yearFilter);
}

export default function ExploreHubClient() {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const displayFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [subjects, setSubjects] = useState<SubjectNode[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState(true);

  // Primary Mode: Official PYQs vs Practice Mocks
  const [activeMode, setActiveMode] = useState<ExploreModeTab>('PYQ');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<YearFilterValue>('ALL');
  const [filter, setFilter] = useState<ExploreFilterKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedThemes, setExpandedThemes] = useState<Record<string, boolean>>(
    {}
  );

  // Contextual inline upgrade state (no jarring popups)
  const [inlineLockedMtId, setInlineLockedMtId] = useState<string | null>(null);
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    lockedTitle?: string;
    hook?: string | null;
    recoverableMarks?: number | null;
  }>({ open: false });

  // Active inline practice session state
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);
  const [activeSession, setActiveSession] =
    useState<ExplorePracticeSessionSpec | null>(null);
  const [resumeQuestionIndex, setResumeQuestionIndex] = useState<number>(0);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const hasCheckedResumeRef = useRef(false);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const userIsPro = isProProfile(authenticatedProfile);
  const isGuest = isGuestVisitor(profile, profileSource);

  const loadTrends = useCallback(async (preserveSelection = false) => {
    const [res, profRes] = await Promise.all([
      fetchSyllabusTrends(),
      getActiveProfile(),
    ]);
    setSubjects(res.subjects);
    setDataSource(res.source);
    setProfile(profRes.profile);
    setProfileSource(profRes.source);

    if (res.subjects.length > 0) {
      setSelectedSubjectId((prev) =>
        preserveSelection && prev && res.subjects.some((s) => s.id === prev)
          ? prev
          : res.subjects[0].id
      );

      setExpandedThemes((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const next: Record<string, boolean> = {};
        for (const s of res.subjects) {
          s.themes.forEach((t, idx) => {
            next[t.id] = idx < 2;
          });
        }
        return next;
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadTrends(false);
  }, [loadTrends]);

  // Global totals for the top mode switch badges
  const globalTotals = useMemo(() => {
    let totalPyqs = 0;
    let totalMocks = 0;
    for (const s of subjects) {
      totalPyqs += s.total_pyqs;
      totalMocks += s.total_mocks;
    }
    return { totalPyqs, totalMocks };
  }, [subjects]);

  const activeSubject = useMemo(
    () =>
      subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0] ?? null,
    [subjects, selectedSubjectId]
  );

  // Dynamically discover available PYQ years (>= 2020 descending) from DB,
  // plus whether Pre-2020 starter PYQs exist in the active subject.
  const availableYearPills = useMemo(() => {
    const recentYearsSet = new Set<number>();
    for (const s of subjects) {
      for (const [yrStr, cnt] of Object.entries(s.year_counts)) {
        const yr = Number(yrStr);
        if (Number.isFinite(yr) && yr >= RECENT_PYQ_MIN_YEAR && cnt > 0) {
          recentYearsSet.add(yr);
        }
      }
    }
    const recentYears = Array.from(recentYearsSet).sort((a, b) => b - a);
    const activePre2020Count = activeSubject
      ? getCountForYearFilter(
          activeSubject.year_counts,
          activeSubject.total_pyqs,
          'PRE_2020'
        )
      : 0;

    return {
      recentYears,
      hasPre2020ForSubject: activePre2020Count > 0,
      activePre2020Count,
    };
  }, [subjects, activeSubject]);

  // Heatmap columns dynamically reflect available recent years ascending (e.g. 2020..2025)
  const heatmapYearsAsc = useMemo(() => {
    if (availableYearPills.recentYears.length === 0) {
      return [2020, 2021, 2022, 2023, 2024, 2025];
    }
    return [...availableYearPills.recentYears].sort((a, b) => a - b);
  }, [availableYearPills.recentYears]);

  // Reset Pre-2020 selection if user switches to a subject without Pre-2020 PYQs
  useEffect(() => {
    if (
      selectedYear === 'PRE_2020' &&
      !availableYearPills.hasPre2020ForSubject
    ) {
      setSelectedYear('ALL');
    }
  }, [selectedYear, availableYearPills.hasPre2020ForSubject]);

  const handleModeChange = (mode: ExploreModeTab) => {
    setActiveMode(mode);
    setLaunchError(null);
    setInlineLockedMtId(null);
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setLaunchError(null);
    setInlineLockedMtId(null);
  };

  // Mode-aware micro-theme count helper
  const getMicroThemeActiveCount = useCallback(
    (mt: MicroThemeNode): number => {
      if (activeMode === 'MOCK') return mt.total_mocks;
      return getCountForYearFilter(mt.year_counts, mt.total_pyqs, selectedYear);
    },
    [activeMode, selectedYear]
  );

  const getThemeActiveCount = useCallback(
    (theme: ThemeNode): number => {
      if (activeMode === 'MOCK') return theme.total_mocks;
      return getCountForYearFilter(
        theme.year_counts,
        theme.total_pyqs,
        selectedYear
      );
    },
    [activeMode, selectedYear]
  );

  // Actionable micro-themes for the active subject + mode + year
  const modeVisibleMicroThemes = useMemo(() => {
    if (!activeSubject) return [];
    return activeSubject.themes
      .flatMap((t) => t.micro_themes)
      .filter((mt) => getMicroThemeActiveCount(mt) > 0);
  }, [activeSubject, getMicroThemeActiveCount]);

  const filterCounts = useMemo(() => {
    let highYield = 0;
    let weak = 0;
    let unattempted = 0;
    for (const mt of modeVisibleMicroThemes) {
      const isHighYield =
        activeMode === 'PYQ'
          ? mt.total_pyqs >= 3 || mt.recent_5yr_active_years >= 3
          : mt.priority_tier === 'high';
      if (isHighYield) highYield += 1;
      if (mt.weak_flag) weak += 1;
      if (mt.attempted_count === 0) unattempted += 1;
    }
    return {
      all: modeVisibleMicroThemes.length,
      highYield,
      weak,
      unattempted,
    };
  }, [modeVisibleMicroThemes, activeMode]);

  const filteredThemes = useMemo(() => {
    if (!activeSubject) return [];
    const q = searchQuery.trim().toLowerCase();

    return activeSubject.themes
      .map((theme) => {
        const matchingMts = theme.micro_themes.filter((mt) => {
          const activeCnt = getMicroThemeActiveCount(mt);
          if (activeCnt <= 0) return false;

          if (filter === 'HIGH_YIELD') {
            const isHighYield =
              activeMode === 'PYQ'
                ? mt.total_pyqs >= 3 || mt.recent_5yr_active_years >= 3
                : mt.priority_tier === 'high';
            if (!isHighYield) return false;
          }
          if (filter === 'WEAK' && !mt.weak_flag) {
            return false;
          }
          if (filter === 'UNATTEMPTED' && mt.attempted_count > 0) {
            return false;
          }
          if (q) {
            const haystack = [
              theme.name,
              theme.name_hi ?? '',
              mt.name,
              mt.name_hi ?? '',
              mt.short_note ?? '',
            ]
              .join(' ')
              .toLowerCase();
            if (!haystack.includes(q)) return false;
          }
          return true;
        });

        return {
          ...theme,
          micro_themes: matchingMts,
        };
      })
      .filter((t) => t.micro_themes.length > 0);
  }, [
    activeSubject,
    activeMode,
    filter,
    searchQuery,
    getMicroThemeActiveCount,
  ]);

  // Launch Micro-Theme Drill (PYQ with optional year filter, or Mock)
  const handleLaunchMicroThemeDrill = useCallback(
    async (mt: MicroThemeNode) => {
      if (!canAccessMicroTheme(authenticatedProfile, mt)) {
        setInlineLockedMtId(mt.id);
        return;
      }

      setInlineLockedMtId(null);
      const yearToUse: YearFilterValue =
        activeMode === 'PYQ' ? selectedYear : 'ALL';
      const key = `mt:${mt.id}:${activeMode}:${yearToUse}`;
      setLaunchingKey(key);
      setLaunchError(null);

      try {
        const { questions } = await fetchMicroThemeQuestions(
          mt.id,
          activeMode,
          yearToUse
        );
        if (questions.length === 0) {
          setLaunchError(
            isHi
              ? 'इस चयन के लिए अभी कोई प्रश्न उपलब्ध नहीं है।'
              : 'No questions available for this selection yet.'
          );
          return;
        }

        const modeLabel =
          activeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? 'Official PYQs'
              : yearToUse === 'PRE_2020'
                ? 'Pre-2020 PYQs'
                : `UPSC ${yearToUse} PYQs`
            : 'Practice Mocks';

        setResumeQuestionIndex(0);
        setActiveSession({
          id: `mt-${mt.slug}-${activeMode}-${yearToUse}-${Date.now()}`,
          title: `${mt.name} — ${modeLabel}`,
          title_hi: mt.name_hi ? `${mt.name_hi} — ${modeLabel}` : null,
          source: 'MICRO_THEME',
          microThemeId: mt.id,
          microThemeName: mt.name,
          subjectName: mt.subject_name,
          themeId: mt.theme_id,
          themeName: mt.theme_name,
          modeFilter: activeMode,
          yearFilter: yearToUse,
          questions,
          isFreeSample: mt.is_free_sample,
        });
      } catch {
        setLaunchError(
          isHi
            ? 'प्रश्न लोड करने में समस्या आई। कृपया पुनः प्रयास करें।'
            : 'Could not load questions right now. Please try again.'
        );
      } finally {
        setLaunchingKey(null);
      }
    },
    [authenticatedProfile, activeMode, selectedYear, isHi]
  );

  // Launch Theme-Level Drill (all PYQs/year PYQs or all Mocks under a Theme)
  const handleLaunchThemeDrill = useCallback(
    async (theme: ThemeNode) => {
      const yearToUse: YearFilterValue =
        activeMode === 'PYQ' ? selectedYear : 'ALL';
      const count = getThemeActiveCount(theme);
      if (count <= 0) return;

      // Free users can access a Theme-level drill only if every active micro-theme inside is a free sample
      const allActiveAreFree = theme.micro_themes.every((mt) =>
        canAccessMicroTheme(authenticatedProfile, mt)
      );

      if (!userIsPro && !allActiveAreFree) {
        const label =
          activeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? `${count} Official PYQs`
              : `${count} UPSC ${formatYearFilterLabel(yearToUse, false)} PYQs`
            : `${count} Practice Mocks`;
        setUpgradeModal({
          open: true,
          lockedTitle: theme.name,
          hook: `Unlock full theme practice for "${theme.name}" (${label}) across all 7 UPSC GS-1 subjects. Your Free Sample micro-theme for each subject is open right below!`,
        });
        return;
      }

      setInlineLockedMtId(null);
      const key = `theme:${theme.id}:${activeMode}:${yearToUse}`;
      setLaunchingKey(key);
      setLaunchError(null);

      try {
        const { questions } = await fetchThemeQuestions(
          theme.id,
          activeMode,
          yearToUse
        );
        if (questions.length === 0) {
          setLaunchError(
            isHi
              ? 'इस थीम के लिए अभी कोई प्रश्न उपलब्ध नहीं है।'
              : 'No questions available for this theme filter yet.'
          );
          return;
        }

        const modeLabel =
          activeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? 'All Theme PYQs'
              : yearToUse === 'PRE_2020'
                ? 'Pre-2020 PYQs'
                : `UPSC ${yearToUse} PYQs`
            : 'All Theme Mocks';

        setResumeQuestionIndex(0);
        setActiveSession({
          id: `theme-${theme.slug}-${activeMode}-${yearToUse}-${Date.now()}`,
          title: `${theme.name} — ${modeLabel}`,
          title_hi: theme.name_hi ? `${theme.name_hi} — ${modeLabel}` : null,
          source: 'MICRO_THEME',
          microThemeId: null,
          microThemeName: theme.name,
          subjectName: activeSubject?.name ?? null,
          themeId: theme.id,
          themeName: theme.name,
          modeFilter: activeMode,
          yearFilter: yearToUse,
          questions,
          isFreeSample: allActiveAreFree,
        });
      } catch {
        setLaunchError(
          isHi
            ? 'प्रश्न लोड करने में समस्या आई। कृपया पुनः प्रयास करें।'
            : 'Could not load theme questions right now. Please try again.'
        );
      } finally {
        setLaunchingKey(null);
      }
    },
    [
      activeMode,
      selectedYear,
      getThemeActiveCount,
      authenticatedProfile,
      userIsPro,
      activeSubject,
      isHi,
    ]
  );

  // Auto-resume exact Explore PYQ question after Google/Email sign-in from the 5-question guest gate
  useEffect(() => {
    if (loading || subjects.length === 0 || hasCheckedResumeRef.current) return;
    hasCheckedResumeRef.current = true;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('resume') !== '1') return;

    const saved = consumeGuestResumeState('/explore');
    // Clean `?resume=1` from URL bar without reload
    params.delete('resume');
    const cleanQuery = params.toString();
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}`
    );

    if (!saved) return;
    if (saved.subjectId && subjects.some((s) => s.id === saved.subjectId)) {
      setSelectedSubjectId(saved.subjectId);
    }
    setActiveMode(saved.mode);
    setSelectedYear(saved.yearFilter);

    const runResume = async () => {
      if (saved.microThemeId) {
        const allMts = subjects.flatMap((s) =>
          s.themes.flatMap((t) => t.micro_themes)
        );
        const mt = allMts.find((m) => m.id === saved.microThemeId);
        if (!mt || !canAccessMicroTheme(authenticatedProfile, mt)) return;
        const { questions } = await fetchMicroThemeQuestions(
          mt.id,
          saved.mode,
          saved.yearFilter
        );
        if (questions.length === 0) return;
        const targetIdx = saved.questionId
          ? Math.max(
              0,
              questions.findIndex((q) => q.id === saved.questionId)
            )
          : Math.max(0, Math.min(saved.questionIndex, questions.length - 1));
        setResumeQuestionIndex(targetIdx);
        setActiveSession({
          id: `mt-${mt.slug}-${saved.mode}-${saved.yearFilter}-resume-${Date.now()}`,
          title: `${mt.name} — ${saved.mode === 'PYQ' ? 'Official PYQs' : 'Practice Mocks'}`,
          title_hi: mt.name_hi
            ? `${mt.name_hi} — ${saved.mode === 'PYQ' ? 'Official PYQs' : 'Practice Mocks'}`
            : null,
          source: 'MICRO_THEME',
          microThemeId: mt.id,
          microThemeName: mt.name,
          subjectName: mt.subject_name,
          themeId: mt.theme_id,
          themeName: mt.theme_name,
          modeFilter: saved.mode,
          yearFilter: saved.yearFilter,
          questions,
          isFreeSample: mt.is_free_sample,
        });
      } else if (saved.themeId) {
        const allThemes = subjects.flatMap((s) => s.themes);
        const theme = allThemes.find((t) => t.id === saved.themeId);
        if (!theme) return;
        const { questions } = await fetchThemeQuestions(
          theme.id,
          saved.mode,
          saved.yearFilter
        );
        if (questions.length === 0) return;
        const targetIdx = saved.questionId
          ? Math.max(
              0,
              questions.findIndex((q) => q.id === saved.questionId)
            )
          : Math.max(0, Math.min(saved.questionIndex, questions.length - 1));
        setResumeQuestionIndex(targetIdx);
        setActiveSession({
          id: `theme-${theme.slug}-${saved.mode}-${saved.yearFilter}-resume-${Date.now()}`,
          title: `${theme.name} — ${saved.mode === 'PYQ' ? 'All Theme PYQs' : 'All Theme Mocks'}`,
          title_hi: theme.name_hi
            ? `${theme.name_hi} — ${saved.mode === 'PYQ' ? 'All Theme PYQs' : 'All Theme Mocks'}`
            : null,
          source: 'MICRO_THEME',
          microThemeId: null,
          microThemeName: theme.name,
          subjectName: activeSubject?.name ?? null,
          themeId: theme.id,
          themeName: theme.name,
          modeFilter: saved.mode,
          yearFilter: saved.yearFilter,
          questions,
          isFreeSample: true,
        });
      }
    };

    void runResume();
  }, [loading, subjects, authenticatedProfile, activeSubject]);

  const renderPostSampleUpgradeCard = useCallback(
    (diagnostic: DiagnosticEngineOutput) => {
      if (userIsPro) return null;
      const recoverable = Math.max(
        0,
        diagnostic.potential_score - diagnostic.net_score
      );
      const bleed = diagnostic.summary.marks_lost_audit.total_negative_marks_lost;
      const domCat = diagnostic.summary.dominant_mistake_category;
      const domLabel = domCat ? MISTAKE_CATEGORY_META[domCat].label : null;

      const hookText =
        recoverable > 0
          ? `You left +${recoverable.toFixed(2)} marks on the table in this drill${
              domLabel ? ` (driven by ${domLabel})` : ''
            }. Unlock all 7 subjects & 65 micro-themes to eliminate these leaks before Prelims.`
          : bleed > 0
            ? `You bled -${bleed.toFixed(2)} marks to negative marking in this sample drill. Unlock unlimited micro-theme PYQ & Mock drills across all 7 subjects.`
            : `Great sample score! Unlock all high-yield themes across all 7 GS-1 subjects, Interactive Mapping, and Mistake Vault tracking.`;

      return (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#B45309]/35 bg-[#B45309]/[0.07] p-4 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/10 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
              <Flame className="h-3.5 w-3.5" />
              {recoverable > 0
                ? isHi
                  ? `+${recoverable.toFixed(2)} अंक बचाए जा सकते थे`
                  : `+${recoverable.toFixed(2)} RECOVERABLE MARKS DETECTED`
                : isHi
                  ? 'पूर्ण माइक्रो-थीम इंजन अनलॉक करें'
                  : 'UNLOCK FULL MICRO-THEME ENGINE'}
            </div>
            <p
              className={`mt-1 text-xs leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {hookText}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setUpgradeModal({
                open: true,
                lockedTitle: activeSession?.microThemeName ?? undefined,
                hook: hookText,
                recoverableMarks: recoverable > 0 ? recoverable : null,
              })
            }
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isHi ? 'प्रो पास अनलॉक करें' : 'Unlock All Micro-Themes'}
          </button>
        </div>
      );
    },
    [userIsPro, isHi, langFont, activeSession]
  );

  const nextMicroTheme = useMemo(() => {
    if (!activeSession?.microThemeId) return null;
    const idx = modeVisibleMicroThemes.findIndex(
      (mt) => mt.id === activeSession.microThemeId
    );
    if (idx < 0 || idx + 1 >= modeVisibleMicroThemes.length) return null;
    return modeVisibleMicroThemes[idx + 1];
  }, [activeSession, modeVisibleMicroThemes]);

  const toggleTheme = (themeId: string) => {
    setExpandedThemes((prev) => ({ ...prev, [themeId]: !prev[themeId] }));
  };

  const yearLabel = formatYearFilterLabel(selectedYear, isHi);

  return (
    <div className="bg-paper-grid flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Header */}
        <section className="relative overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-sm dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#14532D] via-[#B45309] to-[#14532D] dark:from-[#34A876] dark:via-[#D99B43] dark:to-[#34A876]"
          />

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/30 bg-[#14532D]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                <TrendingUp className="h-3 w-3" />
                {isHi
                  ? 'UPSC GS-1 पूर्ण सिलेबस मैट्रिक्स · 7 विषय'
                  : 'UPSC GS-1 SYLLABUS MATRIX · ALL 7 SUBJECTS'}
              </div>

              <h1
                className={`mt-2.5 text-2xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayFont}`}
              >
                {isHi
                  ? 'विषय → थीम → माइक्रो-थीम प्रैक्टिस इंजन'
                  : 'Subject → Theme → Micro-Theme Practice Engine'}
              </h1>

              <p
                className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${langFont}`}
              >
                {activeMode === 'PYQ'
                  ? isHi
                    ? 'वर्ष-वार UPSC PYQ हीटमैप के साथ सभी 7 विषयों के आधिकारिक प्रश्न हल करें और तुरंत 8-Signal ऑडिट रिपोर्ट पाएँ।'
                    : 'Browse official UPSC GS-1 PYQs by subject, theme, micro-theme, and exam year — with instant 8-Factor Negative-Marking Audit.'
                  : isHi
                    ? 'बिना किसी वर्ष-फ़िल्टर के, सभी विषयों के ट्रैप-रिच SahiTick प्रैक्टिस मॉक्स थीम व माइक्रो-थीम के अनुसार हल करें।'
                    : 'Practice trap-calibrated SahiTick Mocks organized cleanly by Subject, Theme & Micro-Theme — synced straight to your Mistake Vault.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/mapping"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
              >
                <Compass className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                {isHi ? 'इंटरैक्टिव मैपिंग हब' : 'Interactive Mapping Hub'}
              </Link>
              <Link
                href="/mistake-vault"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
              >
                <Target className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                {isHi ? 'मिस्टेक वॉल्ट' : 'Mistake Vault'}
              </Link>
            </div>
          </div>
        </section>

        {/* Loading State */}
        {loading ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] py-16 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
            <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
              {isHi
                ? '7-विषय सिलेबस ट्रेंड मैट्रिक्स लोड हो रहा है…'
                : 'Loading 7-Subject UPSC Question Bank & Trend Matrix…'}
            </p>
          </div>
        ) : subjects.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-10 text-center text-sm text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
            No syllabus taxonomy available yet.
          </div>
        ) : (
          <>
            {/* 1. PRIMARY MODE SWITCH: [ Official PYQs ] vs [ Practice Mocks ] */}
            <section
              className="mt-5"
              aria-label="Primary Practice Mode Switch"
            >
              <div
                role="tablist"
                aria-label="Choose between Official PYQs and Practice Mocks"
                className="grid grid-cols-2 gap-2 rounded-2xl border border-[#DED5C3] bg-[#EDE6D6]/75 p-1.5 shadow-sm dark:border-[#2E2A24] dark:bg-[#1A1815]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMode === 'PYQ'}
                  onClick={() => handleModeChange('PYQ')}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition sm:px-5 sm:text-sm ${
                    activeMode === 'PYQ'
                      ? 'bg-[#14532D] text-[#FBF8F1] shadow-md dark:bg-[#34A876] dark:text-[#141311]'
                      : 'text-[#5C564C] hover:bg-[#FBF8F1]/70 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]'
                  } ${langFont}`}
                >
                  <Award className="h-4 w-4 shrink-0" />
                  <span>{isHi ? 'आधिकारिक PYQs' : 'Official PYQs'}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      activeMode === 'PYQ'
                        ? 'bg-white/20 text-current dark:bg-black/20'
                        : 'bg-[#FBF8F1] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                    }`}
                  >
                    {globalTotals.totalPyqs}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeMode === 'MOCK'}
                  onClick={() => handleModeChange('MOCK')}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition sm:px-5 sm:text-sm ${
                    activeMode === 'MOCK'
                      ? 'bg-[#14532D] text-[#FBF8F1] shadow-md dark:bg-[#34A876] dark:text-[#141311]'
                      : 'text-[#5C564C] hover:bg-[#FBF8F1]/70 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]'
                  } ${langFont}`}
                >
                  <Flame className="h-4 w-4 shrink-0" />
                  <span>{isHi ? 'प्रैक्टिस मॉक्स' : 'Practice Mocks'}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      activeMode === 'MOCK'
                        ? 'bg-white/20 text-current dark:bg-black/20'
                        : 'bg-[#FBF8F1] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                    }`}
                  >
                    {globalTotals.totalMocks}
                  </span>
                </button>
              </div>
            </section>

            {/* 2. SUBJECT STRIP (All 7 UPSC GS-1 Subjects — Mobile Horizontal Scroll, Desktop Grid) */}
            <section className="mt-5" aria-label="UPSC GS-1 Subjects">
              <div className="flex snap-x gap-2.5 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible md:pb-0 lg:grid-cols-4">
                {subjects.map((subject) => {
                  const Icon = getSubjectIcon(subject.icon);
                  const isSelected = activeSubject?.id === subject.id;
                  const modeCount =
                    activeMode === 'PYQ'
                      ? getCountForYearFilter(
                          subject.year_counts,
                          subject.total_pyqs,
                          selectedYear
                        )
                      : subject.total_mocks;
                  const modeUnit =
                    activeMode === 'PYQ'
                      ? selectedYear === 'ALL'
                        ? 'PYQs'
                        : `${formatYearFilterLabel(selectedYear, false)} PYQs`
                      : 'Mocks';

                  return (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => handleSelectSubject(subject.id)}
                      className={`group flex min-w-[215px] shrink-0 snap-start flex-col justify-between rounded-2xl border p-3.5 text-left transition md:min-w-0 ${
                        isSelected
                          ? 'border-[#14532D] bg-[#FBF8F1] shadow-[0_6px_20px_rgba(20,83,45,0.10)] ring-1 ring-[#14532D]/25 dark:border-[#34A876] dark:bg-[#1D1B18] dark:ring-[#34A876]/30'
                          : 'border-[#DED5C3] bg-[#FBF8F1]/80 hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18]/75 dark:hover:border-[#34A876]/40'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                            isSelected
                              ? 'border-[#14532D]/30 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'border-[#DED5C3] bg-[#EDE6D6]/70 text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${langFont}`}
                            title={pickLang(lang, subject.name, subject.name_hi)}
                          >
                            {pickLang(lang, subject.name, subject.name_hi)}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                modeCount > 0
                                  ? isSelected
                                    ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]'
                                    : 'bg-[#EDE6D6] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                                  : 'bg-[#EDE6D6]/50 text-[#8A8275] dark:bg-[#26231E]/50 dark:text-[#665F55]'
                              }`}
                            >
                              {modeCount} {modeUnit}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* User Mastery Progress Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                          <span>{isHi ? 'मास्टरी' : 'Mastery'}</span>
                          <span className="font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                            {subject.mastery_pct}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
                          <div
                            className="h-full rounded-full bg-[#14532D] transition-all duration-300 dark:bg-[#34A876]"
                            style={{ width: `${subject.mastery_pct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. YEAR FILTER BAR (ONLY IN OFFICIAL PYQs MODE — COMPLETELY HIDDEN IN MOCKS MODE) */}
            {activeMode === 'PYQ' && activeSubject && (
              <section
                className="mt-5 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-3.5 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-4"
                aria-label="UPSC Exam Year Filter"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                    <Calendar className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                    {isHi ? 'परीक्षा वर्ष:' : 'Exam Year:'}
                  </span>

                  {/* [ All Years ] */}
                  <button
                    type="button"
                    onClick={() => setSelectedYear('ALL')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      selectedYear === 'ALL'
                        ? 'border-[#B45309] bg-[#B45309] text-[#FBF8F1] shadow-sm dark:border-[#D99B43] dark:bg-[#D99B43] dark:text-[#141311]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#B45309]/50 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <span>{isHi ? 'सभी वर्ष' : 'All Years'}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        selectedYear === 'ALL'
                          ? 'bg-white/20 text-current dark:bg-black/20'
                          : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
                      }`}
                    >
                      {activeSubject.total_pyqs}
                    </span>
                  </button>

                  {/* [ 2025 ] [ 2024 ] [ 2023 ] [ 2022 ] [ 2021 ] [ 2020 ] */}
                  {availableYearPills.recentYears.map((yr) => {
                    const cnt = Number(activeSubject.year_counts[String(yr)] ?? 0);
                    const isSelected = selectedYear === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setSelectedYear(yr)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition ${
                          isSelected
                            ? 'border-[#B45309] bg-[#B45309] text-[#FBF8F1] shadow-sm dark:border-[#D99B43] dark:bg-[#D99B43] dark:text-[#141311]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#B45309]/50 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        <span>{yr}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                            isSelected
                              ? 'bg-white/20 text-current dark:bg-black/20'
                              : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
                          }`}
                        >
                          {cnt}
                        </span>
                      </button>
                    );
                  })}

                  {/* Optional [ Pre-2020 ] grouped pill when subject has pre-2020 PYQs */}
                  {availableYearPills.hasPre2020ForSubject && (
                    <button
                      type="button"
                      onClick={() => setSelectedYear('PRE_2020')}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums transition ${
                        selectedYear === 'PRE_2020'
                          ? 'border-[#B45309] bg-[#B45309] text-[#FBF8F1] shadow-sm dark:border-[#D99B43] dark:bg-[#D99B43] dark:text-[#141311]'
                          : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#B45309]/50 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <span>{isHi ? '2020 से पूर्व' : 'Pre-2020'}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                          selectedYear === 'PRE_2020'
                            ? 'bg-white/20 text-current dark:bg-black/20'
                            : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
                        }`}
                      >
                        {availableYearPills.activePre2020Count}
                      </span>
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* 4. FILTER BAR + SEARCH (+ HEATMAP LEGEND ONLY IN PYQ MODE) */}
            <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-3.5 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {
                        key: 'ALL',
                        label: isHi ? 'सभी' : 'All',
                        count: filterCounts.all,
                      },
                      {
                        key: 'HIGH_YIELD',
                        label:
                          activeMode === 'PYQ'
                            ? isHi
                              ? 'हाई-यील्ड (3+ PYQs)'
                              : 'High-Yield (3+ PYQs)'
                            : isHi
                              ? 'हाई-प्रायोरिटी'
                              : 'High-Priority',
                        count: filterCounts.highYield,
                      },
                      {
                        key: 'WEAK',
                        label: isHi
                          ? 'मेरे कमज़ोर माइक्रो-थीम'
                          : 'My Weak Areas',
                        count: filterCounts.weak,
                      },
                      {
                        key: 'UNATTEMPTED',
                        label: isHi ? 'अप्रयासित' : 'Unattempted',
                        count: filterCounts.unattempted,
                      },
                    ] as const
                  ).map((item) => {
                    const active = filter === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setFilter(item.key)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        } ${langFont}`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                            active
                              ? 'bg-white/20 text-current dark:bg-black/20'
                              : 'bg-[#EDE6D6] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E]'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative w-full lg:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isHi
                        ? 'माइक्रो-थीम खोजें (जैसे रिट, RBI, मानसून)...'
                        : 'Search micro-themes (e.g. Writs, RBI, Monsoon)…'
                    }
                    className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-9 pr-3 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
                  />
                </div>
              </div>

              {/* Heatmap Intensity Legend — ONLY in Official PYQs mode */}
              {activeMode === 'PYQ' && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/70 pt-2.5 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                      {isHi ? 'PYQ हीटमैप तीव्रता:' : 'PYQ Heatmap Intensity:'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded border border-[#DED5C3] bg-[#EDE6D6]/50 dark:border-[#2E2A24] dark:bg-[#141311]" />
                      0
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded border border-[#14532D]/35 bg-[#14532D]/15 dark:border-[#34A876]/40 dark:bg-[#34A876]/25" />
                      1 Q
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded border border-[#14532D]/60 bg-[#14532D]/35 dark:border-[#34A876]/65 dark:bg-[#34A876]/45" />
                      2 Qs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-[#14532D] dark:bg-[#34A876]" />
                      3+ Qs
                    </span>
                  </div>
                  <span className="font-mono text-[10px] opacity-80">
                    {dataSource === 'supabase'
                      ? 'Live Question Bank Sync'
                      : 'SahiTick Local Mode'}
                  </span>
                </div>
              )}
            </section>

            {launchError && (
              <div className="mt-4 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-4 py-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                {launchError}
              </div>
            )}

            {/* 5. EXPANDABLE THEME ACCORDIONS -> MICRO-THEME CARDS */}
            <section className="mt-5 space-y-4">
              {filteredThemes.length === 0 ? (
                <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-10 text-center dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                  <p
                    className={`text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                  >
                    {activeMode === 'PYQ' && selectedYear !== 'ALL'
                      ? isHi
                        ? `${yearLabel} में इस फ़िल्टर के लिए कोई PYQ नहीं मिला।`
                        : `No ${yearLabel} PYQs matched this filter for ${activeSubject?.name ?? 'this subject'}.`
                      : activeMode === 'MOCK'
                        ? isHi
                          ? 'इस फ़िल्टर के लिए अभी कोई मॉक प्रश्न नहीं मिला।'
                          : 'No practice mocks match this filter yet.'
                        : isHi
                          ? 'इस फ़िल्टर से मेल खाने वाला कोई माइक्रो-थीम नहीं मिला।'
                          : 'No micro-themes match this filter yet.'}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    {activeMode === 'PYQ' && selectedYear !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setSelectedYear('ALL')}
                        className="rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]"
                      >
                        {isHi ? 'सभी वर्ष देखें' : 'Show All Years'}
                      </button>
                    )}
                    {filter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setFilter('ALL')}
                        className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2 text-xs font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                      >
                        {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset Filter'}
                      </button>
                    )}
                    {activeMode === 'MOCK' && (
                      <button
                        type="button"
                        onClick={() => handleModeChange('PYQ')}
                        className="rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]"
                      >
                        {isHi
                          ? 'आधिकारिक PYQs देखें'
                          : 'Browse Official PYQs'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                filteredThemes.map((theme) => {
                  const isExpanded = Boolean(expandedThemes[theme.id]);
                  const themeActiveCount = getThemeActiveCount(theme);
                  const themeLaunchKey = `theme:${theme.id}:${activeMode}:${activeMode === 'PYQ' ? selectedYear : 'ALL'}`;
                  const themeUnlocked =
                    userIsPro ||
                    theme.micro_themes.every((mt) =>
                      canAccessMicroTheme(authenticatedProfile, mt)
                    );

                  const themePracticeLabel =
                    activeMode === 'PYQ'
                      ? selectedYear === 'ALL'
                        ? isHi
                          ? `सभी थीम PYQs हल करें (${themeActiveCount})`
                          : `Practice All Theme PYQs (${themeActiveCount})`
                        : isHi
                          ? `${yearLabel} PYQs हल करें (${themeActiveCount})`
                          : `Practice ${yearLabel} PYQs (${themeActiveCount})`
                      : isHi
                        ? `सभी थीम मॉक्स हल करें (${themeActiveCount})`
                        : `Practice All Theme Mocks (${themeActiveCount})`;

                  return (
                    <div
                      key={theme.id}
                      className="overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] shadow-sm dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                    >
                      {/* Theme Accordion Header */}
                      <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <button
                          type="button"
                          onClick={() => toggleTheme(theme.id)}
                          aria-expanded={isExpanded}
                          className="min-w-0 flex-1 text-left transition hover:opacity-90"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                              <Layers className="h-3 w-3" />
                              {theme.micro_themes.length}{' '}
                              {isHi ? 'माइक्रो-थीम' : 'Micro-Themes'}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#14532D] tabular-nums dark:text-[#6EE7B7]">
                              {activeMode === 'PYQ'
                                ? selectedYear === 'ALL'
                                  ? `${themeActiveCount} PYQs`
                                  : `${themeActiveCount} PYQs (${yearLabel})`
                                : `${themeActiveCount} Mocks`}
                            </span>
                            {theme.accuracy_pct !== null && (
                              <span className="rounded-md bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] tabular-nums dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                                {theme.accuracy_pct}% acc
                              </span>
                            )}
                          </div>

                          <h2
                            className={`mt-1.5 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-lg ${langFont}`}
                          >
                            {pickLang(lang, theme.name, theme.name_hi)}
                          </h2>
                        </button>

                        <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                          {/* Year-Wise Heatmap ONLY in Official PYQs mode */}
                          {activeMode === 'PYQ' && (
                            <YearHeatmapStrip
                              yearCounts={theme.year_counts}
                              years={heatmapYearsAsc}
                              selectedYear={selectedYear}
                              compact
                            />
                          )}

                          {/* Theme-level Practice CTA */}
                          <button
                            type="button"
                            disabled={
                              themeActiveCount === 0 || launchingKey !== null
                            }
                            onClick={() => void handleLaunchThemeDrill(theme)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-3 py-2 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                          >
                            {launchingKey === themeLaunchKey ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : themeUnlocked ? (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                            <span>{themePracticeLabel}</span>
                          </button>

                          {/* Expand/Collapse Chevron */}
                          <button
                            type="button"
                            onClick={() => toggleTheme(theme.id)}
                            aria-label={
                              isExpanded ? 'Collapse theme' : 'Expand theme'
                            }
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Micro-Theme Rows */}
                      {isExpanded && (
                        <div className="divide-y divide-[#DED5C3] border-t border-[#DED5C3] dark:divide-[#2E2A24] dark:border-[#2E2A24]">
                          {theme.micro_themes.map((mt) => {
                            const mtActiveCount = getMicroThemeActiveCount(mt);
                            const isUnlocked = canAccessMicroTheme(
                              authenticatedProfile,
                              mt
                            );
                            const showInlineLock =
                              inlineLockedMtId === mt.id && !isUnlocked;
                            const mtLaunchKey = `mt:${mt.id}:${activeMode}:${activeMode === 'PYQ' ? selectedYear : 'ALL'}`;

                            const mtButtonLabel =
                              activeMode === 'PYQ'
                                ? selectedYear === 'ALL'
                                  ? isHi
                                    ? `PYQs हल करें (${mtActiveCount})`
                                    : `Practice PYQs (${mtActiveCount})`
                                  : isHi
                                    ? `${yearLabel} PYQs हल करें (${mtActiveCount})`
                                    : `Practice ${yearLabel} PYQs (${mtActiveCount})`
                                : isHi
                                  ? `मॉक्स हल करें (${mtActiveCount})`
                                  : `Practice Mocks (${mtActiveCount})`;

                            return (
                              <div
                                key={mt.id}
                                className="flex flex-col gap-3.5 bg-[#F6F1E7]/50 p-4 dark:bg-[#141311]/45 sm:p-5"
                              >
                                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                                  <div className="min-w-0 flex-1 space-y-1.5">
                                    {/* Badges Row */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {mt.priority_tier === 'high' && (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                                          <Flame className="h-3 w-3" />
                                          HIGH YIELD
                                        </span>
                                      )}
                                      {mt.is_free_sample ? (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#14532D]/35 bg-[#14532D]/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                                          <Sparkles className="h-3 w-3" />
                                          FREE SAMPLE
                                        </span>
                                      ) : !isUnlocked ? (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#EDE6D6] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                                          <Lock className="h-2.5 w-2.5" />
                                          PRO DRILL
                                        </span>
                                      ) : null}

                                      {/* PYQ Trend Badge ONLY in PYQ mode */}
                                      {activeMode === 'PYQ' && mt.trend_badge && (
                                        <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]">
                                          {mt.trend_badge}
                                        </span>
                                      )}

                                      {/* Mock Count Badge in Mock mode */}
                                      {activeMode === 'MOCK' && (
                                        <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1A1815] tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]">
                                          {mt.total_mocks} SahiTick Mocks
                                        </span>
                                      )}

                                      {/* User Accuracy / Negative Bleed Indicator */}
                                      {mt.weak_flag && (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                                          <AlertTriangle className="h-3 w-3" />
                                          Weak · -
                                          {mt.negative_bleed_marks.toFixed(2)}M
                                        </span>
                                      )}
                                      {!mt.weak_flag &&
                                        mt.attempted_count > 0 &&
                                        mt.accuracy_pct !== null && (
                                          <span className="rounded-md border border-[#14532D]/25 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] tabular-nums dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                                            {mt.accuracy_pct}% (
                                            {mt.correct_count}/
                                            {mt.attempted_count})
                                          </span>
                                        )}
                                    </div>

                                    {/* Title & Crisp Examiner Note */}
                                    <h3
                                      className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[15px] ${langFont}`}
                                    >
                                      {pickLang(lang, mt.name, mt.name_hi)}
                                    </h3>

                                    {(mt.short_note || mt.short_note_hi) && (
                                      <p
                                        className={`text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                                      >
                                        {pickLang(
                                          lang,
                                          mt.short_note ?? '',
                                          mt.short_note_hi
                                        )}
                                      </p>
                                    )}
                                  </div>

                                  {/* Right Side: Year Heatmap ONLY in PYQs Mode; Clean Direct CTA in Mocks Mode */}
                                  <div className="flex shrink-0 flex-col items-start gap-2.5 sm:flex-row sm:items-center lg:flex-col lg:items-end">
                                    {activeMode === 'PYQ' && (
                                      <YearHeatmapStrip
                                        yearCounts={mt.year_counts}
                                        years={heatmapYearsAsc}
                                        selectedYear={selectedYear}
                                        compact
                                      />
                                    )}

                                    <button
                                      type="button"
                                      disabled={
                                        mtActiveCount === 0 ||
                                        launchingKey !== null
                                      }
                                      onClick={() =>
                                        void handleLaunchMicroThemeDrill(mt)
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
                                    >
                                      {launchingKey === mtLaunchKey ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : isUnlocked ? (
                                        <Play className="h-3.5 w-3.5 fill-current" />
                                      ) : (
                                        <Lock className="h-3.5 w-3.5" />
                                      )}
                                      <span>{mtButtonLabel}</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Clean Contextual Inline Upgrade Banner (only when user clicks a locked micro-theme) */}
                                {showInlineLock && (
                                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#B45309]/35 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/10 sm:flex-row sm:items-center">
                                    <div className="min-w-0 text-xs">
                                      <div className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                                        {isHi
                                          ? 'यह हाई-यील्ड माइक्रो-थीम Pro पास में शामिल है'
                                          : `Unlock "${mt.name}" (${mt.total_pyqs} PYQs · ${mt.total_mocks} Mocks)`}
                                      </div>
                                      <p className="mt-0.5 text-[11px] text-[#5C564C] dark:text-[#C5BEB2]">
                                        {isHi
                                          ? 'ईयर-वाइज़ हीटमैप और हर विषय का 1 सैंपल माइक्रो-थीम निःशुल्क है। सभी 7 विषयों के माइक्रो-थीम्स अनलॉक करें।'
                                          : 'The Year-Wise PYQ Heatmap and 1 Free Sample micro-theme per subject (all 7 subjects) are free. Upgrade once for full access.'}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setUpgradeModal({
                                          open: true,
                                          lockedTitle: mt.name,
                                          hook: `Unlock "${mt.name}" (${mt.total_pyqs} PYQs · ${mt.total_mocks} Mocks) plus every theme across all 7 UPSC GS-1 subjects and Interactive Mapping.`,
                                        })
                                      }
                                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                                    >
                                      <Lock className="h-3.5 w-3.5" />
                                      {isHi
                                        ? 'अनलॉक करें (₹399 से)'
                                        : 'Unlock Pass (From ₹399)'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}
      </main>

      <Footer />

      {/* Focused Zero-Reload Inline Practice Runner Modal */}
      {activeSession && (
        <InlinePracticeRunner
          session={activeSession}
          isGuest={isGuest}
          initialQuestionIndex={resumeQuestionIndex}
          guestReturnPath="/explore?resume=1"
          onBeforeGuestAuthRedirect={(questionIndex, questionId) => {
            saveGuestResumeState({
              route: '/explore',
              subjectId: selectedSubjectId || activeSubject?.id || null,
              microThemeId: activeSession.microThemeId ?? null,
              themeId: activeSession.themeId ?? null,
              mode: activeSession.modeFilter === 'MOCK' ? 'MOCK' : 'PYQ',
              yearFilter: activeSession.yearFilter ?? selectedYear,
              questionIndex,
              questionId,
              savedAt: Date.now(),
            });
          }}
          onClose={() => {
            setActiveSession(null);
            setResumeQuestionIndex(0);
          }}
          onSessionCompleted={() => {
            void loadTrends(true);
          }}
          reportFooterSlot={renderPostSampleUpgradeCard}
          nextMicroThemeLabel={
            nextMicroTheme
              ? pickLang(lang, nextMicroTheme.name, nextMicroTheme.name_hi)
              : null
          }
          onNextMicroTheme={
            nextMicroTheme
              ? () => {
                  if (!canAccessMicroTheme(authenticatedProfile, nextMicroTheme)) {
                    setActiveSession(null);
                    setInlineLockedMtId(nextMicroTheme.id);
                    return;
                  }
                  void handleLaunchMicroThemeDrill(nextMicroTheme);
                }
              : undefined
          }
        />
      )}

      {/* Existing Razorpay Upgrade Modal */}
      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal({ open: false })}
        triggerFeature="EXPLORE"
        lockedItemTitle={upgradeModal.lockedTitle}
        personalizedHook={upgradeModal.hook}
        recoverableMarks={upgradeModal.recoverableMarks}
        onUpgradeSuccess={(updatedProfile) => {
          setProfile(updatedProfile);
          setInlineLockedMtId(null);
          void loadTrends(true);
        }}
      />
    </div>
  );
}
