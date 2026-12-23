'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Factory,
  Globe2,
  Landmark,
  Leaf,
  Lock,
  Mountain,
  Newspaper,
  PanelLeftClose,
  Play,
  ScanSearch,
  Search,
  X,
  Zap,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { isMustMemorizeLocation } from '@/lib/atlasMnemonics';
import { ATLAS_SYSTEMS } from '@/lib/atlasSystems';
import {
  getSemanticFeaturePalette,
  getSubCategorySwatchColor,
} from '@/lib/atlasPalette';
import type { AtlasStoryTour } from '@/lib/atlasTours';
import type {
  MappingRoadmapDay,
  RoadmapOverallSummary,
} from '@/lib/mappingRoadmap';
import {
  SUB_CATEGORY_META,
  WORLD_CONTINENT_META,
  WORLD_CONTINENT_ORDER,
  type MapLocationWithQuestions,
  type MapSubCategory,
  type SpatialOrderMode,
  type WorldContinent,
} from '@/types/mapping';
import AtlasPlanPanel from './AtlasPlanPanel';
import AtlasPracticePanel from './AtlasPracticePanel';
import AtlasToursPanel from './AtlasToursPanel';

export type AtlasTab =
  | 'india_geo'
  | 'human_econ'
  | 'environment'
  | 'history'
  | 'world'
  | 'news';

export type WorkspaceTab = 'explore' | 'tours' | 'plan' | 'practice';

export type NewsRegionFilter = 'all' | 'india' | 'world';

export const INDIA_DOMAIN_TABS: ReadonlySet<AtlasTab> = new Set<AtlasTab>([
  'india_geo',
  'human_econ',
  'environment',
  'history',
]);

export const TAB_LAYERS: Record<AtlasTab, MapSubCategory[]> = {
  india_geo: [
    'rivers',
    'mountains_passes',
    'plateaus',
    'lakes',
    'dams_reservoirs',
    'coasts_gulfs_glaciers',
    'islands_channels',
  ],
  human_econ: [
    'minerals_belts',
    'energy_nuclear_oil',
    'ports_waterways',
    'tribes_demographics',
    'soils_vegetation',
    'industrial_corridors',
  ],
  environment: [
    'tiger_reserves',
    'national_parks',
    'ramsar_biosphere',
    'elephant_marine_reserves',
  ],
  history: [
    'ivc_prehistoric',
    'ashokan_buddhist_jain',
    'mahajanapadas_capitals',
    'temples_unesco',
    'ancient_ports',
    'bhakti_sufi_medieval',
    'modern_history',
    'tribal_peasant_revolts',
  ],
  world: [
    'straits_seas',
    'world_physical',
    'world_rivers_lakes',
    'world_mountains_plateaus',
    'deserts_grasslands',
    'ocean_currents_winds',
    'world_minerals_industry',
  ],
  news: ['places_in_news_india', 'places_in_news_world'],
};

interface DomainTabSpec {
  key: AtlasTab;
  label: string;
  labelHi: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const DOMAIN_TABS: DomainTabSpec[] = [
  { key: 'india_geo', label: 'India Geo', labelHi: 'भारत भूगोल', Icon: Mountain },
  { key: 'human_econ', label: 'Human & Econ', labelHi: 'मानव व आर्थिक', Icon: Factory },
  { key: 'environment', label: 'Environment', labelHi: 'पर्यावरण', Icon: Leaf },
  { key: 'history', label: 'History', labelHi: 'इतिहास', Icon: Landmark },
  { key: 'world', label: 'World Atlas', labelHi: 'विश्व एटलस', Icon: Globe2 },
  { key: 'news', label: 'In News', labelHi: 'चर्चा में', Icon: Newspaper },
];

const WORKSPACE_TABS: Array<{
  key: WorkspaceTab;
  label: string;
  labelHi: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'explore', label: 'Explore', labelHi: 'एक्सप्लोर', Icon: Compass },
  { key: 'tours', label: 'Tours', labelHi: 'टूर', Icon: Play },
  { key: 'plan', label: 'Plan', labelHi: 'प्लान', Icon: CalendarDays },
  { key: 'practice', label: 'Practice', labelHi: 'अभ्यास', Icon: Zap },
];

