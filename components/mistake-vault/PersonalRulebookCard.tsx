'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookCheck, ShieldAlert } from 'lucide-react';
import type { PersonalRulebookResult } from '@/lib/mistakeVaultEngine';

interface PersonalRulebookCardProps {
  rulebook: PersonalRulebookResult;
}

export default function PersonalRulebookCard({
  rulebook,
}: PersonalRulebookCardProps) {
  return (
    <section className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
            <BookCheck className="h-3.5 w-3.5" />
            PERSONAL EXAM-HALL RULEBOOK · DATA-BACKED
          </div>
          <h3 className="mt-1 font-serif text-lg font-medium text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl">
            Your Non-Negotiable Prelims Decision Rules
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
          Based on {rulebook.attemptedCount} real attempt
          {rulebook.attemptedCount === 1 ? '' : 's'}
        </span>
      </div>

      {!rulebook.hasEnoughData ? (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-dashed border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#D99B43]" />
            <div>
              <div className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                Need {rulebook.minRequired - rulebook.attemptedCount} more
                attempted question
                {rulebook.minRequired - rulebook.attemptedCount === 1
                  ? ''
                  : 's'}{' '}
                to unlock honest rules
              </div>
              <p className="mt-0.5 text-[#5C564C] dark:text-[#A39B8E]">
                We never fabricate exam-hall rules from thin data. Solve at
                least {rulebook.minRequired} questions across `/explore` or a
                diagnostic mock to generate your personal 50-50 EV, blind-skip,
                and option-lock thresholds.
              </p>
            </div>
          </div>
          <Link
            href="/explore"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
          >
            Practice PYQs
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <ol className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {rulebook.rules.map((rule, idx) => (
            <li
              key={rule.id}
              className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#34A876]">
                  Rule #{idx + 1}
                </span>
                <span className="rounded-md border border-[#B45309]/30 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#92400E] tabular-nums dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#F3D19B]">
                  {rule.metricBadge}
                </span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {rule.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#1A1815]/90 dark:text-[#E5DFD3]">
                {rule.ruleText}
              </p>
              <p className="mt-1.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                Telemetry: {rule.evidence}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
