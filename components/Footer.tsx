import React from 'react';
import Link from 'next/link';
import SahiTickLogo from '@/components/brand/SahiTickLogo';

const PRODUCT_LINKS = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/weekly-reports', label: 'Weekly Pulse' },
  { href: '/contact', label: 'Contact' },
] as const;

const LEGAL_LINKS = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/refund', label: 'Refunds' },
] as const;

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#090A0D]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          {/* Brand & Tagline */}
          <div className="max-w-sm space-y-3">
            <Link href="/" className="inline-flex items-center">
              <SahiTickLogo />
            </Link>
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              Precision negative-marking diagnostics for serious UPSC Prelims
              aspirants.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280]">
              <a
                href="mailto:teamsahitick@gmail.com"
                className="font-mono text-[11px] text-[#9CA3AF] transition hover:text-emerald-400"
              >
                teamsahitick@gmail.com
              </a>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">sahitick.in</span>
            </div>
          </div>

          {/* Horizontal Link Groups */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-12">
            <div>
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                Platform
              </div>
              <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9CA3AF]">
                {PRODUCT_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition hover:text-[#F5F5F7]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                Legal &amp; Trust
              </div>
              <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9CA3AF]">
                {LEGAL_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition hover:text-[#F5F5F7]"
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
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/[0.06] pt-6 text-[11px] text-[#6B7280] sm:flex-row sm:items-center">
          <span>© 2026 SahiTick. All rights reserved.</span>
          <span>
            Independent UPSC CSE Prelims preparation platform — not affiliated
            with UPSC.
          </span>
        </div>
      </div>
    </footer>
  );
}
