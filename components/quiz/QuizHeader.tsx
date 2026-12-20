'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Grid2x2, Send, Timer } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import type { QuizMode } from '@/hooks/useQuestionTelemetry';
import type { Quiz } from '@/types/diagnostic';

interface QuizHeaderProps {
  quiz: Quiz;
  mode: QuizMode;
  remainingSeconds: number;
  activeQuestionElapsedMs: number;
  answeredCount: number;
  totalQuestions: number;
  isSubmitting: boolean;
  onOpenMobilePalette: () => void;
  onRequestSubmit: () => void;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export default function QuizHeader({
  quiz,
  mode,
  remainingSeconds,
  activeQuestionElapsedMs,
  answeredCount,
  totalQuestions,
  isSubmitting,
  onOpenMobilePalette,
  onRequestSubmit,
}: QuizHeaderProps) {
  const isLowTime = mode === 'exam' && remainingSeconds <= 180;
  const isCriticalTime = mode === 'exam' && remainingSeconds <= 60;
  const questionSeconds = Math.floor(activeQuestionElapsedMs / 1000);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
        {/* Left: Exit + Brand + Quiz Title */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#101217] text-[#9CA3AF] transition hover:border-emerald-500/35 hover:text-[#F5F5F7]"
            title="Exit to Test Hub"
            aria-label="Exit to Test Hub"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex">
                <SahiTickLogo compact />
              </span>
              <span className="hidden text-white/15 sm:inline">/</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                  mode === 'exam'
                    ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    : 'border border-white/[0.1] bg-[#14171F] text-[#D1D5DB]'
                }`}
              >
                {mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
              </span>
              <span className="hidden rounded border border-white/[0.08] bg-[#101217] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF] tabular-nums md:inline-block">
                {quiz.paper_type === 'GS_1'
                  ? 'GS-1 (+2.0 / -0.66)'
                  : 'CSAT (+2.5 / -0.83)'}
              </span>
            </div>
            <h1 className="truncate text-xs font-semibold text-[#F5F5F7] sm:text-sm">
              {quiz.title}
            </h1>
          </div>
        </div>

        {/* Right: Timers + Mobile Palette Trigger + Desktop Submit */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Active Question Stopwatch (Desktop) */}
          <div
            className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-2.5 py-1.5 font-mono text-xs text-[#9CA3AF] tabular-nums md:flex"
            title="Accumulated time on this question"
          >
            <Timer className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>Q: {formatClock(questionSeconds)}</span>
          </div>

          {/* Exam Strict Countdown Timer */}
          {mode === 'exam' ? (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums sm:px-3 sm:text-sm ${
                isCriticalTime
                  ? 'animate-pulse border-rose-500/50 bg-rose-500/15 text-rose-300'
                  : isLowTime
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-300'
                    : 'border-white/[0.09] bg-[#101217] text-[#F5F5F7]'
              }`}
              role="timer"
              aria-live="off"
              title="Time remaining in exam"
            >
              <Clock className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>{formatClock(remainingSeconds)}</span>
            </div>
          ) : (
            <div
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-2.5 py-1.5 font-mono text-xs text-[#D1D5DB] tabular-nums md:hidden"
              title="Time spent on this question"
            >
              <Timer className="h-3.5 w-3.5 text-emerald-400" />
              <span>{formatClock(questionSeconds)}</span>
            </div>
          )}

          {/* Mobile Collapsible Palette Button */}
          <button
            type="button"
            onClick={onOpenMobilePalette}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#101217] px-2.5 py-1.5 text-xs font-medium text-[#F5F5F7] transition hover:border-emerald-500/40 lg:hidden"
            aria-label="Open question palette"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono tabular-nums">
              {answeredCount}/{totalQuestions}
            </span>
          </button>

          {/* Desktop Submit Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onRequestSubmit}
            className="hidden items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50 lg:inline-flex"
          >
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? 'Submitting…' : 'Submit Test'}
          </button>
        </div>
      </div>
    </header>
  );
}
