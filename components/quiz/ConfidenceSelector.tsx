'use client';

import React from 'react';
import { Dices, Scale, ShieldCheck } from 'lucide-react';
import type { ConfidenceTag } from '@/types/diagnostic';

interface ConfidenceSelectorProps {
  confidenceTag: ConfidenceTag | null;
  isFiftyFiftyAutoActive: boolean;
  disabled?: boolean;
  onSelect: (tag: ConfidenceTag) => void;
}

const CONFIDENCE_OPTIONS: {
  key: ConfidenceTag;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    key: 'SURE',
    label: '100% Sure',
    shortLabel: '100% Sure',
    icon: ShieldCheck,
    activeClass:
      'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25',
  },
  {
    key: 'FIFTY_FIFTY',
    label: '50-50',
    shortLabel: '50-50',
    icon: Scale,
    activeClass:
      'border-amber-500/50 bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/25',
  },
  {
    key: 'GUESS',
    label: 'Blind Guess',
    shortLabel: 'Guess',
    icon: Dices,
    activeClass:
      'border-rose-500/50 bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/25',
  },
];

export default function ConfidenceSelector({
  confidenceTag,
  isFiftyFiftyAutoActive,
  disabled = false,
  onSelect,
}: ConfidenceSelectorProps) {
  return (
    <div className="mt-6 flex flex-col gap-2.5 rounded-xl border border-white/[0.08] bg-[#101217] p-3 ring-1 ring-inset ring-white/[0.04] sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-[#F5F5F7]">
          Confidence Calibration
        </span>
        {isFiftyFiftyAutoActive && confidenceTag === 'FIFTY_FIFTY' && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-400">
            Auto-set
          </span>
        )}
      </div>

      <div
        className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2"
        role="group"
        aria-label="Confidence calibration"
      >
        {CONFIDENCE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isActive = confidenceTag === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onSelect(opt.key)}
              className={`inline-flex min-w-0 items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition active:scale-[0.98] disabled:cursor-default disabled:opacity-60 sm:gap-1.5 sm:px-3 ${
                isActive
                  ? opt.activeClass
                  : 'border-white/[0.08] bg-[#090A0D] text-[#9CA3AF] hover:border-white/20 hover:text-[#F5F5F7]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate sm:hidden">{opt.shortLabel}</span>
              <span className="hidden whitespace-nowrap sm:inline">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
