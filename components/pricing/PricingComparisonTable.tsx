'use client';

import React from 'react';
import { Check, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { uiCopy } from '@/lib/i18n/uiCopy';

function ComparisonCell({
  value,
  isCompleteColumn = false,
  bodyLangFont,
}: {
  value: boolean | string;
  isCompleteColumn?: boolean;
  bodyLangFont: string;
}) {
  if (value === true) {
    return (
      <span
        aria-label="Included"
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full sm:h-7 sm:w-7 ${
          isCompleteColumn
            ? 'bg-[#14532D] text-[#FBF8F1] shadow-[0_1px_4px_rgba(20,83,45,0.28)] dark:bg-[#34A876] dark:text-[#141311]'
            : 'bg-[#14532D]/14 text-[#14532D] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]'
        }`}
      >
        <Check className="h-3.5 w-3.5 stroke-[2.75]" />
      </span>
    );
  }

  if (value === false) {
    return (
      <span
        aria-label="Not included"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C] dark:bg-[#E06C65]/14 dark:text-[#E06C65] sm:h-7 sm:w-7"
      >
        <X className="h-3.5 w-3.5 stroke-[2.5]" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border border-[#DED5C3] bg-[#EDE6D6]/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#C5BEB2] sm:text-[11px] ${bodyLangFont}`}
    >
      {value}
    </span>
  );
}

export function TryFreeReassuranceNote({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  return (
    <div
      className={`rounded-2xl border border-[#14532D]/25 bg-[#FBF8F1] shadow-[0_1px_2px_rgba(26,24,21,0.04)] dark:border-[#34A876]/30 dark:bg-[#1D1B18] ${
        compact ? 'p-3.5 sm:p-4' : 'mx-auto mt-8 max-w-4xl p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
        <div className="min-w-0">
          <div
            className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876] ${
              isHi ? 'font-devanagari normal-case tracking-normal text-xs' : ''
            }`}
          >
            {copy.tryFreeTitle}
          </div>
          <p
            className={`mt-1 leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${
              compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-[13px]'
            } ${bodyLangFont}`}
          >
            {copy.tryFreeNote}
          </p>
        </div>
      </div>
    </div>
  );
}

export function PricingComparisonTable({
  gsPriceDisplay = '₹399',
  completePriceDisplay = '₹699',
}: {
  gsPriceDisplay?: string;
  completePriceDisplay?: string;
}) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const displayHeadingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';
  const bodyLangFont = isHi ? 'font-devanagari' : '';

  return (
    <section
      id="compare-plans"
      aria-label={copy.compareTitle}
      className="mx-auto mt-10 max-w-5xl scroll-mt-24 sm:mt-12"
    >
      <div className="text-center">
        <h3
          className={`text-2xl leading-tight text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${displayHeadingFont}`}
        >
          {copy.compareTitle}
        </h3>
        <p
          className={`mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${bodyLangFont}`}
        >
          {copy.compareSubtitle}
        </p>
      </div>

      {/* Always-visible side-by-side comparison table (fits cleanly on mobile & desktop) */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] shadow-[0_4px_20px_rgba(26,24,21,0.06)] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:shadow-[0_18px_48px_rgba(0,0,0,0.35)]">
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-[54%] sm:w-[56%]" />
            <col className="w-[22%] sm:w-[21%]" />
            <col className="w-[24%] sm:w-[23%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-[#DED5C3] dark:border-[#2E2A24]">
              <th
                scope="col"
                className={`bg-[#EDE6D6]/75 px-3 py-3.5 align-bottom font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E] sm:px-5 sm:py-4 sm:text-[11px] ${
                  isHi
                    ? 'font-devanagari normal-case tracking-normal text-xs'
                    : ''
                }`}
              >
                {copy.tableFeature}
              </th>
              <th
                scope="col"
                className="bg-[#EDE6D6]/75 px-2 py-3.5 text-center align-bottom dark:bg-[#26231E] sm:px-4 sm:py-4"
              >
                <div
                  className={`text-[11px] font-semibold text-[#5C564C] dark:text-[#A39B8E] sm:text-xs ${bodyLangFont}`}
                >
                  {copy.tableGs}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6] sm:text-base">
                  {gsPriceDisplay}
                </div>
              </th>
              <th
                scope="col"
                className="border-l border-[#14532D]/25 bg-[#14532D]/[0.11] px-2 py-3.5 text-center align-bottom dark:border-[#34A876]/30 dark:bg-[#34A876]/[0.16] sm:px-4 sm:py-4"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-[#14532D] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                  <Sparkles className="hidden h-2.5 w-2.5 sm:inline" />
                  {copy.tablePopularTag}
                </span>
                <div
                  className={`mt-1 text-[11px] font-bold text-[#14532D] dark:text-[#6EE7B7] sm:text-xs ${bodyLangFont}`}
                >
                  {copy.tableComplete}
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-[#14532D] tabular-nums dark:text-[#6EE7B7] sm:text-base">
                  {completePriceDisplay}
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#DED5C3]/80 dark:divide-[#2E2A24]">
            {copy.comparisonRows.map((row) => (
              <tr
                key={row.feature}
                className={`transition ${
                  row.highlight
                    ? 'bg-[#14532D]/[0.025] dark:bg-[#34A876]/[0.03]'
                    : ''
                } hover:bg-[#EDE6D6]/35 dark:hover:bg-[#26231E]/55`}
              >
                <td className="px-3 py-3.5 align-middle sm:px-5 sm:py-4">
                  <div
                    className={`text-xs font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${bodyLangFont}`}
                  >
                    {row.feature}
                  </div>
                  {row.detail && (
                    <div
                      className={`mt-0.5 text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                    >
                      {row.detail}
                    </div>
                  )}
                </td>
                <td className="px-2 py-3.5 text-center align-middle sm:px-4 sm:py-4">
                  <ComparisonCell
                    value={row.gsPro}
                    bodyLangFont={bodyLangFont}
                  />
                </td>
                <td className="border-l border-[#14532D]/20 bg-[#14532D]/[0.06] px-2 py-3.5 text-center align-middle dark:border-[#34A876]/25 dark:bg-[#34A876]/[0.09] sm:px-4 sm:py-4">
                  <ComparisonCell
                    value={row.completePro}
                    isCompleteColumn
                    bodyLangFont={bodyLangFont}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
