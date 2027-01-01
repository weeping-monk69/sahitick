'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  RotateCw,
} from 'lucide-react';
import type {
  MemoryFreshness,
  RevisionQueueSummary,
} from '@/lib/revisionEngine';

interface RevisionQueueStripProps {
  summary: RevisionQueueSummary;
  revisingSlug: string | null;
  onMarkRevised: (microThemeSlug: string) => void;
}

function getFreshnessDotClass(freshness: MemoryFreshness): string {
  switch (freshness) {
    case 'RED':
      return 'bg-[#B91C1C] dark:bg-[#E06C65]';
    case 'AMBER':
      return 'bg-[#D97706] dark:bg-[#F59E0B]';
    case 'GREEN':
      return 'bg-[#15803D] dark:bg-[#34A876]';
    default:
      return 'bg-[#A39B8E] dark:bg-[#5C564C]';
  }
}

export default function RevisionQueueStrip({
  summary,
  revisingSlug,
  onMarkRevised,
}: RevisionQueueStripProps) {
  const [open, setOpen] = useState(false);

  const visibleQueue = summary.queueItems.slice(0, 18);

  return (
    <section
      aria-label="Memory Freshness and Spaced-Repetition Queue"
      className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(26,24,21,0.03)] dark:border-[#2E2A24] dark:bg-[#1D1B18]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Compact Freshness Counts with Subtle Dots */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            <RotateCw className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
            <span>
              Due Today{' '}
              <span className="metric-num rounded bg-[#14532D]/12 px-1.5 py-0.5 text-[10.5px] font-bold text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]">
                {summary.dueTodayCount}
              </span>
            </span>
          </span>

          <span
            aria-hidden="true"
            className="text-[#DED5C3] dark:text-[#2E2A24]"
          >
            ·
          </span>

          <span className="metric-num inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <span className="h-2 w-2 rounded-full bg-[#15803D] dark:bg-[#34A876]" />
            <span>Fresh ({summary.freshGreenCount})</span>
          </span>

          <span
            aria-hidden="true"
            className="text-[#DED5C3] dark:text-[#2E2A24]"
          >
            ·
          </span>

          <span className="metric-num inline-flex items-center gap-1.5 text-[#5C564C] dark:text-[#A39B8E]">
            <span className="h-2 w-2 rounded-full bg-[#D97706] dark:bg-[#F59E0B]" />
            <span>Fading 11–14d ({summary.fadingAmberCount})</span>
          </span>

          <span
            aria-hidden="true"
            className="text-[#DED5C3] dark:text-[#2E2A24]"
          >
            ·
          </span>

          <span
            className={`metric-num inline-flex items-center gap-1.5 ${
              summary.decayingRedCount > 0
                ? 'font-semibold text-[#B91C1C] dark:text-[#F2ABA6]'
                : 'text-[#5C564C] dark:text-[#A39B8E]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-[#B91C1C] dark:bg-[#E06C65]" />
            <span>Decaying 15d+ ({summary.decayingRedCount})</span>
          </span>
        </div>

        {/* Expandable Revision Queue Toggle */}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
        >
          <span>
            Revision Queue (Next 7/11/21d)
            {summary.queueItems.length > 0
              ? ` · ${summary.queueItems.length}`
              : ''}
          </span>
          <ChevronDown
            className={`h-3 w-3 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {open && (
        <div className="animate-disclosure-in mt-3 border-t border-[#DED5C3]/80 pt-3 dark:border-[#2E2A24]">
          {visibleQueue.length === 0 ? (
            <p className="py-2 text-xs text-[#5C564C] dark:text-[#A39B8E]">
              Your 3→7→11→21 retention queue is clear right now. Mark any topic
              Done, solve a PYQ drill, or tap{' '}
              <span className="font-mono font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                ↻ Flag Recall
              </span>{' '}
              on a shaky concept to schedule spaced recall automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {visibleQueue.map((item) => {
                const isRevising = revisingSlug === item.microThemeSlug;
                const triggerTone =
                  item.freshness === 'RED' ||
                  item.triggerCode === 'sunday_autopsy' ||
                  item.triggerCode === 'multi_wrong_today'
                    ? 'bg-[#B91C1C]/12 text-[#991B1B] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]'
                    : item.freshness === 'AMBER' ||
                        item.triggerCode === 'wrong_leak' ||
                        item.triggerCode === 'manual_flag'
                      ? 'bg-[#B45309]/12 text-[#92400E] dark:bg-[#D99B43]/18 dark:text-[#F3D19B]'
                      : 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]';

                return (
                  <div
                    key={item.microThemeSlug}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#141311] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${getFreshnessDotClass(
                            item.freshness
                          )}`}
                          title={item.freshnessLabel}
                        />
                        <span className="truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {item.microThemeName}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${triggerTone}`}
                        >
                          {item.triggerLabel}
                        </span>
                        <span className="rounded border border-[#DED5C3] bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
                          Next {item.nextIntervalLabel}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                        {item.subjectName} · {item.freshnessLabel}
                        {item.isDueToday
                          ? ' · Due Today'
                          : item.dueInDays === 1
                            ? ' · Due Tomorrow'
                            : item.dueInDays > 1
                              ? ` · In ${item.dueInDays}d`
                              : ''}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        href={`/explore?microTheme=${encodeURIComponent(item.microThemeSlug)}&topic=${encodeURIComponent(item.microThemeSlug)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#14532D] px-2.5 py-1.5 text-[11px] font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
                      >
                        <span>Revise Now</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>

                      <button
                        type="button"
                        disabled={isRevising}
                        onClick={() => onMarkRevised(item.microThemeSlug)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 disabled:opacity-60 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3]"
                      >
                        {isRevising ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3 text-[#14532D] dark:text-[#34A876]" />
                        )}
                        <span>Mark Revised</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
