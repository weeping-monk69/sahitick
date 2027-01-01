'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BookOpen,
  Check,
  ChevronDown,
  Crosshair,
  Flame,
  Layers,
  ListOrdered,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  PanelLeftOpen,
  Satellite,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import SiteNavbar from '@/components/SiteNavbar';
import GuestSignInGateModal from '@/components/auth/GuestSignInGateModal';
import UpgradeModal from '@/components/billing/UpgradeModal';
import InlinePracticeRunner from '@/components/explore/InlinePracticeRunner';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  canAccessMapLocation,
  canAccessMapQuizMode,
  isProProfile,
} from '@/lib/accessControl';
import {
  findLinkedRiversForLocation,
  isMustMemorizeLocation,
} from '@/lib/atlasMnemonics';
import { getSubCategorySwatchColor, isRiverFeature } from '@/lib/atlasPalette';
import {
  extractStatesForLocation,
  getAtlasSystemById,
  resolveFeatureXRayCorridor,
  resolveSystemLocations,
} from '@/lib/atlasSystems';
import {
  ATLAS_STORY_TOURS,
  resolveTourStops,
  type AtlasStoryTour,
} from '@/lib/atlasTours';
import { type DiagnosticEngineOutput } from '@/lib/diagnosticEngine';
import {
  computeSpatialOrderRanks,
  fetchMapCatalog,
  matchesAtlasSearch,
  matchesWorldContinent,
} from '@/lib/mappingData';
import { MAP_THEORY_CONCEPTS } from '@/lib/mapTheoryGlossary';
import {
  computeRoadmapSummary,
  getAtlasUserScopeKey,
  loadAtlasMastery,
  recordAtlasMasteredLocations,
  recordAtlasTourCompleted,
  recordAtlasWeakLocations,
  type AtlasMasteryState,
  type MappingRoadmapDay,
} from '@/lib/mappingRoadmap';
import {
  consumeGuestResumeState,
  getGuestAttemptCount,
  isGuestVisitor,
  saveGuestResumeState,
} from '@/lib/guestGate';
import { recordAtlasRecallProgress } from '@/lib/readinessEngine';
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
  type WorldContinent,
} from '@/types/mapping';
import AtlasSidebar, {
  INDIA_DOMAIN_TABS,
  TAB_LAYERS,
  type AtlasSidebarProps,
  type AtlasTab,
  type NewsRegionFilter,
  type WorkspaceTab,
} from './AtlasSidebar';
import FlashcardRecallBar, {
  type RecallSessionStats,
} from './FlashcardRecallBar';
import GuidedTourPlayer from './GuidedTourPlayer';
import type {
  BasemapStyle,
  MapFocusTarget,
  OrderDrillMapOverlay,
} from './InteractiveMapCanvas';
import LocationDetailDrawer from './LocationDetailDrawer';
import MapQuizEngine, {
  SpatialOrderDrillBar,
  type QuizPillarFilter,
} from './MapQuizEngine';
import { MapTheoryDrawer } from './MapTheorySheet';
import SystemXRayRibbon from './SystemXRayRibbon';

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
type RecallSubTab = 'FLASHCARD' | 'ORDER_DRILL' | 'PYQ_QUIZ';

function getPopulatedSubCategories(
  locs: MapLocationWithQuestions[]
): Set<MapSubCategory> {
  const set = new Set<MapSubCategory>();
  for (const loc of locs) {
    set.add(loc.sub_category);
  }
  return set;
}

function getLocationsForTab(
  tab: AtlasTab,
  locs: MapLocationWithQuestions[],
  worldContinent: WorldContinent,
  newsScope: NewsRegionFilter
): MapLocationWithQuestions[] {
  switch (tab) {
    case 'india_geo':
      return locs.filter(
        (l) => l.region === 'india' && l.subject_pillar === 'geography'
      );
    case 'human_econ':
      return locs.filter((l) => l.subject_pillar === 'human_economic');
    case 'environment':
      return locs.filter((l) => l.subject_pillar === 'environment');
    case 'history':
      return locs.filter((l) => l.subject_pillar === 'history_culture');
    case 'world':
      return locs.filter(
        (l) =>
          l.region === 'world' &&
          l.subject_pillar === 'geography' &&
          matchesWorldContinent(l, worldContinent)
      );
    case 'news':
      return locs.filter((l) => {
        if (l.subject_pillar !== 'current_affairs') return false;
        if (newsScope === 'india') return l.region === 'india';
        if (newsScope === 'world') return l.region === 'world';
        return true;
      });
  }
}

function getDefaultLayersForTab(
  tab: AtlasTab,
  locs: MapLocationWithQuestions[]
): Set<MapSubCategory> {
  const populated = getPopulatedSubCategories(locs);
  const preferredByTab: Record<AtlasTab, MapSubCategory[]> = {
    india_geo: ['rivers'],
    human_econ: ['minerals_belts'],
    environment: ['tiger_reserves'],
    history: ['ivc_prehistoric'],
    world: ['straits_seas', 'ocean_currents_winds'],
    news: ['places_in_news_india', 'places_in_news_world'],
  };
  // Calm first-load state: ONE hero layer per tab (In News keeps its 2 CA layers)
  const picked = new Set<MapSubCategory>();
  for (const sc of preferredByTab[tab]) {
    if (!populated.has(sc)) continue;
    picked.add(sc);
    if (tab !== 'news') break;
  }
  return picked.size > 0 ? picked : populated;
}


type MountainTypeFilter = 'all' | 'fold' | 'block' | 'residual' | 'volcanic';
type PortTypeFilter = 'all' | 'natural' | 'artificial' | 'tidal' | 'riverine';

function matchesMountainTypeFilter(
  loc: { sub_category: string; metadata?: { mountain_type?: string | null; feature_type?: string | null; resource_type?: string | null } | null },
  filter: MountainTypeFilter
): boolean {
  if (filter === 'all') return true;
  if (
    loc.sub_category !== 'mountains_passes' &&
    loc.sub_category !== 'world_mountains_plateaus'
  ) {
    return true;
  }
  const mt = String(loc.metadata?.mountain_type ?? '').toLowerCase();
  if (!mt) return false;
  if (filter === 'volcanic') {
    return mt.includes('volcan') || mt.includes('basalt') || mt.includes('caldera');
  }
  if (filter === 'block') {
    return (
      mt.includes('block') ||
      mt.includes('horst') ||
      mt.includes('fault') ||
      mt.includes('escarpment')
    );
  }
  if (filter === 'residual') {
    return (
      mt.includes('residual') ||
      mt.includes('relict') ||
      mt.includes('old fold') ||
      mt.includes('monadnock') ||
      mt.includes('precambrian')
    );
  }
  if (filter === 'fold') {
    return (
      (mt.includes('fold') ||
        mt.includes('himalay') ||
        mt.includes('alpine') ||
        mt.includes('purvanchal')) &&
      !mt.includes('old fold') &&
      !mt.includes('relict')
    );
  }
  return true;
}

