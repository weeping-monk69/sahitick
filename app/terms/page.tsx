import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export const metadata: Metadata = {
  title: 'Terms of Service — SahiTick',
  description:
    'Terms of Service governing account usage, one-time Prelims digital passes, fair use, and intellectual property on SahiTick (sahitick.in).',
};

const SECTIONS = [
  {
    number: '01',
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing or creating an account on SahiTick (https://sahitick.in), you agree to be bound by these Terms of Service and our Privacy and Refund Policies. If you do not agree with any part of these terms, please discontinue use of the platform.',
    ],
  },
  {
    number: '02',
    title: 'Account Rules & Eligibility',
    paragraphs: [
      'You are responsible for maintaining the confidentiality of your login credentials and for all activity conducted under your account. Accounts are strictly personal and issued for individual exam preparation.',
      'Sharing a single paid SahiTick pass login across multiple users, automated sessions, or commercial coaching batches is prohibited and may result in suspension of access.',
    ],
  },
  {
    number: '03',
    title: 'One-Time Digital Prelims Access',
    paragraphs: [
      'SahiTick offers one-time season passes (such as the ₹399 GS-1 Foundation Pass and ₹699 Complete Prelims Pass). Purchases are one-time digital payments with zero automatic recurring renewals.',
      'Your pass grants access to unlocked diagnostic features, 15-Year PYQ archives, scheduled signature mocks, Mistake Vault, and Weekly Pulse reports (plus Full-Season Current Affairs Engine, Around-PYQ theme drills, and Complete CSAT Qualifier Vault on the ₹699 Complete Prelims Pass) for the UPSC CSE Prelims 2027 preparation cycle. New mocks and content modules are rolled out progressively during the season.',
    ],
  },
  {
    number: '04',
    title: 'Fair Use & Prohibition on Scraping or Redistribution',
    paragraphs: [
      'All diagnostic frameworks, Around-PYQ satellite questions, explanations, trap-keyword annotations, UI designs, and 8-Signal analytics on SahiTick are proprietary intellectual property of SahiTick (excluding verbatim public-domain UPSC examination questions, which remain public examination material).',
      'You may not scrape, crawl, bulk-download, screenshot-compile, resell, repost on Telegram channels, or commercially redistribute SahiTick questions, explanations, or diagnostic outputs without written permission.',
    ],
  },
  {
    number: '05',
    title: 'Independent Exam Preparation Disclaimer',
    paragraphs: [
      'SahiTick is an independent educational technology and diagnostic analytics platform. SahiTick is NOT affiliated with, endorsed by, sponsored by, or officially connected to the Union Public Service Commission (UPSC) or any Government of India body.',
      'Diagnostic scores, recoverable-mark estimates, and 50-50 expected-value projections are statistical study aids based on your practice telemetry and do not guarantee specific results in the official UPSC Civil Services Examination.',
    ],
  },
  {
    number: '06',
    title: 'Service Availability & Modifications',
    paragraphs: [
      'We strive to maintain high availability and accuracy across all tests and analytics. We reserve the right to update question explanations, improve scoring models, perform scheduled maintenance, or revise pricing for future cohorts without affecting already-purchased active passes.',
    ],
  },
  {
    number: '07',
    title: 'Governing Law & Dispute Resolution',
    paragraphs: [
      'These Terms of Service are governed by and construed in accordance with the laws of India. Any disputes arising out of or relating to your use of SahiTick shall be subject to the exclusive jurisdiction of the competent courts in India.',
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <header className="sticky top-0 z-40 border-b border-[#DED5C3] bg-[#F6F1E7]/85 backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#141311]/85">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <SahiTickLogo />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageToggle compact />
            <ThemeToggle compact />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#5C564C] transition hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
        <div className="border-b border-[#DED5C3] pb-8 dark:border-[#2E2A24]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
            Legal Documentation
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-3 font-mono text-xs text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
            Effective Date: December 2026 · Platform: SahiTick (sahitick.in)
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#DED5C3] dark:divide-[#2E2A24]">
          {SECTIONS.map((sec) => (
            <section key={sec.number} className="py-7 first:pt-0">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                  {sec.number}
                </span>
                <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                  {sec.title}
                </h2>
              </div>
              <div className="mt-3 space-y-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                {sec.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <div className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            Questions about these Terms?
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
            Contact our team at{' '}
            <a
              href="mailto:team@sahitick.in"
              className="font-mono font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
            >
              team@sahitick.in
            </a>{' '}
            or visit our{' '}
            <Link
              href="/contact"
              className="font-medium text-[#1A1815] underline decoration-[#DED5C3] underline-offset-4 hover:decoration-[#14532D] dark:text-[#F3EFE6] dark:decoration-[#3A352D] dark:hover:decoration-[#34A876]"
            >
              Contact page
            </Link>
            .
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
