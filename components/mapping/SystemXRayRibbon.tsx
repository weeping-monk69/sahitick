'use client';

import React from 'react';
import {
  Layers,
  MapPin,
  Mountain,
  ScanSearch,
  X,
  Zap,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  INDIAN_STATE_ABBR,
  type AtlasSystemSpec,
} from '@/lib/atlasSystems';
import type { MapLocationWithQuestions } from '@/types/mapping';

export interface SystemXRayRibbonProps {
  system: AtlasSystemSpec;
  activeStates: string[];
  basinScope: 'main' | 'full';
  onBasinScopeChange: (scope: 'main' | 'full') => void;
  mountains: MapLocationWithQuestions[];
  showBasinExtras: boolean;
  basinExtrasCount: number;
  onToggleBasinExtras: () => void;
  hoveredStateName: string | null;
  onHoverState: (stateName: string | null) => void;
  onFocusMountain: (loc: MapLocationWithQuestions) => void;
  onLaunchSystemRecall: () => void;
  onExitIsolation: () => void;
}

export default function SystemXRayRibbon({
  system,
  activeStates,
  basinScope,
  onBasinScopeChange,
  mountains,
  showBasinExtras,
  basinExtrasCount,
  onToggleBasinExtras,
  hoveredStateName,
  onHoverState,
  onFocusMountain,
  onLaunchSystemRecall,
  onExitIsolation,
}: SystemXRayRibbonProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const hasExtendedScope = Boolean(
    system.extendedStates && system.extendedStates.length > system.mainStates.length
  );

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#B91C1C]/35 bg-[#FBF8F1]/96 shadow-[0_18px_52px_rgba(26,24,21,0.22)] backdrop-blur-xl dark:border-red-400/35 dark:bg-[#1D1B18]/96">
      {/* Slim Crimson-to-Amber X-Ray Accent Rail */}
      <div className="h-1 w-full bg-gradient-to-r from-[#B91C1C] via-[#D97706] to-[#14532D]" />

      <div className="space-y-2.5 p-3 sm:p-3.5">
        {/* Top Header Row: Title + Basin Scope Toggle + Actions + Exit */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B91C1C]/35 bg-[#DC2626]/10 px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase tracking-wider text-[#B91C1C] dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-300">
              <ScanSearch className="h-3 w-3" />
              {isHi ? 'सिस्टम X-Ray' : 'System X-Ray'}
            </span>

            <h3
              className={`truncate font-serif text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[15px] ${langFont}`}
            >
              {isHi ? system.nameHi : system.name}
            </h3>
            {!isHi && (
              <span className="hidden font-devanagari text-xs text-[#5C564C] dark:text-[#A39B8E] sm:inline">
                {system.nameHi}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasExtendedScope && (
              <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                <button
                  type="button"
                  onClick={() => onBasinScopeChange('main')}
                  className={`rounded-md px-2 py-0.5 font-mono text-[9.5px] font-bold transition ${
                    basinScope === 'main'
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]'
                  }`}
                >
                  {system.mainScopeLabel ?? `Main (${system.mainStates.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => onBasinScopeChange('full')}
                  className={`rounded-md px-2 py-0.5 font-mono text-[9.5px] font-bold transition ${
                    basinScope === 'full'
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]'
                  }`}
                >
                  {system.extendedScopeLabel ??
                    `Full (${system.extendedStates?.length ?? 0})`}
                </button>
              </div>
            )}

            {basinExtrasCount > 0 && (
              <button
                type="button"
                onClick={onToggleBasinExtras}
                aria-pressed={showBasinExtras}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold transition ${
                  showBasinExtras
                    ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                    : 'border-[#DED5C3] bg-[#F6F1E7] text-[#1A1815] hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]'
                }`}
              >
                <Layers className="h-3 w-3 shrink-0" />
                <span>
                  {showBasinExtras
                    ? isHi
                      ? `बांध व पार्क चालू (${basinExtrasCount})`
                      : `Dams & Parks On (${basinExtrasCount})`
                    : isHi
                      ? `बांध व पार्क दिखाएँ (${basinExtrasCount})`
                      : `Show Dams & Parks (${basinExtrasCount})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onLaunchSystemRecall}
              className="inline-flex items-center gap-1 rounded-lg bg-[#D97706] px-2.5 py-1 text-[10.5px] font-semibold text-[#FBF8F1] shadow-xs transition hover:bg-[#B45309] dark:bg-[#D99B43] dark:text-[#141311]"
            >
              <Zap className="h-3 w-3" />
              <span>
                {isHi ? 'इस सिस्टम का रिकॉल' : 'Quick Recall This System'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExitIsolation}
              aria-label="Exit System X-Ray Isolation"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[10px] font-semibold text-[#5C564C] transition hover:border-[#B91C1C]/45 hover:text-[#B91C1C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-red-300"
            >
              <X className="h-3 w-3" />
              <span className="hidden sm:inline">
                {isHi ? 'बंद करें' : 'Exit Isolation'}
              </span>
            </button>
          </div>
        </div>

        {/* Row 2: States Traversed (Hover pulses exact GeoJSON polygon!) + Mountains/Plateaus Crossed */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          {/* Crimson States Badge Strip */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-red-300">
              <MapPin className="h-3 w-3" />
              {isHi ? `राज्य (${activeStates.length}):` : `States (${activeStates.length}):`}
            </span>
            {activeStates.map((st) => {
              const isHovered = hoveredStateName === st;
              const abbr = INDIAN_STATE_ABBR[st];
              return (
                <button
                  key={st}
                  type="button"
                  onMouseEnter={() => onHoverState(st)}
                  onMouseLeave={() => onHoverState(null)}
                  onFocus={() => onHoverState(st)}
                  onBlur={() => onHoverState(null)}
                  title={`Hover to pulse ${st} on the map`}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                    isHovered
                      ? 'border-[#991B1B] bg-[#DC2626] text-white shadow-xs'
                      : 'border-[#DC2626]/35 bg-[#DC2626]/10 text-[#991B1B] hover:bg-[#DC2626]/20 dark:border-red-400/35 dark:bg-red-500/15 dark:text-red-200'
                  }`}
                >
                  {st}
                  {abbr ? (
                    <span className="ml-1 opacity-65">({abbr})</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Mountains / Plateaus Strip + 1-Line Exam Takeaway */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/75 pt-2 dark:border-[#2E2A24]">
          {mountains.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
                <Mountain className="h-3 w-3" />
                {isHi ? 'पर्वत / पठार:' : 'Ranges & Plateaus:'}
              </span>
              {mountains.slice(0, 7).map((mLoc) => (
                <button
                  key={mLoc.id}
                  type="button"
                  onClick={() => onFocusMountain(mLoc)}
                  className="rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#9A3412] transition hover:bg-[#B45309] hover:text-[#FBF8F1] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#FDE68A]"
                >
                  {pickLang(lang, mLoc.name, mLoc.name_hi)
                    .replace(/\s*\([^)]*\)/g, '')
                    .trim()}
                </button>
              ))}
            </div>
          )}

          <p
            className={`text-[11px] font-medium text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
          >
            {isHi ? system.xrayNoteHi : system.xrayNote}
          </p>
        </div>
      </div>
    </div>
  );
}
