'use client';

import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Globe2,
  Info,
  Lock,
  Map as MapIcon,
  Pause,
  Play,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getLocationYieldTier,
  YIELD_TIER_META,
} from '@/lib/atlasMnemonics';
import {
  ATLAS_STORY_TOURS,
  type AtlasStoryTour,
  type ResolvedAtlasTourStop,
} from '@/lib/atlasTours';
import type { MapLocationWithQuestions } from '@/types/mapping';

// ============================================================================
// 1. Guided Story Tour Picker Modal (12 Curated UPSC Prelims Story Tours)
// ============================================================================

export interface GuidedTourPickerModalProps {
  open: boolean;
  onClose: () => void;
  userIsPro: boolean;
  activeTourId: string | null;
  onSelectTour: (tour: AtlasStoryTour) => void;
}

export function GuidedTourPickerModal({
  open,
  onClose,
  userIsPro,
  activeTourId,
  onSelectTour,
}: GuidedTourPickerModalProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const indiaTours = ATLAS_STORY_TOURS.filter((t) => t.group === 'india');
  const worldTours = ATLAS_STORY_TOURS.filter((t) => t.group === 'world');

  const renderTourCard = (tour: AtlasStoryTour, idx: number) => {
    const unlocked = tour.isFree || userIsPro;
    const isRunning = activeTourId === tour.id;

    return (
      <button
        key={tour.id}
        type="button"
        onClick={() => onSelectTour(tour)}
        className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
          isRunning
            ? 'border-[#D97706] bg-[#D97706]/10 shadow-md dark:border-[#D99B43] dark:bg-[#D99B43]/15'
            : 'border-[#DED5C3] bg-[#FBF8F1] hover:border-[#14532D]/55 hover:shadow-md dark:border-[#2E2A24] dark:bg-[#141311] dark:hover:border-[#34A876]/55'
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#14532D]/12 text-[9.5px] font-extrabold text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]">
                {idx + 1}
              </span>
              {tour.stops.length} {isHi ? 'पड़ाव' : 'Stops'} · ~
              {tour.estimatedMinutes}m
            </span>

            {tour.isFree ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#14532D]/35 bg-[#14532D]/12 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                <Sparkles className="h-2.5 w-2.5" />
                FREE
              </span>
            ) : unlocked ? (
              <span className="rounded-full border border-[#B45309]/30 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                {tour.badge}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                <Lock className="h-2.5 w-2.5" />
                PRO
              </span>
            )}
          </div>

          <h4
            className={`mt-2 font-serif text-sm font-semibold leading-snug text-[#1A1815] transition group-hover:text-[#14532D] dark:text-[#F3EFE6] dark:group-hover:text-[#6EE7B7] ${langFont}`}
          >
            {isHi ? tour.titleHi : tour.title}
          </h4>
          {!isHi && (
            <div className="mt-0.5 font-devanagari text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
              {tour.titleHi}
            </div>
          )}
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
            {tour.subtitle}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#DED5C3]/75 pt-2.5 dark:border-[#2E2A24]">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#5C564C] dark:text-[#A39B8E]">
            <Clock className="h-3 w-3" />
            {isHi ? '3-मिनट स्टोरी टूर' : '3-Min Visual Story'}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition ${
              unlocked
                ? 'bg-[#14532D] text-[#FBF8F1] group-hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]'
                : 'bg-[#B45309]/15 text-[#B45309] dark:bg-[#D99B43]/20 dark:text-[#D99B43]'
            }`}
          >
            {unlocked ? (
              <>
                <Play className="h-2.5 w-2.5 fill-current" />
                {isRunning
                  ? isHi
                    ? 'जारी'
                    : 'Playing'
                  : isHi
                    ? 'शुरू करें'
                    : 'Start Tour'}
              </>
            ) : (
              <>
                <Lock className="h-2.5 w-2.5" />
                {isHi ? 'अनलॉक' : 'Unlock'}
              </>
            )}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guided UPSC Map Story Tours"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#1A1815]/55 backdrop-blur-sm"
      />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#DED5C3] bg-[#F6F1E7] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#DED5C3] bg-[#FBF8F1] px-5 py-4 dark:border-[#2E2A24] dark:bg-[#141311]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
              <Compass className="h-3 w-3" />
              {isHi
                ? '12 गाइडेड एनिमेटेड स्टोरी टूर'
                : '12 GUIDED ANIMATED STORY TOURS'}
            </div>
            <h2
              className={`mt-1.5 font-serif text-lg font-semibold tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${langFont}`}
            >
              {isHi
                ? '45 मिनट का मैप लेक्चर — अब 3 मिनट के इंटरैक्टिव टूर में'
                : 'Master High-Yield UPSC Map Systems in 3 Minutes'}
            </h2>
            <p className="mt-0.5 text-xs text-[#5C564C] dark:text-[#A39B8E]">
              {isHi
                ? 'कैमरा हर पड़ाव पर अपने-आप उड़ता है, ज़रूरी ट्रैप हाइलाइट होते हैं और अंत में तुरंत रिकॉल टेस्ट मिलता है।'
                : 'Smooth cinematic fly-throughs with Concept Hooks, "Must-Memorize" exam traps & instant Recall test at the end.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tours menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Section A: India Atlas Story Tours */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
              <MapIcon className="h-3.5 w-3.5" />
              {isHi
                ? `भारत एटलस स्टोरी टूर (${indiaTours.length})`
                : `India Atlas Story Tours (${indiaTours.length})`}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {indiaTours.map((tour, idx) => renderTourCard(tour, idx))}
            </div>
          </div>

          {/* Section B: World Geography & 2025–26 Places in News Tours */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
              <Globe2 className="h-3.5 w-3.5" />
              {isHi
                ? `विश्व भूगोल व चर्चा में स्थान (${worldTours.length})`
                : `World Atlas & 2025–26 Places in News (${worldTours.length})`}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {worldTours.map((tour, idx) =>
                renderTourCard(tour, indiaTours.length + idx)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Floating Bottom Editorial Guided Tour Player Bar
// ============================================================================

export interface GuidedTourPlayerProps {
  tour: AtlasStoryTour;
  stops: ResolvedAtlasTourStop[];
  currentIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onExitTour: () => void;
  onOpenTourPicker: () => void;
  onInspectLocation: (loc: MapLocationWithQuestions) => void;
  onTestTourRecall: (locations: MapLocationWithQuestions[], tourTitle: string) => void;
  shortcutsDisabled?: boolean;
}

export default function GuidedTourPlayer({
  tour,
  stops,
  currentIndex,
  onIndexChange,
  onExitTour,
  onOpenTourPicker,
  onInspectLocation,
  onTestTourRecall,
  shortcutsDisabled = false,
}: GuidedTourPlayerProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [autoPlay, setAutoPlay] = useState(false);

  const totalStops = stops.length;
  const safeIndex = Math.max(0, Math.min(currentIndex, Math.max(0, totalStops - 1)));
  const current = stops[safeIndex] ?? null;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex >= totalStops - 1;

  // Reset auto-play when tour switches or reaches the last stop
  useEffect(() => {
    setAutoPlay(false);
  }, [tour.id]);

  // 6-second cinematic Auto-Play timer
  useEffect(() => {
    if (!autoPlay || totalStops === 0) return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timerId = window.setTimeout(() => {
      onIndexChange(safeIndex + 1);
    }, 6000);
    return () => window.clearTimeout(timerId);
  }, [autoPlay, safeIndex, isLast, totalStops, onIndexChange]);

  // Keyboard navigation: Left/Right arrows, Space for Auto-Play, Escape to exit
  useEffect(() => {
    if (shortcutsDisabled || totalStops === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onExitTour();
        return;
      }
      if (e.key === 'ArrowRight' && !isLast) {
        e.preventDefault();
        onIndexChange(safeIndex + 1);
        return;
      }
      if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        onIndexChange(safeIndex - 1);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!isLast || autoPlay) {
          setAutoPlay((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsDisabled,
    totalStops,
    safeIndex,
    isFirst,
    isLast,
    autoPlay,
    onIndexChange,
    onExitTour,
  ]);

  if (!current || totalStops === 0) return null;

  const { stop, location } = current;
  const progressPct = Math.round(((safeIndex + 1) / totalStops) * 100);
  const yieldTier = getLocationYieldTier(location);
  const yieldMeta = YIELD_TIER_META[yieldTier];

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/97 shadow-[0_18px_55px_rgba(26,24,21,0.26)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/97">
      {/* Slim Warm-Gold Cinematic Progress Rail */}
      <div className="h-1.5 w-full bg-[#EDE6D6] dark:bg-[#26231E]">
        <div
          className="h-full bg-gradient-to-r from-[#14532D] via-[#D97706] to-[#B45309] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3.5 sm:p-4">
        {/* Top Control Row: Step Progress + Tour Name + Auto-Play + Switch + Exit */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/40 bg-[#D97706]/14 px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-[#B45309] tabular-nums dark:border-[#D99B43]/45 dark:bg-[#D99B43]/18 dark:text-[#FBBF24]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D97706]" />
              {isHi
                ? `पड़ाव ${safeIndex + 1} / ${totalStops}`
                : `Step ${safeIndex + 1} of ${totalStops}`}
            </span>

            <button
              type="button"
              onClick={onOpenTourPicker}
              className="inline-flex max-w-[240px] items-center gap-1 truncate rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
              title="Switch Guided Story Tour"
            >
              <Compass className="h-3 w-3 shrink-0 text-[#14532D] dark:text-[#34A876]" />
              <span className="truncate">{isHi ? tour.titleHi : tour.title}</span>
            </button>

            <span
              className={`hidden items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-bold sm:inline-flex ${yieldMeta.badgeClass}`}
            >
              <span>{yieldMeta.emoji}</span>
              <span>{isHi ? yieldMeta.labelHi : yieldMeta.shortLabel}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoPlay((prev) => !prev)}
              disabled={isLast && !autoPlay}
              aria-pressed={autoPlay}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition disabled:opacity-45 ${
                autoPlay
                  ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/45 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
              }`}
              title="Auto-advance every 6 seconds (Space)"
            >
              {autoPlay ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span>{autoPlay ? 'Playing (6s)' : 'Auto-Play (6s)'}</span>
            </button>

            <button
              type="button"
              onClick={() => onInspectLocation(location)}
              className="hidden items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[10px] font-semibold text-[#5C564C] transition hover:border-[#14532D]/45 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] sm:inline-flex"
              title="Open full Location Inspector Drawer"
            >
              <Info className="h-3 w-3" />
              <span>{isHi ? 'विवरण' : 'Full Card'}</span>
            </button>

            <button
              type="button"
              onClick={onExitTour}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[10px] font-semibold text-[#5C564C] transition hover:border-[#B45309]/45 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-3 w-3" />
              <span className="hidden sm:inline">
                {isHi ? 'बंद करें' : 'Exit Tour'}
              </span>
            </button>
          </div>
        </div>

        {/* Stop Title + Hindi Title + Concept Hook + Must-Memorize Exam Trap */}
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-start">
          <div className="md:col-span-6">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3
                className={`font-serif text-base font-semibold leading-snug tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
              >
                {pickLang(lang, location.name, location.name_hi)}
              </h3>
              {!isHi && location.name_hi && (
                <span className="font-devanagari text-xs font-medium text-[#5C564C] dark:text-[#A39B8E]">
                  {location.name_hi}
                </span>
              )}
            </div>

            <div className="mt-1.5 rounded-xl border border-[#14532D]/20 bg-[#14532D]/[0.05] px-2.5 py-2 dark:border-[#34A876]/25 dark:bg-[#34A876]/[0.08]">
              <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
                {isHi ? 'समझें · Concept Hook' : 'समझें / Understand'}
              </div>
              <p
                className={`mt-0.5 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] ${langFont}`}
              >
                {isHi ? stop.conceptHookHi : stop.conceptHook}
              </p>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="h-full rounded-xl border border-[#B45309]/35 bg-[#B45309]/[0.08] px-3 py-2.5 dark:border-[#D99B43]/40 dark:bg-[#D99B43]/12">
              <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
                <Flame className="h-3 w-3 shrink-0" />
                <span>
                  {isHi
                    ? 'रटना है · परीक्षा ट्रैप'
                    : 'रटना है / Must-Memorize Exam Trap'}
                </span>
              </div>
              <p
                className={`mt-1 text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
              >
                {isHi && stop.mustMemorizeTrapHi
                  ? stop.mustMemorizeTrapHi
                  : stop.mustMemorizeTrap}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Step Dots + Prev / Next / Final Recall CTA */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/80 pt-2.5 dark:border-[#2E2A24]">
          {/* Clickable Step Breadcrumb Dots */}
          <div className="flex items-center gap-1.5">
            {stops.map((s, idx) => {
              const active = idx === safeIndex;
              const visited = idx < safeIndex;
              return (
                <button
                  key={s.location.id}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    onIndexChange(idx);
                  }}
                  title={`Step ${idx + 1}: ${s.location.name}`}
                  aria-label={`Go to stop ${idx + 1}: ${s.location.name}`}
                  className={`h-2 rounded-full transition-all ${
                    active
                      ? 'w-6 bg-[#D97706]'
                      : visited
                        ? 'w-2 bg-[#14532D]/70 hover:bg-[#14532D] dark:bg-[#34A876]/75'
                        : 'w-2 bg-[#DED5C3] hover:bg-[#B45309]/50 dark:bg-[#3A352D]'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => {
                setAutoPlay(false);
                onIndexChange(safeIndex - 1);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>{isHi ? 'पिछला' : 'Prev'}</span>
              <kbd className="hidden rounded border border-[#DED5C3] bg-[#FBF8F1] px-1 py-0.5 font-mono text-[9px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:inline">
                ←
              </kbd>
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  onTestTourRecall(
                    stops.map((s) => s.location),
                    isHi ? tour.titleHi : tour.title
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#B45309] active:scale-[0.98] dark:bg-[#D99B43] dark:text-[#141311]"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>
                  {isHi
                    ? 'इस टूर पर खुद को परखें (रिकॉल)'
                    : 'Test Yourself on This Tour (Recall)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  onIndexChange(safeIndex + 1);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <span>{isHi ? 'अगला पड़ाव' : 'Next'}</span>
                <ChevronRight className="h-3.5 w-3.5" />
                <kbd className="hidden rounded bg-white/15 px-1 py-0.5 font-mono text-[9px] sm:inline">
                  →
                </kbd>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
