'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Crosshair,
  Flame,
  Layers,
  Loader2,
  Lock,
  Map as MapIcon,
  MapPin,
  Mountain,
  PanelLeftOpen,
  Satellite,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import SiteNavbar from '@/components/SiteNavbar';
import UpgradeModal from '@/components/billing/UpgradeModal';
import InlinePracticeRunner from '@/components/explore/InlinePracticeRunner';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  canAccessMapLocation,
  canAccessMapQuizMode,
  isProProfile,
} from '@/lib/accessControl';
import {
  getSubCategorySwatchColor,
  loadAtlasWeakLocations,
} from '@/lib/atlasPalette';
import { type DiagnosticEngineOutput } from '@/lib/diagnosticEngine';
import {
  computeSpatialOrderRanks,
  fetchMapCatalog,
  matchesAtlasSearch,
} from '@/lib/mappingData';
import { getActiveProfile, isSupabaseConfigured } from '@/lib/supabaseClient';
import type { Profile, Question } from '@/types/diagnostic';
import type { ExplorePracticeSessionSpec } from '@/types/explore';
import {
  SUB_CATEGORY_META,
  SUBJECT_PILLAR_META,
  SUBJECT_PILLAR_ORDER,
  type MapLocationWithQuestions,
  type MapRegion,
  type MapSubCategory,
  type SpatialOrderMode,
  type SubjectPillar,
} from '@/types/mapping';
import AtlasSidebar, { type AtlasTab } from './AtlasSidebar';
import FlashcardRecallBar from './FlashcardRecallBar';
import type { BasemapStyle, MapFocusTarget } from './InteractiveMapCanvas';
import LocationDetailDrawer from './LocationDetailDrawer';
import MapQuizEngine, {
  type QuizPillarFilter,
} from './MapQuizEngine';

const InteractiveMapCanvas = dynamic(() => import('./InteractiveMapCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-[#EDE6D6]/75 dark:bg-[#1D1B18]">
      <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
      <span className="font-mono text-xs text-[#5C564C] dark:text-[#A39B8E]">
        Loading SahiTick Interactive Atlas…
      </span>
    </div>
  ),
});

type WorkspaceMode = 'EXPLORE' | 'RECALL';
type RecallSubTab = 'FLASHCARD' | 'PYQ_QUIZ';

function getPopulatedSubCategories(
  locs: MapLocationWithQuestions[]
): Set<MapSubCategory> {
  const set = new Set<MapSubCategory>();
  for (const loc of locs) {
    set.add(loc.sub_category);
  }
  return set;
}

function getDefaultLayersForTab(
  tab: AtlasTab,
  locs: MapLocationWithQuestions[]
): Set<MapSubCategory> {
  const populated = getPopulatedSubCategories(locs);
  const preferred: MapSubCategory[] =
    tab === 'india'
      ? ['rivers', 'mountains_passes', 'plateaus']
      : tab === 'world'
        ? ['straits_seas', 'world_physical']
        : ['places_in_news_india', 'places_in_news_world'];
  const picked = new Set<MapSubCategory>();
  for (const sc of preferred) {
    if (populated.has(sc)) picked.add(sc);
  }
  return picked.size > 0 ? picked : populated;
}

