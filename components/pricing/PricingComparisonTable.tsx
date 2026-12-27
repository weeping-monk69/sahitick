'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, ChevronDown, X } from 'lucide-react';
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
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
          isCompleteColumn
            ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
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
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#DED5C3]/55 text-[#5C564C]/70 dark:bg-[#26231E] dark:text-[#A39B8E]/60"
      >
        <X className="h-3 w-3 stroke-[2.25]" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border border-[#DED5C3] bg-[#EDE6D6]/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C564C] dark:border-[#3A352D] dark:bg-[#26231E] dark:text-[#C5BEB2] ${bodyLangFont}`}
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
      className={`rounded-2xl border border-[#14532D]/20 bg-[#FBF8F1] dark:border-[#34A876]/25 dark:bg-[#1D1B18] ${
        compact ? 'p-3.5 sm:p-4' : 'mx-auto mt-8 max-w-5xl p-4 sm:p-5'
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
  defaultOpen = false,
}: {
  gsPriceDisplay?: string;
  completePriceDisplay?: string;
  defaultOpen?: boolean;
}) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].pricing;
  const bodyLangFont = isHi ? 'font-devanagari' : '';
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      id="compare-plans"
      aria-label={copy.compareTitle}
      className="mx-auto mt-8 max-w-5xl scroll-mt-24"
    >
      <div className="overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#EDE6D6]/40 dark:hover:bg-[#26231E]/50"
        >
          <div>
            <div
              className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
            >
              {isHi
                ? 'सभी फीचर्स की तुलना करें (Free · ₹399 · ₹699)'
                : 'Compare All Features (Free · ₹399 · ₹699)'}
            </div>
            <div
              className={`mt-0.5 text-xs text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
            >
              {copy.compareSubtitle}
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#5C564C] transition-transform dark:text-[#A39B8E] ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div className="overflow-x-auto border-t border-[#DED5C3] dark:border-[#2E2A24]">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <colgroup>
                <col className="w-[46%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-[#DED5C3] dark:border-[#2E2A24]">
                  <th
                    scope="col"
                    className={`bg-[#EDE6D6]/60 px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C564C] dark:bg-[#26231E] dark:text-[#A39B8E] ${bodyLangFont}`}
                  >
                    {copy.tableFeature}
                  </th>
                  <th
                    scope="col"
                    className="bg-[#EDE6D6]/60 px-2 py-3 text-center dark:bg-[#26231E]"
                  >
                    <div
                      className={`text-[11px] font-semibold text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                    >
                      {copy.tableFree}
                    </div>
                    <div className="font-mono text-xs font-bold text-[#1A1815] dark:text-[#F3EFE6]">
                      ₹0
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="bg-[#EDE6D6]/60 px-2 py-3 text-center dark:bg-[#26231E]"
                  >
                    <div
                      className={`text-[11px] font-semibold text-[#5C564C] dark:text-[#A39B8E] ${bodyLangFont}`}
                    >
                      {copy.tableGs}
                    </div>
                    <div className="font-mono text-xs font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                      {gsPriceDisplay}
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="border-l border-[#14532D]/20 bg-[#14532D]/[0.08] px-2 py-3 text-center dark:border-[#34A876]/25 dark:bg-[#34A876]/[0.12]"
                  >
                    <div
                      className={`text-[11px] font-bold text-[#14532D] dark:text-[#6EE7B7] ${bodyLangFont}`}
                    >
                      {copy.tableComplete}
                    </div>
                    <div className="font-mono text-xs font-bold text-[#14532D] tabular-nums dark:text-[#6EE7B7]">
                      {completePriceDisplay}
                    </div>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#DED5C3]/75 dark:divide-[#2E2A24]">
                {copy.comparisonRows.map((row) => (
                  <tr
                    key={row.feature}
                    className="transition hover:bg-[#EDE6D6]/30 dark:hover:bg-[#26231E]/45"
                  >
                    <td className="px-4 py-3 align-middle">
                      <div
                        className={`text-xs font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${bodyLangFont}`}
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
                    <td className="px-2 py-3 text-center align-middle">
                      <ComparisonCell
                        value={row.free}
                        bodyLangFont={bodyLangFont}
                      />
                    </td>
                    <td className="px-2 py-3 text-center align-middle">
                      <ComparisonCell
                        value={row.gsPro}
                        bodyLangFont={bodyLangFont}
                      />
                    </td>
                    <td className="border-l border-[#14532D]/15 bg-[#14532D]/[0.04] px-2 py-3 text-center align-middle dark:border-[#34A876]/20 dark:bg-[#34A876]/[0.06]">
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
        )}
      </div>
    </section>
  );
}
