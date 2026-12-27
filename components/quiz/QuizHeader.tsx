'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Grid2x2, Maximize2, Send, Timer } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import type { QuizMode } from '@/hooks/useQuestionTelemetry';
import { uiCopy } from '@/lib/i18n/uiCopy';
import type { Quiz } from '@/types/diagnostic';

interface QuizHeaderProps {
  quiz: Quiz;
  mode: QuizMode;
  remainingSeconds: number;
  activeQuestionElapsedMs: number;
  answeredCount: number;
  totalQuestions: number;
  isSubmitting: boolean;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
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
  focusMode = false,
  onToggleFocusMode,
  onOpenMobilePalette,
  onRequestSubmit,
}: QuizHeaderProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pages.quiz;
  const isLowTime = mode === 'exam' && remainingSeconds <= 180;
  const isCriticalTime = mode === 'exam' && remainingSeconds <= 60;
  const questionSeconds = Math.floor(activeQuestionElapsedMs / 1000);
  const localizedTitle = pickLang(lang, quiz.title, quiz.title_hi);

  return (
    <header
      data-focus-hide="true"
      aria-hidden={focusMode}
      className={`sticky top-0 z-30 border-b border-stone-200/80 bg-[#F6F1E7]/90 text-[#1A1815] backdrop-blur-xl transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] dark:border-zinc-800/80 dark:bg-[#141311]/90 dark:text-[#F3EFE6] ${
        focusMode
          ? 'pointer-events-none max-h-0 -translate-y-2 overflow-hidden border-b-0 opacity-0'
          : 'max-h-20 translate-y-0 opacity-100'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
        {/* Left: Exit + Brand + Quiz Title */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/tests"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#5C564C] transition hover:border-[#14532D]/45 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#34A876]/45 dark:hover:text-[#F3EFE6]"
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
              <span className="hidden text-[#D4C9B4] dark:text-[#3A352D] sm:inline">
                /
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                  mode === 'exam'
                    ? 'border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    : 'border border-[#DED5C3] bg-[#EDE6D6] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#A39B8E]'
                }`}
              >
                {mode === 'exam' ? copy.examMode : copy.practiceMode}
              </span>
              <span className="metric-num hidden rounded border border-[#DED5C3] bg-[#FBF8F1] px-1.5 py-0.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] md:inline-block">
                {quiz.paper_type === 'GS_1'
                  ? 'GS-1 (+2.0 / -0.66)'
                  : 'CSAT (+2.5 / -0.83)'}
              </span>
            </div>
            <h1
              className={`truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-sm ${
                isHi ? 'font-devanagari' : ''
              }`}
            >
              {localizedTitle}
            </h1>
          </div>
        </div>

        {/* Right: Language + Theme Toggle + Focus + Timers + Mobile Palette Trigger + Desktop Submit */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageToggle compact />
          <ThemeToggle compact />

          {onToggleFocusMode && (
            <button
              type="button"
              onClick={onToggleFocusMode}
              aria-pressed={focusMode}
              title={isHi ? 'फोकस मोड (ध्यान भटकाव रहित)' : 'Enter Zen Focus Mode'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-stone-200/80 bg-[#FBF8F1] px-2.5 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/45 hover:text-[#1A1815] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#34A876]/45 dark:hover:text-[#F3EFE6]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className={`hidden sm:inline ${isHi ? 'font-devanagari' : ''}`}>
                {isHi ? 'फोकस' : 'Focus'}
              </span>
            </button>
          )}

          {/* Active Question Stopwatch (Desktop) */}
          <div
            className="metric-num hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 font-mono text-xs text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] md:flex"
            title="Accumulated time on this question"
          >
            <Timer className="h-3.5 w-3.5 text-[#5C564C] dark:text-[#A39B8E]" />
            <span>Q: {formatClock(questionSeconds)}</span>
          </div>

          {/* Exam Strict Countdown Timer */}
          {mode === 'exam' ? (
            <div
              className={`metric-num flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold sm:px-3 sm:text-sm ${
                isCriticalTime
                  ? 'animate-pulse border-[#B91C1C]/45 bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#E06C65]/50 dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]'
                  : isLowTime
                    ? 'border-[#B45309]/45 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/50 dark:bg-[#D99B43]/15 dark:text-[#D99B43]'
                    : 'border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]'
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
              className="flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 font-mono text-xs text-[#1A1815] tabular-nums dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#E5DFD3] md:hidden"
              title="Time spent on this question"
            >
              <Timer className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              <span>{formatClock(questionSeconds)}</span>
            </div>
          )}

          {/* Mobile Collapsible Palette Button */}
          <button
            type="button"
            onClick={onOpenMobilePalette}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1.5 text-xs font-medium text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/45 hidden"
            aria-label="Open question palette"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
            <span className="font-mono tabular-nums">
              {answeredCount}/{totalQuestions}
            </span>
          </button>

          {/* Desktop Submit Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onRequestSubmit}
            className={`hidden items-center gap-1.5 rounded-lg bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#2E2A25] active:scale-[0.98] disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] lg:inline-flex ${
              isHi ? 'font-devanagari' : ''
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? copy.submitting : copy.submitTest}
          </button>
        </div>
      </div>
    </header>
  );
}
