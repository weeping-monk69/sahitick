'use client';

import React, { useMemo } from 'react';
import {
  Anchor,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  Compass,
  Crosshair,
  Factory,
  Flame,
  Landmark,
  Leaf,
  Lock,
  MapPin,
  Mountain,
  Newspaper,
  Play,
  ScanSearch,
  Sparkles,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  findTributaryLocation,
  getLocationExamAngle,
  getLocationYieldTier,
  getMnemonicsForLocation,
  YIELD_TIER_META,
} from '@/lib/atlasMnemonics';
import { getConceptsForMapLocation } from '@/lib/mapTheoryGlossary';
import {
  getSubCategoryMeta,
  SUBJECT_PILLAR_META,
  type MapLocationWithQuestions,
} from '@/types/mapping';
import { InlineConceptChips } from './MapTheorySheet';

interface LocationDetailDrawerProps {
  location: MapLocationWithQuestions | null;
  allLocations?: MapLocationWithQuestions[];
  linkedRivers?: MapLocationWithQuestions[];
  linkedRiversHighlighted?: boolean;
  onToggleHighlightLinkedRivers?: () => void;
  xrayStates?: string[];
  linkedMountains?: MapLocationWithQuestions[];
  stateXRayEnabled?: boolean;
  onToggleStateXRay?: () => void;
  onHoverXRayState?: (stateName: string | null) => void;
  onJumpToLocation?: (location: MapLocationWithQuestions) => void;
  isLocked?: boolean;
  onClose: () => void;
  onFocusOnMap: (location: MapLocationWithQuestions) => void;
  onLaunchQuestions: (location: MapLocationWithQuestions) => void;
  onRequestUpgrade?: (location: MapLocationWithQuestions) => void;
}

/**
 * Custom Inline SVG Left-vs-Right Bank River Flow Schematic.
 * Eliminates 90% of Left-Bank vs Right-Bank UPSC confusion at a glance,
 * with clickable tributary chips that fly the camera straight to seeded tributaries!
 */
