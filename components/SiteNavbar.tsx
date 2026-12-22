'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

interface NavItem {
  href: string;
  en: string;
  hi: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', en: 'Home', hi: 'होम' },
  { href: '/explore', en: 'Explore', hi: 'सिलेबस ट्रेंड्स' },
  { href: '/mapping', en: 'Mapping', hi: 'मैपिंग हब' },
  { href: '/tests', en: 'Tests', hi: 'टेस्ट लाइब्रेरी' },
  { href: '/mistake-vault', en: 'Mistake Vault', hi: 'मिस्टेक वॉल्ट' },
  { href: '/pricing', en: 'Pricing', hi: 'प्राइसिंग' },
];

export default function SiteNavbar() {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const isHi = lang === 'hi';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname?.startsWith(href) ?? false;

  return (
    <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/90 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <Link href="/" className="flex min-w-0 shrink-0 items-center">
          <SahiTickLogo />
        </Link>

        <nav
          aria-label="Primary"
          className={`hidden items-center gap-5 text-sm font-medium md:flex lg:gap-7 ${
            isHi ? 'font-devanagari' : ''
          }`}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`transition ${
                isActive(item.href)
                  ? 'text-[#14532D] dark:text-[#34A876]'
                  : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
              }`}
            >
              {isHi ? item.hi : item.en}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageToggle compact />
          <ThemeToggle compact />
          <div className="hidden md:block">
            <AuthHeaderActions hidePricingLink />
          </div>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#DED5C3] bg-[#F6F1E7] px-4 pb-5 pt-3 dark:border-[#2E2A24] dark:bg-[#141311] md:hidden">
          <nav
            aria-label="Mobile primary"
            className={`flex flex-col ${isHi ? 'font-devanagari' : ''}`}
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[52px] items-center border-b border-[#DED5C3]/70 text-base font-medium dark:border-[#2E2A24] ${
                  isActive(item.href)
                    ? 'text-[#14532D] dark:text-[#34A876]'
                    : 'text-[#1A1815] dark:text-[#F3EFE6]'
                }`}
              >
                {isHi ? item.hi : item.en}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between gap-3">
            <LanguageToggle />
            <AuthHeaderActions hidePricingLink />
          </div>
        </div>
      )}
    </header>
  );
}
