'use client';

import React, { useMemo, useState } from 'react';
import { Lock, Play, Target, Zap } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  ATLAS_STORY_TOURS,
  TOUR_PILLAR_META,
  TOUR_PILLAR_ORDER,
  type AtlasStoryTour,
  type AtlasTourPillar,
} from '@/lib/atlasTours';
import type {
  MappingRoadmapDay,
  RoadmapOverallSummary,
} from '@/lib/mappingRoadmap';
import type { MapLocationWithQuestions } from '@/types/mapping';

export interface AtlasPlanPanelProps {
  summary: RoadmapOverallSummary;
  userIsPro: boolean;
  weakCount: number;
  onExploreDay: (day: MappingRoadmapDay) => void;
  onLaunchDayTour: (tour: AtlasStoryTour, day: MappingRoadmapDay) => void;
  onLaunchDayRecall: (
    day: MappingRoadmapDay,
    locations: MapLocationWithQuestions[]
  ) => void;
  onRecallWeakList: () => void;
}

/**
 * 14-Day Multi-Subject Study Plan rendered inline inside the sidebar.
 * Every day is tagged with its subject pillar and wired to Explore / Tour / Recall.
 */
export default function AtlasPlanPanel({
  summary,
  userIsPro,
  weakCount,
  onExploreDay,
  onLaunchDayTour,
  onLaunchDayRecall,
  onRecallWeakList,
}: AtlasPlanPanelProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const [pillar, setPillar] = useState<AtlasTourPillar | 'all'>('all');

  const tourById = useMemo(
    () => new Map(ATLAS_STORY_TOURS.map((t) => [t.id, t])),
    []
  );

  const days = useMemo(
    () =>
      pillar === 'all'
        ? summary.days
        : summary.days.filter((d) => d.day.pillar === pillar),
    [summary.days, pillar]
  );

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-3">
      {/* Overall mastery */}
      <div className="rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.06] p-3 dark:border-[#34A876]/35 dark:bg-[#34A876]/10">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
              {isHi ? '14-दिवसीय बहु-विषय प्लान' : '14-Day Multi-Subject Plan'}
            </div>
            <div className="mt-0.5 font-serif text-xl font-semibold leading-none text-[#1A1815] dark:text-[#F3EFE6]">
              {summary.overallPct}%{' '}
              <span className="font-sans text-[11px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
                {isHi ? 'महारत' : 'Mastered'}
              </span>
            </div>
          </div>
          <div className="text-right font-mono text-[10px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
            {isHi ? 'आज: दिन' : 'Next: Day'} {summary.recommendedDay}
            <div className="text-[#5C564C] dark:text-[#A39B8E]">
              {summary.completedDaysCount}/14 {isHi ? 'पूर्ण' : 'done'}
            </div>
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#14532D] to-[#D97706] transition-all duration-500"
            style={{ width: `${Math.max(summary.overallPct, 3)}%` }}
          />
        </div>
        {weakCount > 0 && (
          <button
            type="button"
            onClick={onRecallWeakList}
            className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#B45309]/40 bg-[#B45309]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#9A3412] transition hover:bg-[#B45309] hover:text-[#FBF8F1] dark:border-[#D99B43]/40 dark:text-[#FBBF24]"
          >
            <Target className="h-3 w-3" />
            {isHi ? `कमज़ोर स्थान (${weakCount})` : `Revise Weak Spots (${weakCount})`}
          </button>
        )}
      </div>

      {/* Subject filter chips */}
      <div role="group" aria-label="Plan subject filter" className="flex flex-wrap gap-1">
        <Chip
          active={pillar === 'all'}
          onClick={() => setPillar('all')}
          label={isHi ? 'सभी 14' : 'All 14'}
        />
        {TOUR_PILLAR_ORDER.map((p) => (
          <Chip
            key={p}
            active={pillar === p}
            onClick={() => setPillar(p)}
            label={isHi ? TOUR_PILLAR_META[p].shortLabelHi : TOUR_PILLAR_META[p].shortLabel}
          />
        ))}
      </div>

      <ol className="space-y-1.5">
        {days.map((progress) => {
          const { day } = progress;
          const meta = TOUR_PILLAR_META[day.pillar];
          const locked = !day.isFreePreview && !userIsPro;
          const tour = day.tourId ? tourById.get(day.tourId) : undefined;
          const isRecommended = summary.recommendedDay === day.day;
          return (
            <li
              key={day.day}
              className={`rounded-xl border p-2.5 ${
                isRecommended
                  ? 'border-[#D97706]/60 bg-[#D97706]/[0.07] dark:border-[#D99B43]/55 dark:bg-[#D99B43]/10'
                  : 'border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#14532D] px-1 font-mono text-[10px] font-extrabold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                    {day.day}
                  </span>
                  <span
                    className="rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider"
                    style={{ color: meta.color, backgroundColor: `${meta.color}1A` }}
                  >
                    {isHi ? meta.badgeLabelHi : meta.badgeLabel}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tabular-nums text-[#5C564C] dark:text-[#A39B8E]">
                  {locked && <Lock className="h-3 w-3 text-[#B45309]" />}
                  {day.isFreePreview && (
                    <span className="rounded bg-[#14532D]/12 px-1 text-[9px] text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                      FREE
                    </span>
                  )}
                  {progress.pct}%
                </span>
              </div>

              <div
                className={`mt-1.5 text-xs font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${isHi ? 'font-devanagari' : ''}`}
              >
                {isHi ? day.titleHi : day.title}
              </div>

              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#EDE6D6] dark:bg-[#26231E]">
                <div
                  className="h-full rounded-full bg-[#14532D] transition-all duration-500 dark:bg-[#34A876]"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => onExploreDay(day)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#DED5C3] bg-[#F6F1E7] px-2 py-0.5 text-[10.5px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                >
                  {isHi ? 'एक्सप्लोर' : 'Explore'}
                </button>
                {tour && (
                  <button
                    type="button"
                    onClick={() => onLaunchDayTour(tour, day)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-2 py-0.5 text-[10.5px] font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    {isHi ? 'टूर' : 'Tour'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onLaunchDayRecall(day, progress.locations)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/40 bg-[#B45309]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#9A3412] transition hover:bg-[#B45309] hover:text-[#FBF8F1] dark:border-[#D99B43]/40 dark:text-[#FBBF24]"
                >
                  <Zap className="h-2.5 w-2.5" />
                  {isHi ? 'रिकॉल' : 'Recall'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition ${
        active
          ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
          : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
      }`}
    >
      {label}
    </button>
  );
}