function RiverTributarySchematic({
  riverName,
  origin,
  mouth,
  leftTributaries,
  rightTributaries,
  allLocations,
  currentLocationId,
  onJumpToLocation,
  isHi,
}: {
  riverName: string;
  origin?: string;
  mouth?: string;
  leftTributaries: string[];
  rightTributaries: string[];
  allLocations: MapLocationWithQuestions[];
  currentLocationId: string;
  onJumpToLocation?: (loc: MapLocationWithQuestions) => void;
  isHi: boolean;
}) {
  const leftShort = leftTributaries.slice(0, 6).map((t) =>
    t.replace(/\s*\([^)]*\)/g, '').trim()
  );
  const rightShort = rightTributaries.slice(0, 6).map((t) =>
    t.replace(/\s*\([^)]*\)/g, '').trim()
  );

  const svgWidth = 340;
  const svgHeight = 148;
  const spineY = 74;
  const startX = 28;
  const endX = 312;
  const span = endX - startX - 24;

  const getBranchX = (index: number, total: number) => {
    if (total <= 1) return startX + 12 + span * 0.5;
    return startX + 20 + (span - 16) * (index / (total - 1));
  };

  const truncateSvg = (label: string, maxLen = 11) =>
    label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;

  const shortOrigin = origin
    ? truncateSvg(origin.replace(/\s*\([^)]*\)/g, '').split(',')[0], 14)
    : 'Origin';
  const shortMouth = mouth
    ? truncateSvg(mouth.replace(/\s*\([^)]*\)/g, '').split(',')[0], 14)
    : 'Mouth';

  return (
    <div className="space-y-2.5 rounded-xl border border-sky-700/25 bg-[#FBF8F1] p-2.5 dark:border-sky-400/25 dark:bg-[#141311]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
          {isHi
            ? 'बायाँ बनाम दायाँ तट प्रवाह आरेख'
            : 'Left vs Right Bank Flow Schematic'}
        </span>
        <span className="font-mono text-[9px] text-[#5C564C] dark:text-[#A39B8E]">
          {isHi ? 'प्रवाह दिशा →' : 'Facing Mouth →'}
        </span>
      </div>

      {/* Inline Editorial SVG Diagram */}
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label={`${riverName} Left and Right bank tributaries diagram`}
        className="h-auto w-full overflow-visible rounded-lg bg-[#F6F1E7]/85 dark:bg-[#1D1B18]"
      >
        <defs>
          <marker
            id="sahitick-river-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0369A1" />
          </marker>
        </defs>

        {/* Subtle bank zone headers */}
        <text
          x="8"
          y="13"
          fontSize="7.5"
          fontWeight="700"
          fill="#0369A1"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
        >
          LEFT BANK (TOP)
        </text>
        <text
          x="8"
          y="141"
          fontSize="7.5"
          fontWeight="700"
          fill="#0F766E"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
        >
          RIGHT BANK (BOTTOM)
        </text>

        {/* Left-bank curved tributary branches */}
        {leftShort.map((label, idx) => {
          const joinX = getBranchX(idx, leftShort.length);
          const tipX = Math.max(16, joinX - 18);
          const tipY = idx % 2 === 0 ? 28 : 40;
          return (
            <g key={`l-${label}-${idx}`}>
              <path
                d={`M ${tipX} ${tipY} Q ${tipX + 6} ${spineY - 12}, ${joinX} ${spineY}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.85"
              />
              <circle cx={joinX} cy={spineY} r="2.2" fill="#0369A1" />
              <text
                x={tipX}
                y={tipY - 4}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="currentColor"
                className="text-[#1A1815] dark:text-[#F3EFE6]"
              >
                {truncateSvg(label)}
              </text>
            </g>
          );
        })}

        {/* Right-bank curved tributary branches */}
        {rightShort.map((label, idx) => {
          const joinX = getBranchX(idx, rightShort.length);
          const tipX = Math.max(16, joinX - 18);
          const tipY = idx % 2 === 0 ? 118 : 106;
          return (
            <g key={`r-${label}-${idx}`}>
              <path
                d={`M ${tipX} ${tipY} Q ${tipX + 6} ${spineY + 12}, ${joinX} ${spineY}`}
                fill="none"
                stroke="#0F766E"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.88"
              />
              <circle cx={joinX} cy={spineY} r="2.2" fill="#0F766E" />
              <text
                x={tipX}
                y={tipY + 10}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="currentColor"
                className="text-[#1A1815] dark:text-[#F3EFE6]"
              >
                {truncateSvg(label)}
              </text>
            </g>
          );
        })}

        {/* Main River Spine (Origin -> Mouth) */}
        <line
          x1={startX}
          y1={spineY}
          x2={endX}
          y2={spineY}
          stroke="#0369A1"
          strokeWidth="3.6"
          strokeLinecap="round"
          markerEnd="url(#sahitick-river-arrow)"
        />
        <line
          x1={startX + 4}
          y1={spineY}
          x2={endX - 10}
          y2={spineY}
          stroke="#BAE6FD"
          strokeWidth="1.2"
          strokeDasharray="5 8"
          strokeLinecap="round"
        />

        {/* Origin Dot */}
        <circle
          cx={startX}
          cy={spineY}
          r="5"
          fill="#15803D"
          stroke="#FBF8F1"
          strokeWidth="1.8"
        />
        <text
          x={startX}
          y={spineY - 10}
          textAnchor="start"
          fontSize="7.2"
          fontWeight="700"
          fill="#15803D"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
        >
          {shortOrigin}
        </text>

        {/* Mouth Label */}
        <text
          x={endX + 2}
          y={spineY - 10}
          textAnchor="end"
          fontSize="7.2"
          fontWeight="700"
          fill="#0369A1"
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
        >
          {shortMouth}
        </text>
      </svg>

      {/* Interactive Clickable Tributary Chips (Left vs Right) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {leftTributaries.length > 0 && (
          <div className="rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7]/70 p-2 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
              {isHi ? 'बायाँ तट (Left Bank)' : 'Left Bank'}
            </div>
            <div className="flex flex-wrap gap-1">
              {leftTributaries.map((t, idx) => {
                const matched = findTributaryLocation(
                  t,
                  allLocations,
                  currentLocationId
                );
                if (matched && onJumpToLocation) {
                  return (
                    <button
                      key={`l-${t}-${idx}`}
                      type="button"
                      onClick={() => onJumpToLocation(matched)}
                      title={`Fly to ${matched.name} on map`}
                      className="inline-flex items-center gap-0.5 rounded bg-sky-600/14 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900 transition hover:bg-sky-700 hover:text-white dark:bg-sky-400/18 dark:text-sky-200 dark:hover:bg-sky-400 dark:hover:text-[#0B1116]"
                    >
                      <span>{t}</span>
                      <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-80" />
                    </button>
                  );
                }
                return (
                  <span
                    key={`l-${t}-${idx}`}
                    className="rounded bg-sky-600/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-900 dark:bg-sky-400/15 dark:text-sky-200"
                  >
                    {t}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {rightTributaries.length > 0 && (
          <div className="rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7]/70 p-2 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              {isHi ? 'दायाँ तट (Right Bank)' : 'Right Bank'}
            </div>
            <div className="flex flex-wrap gap-1">
              {rightTributaries.map((t, idx) => {
                const matched = findTributaryLocation(
                  t,
                  allLocations,
                  currentLocationId
                );
                if (matched && onJumpToLocation) {
                  return (
                    <button
                      key={`r-${t}-${idx}`}
                      type="button"
                      onClick={() => onJumpToLocation(matched)}
                      title={`Fly to ${matched.name} on map`}
                      className="inline-flex items-center gap-0.5 rounded bg-teal-600/14 px-1.5 py-0.5 text-[10px] font-semibold text-teal-900 transition hover:bg-teal-700 hover:text-white dark:bg-teal-400/18 dark:text-teal-200 dark:hover:bg-teal-400 dark:hover:text-[#0B1611]"
                    >
                      <span>{t}</span>
                      <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-80" />
                    </button>
                  );
                }
                return (
                  <span
                    key={`r-${t}-${idx}`}
                    className="rounded bg-teal-600/10 px-1.5 py-0.5 text-[10px] font-medium text-teal-900 dark:bg-teal-400/15 dark:text-teal-200"
                  >
                    {t}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getIucnBadgeClass(iucn: string): string {
  const code = iucn.trim().toUpperCase();
  if (code === 'CR') {
    return 'border-red-600/40 bg-red-600/15 text-red-700 dark:border-red-400/40 dark:bg-red-500/20 dark:text-red-300';
  }
  if (code === 'EN') {
    return 'border-orange-600/40 bg-orange-600/15 text-orange-700 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-300';
  }
  if (code === 'VU') {
    return 'border-amber-600/40 bg-amber-600/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-300';
  }
  if (code === 'NT') {
    return 'border-lime-700/35 bg-lime-600/12 text-lime-800 dark:border-lime-400/35 dark:bg-lime-500/15 dark:text-lime-300';
  }
  return 'border-emerald-700/35 bg-emerald-600/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300';
}


function getGeologicalClassBadge(mountainType?: string): {
  label: string;
  tone: string;
} | null {
  if (!mountainType) return null;
  const s = mountainType.toLowerCase();
  if (s.includes('volcan') || s.includes('basalt') || s.includes('caldera')) {
    return {
      label: 'VOLCANIC',
      tone: 'border-rose-700/35 bg-rose-700/12 text-rose-900 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
    };
  }
  if (s.includes('block') || s.includes('horst') || s.includes('fault') || s.includes('escarpment')) {
    return {
      label: 'BLOCK / FAULT',
      tone: 'border-violet-700/35 bg-violet-700/12 text-violet-900 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200',
    };
  }
  if (s.includes('residual') || s.includes('relict') || s.includes('old fold') || s.includes('monadnock') || s.includes('precambrian')) {
    return {
      label: 'OLD FOLD · RESIDUAL',
      tone: 'border-amber-700/35 bg-amber-700/12 text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
    };
  }
  if (s.includes('fold') || s.includes('himalay') || s.includes('alpine') || s.includes('purvanchal')) {
    return {
      label: 'YOUNG FOLD',
      tone: 'border-emerald-700/35 bg-emerald-700/12 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    };
  }
  return null;
}

function getPortClassBadge(resourceType?: string): string | null {
  if (!resourceType) return null;
  const s = resourceType.toLowerCase();
  if (s.includes('riverine')) return 'RIVERINE PORT';
  if (s.includes('tidal')) return 'TIDAL PORT';
  if (s.includes('transshipment')) return 'DEEPWATER TRANSSHIPMENT';
  if (s.includes('artificial')) return 'ARTIFICIAL PORT';
  if (s.includes('natural')) return 'NATURAL HARBOUR';
  if (s.includes('private') || s.includes('non-major')) return 'PRIVATE / NON-MAJOR';
  return null;
}

function findCatalogLocationByName(
  rawName: string,
  allLocations: MapLocationWithQuestions[],
  excludeId?: string
): MapLocationWithQuestions | null {
  const q = rawName.trim().toLowerCase();
  if (!q || allLocations.length === 0) return null;

  let best: MapLocationWithQuestions | null = null;
  let bestScore = 0;

  for (const loc of allLocations) {
    if (excludeId && loc.id === excludeId) continue;
    const stripped = loc.name.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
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
}

export default function LocationDetailDrawer({
  location,
  allLocations = [],
  linkedRivers = [],
  linkedRiversHighlighted = true,
  onToggleHighlightLinkedRivers,
  xrayStates = [],
  linkedMountains = [],
  stateXRayEnabled = true,
  onToggleStateXRay,
  onHoverXRayState,
  onJumpToLocation,
  isLocked = false,
  onClose,
  onFocusOnMap,
  onLaunchQuestions,
  onRequestUpgrade,
}: LocationDetailDrawerProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const mnemonics = useMemo(
    () => (location ? getMnemonicsForLocation(location) : []),
    [location]
  );

  const linkedConcepts = useMemo(() => {
    if (!location) return [];
    const locMeta = location.metadata ?? {};
    const summaryParts = [
      locMeta.tooltip_hook ?? '',
      locMeta.origin ?? '',
      locMeta.mouth ?? '',
      locMeta.mountain_type ?? '',
      locMeta.lake_type ?? '',
      locMeta.biome ?? '',
      locMeta.resource_type ?? '',
      locMeta.strategic_importance ?? '',
      locMeta.why_in_news ?? '',
    ].filter(Boolean);
    return getConceptsForMapLocation({
      name: location.name,
      category: location.category,
      subcategory: location.sub_category,
      subject_pillar: location.subject_pillar,
      summary: summaryParts.join(' '),
      facts: location.quick_facts,
      state: location.state_or_country ?? undefined,
    });
  }, [location]);

  if (!location) return null;

  const yieldTier = getLocationYieldTier(location);
  const yieldMeta = YIELD_TIER_META[yieldTier];
  const examAngle = getLocationExamAngle(location);
  const pillarMeta = SUBJECT_PILLAR_META[location.subject_pillar];
  const subCatMeta = getSubCategoryMeta(location.sub_category, location.region);
  const meta = location.metadata ?? {};
  const facts =
    isHi && location.quick_facts_hi && location.quick_facts_hi.length > 0
      ? location.quick_facts_hi
      : location.quick_facts;
  const totalLinked = Math.max(
    location.linked_questions.length,
    location.question_ids.length
  );

  return (
    <>
      {/* Mobile subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
      />

      <aside
        aria-label={location.name}
        className="fixed inset-x-0 bottom-0 z-40 flex max-h-[78vh] flex-col rounded-t-2xl border-t border-[#DED5C3] bg-[#FBF8F1]/98 shadow-[0_-14px_45px_rgba(26,24,21,0.22)] backdrop-blur-xl transition-transform duration-200 dark:border-[#2E2A24] dark:bg-[#1D1B18]/98 lg:absolute lg:inset-x-auto lg:bottom-3 lg:right-3 lg:top-[64px] lg:z-[25] lg:max-h-none lg:w-[396px] lg:max-w-[calc(100%-24px)] lg:rounded-2xl lg:border lg:shadow-[0_14px_48px_rgba(26,24,21,0.18)]"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2 lg:hidden">
          <span className="h-1 w-11 rounded-full bg-[#DED5C3] dark:bg-[#3A352D]" />
        </div>

        {/* ============================================================== */}
        {/* Drawer Header                                                  */}
        {/* ============================================================== */}
        <div className="flex items-start justify-between gap-2 border-b border-[#DED5C3] p-4 dark:border-[#2E2A24]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${pillarMeta.badgeClass}`}
              >
                {isHi ? pillarMeta.label_hi : pillarMeta.label}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${subCatMeta.badgeClass}`}
              >
                {isHi ? subCatMeta.label_hi : subCatMeta.label}
              </span>
              {location.is_free_sample && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <Sparkles className="h-2.5 w-2.5" />
                  FREE
                </span>
              )}
              {isLocked && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                  <Lock className="h-2.5 w-2.5" />
                  PRO
                </span>
              )}
            </div>

            <h3
              className={`mt-2 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {pickLang(lang, location.name, location.name_hi)}
            </h3>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {location.name_hi && !isHi && (
                <span className="font-devanagari text-xs text-[#5C564C] dark:text-[#A39B8E]">
                  {location.name_hi}
                </span>
              )}
              {location.state_or_country && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
                  <MapPin className="h-2.5 w-2.5" />
                  {location.state_or_country}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ============================================================== */}
        {/* Scrollable Polymorphic Body                                    */}
        {/* ============================================================== */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* "Why UPSC Asks This" Priority & Exam Angle Trap Strip */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DED5C3]/90 bg-[#F6F1E7] px-2.5 py-2 dark:border-[#2E2A24] dark:bg-[#141311]">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-extrabold ${yieldMeta.badgeClass}`}
            >
              <span>{yieldMeta.emoji}</span>
              <span>
                {isHi
                  ? `${yieldMeta.labelHi} (${yieldMeta.shortLabel})`
                  : `${yieldMeta.label} (${yieldMeta.labelHi})`}
              </span>
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${examAngle.badgeClass}`}
            >
              {isHi ? examAngle.labelHi : examAngle.label}
            </span>
          </div>

          {/* State & Mountain Corridor X-Ray Card (Single-Feature Live Highlight!) */}
          {(xrayStates.length > 0 || linkedMountains.length > 0) && (
            <div className="space-y-2 rounded-xl border border-[#B91C1C]/30 bg-[#DC2626]/[0.06] p-2.5 dark:border-red-400/35 dark:bg-red-500/[0.08]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-red-300">
                  <ScanSearch className="h-3.5 w-3.5" />
                  {isHi
                    ? 'राज्य व पर्वत कॉरिडोर X-Ray'
                    : 'States & Ranges X-Ray'}
                </span>
                {onToggleStateXRay && (
                  <button
                    type="button"
                    onClick={onToggleStateXRay}
                    className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold transition ${
                      stateXRayEnabled
                        ? 'border-[#B91C1C] bg-[#B91C1C] text-white dark:border-red-400 dark:bg-red-500 dark:text-white'
                        : 'border-[#B91C1C]/35 bg-[#FBF8F1] text-[#991B1B] hover:bg-[#DC2626]/10 dark:border-red-400/40 dark:bg-[#141311] dark:text-red-300'
                    }`}
                  >
                    {stateXRayEnabled
                      ? isHi
                        ? '● X-Ray चालू'
                        : '● Highlight States & Ranges'
                      : isHi
                        ? 'राज्य व पर्वत हाइलाइट करें'
                        : 'Highlight States & Ranges'}
                  </button>
                )}
              </div>

              {xrayStates.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {xrayStates.map((st) => (
                    <span
                      key={st}
                      onMouseEnter={() => onHoverXRayState?.(st)}
                      onMouseLeave={() => onHoverXRayState?.(null)}
                      className="cursor-default rounded-md border border-[#DC2626]/35 bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#991B1B] transition hover:bg-[#DC2626] hover:text-white dark:border-red-400/35 dark:bg-[#141311] dark:text-red-200"
                    >
                      {st}
                    </span>
                  ))}
                </div>
              )}

              {linkedMountains.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-[#DC2626]/15 pt-1.5 dark:border-red-400/20">
                  {linkedMountains.map((mLoc) => (
                    <button
                      key={mLoc.id}
                      type="button"
                      onClick={() => onJumpToLocation?.(mLoc)}
                      title={`Inspect ${mLoc.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#B45309]/35 bg-[#FBF8F1] px-2 py-0.5 text-[10.5px] font-semibold text-[#9A3412] transition hover:bg-[#B45309] hover:text-[#FBF8F1] dark:border-[#D99B43]/35 dark:bg-[#141311] dark:text-[#FDE68A]"
                    >
                      <span>⛰</span>
                      <span>
                        {pickLang(lang, mLoc.name, mLoc.name_hi)
                          .replace(/\s*\([^)]*\)/g, '')
                          .trim()}
                      </span>
                      <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-75" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Live Cross-Feature Map Connection Pill (Illuminates Linked River on Map!) */}
          {linkedRivers.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-sky-600/30 bg-sky-600/[0.07] p-2.5 dark:border-sky-400/35 dark:bg-sky-500/[0.1]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                  <Waves className="h-3.5 w-3.5" />
                  {isHi
                    ? 'संबद्ध नदी मानचित्र लिंक'
                    : 'Live Linked River on Map'}
                </span>
                {onToggleHighlightLinkedRivers && (
                  <button
                    type="button"
                    onClick={onToggleHighlightLinkedRivers}
                    className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold transition ${
                      linkedRiversHighlighted
                        ? 'border-sky-700 bg-sky-700 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-[#0B1116]'
                        : 'border-sky-600/35 bg-[#FBF8F1] text-sky-800 hover:bg-sky-600/10 dark:border-sky-400/40 dark:bg-[#141311] dark:text-sky-300'
                    }`}
                  >
                    {linkedRiversHighlighted
                      ? isHi
                        ? '● मैप पर चमक रही है'
                        : '● Highlighted on Map'
                      : isHi
                        ? 'मैप पर हाइलाइट करें'
                        : 'Highlight River on Map'}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {linkedRivers.map((rLoc) => (
                  <button
                    key={rLoc.id}
                    type="button"
                    onClick={() => onJumpToLocation?.(rLoc)}
                    title={`Inspect ${rLoc.name} on map`}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-600/35 bg-[#FBF8F1] px-2 py-1 text-[11px] font-semibold text-sky-900 shadow-xs transition hover:border-sky-700 hover:bg-sky-700 hover:text-white dark:border-sky-400/35 dark:bg-[#141311] dark:text-sky-200 dark:hover:bg-sky-400 dark:hover:text-[#0B1116]"
                  >
                    <span>🌊</span>
                    <span>{pickLang(lang, rLoc.name, rLoc.name_hi)}</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Curated Warm Ochre Memory Trick / Mnemonic Card */}
          {!isLocked && mnemonics.length > 0 && (
            <div className="space-y-2">
              {mnemonics.slice(0, 2).map((mn) => (
                <div
                  key={mn.id}
                  className="rounded-xl border border-[#B45309]/40 bg-[#B45309]/[0.08] p-3 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/12"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#9A3412] dark:text-[#FBBF24]">
                      <Brain className="h-3.5 w-3.5" />
                      {isHi
                        ? 'मेमोरी ट्रिक / निमोनिक'
                        : 'Memory Trick / Mnemonic'}
                    </span>
                    <span className="rounded-md bg-[#B45309] px-2 py-0.5 font-mono text-[10.5px] font-extrabold tracking-wide text-[#FBF8F1] shadow-xs dark:bg-[#D99B43] dark:text-[#141311]">
                      {mn.code}
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                  >
                    {isHi ? mn.titleHi : mn.title}
                  </div>
                  <p className="mt-1 rounded-lg border border-[#B45309]/20 bg-[#FBF8F1]/90 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold leading-relaxed text-[#78350F] dark:border-[#D99B43]/25 dark:bg-[#141311]/90 dark:text-[#FDE68A]">
                    {mn.expansion}
                  </p>
                  <p
                    className={`mt-1.5 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#D5CEC2] ${langFont}`}
                  >
                    <span className="font-mono text-[9.5px] font-bold uppercase text-[#B45309] dark:text-[#D99B43]">
                      {isHi ? 'परीक्षा ट्रैप: ' : 'Exam Trap: '}
                    </span>
                    {isHi && mn.examTrapHi ? mn.examTrapHi : mn.examTrap}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* UPSC PYQ Year Badges */}
          {location.pyq_years.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                <Flame className="h-3.5 w-3.5" />
                {isHi ? 'UPSC PYQ में पूछा गया' : 'UPSC PYQ Hotspot Years'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {location.pyq_years.map((yr) => (
                  <span
                    key={yr}
                    className="rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#B45309] tabular-nums dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]"
                  >
                    UPSC {yr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* POLYMORPHIC PILLAR CARD (Unlocked OR Preview Teaser)         */}
          {/* ------------------------------------------------------------ */}
          {!isLocked && (
            <>
              {/* 1. ENVIRONMENT & ECOLOGY CARD */}
              {location.subject_pillar === 'environment' &&
                ((meta.flagship_species && meta.flagship_species.length > 0) ||
                  (meta.rivers_passing && meta.rivers_passing.length > 0) ||
                  meta.biome) && (
                  <div className="space-y-3 rounded-xl border border-emerald-700/25 bg-emerald-700/[0.06] p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        <Leaf className="h-3.5 w-3.5" />
                        {isHi ? 'पारिस्थितिकी व प्रजातियाँ' : 'Ecology & Species Card'}
                      </span>
                      {meta.biome && (
                        <span className="rounded bg-emerald-700/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                          {meta.biome}
                        </span>
                      )}
                    </div>

                    {meta.flagship_species && meta.flagship_species.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Flagship Species & IUCN Status
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.flagship_species.map((sp) => (
                            <span
                              key={`${sp.name}-${sp.iucn}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2 py-1 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                            >
                              <span>{sp.name}</span>
                              <span
                                className={`rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${getIucnBadgeClass(
                                  sp.iucn
                                )}`}
                              >
                                {sp.iucn}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {meta.rivers_passing && meta.rivers_passing.length > 0 && (
                      <div>
                        <div className="mb-1.5 flex items-center gap-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          <Waves className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                          Rivers Passing Through
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.rivers_passing.map((r) => (
                            <span
                              key={r}
                              className="rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* 2. HISTORY & ART/CULTURE CARD */}
              {location.subject_pillar === 'history_culture' &&
                (location.era_or_period ||
                  meta.dynasty_or_ruler ||
                  meta.architectural_style ||
                  meta.associated_river ||
                  (meta.key_findings && meta.key_findings.length > 0)) && (
                  <div className="space-y-3 rounded-xl border border-amber-700/25 bg-amber-700/[0.06] p-3.5 dark:border-amber-400/25 dark:bg-amber-500/[0.08]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        <Landmark className="h-3.5 w-3.5" />
                        {location.era_or_period ??
                          (isHi ? 'ऐतिहासिक धरोहर' : 'Historical & Cultural Dossier')}
                      </span>
                      {meta.unesco_year && (
                        <span className="rounded bg-violet-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-violet-700 dark:bg-violet-400/20 dark:text-violet-300">
                          UNESCO {meta.unesco_year}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {meta.dynasty_or_ruler && (
                        <span className="rounded-md border border-amber-700/30 bg-[#FBF8F1] px-2 py-0.5 text-[11px] font-semibold text-[#1A1815] dark:border-amber-400/30 dark:bg-[#141311] dark:text-[#F3EFE6]">
                          Dynasty: {meta.dynasty_or_ruler}
                        </span>
                      )}
                      {meta.architectural_style && (
                        <span className="rounded-md border border-violet-600/30 bg-violet-600/10 px-2 py-0.5 text-[11px] font-semibold text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/15 dark:text-violet-300">
                          {meta.architectural_style}
                        </span>
                      )}
                      {meta.associated_river && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300">
                          <Waves className="h-3 w-3" />
                          {meta.associated_river}
                        </span>
                      )}
                    </div>

                    {meta.key_findings && meta.key_findings.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Archaeological Findings / Cultural Significance
                        </div>
                        <ul className="space-y-1.5">
                          {meta.key_findings.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3]"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

              {/* 3. GEOGRAPHY CARD (Rivers Flow / Tributaries / Ranges / Lakes / Dams / Straits) */}
              {location.subject_pillar === 'geography' &&
                (meta.origin ||
                  meta.mouth ||
                  meta.highest_peak ||
                  meta.lake_type ||
                  meta.salinity ||
                  meta.river_or_coast ||
                  meta.strategic_importance ||
                  (meta.left_tributaries && meta.left_tributaries.length > 0) ||
                  (meta.right_tributaries && meta.right_tributaries.length > 0) ||
                  (meta.bordering && meta.bordering.length > 0)) && (
                  <div className="space-y-3 rounded-xl border border-sky-700/25 bg-sky-700/[0.06] p-3.5 dark:border-sky-400/25 dark:bg-sky-500/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                        {location.sub_category === 'rivers' ? (
                          <Waves className="h-3.5 w-3.5" />
                        ) : (
                          <Mountain className="h-3.5 w-3.5" />
                        )}
                        {location.sub_category === 'rivers'
                          ? isHi
                            ? 'नदी प्रवाह एवं सहायक नदियाँ'
                            : 'River Course & Tributaries'
                          : isHi
                            ? 'भौगोलिक प्रोफ़ाइल'
                            : 'Geographic Profile'}
                      </span>
                      {meta.length_km && (
                        <span className="rounded bg-sky-600/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800 dark:bg-sky-400/15 dark:text-sky-200">
                          ~{meta.length_km.toLocaleString()} km
                        </span>
                      )}
                    </div>

                    {/* Parent River / Elevation / Mountain Type Pills */}
                    {(meta.parent_river || meta.elevation_m || meta.mountain_type) && (
                      <div className="flex flex-wrap gap-1.5">
                        {meta.parent_river && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-200">
                            <Waves className="h-3 w-3" />
                            {isHi
                              ? `सहायक नदी: ${meta.parent_river}`
                              : `Tributary of ${meta.parent_river}`}
                          </span>
                        )}
                        {typeof meta.elevation_m === 'number' && (
                          <span className="rounded-md border border-indigo-600/30 bg-indigo-600/10 px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-400/15 dark:text-indigo-200">
                            ▲ {meta.elevation_m.toLocaleString('en-IN')} m
                          </span>
                        )}
                        {meta.mountain_type && (() => {
                          const geoBadge = getGeologicalClassBadge(meta.mountain_type);
                          return (
                            <>
                              {geoBadge && (
                                <span className={`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold tracking-wider ${geoBadge.tone}`}>
                                  {geoBadge.label}
                                </span>
                              )}
                              <span className="rounded-md border border-amber-700/30 bg-amber-700/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200">
                                {meta.mountain_type}
                              </span>
                            </>
                          );
                        })()}
                      </div>
                    )}

                    {/* Origin -> Mouth Flow Pill */}
                    {(meta.origin || meta.mouth) && (
                      <div className="flex flex-col gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] p-2.5 text-[11px] dark:border-[#2E2A24] dark:bg-[#141311]">
                        {meta.origin && (
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                              Origin
                            </span>
                            <span className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                              {meta.origin}
                            </span>
                          </div>
                        )}
                        {meta.origin && meta.mouth && (
                          <div className="pl-3 text-[#5C564C] dark:text-[#A39B8E]">
                            <ArrowRight className="h-3 w-3 rotate-90" />
                          </div>
                        )}
                        {meta.mouth && (
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 rounded bg-sky-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-sky-700 dark:bg-sky-400/20 dark:text-sky-300">
                              Mouth
                            </span>
                            <span className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                              {meta.mouth}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline SVG Left-vs-Right Bank River Flow Schematic + Clickable Tributary Chips */}
                    {((meta.left_tributaries && meta.left_tributaries.length > 0) ||
                      (meta.right_tributaries &&
                        meta.right_tributaries.length > 0)) && (
                      <RiverTributarySchematic
                        riverName={location.name}
                        origin={meta.origin}
                        mouth={meta.mouth}
                        leftTributaries={meta.left_tributaries ?? []}
                        rightTributaries={meta.right_tributaries ?? []}
                        allLocations={allLocations}
                        currentLocationId={location.id}
                        onJumpToLocation={onJumpToLocation}
                        isHi={isHi}
                      />
                    )}

                    {/* Lake Type & Salinity Pills */}
                    {(meta.lake_type || meta.salinity) && (
                      <div className="flex flex-wrap gap-1.5">
                        {meta.lake_type && (
                          <span className="rounded-md border border-cyan-600/30 bg-cyan-600/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300">
                            {meta.lake_type}
                          </span>
                        )}
                        {meta.salinity && (
                          <span className="rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300">
                            {meta.salinity}
                          </span>
                        )}
                      </div>
                    )}

                    {/* River / Coast Tag for Dams, Coasts & Glaciers */}
                    {meta.river_or_coast && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-2 text-[11px] dark:border-[#2E2A24] dark:bg-[#141311]">
                        <Waves className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                        <span className="font-mono text-[9px] font-bold uppercase text-sky-800 dark:text-sky-300">
                          River / Basin
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.river_or_coast}
                        </span>
                      </div>
                    )}

                    {/* Highest Peak */}
                    {meta.highest_peak && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-2 text-[11px] dark:border-[#2E2A24] dark:bg-[#141311]">
                        <span className="font-mono text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                          Peak
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.highest_peak}
                        </span>
                      </div>
                    )}

                    {/* Strategic Importance (Dams / Coasts / Gulfs) */}
                    {meta.strategic_importance && (
                      <div className="rounded-lg border border-sky-700/20 bg-[#FBF8F1]/90 p-2.5 text-[11px] leading-relaxed text-[#5C564C] dark:border-sky-400/20 dark:bg-[#141311]/90 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                          Key Significance:{' '}
                        </span>
                        {meta.strategic_importance}
                      </div>
                    )}

                    {/* Bordering / Connected Regions */}
                    {meta.bordering && meta.bordering.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Bordering / Key Links
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.bordering.map((b) => (
                            <span
                              key={b}
                              className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* 3B. HUMAN & ECONOMIC / RESOURCE GEOGRAPHY CARD */}
              {location.subject_pillar === 'human_economic' &&
                (meta.resource_type ||
                  meta.mineral_or_crop ||
                  meta.state_or_basin ||
                  meta.river_or_coast ||
                  meta.tribe_status ||
                  meta.strategic_importance) && (
                  <div className="space-y-3 rounded-xl border border-[#78350F]/25 bg-[#78350F]/[0.06] p-3.5 dark:border-[#D99B43]/30 dark:bg-[#D99B43]/[0.08]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#78350F] dark:text-[#FBBF24]">
                        {meta.tribe_status ? (
                          <Users className="h-3.5 w-3.5" />
                        ) : location.sub_category === 'ports_waterways' ? (
                          <Anchor className="h-3.5 w-3.5" />
                        ) : (
                          <Factory className="h-3.5 w-3.5" />
                        )}
                        {meta.resource_type ??
                          (isHi
                            ? 'मानव व आर्थिक भूगोल कार्ड'
                            : 'Human & Economic Dossier')}
                      </span>

                      {meta.feature_type === 'port' &&
                        getPortClassBadge(meta.resource_type) && (
                          <span className="rounded-md border border-sky-700/35 bg-sky-700/12 px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200">
                            {getPortClassBadge(meta.resource_type)}
                          </span>
                        )}

                      {meta.tribe_status && (
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase ${
                            meta.tribe_status.toUpperCase().includes('PVTG')
                              ? 'border-[#9A3412]/45 bg-[#9A3412]/15 text-[#9A3412] dark:border-orange-400/45 dark:bg-orange-500/20 dark:text-orange-300'
                              : 'border-amber-700/35 bg-amber-700/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300'
                          }`}
                        >
                          {meta.tribe_status}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {meta.mineral_or_crop && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {meta.feature_type === 'port'
                              ? isHi
                                ? 'कार्गो व पृष्ठप्रदेश'
                                : 'Cargo & Hinterland'
                              : meta.feature_type === 'corridor'
                                ? isHi
                                  ? 'व्यापार व उद्देश्य'
                                  : 'Trade & Purpose'
                                : meta.feature_type === 'waterway'
                                  ? isHi
                                    ? 'प्रमुख कार्गो'
                                    : 'Key Cargo'
                                  : isHi
                                    ? 'खनिज / संसाधन'
                                    : 'Mineral / Resource'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.mineral_or_crop}
                          </div>
                        </div>
                      )}

                      {meta.state_or_basin && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {meta.feature_type === 'corridor'
                              ? isHi
                                ? 'मार्ग व प्रमुख पड़ाव'
                                : 'Route & Key Stops'
                              : meta.feature_type === 'port'
                                ? isHi
                                  ? 'तट व स्थिति'
                                  : 'Coast & Position'
                                : isHi
                                  ? 'राज्य / बेसिन'
                                  : 'State / Basin'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.state_or_basin}
                          </div>
                        </div>
                      )}
                    </div>

                    {meta.river_or_coast && (
                      <div className="flex items-center gap-2 rounded-lg border border-sky-700/25 bg-sky-700/[0.06] px-2.5 py-2 text-[11px] dark:border-sky-400/25 dark:bg-sky-400/10">
                        <Waves className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                          {meta.feature_type === 'port'
                            ? isHi
                              ? 'तट / जल निकाय:'
                              : 'Coast / Waterbody:'
                            : isHi
                              ? 'नदी / तट:'
                              : 'River / Coast:'}
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.river_or_coast}
                        </span>
                      </div>
                    )}

                    {meta.strategic_importance && (
                      <div className="rounded-lg border border-[#78350F]/20 bg-[#FBF8F1]/90 p-2.5 text-[11.5px] leading-relaxed text-[#5C564C] dark:border-[#D99B43]/25 dark:bg-[#141311]/90 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#78350F] dark:text-[#FBBF24]">
                          {meta.feature_type === 'port' || meta.feature_type === 'corridor'
                            ? isHi
                              ? 'कनेक्टिविटी व रणनीतिक महत्व: '
                              : 'Connectivity & Strategic Role: '
                            : isHi
                              ? 'रणनीतिक महत्व: '
                              : 'Strategic Importance: '}
                        </span>
                        {meta.strategic_importance}
                      </div>
                    )}
                  </div>
                )}

              {/* 4. PLACES IN NEWS (CURRENT AFFAIRS) CARD */}
              {location.subject_pillar === 'current_affairs' &&
                (meta.why_in_news || meta.strategic_significance) && (
                  <div className="space-y-2.5 rounded-xl border border-rose-600/30 bg-rose-600/[0.07] p-3.5 dark:border-rose-400/35 dark:bg-rose-500/[0.1]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        <Newspaper className="h-3.5 w-3.5" />
                        Why in News ({meta.year_tag ?? '2025–26'})
                      </span>
                    </div>
                    {meta.why_in_news && (
                      <p className="text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
                        {meta.why_in_news}
                      </p>
                    )}
                    {meta.strategic_significance && (
                      <div className="rounded-lg border border-rose-600/20 bg-[#FBF8F1]/85 p-2.5 text-[11px] leading-relaxed text-[#5C564C] dark:border-rose-400/20 dark:bg-[#141311]/85 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                          Strategic Significance:{' '}
                        </span>
                        {meta.strategic_significance}
                      </div>
                    )}
                  </div>
                )}
            </>
          )}

          {/* UPSC Visual Map Theory & Plain-Intuition Definitions */}
          {linkedConcepts.length > 0 && (
            <InlineConceptChips
              key={location.id}
              concepts={linkedConcepts}
              heading={
                isHi
                  ? 'UPSC दृश्य सिद्धांत व सरल शब्दावली'
                  : 'UPSC Visual Theory & Terms'
              }
              onSelectLocationName={
                onJumpToLocation && allLocations.length > 0
                  ? (exampleName) => {
                      const matched = findCatalogLocationByName(
                        exampleName,
                        allLocations,
                        location.id
                      );
                      if (matched) onJumpToLocation(matched);
                    }
                  : undefined
              }
              hasLocationMatch={
                onJumpToLocation && allLocations.length > 0
                  ? (exampleName) =>
                      Boolean(
                        findCatalogLocationByName(
                          exampleName,
                          allLocations,
                          location.id
                        )
                      )
                  : undefined
              }
            />
          )}

          {/* High-Yield Quick Facts */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              <BookOpen className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {isHi ? 'हाई-यील्ड परीक्षा तथ्य' : 'High-Yield Exam Quick Facts'}
            </div>

            {isLocked ? (
              <div className="space-y-2.5">
                {facts[0] && (
                  <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]">
                    {facts[0]}
                  </div>
                )}
                <div className="rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    <Lock className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                    {isHi
                      ? 'पूर्ण UPSC एटलस अनलॉक करें'
                      : 'Unlock Full Multi-Subject UPSC Atlas'}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
                    {isHi
                      ? `इस स्थान के सभी ${facts.length} तथ्य, संरचित परीक्षा कार्ड और ${totalLinked} संबद्ध PYQ/मॉक प्रश्न Pro पास के साथ अनलॉक करें।`
                      : `Unlock structured exam cards, all ${facts.length} high-yield facts, ${totalLinked} linked PYQ/Mock drill${totalLinked === 1 ? '' : 's'}, and Active Recall Pin-Drop Quiz mode.`}
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {facts.map((fact, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] p-2.5 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#14532D]/12 font-mono text-[10px] font-bold text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                      {idx + 1}
                    </span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* Action Footer: Focus on Map + Solve Linked PYQs & Mocks        */}
        {/* ============================================================== */}
        <div className="flex flex-col gap-2 border-t border-[#DED5C3] p-3.5 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFocusOnMap(location)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/40 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/50 dark:hover:text-[#6EE7B7]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{isHi ? 'मैप पर फ़ोकस' : 'Focus on Map'}</span>
            </button>

            {isLocked ? (
              <button
                type="button"
                onClick={() => onRequestUpgrade?.(location)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="truncate">
                  {isHi
                    ? `अनलॉक करें (${totalLinked} प्रश्न)`
                    : `Unlock (${totalLinked} Qs)`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={location.linked_questions.length === 0}
                onClick={() => onLaunchQuestions(location)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="truncate">
                  {location.linked_questions.length > 0
                    ? isHi
                      ? `PYQs व मॉक्स (${location.linked_questions.length})`
                      : `Solve Linked PYQs & Mocks (${location.linked_questions.length})`
                    : isHi
                      ? 'जल्द ही प्रश्न जुड़ेंगे'
                      : 'Questions Coming Soon'}
                </span>
              </button>
            )}
          </div>
          {meta.video_youtube_id && (
            <div className="flex items-center justify-between rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7] px-2.5 py-1.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3 w-3" />
                Video Explainer Linked
              </span>
              <span>#{meta.video_youtube_id}</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
