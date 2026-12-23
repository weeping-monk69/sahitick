'use client';

import React, { useEffect } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Layers,
  Lock,
  Play,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { ATLAS_STORY_TOURS, type AtlasStoryTour } from '@/lib/atlasTours';
import type {
  AtlasMasteryState,
  MappingRoadmapDay,
  RoadmapOverallSummary,
} from '@/lib/mappingRoadmap';
import type { MapLocationWithQuestions } from '@/types/mapping';

export interface MappingRoadmapModalProps {
  open: boolean;
  onClose: () => void;
  summary: RoadmapOverallSummary;
  mastery: AtlasMasteryState;
  userIsPro: boolean;
  weakTotalCount: number;
  onExploreDay: (day: MappingRoadmapDay) => void;
  onLaunchDayTour: (tour: AtlasStoryTour, day: MappingRoadmapDay) => void;
  onLaunchDayRecall: (
    day: MappingRoadmapDay,
    dayLocations: MapLocationWithQuestions[]
  ) => void;
  onLaunchWeakRevision: () => void;
}

export default function MappingRoadmapModal({
  open,
  onClose,
  summary,
  mastery,
  userIsPro,
  weakTotalCount,
  onExploreDay,
  onLaunchDayTour,
  onLaunchDayRecall,
  onLaunchWeakRevision,
}: MappingRoadmapModalProps) {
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

  const tourById = new Map<string, AtlasStoryTour>(
    ATLAS_STORY_TOURS.map((t) => [t.id, t])
  );
  const completedToursSet = new Set(mastery.completedTours);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="14-Day UPSC Mapping Master Plan"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#1A1815]/55 backdrop-blur-sm"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#DED5C3] bg-[#F6F1E7] shadow-2xl dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        {/* ============================================================== */}
        {/* Editorial Header + Overall Live Mastery Rail                   */}
        {/* ============================================================== */}
        <div className="border-b border-[#DED5C3] bg-[#FBF8F1] px-5 py-4 dark:border-[#2E2A24] dark:bg-[#141311]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/35 bg-[#14532D]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <CalendarDays className="h-3 w-3" />
                  {isHi
                    ? '14-दिवसीय UPSC मैपिंग मास्टर प्लान'
                    : '14-DAY UPSC MAPPING MASTER PLAN'}
                </span>
                <span className="rounded-full border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#FBBF24]">
                  {isHi
                    ? `लक्ष्य: दिन ${summary.recommendedDay}`
                    : `Focus: Day ${summary.recommendedDay}`}
                </span>
                {mastery.streakDays > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/40 bg-[#D97706]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9A3412] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#FDE68A]">
                    <Flame className="h-3 w-3" />
                    {mastery.streakDays}d {isHi ? 'स्ट्रीक' : 'Streak'}
                  </span>
                )}
              </div>

              <h2
                className={`mt-1.5 font-serif text-lg font-semibold tracking-[-0.02em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${langFont}`}
              >
                {isHi
                  ? '730+ स्थानों को 14 आसान दैनिक मॉड्यूल में मास्टर करें'
                  : 'Zero-Overwhelm 14-Day Atlas Mastery Roadmap (20–30 min/day)'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 14-Day Plan"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Mastery Telemetry Bar + Weak Deck Quick CTA */}
          <div className="mt-3.5 flex flex-col gap-3 rounded-2xl border border-[#DED5C3]/90 bg-[#F6F1E7] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-extrabold text-[#14532D] tabular-nums dark:text-[#6EE7B7]">
                    {summary.overallPct}%
                  </span>
                  <span className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    {isHi ? 'कुल महारत' : 'Overall Atlas Mastery'}
                  </span>
                  <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                    ({summary.totalMastered} / {summary.totalLocations}{' '}
                    {isHi ? 'स्थान' : 'locations'})
                  </span>
                </div>
                <span className="font-mono text-[10.5px] font-semibold text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                  {summary.completedDaysCount}/14 {isHi ? 'दिन पूर्ण' : 'Days'} ·{' '}
                  {mastery.completedTours.length}/{ATLAS_STORY_TOURS.length}{' '}
                  {isHi ? 'टूर' : 'Tours'}
                </span>
              </div>

              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#14532D] via-[#15803D] to-[#D97706] transition-all duration-500"
                  style={{ width: `${Math.max(summary.overallPct, 2)}%` }}
                />
              </div>
            </div>

            {weakTotalCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunchWeakRevision();
                }}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#92400E] dark:bg-[#D99B43] dark:text-[#141311]"
              >
                <Target className="h-3.5 w-3.5" />
                <span>
                  {isHi
                    ? `कमज़ोर स्थान दोहराएँ (${weakTotalCount})`
                    : `Revise Weak Spots (${weakTotalCount})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* Scrollable 14-Day Cards Grid                                   */}
        {/* ============================================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {summary.days.map(
              ({
                day,
                locations: dayLocs,
                totalCount,
                masteredCount,
                weakCount,
                pct,
                isComplete,
              }) => {
                const isUnlocked = day.isFreePreview || userIsPro;
                const isRecommended = day.day === summary.recommendedDay;
                const linkedTour = day.tourId
                  ? tourById.get(day.tourId) ?? null
                  : null;
                const tourDone = linkedTour
                  ? completedToursSet.has(linkedTour.id)
                  : false;
                const unmasteredCount = Math.max(0, totalCount - masteredCount);

                return (
                  <div
                    key={day.day}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      isComplete
                        ? 'border-[#14532D]/45 bg-[#14532D]/[0.05] dark:border-[#34A876]/45 dark:bg-[#34A876]/[0.08]'
                        : isRecommended
                          ? 'border-[#D97706]/55 bg-[#FBF8F1] shadow-md ring-1 ring-[#D97706]/25 dark:border-[#D99B43]/55 dark:bg-[#141311]'
                          : 'border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#141311]'
                    }`}
                  >
                    <div>
                      {/* Card Top Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider ${
                              isComplete
                                ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                                : isRecommended
                                  ? 'bg-[#D97706] text-[#FBF8F1] dark:bg-[#D99B43] dark:text-[#141311]'
                                  : 'bg-[#EDE6D6] text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]'
                            }`}
                          >
                            {isComplete && (
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                            )}
                            {isHi ? `दिन ${day.day}` : `Day ${day.day}`}
                          </span>

                          <span className="font-mono text-[10px] font-semibold text-[#5C564C] dark:text-[#A39B8E]">
                            {day.focusTag}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                            <Clock className="h-2.5 w-2.5" />
                            {day.estimatedMinutes}m
                          </span>
                          {day.isFreePreview ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#14532D]/35 bg-[#14532D]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                              <Sparkles className="h-2.5 w-2.5" />
                              FREE
                            </span>
                          ) : !isUnlocked ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#B45309]/35 bg-[#B45309]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                              <Lock className="h-2.5 w-2.5" />
                              PRO
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* Title & Description */}
                      <h3
                        className={`mt-2 font-serif text-[15px] font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                      >
                        {isHi ? day.titleHi : day.title}
                      </h3>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
                        {day.description}
                      </p>

                      {/* Live Day Mastery Bar */}
                      <div className="mt-3 space-y-1">
                        <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                          <span className="font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                            {isHi
                              ? `महारत: ${masteredCount} / ${totalCount}`
                              : `Mastered ${masteredCount} / ${totalCount}`}
                          </span>
                          <div className="flex items-center gap-2">
                            {weakCount > 0 && (
                              <span className="font-bold text-[#B91C1C] dark:text-[#F87171]">
                                {weakCount} {isHi ? 'कमज़ोर' : 'weak'}
                              </span>
                            )}
                            <span className="font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                              {pct}%
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isComplete ? 'bg-[#14532D] dark:bg-[#34A876]' : 'bg-[#D97706]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3 Direct 1-Click Action Buttons */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3]/75 pt-3 dark:border-[#2E2A24]">
                      <button
                        type="button"
                        onClick={() => onExploreDay(day)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-[11px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50"
                      >
                        <Layers className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {isHi ? 'परतें देखें' : 'Explore Layers'}
                        </span>
                      </button>

                      {linkedTour && (
                        <button
                          type="button"
                          onClick={() => onLaunchDayTour(linkedTour, day)}
                          title={linkedTour.title}
                          className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                            tourDone
                              ? 'border-[#14532D]/35 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                              : 'border-[#14532D]/45 bg-[#14532D] text-[#FBF8F1] hover:bg-[#114526] dark:border-[#34A876]/50 dark:bg-[#34A876] dark:text-[#141311]'
                          }`}
                        >
                          {tourDone ? (
                            <Compass className="h-3 w-3 shrink-0" />
                          ) : (
                            <Play className="h-2.5 w-2.5 shrink-0 fill-current" />
                          )}
                          <span>
                            {tourDone
                              ? isHi
                                ? 'टूर ✓'
                                : 'Tour ✓'
                              : isHi
                                ? 'टूर'
                                : 'Guided Tour'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={totalCount === 0}
                        onClick={() => onLaunchDayRecall(day, dayLocs)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#D97706]/45 bg-[#D97706] px-2.5 py-1.5 text-[11px] font-semibold text-[#FBF8F1] shadow-xs transition hover:bg-[#B45309] disabled:opacity-40 dark:border-[#D99B43]/50 dark:bg-[#D99B43] dark:text-[#141311]"
                      >
                        {!isUnlocked ? (
                          <Lock className="h-3 w-3 shrink-0" />
                        ) : (
                          <Zap className="h-3 w-3 shrink-0" />
                        )}
                        <span>
                          {isHi
                            ? `रिकॉल (${unmasteredCount > 0 ? unmasteredCount : totalCount})`
                            : `Quick Recall (${unmasteredCount > 0 ? unmasteredCount : totalCount})`}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
