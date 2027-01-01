'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Loader2,
  Lock,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import Footer from '@/components/Footer';
import SiteNavbar from '@/components/SiteNavbar';
import UpgradeModal from '@/components/billing/UpgradeModal';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { canAccessMicroTheme, isProProfile } from '@/lib/accessControl';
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
  ExplorePracticeSessionSpec,
  MicroThemeNode,
  PracticeModeFilter,
  PriorityTier,
  SubjectNode,
  ThemeNode,
  YearFilterValue,
} from '@/types/explore';
import { getNcertGuidanceForTheme } from '@/lib/ncertMapping';
import InlinePracticeRunner from './InlinePracticeRunner';
import NcertGuideTab, {
  NcertVerdictPill,
  type NcertGuideTheme,
} from './NcertGuideTab';
import YearHeatmapStrip from './YearHeatmapStrip';

type ExploreSourceFilter = 'ALL' | 'PYQ' | 'STATIC' | 'CA';
type ExploreStatusFilter = 'ALL' | 'WEAK' | 'UNATTEMPTED';
type ExploreView = 'topics' | 'ncert';

const CA_HINT_RE =
  /current|affairs|news|scheme|mission|index|report|summit|treaty|convention|cop|rbi|budget|survey|policy|act|bill|space|ai|quantum|defence|defense|biotech|vaccine|energy|climate|species|international|organization|organisation|grouping|corridor|portal|digital/i;

