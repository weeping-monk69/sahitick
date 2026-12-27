'use client';

import React from 'react';
import { Flame, Loader2, Play, Sparkles } from 'lucide-react';
import type {
  GapRecoveryPresetId,
  GapRecoveryState,
} from '@/lib/plannerEngine';

interface GapRecoveryBannerProps {
  gapRecovery: GapRecoveryState;
  submittingPreset: GapRecoveryPresetId | null;
  onSelectPreset: (preset: GapRecoveryPresetId) => void;
}

export default function GapRecoveryBanner({
  gapRecovery,
  submittingPreset,
  onSelectPreset,
}: GapRecoveryBannerProps) {
  return (
    <section
      aria-label="Zero-guilt re-entry gear"
      className="rounded-2xl border border-[#B45309]/35 bg-[#FBF8F1] p-4 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#D99B43]/35 dark:bg-[#1D1B18] sm:p-5"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 text-[#92400E] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#92400E] dark:text-[#F3D19B]">
              ZERO-GUILT RE-ENTRY · {gapRecovery.daysMissed}D GAP ABSORBED
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
              {gapRecovery.calmMessage}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {gapRecovery.presets.map((preset) => {
            const isLoading = submittingPreset === preset.id;
            const disabled = submittingPreset !== null;
            const Icon =
              preset.id === 'warmup'
                ? Sparkles
                : preset.id === 'catchup'
                  ? Flame
                  : Play;

            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectPreset(preset.id)}
                className={`group flex flex-col items-start rounded-xl border p-3 text-left transition disabled:opacity-60 ${
                  preset.id === 'warmup'
                    ? 'border-[#14532D]/40 bg-[#14532D]/[0.07] hover:bg-[#14532D]/15 dark:border-[#34A876]/45 dark:bg-[#34A876]/12 dark:hover:bg-[#34A876]/20'
                    : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#141311] dark:hover:border-[#34A876]/40'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532D] dark:text-[#34A876]" />
                    ) : (
                      <Icon className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
                    )}
                    {preset.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                    {preset.durationLabel}
                  </span>
                </div>
                <span className="mt-1 text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
