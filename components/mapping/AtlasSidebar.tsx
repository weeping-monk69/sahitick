'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Globe2,
  Landmark,
  Layers,
  Leaf,
  Lock,
  MapPin,
  Mountain,
  Newspaper,
  PanelLeftClose,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import {
  getSemanticFeaturePalette,
  getSubCategorySwatchColor,
} from '@/lib/atlasPalette';
import {
  SUB_CATEGORY_META,
  SUBJECT_PILLAR_META,
  type MapLocationWithQuestions,
  type MapSubCategory,
  type SpatialOrderMode,
  type SubjectPillar,
} from '@/types/mapping';

export type AtlasTab = 'india' | 'world' | 'news';

interface SyllabusPillarGroup {
  pillar: SubjectPillar;
  subCategories: MapSubCategory[];
}

const TAB_SYLLABUS_TREE: Record<AtlasTab, SyllabusPillarGroup[]> = {
  india: [
    {
      pillar: 'geography',
      subCategories: [
        'rivers',
        'mountains_passes',
        'plateaus',
        'lakes',
        'islands_channels',
      ],
    },
    {
      pillar: 'environment',
      subCategories: ['tiger_reserves', 'national_parks', 'ramsar_biosphere'],
    },
    {
      pillar: 'history_culture',
      subCategories: [
        'ivc_prehistoric',
        'ashokan_buddhist_jain',
        'temples_unesco',
        'ancient_ports',
        'modern_history',
      ],
    },
    {
      pillar: 'current_affairs',
      subCategories: ['places_in_news_india'],
    },
  ],
  world: [
    {
      pillar: 'geography',
      subCategories: ['straits_seas', 'world_physical', 'rivers', 'mountains_passes'],
    },
    {
      pillar: 'environment',
      subCategories: ['ramsar_biosphere'],
    },
    {
      pillar: 'current_affairs',
      subCategories: ['places_in_news_world'],
    },
  ],
  news: [
    {
      pillar: 'current_affairs',
      subCategories: ['places_in_news_india', 'places_in_news_world'],
    },
  ],
};

const PILLAR_ICONS: Record<
  SubjectPillar,
  React.ComponentType<{ className?: string }>
> = {
  geography: Mountain,
  environment: Leaf,
  history_culture: Landmark,
  current_affairs: Newspaper,
};

export interface AtlasSidebarProps {
  atlasTab: AtlasTab;
  onAtlasTabChange: (tab: AtlasTab) => void;
  tabLocations: MapLocationWithQuestions[];
  visibleLocations: MapLocationWithQuestions[];
  activeLayers: Set<MapSubCategory>;
  onToggleLayer: (subCat: MapSubCategory) => void;
  onClearLayers: () => void;
  onSelectAllLayers: () => void;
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
}

