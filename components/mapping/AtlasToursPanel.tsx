'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Lock, Play } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  ATLAS_STORY_TOURS,
  TOUR_PILLAR_META,
  TOUR_PILLAR_ORDER,
  type AtlasStoryTour,
  type AtlasTourPillar,
} from '@/lib/atlasTours';

export interface AtlasToursPanelProps {
  userIsPro: boolean;
  activeTourId: string | null;
  completedTourIds: ReadonlySet<string>;
  onStartTour: (tour: AtlasStoryTour) => void;
}

/**
 * All-Subject Guided Story Tours Hub (inline sidebar tab).
 * Subject filter pills: All | India Geo | Human & Econ | Environment | History | World | In News.
 */
export default function AtlasToursPanel({
  userIsPro,
  activeTourId,
  completedTourIds,
  onStartTour,
}: AtlasToursPanelProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const [pillar, setPillar] = useState<AtlasTourPillar | 'all'>('all');

  const counts = useMemo(() => {
    const map = new Map<AtlasTourPillar, number>();
    for (const t of ATLAS_STORY_TOURS) {
      map.set(t.pillar, (map.get(t.pillar) ?? 0) + 1);
    }
    return map;
  }, []);

  const filtered = useMemo(
    () =>
      pillar === 'all'
        ? ATLAS_STORY_TOURS
        : ATLAS_STORY_TOURS.filter((t) => t.pillar === pillar),
    [pillar]
  );

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-3">
      <div>
        <h2
          className={`font-serif text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${isHi ? 'font-devanagari' : ''}`}
        >
          {isHi ? 'गाइडेड स्टोरी टूर' : 'Guided Story Tours'}
        </h2>
        <p className="mt-0.5 text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
          {isHi
            ? `${ATLAS_STORY_TOURS.length} सिनेमैटिक टूर — सभी 6 विषय। किसी भी टूर पर टैप करें।`
            : `${ATLAS_STORY_TOURS.length} cinematic 3-minute tours across all 6 subjects. Tap any tour to launch.`}
        </p>
      </div>

      <div
        role="group"
        aria-label="Tour subject filter"
        className="flex flex-wrap gap-1"
      >
        <PillButton
          active={pillar === 'all'}
          onClick={() => setPillar('all')}
          label={`${isHi ? 'सभी' : 'All'} ${ATLAS_STORY_TOURS.length}`}
        />
        {TOUR_PILLAR_ORDER.map((p) => (
          <PillButton
            key={p}
            active={pillar === p}
            onClick={() => setPillar(p)}
            label={`${isHi ? TOUR_PILLAR_META[p].shortLabelHi : TOUR_PILLAR_META[p].shortLabel} ${counts.get(p) ?? 0}`}
          />
        ))}
      </div>

      <ul className="space-y-1.5">
        {filtered.map((tour) => {
          const locked = !tour.isFree && !userIsPro;
          const isActive = activeTourId === tour.id;
          const isDone = completedTourIds.has(tour.id);
          const meta = TOUR_PILLAR_META[tour.pillar];
          return (
            <li key={tour.id}>
              <button
                type="button"
                onClick={() => onStartTour(tour)}
                className={`group w-full rounded-xl border p-2.5 text-left transition ${
                  isActive
                    ? 'border-[#D97706] bg-[#D97706]/10 dark:border-[#D99B43] dark:bg-[#D99B43]/12'
                    : 'border-[#DED5C3] bg-[#FBF8F1] hover:border-[#14532D]/45 hover:bg-[#14532D]/[0.04] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider"
                    style={{
                      color: meta.color,
                      backgroundColor: `${meta.color}1A`,
                    }}
                  >
                    {isHi ? meta.shortLabelHi : meta.shortLabel}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {isDone && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#6EE7B7]" />
                    )}
                    {locked ? (
                      <Lock className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                    ) : (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#14532D] text-[#FBF8F1] transition group-hover:scale-110 dark:bg-[#34A876] dark:text-[#141311]">
                        <Play className="h-2.5 w-2.5 fill-current" />
                      </span>
                    )}
                  </span>
                </div>
                <div
                  className={`mt-1.5 text-xs font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${isHi ? 'font-devanagari' : ''}`}
                >
                  {isHi ? tour.titleHi : tour.title}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
                  {tour.subtitle}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[9.5px] text-[#5C564C] dark:text-[#A39B8E]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />
                    {tour.estimatedMinutes} min
                  </span>
                  <span>{tour.stops.length} stops</span>
                  <span
                    className={`rounded px-1 py-0.5 font-bold ${
                      tour.isFree
                        ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                        : 'bg-[#B45309]/12 text-[#9A3412] dark:bg-[#D99B43]/18 dark:text-[#FBBF24]'
                    }`}
                  >
                    {tour.isFree ? 'FREE' : 'PRO'}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PillButton({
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