function matchesPortTypeFilter(
  loc: { sub_category: string; metadata?: { mountain_type?: string | null; feature_type?: string | null; resource_type?: string | null } | null },
  filter: PortTypeFilter
): boolean {
  if (filter === 'all') return true;
  const featureType = String(loc.metadata?.feature_type ?? '').toLowerCase();
  if (featureType !== 'port') return true;
  const rt = String(loc.metadata?.resource_type ?? '').toLowerCase();
  if (filter === 'natural') return rt.includes('natural');
  if (filter === 'artificial') return rt.includes('artificial');
  if (filter === 'tidal') return rt.includes('tidal');
  if (filter === 'riverine') return rt.includes('riverine');
  return true;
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
  const [mastery, setMastery] = useState<AtlasMasteryState>({
    masteredSlugs: [],
    weakSlugs: [],
    completedTours: [],
    streakDays: 0,
    lastActiveDate: null,
  });
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('explore');
  const [hudPopover, setHudPopover] = useState<
    null | 'layers' | 'filter' | 'controls'
  >(null);
  const [theoryDrawerOpen, setTheoryDrawerOpen] = useState(false);

  // Paywall & Inline Practice Runner Modals
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    lockedTitle?: string;
    hook?: string | null;
    recoverableMarks?: number | null;
  }>({ open: false });
  const [activePracticeSession, setActivePracticeSession] =
    useState<ExplorePracticeSessionSpec | null>(null);
  const [guestGateOpen, setGuestGateOpen] = useState(false);
  const [guestGateCount, setGuestGateCount] = useState(0);
  const [guestGateReason, setGuestGateReason] = useState<
    'QUESTION_LIMIT' | 'TOUR_COMPLETED'
  >('QUESTION_LIMIT');
  const [pendingResumeQuestionIdx, setPendingResumeQuestionIdx] = useState(0);
  const hasCheckedMapResumeRef = useRef(false);
  const hasCheckedMapDeepLinkRef = useRef(false);
  const promptedTourIdsRef = useRef<Set<string>>(new Set());

  // Editorial Atlas Workspace Layout & Navigation State
  const [atlasTab, setAtlasTab] = useState<AtlasTab>('india_geo');
  const [worldContinent, setWorldContinent] = useState<WorldContinent>('all');
  const [newsScope, setNewsScope] = useState<NewsRegionFilter>('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const prevSidebarBeforeFocusRef = useRef<boolean>(true);
  const [activeLayers, setActiveLayers] = useState<Set<MapSubCategory>>(
    () => new Set<MapSubCategory>(['rivers'])
  );
  const [mountainTypeFilter, setMountainTypeFilter] = useState<MountainTypeFilter>('all');
  const [portTypeFilter, setPortTypeFilter] = useState<PortTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pyqOnly, setPyqOnly] = useState(false);
  const [mustMemorizeOnly, setMustMemorizeOnly] = useState(false);
  const [spatialOrder, setSpatialOrder] = useState<SpatialOrderMode>('off');
  const [mapStyle, setMapStyle] = useState<BasemapStyle>('parchment');
  const [showInlineLabels, setShowInlineLabels] = useState(true);
  const [showStateBorders, setShowStateBorders] = useState(true);
  const [showReferenceLines, setShowReferenceLines] = useState(false);
  const [stateXRayEnabled, setStateXRayEnabled] = useState(true);

  // System X-Ray & Smart Basin Isolation Engine State
  const [activeSystemId, setActiveSystemId] = useState<string | null>(null);
  const [systemBasinScope, setSystemBasinScope] = useState<'main' | 'full'>(
    'main'
  );
  const [showSystemBasinExtras, setShowSystemBasinExtras] = useState(false);
  const [hoveredXRayState, setHoveredXRayState] = useState<string | null>(null);

  // Guided Story Tours Engine State
  const [activeTourId, setActiveTourId] = useState<string | null>(null);
  const [tourStopIndex, setTourStopIndex] = useState(0);

  // Selection, Live Linked Rivers & Camera Choreography State
  const [selectedLocation, setSelectedLocation] =
    useState<MapLocationWithQuestions | null>(null);
  const [highlightLinkedRivers, setHighlightLinkedRivers] = useState(true);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);

  // Recall Mode State (Flashcard Recall + Secondary PYQ Map Quiz tab)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('EXPLORE');
  const [recallSubTab, setRecallSubTab] = useState<RecallSubTab>('FLASHCARD');
  const [recallDeck, setRecallDeck] = useState<MapLocationWithQuestions[]>([]);
  const [recallTopicLabel, setRecallTopicLabel] = useState<string>('');
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallRevealedId, setRecallRevealedId] = useState<string | null>(null);
  const [recallShowTargetHighlight, setRecallShowTargetHighlight] =
    useState(true);
  const [recallStats, setRecallStats] = useState<RecallSessionStats>({
    recalled: 0,
    attempted: 0,
    streak: 0,
  });
  const prevRecallStatsRef = useRef<RecallSessionStats>({
    recalled: 0,
    attempted: 0,
    streak: 0,
  });
  const quizRecallStreakRef = useRef<number>(0);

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
  const [orderDrillOverlay, setOrderDrillOverlay] =
    useState<OrderDrillMapOverlay | null>(null);

  const authenticatedProfile: Profile | null =
    !isSupabaseConfigured || profileSource === 'supabase' ? profile : null;
  const userIsPro = isProProfile(authenticatedProfile);
  const isGuest = isGuestVisitor(profile, profileSource);
  const quizModeUnlocked = canAccessMapQuizMode(authenticatedProfile);
  const userScopeKey = useMemo(
    () => getAtlasUserScopeKey(authenticatedProfile),
    [authenticatedProfile]
  );

  // Sync per-user mastery & weak deck cleanly whenever active user changes
  useEffect(() => {
    setMastery(loadAtlasMastery(userScopeKey));
  }, [userScopeKey]);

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

  // Restore exact Mapping Recall / Practice state after Google/Email sign-in
  useEffect(() => {
    if (loading || locations.length === 0 || hasCheckedMapResumeRef.current) {
      return;
    }
    hasCheckedMapResumeRef.current = true;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('resume') !== '1') return;

    const saved = consumeGuestResumeState('/mapping');
    params.delete('resume');
    const cleanQuery = params.toString();
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}`
    );

    if (!saved) return;
    if (saved.atlasTab) {
      setAtlasTab(saved.atlasTab as AtlasTab);
    }
    if (saved.workspaceMode === 'RECALL') {
      setWorkspaceMode('RECALL');
      if (saved.recallSubTab) {
        setRecallSubTab(saved.recallSubTab);
      }
      if (saved.recallSubTab === 'FLASHCARD') {
        const unlocked = locations.filter((l) => !lockedLocationIds.has(l.id));
        if (unlocked.length > 0) {
          setRecallDeck(unlocked.slice(0, 15));
          setRecallIndex(
            Math.max(
              0,
              Math.min(saved.questionIndex ?? 0, Math.min(unlocked.length, 15) - 1)
            )
          );
        }
      }
    } else if (saved.locationId) {
      const target = locations.find((l) => l.id === saved.locationId);
      if (target) {
        setSelectedLocation(target);
      }
    }
  }, [loading, locations, lockedLocationIds]);

  // Deep-link support for `/mapping?tab=...&layer=...&tour=...` (used by /planner Atlas Anchors & auth returnTo)
  useEffect(() => {
    if (loading || locations.length === 0 || hasCheckedMapDeepLinkRef.current) {
      return;
    }
    hasCheckedMapDeepLinkRef.current = true;
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as AtlasTab | null;
    const layerParam = params.get('layer') as MapSubCategory | null;
    const tourParam = params.get('tour');

    const validTabs: AtlasTab[] = [
      'india_geo',
      'human_econ',
      'environment',
      'history',
      'world',
      'news',
    ];
    if (tabParam && validTabs.includes(tabParam)) {
      setAtlasTab(tabParam);
      if (layerParam && Object.prototype.hasOwnProperty.call(SUB_CATEGORY_META, layerParam)) {
        setActiveLayers(new Set<MapSubCategory>([layerParam]));
      } else {
        const tabLocs = getLocationsForTab(tabParam, locations, 'all', 'all');
        setActiveLayers(getDefaultLayersForTab(tabParam, tabLocs));
      }
    } else if (
      layerParam &&
      Object.prototype.hasOwnProperty.call(SUB_CATEGORY_META, layerParam)
    ) {
      setActiveLayers(new Set<MapSubCategory>([layerParam]));
    }

    if (tourParam) {
      const matchedTour = ATLAS_STORY_TOURS.find((t) => t.id === tourParam);
      if (matchedTour && (matchedTour.isFree || userIsPro)) {
        setAtlasTab(matchedTour.targetTab);
        setActiveLayers(new Set(matchedTour.requiredLayers));
        setActiveTourId(matchedTour.id);
        setTourStopIndex(0);
      }
    }
  }, [loading, locations, userIsPro]);

  // Locations scoped to the active sidebar tab (for sidebar layer counts & topic recall)
  const tabLocations = useMemo(
    () => getLocationsForTab(atlasTab, locations, worldContinent, newsScope),
    [locations, atlasTab, worldContinent, newsScope]
  );

  // Cross-tab overlay pool for the map canvas:
  // - Across all 4 India domain tabs, allow any toggled India layer across tabs to overlay simultaneously!
  // - In World Atlas, show world geography layers filtered by selected continent (`all` includes all world geography rows).
  // - In In News, show current_affairs filtered by All / India CA / World CA.
  const overlayPoolLocations = useMemo(() => {
    if (INDIA_DOMAIN_TABS.has(atlasTab)) {
      return locations.filter((l) => l.region === 'india');
    }
    return tabLocations;
  }, [atlasTab, locations, tabLocations]);

  // Guided Story Tour Resolution
  const activeTour = useMemo(
    () => ATLAS_STORY_TOURS.find((t) => t.id === activeTourId) ?? null,
    [activeTourId]
  );

  const resolvedTourStops = useMemo(
    () => (activeTour ? resolveTourStops(activeTour, locations) : []),
    [activeTour, locations]
  );

  const isTourActive =
    workspaceMode === 'EXPLORE' &&
    Boolean(activeTour) &&
    resolvedTourStops.length > 0;

  const activeTourStop = isTourActive
    ? resolvedTourStops[
        Math.max(0, Math.min(tourStopIndex, resolvedTourStops.length - 1))
      ] ?? null
    : null;

  // System X-Ray & Smart Basin Isolation Resolution
  const activeSystem = useMemo(
    () => getAtlasSystemById(activeSystemId),
    [activeSystemId]
  );

  const isSystemActive =
    workspaceMode === 'EXPLORE' && !isTourActive && Boolean(activeSystem);

  const resolvedSystem = useMemo(
    () =>
      activeSystem
        ? resolveSystemLocations(activeSystem, locations, showSystemBasinExtras)
        : null,
    [activeSystem, locations, showSystemBasinExtras]
  );

  const activeSystemStates = useMemo(() => {
    if (!activeSystem) return [];
    if (
      systemBasinScope === 'full' &&
      activeSystem.extendedStates &&
      activeSystem.extendedStates.length > 0
    ) {
      return activeSystem.extendedStates;
    }
    return activeSystem.mainStates;
  }, [activeSystem, systemBasinScope]);

  // Resolve MapRegion for viewport centering & official India state borders
  const mapRegion: MapRegion = useMemo(() => {
    if (isSystemActive) return 'india';
    if (isTourActive && activeTourStop) {
      return activeTourStop.location.region;
    }
    if (atlasTab === 'world') return 'world';
    if (atlasTab === 'news') {
      if (newsScope === 'india') return 'india';
      if (newsScope === 'world') return 'world';
      const hasWorldNews = tabLocations.some((l) => l.region === 'world');
      return hasWorldNews ? 'world' : 'india';
    }
    return 'india';
  }, [isSystemActive, isTourActive, activeTourStop, atlasTab, newsScope, tabLocations]);

  // Must-Memorize count for active pool
  const mustMemorizePoolCount = useMemo(
    () => overlayPoolLocations.filter((l) => isMustMemorizeLocation(l)).length,
    [overlayPoolLocations]
  );

  // Single-Feature Corridor X-Ray (States + Linked Mountains + Linked Rivers)
  const selectedCorridor = useMemo(
    () => resolveFeatureXRayCorridor(selectedLocation, locations),
    [selectedLocation, locations]
  );

  const selectedLinkedRivers = selectedCorridor.linkedRivers;

  // Recall Mode Reveal X-Ray (STRICT GUARDRAIL: ONLY illuminates AFTER Reveal Answer!)
  const revealedRecallLocation = useMemo(() => {
    if (workspaceMode !== 'RECALL' || !recallRevealedId) return null;
    return locations.find((l) => l.id === recallRevealedId) ?? null;
  }, [workspaceMode, recallRevealedId, locations]);

  const revealedRecallCorridor = useMemo(
    () => resolveFeatureXRayCorridor(revealedRecallLocation, locations),
    [revealedRecallLocation, locations]
  );

  const effectiveXRayStates = useMemo(() => {
    if (workspaceMode === 'RECALL') {
      return recallRevealedId ? revealedRecallCorridor.states : [];
    }
    if (!stateXRayEnabled) return [];
    if (isSystemActive) return activeSystemStates;
    if (selectedLocation) return selectedCorridor.states;
    if (isTourActive && activeTourStop) {
      return extractStatesForLocation(activeTourStop.location);
    }
    return [];
  }, [
    workspaceMode,
    recallRevealedId,
    revealedRecallCorridor.states,
    stateXRayEnabled,
    isSystemActive,
    activeSystemStates,
    selectedLocation,
    selectedCorridor.states,
    isTourActive,
    activeTourStop,
  ]);

  const effectiveHighlightedMountains = useMemo(() => {
    if (workspaceMode === 'RECALL') {
      return recallRevealedId ? revealedRecallCorridor.linkedMountains : [];
    }
    if (!stateXRayEnabled) return [];
    if (isSystemActive && resolvedSystem) {
      return resolvedSystem.mountains;
    }
    if (selectedLocation) {
      return selectedCorridor.linkedMountains;
    }
    return [];
  }, [
    workspaceMode,
    recallRevealedId,
    revealedRecallCorridor.linkedMountains,
    stateXRayEnabled,
    isSystemActive,
    resolvedSystem,
    selectedLocation,
    selectedCorridor.linkedMountains,
  ]);

  const activeHighlightedLinkedRivers = useMemo(() => {
    if (workspaceMode === 'RECALL') {
      return recallRevealedId ? revealedRecallCorridor.linkedRivers : [];
    }
    if (
      selectedLocation &&
      highlightLinkedRivers &&
      selectedLinkedRivers.length > 0
    ) {
      return selectedLinkedRivers;
    }
    if (isTourActive && activeTourStop) {
      return findLinkedRiversForLocation(activeTourStop.location, locations);
    }
    return [];
  }, [
    workspaceMode,
    recallRevealedId,
    revealedRecallCorridor.linkedRivers,
    selectedLocation,
    highlightLinkedRivers,
    selectedLinkedRivers,
    isTourActive,
    activeTourStop,
    locations,
  ]);

  // Available pillars for PYQ Map Quiz selector
  const availablePillars = useMemo(() => {
    const counts = new Map<SubjectPillar, number>();
    for (const loc of overlayPoolLocations) {
      counts.set(loc.subject_pillar, (counts.get(loc.subject_pillar) ?? 0) + 1);
    }
    return SUBJECT_PILLAR_ORDER.filter((p) => (counts.get(p) ?? 0) > 0);
  }, [overlayPoolLocations]);

  // Persistent Mastery & 14-Day Roadmap Summary
  const masteredSlugSet = useMemo(
    () => new Set(mastery.masteredSlugs),
    [mastery.masteredSlugs]
  );

  const weakSlugSet = useMemo(
    () => new Set(mastery.weakSlugs),
    [mastery.weakSlugs]
  );

  const roadmapSummary = useMemo(
    () => computeRoadmapSummary(locations, mastery),
    [locations, mastery]
  );

  // Weak-list locations across full unlocked Atlas (for targeted Spaced Repetition)
  const weakAllLocations = useMemo(
    () =>
      locations.filter(
        (loc) => weakSlugSet.has(loc.slug) && !lockedLocationIds.has(loc.id)
      ),
    [locations, weakSlugSet, lockedLocationIds]
  );

  // Weak-list locations scoped to current pool (falls back to all unlocked weak spots)
  const weakTabLocations = useMemo(() => {
    const inPool = overlayPoolLocations.filter(
      (loc) => weakSlugSet.has(loc.slug) && !lockedLocationIds.has(loc.id)
    );
    return inPool.length > 0 ? inPool : weakAllLocations;
  }, [overlayPoolLocations, weakSlugSet, lockedLocationIds, weakAllLocations]);

  // Pool scoped for Order Drill & PYQ Map Quiz
  const quizScopedLocations = useMemo(() => {
    return overlayPoolLocations.filter((loc) => {
      if (quizPillar !== 'MIXED' && loc.subject_pillar !== quizPillar) {
        return false;
      }
      if (pyqOnly && loc.pyq_years.length === 0) return false;
      if (mustMemorizeOnly && !isMustMemorizeLocation(loc)) return false;
      return true;
    });
  }, [overlayPoolLocations, quizPillar, pyqOnly, mustMemorizeOnly]);

  // Visible locations for System X-Ray vs Guided Tour vs Explore vs Recall Modes
  const visibleLocations = useMemo(() => {
    if (isSystemActive && resolvedSystem) {
      return resolvedSystem.visible;
    }

    if (isTourActive) {
      return resolvedTourStops.map((s) => s.location);
    }

    if (workspaceMode === 'RECALL' && recallSubTab === 'FLASHCARD') {
      return recallDeck;
    }

    if (workspaceMode === 'RECALL' && recallSubTab === 'ORDER_DRILL') {
      if (orderDrillOverlay && orderDrillOverlay.candidates.length > 0) {
        return orderDrillOverlay.candidates.map((c) => c.loc);
      }
      return quizScopedLocations;
    }

    if (workspaceMode === 'RECALL' && recallSubTab === 'PYQ_QUIZ') {
      return quizScopedLocations;
    }

    // Explore mode: Cross-Tab Multi-Layer Overlay + PYQ / Must-Memorize filters + instant search
    return overlayPoolLocations.filter((loc) => {
      if (activeLayers.size === 0) return false;
      if (!activeLayers.has(loc.sub_category)) return false;
      if (pyqOnly && loc.pyq_years.length === 0) return false;
      if (mustMemorizeOnly && !isMustMemorizeLocation(loc)) return false;
      if (!matchesMountainTypeFilter(loc, mountainTypeFilter)) return false;
      if (!matchesPortTypeFilter(loc, portTypeFilter)) return false;
      if (searchQuery.trim() && !matchesAtlasSearch(loc, searchQuery)) {
        return false;
      }
      return true;
    });
  }, [
    isSystemActive,
    resolvedSystem,
    isTourActive,
    resolvedTourStops,
    workspaceMode,
    recallSubTab,
    recallDeck,
    orderDrillOverlay,
    quizScopedLocations,
    overlayPoolLocations,
    pyqOnly,
    mustMemorizeOnly,
    mountainTypeFilter,
    portTypeFilter,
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

  // Always-on connected base river network for Explore (hydrology/basin views), Guided Tours & Recall Mode
  // Prevents floating tributary stubs or missing parent mainstems across all decks & filters.
  const { baseRiverNetwork, confluencePoints } = useMemo(() => {
    const regionLocs = locations.filter((l) => l.region === mapRegion);
    const confluences = regionLocs.filter(
      (l) => l.sub_category === 'rivers' && !l.geojson_path
    );

    const shouldShowBaseHydrology =
      workspaceMode === 'RECALL' ||
      isTourActive ||
      isSystemActive ||
      activeLayers.has('rivers') ||
      activeLayers.has('world_rivers_lakes') ||
      activeLayers.has('dams_reservoirs') ||
      activeLayers.has('lakes') ||
      activeLayers.has('ports_waterways');

    if (!shouldShowBaseHydrology) {
      return { baseRiverNetwork: [], confluencePoints: confluences };
    }

    const rivers = regionLocs.filter(
      (l) =>
        isRiverFeature(l) &&
        Boolean(l.geojson_path) &&
        (l.geojson_path?.type === 'LineString' ||
          l.geojson_path?.type === 'MultiLineString')
    );

    return { baseRiverNetwork: rivers, confluencePoints: confluences };
  }, [
    locations,
    mapRegion,
    workspaceMode,
    isTourActive,
    isSystemActive,
    activeLayers,
  ]);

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
    if (!recallShowTargetHighlight) {
      // Unrevealed Tap-on-Map mode: keep full deck/region visible as neutral dots without zooming onto target
      setFocusTarget(null);
      return;
    }
    setFocusTarget({
      lat: activeRecallCard.lat,
      lng: activeRecallCard.lng,
      zoom: Math.max(activeRecallCard.zoom_level, 6),
      location: activeRecallCard,
      seq: Date.now(),
    });
  }, [activeRecallCard, recallShowTargetHighlight]);

  // Active Guided Story Tour Stop -> smooth cinematic flyTo / fitBounds (duration: 0.9s)
  useEffect(() => {
    if (!isTourActive || !activeTourStop) return;
    const loc = activeTourStop.location;
    setFocusTarget({
      lat: loc.lat,
      lng: loc.lng,
      zoom: Math.max(loc.zoom_level, 6),
      location: loc,
      duration: 0.9,
      seq: Date.now(),
    });
    if (
      activeTour &&
      resolvedTourStops.length > 0 &&
      tourStopIndex >= resolvedTourStops.length - 1
    ) {
      setMastery(recordAtlasTourCompleted(userScopeKey, activeTour.id));
      if (isGuest && !promptedTourIdsRef.current.has(activeTour.id)) {
        promptedTourIdsRef.current.add(activeTour.id);
        setGuestGateReason('TOUR_COMPLETED');
        setGuestGateCount(getGuestAttemptCount());
        setGuestGateOpen(true);
      }
    }
  }, [
    isTourActive,
    activeTourStop,
    activeTour,
    resolvedTourStops.length,
    tourStopIndex,
    userScopeKey,
    isGuest,
  ]);

  // Auto-highlight linked rivers whenever user selects a new location
  useEffect(() => {
    if (selectedLocation) {
      setHighlightLinkedRivers(true);
    }
  }, [selectedLocation]);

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
  const startFlashcardDeck = useCallback(
    (deckLocs: MapLocationWithQuestions[], label: string) => {
      setActiveSystemId(null);
      setHoveredXRayState(null);
      setActiveTourId(null);
      setTourStopIndex(0);
      setSelectedLocation(null);
      setRecallRevealedId(null);
      setRecallShowTargetHighlight(true);
      setQuizPinTapEvent(null);
      setQuizHighlight({});
      setSpatialOrder('off');
      setRecallDeck(deckLocs);
      setRecallTopicLabel(label);
      setRecallIndex(0);
      prevRecallStatsRef.current = { recalled: 0, attempted: 0, streak: 0 };
      setRecallStats({ recalled: 0, attempted: 0, streak: 0 });
      setRecallSubTab('FLASHCARD');
      setWorkspaceMode('RECALL');
      // Auto-collapse clutter on desktop so recall feels expansive & focused
      setSidebarOpen(false);
    },
    []
  );

  const handleSelectSystem = useCallback((systemId: string | null) => {
    setActiveTourId(null);
    setTourStopIndex(0);
    setWorkspaceMode('EXPLORE');
    setSelectedLocation(null);
    setHoveredXRayState(null);
    setSearchQuery('');
    setSpatialOrder('off');
    setFocusTarget(null);
    setSystemBasinScope('main');
    setShowSystemBasinExtras(false);
    setActiveSystemId(systemId);
    if (systemId) {
      setStateXRayEnabled(true);
      setAtlasTab('india_geo');
    }
  }, []);

  const handleLaunchSystemRecall = useCallback(() => {
    if (!activeSystem || !resolvedSystem) return;
    const unlocked = resolvedSystem.visible.filter(
      (l) => !lockedLocationIds.has(l.id)
    );
    if (unlocked.length === 0) {
      setUpgradeModal({
        open: true,
        lockedTitle: `System X-Ray Recall: ${activeSystem.name}`,
        hook: `Unlock Quick Recall for ${activeSystem.name} (${resolvedSystem.visible.length} linked rivers, mountains & plateaus) + all 10 Basin X-Ray Systems.`,
      });
      return;
    }
    setActiveSystemId(null);
    setHoveredXRayState(null);
    startFlashcardDeck(
      unlocked,
      isHi ? activeSystem.nameHi : activeSystem.name
    );
  }, [activeSystem, resolvedSystem, lockedLocationIds, isHi, startFlashcardDeck]);

  const handleStartTour = (tour: AtlasStoryTour) => {
    if (!tour.isFree && !userIsPro) {
      setUpgradeModal({
        open: true,
        lockedTitle: `Guided Story Tour: ${tour.title}`,
        hook: `Unlock all ${ATLAS_STORY_TOURS.length} curated 3-minute UPSC Prelims Story Tours across India Geo, Human & Econ, Environment, History, World Atlas & In News + full Atlas layers.`,
      });
      return;
    }

    setActiveSystemId(null);
    setHoveredXRayState(null);
    setWorkspaceMode('EXPLORE');
    setSelectedLocation(null);
    setQuizHighlight({});
    setSearchQuery('');
    setPyqOnly(false);
    setMustMemorizeOnly(false);
    setSpatialOrder('off');
    setAtlasTab(tour.targetTab);
    if (tour.targetTab === 'world') {
      setWorldContinent('all');
    }
    if (tour.targetTab === 'news') {
      setNewsScope('all');
    }
    setActiveLayers(new Set(tour.requiredLayers));
    setActiveTourId(tour.id);
    setTourStopIndex(0);
    setSidebarOpen(false);
    setMobileSidebarOpen(false);
  };

  const handleExitTour = useCallback(() => {
    setActiveTourId(null);
    setTourStopIndex(0);
    setSelectedLocation(null);
    setFocusTarget(null);
    setActiveLayers(getDefaultLayersForTab(atlasTab, tabLocations));
    setSidebarOpen(true);
  }, [atlasTab, tabLocations]);

  const handleAtlasTabChange = (nextTab: AtlasTab) => {
    const prevWasIndia = INDIA_DOMAIN_TABS.has(atlasTab);
    const nextIsIndia = INDIA_DOMAIN_TABS.has(nextTab);

    setActiveSystemId(null);
    setHoveredXRayState(null);
    setActiveTourId(null);
    setTourStopIndex(0);
    setAtlasTab(nextTab);
    setSearchQuery('');
    setSelectedLocation(null);
    setFocusTarget(null);
    setQuizHighlight({});
    setQuizPillar('MIXED');
    setWorkspaceMode('EXPLORE');

    // Guardrail #2: Switching across India tabs (India Geo, Human & Econ, Environment, History)
    // preserves already-toggled Active Layers so aspirants can overlay Rivers + Dams + Minerals/Reserves!
    if (prevWasIndia && nextIsIndia) {
      return;
    }

    const nextTabLocs = getLocationsForTab(
      nextTab,
      locations,
      nextTab === 'world' ? worldContinent : 'all',
      nextTab === 'news' ? newsScope : 'all'
    );
    setActiveLayers(getDefaultLayersForTab(nextTab, nextTabLocs));
  };

  const handleWorldContinentChange = (nextContinent: WorldContinent) => {
    setWorldContinent(nextContinent);
    setSelectedLocation(null);
    setFocusTarget(null);
    const scoped = getLocationsForTab('world', locations, nextContinent, newsScope);
    const populated = getPopulatedSubCategories(scoped);
    setActiveLayers((prev) => {
      const stillValid = new Set<MapSubCategory>();
      prev.forEach((sc) => {
        if (populated.has(sc)) stillValid.add(sc);
      });
      if (stillValid.size > 0) return stillValid;
      return populated.size > 0 ? populated : new Set(TAB_LAYERS.world);
    });
  };

  const handleNewsScopeChange = (nextScope: NewsRegionFilter) => {
    setNewsScope(nextScope);
    setSelectedLocation(null);
    setFocusTarget(null);
    if (nextScope === 'india') {
      setActiveLayers(new Set<MapSubCategory>(['places_in_news_india']));
    } else if (nextScope === 'world') {
      setActiveLayers(new Set<MapSubCategory>(['places_in_news_world']));
    } else {
      setActiveLayers(
        new Set<MapSubCategory>(['places_in_news_india', 'places_in_news_world'])
      );
    }
  };

  const handleToggleLayer = (subCat: MapSubCategory) => {
    setActiveSystemId(null);
    setHoveredXRayState(null);
    setActiveTourId(null);
    setWorkspaceMode('EXPLORE');
    setFocusTarget(null);
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(subCat)) next.delete(subCat);
      else next.add(subCat);
      return next;
    });
  };

  const handleJumpToLocation = useCallback((targetLoc: MapLocationWithQuestions) => {
    setActiveTourId(null);
    setWorkspaceMode('EXPLORE');
    setSearchQuery('');
    if (targetLoc.pyq_years.length === 0) {
      setPyqOnly(false);
    }
    if (!isMustMemorizeLocation(targetLoc)) {
      setMustMemorizeOnly(false);
    }
    if (targetLoc.region === 'world') {
      if (targetLoc.subject_pillar === 'current_affairs') {
        setAtlasTab('news');
        setNewsScope('all');
      } else {
        setAtlasTab('world');
        setWorldContinent('all');
      }
    } else if (targetLoc.subject_pillar === 'current_affairs') {
      setAtlasTab('news');
    } else if (targetLoc.subject_pillar === 'environment') {
      setAtlasTab('environment');
    } else if (targetLoc.subject_pillar === 'history_culture') {
      setAtlasTab('history');
    } else if (targetLoc.subject_pillar === 'human_economic') {
      setAtlasTab('human_econ');
    } else {
      setAtlasTab('india_geo');
    }
    setActiveLayers((prev) => {
      const next = new Set(prev);
      next.add(targetLoc.sub_category);
      return next;
    });
    setSelectedLocation(targetLoc);
    setFocusTarget({
      lat: targetLoc.lat,
      lng: targetLoc.lng,
      zoom: Math.max(targetLoc.zoom_level, 6),
      location: targetLoc,
      duration: 0.85,
      seq: Date.now(),
    });
  }, []);

  const findCatalogLocationByName = useCallback(
    (rawName: string): MapLocationWithQuestions | null => {
      const q = rawName.trim().toLowerCase();
      if (!q || locations.length === 0) return null;

      let best: MapLocationWithQuestions | null = null;
      let bestScore = 0;

      for (const loc of locations) {
        const stripped = loc.name
          .replace(/\s*\([^)]*\)/g, '')
          .trim()
          .toLowerCase();
        const fullLower = loc.name.toLowerCase();
        const slugWords = loc.slug.replace(/-/g, ' ').toLowerCase();

        let score = 0;
        if (stripped === q || fullLower === q) {
          score = 100;
        } else if (
          stripped.startsWith(`${q} `) ||
          stripped.startsWith(`${q}–`) ||
          stripped.startsWith(`${q}-`)
        ) {
          score = 80;
        } else if (
          fullLower.includes(q) &&
          (q.length >= 4 || stripped.split(/[\s–-]+/).includes(q))
        ) {
          score = 50;
        } else if (slugWords.includes(q) && q.length >= 4) {
          score = 35;
        }

        if (score > bestScore) {
          bestScore = score;
          best = loc;
        }
      }

      return best;
    },
    [locations]
  );

  const handleJumpToTheoryLocationName = useCallback(
    (name: string) => {
      const matched = findCatalogLocationByName(name);
      if (!matched) return;
      handleJumpToLocation(matched);
      setTheoryDrawerOpen(false);
    },
    [findCatalogLocationByName, handleJumpToLocation]
  );

  const handleClearLayers = () => {
    setActiveLayers(new Set());
    setSelectedLocation(null);
    setFocusTarget(null);
  };

  const handleSelectTabLayers = () => {
    const populated = getPopulatedSubCategories(tabLocations);
    setActiveLayers((prev) => {
      const next = new Set(prev);
      populated.forEach((sc) => next.add(sc));
      return next;
    });
    setFocusTarget(null);
  };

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

  const handleMarkLocationMastered = useCallback(
    (loc: MapLocationWithQuestions) => {
      setMastery(recordAtlasMasteredLocations(userScopeKey, [loc]));
    },
    [userScopeKey]
  );

  const handleMarkLocationWeak = useCallback(
    (loc: MapLocationWithQuestions) => {
      setMastery(recordAtlasWeakLocations(userScopeKey, [loc]));
    },
    [userScopeKey]
  );

  const handleRecordSequenceResults = useCallback(
    ({
      mastered,
      weak,
    }: {
      mastered: MapLocationWithQuestions[];
      weak: MapLocationWithQuestions[];
    }) => {
      if (mastered.length > 0) {
        setMastery(recordAtlasMasteredLocations(userScopeKey, mastered));
      }
      if (weak.length > 0) {
        setMastery(recordAtlasWeakLocations(userScopeKey, weak));
      }
      const totalSeq = mastered.length + weak.length;
      if (totalSeq > 0) {
        recordAtlasRecallProgress(mastered.length, totalSeq, mastered.length);
      }
    },
    [userScopeKey]
  );

  const handleExploreRoadmapDay = (day: MappingRoadmapDay) => {
    if (!day.isFreePreview && !userIsPro) {
      setUpgradeModal({
        open: true,
        lockedTitle: `14-Day UPSC Mapping Plan — Day ${day.day}`,
        hook: `Day 1 (Himalayan Rivers) is free to preview. Upgrade to SahiTick Pro to unlock all 14 structured daily Atlas modules across 6 subjects, N→S / W→E Order Drills & all ${ATLAS_STORY_TOURS.length} Guided Story Tours.`,
      });
      return;
    }

    setActiveTourId(null);
    setWorkspaceMode('EXPLORE');
    setSelectedLocation(null);
    setSearchQuery('');
    setPyqOnly(false);
    setMustMemorizeOnly(false);
    setAtlasTab(day.targetTab);
    if (day.targetTab === 'world') {
      setWorldContinent(day.worldContinent ?? 'all');
    }
    if (day.targetTab === 'news') {
      setNewsScope('all');
    }
    setActiveLayers(new Set(day.layers));
    setFocusTarget(null);
  };

  const handleLaunchRoadmapDayTour = (
    tour: AtlasStoryTour,
    day: MappingRoadmapDay
  ) => {
    if (!tour.isFree && !day.isFreePreview && !userIsPro) {
      setUpgradeModal({
        open: true,
        lockedTitle: `Day ${day.day} Guided Tour: ${tour.title}`,
        hook: `Unlock all ${ATLAS_STORY_TOURS.length} curated UPSC Story Tours and the full 14-Day Mapping Master Plan with SahiTick Pro.`,
      });
      return;
    }
    handleStartTour(tour);
  };

  const handleLaunchRoadmapDayRecall = (
    day: MappingRoadmapDay,
    dayLocations: MapLocationWithQuestions[]
  ) => {
    if (!day.isFreePreview && !userIsPro) {
      setUpgradeModal({
        open: true,
        lockedTitle: `Day ${day.day} Quick Recall: ${day.title}`,
        hook: `Unlock Day ${day.day} Quick Recall (${dayLocations.length} UPSC locations) + full 14-Day Mastery Tracking with SahiTick Pro.`,
      });
      return;
    }

    const eligible = dayLocations.filter(
      (loc) => day.isFreePreview || !lockedLocationIds.has(loc.id)
    );
    const unmastered = eligible.filter((loc) => !masteredSlugSet.has(loc.slug));
    const deck = unmastered.length > 0 ? unmastered : eligible;
    if (deck.length === 0) return;

    setAtlasTab(day.targetTab);
    if (day.targetTab === 'world') {
      setWorldContinent(day.worldContinent ?? 'all');
    }
    startFlashcardDeck(
      deck,
      isHi ? `दिन ${day.day}: ${day.titleHi}` : `Day ${day.day}: ${day.title}`
    );
  };

  const handleRecallSessionStatsChange = useCallback(
    (next: RecallSessionStats) => {
      const prev = prevRecallStatsRef.current;
      const recalledDelta = Math.max(0, next.recalled - prev.recalled);
      const attemptDelta = Math.max(0, next.attempted - prev.attempted);
      prevRecallStatsRef.current = next;
      setRecallStats(next);
      if (attemptDelta > 0 || recalledDelta > 0) {
        recordAtlasRecallProgress(recalledDelta, attemptDelta, next.streak);
      }
    },
    []
  );

  const handleExitRecall = useCallback(() => {
    setWorkspaceMode('EXPLORE');
    setRecallRevealedId(null);
    setRecallShowTargetHighlight(true);
    setQuizPinTapEvent(null);
    prevRecallStatsRef.current = { recalled: 0, attempted: 0, streak: 0 };
    setRecallStats({ recalled: 0, attempted: 0, streak: 0 });
    setOrderDrillOverlay(null);
    setQuizHighlight({});
    setFocusTarget(null);
    setSidebarOpen(true);
  }, []);

  const handleMapSelectLocation = useCallback(
    (loc: MapLocationWithQuestions) => {
      if (workspaceMode === 'RECALL') {
        if (
          recallSubTab === 'FLASHCARD' ||
          recallSubTab === 'PYQ_QUIZ' ||
          recallSubTab === 'ORDER_DRILL'
        ) {
          setQuizPinTapEvent((prev) => ({
            loc,
            seq: (prev?.seq ?? 0) + 1,
          }));
        }
        return;
      }

      if (isTourActive) {
        const stopIdx = resolvedTourStops.findIndex(
          (s) => s.location.id === loc.id
        );
        if (stopIdx >= 0) {
          setSelectedLocation(null);
          setTourStopIndex(stopIdx);
          return;
        }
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
    [workspaceMode, recallSubTab, isTourActive, resolvedTourStops]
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

  const activeFilterKey = isSystemActive && resolvedSystem
    ? `system:${activeSystemId}:${showSystemBasinExtras}:${resolvedSystem.visible.length}`
    : isTourActive
      ? `tour:${activeTourId}:${resolvedTourStops.length}`
      : workspaceMode === 'RECALL'
        ? recallSubTab === 'ORDER_DRILL' && orderDrillOverlay
          ? `order:${orderDrillOverlay.axis}:${orderDrillOverlay.candidates.map((c) => c.loc.id).join(',')}`
          : `recall:${recallSubTab}:${atlasTab}:${worldContinent}:${newsScope}:${quizPillar}:${pyqOnly}:${mustMemorizeOnly}:${recallDeck.length}:${recallShowTargetHighlight ? 'hl' : 'tap'}`
        : `explore:${mapRegion}:${atlasTab === 'world' ? worldContinent : atlasTab === 'news' ? newsScope : 'india'}:${[...activeLayerArray].sort().join(',')}:${pyqOnly}:${mustMemorizeOnly}:${searchQuery.trim().toLowerCase()}`;

  const isFlashcardActive =
    workspaceMode === 'RECALL' && recallSubTab === 'FLASHCARD';
  const isOrderDrillActive =
    workspaceMode === 'RECALL' && recallSubTab === 'ORDER_DRILL';
  const isPyqQuizActive =
    workspaceMode === 'RECALL' && recallSubTab === 'PYQ_QUIZ';
  const showRightInspector =
    workspaceMode === 'EXPLORE' && Boolean(selectedLocation);

  const completedTourIdSet = useMemo(
    () => new Set(mastery.completedTours),
    [mastery.completedTours]
  );

  const handleStartOrderDrill = useCallback(() => {
    setActiveSystemId(null);
    setHoveredXRayState(null);
    setActiveTourId(null);
    setTourStopIndex(0);
    setSelectedLocation(null);
    setRecallRevealedId(null);
    setQuizHighlight({});
    setSpatialOrder('off');
    setFocusTarget(null);
    setRecallSubTab('ORDER_DRILL');
    setWorkspaceMode('RECALL');
    setSidebarOpen(false);
    setHudPopover(null);
  }, []);

  const handleStartPyqQuiz = useCallback(() => {
    setActiveSystemId(null);
    setHoveredXRayState(null);
    setActiveTourId(null);
    setTourStopIndex(0);
    setSelectedLocation(null);
    setRecallRevealedId(null);
    setOrderDrillOverlay(null);
    setQuizHighlight({});
    setSpatialOrder('off');
    setFocusTarget(null);
    setRecallSubTab('PYQ_QUIZ');
    setWorkspaceMode('RECALL');
    setSidebarOpen(false);
    setHudPopover(null);
  }, []);

  const handleToggleFocusMode = useCallback(() => {
    setFocusMode((prev) => {
      if (!prev) {
        prevSidebarBeforeFocusRef.current = sidebarOpen;
        setSidebarOpen(false);
        setHudPopover(null);
        return true;
      }
      setSidebarOpen(prevSidebarBeforeFocusRef.current);
      return false;
    });
  }, [sidebarOpen]);

  const handleExitFocusMode = useCallback(() => {
    setFocusMode(false);
    setSidebarOpen(prevSidebarBeforeFocusRef.current);
  }, []);

  // Sync global Zen / Focus Mode class and ALWAYS clean up on unmount
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('sahitick-focus-mode', focusMode);
    return () => {
      document.body.classList.remove('sahitick-focus-mode');
    };
  }, [focusMode]);

  useEffect(() => {
    if (!focusMode) return;
    const onFocusKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (
        hudPopover ||
        theoryDrawerOpen ||
        activePracticeSession ||
        upgradeModal.open ||
        guestGateOpen ||
        selectedLocation
      ) {
        return;
      }
      e.preventDefault();
      handleExitFocusMode();
    };
    window.addEventListener('keydown', onFocusKeyDown);
    return () => window.removeEventListener('keydown', onFocusKeyDown);
  }, [
    focusMode,
    hudPopover,
    theoryDrawerOpen,
    activePracticeSession,
    upgradeModal.open,
    guestGateOpen,
    selectedLocation,
    handleExitFocusMode,
  ]);

  useEffect(() => {
    if (!hudPopover) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHudPopover(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hudPopover]);

  const sharedSidebarProps: Omit<
    AtlasSidebarProps,
    'onCollapseDesktop' | 'onCloseMobile' | 'isMobileSheet'
  > = {
    workspaceTab,
    onWorkspaceTabChange: setWorkspaceTab,
    atlasTab,
    onAtlasTabChange: handleAtlasTabChange,
    worldContinent,
    onWorldContinentChange: handleWorldContinentChange,
    newsScope,
    onNewsScopeChange: handleNewsScopeChange,
    tabLocations,
    visibleLocations,
    activeLayers,
    onToggleLayer: handleToggleLayer,
    onLaunchTopicRecall: handleLaunchTopicRecall,
    searchQuery,
    onSearchQueryChange: setSearchQuery,
    spatialOrder,
    spatialRanks,
    selectedLocationId: selectedLocation?.id ?? null,
    lockedLocationIds,
    onSelectLocation: handleMapSelectLocation,
    weakCount: weakAllLocations.length,
    onRecallWeakList: handleRecallWeakList,
    masteredSlugs: masteredSlugSet,
    activeSystemId,
    onSelectSystem: handleSelectSystem,
    userIsPro,
    activeTourId,
    completedTourIds: completedTourIdSet,
    onStartTour: handleStartTour,
    roadmapSummary,
    onExploreRoadmapDay: handleExploreRoadmapDay,
    onLaunchRoadmapDayTour: handleLaunchRoadmapDayTour,
    onLaunchRoadmapDayRecall: handleLaunchRoadmapDayRecall,
    quizModeUnlocked,
    onStartFlashcards: handleLaunchActiveRecall,
    onStartOrderDrill: handleStartOrderDrill,
    onStartPyqQuiz: handleStartPyqQuiz,
  };

  const hasActiveFilter = mustMemorizeOnly || pyqOnly;
  const activeFilterLabel = mustMemorizeOnly
    ? isHi
      ? 'रटना है'
      : 'Must-Memorize'
    : pyqOnly
      ? isHi
        ? 'PYQ'
        : 'PYQ Hotspots'
      : isHi
        ? 'फ़िल्टर'
        : 'Filter';

  const firstActiveLayerMeta =
    activeLayerArray.length > 0
      ? SUB_CATEGORY_META[activeLayerArray[0]]
      : null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F6F1E7] text-[#1A1815] dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      {/* ================================================================== */}
      {/* Full-Viewport SahiTick Atlas Workspace (`h-[calc(100vh-64px)]`)    */}
      {/* ================================================================== */}
      <div
        className={`relative flex w-full flex-1 overflow-hidden ${
          focusMode
            ? 'h-[100dvh]'
            : 'h-[calc(100dvh-64px)] md:h-[calc(100vh-64px)]'
        }`}
      >
        {/* Desktop Collapsible Syllabus Sidebar (~310px) */}
        <div
          className={`hidden h-full shrink-0 overflow-hidden transition-[width] duration-200 ease-out lg:block ${
            sidebarOpen ? 'w-[310px]' : 'w-0'
          }`}
        >
          <div className="h-full w-[310px]">
            <AtlasSidebar
              {...sharedSidebarProps}
              onCollapseDesktop={() => setSidebarOpen(false)}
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
                {...sharedSidebarProps}
                onCollapseDesktop={() => setMobileSidebarOpen(false)}
                onCloseMobile={() => setMobileSidebarOpen(false)}
                isMobileSheet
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
              worldContinent={
                !isTourActive && atlasTab === 'world'
                  ? worldContinent
                  : undefined
              }
              filterKey={activeFilterKey}
              locations={visibleLocations}
              baseRiverNetwork={baseRiverNetwork}
              confluencePoints={confluencePoints}
              selectedLocationId={
                workspaceMode === 'EXPLORE'
                  ? selectedLocation?.id ?? null
                  : null
              }
              focusTarget={focusTarget}
              mapStyle={mapStyle}
              showInlineLabels={showInlineLabels}
              showStateBorders={showStateBorders}
              showReferenceLines={showReferenceLines}
              hideLabelsForQuiz={workspaceMode === 'RECALL'}
              recallTargetId={
                isFlashcardActive && recallShowTargetHighlight
                  ? (activeRecallCard?.id ?? null)
                  : null
              }
              recallRevealedId={
                isFlashcardActive
                  ? recallRevealedId
                  : isPyqQuizActive
                    ? (quizHighlight.correctLocationId ?? null)
                    : null
              }
              activeTourStopId={activeTourStop?.location.id ?? null}
              highlightedLinkedRivers={activeHighlightedLinkedRivers}
              stateXRayEnabled={
                workspaceMode === 'RECALL'
                  ? Boolean(recallRevealedId)
                  : stateXRayEnabled
              }
              highlightedStates={effectiveXRayStates}
              pulsedStateName={hoveredXRayState}
              highlightedMountains={effectiveHighlightedMountains}
              orderDrillOverlay={
                isOrderDrillActive && quizModeUnlocked
                  ? orderDrillOverlay
                  : null
              }
              hasBottomRecallBar={
                isFlashcardActive ||
                isTourActive ||
                isOrderDrillActive ||
                isSystemActive
              }
              hasRightInspector={showRightInspector || isPyqQuizActive}
              quizHighlight={quizHighlight}
              lockedLocationIds={lockedLocationIds}
              spatialOrder={
                workspaceMode === 'EXPLORE' && !isTourActive
                  ? spatialOrder
                  : 'off'
              }
              onSelectLocation={handleMapSelectLocation}
            />
          )}

          {/* Dismiss open HUD popover on outside click */}
          {hudPopover && (
            <div
              aria-hidden="true"
              onClick={() => setHudPopover(null)}
              className="fixed inset-0 z-[21]"
            />
          )}

          {/* ============================================================== */}
          {/* Ultra-Minimal Floating Map Controls (2 Clean Popovers + Chip)  */}
          {/* ============================================================== */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-[22] flex items-start justify-between gap-2">
            {/* Top-Left: Sidebar Trigger + Single Slim Active Layers Chip OR Recall Switcher */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* Mobile Sidebar Trigger */}
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-3 py-1.5 text-xs font-semibold text-[#1A1815] shadow-md backdrop-blur-md transition hover:border-[#14532D]/50 dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] lg:hidden"
              >
                <PanelLeftOpen className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                <span>{isHi ? 'एटलस' : 'Atlas'}</span>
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
                  <span>{isHi ? 'एटलस पैनल' : 'Atlas'}</span>
                </button>
              )}

              {workspaceMode === 'RECALL' ? (
                /* Recall Mode Switcher: Flashcard Recall | Order Drill | PYQ Map Quiz + Exit */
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
                        setOrderDrillOverlay(null);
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
                        {isHi ? 'फ़्लैशकार्ड' : 'Flashcards'}
                      </span>
                    </button>

                    <button
                      role="tab"
                      type="button"
                      aria-selected={recallSubTab === 'ORDER_DRILL'}
                      onClick={() => {
                        setRecallSubTab('ORDER_DRILL');
                        setRecallRevealedId(null);
                        setQuizHighlight({});
                        setFocusTarget(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        recallSubTab === 'ORDER_DRILL'
                          ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <ListOrdered className="h-3 w-3" />
                      <span>{isHi ? 'N→S / W→E क्रम' : 'Order Drill'}</span>
                      {!quizModeUnlocked && (
                        <Lock className="h-2.5 w-2.5 opacity-80" />
                      )}
                    </button>

                    <button
                      role="tab"
                      type="button"
                      aria-selected={recallSubTab === 'PYQ_QUIZ'}
                      onClick={() => {
                        setRecallSubTab('PYQ_QUIZ');
                        setRecallRevealedId(null);
                        setOrderDrillOverlay(null);
                        setFocusTarget(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        recallSubTab === 'PYQ_QUIZ'
                          ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <Crosshair className="h-3 w-3" />
                      <span>{isHi ? 'PYQ क्विज़' : 'PYQ Quiz'}</span>
                      {!quizModeUnlocked && <Lock className="h-2.5 w-2.5 opacity-80" />}
                    </button>
                  </div>

                  {isFlashcardActive && (
                    <div
                      aria-live="polite"
                      className="metric-num inline-flex items-center gap-2 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/94 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#1A1815] shadow-md backdrop-blur-md tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18]/94 dark:text-[#F3EFE6]"
                    >
                      <span className="text-[#14532D] dark:text-[#6EE7B7]">
                        {isHi ? 'सही' : 'Recalled'}: {recallStats.recalled}/
                        {recallStats.attempted}
                      </span>
                      <span className="text-[#DED5C3] dark:text-[#3A352D]">
                        ·
                      </span>
                      <span className="text-[#B45309] dark:text-[#D99B43]">
                        {isHi ? 'स्ट्रीक' : 'Streak'}: {recallStats.streak}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleExitRecall}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#5C564C] shadow-md backdrop-blur-md transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                  >
                    <X className="h-3 w-3" />
                    <span>{isHi ? 'बाहर' : 'Exit'}</span>
                  </button>
                </div>
              ) : (
                /* Explore Mode: Single Slim Translucent Active Layers Summary Chip */
                <>
                <div className="relative">
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#1A1815] shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6]">
                    {activeLayerArray.length === 0 ? (
                      <span className="text-[#5C564C] dark:text-[#A39B8E]">
                        {isHi ? 'कोई परत सक्रिय नहीं' : 'No active layers'}
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            activeLayerArray.length > 1 &&
                            setHudPopover((prev) =>
                              prev === 'layers' ? null : 'layers'
                            )
                          }
                          className={`inline-flex items-center gap-1.5 ${
                            activeLayerArray.length > 1 ? 'cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: getSubCategorySwatchColor(
                                activeLayerArray[0]
                              ),
                            }}
                          />
                          <span className="max-w-[140px] truncate">
                            {firstActiveLayerMeta
                              ? isHi
                                ? firstActiveLayerMeta.label_hi
                                : firstActiveLayerMeta.label
                              : activeLayerArray[0]}
                          </span>
                          {activeLayerArray.length > 1 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-[#14532D]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                              +{activeLayerArray.length - 1}
                              <ChevronDown className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                        <span className="text-[#DED5C3] dark:text-[#3A352D]">·</span>
                        <button
                          type="button"
                          onClick={() => {
                            handleClearLayers();
                            setHudPopover(null);
                          }}
                          className="font-mono text-[10px] font-semibold text-[#5C564C] transition hover:text-[#B45309] dark:text-[#A39B8E] dark:hover:text-[#D99B43]"
                        >
                          {isHi ? 'साफ़ करें' : 'Clear'}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Expandable Active Layers Dropdown (only when >1 layer active) */}
                  {hudPopover === 'layers' && activeLayerArray.length > 1 && (
                    <div className="animate-popover-in absolute left-0 top-full mt-1.5 w-60 rounded-2xl border border-stone-200/80 bg-[#FBF8F1]/97 p-2.5 shadow-[0_12px_32px_rgba(26,24,21,0.12)] backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#1D1B18]/97 dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
                      <div className="mb-1.5 flex items-center justify-between px-1">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi
                            ? `सक्रिय परतें (${activeLayerArray.length})`
                            : `Active Layers (${activeLayerArray.length})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            handleClearLayers();
                            setHudPopover(null);
                          }}
                          className="font-mono text-[10px] font-semibold text-[#B45309] hover:underline dark:text-[#D99B43]"
                        >
                          {isHi ? 'सभी हटाएँ' : 'Clear all'}
                        </button>
                      </div>
                      <div className="max-h-56 space-y-1 overflow-y-auto">
                        {activeLayerArray.map((sc) => {
                          const meta = SUB_CATEGORY_META[sc];
                          if (!meta) return null;
                          return (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => handleToggleLayer(sc)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor:
                                      getSubCategorySwatchColor(sc),
                                  }}
                                />
                                <span className="truncate">
                                  {isHi ? meta.label_hi : meta.label}
                                </span>
                              </span>
                              <X className="h-3 w-3 shrink-0 text-[#5C564C] dark:text-[#A39B8E]" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                  {/* Compact Geological & Port Dropdown Selectors (Replaces Multi-Button Pill Strips) */}
                  {(activeLayers.has('mountains_passes') ||
                    activeLayers.has('world_mountains_plateaus')) && (
                    <div className="relative">
                      <select
                        aria-label="Filter mountains by geological type"
                        value={mountainTypeFilter}
                        onChange={(e) =>
                          setMountainTypeFilter(
                            e.target.value as MountainTypeFilter
                          )
                        }
                        className="appearance-none rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 py-1.5 pl-2.5 pr-7 text-[11px] font-semibold text-[#1A1815] shadow-md backdrop-blur-md focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6]"
                      >
                        <option value="all">
                          {isHi ? 'पर्वत: सभी' : 'Mountains: All'}
                        </option>
                        <option value="fold">
                          {isHi ? 'वलित (Fold)' : 'Fold'}
                        </option>
                        <option value="block">
                          {isHi ? 'ब्लॉक (Block)' : 'Block'}
                        </option>
                        <option value="residual">
                          {isHi ? 'अवशिष्ट (Residual)' : 'Residual'}
                        </option>
                        <option value="volcanic">
                          {isHi ? 'ज्वालामुखी (Volcanic)' : 'Volcanic'}
                        </option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    </div>
                  )}

                  {(activeLayers.has('ports_waterways') ||
                    activeLayers.has('world_minerals_industry')) && (
                    <div className="relative">
                      <select
                        aria-label="Filter ports by type"
                        value={portTypeFilter}
                        onChange={(e) =>
                          setPortTypeFilter(e.target.value as PortTypeFilter)
                        }
                        className="appearance-none rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 py-1.5 pl-2.5 pr-7 text-[11px] font-semibold text-[#1A1815] shadow-md backdrop-blur-md focus:border-[#14532D] focus:outline-none dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6]"
                      >
                        <option value="all">
                          {isHi ? 'पोर्ट: सभी' : 'Ports: All'}
                        </option>
                        <option value="natural">
                          {isHi ? 'प्राकृतिक (Natural)' : 'Natural'}
                        </option>
                        <option value="artificial">
                          {isHi ? 'कृत्रिम (Artificial)' : 'Artificial'}
                        </option>
                        <option value="tidal">
                          {isHi ? 'ज्वारीय (Tidal)' : 'Tidal'}
                        </option>
                        <option value="riverine">
                          {isHi ? 'नदीय (Riverine)' : 'Riverine'}
                        </option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Top-Right: Theory Guide + Filter + Map Controls + Focus */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              {/* 0. UPSC Map Theory & Concept Definitions Guide Button */}
              <button
                type="button"
                onClick={() => {
                  setHudPopover(null);
                  setTheoryDrawerOpen(true);
                }}
                aria-expanded={theoryDrawerOpen}
                title={
                  isHi
                    ? 'UPSC मानचित्र सिद्धांत व शब्दावली गाइड'
                    : 'Open UPSC Map Theory & Concepts Guide'
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                  theoryDrawerOpen
                    ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                    : 'border-[#DED5C3]/95 bg-[#FBF8F1]/92 text-[#1A1815] hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] dark:hover:border-[#34A876]/55 dark:hover:text-[#6EE7B7]'
                }`}
              >
                <BookOpen
                  className={`h-3.5 w-3.5 shrink-0 ${
                    theoryDrawerOpen
                      ? 'text-current'
                      : 'text-[#14532D] dark:text-[#34A876]'
                  }`}
                />
                <span className="hidden sm:inline">
                  {isHi ? 'सिद्धांत गाइड' : 'Theory Guide'}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.2 font-mono text-[9.5px] font-bold tabular-nums ${
                    theoryDrawerOpen
                      ? 'bg-white/20 text-current dark:bg-black/20'
                      : 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                  }`}
                >
                  {MAP_THEORY_CONCEPTS.length} {isHi ? 'शब्द' : 'Terms'}
                </span>
              </button>

              {/* 1. Filter Popover Pill (All | 🔥 Must-Memorize | PYQ Hotspots) */}
              {!isFlashcardActive && !isTourActive && (
                <div className="relative">
                  <button
                    type="button"
                    aria-expanded={hudPopover === 'filter'}
                    onClick={() =>
                      setHudPopover((prev) =>
                        prev === 'filter' ? null : 'filter'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                      hasActiveFilter
                        ? 'border-[#B45309]/60 bg-[#FBF8F1]/96 text-[#9A3412] dark:border-[#D99B43]/60 dark:bg-[#1D1B18]/96 dark:text-[#FBBF24]'
                        : 'border-[#DED5C3]/95 bg-[#FBF8F1]/92 text-[#1A1815] hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6]'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                    <span>{activeFilterLabel}</span>
                    {hasActiveFilter && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D97706] dark:bg-[#FBBF24]" />
                    )}
                    <ChevronDown
                      className={`h-3 w-3 opacity-70 transition-transform ${
                        hudPopover === 'filter' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {hudPopover === 'filter' && (
                    <div className="animate-popover-in absolute right-0 top-full mt-1.5 w-56 rounded-2xl border border-stone-200/80 bg-[#FBF8F1]/97 p-2 shadow-[0_12px_32px_rgba(26,24,21,0.12)] backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#1D1B18]/97 dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
                      <div className="mb-1 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                        {isHi ? 'स्थान फ़िल्टर' : 'Filter Pins'}
                      </div>
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setMustMemorizeOnly(false);
                            setPyqOnly(false);
                            setFocusTarget(null);
                            setHudPopover(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            !hasActiveFilter
                              ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <span>{isHi ? 'सभी स्थान' : 'All'}</span>
                          {!hasActiveFilter && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMustMemorizeOnly(true);
                            setPyqOnly(false);
                            setFocusTarget(null);
                            setHudPopover(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            mustMemorizeOnly
                              ? 'bg-[#9A3412] text-[#FBF8F1] dark:bg-[#D99B43] dark:text-[#141311]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span>🔥</span>
                            <span>{isHi ? 'रटना है' : 'Must-Memorize'}</span>
                          </span>
                          <span className="font-mono text-[10px] opacity-80 tabular-nums">
                            {mustMemorizePoolCount}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPyqOnly(true);
                            setMustMemorizeOnly(false);
                            setFocusTarget(null);
                            setHudPopover(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            pyqOnly
                              ? 'bg-[#B45309] text-[#FBF8F1] dark:bg-[#D99B43] dark:text-[#141311]'
                              : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Flame className="h-3.5 w-3.5" />
                            <span>{isHi ? 'PYQ हॉटस्पॉट' : 'PYQ Hotspots'}</span>
                          </span>
                          {pyqOnly && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 2. Map Controls Popover Button (Basemaps + Switches + Order Badges) */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={hudPopover === 'controls'}
                  onClick={() =>
                    setHudPopover((prev) =>
                      prev === 'controls' ? null : 'controls'
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold shadow-md backdrop-blur-md transition ${
                    hudPopover === 'controls'
                      ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                      : 'border-[#DED5C3]/95 bg-[#FBF8F1]/92 text-[#1A1815] hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {isHi ? 'मैप नियंत्रण' : 'Map Controls'}
                  </span>
                </button>

                {hudPopover === 'controls' && (
                  <div className="animate-popover-in absolute right-0 top-full mt-1.5 w-[276px] space-y-3 rounded-2xl border border-stone-200/80 bg-[#FBF8F1]/97 p-3 shadow-[0_12px_32px_rgba(26,24,21,0.12)] backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#1D1B18]/97 dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
                    {/* Basemap Switcher */}
                    <div>
                      <div className="mb-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                        {isHi ? 'बेसमैप शैली' : 'Basemap Style'}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            {
                              key: 'parchment',
                              label: isHi ? 'पार्चमेंट' : 'Parchment',
                              Icon: BookOpen,
                            },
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
                              aria-pressed={active}
                              onClick={() => setMapStyle(key)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                                active
                                  ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                              }`}
                            >
                              <Icon className="h-3 w-3 shrink-0" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Clean Toggle Switches */}
                    <div className="space-y-1.5 border-t border-[#DED5C3]/80 pt-2.5 dark:border-[#2E2A24]">
                      {mapRegion === 'india' && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={showStateBorders}
                          onClick={() => setShowStateBorders((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/60 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]"
                        >
                          <span>{isHi ? 'राज्य सीमाएँ' : 'State Borders'}</span>
                          <span
                            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                              showStateBorders
                                ? 'bg-[#14532D] dark:bg-[#34A876]'
                                : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                            }`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full bg-[#FBF8F1] transition-transform ${
                                showStateBorders ? 'translate-x-3' : 'translate-x-0'
                              }`}
                            />
                          </span>
                        </button>
                      )}

                      {workspaceMode === 'EXPLORE' && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={showInlineLabels}
                          onClick={() => setShowInlineLabels((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/60 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]"
                        >
                          <span>{isHi ? 'मैप लेबल' : 'Map Labels'}</span>
                          <span
                            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                              showInlineLabels
                                ? 'bg-[#14532D] dark:bg-[#34A876]'
                                : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                            }`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full bg-[#FBF8F1] transition-transform ${
                                showInlineLabels ? 'translate-x-3' : 'translate-x-0'
                              }`}
                            />
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        role="switch"
                        aria-checked={showReferenceLines}
                        onClick={() => setShowReferenceLines((prev) => !prev)}
                        className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/60 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]"
                      >
                        <span>
                          {isHi ? 'कर्क व IST रेखाएँ' : 'Tropic & IST Lines'}
                        </span>
                        <span
                          className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                            showReferenceLines
                              ? 'bg-[#C2410C] dark:bg-[#FB923C]'
                              : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                          }`}
                        >
                          <span
                            className={`h-3 w-3 rounded-full bg-[#FBF8F1] transition-transform ${
                              showReferenceLines ? 'translate-x-3' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </button>

                      {mapRegion === 'india' && workspaceMode === 'EXPLORE' && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={stateXRayEnabled}
                          onClick={() => setStateXRayEnabled((prev) => !prev)}
                          className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-xs font-medium text-[#1A1815] transition hover:bg-[#EDE6D6]/60 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]"
                        >
                          <span>{isHi ? 'स्टेट X-Ray' : 'State X-Ray'}</span>
                          <span
                            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                              stateXRayEnabled
                                ? 'bg-[#B91C1C] dark:bg-red-500'
                                : 'bg-[#DED5C3] dark:bg-[#3A352D]'
                            }`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full bg-[#FBF8F1] transition-transform ${
                                stateXRayEnabled ? 'translate-x-3' : 'translate-x-0'
                              }`}
                            />
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Spatial Order Badges: Off | N→S | W→E */}
                    {workspaceMode === 'EXPLORE' && (
                      <div className="border-t border-[#DED5C3]/80 pt-2.5 dark:border-[#2E2A24]">
                        <div className="mb-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? 'क्रम बैज' : 'Order Badges'}
                        </div>
                        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          {(
                            [
                              { key: 'off', label: isHi ? 'बंद' : 'Off' },
                              { key: 'ns', label: 'N→S' },
                              { key: 'we', label: 'W→E' },
                            ] as const
                          ).map(({ key, label }) => {
                            const active = spatialOrder === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setSpatialOrder(key)}
                                className={`rounded-lg py-1 font-mono text-[11px] font-bold transition ${
                                  active
                                    ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Subtle Zen / Focus Mode Toggle */}
              {!focusMode ? (
                <button
                  type="button"
                  onClick={handleToggleFocusMode}
                  aria-pressed={false}
                  title={
                    isHi ? 'फोकस मोड (पूर्ण-स्क्रीन मैप)' : 'Enter Focus Mode'
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200/80 bg-[#FBF8F1]/92 px-3 py-1.5 text-[11px] font-semibold text-[#1A1815] shadow-sm backdrop-blur-md transition hover:border-[#14532D]/45 dark:border-zinc-800/80 dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] dark:hover:border-[#34A876]/45"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
                  <span className="hidden sm:inline">
                    {isHi ? 'फोकस' : 'Focus'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleExitFocusMode}
                  className="animate-popover-in inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/40 bg-[#FBF8F1]/96 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#14532D] shadow-sm backdrop-blur-md transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/45 dark:bg-[#1D1B18]/96 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                >
                  <Minimize2 className="h-3 w-3" />
                  <span>{isHi ? 'फोकस बंद (Esc)' : 'Exit Focus (Esc)'}</span>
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
                      setMustMemorizeOnly(false);
                      handleSelectTabLayers();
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
              allLocations={locations}
              linkedRivers={selectedLinkedRivers}
              linkedRiversHighlighted={highlightLinkedRivers}
              onToggleHighlightLinkedRivers={() =>
                setHighlightLinkedRivers((prev) => !prev)
              }
              xrayStates={selectedCorridor.states}
              linkedMountains={selectedCorridor.linkedMountains}
              stateXRayEnabled={stateXRayEnabled}
              onToggleStateXRay={() => setStateXRayEnabled((prev) => !prev)}
              onHoverXRayState={setHoveredXRayState}
              onJumpToLocation={handleJumpToLocation}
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
          {/* SYSTEM X-RAY ISOLATION RIBBON (Floating Bottom Bar)            */}
          {/* ============================================================== */}
          {isSystemActive && activeSystem && resolvedSystem && (
            <div
              className={`pointer-events-none absolute inset-x-3 bottom-3 z-[24] transition-all duration-200 ${
                showRightInspector ? 'lg:pr-[412px]' : ''
              }`}
            >
              <SystemXRayRibbon
                system={activeSystem}
                activeStates={activeSystemStates}
                basinScope={systemBasinScope}
                onBasinScopeChange={setSystemBasinScope}
                mountains={resolvedSystem.mountains}
                showBasinExtras={showSystemBasinExtras}
                basinExtrasCount={resolvedSystem.extrasCount}
                onToggleBasinExtras={() =>
                  setShowSystemBasinExtras((prev) => !prev)
                }
                hoveredStateName={hoveredXRayState}
                onHoverState={setHoveredXRayState}
                onFocusMountain={(mLoc) => {
                  setSelectedLocation(mLoc);
                  setFocusTarget({
                    lat: mLoc.lat,
                    lng: mLoc.lng,
                    zoom: Math.max(mLoc.zoom_level, 6),
                    location: mLoc,
                    duration: 0.75,
                    seq: Date.now(),
                  });
                }}
                onLaunchSystemRecall={handleLaunchSystemRecall}
                onExitIsolation={() => handleSelectSystem(null)}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* GUIDED ANIMATED STORY TOUR PLAYER (Floating Bottom Bar)        */}
          {/* ============================================================== */}
          {isTourActive && activeTour && (
            <div
              className={`pointer-events-none absolute inset-x-3 bottom-3 z-[24] transition-all duration-200 ${
                showRightInspector ? 'lg:pr-[412px]' : ''
              }`}
            >
              <GuidedTourPlayer
                tour={activeTour}
                stops={resolvedTourStops}
                currentIndex={tourStopIndex}
                onIndexChange={(nextIdx) => {
                  setSelectedLocation(null);
                  setTourStopIndex(nextIdx);
                }}
                onExitTour={handleExitTour}
                onOpenTourPicker={() => {
                  setWorkspaceTab('tours');
                  setSidebarOpen(true);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setMobileSidebarOpen(true);
                  }
                }}
                onInspectLocation={(loc) => setSelectedLocation(loc)}
                onTestTourRecall={(tourLocs, tourLabel) =>
                  startFlashcardDeck(tourLocs, tourLabel)
                }
                shortcutsDisabled={
                  Boolean(activePracticeSession) ||
                  Boolean(selectedLocation) ||
                  upgradeModal.open ||
                  theoryDrawerOpen
                }
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* RECALL TAB 1: Floating Bottom Flashcard Recall Bar             */}
          {/* ============================================================== */}
          {isFlashcardActive && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[24]">
              <FlashcardRecallBar
                deck={recallDeck}
                allLocations={locations}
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
                onMarkMastered={handleMarkLocationMastered}
                onMarkWeak={handleMarkLocationWeak}
                onRevealStateChange={setRecallRevealedId}
                onSessionStatsChange={handleRecallSessionStatsChange}
                selectedPinEvent={quizPinTapEvent}
                onHighlightPins={setQuizHighlight}
                onFocusLocation={setFocusTarget}
                onTargetVisibilityChange={setRecallShowTargetHighlight}
                isGuest={isGuest}
                onRequestGuestSignIn={(ctx) => {
                  setGuestGateReason('QUESTION_LIMIT');
                  setPendingResumeQuestionIdx(ctx?.questionIndex ?? recallIndex);
                  setGuestGateCount(getGuestAttemptCount());
                  setGuestGateOpen(true);
                }}
                shortcutsDisabled={
                  Boolean(activePracticeSession) ||
                  upgradeModal.open ||
                  guestGateOpen ||
                  theoryDrawerOpen
                }
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* RECALL TAB 2: Interactive UPSC N→S / W→E Spatial Order Drill   */}
          {/* ============================================================== */}
          {isOrderDrillActive && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[24]">
              {!quizModeUnlocked ? (
                <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col justify-between gap-3 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/97 p-4 shadow-2xl backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/97 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                      <Lock className="h-3 w-3" />
                      {isHi ? 'PRO N→S / W→E क्रम ड्रिल' : 'PRO N→S / W→E ORDER DRILL'}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
                      {isHi
                        ? 'UPSC में हर साल 2–4 क्रम-आधारित प्रश्न आते हैं। 1→2→3→4 एनिमेटेड पथ प्रूफ़ के साथ इंटरैक्टिव क्रम ड्रिल अनलॉक करें।'
                        : 'Practice UPSC’s signature North→South & West→East ordering questions with blank A–D map pins, animated 1→2→3→4 proof trajectories & Weak Deck tracking.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setUpgradeModal({
                        open: true,
                        lockedTitle: 'UPSC N→S / W→E Spatial Sequencing Drill',
                        hook: `Master UPSC’s 2–4 annual ordering questions with interactive A–D map sequencing, animated 1→2→3→4 trajectory proofs, all ${ATLAS_STORY_TOURS.length} Story Tours & 14-Day Plan.`,
                      })
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isHi ? 'प्रो पास अनलॉक करें' : 'Unlock Order Drill'}
                  </button>
                </div>
              ) : (
                <SpatialOrderDrillBar
                  locations={quizScopedLocations}
                  quizPillar={quizPillar}
                  onQuizPillarChange={setQuizPillar}
                  availablePillars={availablePillars}
                  selectedPinEvent={quizPinTapEvent}
                  onOverlayChange={setOrderDrillOverlay}
                  onRecordSequenceResults={handleRecordSequenceResults}
                />
              )}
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
                  onRecordPinResult={(loc, isCorrect) => {
                    if (isCorrect) handleMarkLocationMastered(loc);
                    else handleMarkLocationWeak(loc);
                    const nextStreak = isCorrect
                      ? quizRecallStreakRef.current + 1
                      : 0;
                    quizRecallStreakRef.current = nextStreak;
                    recordAtlasRecallProgress(isCorrect ? 1 : 0, 1, nextStreak);
                  }}
                  isGuest={isGuest}
                  onRequestGuestSignIn={(ctx) => {
                    setGuestGateReason('QUESTION_LIMIT');
                    setPendingResumeQuestionIdx(ctx?.questionIndex ?? 0);
                    setGuestGateCount(getGuestAttemptCount());
                    setGuestGateOpen(true);
                  }}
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
          isGuest={isGuest}
          guestReturnPath={`/mapping?tab=${encodeURIComponent(atlasTab)}&resume=1`}
          onBeforeGuestAuthRedirect={(questionIndex) => {
            saveGuestResumeState({
              route: '/mapping',
              workspaceMode,
              recallSubTab,
              atlasTab,
              locationId: selectedLocation?.id ?? null,
              questionIndex,
              savedAt: Date.now(),
            });
          }}
          onClose={() => setActivePracticeSession(null)}
          reportFooterSlot={renderPostMapSampleUpgradeCard}
        />
      )}

      {/* Calm Soft Sign-In Gate for Logged-Out Guest Users (6th drill or Tour Completion) */}
      <GuestSignInGateModal
        open={guestGateOpen}
        onClose={() => setGuestGateOpen(false)}
        returnPath={
          guestGateReason === 'TOUR_COMPLETED' && activeTourId
            ? `/mapping?tab=${encodeURIComponent(atlasTab)}&tour=${encodeURIComponent(activeTourId)}&resume=1`
            : `/mapping?tab=${encodeURIComponent(atlasTab)}&resume=1`
        }
        attemptedCount={guestGateCount}
        customBadge={
          guestGateReason === 'TOUR_COMPLETED'
            ? isHi
              ? 'टूर पूर्ण · अपनी प्रगति सुरक्षित करें'
              : 'TOUR COMPLETED · SAVE YOUR ATLAS PROGRESS'
            : undefined
        }
        customTitle={
          guestGateReason === 'TOUR_COMPLETED'
            ? isHi
              ? 'अपना मैपिंग टूर व मास्टरी सेव करने के लिए साइन इन करें'
              : 'Sign in with Google to save your completed tour'
            : undefined
        }
        customSubtitle={
          guestGateReason === 'TOUR_COMPLETED'
            ? isHi
              ? 'आपका पूरा किया गया एटलस टूर, कमज़ोर स्थान और मिस्टेक वॉल्ट सिंक तुरंत सुरक्षित हो जाएगा — और आप यहीं लौटेंगे।'
              : 'Keep your completed Story Tours, Weak Atlas Deck, and Mistake Vault synced across devices — you will return right here.'
            : undefined
        }
        onBeforeAuthRedirect={() => {
          saveGuestResumeState({
            route: '/mapping',
            workspaceMode,
            recallSubTab,
            atlasTab,
            locationId: selectedLocation?.id ?? null,
            questionIndex: pendingResumeQuestionIdx,
            savedAt: Date.now(),
          });
        }}
      />

      {/* UPSC Map Theory & Concept Definitions Slide-Over Drawer */}
      <MapTheoryDrawer
        open={theoryDrawerOpen}
        onClose={() => setTheoryDrawerOpen(false)}
        onJumpToLocationName={handleJumpToTheoryLocationName}
        hasLocationMatch={(name) => Boolean(findCatalogLocationByName(name))}
      />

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