function isCurrentAffairsTopic(mt: MicroThemeNode, themeName: string): boolean {
  const hay = `${themeName} ${mt.name} ${mt.short_note ?? ''}`;
  return CA_HINT_RE.test(hay);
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

  // Compact Dropdown Filter State
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedMicroThemeId, setSelectedMicroThemeId] =
    useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<ExploreSourceFilter>('ALL');
  const [selectedYear, setSelectedYear] = useState<YearFilterValue>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | PriorityTier>('ALL');
  const [statusFilter, setStatusFilter] = useState<ExploreStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<ExploreView>('topics');

  // Popover & Progressive Disclosure State
  const [mtDropdownOpen, setMtDropdownOpen] = useState(false);
  const [mtSearchQuery, setMtSearchQuery] = useState('');
  const [filtersPopoverOpen, setFiltersPopoverOpen] = useState(false);
  const [expandedThemes, setExpandedThemes] = useState<Record<string, boolean>>(
    {}
  );
  const [expandedDetails, setExpandedDetails] = useState<
    Record<string, boolean>
  >({});

  // Contextual inline upgrade state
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
  const hasCheckedDeepLinkRef = useRef(false);
  const mtDropdownRef = useRef<HTMLDivElement | null>(null);
  const filtersPopoverRef = useRef<HTMLDivElement | null>(null);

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
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadTrends(false);
  }, [loadTrends]);

  // Close dropdown popovers on click-outside or Escape
  useEffect(() => {
    if (!mtDropdownOpen && !filtersPopoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        mtDropdownOpen &&
        mtDropdownRef.current &&
        !mtDropdownRef.current.contains(e.target as Node)
      ) {
        setMtDropdownOpen(false);
      }
      if (
        filtersPopoverOpen &&
        filtersPopoverRef.current &&
        !filtersPopoverRef.current.contains(e.target as Node)
      ) {
        setFiltersPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMtDropdownOpen(false);
        setFiltersPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mtDropdownOpen, filtersPopoverOpen]);

  const activeSubject = useMemo(
    () =>
      subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0] ?? null,
    [subjects, selectedSubjectId]
  );

  // All micro-themes in active subject (for cascading dropdown)
  const subjectMicroThemes = useMemo(() => {
    if (!activeSubject) return [];
    const list: Array<{ mt: MicroThemeNode; theme: ThemeNode }> = [];
    for (const theme of activeSubject.themes) {
      for (const mt of theme.micro_themes) {
        list.push({ mt, theme });
      }
    }
    return list;
  }, [activeSubject]);

  const selectedMicroThemeObj = useMemo(() => {
    if (selectedMicroThemeId === 'ALL') return null;
    return (
      subjectMicroThemes.find((entry) => entry.mt.id === selectedMicroThemeId)
        ?.mt ?? null
    );
  }, [selectedMicroThemeId, subjectMicroThemes]);

  const filteredDropdownMicroThemes = useMemo(() => {
    const q = mtSearchQuery.trim().toLowerCase();
    if (!q) return subjectMicroThemes;
    return subjectMicroThemes.filter(({ mt, theme }) => {
      const hay = `${mt.name} ${mt.name_hi ?? ''} ${theme.name}`.toLowerCase();
      return hay.includes(q);
    });
  }, [subjectMicroThemes, mtSearchQuery]);

  // Available PYQ years across syllabus
  const availableYearOptions = useMemo(() => {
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
      hasPre2020: activePre2020Count > 0,
    };
  }, [subjects, activeSubject]);

  const heatmapYearsAsc = useMemo(() => {
    if (availableYearOptions.recentYears.length === 0) {
      return [2020, 2021, 2022, 2023, 2024, 2025];
    }
    return [...availableYearOptions.recentYears].sort((a, b) => a - b);
  }, [availableYearOptions.recentYears]);

  useEffect(() => {
    if (selectedYear === 'PRE_2020' && !availableYearOptions.hasPre2020) {
      setSelectedYear('ALL');
    }
  }, [selectedYear, availableYearOptions.hasPre2020]);

  const effectivePracticeMode: PracticeModeFilter = useMemo(() => {
    if (sourceFilter === 'PYQ') return 'PYQ';
    if (sourceFilter === 'STATIC' || sourceFilter === 'CA') return 'MOCK';
    if (selectedYear !== 'ALL') return 'PYQ';
    return 'MIXED';
  }, [sourceFilter, selectedYear]);

  const getMicroThemeActiveCount = useCallback(
    (mt: MicroThemeNode): number => {
      if (sourceFilter === 'STATIC' || sourceFilter === 'CA') {
        return mt.total_mocks;
      }
      if (sourceFilter === 'PYQ' || selectedYear !== 'ALL') {
        return getCountForYearFilter(mt.year_counts, mt.total_pyqs, selectedYear);
      }
      return mt.total_pyqs + mt.total_mocks;
    },
    [sourceFilter, selectedYear]
  );

  const getThemeActiveCount = useCallback(
    (theme: ThemeNode): number => {
      if (sourceFilter === 'STATIC' || sourceFilter === 'CA') {
        return theme.total_mocks;
      }
      if (sourceFilter === 'PYQ' || selectedYear !== 'ALL') {
        return getCountForYearFilter(
          theme.year_counts,
          theme.total_pyqs,
          selectedYear
        );
      }
      return theme.total_pyqs + theme.total_mocks;
    },
    [sourceFilter, selectedYear]
  );

  const modeVisibleMicroThemes = useMemo(() => {
    if (!activeSubject) return [];
    return activeSubject.themes
      .flatMap((t) => t.micro_themes)
      .filter((mt) => getMicroThemeActiveCount(mt) > 0);
  }, [activeSubject, getMicroThemeActiveCount]);

  const filteredThemes = useMemo(() => {
    if (!activeSubject) return [];
    const q = searchQuery.trim().toLowerCase();

    return activeSubject.themes
      .map((theme) => {
        const matchingMts = theme.micro_themes.filter((mt) => {
          if (selectedMicroThemeId !== 'ALL' && mt.id !== selectedMicroThemeId) {
            return false;
          }
          const activeCnt = getMicroThemeActiveCount(mt);
          if (activeCnt <= 0) return false;

          if (sourceFilter === 'CA' && !isCurrentAffairsTopic(mt, theme.name)) {
            return false;
          }
          if (tierFilter !== 'ALL' && mt.priority_tier !== tierFilter) {
            return false;
          }
          if (statusFilter === 'WEAK' && !mt.weak_flag) {
            return false;
          }
          if (statusFilter === 'UNATTEMPTED' && mt.attempted_count > 0) {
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
    selectedMicroThemeId,
    sourceFilter,
    tierFilter,
    statusFilter,
    searchQuery,
    getMicroThemeActiveCount,
  ]);

  const secondaryFilterCount =
    (selectedYear !== 'ALL' ? 1 : 0) +
    (tierFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0);

  const hasAnyActiveFilter =
    selectedMicroThemeId !== 'ALL' ||
    sourceFilter !== 'ALL' ||
    secondaryFilterCount > 0 ||
    searchQuery.trim().length > 0;

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedMicroThemeId('ALL');
    setMtSearchQuery('');
    setExpandedThemes({});
    setLaunchError(null);
    setInlineLockedMtId(null);
  };

  const handleSelectMicroTheme = (mtId: string, parentThemeId?: string) => {
    setSelectedMicroThemeId(mtId);
    setMtDropdownOpen(false);
    setMtSearchQuery('');
    if (mtId !== 'ALL' && parentThemeId) {
      setExpandedThemes((prev) => ({ ...prev, [parentThemeId]: true }));
    }
  };

  const handleResetFilters = () => {
    setSelectedMicroThemeId('ALL');
    setSourceFilter('ALL');
    setSelectedYear('ALL');
    setTierFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    setFiltersPopoverOpen(false);
  };

  // Launch Micro-Theme Drill
  const handleLaunchMicroThemeDrill = useCallback(
    async (mt: MicroThemeNode) => {
      if (!canAccessMicroTheme(authenticatedProfile, mt)) {
        setInlineLockedMtId(mt.id);
        return;
      }

      setInlineLockedMtId(null);
      const yearToUse: YearFilterValue =
        effectivePracticeMode === 'PYQ' ? selectedYear : 'ALL';
      const key = `mt:${mt.id}:${effectivePracticeMode}:${yearToUse}`;
      setLaunchingKey(key);
      setLaunchError(null);

      try {
        const { questions } = await fetchMicroThemeQuestions(
          mt.id,
          effectivePracticeMode,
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
          effectivePracticeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? 'Official PYQs'
              : yearToUse === 'PRE_2020'
                ? 'Pre-2020 PYQs'
                : `UPSC ${yearToUse} PYQs`
            : effectivePracticeMode === 'MOCK'
              ? 'Practice Mocks'
              : 'PYQs & Practice';

        setResumeQuestionIndex(0);
        setActiveSession({
          id: `mt-${mt.slug}-${effectivePracticeMode}-${yearToUse}-${Date.now()}`,
          title: `${mt.name} — ${modeLabel}`,
          title_hi: mt.name_hi ? `${mt.name_hi} — ${modeLabel}` : null,
          source: 'MICRO_THEME',
          microThemeId: mt.id,
          microThemeName: mt.name,
          subjectName: mt.subject_name,
          themeId: mt.theme_id,
          themeName: mt.theme_name,
          modeFilter: effectivePracticeMode,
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
    [authenticatedProfile, effectivePracticeMode, selectedYear, isHi]
  );

  // Launch Theme-Level Drill
  const handleLaunchThemeDrill = useCallback(
    async (theme: ThemeNode) => {
      const yearToUse: YearFilterValue =
        effectivePracticeMode === 'PYQ' ? selectedYear : 'ALL';
      const count = getThemeActiveCount(theme);
      if (count <= 0) return;

      const allActiveAreFree = theme.micro_themes.every((mt) =>
        canAccessMicroTheme(authenticatedProfile, mt)
      );

      if (!userIsPro && !allActiveAreFree) {
        const label =
          effectivePracticeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? `${count} Official PYQs`
              : `${count} UPSC ${formatYearFilterLabel(yearToUse, false)} PYQs`
            : `${count} Questions`;
        setUpgradeModal({
          open: true,
          lockedTitle: theme.name,
          hook: `Unlock full theme practice for "${theme.name}" (${label}) across all 7 UPSC GS-1 subjects. Your Free Sample micro-theme for each subject is open right below!`,
        });
        return;
      }

      setInlineLockedMtId(null);
      const key = `theme:${theme.id}:${effectivePracticeMode}:${yearToUse}`;
      setLaunchingKey(key);
      setLaunchError(null);

      try {
        const { questions } = await fetchThemeQuestions(
          theme.id,
          effectivePracticeMode,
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
          effectivePracticeMode === 'PYQ'
            ? yearToUse === 'ALL'
              ? 'All Theme PYQs'
              : yearToUse === 'PRE_2020'
                ? 'Pre-2020 PYQs'
                : `UPSC ${yearToUse} PYQs`
            : effectivePracticeMode === 'MOCK'
              ? 'Theme Mocks'
              : 'Theme PYQs & Mocks';

        setResumeQuestionIndex(0);
        setActiveSession({
          id: `theme-${theme.slug}-${effectivePracticeMode}-${yearToUse}-${Date.now()}`,
          title: `${theme.name} — ${modeLabel}`,
          title_hi: theme.name_hi ? `${theme.name_hi} — ${modeLabel}` : null,
          source: 'MICRO_THEME',
          microThemeId: null,
          microThemeName: theme.name,
          subjectName: activeSubject?.name ?? null,
          themeId: theme.id,
          themeName: theme.name,
          modeFilter: effectivePracticeMode,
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
      effectivePracticeMode,
      selectedYear,
      getThemeActiveCount,
      authenticatedProfile,
      userIsPro,
      activeSubject,
      isHi,
    ]
  );

  // Auto-resume exact Explore PYQ question after Google/Email sign-in
  useEffect(() => {
    if (loading || subjects.length === 0 || hasCheckedResumeRef.current) return;
    hasCheckedResumeRef.current = true;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('resume') !== '1') return;

    const saved = consumeGuestResumeState('/explore');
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
    setSourceFilter(saved.mode === 'MOCK' ? 'STATIC' : 'PYQ');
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

  // Deep-link support for `/explore?microTheme=<slug>` and `/explore?subject=<slug>`
  useEffect(() => {
    if (loading || subjects.length === 0 || hasCheckedDeepLinkRef.current) {
      return;
    }
    hasCheckedDeepLinkRef.current = true;
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const mtSlug = params.get('microTheme')?.trim().toLowerCase() ?? '';
    const subjSlug = params.get('subject')?.trim().toLowerCase() ?? '';

    if (mtSlug) {
      for (const s of subjects) {
        for (const t of s.themes) {
          const matchedMt = t.micro_themes.find(
            (m) => m.slug.toLowerCase() === mtSlug
          );
          if (matchedMt) {
            setSelectedSubjectId(s.id);
            setSelectedMicroThemeId(matchedMt.id);
            setExpandedThemes({ [t.id]: true });
            if (matchedMt.total_pyqs === 0 && matchedMt.total_mocks > 0) {
              setSourceFilter('STATIC');
            } else {
              setSourceFilter('ALL');
            }
            return;
          }
        }
      }
    }

    if (subjSlug) {
      const matchedSubject = subjects.find(
        (s) => s.slug.toLowerCase() === subjSlug
      );
      if (matchedSubject) {
        setSelectedSubjectId(matchedSubject.id);
      }
    }
  }, [loading, subjects]);

  // Live Ctrl+K Command Palette selection when already on /explore
  useEffect(() => {
    if (subjects.length === 0) return;
    const onSelectMicroThemeEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ slug?: string }>;
      const mtSlug = customEvent.detail?.slug?.trim().toLowerCase() ?? '';
      if (!mtSlug) return;
      for (const s of subjects) {
        for (const t of s.themes) {
          const matchedMt = t.micro_themes.find(
            (m) => m.slug.toLowerCase() === mtSlug
          );
          if (matchedMt) {
            setSelectedSubjectId(s.id);
            setSelectedMicroThemeId(matchedMt.id);
            setExpandedThemes({ [t.id]: true });
            setSearchQuery('');
            if (matchedMt.total_pyqs === 0 && matchedMt.total_mocks > 0) {
              setSourceFilter('STATIC');
            } else {
              setSourceFilter('ALL');
            }
            return;
          }
        }
      }
    };
    window.addEventListener(
      'sahitick:select-micro-theme',
      onSelectMicroThemeEvent
    );
    return () =>
      window.removeEventListener(
        'sahitick:select-micro-theme',
        onSelectMicroThemeEvent
      );
  }, [subjects]);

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
            }. Unlock all 7 subjects & 242 micro-themes to eliminate these leaks before Prelims.`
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

  // NCERT Guide: flat theme list with live PYQ / question counts
  const ncertThemes = useMemo<NcertGuideTheme[]>(() => {
    const list: NcertGuideTheme[] = [];
    for (const s of subjects) {
      for (const t of s.themes) {
        for (const mt of t.micro_themes) {
          list.push({
            slug: mt.slug,
            name: mt.name,
            name_hi: mt.name_hi,
            subject: s.name,
            parent_theme: t.name,
            question_count: mt.total_pyqs + mt.total_mocks,
            pyq_count: mt.total_pyqs,
          });
        }
      }
    }
    return list;
  }, [subjects]);

  const handleChangeView = useCallback((next: ExploreView) => {
    setView(next);
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (next === 'ncert') {
      params.set('view', 'ncert');
    } else {
      params.delete('view');
      params.delete('tab');
    }
    const qs = params.toString();
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${qs ? `?${qs}` : ''}`
    );
  }, []);

  // Sync initial view from ?view=ncert / ?tab=ncert
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'ncert' || params.get('tab') === 'ncert') {
      setView('ncert');
    }
  }, []);

  // NCERT Guide -> "Practice PYQs": leave tab and open that exact micro-theme
  const handleJumpToThemeSlug = useCallback(
    (slug: string) => {
      const target = slug.trim().toLowerCase();
      for (const s of subjects) {
        for (const t of s.themes) {
          const matchedMt = t.micro_themes.find(
            (m) => m.slug.toLowerCase() === target
          );
          if (matchedMt) {
            handleChangeView('topics');
            setSelectedSubjectId(s.id);
            setSelectedMicroThemeId(matchedMt.id);
            setExpandedThemes({ [t.id]: true });
            setSearchQuery('');
            setTierFilter('ALL');
            setStatusFilter('ALL');
            setSelectedYear('ALL');
            if (matchedMt.total_pyqs === 0 && matchedMt.total_mocks > 0) {
              setSourceFilter('STATIC');
            } else {
              setSourceFilter('ALL');
            }
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
          }
        }
      }
    },
    [subjects, handleChangeView]
  );

  const toggleTheme = (themeId: string) => {
    setExpandedThemes((prev) => ({ ...prev, [themeId]: !prev[themeId] }));
  };

  const toggleDetails = (mtId: string) => {
    setExpandedDetails((prev) => ({ ...prev, [mtId]: !prev[mtId] }));
  };

  const yearLabel = formatYearFilterLabel(selectedYear, isHi);
  const autoExpandAll =
    selectedMicroThemeId !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="bg-paper-grid flex min-h-screen flex-col overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Quiet Editorial Header */}
        <div className="flex flex-col justify-between gap-2 pb-5 sm:flex-row sm:items-end">
          <div>
            <h1
              className={`text-2xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayFont}`}
            >
              {isHi ? 'टॉपिक एक्सप्लोरर' : 'Topic Explorer'}
            </h1>
            <p
              className={`mt-1 text-xs text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${langFont}`}
            >
              {isHi
                ? '7 GS-1 विषयों के 242 माइक्रो-थीम, आधिकारिक UPSC PYQs और प्रैक्टिस ड्रिल्स।'
                : '242 canonical GS-1 micro-themes · Official UPSC PYQs & calibrated drills.'}
            </p>
          </div>

          {activeSubject && !loading && (
            <div className="metric-num flex items-center gap-3 font-mono text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              <span>
                {isHi ? 'मास्टरी' : 'Mastery'}:{' '}
                <strong className="text-[#14532D] dark:text-[#6EE7B7]">
                  {activeSubject.mastery_pct}%
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activeSubject.total_pyqs} PYQs · {activeSubject.total_mocks}{' '}
                Mocks
              </span>
            </div>
          )}
        </div>

        {/* View Switcher: Topics | NCERT Guide */}
        <div
          role="tablist"
          aria-label="Explore views"
          className="mb-4 inline-flex rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-0.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
        >
          <button
            role="tab"
            type="button"
            aria-selected={view === 'topics'}
            onClick={() => handleChangeView('topics')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'topics'
                ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
                : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
            }`}
          >
            {isHi ? 'टॉपिक्स' : 'Topics'}
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={view === 'ncert'}
            onClick={() => handleChangeView('ncert')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'ncert'
                ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
                : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
            }`}
          >
            {isHi ? 'NCERT गाइड' : 'NCERT Guide'}
          </button>
        </div>

        {/* Loading / Empty */}
        {view === 'ncert' && !loading && subjects.length > 0 ? (
          <NcertGuideTab
            themes={ncertThemes}
            onJumpToTheme={handleJumpToThemeSlug}
          />
        ) : loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] py-16 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <Loader2 className="h-5 w-5 animate-spin text-[#14532D] dark:text-[#34A876]" />
            <p className="text-xs text-[#5C564C] dark:text-[#A39B8E]">
              {isHi
                ? 'सिलेबस मैट्रिक्स लोड हो रहा है…'
                : 'Loading GS-1 syllabus matrix…'}
            </p>
          </div>
        ) : subjects.length === 0 ? (
          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-10 text-center text-sm text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
            No syllabus taxonomy available yet.
          </div>
        ) : (
          <>
            {/* Single Compact Dropdown Filter Toolbar */}
            <section
              aria-label="Topic filters"
              className="rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-2.5 shadow-[0_1px_2px_rgba(26,24,21,0.03)] dark:border-zinc-800/80 dark:bg-[#1D1B18]"
            >
              <div className="flex flex-wrap items-center gap-2">
                {/* 1. Subject Dropdown */}
                <div className="relative min-w-[155px] flex-1 sm:flex-none">
                  <select
                    aria-label="Select Subject"
                    value={activeSubject?.id ?? ''}
                    onChange={(e) => handleSelectSubject(e.target.value)}
                    className={`w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-3 pr-8 text-xs font-semibold text-[#1A1815] transition focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:focus:border-[#34A876] ${langFont}`}
                  >
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {pickLang(lang, subject.name, subject.name_hi)} (
                        {subject.total_pyqs + subject.total_mocks})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                </div>

                {/* 2. Cascading Searchable Micro-Theme Dropdown */}
                <div
                  ref={mtDropdownRef}
                  className="relative min-w-[175px] flex-1 sm:max-w-[230px]"
                >
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={mtDropdownOpen}
                    onClick={() => setMtDropdownOpen((prev) => !prev)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      selectedMicroThemeId !== 'ALL'
                        ? 'border-[#14532D]/45 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/45 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#1A1815] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]'
                    } ${langFont}`}
                  >
                    <span className="truncate">
                      {selectedMicroThemeObj
                        ? pickLang(
                            lang,
                            selectedMicroThemeObj.name,
                            selectedMicroThemeObj.name_hi
                          )
                        : isHi
                          ? 'सभी माइक्रो-थीम'
                          : 'Micro-Theme: All'}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform ${
                        mtDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {mtDropdownOpen && (
                    <div className="animate-popover-in absolute left-0 top-full z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-stone-200/80 bg-[#FBF8F1] shadow-[0_10px_28px_rgba(26,24,21,0.09)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_14px_34px_rgba(0,0,0,0.42)] sm:w-80">
                      <div className="border-b border-[#DED5C3]/80 p-2 dark:border-[#2E2A24]">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                          <input
                            type="text"
                            value={mtSearchQuery}
                            onChange={(e) => setMtSearchQuery(e.target.value)}
                            placeholder={
                              isHi
                                ? 'माइक्रो-थीम खोजें…'
                                : 'Filter micro-themes…'
                            }
                            className="w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] py-1.5 pl-8 pr-2.5 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]"
                          />
                        </div>
                      </div>

                      <div className="max-h-64 overflow-y-auto p-1">
                        <button
                          type="button"
                          onClick={() => handleSelectMicroTheme('ALL')}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                            selectedMicroThemeId === 'ALL'
                              ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#E5DFD3] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <span>
                            {isHi
                              ? `सभी माइक्रो-थीम (${subjectMicroThemes.length})`
                              : `All Micro-Themes (${subjectMicroThemes.length})`}
                          </span>
                          {selectedMicroThemeId === 'ALL' && (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {filteredDropdownMicroThemes.map(({ mt, theme }) => {
                          const active = selectedMicroThemeId === mt.id;
                          return (
                            <button
                              key={mt.id}
                              type="button"
                              onClick={() =>
                                handleSelectMicroTheme(mt.id, theme.id)
                              }
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                                active
                                  ? 'bg-[#14532D]/10 font-semibold text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                                  : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#E5DFD3] dark:hover:bg-[#26231E]'
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate">
                                  {pickLang(lang, mt.name, mt.name_hi)}
                                </span>
                                <span className="block truncate text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                                  {pickLang(lang, theme.name, theme.name_hi)}
                                </span>
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                                {getMicroThemeActiveCount(mt)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Source Dropdown */}
                <div className="relative min-w-[138px] flex-1 sm:flex-none">
                  <select
                    aria-label="Select Question Source"
                    value={sourceFilter}
                    onChange={(e) => {
                      const val = e.target.value as ExploreSourceFilter;
                      setSourceFilter(val);
                      if (val === 'STATIC' || val === 'CA') {
                        setSelectedYear('ALL');
                      }
                    }}
                    className={`w-full appearance-none rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-3 pr-8 text-xs font-medium text-[#1A1815] transition focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:focus:border-[#34A876] ${langFont}`}
                  >
                    <option value="ALL">
                      {isHi ? 'स्रोत: सभी' : 'Source: All'}
                    </option>
                    <option value="PYQ">
                      {isHi ? 'UPSC PYQs' : 'UPSC PYQs'}
                    </option>
                    <option value="STATIC">
                      {isHi ? 'स्टैटिक (PYQ आधारित)' : 'Static Around PYQ'}
                    </option>
                    <option value="CA">
                      {isHi ? 'करंट अफेयर्स' : 'Current Affairs'}
                    </option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                </div>

                {/* 4. Secondary Filters Popover */}
                <div ref={filtersPopoverRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={filtersPopoverOpen}
                    onClick={() => setFiltersPopoverOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      secondaryFilterCount > 0 || filtersPopoverOpen
                        ? 'border-[#14532D]/45 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/45 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      {isHi ? 'फ़िल्टर' : 'Filters'}
                      {secondaryFilterCount > 0
                        ? ` (${secondaryFilterCount})`
                        : ''}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 opacity-70 transition-transform ${
                        filtersPopoverOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {filtersPopoverOpen && (
                    <div className="animate-popover-in absolute right-0 top-full z-40 mt-1.5 w-64 space-y-3 rounded-xl border border-stone-200/80 bg-[#FBF8F1] p-3 shadow-[0_10px_28px_rgba(26,24,21,0.09)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_14px_34px_rgba(0,0,0,0.42)]">
                      {/* Exam Year (PYQ / All) */}
                      {(sourceFilter === 'ALL' || sourceFilter === 'PYQ') && (
                        <div>
                          <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {isHi ? 'परीक्षा वर्ष' : 'Exam Year'}
                          </label>
                          <select
                            value={String(selectedYear)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === 'ALL' || raw === 'PRE_2020') {
                                setSelectedYear(raw);
                              } else {
                                setSelectedYear(Number(raw));
                              }
                            }}
                            className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                          >
                            <option value="ALL">
                              {isHi ? 'सभी वर्ष' : 'All Years'}
                            </option>
                            {availableYearOptions.recentYears.map((yr) => (
                              <option key={yr} value={String(yr)}>
                                {yr} (
                                {Number(
                                  activeSubject?.year_counts[String(yr)] ?? 0
                                )}
                                )
                              </option>
                            ))}
                            {availableYearOptions.hasPre2020 && (
                              <option value="PRE_2020">
                                {isHi ? '2020 से पूर्व' : 'Pre-2020'}
                              </option>
                            )}
                          </select>
                        </div>
                      )}

                      {/* Priority Tier */}
                      <div>
                        <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? 'प्रायोरिटी टियर' : 'Priority Tier'}
                        </label>
                        <select
                          value={tierFilter}
                          onChange={(e) =>
                            setTierFilter(
                              e.target.value as 'ALL' | PriorityTier
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                        >
                          <option value="ALL">
                            {isHi ? 'सभी टियर' : 'All Tiers'}
                          </option>
                          <option value="high">
                            {isHi ? 'हाई-यील्ड (Tier 1)' : 'Tier 1 · High Yield'}
                          </option>
                          <option value="medium">
                            {isHi ? 'मीडियम (Tier 2)' : 'Tier 2 · Medium'}
                          </option>
                          <option value="low">
                            {isHi ? 'लो-ROI (Tier 3)' : 'Tier 3 · Low ROI'}
                          </option>
                        </select>
                      </div>

                      {/* Attempt Status */}
                      <div>
                        <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? 'अभ्यास स्थिति' : 'Practice Status'}
                        </label>
                        <select
                          value={statusFilter}
                          onChange={(e) =>
                            setStatusFilter(
                              e.target.value as ExploreStatusFilter
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs text-[#1A1815] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                        >
                          <option value="ALL">
                            {isHi ? 'सभी विषय' : 'All Topics'}
                          </option>
                          <option value="WEAK">
                            {isHi ? 'कमज़ोर माइक्रो-थीम' : 'Weak Areas Only'}
                          </option>
                          <option value="UNATTEMPTED">
                            {isHi ? 'अप्रयासित' : 'Unattempted Only'}
                          </option>
                        </select>
                      </div>

                      {secondaryFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedYear('ALL');
                            setTierFilter('ALL');
                            setStatusFilter('ALL');
                          }}
                          className="w-full rounded-lg border border-[#DED5C3] bg-[#F6F1E7] py-1.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                        >
                          {isHi ? 'फ़िल्टर साफ़ करें' : 'Clear Filters'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 5. Clean Inline Search Input */}
                <div className="relative min-w-[160px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isHi ? 'टॉपिक खोजें…' : 'Search Writs, RBI, Monsoon…'
                    }
                    className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-2 pl-8 pr-7 text-xs text-[#1A1815] placeholder:text-[#5C564C] focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E] dark:focus:border-[#34A876]"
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

                {/* 1-Click Clear when filters active */}
                {hasAnyActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                  >
                    <X className="h-3 w-3" />
                    {isHi ? 'साफ़ करें' : 'Clear'}
                  </button>
                )}
              </div>
            </section>

            {launchError && (
              <div className="mt-4 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-4 py-3 text-xs text-[#991B1B] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                {launchError}
              </div>
            )}

            {/* Calm Collapsible Theme Accordions */}
            <section className="mt-5 space-y-2.5">
              {filteredThemes.length === 0 ? (
                <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-10 text-center dark:border-[#2E2A24] dark:bg-[#1D1B18]">
                  <p
                    className={`text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                  >
                    {isHi
                      ? 'इस फ़िल्टर के लिए कोई माइक्रो-थीम नहीं मिला।'
                      : 'No micro-themes match the current filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                  >
                    {isHi ? 'सभी फ़िल्टर रीसेट करें' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                filteredThemes.map((theme) => {
                  const isExpanded =
                    autoExpandAll || Boolean(expandedThemes[theme.id]);
                  const themeActiveCount = getThemeActiveCount(theme);
                  const themeLaunchKey = `theme:${theme.id}:${effectivePracticeMode}:${effectivePracticeMode === 'PYQ' ? selectedYear : 'ALL'}`;
                  const themeUnlocked =
                    userIsPro ||
                    theme.micro_themes.every((mt) =>
                      canAccessMicroTheme(authenticatedProfile, mt)
                    );

                  return (
                    <div
                      key={theme.id}
                      className="overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] transition dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                    >
                      {/* Theme Row (Collapsed by Default) */}
                      <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <button
                          type="button"
                          onClick={() => toggleTheme(theme.id)}
                          aria-expanded={isExpanded}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <h2
                              className={`truncate text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[15px] ${langFont}`}
                            >
                              {pickLang(lang, theme.name, theme.name_hi)}
                            </h2>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                              <span>
                                {theme.micro_themes.length}{' '}
                                {isHi ? 'माइक्रो-थीम' : 'micro-themes'}
                              </span>
                              <span>·</span>
                              <span>
                                {themeActiveCount}{' '}
                                {selectedYear !== 'ALL'
                                  ? `${yearLabel} Qs`
                                  : 'Qs'}
                              </span>
                              {(() => {
                                let ncertCount = 0;
                                for (const mtItem of theme.micro_themes) {
                                  const ng = getNcertGuidanceForTheme({
                                    slug: mtItem.slug,
                                    name: mtItem.name,
                                    subject: mtItem.subject_name,
                                    parent_theme: theme.name,
                                  });
                                  if (ng.necessity !== 'SKIP_USE_STANDARD') {
                                    ncertCount += 1;
                                  }
                                }
                                if (ncertCount === 0) return null;
                                return (
                                  <>
                                    <span>·</span>
                                    <span
                                      title={
                                        isHi
                                          ? 'NCERT से पढ़ने योग्य माइक्रो-थीम'
                                          : 'Micro-themes worth reading from NCERT'
                                      }
                                      className="text-emerald-800 dark:text-emerald-300"
                                    >
                                      📘 {ncertCount} NCERT
                                    </span>
                                  </>
                                );
                              })()}
                              {theme.accuracy_pct !== null && (
                                <>
                                  <span>·</span>
                                  <span className="text-[#14532D] dark:text-[#6EE7B7]">
                                    {theme.accuracy_pct}% acc
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={
                            themeActiveCount === 0 || launchingKey !== null
                          }
                          onClick={() => void handleLaunchThemeDrill(theme)}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 hover:text-[#14532D] disabled:opacity-45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/45 dark:hover:text-[#6EE7B7]"
                        >
                          {launchingKey === themeLaunchKey ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : themeUnlocked ? (
                            <Play className="h-3 w-3 fill-current" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          <span>
                            {isHi
                              ? `अभ्यास (${themeActiveCount})`
                              : `Practice (${themeActiveCount})`}
                          </span>
                        </button>
                      </div>

                      {/* Expanded Micro-Themes List */}
                      {isExpanded && (
                        <div className="divide-y divide-[#DED5C3]/80 border-t border-[#DED5C3] dark:divide-[#2E2A24] dark:border-[#2E2A24]">
                          {theme.micro_themes.map((mt) => {
                            const mtActiveCount = getMicroThemeActiveCount(mt);
                            const isUnlocked = canAccessMicroTheme(
                              authenticatedProfile,
                              mt
                            );
                            const showInlineLock =
                              inlineLockedMtId === mt.id && !isUnlocked;
                            const mtLaunchKey = `mt:${mt.id}:${effectivePracticeMode}:${effectivePracticeMode === 'PYQ' ? selectedYear : 'ALL'}`;
                            const detailsOpen = Boolean(expandedDetails[mt.id]);

                            return (
                              <div
                                key={mt.id}
                                className="bg-[#F6F1E7]/45 px-4 py-3.5 dark:bg-[#141311]/45 sm:px-5"
                              >
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3
                                        className={`text-sm font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                                      >
                                        {pickLang(lang, mt.name, mt.name_hi)}
                                      </h3>

                                      {/* Max 2 quiet metadata tags */}
                                      {mt.weak_flag ? (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] dark:border-[#E06C65]/35 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]">
                                          <AlertTriangle className="h-2.5 w-2.5" />
                                          Weak
                                        </span>
                                      ) : mt.priority_tier === 'high' ? (
                                        <span className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B45309] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#D99B43]">
                                          High Yield
                                        </span>
                                      ) : null}

                                      {mt.is_free_sample ? (
                                        <span className="rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                                          Free
                                        </span>
                                      ) : !isUnlocked ? (
                                        <span className="inline-flex items-center gap-0.5 rounded-md border border-[#DED5C3] bg-[#EDE6D6]/70 px-1.5 py-0.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]">
                                          <Lock className="h-2.5 w-2.5" />
                                          Pro
                                        </span>
                                      ) : null}
                                    </div>

                                    <NcertVerdictPill
                                      theme={{
                                        slug: mt.slug,
                                        name: mt.name,
                                        name_hi: mt.name_hi,
                                        subject: mt.subject_name,
                                        parent_theme: theme.name,
                                        pyq_count: mt.total_pyqs,
                                      }}
                                      defaultOpen={selectedMicroThemeId === mt.id}
                                    />

                                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                                      <span>
                                        {mt.total_pyqs} PYQs · {mt.total_mocks}{' '}
                                        Mocks
                                      </span>
                                      {mt.attempted_count > 0 &&
                                        mt.accuracy_pct !== null && (
                                          <>
                                            <span>·</span>
                                            <span className="text-[#14532D] dark:text-[#6EE7B7]">
                                              {mt.accuracy_pct}% (
                                              {mt.correct_count}/
                                              {mt.attempted_count})
                                            </span>
                                          </>
                                        )}
                                      <button
                                        type="button"
                                        onClick={() => toggleDetails(mt.id)}
                                        className="inline-flex items-center gap-0.5 font-sans text-[11px] font-medium text-[#5C564C] underline-offset-2 hover:text-[#1A1815] hover:underline dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                                      >
                                        {detailsOpen
                                          ? isHi
                                            ? 'विवरण छुपाएँ'
                                            : 'Hide trend'
                                          : isHi
                                            ? 'नोट व ट्रेंड'
                                            : 'Trend & note'}
                                        <ChevronDown
                                          className={`h-3 w-3 transition-transform ${
                                            detailsOpen ? 'rotate-180' : ''
                                          }`}
                                        />
                                      </button>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={
                                      mtActiveCount === 0 ||
                                      launchingKey !== null
                                    }
                                    onClick={() =>
                                      void handleLaunchMicroThemeDrill(mt)
                                    }
                                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
                                  >
                                    {launchingKey === mtLaunchKey ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : isUnlocked ? (
                                      <Play className="h-3 w-3 fill-current" />
                                    ) : (
                                      <Lock className="h-3 w-3" />
                                    )}
                                    <span>
                                      {isHi
                                        ? `अभ्यास (${mtActiveCount})`
                                        : `Practice (${mtActiveCount})`}
                                    </span>
                                  </button>
                                </div>

                                {/* Progressive Disclosure: Examiner Note & PYQ Year Heatmap */}
                                {detailsOpen && (
                                  <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-[#DED5C3]/80 bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1 space-y-1">
                                      {mt.trend_badge && (
                                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                                          {mt.trend_badge}
                                        </div>
                                      )}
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
                                    <YearHeatmapStrip
                                      yearCounts={mt.year_counts}
                                      years={heatmapYearsAsc}
                                      selectedYear={selectedYear}
                                      compact
                                    />
                                  </div>
                                )}

                                {/* Contextual Inline Upgrade Notice (only when locked row clicked) */}
                                {showInlineLock && (
                                  <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-[#B45309]/35 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/10 sm:flex-row sm:items-center">
                                    <div className="min-w-0 text-xs">
                                      <div className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                                        {isHi
                                          ? 'यह माइक्रो-थीम Pro पास में शामिल है'
                                          : `Unlock "${mt.name}" (${mt.total_pyqs} PYQs · ${mt.total_mocks} Mocks)`}
                                      </div>
                                      <p className="mt-0.5 text-[11px] text-[#5C564C] dark:text-[#C5BEB2]">
                                        {isHi
                                          ? 'हर विषय का 1 सैंपल माइक्रो-थीम निःशुल्क है। सभी 242 माइक्रो-थीम अनलॉक करें।'
                                          : '1 Free Sample micro-theme per subject is open. Upgrade once to unlock all 242 GS-1 micro-themes.'}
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

            {/* Quiet Sync Footnote */}
            <div className="mt-6 flex items-center justify-between text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
              <span>
                {isHi
                  ? `${filteredThemes.length} थीम दिख रही हैं`
                  : `${filteredThemes.length} theme${filteredThemes.length === 1 ? '' : 's'} shown`}
              </span>
              <span className="font-mono text-[10px] opacity-80">
                {dataSource === 'supabase'
                  ? 'Live Question Bank Sync'
                  : 'Local Seed Mode'}
              </span>
            </div>
          </>
        )}
      </main>

      <Footer />

      {/* Focused Zero-Reload Inline Practice Runner Modal */}
      {activeSession && (
        <InlinePracticeRunner
          key={`${activeSession.microThemeId ?? activeSession.themeId ?? 'topic'}:${activeSession.id}`}
          session={activeSession}
          isGuest={isGuest}
          initialQuestionIndex={resumeQuestionIndex}
          guestReturnPath={(() => {
            const params = new URLSearchParams();
            if (activeSession.microThemeId) {
              const allMts = subjects.flatMap((s) =>
                s.themes.flatMap((t) => t.micro_themes)
              );
              const matched = allMts.find(
                (m) => m.id === activeSession.microThemeId
              );
              if (matched?.slug) {
                params.set('microTheme', matched.slug);
              }
            } else if (activeSubject?.slug) {
              params.set('subject', activeSubject.slug);
            }
            params.set('resume', '1');
            return `/explore?${params.toString()}`;
          })()}
          onBeforeGuestAuthRedirect={(questionIndex, questionId) => {
            saveGuestResumeState({
              route: '/explore',
              subjectId: selectedSubjectId || activeSubject?.id || null,
              microThemeId: activeSession.microThemeId ?? null,
              themeId: activeSession.themeId ?? null,
              mode:
                activeSession.modeFilter === 'MOCK' ? 'MOCK' : 'PYQ',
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
