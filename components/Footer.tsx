'use client';

import React from 'react';
import Link from 'next/link';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { uiCopy } from '@/lib/i18n/uiCopy';

export default function Footer() {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const copy = uiCopy[lang].footer;
  const langFont = isHi ? 'font-devanagari' : '';

  const productLinks = [
    { href: '/explore', label: isHi ? 'सिलेबस ट्रेंड्स' : 'Explore Trends' },
    { href: '/mapping', label: isHi ? 'मैपिंग हब' : 'Mapping Hub' },
    { href: '/pricing', label: copy.pricing },
    { href: '/weekly-reports', label: copy.weeklyPulse },
    { href: '/contact', label: copy.contact },
  ];

  const legalLinks = [
    { href: '/terms', label: copy.terms },
    { href: '/privacy', label: copy.privacy },
    { href: '/refund', label: copy.refunds },
  ];

  return (
    <footer className="border-t border-[#DED5C3] bg-[#EDE6D6]/50 dark:border-[#2E2A24] dark:bg-[#141311]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          {/* Brand & Tagline */}
          <div className="max-w-sm space-y-3">
            <Link href="/" className="inline-flex items-center">
              <SahiTickLogo />
            </Link>
            <p
              className={`text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
            >
              {copy.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C564C] dark:text-[#A39B8E]">
              <a
                href="mailto:team@sahitick.in"
                className="font-mono text-[11px] font-medium text-[#1A1815] transition hover:text-[#14532D] dark:text-[#E5DFD3] dark:hover:text-[#34A876]"
              >
                team@sahitick.in
              </a>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">sahitick.in</span>
            </div>
          </div>

          {/* Horizontal Link Groups */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-12">
            <div>
              <div
                className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E] ${
                  isHi ? 'font-devanagari normal-case tracking-normal' : ''
                }`}
              >
                {copy.platform}
              </div>
              <ul
                className={`mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
              >
                {productLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div
                className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E] ${
                  isHi ? 'font-devanagari normal-case tracking-normal' : ''
                }`}
              >
                {copy.legalTrust}
              </div>
              <ul
                className={`mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C564C] dark:text-[#A39B8E] ${langFont}`}
              >
                {legalLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition hover:text-[#1A1815] dark:hover:text-[#F3EFE6]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Hairline */}
        <div
          className={`mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#DED5C3] pt-6 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E] sm:flex-row sm:items-center ${langFont}`}
        >
          <span>{copy.copyright}</span>
          <span>{copy.disclaimer}</span>
        </div>
      </div>
    </footer>
  );
}
