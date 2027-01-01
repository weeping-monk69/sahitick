'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, X } from 'lucide-react';
import type { SundayMockAutopsyResult } from '@/lib/revisionEngine';

interface SundayMockAutopsyBannerProps {
  autopsy: SundayMockAutopsyResult | null;
}

const DISMISS_KEY_PREFIX = 'sahitick_autopsy_dismissed_v1:';

export default function SundayMockAutopsyBanner({
  autopsy,
}: SundayMockAutopsyBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!autopsy || typeof window === 'undefined') {
      setDismissed(false);
      return;
    }
    try {
      const stored = window.localStorage.getItem(
        `${DISMISS_KEY_PREFIX}${autopsy.attemptId}`
      );
      setDismissed(stored === '1');
    } catch {
      setDismissed(false);
    }
  }, [autopsy]);

  if (!autopsy || autopsy.topLeaks.length === 0 || dismissed) {
    return null;
  }

  const totalSwingRecoverable = autopsy.topLeaks.reduce(
    (sum, item) => sum + item.recoverableSwingMarks,
    0
  );

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          `${DISMISS_KEY_PREFIX}${autopsy.attemptId}`,
          '1'
        );
      } catch {
        // Non-blocking storage error
      }
    }
  };

  return (
    <section
      aria-label="Sunday Mock Autopsy Summary"
      className="rounded-2xl border border-[#B91C1C]/35 bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#E06C65]/35 dark:bg-[#1D1B18]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B91C1C] dark:text-[#F2ABA6]">
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              {autopsy.isSundayMock
                ? 'SUNDAY MOCK AUTOPSY'
                : 'RECENT MOCK AUTOPSY'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="metric-num">
              -{autopsy.top3NegativeMarksLost.toFixed(2)} NEGATIVE BLEED
            </span>
            <span aria-hidden="true">·</span>
            <span className="metric-num text-[#14532D] dark:text-[#6EE7B7]">
              +{totalSwingRecoverable.toFixed(2)} MARKS RECOVERABLE
            </span>
          </div>

          <p className="mt-1 text-xs text-[#5C564C] dark:text-[#B5AEA1]">
            Top {autopsy.topLeaks.length} negative-marking leaks from{' '}
            <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              {autopsy.attemptTitle}
            </span>{' '}
            are auto-prioritized in your queue and scheduled on the +1/+7/+11/+21
            recall ladder:
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss mock autopsy banner"
          className="shrink-0 rounded-lg p-1 text-[#5C564C] transition hover:bg-[#EDE6D6] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#26231E] dark:hover:text-[#F3EFE6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {autopsy.topLeaks.map((leak, idx) => (
          <Link
            key={leak.microThemeSlug}
            href={`/explore?microTheme=${encodeURIComponent(leak.microThemeSlug)}&topic=${encodeURIComponent(leak.microThemeSlug)}`}
            className="group flex items-center justify-between gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 transition hover:border-[#B91C1C]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:hover:border-[#E06C65]/45"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                <span className="font-bold text-[#B91C1C] dark:text-[#F2ABA6]">
                  #{idx + 1} · -{leak.negativeMarksLost.toFixed(2)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{leak.subjectName}</span>
              </div>
              <div className="mt-0.5 truncate text-xs font-semibold text-[#1A1815] group-hover:text-[#14532D] dark:text-[#F3EFE6] dark:group-hover:text-[#6EE7B7]">
                {leak.microThemeName}
              </div>
              <div className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                {leak.wrongCount} wrong / {leak.attemptedCount} tried · +
                {leak.recoverableSwingMarks.toFixed(2)} swing
              </div>
            </div>

            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#5C564C] transition group-hover:text-[#14532D] dark:text-[#A39B8E] dark:group-hover:text-[#6EE7B7]" />
          </Link>
        ))}
      </div>
    </section>
  );
}