export default function AtlasSidebar({
  atlasTab,
  onAtlasTabChange,
  tabLocations,
  visibleLocations,
  activeLayers,
  onToggleLayer,
  onClearLayers,
  onSelectAllLayers,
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
}: AtlasSidebarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const pillarGroups = TAB_SYLLABUS_TREE[atlasTab];

  // Counts per sub-category and per pillar in active tab
  const { subCatCounts, subCatUnlockedCounts, pillarCounts } = useMemo(() => {
    const scMap = new Map<MapSubCategory, number>();
    const scUnlocked = new Map<MapSubCategory, number>();
    const pMap = new Map<SubjectPillar, number>();

    for (const loc of tabLocations) {
      scMap.set(loc.sub_category, (scMap.get(loc.sub_category) ?? 0) + 1);
      pMap.set(loc.subject_pillar, (pMap.get(loc.subject_pillar) ?? 0) + 1);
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
      pillarCounts: pMap,
    };
  }, [tabLocations, lockedLocationIds]);

  // Expand pillars that have content by default when tab changes
  const [expandedPillars, setExpandedPillars] = useState<Set<SubjectPillar>>(
    () => new Set<SubjectPillar>(['geography', 'current_affairs'])
  );
  const [showFeaturesList, setShowFeaturesList] = useState(false);

  useEffect(() => {
    const next = new Set<SubjectPillar>();
    for (const grp of TAB_SYLLABUS_TREE[atlasTab]) {
      if ((pillarCounts.get(grp.pillar) ?? 0) > 0) {
        next.add(grp.pillar);
      }
    }
    if (next.size === 0 && TAB_SYLLABUS_TREE[atlasTab][0]) {
      next.add(TAB_SYLLABUS_TREE[atlasTab][0].pillar);
    }
    setExpandedPillars(next);
  }, [atlasTab, pillarCounts]);

  const togglePillar = (pillar: SubjectPillar) => {
    setExpandedPillars((prev) => {
      const next = new Set(prev);
      if (next.has(pillar)) next.delete(pillar);
      else next.add(pillar);
      return next;
    });
  };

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

  return (
    <aside
      aria-label="SahiTick Atlas Syllabus Sidebar"
      className="flex h-full w-full flex-col border-r border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]"
    >
      {/* ================================================================== */}
      {/* Sidebar Header: Brand Title + Collapse Button                      */}
      {/* ================================================================== */}
      <div className="flex items-center justify-between gap-2 border-b border-[#DED5C3] px-3.5 py-2.5 dark:border-[#2E2A24]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]">
            <Compass className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-serif text-sm font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
              {isHi ? 'साहीटिक एटलस' : 'SahiTick Atlas'}
            </h1>
            <p className="truncate font-mono text-[9.5px] font-medium uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              {isHi ? 'UPSC प्रीलिम्स वर्कस्पेस' : 'UPSC Prelims Workspace'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={isMobileSheet ? onCloseMobile : onCollapseDesktop}
          aria-label={isMobileSheet ? 'Close sidebar' : 'Collapse sidebar'}
          title={isMobileSheet ? 'Close' : 'Collapse syllabus sidebar'}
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
      {/* Top Segmented Tabs: India | World | Places in News                 */}
      {/* ================================================================== */}
      <div className="space-y-2.5 border-b border-[#DED5C3] p-3 dark:border-[#2E2A24]">
        <div
          role="tablist"
          aria-label="Atlas scope"
          className="flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-1 dark:border-[#2E2A24] dark:bg-[#141311]"
        >
          {(
            [
              {
                key: 'india',
                label: isHi ? 'भारत' : 'India',
                Icon: MapPin,
                grow: false,
              },
              {
                key: 'world',
                label: isHi ? 'विश्व' : 'World',
                Icon: Globe2,
                grow: false,
              },
              {
                key: 'news',
                label: isHi ? 'चर्चा में स्थान' : 'Places in News',
                Icon: Newspaper,
                grow: true,
              },
            ] as const
          ).map(({ key, label, Icon, grow }) => {
            const active = atlasTab === key;
            return (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onAtlasTabChange(key)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                  grow ? 'flex-1' : 'shrink-0 px-2.5'
                } ${
                  active
                    ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>

        {/* EN | हिंदी Toggle + Instant Search Bar */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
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
                  ? 'नदी, दर्रा, स्थान खोजें…'
                  : 'Search river, pass, species, site…'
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
          <LanguageToggle compact />
        </div>
      </div>

      {/* ================================================================== */}
      {/* Multi-Layer Status Bar (Active Count + Clear Layers Pill)          */}
      {/* ================================================================== */}
      <div className="flex items-center justify-between gap-2 border-b border-[#DED5C3]/80 bg-[#F6F1E7]/75 px-3.5 py-2 dark:border-[#2E2A24] dark:bg-[#141311]/70">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
          <Layers className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
          {activeLayers.size > 0
            ? isHi
              ? `${activeLayers.size} सक्रिय परतें · ${visibleLocations.length}`
              : `${activeLayers.size} Active Layer${activeLayers.size === 1 ? '' : 's'} · ${visibleLocations.length}`
            : isHi
              ? 'कोई परत चयनित नहीं'
              : 'No layers toggled'}
        </span>

        <div className="flex items-center gap-1.5">
          {activeLayers.size > 0 ? (
            <button
              type="button"
              onClick={onClearLayers}
              className="rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] transition hover:border-[#B45309]/50 hover:text-[#B45309] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#D99B43]"
            >
              {isHi ? 'परतें हटाएँ' : 'Clear Layers'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSelectAllLayers}
              className="rounded-full border border-[#14532D]/35 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]"
            >
              {isHi ? 'सभी दिखाएँ' : 'Show All'}
            </button>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* Scrollable Body: Pillar Accordions + Inline Search / Spatial List  */}
      {/* ================================================================== */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {/* Saved Weak-List Quick Recall Banner (if user missed cards in session/local) */}
        {weakCount > 0 && onRecallWeakList && (
          <button
            type="button"
            onClick={() => {
              onRecallWeakList();
              if (isMobileSheet) onCloseMobile?.();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#B45309]/35 bg-[#B45309]/[0.08] px-3 py-2 text-left transition hover:bg-[#B45309]/14 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/12"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
              <span className="truncate text-[11px] font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {isHi
                  ? `कमज़ोर स्थान दोहराएँ (${weakCount})`
                  : `Revise Missed Spots (${weakCount})`}
              </span>
            </span>
            <span className="shrink-0 rounded-md bg-[#B45309] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#FBF8F1] dark:bg-[#D99B43] dark:text-[#141311]">
              Recall
            </span>
          </button>
        )}

        {/* Subject Pillar Accordions */}
        <div className="space-y-2">
          {pillarGroups.map(({ pillar, subCategories }) => {
            const pMeta = SUBJECT_PILLAR_META[pillar];
            const Icon = PILLAR_ICONS[pillar];
            const count = pillarCounts.get(pillar) ?? 0;
            const isExpanded = expandedPillars.has(pillar);
            const activeInPillar = subCategories.filter((sc) =>
              activeLayers.has(sc)
            ).length;

            return (
              <div
                key={pillar}
                className="overflow-hidden rounded-xl border border-[#DED5C3] bg-[#F6F1E7]/55 dark:border-[#2E2A24] dark:bg-[#141311]/55"
              >
                <button
                  type="button"
                  onClick={() => togglePillar(pillar)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-[#EDE6D6]/60 dark:hover:bg-[#26231E]/60"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="text-[#5C564C] dark:text-[#A39B8E]">
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <span
                      className={`truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                    >
                      {isHi ? pMeta.label_hi : pMeta.label}
                    </span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5">
                    {activeInPillar > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#14532D] dark:bg-[#34A876]" />
                    )}
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        count > 0
                          ? 'bg-[#EDE6D6] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                          : 'text-[#5C564C]/65 dark:text-[#A39B8E]/55'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </button>

                {isExpanded && (
                  <div className="space-y-1 border-t border-[#DED5C3]/75 bg-[#FBF8F1]/85 p-1.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]/80">
                    {subCategories.map((sc) => {
                      const meta = SUB_CATEGORY_META[sc];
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
                          {/* Action 1: Multi-Layer Toggle / Explore */}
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

                          {/* Action 2: Quick Recall Button */}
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
                )}
              </div>
            );
          })}
        </div>

        {/* ================================================================ */}
        {/* Inline Feature Jump List (Search Matches / N→S / W→E / Toggle)   */}
        {/* ================================================================ */}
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

                      {isLocked ? (
                        <Lock className="h-3 w-3 shrink-0 text-[#5C564C]/80 dark:text-[#A39B8E]" />
                      ) : loc.pyq_years.length > 0 ? (
                        <span className="shrink-0 rounded bg-[#B45309]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#B45309] dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                          {Math.max(...loc.pyq_years)}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* Subtle Editorial Footer Tip                                        */}
      {/* ================================================================== */}
      <div className="border-t border-[#DED5C3] bg-[#F6F1E7]/80 px-3.5 py-2 text-[10.5px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311]/80 dark:text-[#A39B8E]">
        <span className="font-semibold text-[#14532D] dark:text-[#6EE7B7]">
          {isHi ? 'टिप:' : 'Pro Tip:'}
        </span>{' '}
        {isHi
          ? 'किसी नदी या दर्रे पर होवर करें — बाक़ी मैप धुंधला हो जाएगा।'
          : 'Hover any river, range, or pin to isolate it cleanly on the relief map.'}
      </div>
    </aside>
  );
}