export interface AtlasSidebarProps {
  workspaceTab: WorkspaceTab;
  onWorkspaceTabChange: (tab: WorkspaceTab) => void;
  atlasTab: AtlasTab;
  onAtlasTabChange: (tab: AtlasTab) => void;
  worldContinent: WorldContinent;
  onWorldContinentChange: (continent: WorldContinent) => void;
  newsScope: NewsRegionFilter;
  onNewsScopeChange: (scope: NewsRegionFilter) => void;
  tabLocations: MapLocationWithQuestions[];
  visibleLocations: MapLocationWithQuestions[];
  activeLayers: Set<MapSubCategory>;
  onToggleLayer: (subCat: MapSubCategory) => void;
  onLaunchTopicRecall: (subCat: MapSubCategory) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  spatialOrder: SpatialOrderMode;
  spatialRanks: Map<string, number>;
  selectedLocationId: string | null;
  lockedLocationIds: Set<string>;
  onSelectLocation: (loc: MapLocationWithQuestions) => void;
  onCollapseDesktop: () => void;
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
  weakCount?: number;
  onRecallWeakList?: () => void;
  masteredSlugs?: Set<string>;
  activeSystemId?: string | null;
  onSelectSystem?: (systemId: string | null) => void;

  // Tours tab
  userIsPro: boolean;
  activeTourId: string | null;
  completedTourIds: ReadonlySet<string>;
  onStartTour: (tour: AtlasStoryTour) => void;

  // Plan tab
  roadmapSummary: RoadmapOverallSummary;
  onExploreRoadmapDay: (day: MappingRoadmapDay) => void;
  onLaunchRoadmapDayTour: (tour: AtlasStoryTour, day: MappingRoadmapDay) => void;
  onLaunchRoadmapDayRecall: (
    day: MappingRoadmapDay,
    locations: MapLocationWithQuestions[]
  ) => void;

  // Practice tab
  quizModeUnlocked: boolean;
  onStartFlashcards: () => void;
  onStartOrderDrill: () => void;
  onStartPyqQuiz: () => void;
}

