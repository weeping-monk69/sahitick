'use client';

import React from 'react';

interface TrapHighlighterProps {
  text: string;
  trapKeywords: string[];
  active: boolean;
  lightSurface?: boolean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renders text and, when `active` is true (Practice mode post-check),
 * highlights every examiner `trap_keywords` match inline in red.
 */
export default function TrapHighlighter({
  text,
  trapKeywords,
  active,
  lightSurface = false,
}: TrapHighlighterProps) {
  if (!active || !trapKeywords || trapKeywords.length === 0) {
    return <>{text}</>;
  }

  const cleaned = trapKeywords
    .map((k) => k.trim())
    .filter((k) => k.length > 0)
    .sort((a, b) => b.length - a.length);

  if (cleaned.length === 0) {
    return <>{text}</>;
  }

  const pattern = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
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
            className={
              lightSurface
                ? 'rounded bg-rose-100 px-1 py-0.5 font-medium text-rose-800 ring-1 ring-inset ring-rose-300/80 underline decoration-rose-500/70 decoration-wavy underline-offset-2'
                : 'rounded bg-rose-500/25 px-1 py-0.5 font-medium text-rose-200 ring-1 ring-inset ring-rose-500/50 underline decoration-rose-400/80 decoration-wavy underline-offset-2'
            }
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}
