'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Gauge } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import {
  loadReadinessSnapshot,
  READINESS_STORAGE_KEYS,
  SAHITICK_READINESS_UPDATED_EVENT,
  type ReadinessCompactSnapshot,
} from '@/lib/readinessEngine';

export interface ReadinessCompactBarProps {
  /** Optional fresh snapshot pushed directly by parent page (e.g. after marking a mistake Fixed). */
  snapshotOverride?: ReadinessCompactSnapshot | null;
  className?: string;
}

export default function ReadinessCompactBar({
  snapshotOverride = null,
  className = '',
}: ReadinessCompactBarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari' : '';

  const [storedSnapshot, setStoredSnapshot] =
    useState<ReadinessCompactSnapshot | null>(null);

  useEffect(() => {
    const refresh = () => {
      setStoredSnapshot(loadReadinessSnapshot());
    };
    refresh();

    const onStorage = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === READINESS_STORAGE_KEYS.READINESS_SNAPSHOT ||
        e.key === READINESS_STORAGE_KEYS.CUTOFF_CATEGORY ||
        e.key === READINESS_STORAGE_KEYS.NCERT_READ_BOOKS ||
        e.key === READINESS_STORAGE_KEYS.ATLAS_RECALL_STATS
      ) {
        refresh();
      }
    };

    window.addEventListener(SAHITICK_READINESS_UPDATED_EVENT, refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SAHITICK_READINESS_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const snapshot = snapshotOverride ?? storedSnapshot;

  if (!snapshot) {
    return (
      <div
        role="region"
        aria-label={isHi ? 'प्रीलिम्स तैयारी पट्टी' : 'Prelims readiness bar'}
        className={`flex min-h-[40px] flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3.5 py-2 text-[11.5px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] ${className}`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <Gauge className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
          <span className="metric-num font-mono font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            {isHi ? 'प्रीलिम्स तैयारी: 0%' : 'Prelims Ready: 0%'}
          </span>
          <span className="opacity-50" aria-hidden="true">
            ·
          </span>
          <span className={langFont}>
            {isHi
              ? 'पास प्रोबेबिलिटी कैलिब्रेट करने हेतु डायग्नोस्टिक या अभ्यास शुरू करें'
              : 'Start Diagnostic or Practice to calibrate Pass Probability'}
          </span>
        </div>
        <Link
          href="/planner"
          className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#14532D] hover:underline dark:text-[#6EE7B7]"
        >
          <span>{isHi ? 'पूर्ण विवरण' : 'Full Breakdown'}</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    );
  }

  const isLocked = snapshot.calibrationStatus === 'LOCKED';

  return (
    <div
      role="region"
      aria-label={isHi ? 'प्रीलिम्स तैयारी पट्टी' : 'Prelims readiness bar'}
      className={`flex min-h-[40px] flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-3.5 py-2 text-[11.5px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] ${className}`}
    >
      <div className="metric-num flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono">
        <span className="inline-flex items-center gap-1.5">
          <Gauge className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
          <span className="text-[#5C564C] dark:text-[#A39B8E]">
            {isHi ? 'प्रीलिम्स तैयारी:' : 'Prelims Ready:'}
          </span>
          <strong className="font-bold text-[#1A1815] dark:text-[#F3EFE6]">
            {snapshot.prelimsReadyPct}%
          </strong>
        </span>

        <span className="opacity-45" aria-hidden="true">
          ·
        </span>

        <span className="inline-flex items-center gap-1">
          <span className="text-[#5C564C] dark:text-[#A39B8E]">
            {isHi ? 'पास प्रोबेबिलिटी:' : 'Pass Prob:'}
          </span>
          {isLocked ? (
            <strong className="font-semibold text-[#92400E] dark:text-[#F3D19B]">
              {isHi
                ? `कैलिब्रेटिंग ${snapshot.calibrationProgress.solved}/${snapshot.calibrationProgress.target} प्र.`
                : `Calibrating ${snapshot.calibrationProgress.solved}/${snapshot.calibrationProgress.target} Qs`}
            </strong>
          ) : (
            <strong className="font-bold text-[#14532D] dark:text-[#6EE7B7]">
              {snapshot.passProbabilityPct}%
            </strong>
          )}
        </span>

        <span className="hidden opacity-45 sm:inline" aria-hidden="true">
          ·
        </span>

        <span className="hidden items-center gap-1 sm:inline-flex">
          <span className="text-[#5C564C] dark:text-[#A39B8E]">
            {isHi ? 'अनुमानित:' : 'Projected:'}
          </span>
          <strong className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            {snapshot.effectiveProjectedScore.toFixed(1)}/200
          </strong>
        </span>
      </div>

      <Link
        href="/planner"
        className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#14532D] hover:underline dark:text-[#6EE7B7]"
      >
        <span>{isHi ? 'पूर्ण विवरण' : 'Full Breakdown'}</span>
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
