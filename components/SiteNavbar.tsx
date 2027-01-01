'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  CalendarClock,
  ChevronDown,
  Compass,
  Layers,
  Menu,
  Search,
  X,
} from 'lucide-react';
import AuthHeaderActions from '@/components/auth/AuthHeaderActions';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import CommandPalette from '@/components/CommandPalette';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

interface StudyOsLink {
  href: string;
  en: string;
  hi: string;
  descEn: string;
  descHi: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const STUDY_OS_ITEMS: StudyOsLink[] = [
  {
    href: '/planner',
    en: 'Prelims Planner',
    hi: 'प्रीलिम्स प्लानर',
    descEn: 'Daily adaptive queue & mentor',
    descHi: 'दैनिक स्मार्ट क्यू और मेंटर',
    Icon: CalendarClock,
  },
  {
    href: '/explore',
    en: 'Topic Explorer',
    hi: 'टॉपिक एक्सप्लोरर',
    descEn: '242 micro-themes & PYQ bank',
    descHi: '242 माइक्रो-थीम व PYQ बैंक',
    Icon: Layers,
  },
  {
    href: '/mapping',
    en: 'Atlas / Mapping',
    hi: 'मैपिंग एटलस',
    descEn: 'Recall Mode · 823+ UPSC pins',
    descHi: '823+ UPSC लोकेशन व ड्रिल्स',
    Icon: Compass,
  },
  {
    href: '/mistake-vault',
    en: 'Mistake Vault',
    hi: 'मिस्टेक वॉल्ट',
    descEn: '-0.66 trap audit & spaced recall',
    descHi: '-0.66 ट्रैप ऑडिट व स्पेस्ड रिकॉल',
    Icon: BookMarked,
  },
];

export default function SiteNavbar() {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari' : '';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [studyOsOpen, setStudyOsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl+K');
  const studyOsRef = useRef<HTMLDivElement | null>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (
      typeof navigator !== 'undefined' &&
      /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
    ) {
      setShortcutLabel('⌘K');
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setStudyOsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!studyOsOpen && !mobileOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        studyOsOpen &&
        studyOsRef.current &&
        !studyOsRef.current.contains(event.target as Node)
      ) {
        setStudyOsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStudyOsOpen(false);
        setMobileOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [studyOsOpen, mobileOpen]);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const isRouteActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname?.startsWith(href) ?? false;

  const isStudyOsActive = STUDY_OS_ITEMS.some((item) =>
    isRouteActive(item.href)
  );

