'use client';

import React from 'react';
import { isBlockedTrapKeyword } from '@/lib/trapKeywords';

interface TrapHighlighterProps {
  text: string;
  trapKeywords: string[];
  active: boolean;
  lightSurface?: boolean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPatternToken(kw: string): string {
  const escaped = escapeRegExp(kw);
  const startsAscii = /^[A-Za-z0-9]/.test(kw);
  const endsAscii = /[A-Za-z0-9]$/.test(kw);
  return `${startsAscii ? '\\b' : ''}${escaped}${endsAscii ? '\\b' : ''}`;
}

/**
 * Renders text and, when `active` is true, highlights every valid examiner
 * `trap_keywords` match inline in terracotta/vermilion with word-boundary safety.
 */
export default function TrapHighlighter({
  text,
  trapKeywords,
  active,
}: TrapHighlighterProps) {
  if (!active || !trapKeywords || trapKeywords.length === 0) {
    return <>{text}</>;
  }

  const cleaned = trapKeywords
    .map((k) => k.trim())
    .filter((k) => k.length > 0 && !isBlockedTrapKeyword(k))
    .sort((a, b) => b.length - a.length);

  if (cleaned.length === 0) {
    return <>{text}</>;
  }

  const pattern = new RegExp(`(${cleaned.map(buildPatternToken).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, index) => {
        const isMatch = cleaned.some(
          (kw) => kw.toLowerCase() === part.toLowerCase()
        );
        if (!isMatch) {
          return <React.Fragment key={index}>{part}</React.Fragment>;
        }
        return (
          <mark
            key={index}
            title="Examiner Trap Keyword"
            className="rounded bg-[#B91C1C]/12 px-1 py-0.5 font-medium text-[#991B1B] ring-1 ring-inset ring-[#B91C1C]/30 underline decoration-[#B91C1C]/70 decoration-wavy underline-offset-2 dark:bg-[#E06C65]/22 dark:text-[#F6C3BF] dark:ring-[#E06C65]/45 dark:decoration-[#E06C65]/80"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}