export default function MappingHubClient() {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const displayFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  // Data & Profile State
  const [locations, setLocations] = useState<MapLocationWithQuestions[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSource, setProfileSource] = useState<'supabase' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState(true);
  const [weakIdsVersion, setWeakIdsVersion] = useState(0);

  // Paywall & Inline Practice Runner Modals
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    lockedTitle?: string;
    hook?: string | null;
    recoverableMarks?: number | null;
  }>({ open: false });
  const [activePracticeSession, setActivePracticeSession] =
    useState<ExplorePracticeSessionSpec | null>(null);

  // Editorial Atlas Workspace Layout & Navigation State
  const [atlasTab, setAtlasTab] = useState<AtlasTab>('india');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeLayers, setActiveLayers] = useState<Set<MapSubCategory>>(
    () => new Set<MapSubCategory>(['rivers', 'mountains_passes', 'plateaus'])
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [pyqOnly, setPyqOnly] = useState(false);
  const [spatialOrder, setSpatialOrder] = useState<SpatialOrderMode>('off');
  const [mapStyle, setMapStyle] = useState<BasemapStyle>('relief');
  const [showInlineLabels, setShowInlineLabels] = useState(true);
  const [showStateBorders, setShowStateBorders] = useState(true);

  // Selection & Camera Choreography State
  const [selectedLocation, setSelectedLocation] =
    useState<MapLocationWithQuestions | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);

  // Recall Mode State (Flashcard Recall + Secondary PYQ Map Quiz tab)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('EXPLORE');
  const [recallSubTab, setRecallSubTab] = useState<RecallSubTab>('FLASHCARD');
  const [recallDeck, setRecallDeck] = useState<MapLocationWithQuestions[]>([]);
  const [recallTopicLabel, setRecallTopicLabel] = useState<string>('');
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallRevealedId, setRecallRevealedId] = useState<string | null>(null);

  // Existing Mode B (PYQ Map Quiz) State
  const [quizPillar, setQuizPillar] = useState<QuizPillarFilter>('MIXED');
  const [quizHighlight, setQuizHighlight] = useState<{
    correctLocationId?: string | null;
    wrongLocationId?: string | null;
  }>({});
  const [quizPinTapEvent, setQuizPinTapEvent] = useState<{
    loc: MapLocationWithQuestions;
    seq: number;
  } | null>(null);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const userIsPro = isProProfile(authenticatedProfile);
  const quizModeUnlocked = canAccessMapQuizMode(authenticatedProfile);

  const loadCatalog = useCallback(async () => {
    const [res, profRes] = await Promise.all([
      fetchMapCatalog(),
      getActiveProfile(),
    ]);
    setLocations(res.locations);
    setAllQuestions(res.allQuestions);
    setProfile(profRes.profile);
    setProfileSource(profRes.source);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const lockedLocationIds = useMemo(() => {
    const set = new Set<string>();
    for (const loc of locations) {
      if (!canAccessMapLocation(authenticatedProfile, loc)) {
        set.add(loc.id);
      }
    }
    return set;
  }, [locations, authenticatedProfile]);

  // Locations scoped to the active top tab: India | World | Places in News
  const tabLocations = useMemo(() => {
    if (atlasTab === 'news') {
      return locations.filter((l) => l.subject_pillar === 'current_affairs');
    }
    return locations.filter((l) => l.region === atlasTab);
  }, [locations, atlasTab]);

  // Keep active layers synchronized with populated sub-categories whenever catalog loads or tab changes
  useEffect(() => {
    if (tabLocations.length === 0) return;
    const populated = getPopulatedSubCategories(tabLocations);
    setActiveLayers((prev) => {
      const stillValid = new Set<MapSubCategory>();
      prev.forEach((sc) => {
        if (populated.has(sc)) stillValid.add(sc);
      });
      if (stillValid.size > 0) return stillValid;
      return getDefaultLayersForTab(atlasTab, tabLocations);
    });
  }, [atlasTab, tabLocations]);

  // Resolve MapRegion for viewport centering
  const mapRegion: MapRegion = useMemo(() => {
    if (atlasTab === 'world') return 'world';
    if (atlasTab === 'news') {
      const hasWorldNews = tabLocations.some((l) => l.region === 'world');
      const hasIndiaNews = tabLocations.some((l) => l.region === 'india');
      if (hasWorldNews && !hasIndiaNews) return 'world';
      return hasWorldNews ? 'world' : 'india';
    }
    return 'india';
  }, [atlasTab, tabLocations]);

  // Available pillars for PYQ Map Quiz selector
  const availablePillars = useMemo(() => {
    const counts = new Map<SubjectPillar, number>();
    for (const loc of tabLocations) {
      counts.set(loc.subject_pillar, (counts.get(loc.subject_pillar) ?? 0) + 1);
    }
    return SUBJECT_PILLAR_ORDER.filter((p) => (counts.get(p) ?? 0) > 0);
  }, [tabLocations]);

  // Weak-list entries saved locally for current tab
  const weakTabLocations = useMemo(() => {
    void weakIdsVersion;
    const weakMap = loadAtlasWeakLocations();
    return tabLocations.filter(
      (loc) => Boolean(weakMap[loc.id]) && !lockedLocationIds.has(loc.id)
    );
  }, [tabLocations, lockedLocationIds, weakIdsVersion]);

  // Visible locations for Explore vs Flashcard Recall vs PYQ Map Quiz
  const visibleLocations = useMemo(() => {
    if (workspaceMode === 'RECALL' && recallSubTab === 'FLASHCARD') {
      return recallDeck;
    }

    if (workspaceMode === 'RECALL' && recallSubTab === 'PYQ_QUIZ') {
      return tabLocations.filter((loc) => {
        if (quizPillar !== 'MIXED' && loc.subject_pillar !== quizPillar) {
          return false;
        }
        if (pyqOnly && loc.pyq_years.length === 0) return false;
        return true;
      });
    }

    // Explore mode: Multi-Layer Overlay + PYQ filter + instant search
    return tabLocations.filter((loc) => {
      if (activeLayers.size === 0) return false;
      if (!activeLayers.has(loc.sub_category)) return false;
      if (pyqOnly && loc.pyq_years.length === 0) return false;
      if (searchQuery.trim() && !matchesAtlasSearch(loc, searchQuery)) {
        return false;
      }
      return true;
    });
  }, [
    workspaceMode,
    recallSubTab,
    recallDeck,
    tabLocations,
    quizPillar,
    pyqOnly,
    activeLayers,
    searchQuery,
  ]);

  // Spatial ranks for sidebar + map synchronization
  const spatialRanks = useMemo(
    () =>
      workspaceMode === 'RECALL'
        ? new Map<string, number>()
        : computeSpatialOrderRanks(visibleLocations, spatialOrder),
    [visibleLocations, spatialOrder, workspaceMode]
  );

  // Linked questions for PYQ Map Quiz (Mode B)
  const regionLinkedQuestions = useMemo(() => {
    const allowedQIds = new Set<string>();
    for (const loc of visibleLocations) {
      for (const qId of loc.question_ids) allowedQIds.add(qId);
    }
    return allQuestions.filter((q) => allowedQIds.has(q.id));
  }, [visibleLocations, allQuestions]);

  // Active target in Flashcard Recall Mode -> smoothly flyTo / fitBounds!
  const activeRecallCard =
    workspaceMode === 'RECALL' && recallSubTab === 'FLASHCARD'
      ? recallDeck[recallIndex] ?? null
      : null;

  useEffect(() => {
    if (!activeRecallCard) return;
    setFocusTarget({
      lat: activeRecallCard.lat,
      lng: activeRecallCard.lng,
      zoom: Math.max(activeRecallCard.zoom_level, 6),
      location: activeRecallCard,
      seq: Date.now(),
    });
  }, [activeRecallCard]);

  // Auto-focus when instant search narrows to exactly 1 location in Explore mode
  useEffect(() => {
    if (workspaceMode !== 'EXPLORE') return;
    if (searchQuery.trim().length >= 2 && visibleLocations.length === 1) {
      const only = visibleLocations[0];
      setFocusTarget({
        lat: only.lat,
        lng: only.lng,
        zoom: Math.max(only.zoom_level, 6),
        location: only,
        seq: Date.now(),
      });
    }
  }, [searchQuery, visibleLocations, workspaceMode]);

  // Post-practice upgrade hook card (Phase 4 freemium)
  const renderPostMapSampleUpgradeCard = useCallback(
    (diagnostic: DiagnosticEngineOutput) => {
      if (userIsPro) return null;
      const recoverable = Math.max(
        0,
        diagnostic.potential_score - diagnostic.net_score
      );
      const hookText =
        recoverable > 0
          ? `You left +${recoverable.toFixed(2)} marks on the table in this Atlas drill. Unlock Mountains & Passes, Environment Reserves, History & Culture sites, World Straits & Active Recall Quizzes.`
          : 'Enjoyed practicing on the free Atlas sample layer? Unlock all Geography, Environment, History & Culture, Places in News layers and Active Recall Map Quizzes.';

      return (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#B45309]/35 bg-[#B45309]/[0.07] p-4 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/10 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
              <Sparkles className="h-3.5 w-3.5" />
              {isHi
                ? 'पूर्ण UPSC एटलस अनलॉक करें'
                : 'UNLOCK FULL UPSC INTERACTIVE ATLAS'}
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
                lockedTitle:
                  activePracticeSession?.microThemeName ?? 'Full UPSC Atlas',
                hook: hookText,
                recoverableMarks: recoverable > 0 ? recoverable : null,
              })
            }
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
          >
            <Lock className="h-3.5 w-3.5" />
            {isHi ? 'प्रो पास अनलॉक करें' : 'Unlock All Layers'}
          </button>
        </div>
      );
    },
    [userIsPro, isHi, langFont, activePracticeSession]
  );

  // Handlers
  const handleAtlasTabChange = (nextTab: AtlasTab) => {
    setAtlasTab(nextTab);
    setSearchQuery('');
    setSelectedLocation(null);
    setFocusTarget(null);
    setQuizHighlight({});
    setQuizPillar('MIXED');
    setWorkspaceMode('EXPLORE');

    const nextTabLocs =
      nextTab === 'news'
        ? locations.filter((l) => l.subject_pillar === 'current_affairs')
        : locations.filter((l) => l.region === nextTab);
    setActiveLayers(getDefaultLayersForTab(nextTab, nextTabLocs));
  };

  const handleToggleLayer = (subCat: MapSubCategory) => {
    setWorkspaceMode('EXPLORE');
    setFocusTarget(null);
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(subCat)) next.delete(subCat);
      else next.add(subCat);
      return next;
    });
  };

  const handleClearLayers = () => {
    setActiveLayers(new Set());
    setSelectedLocation(null);
    setFocusTarget(null);
  };

  const handleSelectAllLayers = () => {
    setActiveLayers(getPopulatedSubCategories(tabLocations));
    setFocusTarget(null);
  };

  const startFlashcardDeck = useCallback(
    (deckLocs: MapLocationWithQuestions[], label: string) => {
      setSelectedLocation(null);
      setQuizHighlight({});
      setSpatialOrder('off');
      setRecallDeck(deckLocs);
      setRecallTopicLabel(label);
      setRecallIndex(0);
      setRecallSubTab('FLASHCARD');
      setWorkspaceMode('RECALL');
      // Auto-collapse clutter on desktop so recall feels expansive & focused
      setSidebarOpen(false);
    },
    []
  );

  const handleLaunchTopicRecall = (subCat: MapSubCategory) => {
    const meta = SUB_CATEGORY_META[subCat];
    const topicLocs = tabLocations.filter((l) => l.sub_category === subCat);
    if (topicLocs.length === 0) return;

    const unlocked = topicLocs.filter((l) => !lockedLocationIds.has(l.id));
    if (unlocked.length === 0) {
      setUpgradeModal({
        open: true,
        lockedTitle: `${meta.label} — Flashcard Recall`,
        hook: `Unlock ${meta.label} (${topicLocs.length} UPSC locations) for distraction-free Flashcard Recall, Mistake Vault sync & Pin-Drop Quizzes.`,
      });
      return;
    }

    startFlashcardDeck(unlocked, isHi ? meta.label_hi : meta.label);
  };

  const handleLaunchActiveRecall = () => {
    const pool = visibleLocations.length > 0 ? visibleLocations : tabLocations;
    const unlocked = pool.filter((l) => !lockedLocationIds.has(l.id));
    if (unlocked.length === 0) {
      setUpgradeModal({
        open: true,
        lockedTitle: 'Active Flashcard Recall Mode',
        hook: 'Free users get instant Flashcard Recall on India Rivers. Upgrade to SahiTick Pro to unlock Flashcard Recall & Pin-Drop Quizzes across all India & World layers.',
      });
      return;
    }

    const label =
      activeLayers.size === 1
        ? (() => {
            const sc = Array.from(activeLayers)[0];
            return isHi
              ? SUB_CATEGORY_META[sc].label_hi
              : SUB_CATEGORY_META[sc].label;
          })()
        : isHi
          ? 'सक्रिय एटलस परतें'
          : 'Active Atlas Layers';

    startFlashcardDeck(unlocked, label);
  };

  const handleRecallWeakList = () => {
    if (weakTabLocations.length === 0) return;
    startFlashcardDeck(
      weakTabLocations,
      isHi ? 'कमज़ोर स्थान दोहराव' : 'Missed Spots Revision'
    );
  };

  const handleExitRecall = useCallback(() => {
    setWorkspaceMode('EXPLORE');
    setRecallRevealedId(null);
    setQuizHighlight({});
    setFocusTarget(null);
    setSidebarOpen(true);
  }, []);

  const handleMapSelectLocation = useCallback(
    (loc: MapLocationWithQuestions) => {
      if (workspaceMode === 'RECALL') {
        if (recallSubTab === 'PYQ_QUIZ') {
          setQuizPinTapEvent((prev) => ({
            loc,
            seq: (prev?.seq ?? 0) + 1,
          }));
        }
        return;
      }

      setSelectedLocation(loc);
      setFocusTarget({
        lat: loc.lat,
        lng: loc.lng,
        zoom: Math.max(loc.zoom_level, 6),
        location: loc,
        seq: Date.now(),
      });
    },
    [workspaceMode, recallSubTab]
  );

  const handleFocusLocation = useCallback((loc: MapLocationWithQuestions) => {
    setFocusTarget({
      lat: loc.lat,
      lng: loc.lng,
      zoom: Math.max(loc.zoom_level, 6),
      location: loc,
      seq: Date.now(),
    });
  }, []);

  const handleLaunchLocationQuestions = (loc: MapLocationWithQuestions) => {
    if (loc.linked_questions.length === 0) return;
    const pMeta = SUBJECT_PILLAR_META[loc.subject_pillar];
    setActivePracticeSession({
      id: `map-${loc.slug}-${Date.now()}`,
      title: `${loc.name} — Linked PYQs & Mocks`,
      title_hi: loc.name_hi ? `${loc.name_hi} — संबद्ध प्रश्न` : null,
      source: 'MAPPING',
      microThemeId: null,
      microThemeName: loc.name,
      subjectName: `UPSC Atlas · ${pMeta.label}`,
      themeName: loc.region === 'india' ? 'India Atlas' : 'World Atlas',
      questions: loc.linked_questions,
      isFreeSample: loc.is_free_sample,
    });
  };

  const activeLayerArray = useMemo(
    () => Array.from(activeLayers),
    [activeLayers]
  );

  const activeFilterKey =
    workspaceMode === 'RECALL'
      ? `recall:${recallSubTab}:${atlasTab}:${quizPillar}:${pyqOnly}:${recallDeck.length}`
      : `explore:${atlasTab}:${[...activeLayerArray].sort().join(',')}:${pyqOnly}:${searchQuery.trim().toLowerCase()}`;

  const isFlashcardActive =
    workspaceMode === 'RECALL' && recallSubTab === 'FLASHCARD';
  const isPyqQuizActive =
    workspaceMode === 'RECALL' && recallSubTab === 'PYQ_QUIZ';
  const showRightInspector =
    workspaceMode === 'EXPLORE' && Boolean(selectedLocation);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      {/* ================================================================== */}
      {/* Full-Viewport SahiTick Atlas Workspace (`h-[calc(100vh-64px)]`)    */}
      {/* ================================================================== */}
      <div className="relative flex h-[calc(100dvh-64px)] w-full flex-1 overflow-hidden md:h-[calc(100vh-64px)]">
        {/* Desktop Collapsible Syllabus Sidebar (~310px) */}
        <div
          className={`hidden h-full shrink-0 overflow-hidden transition-[width] duration-200 ease-out lg:block ${
            sidebarOpen ? 'w-[310px]' : 'w-0'
          }`}
        >
          <div className="h-full w-[310px]">
            <AtlasSidebar
              atlasTab={atlasTab}
              onAtlasTabChange={handleAtlasTabChange}
              tabLocations={tabLocations}
              visibleLocations={visibleLocations}
              activeLayers={activeLayers}
              onToggleLayer={handleToggleLayer}
              onClearLayers={handleClearLayers}
              onSelectAllLayers={handleSelectAllLayers}
              onLaunchTopicRecall={handleLaunchTopicRecall}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              spatialOrder={spatialOrder}
              spatialRanks={spatialRanks}
              selectedLocationId={selectedLocation?.id ?? null}
              lockedLocationIds={lockedLocationIds}
              onSelectLocation={handleMapSelectLocation}
              onCollapseDesktop={() => setSidebarOpen(false)}
              weakCount={weakTabLocations.length}
              onRecallWeakList={handleRecallWeakList}
            />
          </div>
        </div>

        {/* Mobile Slide-Over Syllabus Sheet */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-[#1A1815]/45 backdrop-blur-[2px]"
            />
            <div className="relative z-10 h-full w-[86vw] max-w-[320px] shadow-2xl">
              <AtlasSidebar
                atlasTab={atlasTab}
                onAtlasTabChange={handleAtlasTabChange}
                tabLocations={tabLocations}
                visibleLocations={visibleLocations}
                activeLayers={activeLayers}
                onToggleLayer={handleToggleLayer}
                onClearLayers={handleClearLayers}
                onSelectAllLayers={handleSelectAllLayers}
                onLaunchTopicRecall={handleLaunchTopicRecall}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                spatialOrder={spatialOrder}
                spatialRanks={spatialRanks}
                selectedLocationId={selectedLocation?.id ?? null}
                lockedLocationIds={lockedLocationIds}
                onSelectLocation={handleMapSelectLocation}
                onCollapseDesktop={() => setMobileSidebarOpen(false)}
                onCloseMobile={() => setMobileSidebarOpen(false)}
                isMobileSheet
                weakCount={weakTabLocations.length}
                onRecallWeakList={handleRecallWeakList}
              />
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* Expansive Full-Bleed Map Canvas Stage                            */}
        {/* ================================================================ */}
        <section className="relative h-full min-w-0 flex-1 overflow-hidden">
          {loading ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-[#EDE6D6]/75 dark:bg-[#1D1B18]">
              <Loader2 className="h-6 w-6 animate-spin text-[#14532D] dark:text-[#34A876]" />
              <span className="font-mono text-xs text-[#5C564C] dark:text-[#A39B8E]">
                {isHi
                  ? 'UPSC एटलस लोड हो रहा है…'
                  : 'Loading Multi-Subject UPSC Atlas…'}
              </span>
            </div>
          ) : (
            <InteractiveMapCanvas
              region={mapRegion}
              filterKey={activeFilterKey}
              locations={visibleLocations}
              selectedLocationId={
                workspaceMode === 'EXPLORE'
                  ? selectedLocation?.id ?? null
                  : null
              }
              focusTarget={focusTarget}
              mapStyle={mapStyle}
              showInlineLabels={showInlineLabels}
              showStateBorders={showStateBorders}
              hideLabelsForQuiz={workspaceMode === 'RECALL'}
              recallTargetId={activeRecallCard?.id ?? null}
              recallRevealedId={
                isFlashcardActive
                  ? recallRevealedId
                  : isPyqQuizActive
                    ? (quizHighlight.correctLocationId ?? null)
                    : null
              }
              hasBottomRecallBar={isFlashcardActive}
              hasRightInspector={showRightInspector || isPyqQuizActive}
              quizHighlight={quizHighlight}
              lockedLocationIds={lockedLocationIds}
              spatialOrder={workspaceMode === 'EXPLORE' ? spatialOrder : 'off'}
              onSelectLocation={handleMapSelectLocation}
            />
          )}

          {/* ============================================================== */}
          {/* Floating Translucent Ivory / Frosted-Glass Top HUD Bar         */}
          {/* ============================================================== */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-[22] flex flex-wrap items-center justify-between gap-2">
            {/* Left Cluster: Sidebar Toggle + Active Layers OR Recall Switcher */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* Mobile Sidebar Trigger */}
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-3 py-1.5 text-xs font-semibold text-[#1A1815] shadow-md backdrop-blur-md transition hover:border-[#14532D]/50 dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] lg:hidden"
              >
                <PanelLeftOpen className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                <span>{isHi ? 'परतें' : 'Atlas'}</span>
                {activeLayers.size > 0 && (
                  <span className="rounded-full bg-[#14532D] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                    {activeLayers.size}
                  </span>
                )}
              </button>

              {/* Desktop Sidebar Re-Open Trigger when collapsed */}
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="hidden items-center gap-1.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-3 py-1.5 text-xs font-semibold text-[#1A1815] shadow-md backdrop-blur-md transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] lg:inline-flex"
                >
                  <PanelLeftOpen className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                  <span>{isHi ? 'सिलेबस पैनल' : 'Syllabus Layers'}</span>
                </button>
              )}

              {workspaceMode === 'RECALL' ? (
                /* Recall Mode Switcher: Flashcard Recall | PYQ Map Quiz + Exit */
                <div className="flex flex-wrap items-center gap-1.5">
                  <div
                    role="tablist"
                    aria-label="Recall mode format"
                    className="inline-flex items-center gap-0.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/94 p-0.5 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/94"
                  >
                    <button
                      role="tab"
                      type="button"
                      aria-selected={recallSubTab === 'FLASHCARD'}
                      onClick={() => {
                        setRecallSubTab('FLASHCARD');
                        setQuizHighlight({});
                        if (recallDeck.length === 0) {
                          handleLaunchActiveRecall();
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        recallSubTab === 'FLASHCARD'
                          ? 'bg-[#D97706] text-[#FBF8F1] shadow-sm dark:bg-[#D99B43] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <Zap className="h-3 w-3" />
                      <span>
                        {isHi ? 'फ़्लैशकार्ड रिकॉल' : 'Flashcard Recall'}
                      </span>
                    </button>

                    <button
                      role="tab"
                      type="button"
                      aria-selected={recallSubTab === 'PYQ_QUIZ'}
                      onClick={() => {
                        setRecallSubTab('PYQ_QUIZ');
                        setFocusTarget(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        recallSubTab === 'PYQ_QUIZ'
                          ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <Crosshair className="h-3 w-3" />
                      <span>{isHi ? 'PYQ मैप क्विज़' : 'PYQ Map Quiz'}</span>
                      {!quizModeUnlocked && <Lock className="h-2.5 w-2.5 opacity-80" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleExitRecall}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#5C564C] shadow-md backdrop-blur-md transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                  >
                    <X className="h-3 w-3" />
                    <span>{isHi ? 'एटलस' : 'Exit Recall'}</span>
                  </button>
                </div>
              ) : (
                /* Explore Mode: Active Multi-Layer Pills */
                <div className="hidden flex-wrap items-center gap-1 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/90 px-2 py-1 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/90 md:inline-flex">
                  {activeLayerArray.length === 0 ? (
                    <span className="px-1.5 font-mono text-[10px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
                      {isHi ? 'कोई परत सक्रिय नहीं' : 'No active layers'}
                    </span>
                  ) : (
                    <>
                      {activeLayerArray.slice(0, 4).map((sc) => {
                        const meta = SUB_CATEGORY_META[sc];
                        const swatch = getSubCategorySwatchColor(sc);
                        return (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => handleToggleLayer(sc)}
                            title={`Hide ${meta.label}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7] px-2 py-0.5 text-[11px] font-semibold text-[#1A1815] transition hover:border-[#B45309]/40 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: swatch }}
                            />
                            <span>{isHi ? meta.label_hi : meta.label}</span>
                            <X className="h-2.5 w-2.5 text-[#5C564C] dark:text-[#A39B8E]" />
                          </button>
                        );
                      })}
                      {activeLayerArray.length > 4 && (
                        <span className="px-1 font-mono text-[10px] font-semibold text-[#5C564C]">
                          +{activeLayerArray.length - 4}
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Right Cluster: Basemap Switch + Spatial Order + PYQ Only + Recall CTA */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* 3-Way Basemap Switch: Relief | Topo | Satellite */}
              <div
                role="group"
                aria-label="Atlas basemap style"
                className="inline-flex items-center gap-0.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 p-0.5 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92"
              >
                {(
                  [
                    {
                      key: 'relief',
                      label: isHi ? 'रिलीफ़' : 'Relief',
                      Icon: Mountain,
                    },
                    {
                      key: 'topo',
                      label: isHi ? 'टोपो' : 'Topo',
                      Icon: Layers,
                    },
                    {
                      key: 'satellite',
                      label: isHi ? 'सैटेलाइट' : 'Satellite',
                      Icon: Satellite,
                    },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const active = mapStyle === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMapStyle(key)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-2.5 ${
                        active
                          ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Inline Labels Toggle (Explore Mode — Always Auto-Hidden in Recall) */}
              {workspaceMode === 'EXPLORE' && (
                <button
                  type="button"
                  onClick={() => setShowInlineLabels((prev) => !prev)}
                  aria-pressed={showInlineLabels}
                  title="Toggle inline labels on rivers, ranges & plateaus"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                    showInlineLabels
                      ? 'border-[#14532D]/55 bg-[#FBF8F1]/95 text-[#14532D] dark:border-[#34A876]/55 dark:bg-[#1D1B18]/95 dark:text-[#6EE7B7]'
                      : 'border-[#DED5C3]/95 bg-[#FBF8F1]/90 text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18]/90 dark:text-[#A39B8E]'
                  }`}
                >
                  <Tag className="h-3 w-3" />
                  <span className="hidden sm:inline">
                    {isHi ? 'लेबल' : 'Labels'}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      showInlineLabels
                        ? 'bg-[#14532D] dark:bg-[#34A876]'
                        : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                    }`}
                  />
                </button>
              )}

              {/* Official Survey of India States Overlay Toggle (India Region) */}
              {mapRegion === 'india' && (
                <button
                  type="button"
                  onClick={() => setShowStateBorders((prev) => !prev)}
                  aria-pressed={showStateBorders}
                  title="Toggle India state & UT borders"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                    showStateBorders
                      ? 'border-[#14532D]/55 bg-[#FBF8F1]/95 text-[#14532D] dark:border-[#34A876]/55 dark:bg-[#1D1B18]/95 dark:text-[#6EE7B7]'
                      : 'border-[#DED5C3]/95 bg-[#FBF8F1]/90 text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18]/90 dark:text-[#A39B8E]'
                  }`}
                >
                  <MapIcon className="h-3 w-3" />
                  <span className="hidden sm:inline">
                    {isHi ? 'राज्य' : 'States'}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      showStateBorders
                        ? 'bg-[#14532D] dark:bg-[#34A876]'
                        : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                    }`}
                  />
                </button>
              )}

              {/* Spatial Order Toggle: N→S | W→E | Off (Explore Mode) */}
              {workspaceMode === 'EXPLORE' && (
                <div
                  role="group"
                  aria-label="Spatial order overlay"
                  className="inline-flex items-center gap-0.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 p-0.5 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSpatialOrder((prev) => (prev === 'ns' ? 'off' : 'ns'))
                    }
                    aria-pressed={spatialOrder === 'ns'}
                    className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 font-mono text-[11px] font-bold transition ${
                      spatialOrder === 'ns'
                        ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                        : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <ArrowDown className="h-3 w-3" />
                    <span>N→S</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSpatialOrder((prev) => (prev === 'we' ? 'off' : 'we'))
                    }
                    aria-pressed={spatialOrder === 'we'}
                    className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 font-mono text-[11px] font-bold transition ${
                      spatialOrder === 'we'
                        ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                        : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <ArrowRight className="h-3 w-3" />
                    <span>W→E</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpatialOrder('off')}
                    aria-pressed={spatialOrder === 'off'}
                    className={`rounded-lg px-2 py-1.5 font-mono text-[10.5px] font-semibold transition ${
                      spatialOrder === 'off'
                        ? 'bg-[#EDE6D6] text-[#1A1815] dark:bg-[#26231E] dark:text-[#F3EFE6]'
                        : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]'
                    }`}
                  >
                    Off
                  </button>
                </div>
              )}

              {/* PYQ Hotspots Only Pill */}
              {!isFlashcardActive && (
                <button
                  type="button"
                  onClick={() => {
                    setPyqOnly((prev) => !prev);
                    setFocusTarget(null);
                  }}
                  aria-pressed={pyqOnly}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                    pyqOnly
                      ? 'border-[#B45309] bg-[#B45309] text-[#FBF8F1] dark:border-[#D99B43] dark:bg-[#D99B43] dark:text-[#141311]'
                      : 'border-[#DED5C3]/95 bg-[#FBF8F1]/92 text-[#5C564C] hover:border-[#B45309]/50 hover:text-[#B45309] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#A39B8E]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {isHi ? 'केवल PYQ हॉटस्पॉट्स' : 'PYQ Hotspots Only'}
                  </span>
                  <span className="sm:hidden">PYQ</span>
                </button>
              )}

              {/* Quick Recall Mode Launch CTA (Explore Mode) */}
              {workspaceMode === 'EXPLORE' && (
                <button
                  type="button"
                  onClick={handleLaunchActiveRecall}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D97706]/50 bg-[#D97706] px-3 py-1.5 text-[11px] font-semibold text-[#FBF8F1] shadow-md transition hover:bg-[#B45309] dark:border-[#D99B43]/50 dark:bg-[#D99B43] dark:text-[#141311]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>{isHi ? 'रिकॉल मोड' : 'Recall Mode'}</span>
                </button>
              )}
            </div>
          </div>

          {/* ============================================================== */}
          {/* Empty State Pill (When All Layers Cleared or 0 Search Matches) */}
          {/* ============================================================== */}
          {!loading &&
            workspaceMode === 'EXPLORE' &&
            visibleLocations.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-[21] flex items-center justify-center p-4">
                <div className="pointer-events-auto max-w-sm rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/96 p-5 text-center shadow-xl backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/96">
                  <MapPin className="mx-auto h-5 w-5 text-[#14532D] dark:text-[#34A876]" />
                  <p className="mt-2 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    {activeLayers.size === 0
                      ? isHi
                        ? 'सभी परतें बंद हैं'
                        : 'All Atlas layers are cleared'
                      : isHi
                        ? 'इस फ़िल्टर से कोई स्थान नहीं मिला'
                        : 'No Atlas features match this filter'}
                  </p>
                  <p className="mt-1 text-xs text-[#5C564C] dark:text-[#A39B8E]">
                    {activeLayers.size === 0
                      ? isHi
                        ? 'बाईं ओर से कोई भी विषय चुनें या सभी परतें वापस चालू करें।'
                        : 'Toggle any topic layer from the syllabus sidebar or show all layers.'
                      : isHi
                        ? 'खोज या PYQ फ़िल्टर बदलकर पुनः प्रयास करें।'
                        : 'Clear your search query or toggle off PYQ-only filtering.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPyqOnly(false);
                      handleSelectAllLayers();
                    }}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    {isHi ? 'सभी परतें दिखाएँ' : 'Show All Layers'}
                  </button>
                </div>
              </div>
            )}

          {/* ============================================================== */}
          {/* Right Slide-Over Inspector Card (Explore Mode Only)            */}
          {/* ============================================================== */}
          {workspaceMode === 'EXPLORE' && (
            <LocationDetailDrawer
              location={selectedLocation}
              isLocked={
                selectedLocation
                  ? !canAccessMapLocation(
                      authenticatedProfile,
                      selectedLocation
                    )
                  : false
              }
              onClose={() => setSelectedLocation(null)}
              onFocusOnMap={handleFocusLocation}
              onLaunchQuestions={handleLaunchLocationQuestions}
              onRequestUpgrade={(loc) =>
                setUpgradeModal({
                  open: true,
                  lockedTitle: loc.name,
                  hook: `Unlock "${loc.name}" (${loc.pyq_years.length > 0 ? `UPSC ${loc.pyq_years.join(', ')}` : 'High-Yield Atlas'}), all India & World pillars, and Active Recall Quizzes.`,
                })
              }
            />
          )}

          {/* ============================================================== */}
          {/* RECALL TAB 1: Floating Bottom Flashcard Recall Bar             */}
          {/* ============================================================== */}
          {isFlashcardActive && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[24]">
              <FlashcardRecallBar
                deck={recallDeck}
                topicLabel={recallTopicLabel}
                currentIndex={recallIndex}
                onIndexChange={setRecallIndex}
                onExit={handleExitRecall}
                onLaunchLinkedPyq={handleLaunchLocationQuestions}
                onRetrySubset={(missed) =>
                  startFlashcardDeck(
                    missed,
                    isHi ? 'चूके हुए कार्ड' : 'Missed Cards Retry'
                  )
                }
                onWeakListMutated={() => setWeakIdsVersion((v) => v + 1)}
                onRevealStateChange={setRecallRevealedId}
                shortcutsDisabled={
                  Boolean(activePracticeSession) || upgradeModal.open
                }
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* RECALL TAB 2: Secondary PYQ Map Quiz Panel (Existing Mode B)   */}
          {/* ============================================================== */}
          {isPyqQuizActive && (
            <aside
              className={`fixed inset-x-0 bottom-0 z-40 flex max-h-[76vh] flex-col rounded-t-2xl shadow-2xl lg:absolute lg:inset-x-auto lg:bottom-3 lg:right-3 lg:top-[64px] lg:z-[25] lg:max-h-none lg:w-[400px] lg:rounded-2xl ${
                quizModeUnlocked
                  ? 'overflow-hidden bg-transparent'
                  : 'border-t border-[#DED5C3] bg-[#FBF8F1]/98 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/98 lg:border'
              }`}
            >
              {!quizModeUnlocked ? (
                <div className="flex h-full flex-col justify-between overflow-y-auto p-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B45309]/35 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                      <Lock className="h-3 w-3" />
                      {isHi ? 'PRO एक्टिव रिकॉल मोड' : 'PRO PYQ MAP QUIZ MODE'}
                    </span>
                    <h3
                      className={`mt-3 text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${displayFont}`}
                    >
                      {isHi
                        ? 'पिन-ड्रॉप पहचान व उत्तर-दक्षिण मैप क्विज़'
                        : 'Pin-Drop Recall & Spatial Order PYQ Quiz'}
                    </h3>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
                    >
                      {isHi
                        ? 'भारत की नदियों पर फ़्लैशकार्ड रिकॉल व एक्सप्लोर मोड मुफ्त है। पिन-ड्रॉप क्विज़, क्रम-आधारित PYQ ड्रिल और सभी प्रो लेयर्स के लिए Pro पास अनलॉक करें।'
                        : 'Flashcard Recall & Explore on India Rivers is 100% free. Upgrade to SahiTick Pro for Pin-Drop Identification, N→S / W→E Spatial MCQs & all 4 UPSC Atlas pillars.'}
                    </p>

                    <ul className="mt-4 space-y-2.5 border-t border-[#DED5C3] pt-4 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:text-[#E5DFD3]">
                      {[
                        isHi
                          ? 'पिन-ड्रॉप पहचान: छिपे लेबल के साथ नदी, रिज़र्व या जलडमरूमध्य पर टैप करें'
                          : 'Pin-Drop Recall across Geography, Environment, History & Places in News',
                        isHi
                          ? 'उत्तर→दक्षिण व पश्चिम→पूर्व क्रम-आधारित UPSC PYQ ड्रिल्स'
                          : 'N→S & W→E Spatial Order MCQs with auto-fly camera reveal',
                        isHi
                          ? 'सभी पर्वत श्रेणियाँ, दर्रे, टाइगर रिज़र्व व चर्चा में स्थान अनलॉक'
                          : 'Full access to Ranges, Passes, IUCN species cards & CA hotspots',
                        isHi
                          ? 'गलत मैप प्रश्नों का मिस्टेक वॉल्ट में ऑटो-सिंक'
                          : 'Weak Atlas Zone Audit & automatic Mistake Vault sync',
                      ].map((point) => (
                        <li
                          key={point}
                          className={`flex items-start gap-2 ${langFont}`}
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setUpgradeModal({
                          open: true,
                          lockedTitle: 'Active Recall PYQ Map Quiz Mode',
                          hook: 'Train UPSC spatial memory with Pin-Drop Identification, N→S / W→E ordering drills, and full 4-pillar India + World Atlas layers.',
                        })
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {isHi
                        ? 'प्रो पास अनलॉक करें (₹399 से)'
                        : 'Unlock PYQ Map Quiz & All Layers'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecallSubTab('FLASHCARD');
                        if (recallDeck.length === 0) {
                          handleLaunchActiveRecall();
                        }
                      }}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-4 py-2 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
                    >
                      {isHi
                        ? 'फ़्लैशकार्ड रिकॉल पर लौटें'
                        : 'Switch to Flashcard Recall'}
                    </button>
                  </div>
                </div>
              ) : (
                <MapQuizEngine
                  region={mapRegion}
                  quizPillar={quizPillar}
                  onQuizPillarChange={setQuizPillar}
                  availablePillars={availablePillars}
                  locations={visibleLocations}
                  linkedQuestions={regionLinkedQuestions}
                  selectedPinEvent={quizPinTapEvent}
                  onFocusLocation={setFocusTarget}
                  onHighlightPins={setQuizHighlight}
                />
              )}
            </aside>
          )}
        </section>
      </div>

      {/* Inline Practice Runner for Location-Linked PYQs & Mocks */}
      {activePracticeSession && (
        <InlinePracticeRunner
          session={activePracticeSession}
          onClose={() => setActivePracticeSession(null)}
          reportFooterSlot={renderPostMapSampleUpgradeCard}
        />
      )}

      {/* Existing Razorpay Upgrade Modal (Phase 4 Freemium Gating Preserved) */}
      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal({ open: false })}
        triggerFeature="MAPPING"
        lockedItemTitle={upgradeModal.lockedTitle}
        personalizedHook={upgradeModal.hook}
        recoverableMarks={upgradeModal.recoverableMarks}
        onUpgradeSuccess={(updatedProfile) => {
          setProfile(updatedProfile);
          void loadCatalog();
        }}
      />
    </div>
  );
}