export default function AtlasSidebar({
  workspaceTab,
  onWorkspaceTabChange,
  atlasTab,
  onAtlasTabChange,
  worldContinent,
  onWorldContinentChange,
  newsScope,
  onNewsScopeChange,
  tabLocations,
  visibleLocations,
  activeLayers,
  onToggleLayer,
  onLaunchTopicRecall,
  searchQuery,
  onSearchQueryChange,
  spatialOrder,
  spatialRanks,
  selectedLocationId,
  lockedLocationIds,
  onSelectLocation,
  onCollapseDesktop,
  onCloseMobile,
  isMobileSheet = false,
  weakCount = 0,
  onRecallWeakList,
  masteredSlugs,
  activeSystemId = null,
  onSelectSystem,
  userIsPro,
  activeTourId,
  completedTourIds,
  onStartTour,
  roadmapSummary,
  onExploreRoadmapDay,
  onLaunchRoadmapDayTour,
  onLaunchRoadmapDayRecall,
  quizModeUnlocked,
  onStartFlashcards,
  onStartOrderDrill,
  onStartPyqQuiz,
}: AtlasSidebarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [showFeaturesList, setShowFeaturesList] = useState(false);
  const [showSystemXRay, setShowSystemXRay] = useState(false);

  // Include any populated legacy sub-categories in the active tab (e.g. world rivers)
  const displayedSubCategories = useMemo(() => {
    const base = [...TAB_LAYERS[atlasTab]];
    const baseSet = new Set<MapSubCategory>(base);
    for (const loc of tabLocations) {
      if (!baseSet.has(loc.sub_category)) {
        base.push(loc.sub_category);
        baseSet.add(loc.sub_category);
      }
    }
    return base;
  }, [atlasTab, tabLocations]);

  // Counts per sub-category in active tab
  const { subCatCounts, subCatUnlockedCounts } = useMemo(() => {
    const scMap = new Map<MapSubCategory, number>();
    const scUnlocked = new Map<MapSubCategory, number>();

    for (const loc of tabLocations) {
      scMap.set(loc.sub_category, (scMap.get(loc.sub_category) ?? 0) + 1);
      if (!lockedLocationIds.has(loc.id)) {
        scUnlocked.set(
          loc.sub_category,
          (scUnlocked.get(loc.sub_category) ?? 0) + 1
        );
      }
    }

    return {
      subCatCounts: scMap,
      subCatUnlockedCounts: scUnlocked,
    };
  }, [tabLocations, lockedLocationIds]);

  // Ordered visible list when searching or Spatial Order active
  const orderedFeatureList = useMemo(() => {
    if (spatialOrder === 'off') return visibleLocations;
    return [...visibleLocations].sort(
      (a, b) =>
        (spatialRanks.get(a.id) ?? 9999) - (spatialRanks.get(b.id) ?? 9999)
    );
  }, [visibleLocations, spatialOrder, spatialRanks]);

  const isSearching = searchQuery.trim().length > 0;
  const shouldShowInlineList =
    isSearching || spatialOrder !== 'off' || showFeaturesList;

  const activeTabSpec =
    DOMAIN_TABS.find((t) => t.key === atlasTab) ?? DOMAIN_TABS[0];

  return (
    <aside
      aria-label="SahiTick Atlas Sidebar"
      className="flex h-full w-full flex-col border-r border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
    >
      {/* ================================================================== */}
      {/* Header: Brand + Collapse                                           */}
      {/* ================================================================== */}
      <div className="flex items-center justify-between gap-2 border-b border-[#DED5C3] px-3.5 py-2.5 dark:border-[#2E2A24]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]">
            <Compass className="h-4 w-4" />
          </span>
          <h1 className="truncate font-serif text-sm font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
            {isHi ? 'साहीटिक एटलस' : 'SahiTick Atlas'}
          </h1>
        </div>

        <button
          type="button"
          onClick={isMobileSheet ? onCloseMobile : onCollapseDesktop}
          aria-label={isMobileSheet ? 'Close sidebar' : 'Collapse sidebar'}
          title={isMobileSheet ? 'Close' : 'Collapse sidebar'}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
        >
          {isMobileSheet ? (
            <X className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* ================================================================== */}
      {/* 4-Tab Workspace Switcher: Explore | Tours | Plan | Practice        */}
      {/* ================================================================== */}
      <div className="border-b border-[#DED5C3] p-2.5 dark:border-[#2E2A24]">
        <div
          role="tablist"
          aria-label="Atlas workspace"
          className="grid grid-cols-4 gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-1 dark:border-[#2E2A24] dark:bg-[#141311]"
        >
          {WORKSPACE_TABS.map(({ key, label, labelHi, Icon }) => {
            const active = workspaceTab === key;
            return (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onWorkspaceTabChange(key)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:bg-[#EDE6D6]/70 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#1D1B18] dark:hover:text-[#F3EFE6]'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="truncate">{isHi ? labelHi : label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {workspaceTab === 'tours' && (
        <AtlasToursPanel
          userIsPro={userIsPro}
          activeTourId={activeTourId}
          completedTourIds={completedTourIds}
          onStartTour={(tour) => {
            onStartTour(tour);
            if (isMobileSheet) onCloseMobile?.();
          }}
        />
      )}

      {workspaceTab === 'plan' && (
        <AtlasPlanPanel
          summary={roadmapSummary}
          userIsPro={userIsPro}
          weakCount={weakCount}
          onExploreDay={(day) => {
            onExploreRoadmapDay(day);
            onWorkspaceTabChange('explore');
          }}
          onLaunchDayTour={(tour, day) => {
            onLaunchRoadmapDayTour(tour, day);
            if (isMobileSheet) onCloseMobile?.();
          }}
          onLaunchDayRecall={(day, locs) => {
            onLaunchRoadmapDayRecall(day, locs);
            if (isMobileSheet) onCloseMobile?.();
          }}
          onRecallWeakList={() => {
            onRecallWeakList?.();
            if (isMobileSheet) onCloseMobile?.();
          }}
        />
      )}

      {workspaceTab === 'practice' && (
        <AtlasPracticePanel
          quizModeUnlocked={quizModeUnlocked}
          weakCount={weakCount}
          onStartFlashcards={() => {
            onStartFlashcards();
            if (isMobileSheet) onCloseMobile?.();
          }}
          onStartOrderDrill={() => {
            onStartOrderDrill();
            if (isMobileSheet) onCloseMobile?.();
          }}
          onStartPyqQuiz={() => {
            onStartPyqQuiz();
            if (isMobileSheet) onCloseMobile?.();
          }}
          onReviseWeakSpots={() => {
            onRecallWeakList?.();
            if (isMobileSheet) onCloseMobile?.();
          }}
        />
      )}

      {workspaceTab === 'explore' && (
        <>
          {/* ============================================================ */}
          {/* Search + 6 Domain Pills                                      */}
          {/* ============================================================ */}
          <div className="space-y-2.5 border-b border-[#DED5C3] p-3 dark:border-[#2E2A24]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C564C] dark:text-[#A39B8E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && visibleLocations.length > 0) {
                    onSelectLocation(visibleLocations[0]);
                    if (isMobileSheet) onCloseMobile?.();
                  }
                }}
                placeholder={
                  isHi
                    ? 'नदी, खनिज, पोर्ट, जनजाति खोजें…'
                    : 'Search river, mineral, port, PVTG…'
                }
                className="w-full rounded-xl border border-[#DED5C3] bg-[#F6F1E7] py-1.5 pl-8 pr-7 text-xs text-[#1A1815] placeholder:text-[#5C564C]/70 focus:border-[#14532D] focus:bg-[#FBF8F1] focus:outline-none dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]/70 dark:focus:border-[#34A876]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="UPSC Atlas domains"
              className="flex flex-wrap gap-1"
            >
              {DOMAIN_TABS.map(({ key, label, labelHi, Icon }) => {
                const active = atlasTab === key;
                const tabActiveCount = TAB_LAYERS[key].filter((sc) =>
                  activeLayers.has(sc)
                ).length;
                return (
                  <button
                    key={key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => onAtlasTabChange(key)}
                    className={`relative inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] shadow-sm dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="whitespace-nowrap">
                      {isHi ? labelHi : label}
                    </span>
                    {tabActiveCount > 0 && !active && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#14532D] dark:bg-[#34A876]"
                        title={`${tabActiveCount} active layer(s)`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* World Atlas Continent Pill Strip */}
            {atlasTab === 'world' && (
              <div className="space-y-1">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi ? 'महाद्वीप फ़िल्टर' : 'Continent Focus'}
                </div>
                <div
                  role="group"
                  aria-label="World continent filter"
                  className="flex flex-wrap gap-1"
                >
                  {WORLD_CONTINENT_ORDER.map((cKey) => {
                    const cMeta = WORLD_CONTINENT_META[cKey];
                    const isSelected = worldContinent === cKey;
                    return (
                      <button
                        key={cKey}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onWorldContinentChange(cKey)}
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                          isSelected
                            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                        }`}
                      >
                        {isHi ? cMeta.label_hi : cMeta.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* In News Scope Toggle: All | India CA | World CA */}
            {atlasTab === 'news' && (
              <div
                role="group"
                aria-label="Places in News region filter"
                className="grid grid-cols-3 gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]"
              >
                {(
                  [
                    { key: 'all', label: isHi ? 'सभी' : 'All' },
                    { key: 'india', label: isHi ? 'भारत CA' : 'India CA' },
                    { key: 'world', label: isHi ? 'विश्व CA' : 'World CA' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = newsScope === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onNewsScopeChange(key)}
                      className={`rounded-md py-1 text-[10.5px] font-semibold transition ${
                        active
                          ? 'bg-[#E11D48] text-white dark:bg-rose-500'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* Scrollable Body: System X-Ray, Layers, Feature Jump List     */}
          {/* ============================================================ */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {/* India Geo: collapsible System X-Ray */}
            {atlasTab === 'india_geo' && onSelectSystem && (
              <div className="overflow-hidden rounded-xl border border-[#B91C1C]/30 bg-[#DC2626]/[0.05] dark:border-red-400/30 dark:bg-red-500/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowSystemXRay((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ScanSearch className="h-3.5 w-3.5 shrink-0 text-[#B91C1C] dark:text-red-300" />
                    <span className="truncate font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#991B1B] dark:text-red-200">
                      {isHi
                        ? 'सिस्टम X-Ray (बेसिन व श्रेणियाँ)'
                        : 'System X-Ray (Basins & Ranges)'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#991B1B] transition-transform dark:text-red-300 ${
                      showSystemXRay || activeSystemId ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {(showSystemXRay || activeSystemId) && (
                  <div className="flex flex-wrap gap-1 border-t border-[#B91C1C]/15 bg-[#FBF8F1]/85 p-2 dark:border-red-400/20 dark:bg-[#1D1B18]/85">
                    {ATLAS_SYSTEMS.map((sys) => {
                      const isSelected = activeSystemId === sys.id;
                      return (
                        <button
                          key={sys.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            onSelectSystem(isSelected ? null : sys.id);
                            if (isMobileSheet && !isSelected) onCloseMobile?.();
                          }}
                          title={sys.name}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition ${
                            isSelected
                              ? 'border-[#991B1B] bg-[#B91C1C] text-white dark:border-red-400 dark:bg-red-500 dark:text-white'
                              : 'border-[#DED5C3] bg-[#F6F1E7] text-[#1A1815] hover:border-[#B91C1C]/45 hover:text-[#991B1B] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-red-400/50 dark:hover:text-red-200'
                          }`}
                        >
                          <span>{isHi ? sys.shortLabelHi : sys.shortLabel}</span>
                          {isSelected && <X className="h-2.5 w-2.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Active Domain Layer Checklist */}
            <div className="overflow-hidden rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/55 dark:border-[#2E2A24] dark:bg-[#141311]/55">
              <div className="flex items-center justify-between gap-2 border-b border-[#DED5C3]/75 px-3 py-2 dark:border-[#2E2A24]">
                <span className="flex min-w-0 items-center gap-1.5">
                  <activeTabSpec.Icon className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                  <span
                    className={`truncate font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                  >
                    {isHi ? activeTabSpec.labelHi : activeTabSpec.label}{' '}
                    {isHi ? 'परतें' : 'Layers'}
                  </span>
                </span>
                <span className="rounded-md bg-[#EDE6D6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1A1815] tabular-nums dark:bg-[#26231E] dark:text-[#E5DFD3]">
                  {tabLocations.length}
                </span>
              </div>

              <div className="space-y-1 bg-[#FBF8F1]/85 p-1.5 dark:bg-[#1D1B18]/80">
                {displayedSubCategories.map((sc) => {
                  const meta = SUB_CATEGORY_META[sc];
                  if (!meta) return null;
                  const scCount = subCatCounts.get(sc) ?? 0;
                  const unlockedCount = subCatUnlockedCounts.get(sc) ?? 0;
                  const isActive = activeLayers.has(sc);
                  const isEmpty = scCount === 0;
                  const isAllLocked = scCount > 0 && unlockedCount === 0;
                  const swatch = getSubCategorySwatchColor(sc);

                  return (
                    <div
                      key={sc}
                      className={`group flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 transition ${
                        isActive && !isEmpty
                          ? 'border-[#14532D]/35 bg-[#14532D]/[0.07] dark:border-[#34A876]/40 dark:bg-[#34A876]/12'
                          : isEmpty
                            ? 'border-transparent bg-transparent opacity-55'
                            : 'border-transparent bg-transparent hover:border-[#DED5C3] hover:bg-[#F6F1E7] dark:hover:border-[#2E2A24] dark:hover:bg-[#141311]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isEmpty}
                        onClick={() => onToggleLayer(sc)}
                        aria-pressed={isActive}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-not-allowed"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            isActive && !isEmpty
                              ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                              : 'border-[#DED5C3] bg-[#FBF8F1] dark:border-[#3A352D] dark:bg-[#141311]'
                          }`}
                        >
                          {isActive && !isEmpty && (
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          )}
                        </span>

                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: swatch }}
                        />

                        <span
                          className={`truncate text-xs ${
                            isActive && !isEmpty
                              ? 'font-semibold text-[#1A1815] dark:text-[#F3EFE6]'
                              : 'font-medium text-[#5C564C] group-hover:text-[#1A1815] dark:text-[#C5BEB2] dark:group-hover:text-[#F3EFE6]'
                          } ${langFont}`}
                        >
                          {isHi ? meta.label_hi : meta.label}
                        </span>

                        <span className="shrink-0 font-mono text-[10px] font-semibold text-[#5C564C]/80 tabular-nums dark:text-[#A39B8E]">
                          {scCount > 0 ? scCount : 'Soon'}
                        </span>
                      </button>

                      {scCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onLaunchTopicRecall(sc);
                            if (isMobileSheet) onCloseMobile?.();
                          }}
                          title={
                            isAllLocked
                              ? 'Pro Active Recall — click to unlock'
                              : `Start Flashcard Recall for ${meta.label}`
                          }
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B45309] transition hover:bg-[#B45309] hover:text-[#FBF8F1] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/14 dark:text-[#D99B43] dark:hover:bg-[#D99B43] dark:hover:text-[#141311]"
                        >
                          {isAllLocked ? (
                            <Lock className="h-2.5 w-2.5" />
                          ) : (
                            <Zap className="h-2.5 w-2.5" />
                          )}
                          <span>{isHi ? 'रिकॉल' : 'Recall'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inline Feature Jump List (Search Matches / N→S / W→E / Toggle) */}
            <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/50 dark:border-[#2E2A24] dark:bg-[#141311]/50">
              <button
                type="button"
                onClick={() => setShowFeaturesList((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
              >
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                  {isSearching
                    ? isHi
                      ? `खोज परिणाम (${orderedFeatureList.length})`
                      : `Search Matches (${orderedFeatureList.length})`
                    : spatialOrder === 'ns'
                      ? `N→S Ranked (${orderedFeatureList.length})`
                      : spatialOrder === 'we'
                        ? `W→E Ranked (${orderedFeatureList.length})`
                        : isHi
                          ? `दिखने वाले स्थान (${orderedFeatureList.length})`
                          : `Visible Features (${orderedFeatureList.length})`}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#5C564C] transition-transform dark:text-[#A39B8E] ${
                    shouldShowInlineList ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {shouldShowInlineList && (
                <div className="max-h-60 space-y-1 overflow-y-auto border-t border-[#DED5C3]/75 p-1.5 dark:border-[#2E2A24]">
                  {orderedFeatureList.length === 0 ? (
                    <p className="px-2 py-3 text-center text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                      {isHi
                        ? 'कोई स्थान नहीं मिला।'
                        : 'No features match the active filters.'}
                    </p>
                  ) : (
                    orderedFeatureList.map((loc) => {
                      const isSelected = selectedLocationId === loc.id;
                      const rank = spatialRanks.get(loc.id);
                      const palette = getSemanticFeaturePalette(loc);
                      const isLocked = lockedLocationIds.has(loc.id);
                      const isMustMemorize = isMustMemorizeLocation(loc);
                      const isMastered = Boolean(masteredSlugs?.has(loc.slug));

                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            onSelectLocation(loc);
                            if (isMobileSheet) onCloseMobile?.();
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                            isSelected
                              ? 'border-[#14532D] bg-[#14532D]/12 font-semibold text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'border-transparent bg-[#FBF8F1] text-[#1A1815] hover:border-[#DED5C3] dark:bg-[#1D1B18] dark:text-[#E5DFD3] dark:hover:border-[#2E2A24]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {typeof rank === 'number' ? (
                              <span className="inline-flex h-4 min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#14532D] px-1 font-mono text-[9px] font-extrabold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                                {rank}
                              </span>
                            ) : (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: palette.badgeColor }}
                              />
                            )}
                            <span className={`truncate ${langFont}`}>
                              {pickLang(lang, loc.name, loc.name_hi)}
                            </span>
                          </span>

                          <span className="flex shrink-0 items-center gap-1">
                            {isMastered && (
                              <span
                                title="Mastered in Recall"
                                className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#14532D]/15 text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                              </span>
                            )}
                            {isLocked ? (
                              <Lock className="h-3 w-3 shrink-0 text-[#5C564C]/80 dark:text-[#A39B8E]" />
                            ) : loc.pyq_years.length > 0 ? (
                              <span className="shrink-0 rounded bg-[#B45309]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#B45309] dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                                {isMustMemorize ? '🔥 ' : ''}
                                {Math.max(...loc.pyq_years)}
                              </span>
                            ) : isMustMemorize ? (
                              <span
                                title="Must-Memorize UPSC Hotspot"
                                className="shrink-0 text-[10px]"
                              >
                                🔥
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