  const handleMouseEnterStudyOs = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setStudyOsOpen(true);
  };

  const handleMouseLeaveStudyOs = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setStudyOsOpen(false);
    }, 140);
  };

  return (
    <>
      <header
        data-focus-hide="true"
        className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#F6F1E7]/90 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-[#141311]/90"
      >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Clean Wordmark */}
        <Link href="/" className="flex min-w-0 shrink-0 items-center">
          <span className="sm:hidden">
            <SahiTickLogo compact />
          </span>
          <span className="hidden sm:inline-flex">
            <SahiTickLogo />
          </span>
        </Link>

        {/* Center: Minimalist 3-Item Desktop Navigation */}
        <nav
          aria-label="Primary"
          className={`hidden items-center gap-1 md:flex ${langFont}`}
        >
          {/* 1. Study OS Dropdown */}
          <div
            ref={studyOsRef}
            className="relative"
            onMouseEnter={handleMouseEnterStudyOs}
            onMouseLeave={handleMouseLeaveStudyOs}
          >
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={studyOsOpen}
              onClick={() => setStudyOsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                isStudyOsActive
                  ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                  : 'text-[#5C564C] hover:bg-[#EDE6D6]/65 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#1D1B18] dark:hover:text-[#F3EFE6]'
              }`}
            >
              <span>{isHi ? 'स्टडी OS' : 'Study OS'}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 opacity-75 transition-transform duration-150 ${
                  studyOsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {studyOsOpen && (
              <div
                role="menu"
                className="animate-popover-center absolute left-1/2 top-full z-50 mt-2 w-72 -translate-x-1/2 overflow-hidden rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-1.5 shadow-[0_10px_28px_rgba(26,24,21,0.09)] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:shadow-[0_14px_36px_rgba(0,0,0,0.42)]"
              >
                {STUDY_OS_ITEMS.map(({ href, en, hi, descEn, descHi, Icon }) => {
                  const active = isRouteActive(href);
                  return (
                    <Link
                      key={href}
                      role="menuitem"
                      href={href}
                      onClick={() => setStudyOsOpen(false)}
                      className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition ${
                        active
                          ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                          : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#26231E]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                          active
                            ? 'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                            : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold leading-tight">
                          {isHi ? hi : en}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? descHi : descEn}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1b. Atlas Recall Mode (top-level, high visibility) */}
          <Link
            href="/mapping"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              isRouteActive('/mapping')
                ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                : 'text-[#5C564C] hover:bg-[#EDE6D6]/65 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#1D1B18] dark:hover:text-[#F3EFE6]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            {isHi ? 'एटलस' : 'Atlas'}
          </Link>

          {/* 2. Tests */}
          <Link
            href="/tests"
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              isRouteActive('/tests')
                ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                : 'text-[#5C564C] hover:bg-[#EDE6D6]/65 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#1D1B18] dark:hover:text-[#F3EFE6]'
            }`}
          >
            {isHi ? 'टेस्ट्स' : 'Tests'}
          </Link>

          {/* 3. Pricing */}
          <Link
            href="/pricing"
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              isRouteActive('/pricing')
                ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                : 'text-[#5C564C] hover:bg-[#EDE6D6]/65 hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:bg-[#1D1B18] dark:hover:text-[#F3EFE6]'
            }`}
          >
            {isHi ? 'प्राइसिंग' : 'Pricing'}
          </Link>
        </nav>

        {/* Right: Quiet Controls + Compact Account Dropdown / Sign In */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label={isHi ? 'क्विक स्विचर खोलें' : 'Open quick switcher'}
            title={
              isHi
                ? 'पेज या 242 टॉपिक खोजें (Ctrl+K)'
                : 'Quick jump to pages & 242 micro-themes (Ctrl+K)'
            }
            className="hidden items-center gap-1.5 rounded-lg border border-stone-200/80 bg-[#FBF8F1] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:border-[#34A876]/45 dark:hover:text-[#F3EFE6] md:inline-flex"
          >
            <Search className="h-3 w-3 opacity-75" />
            <span>{shortcutLabel}</span>
          </button>
          <LanguageToggle compact />
          <ThemeToggle compact />
          <div className="hidden md:block">
            <AuthHeaderActions hidePricingLink />
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Minimalist Grouped Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-popover-in border-t border-stone-200/80 bg-[#F6F1E7] px-4 pb-5 pt-3 shadow-md dark:border-zinc-800/80 dark:bg-[#141311] md:hidden">
          <nav
            aria-label="Mobile primary"
            className={`space-y-4 ${langFont}`}
          >
            {/* Study OS Group */}
            <div>
              <div className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C564C] dark:text-[#A39B8E]">
                {isHi ? 'स्टडी OS' : 'Study OS'}
              </div>
              <div className="mt-1.5 space-y-1">
                {STUDY_OS_ITEMS.map(({ href, en, hi, descEn, descHi, Icon }) => {
                  const active = isRouteActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition ${
                        active
                          ? 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                          : 'text-[#1A1815] hover:bg-[#EDE6D6]/70 dark:text-[#F3EFE6] dark:hover:bg-[#1D1B18]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">
                          {isHi ? hi : en}
                        </span>
                        <span className="block text-[11px] text-[#5C564C] dark:text-[#A39B8E]">
                          {isHi ? descHi : descEn}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Primary Routes */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#DED5C3]/80 pt-3 dark:border-[#2E2A24]">
              <Link
                href="/tests"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  isRouteActive('/tests')
                    ? 'border-[#14532D]/40 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    : 'border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]'
                }`}
              >
                {isHi ? 'टेस्ट्स' : 'Tests'}
              </Link>
              <Link
                href="/pricing"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  isRouteActive('/pricing')
                    ? 'border-[#14532D]/40 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    : 'border-[#DED5C3] bg-[#FBF8F1] text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6]'
                }`}
              >
                {isHi ? 'प्राइसिंग' : 'Pricing'}
              </Link>
            </div>

            {/* Account Section */}
            <div className="border-t border-[#DED5C3]/80 pt-3 dark:border-[#2E2A24]">
              <AuthHeaderActions
                hidePricingLink
                variant="inline"
                onActionClick={() => setMobileOpen(false)}
              />
            </div>
          </nav>
        </div>
      )}
      </header>
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
