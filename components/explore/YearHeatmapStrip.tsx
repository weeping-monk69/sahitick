'use client';

import React from 'react';
import { HEATMAP_YEARS } from '@/lib/exploreData';
import type { YearFilterValue } from '@/types/explore';

interface YearHeatmapStripProps {
  yearCounts: Record<string, number>;
  years?: readonly number[];
  selectedYear?: YearFilterValue;
  compact?: boolean;
  label?: string;
}

function getCellIntensityClass(count: number): string {
  if (count <= 0) {
    return 'border-[#DED5C3]/70 bg-[#EDE6D6]/45 text-[#8A8275] dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:text-[#665F55]';
  }
  if (count === 1) {
    return 'border-[#14532D]/35 bg-[#14532D]/14 text-[#14532D] font-semibold dark:border-[#34A876]/40 dark:bg-[#34A876]/22 dark:text-[#6EE7B7]';
  }
  if (count === 2) {
    return 'border-[#14532D]/60 bg-[#14532D]/30 text-[#0F3F22] font-bold dark:border-[#34A876]/65 dark:bg-[#34A876]/42 dark:text-[#D5F5E7]';
  }
  return 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] font-bold shadow-sm dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]';
}

export default function YearHeatmapStrip({
  yearCounts,
  years = HEATMAP_YEARS,
  selectedYear = 'ALL',
  compact = false,
  label,
}: YearHeatmapStripProps) {
  return (
    <div className="min-w-0">
      {label && (
        <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:text-[#A39B8E]">
          {label}
        </div>
      )}
      <div
        className={`grid w-full gap-1 ${compact ? 'max-w-[270px]' : 'max-w-[320px]'}`}
        style={{
          gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))`,
        }}
        role="list"
        aria-label="Year-wise UPSC PYQ frequency heatmap"
      >
        {years.map((yr) => {
          const count = Number(yearCounts[String(yr)] ?? 0);
          const shortYr = `'${String(yr).slice(-2)}`;
          const isSelectedYear = selectedYear === yr;
          const isDimmed =
            typeof selectedYear === 'number' && selectedYear !== yr;
          return (
            <div
              key={yr}
              role="listitem"
              title={`UPSC ${yr}: ${count} PYQ${count === 1 ? '' : 's'}`}
              className={`flex flex-col items-center justify-center rounded-md border text-center font-mono tabular-nums transition-all ${
                compact ? 'px-1 py-1' : 'px-1.5 py-1.5'
              } ${getCellIntensityClass(count)} ${
                isSelectedYear
                  ? 'ring-2 ring-[#B45309] ring-offset-1 ring-offset-[#FBF8F1] dark:ring-[#D99B43] dark:ring-offset-[#1D1B18]'
                  : isDimmed
                    ? 'opacity-45'
                    : ''
              }`}
            >
              <span className="text-[9px] leading-none opacity-80">
                {shortYr}
              </span>
              <span
                className={`mt-0.5 leading-none ${
                  compact ? 'text-[10px]' : 'text-[11px]'
                }`}
              >
                {count > 0 ? count : '·'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
