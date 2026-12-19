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
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    key: 'SURE',
    label: '100% Sure',
    icon: ShieldCheck,
    activeClass:
      'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30',
  },
  {
    key: 'FIFTY_FIFTY',
    label: '50-50',
    icon: Scale,
    activeClass:
      'border-amber-500/60 bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30',
  },
  {
    key: 'GUESS',
    label: 'Blind Guess',
    icon: Dices,
    activeClass:
      'border-rose-500/60 bg-rose-500/15 text-rose-200 ring-1 ring-rose-500/30',
  },
];

export default function ConfidenceSelector({
  confidenceTag,
  isFiftyFiftyAutoActive,
  disabled = false,
  onSelect,
}: ConfidenceSelectorProps) {
  return (
    <div className="mt-6 flex flex-col gap-2.5 rounded-xl border border-slate-800/90 bg-slate-900/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-200">
          Confidence Calibration
        </span>
        {isFiftyFiftyAutoActive && confidenceTag === 'FIFTY_FIFTY' && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
            Auto-set
          </span>
        )}
      </div>

      <div
        className="grid grid-cols-3 gap-2 sm:flex sm:items-center"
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
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition active:scale-[0.98] disabled:cursor-default disabled:opacity-60 ${
                isActive
                  ? opt.activeClass
                  : 'border-slate-700/80 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
