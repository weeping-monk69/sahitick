'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  History,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import type { PlannerCheckinRecord } from '@/lib/plannerEngine';

export interface LatestMentorFeedback {
  mentor_reply: string;
  applied_changes: string[];
  engine_mode: 'ai' | 'smart_rules';
}

interface PlannerMentorBarProps {
  submitting: boolean;
  latestFeedback: LatestMentorFeedback | null;
  recentCheckins: PlannerCheckinRecord[];
  onSubmitCheckin: (message: string) => Promise<void> | void;
}

const STARTER_CHIPS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Low energy (1.5h)',
    prompt: 'Aaj low energy hai, sirf 1.5 hr light revision rakh do',
  },
  {
    label: 'Missed 2 days',
    prompt: '2 din gap ho gaya, calm warm-up se restart karna hai',
  },
  {
    label: 'Polity mock tomorrow',
    prompt: 'Kal Polity mock hai, aaj sirf Polity revision aur PYQs rakh do',
  },
];

export default function PlannerMentorBar({
  submitting,
  latestFeedback,
  recentCheckins,
  onSubmitCheckin,
}: PlannerMentorBarProps) {
  const [message, setMessage] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submitting) return;
    setMessage('');
    await onSubmitCheckin(trimmed);
  };

  const handleChipClick = async (prompt: string) => {
    if (submitting) return;
    await onSubmitCheckin(prompt);
  };

  const lastThree = recentCheckins.slice(0, 3);

  return (
    <section aria-label="Tell Your Planner" className="space-y-2">
      {/* Sleek 1-Line Mentor Input Bar */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex items-center gap-2 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-1.5 pl-3.5 shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#2E2A24] dark:bg-[#1D1B18]"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
        <input
          type="text"
          value={message}
          disabled={submitting}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell your planner what changed today… (e.g. 'Only 1.5h today', 'Polity mock tomorrow')"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-[#1A1815] placeholder:text-[#5C564C]/80 focus:outline-none disabled:opacity-60 dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]/80"
        />
        <button
          type="submit"
          disabled={submitting || message.trim().length < 2}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] disabled:opacity-45 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2]"
        >
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3 w-3" />
          )}
          <span className="hidden sm:inline">Adjust</span>
        </button>
      </form>

      {/* Quiet Quick-Prompt Line + Collapsed History Disclosure */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {STARTER_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={submitting}
              onClick={() => void handleChipClick(chip.prompt)}
              className="rounded-lg border border-[#DED5C3]/80 bg-[#FBF8F1]/80 px-2 py-0.5 text-[11px] font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] disabled:opacity-50 dark:border-[#2E2A24] dark:bg-[#1D1B18]/80 dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {lastThree.length > 0 && (
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
          >
            <History className="h-3 w-3" />
            <span>Check-ins ({lastThree.length})</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${
                historyOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}
      </div>

      {/* Crisp Mentor Reply Card */}
      {latestFeedback && (
        <div className="rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.06] px-3.5 py-3 dark:border-[#34A876]/35 dark:bg-[#34A876]/10">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
              Mentor Adjusted Queue
            </span>
            <span className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
              {latestFeedback.engine_mode === 'ai'
                ? 'AI Mentor'
                : 'Smart Rules'}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
            {latestFeedback.mentor_reply}
          </p>
          {latestFeedback.applied_changes.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {latestFeedback.applied_changes.map((change) => (
                <span
                  key={change}
                  className="inline-flex items-center gap-1 rounded-md border border-[#14532D]/25 bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10px] font-medium text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#141311] dark:text-[#6EE7B7]"
                >
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {change}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Collapsed Recent Check-Ins Drawer */}
      {historyOpen && lastThree.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          {lastThree.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-[#DED5C3]/70 bg-[#F6F1E7] px-3 py-2 text-xs dark:border-[#2E2A24] dark:bg-[#141311]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                  &ldquo;{item.user_message}&rdquo;
                </span>
                <span className="font-mono text-[10px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                  {item.checkin_date}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                {item.mentor_reply}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
