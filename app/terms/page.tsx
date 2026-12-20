import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Terms of Service — SahiTick',
  description:
    'Terms of Service governing account usage, Founding Seat digital access, fair use, and intellectual property on SahiTick (sahitick.in).',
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
      'Sharing a single paid Founding Seat login across multiple users, automated sessions, or commercial coaching batches is prohibited and may result in suspension of access without refund.',
    ],
  },
  {
    number: '03',
    title: 'One-Time Founding Seat Digital Access',
    paragraphs: [
      'SahiTick offers one-time season passes (such as the ₹399 Birthday Founding Seat GS-1 Full Pass and ₹599 Complete Founding Seat GS-1 + CSAT Pass). Purchases are one-time digital payments with zero automatic recurring renewals.',
      'Your Founding Seat grants access to unlocked diagnostic features, 15-Year PYQ archives, scheduled signature mocks, Mistake Vault, and Weekly Pulse reports for the UPSC CSE Prelims 2026 preparation cycle. New mocks and content modules are rolled out progressively during the season.',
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
    <div className="flex min-h-screen flex-col bg-[#090A0D] text-[#F5F5F7]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090A0D]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            <SahiTickLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101217] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition hover:border-emerald-500/35 hover:text-[#F5F5F7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
        <div className="border-b border-white/[0.07] pb-8">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-400">
            Legal Documentation
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-3 font-mono text-xs text-[#6B7280] tabular-nums">
            Effective Date: December 2026 · Platform: SahiTick (sahitick.in)
          </p>
        </div>

        <div className="mt-10 divide-y divide-white/[0.07]">
          {SECTIONS.map((sec) => (
            <section key={sec.number} className="py-7 first:pt-0">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                  {sec.number}
                </span>
                <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                  {sec.title}
                </h2>
              </div>
              <div className="mt-3 space-y-3 pl-7 text-sm leading-relaxed text-[#9CA3AF]">
                {sec.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04]">
          <div className="text-xs font-semibold text-[#F5F5F7]">
            Questions about these Terms?
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
            Contact our team at{' '}
            <a
              href="mailto:teamsahitick@gmail.com"
              className="font-mono text-emerald-400 hover:text-emerald-300"
            >
              teamsahitick@gmail.com
            </a>{' '}
            or visit our{' '}
            <Link
              href="/contact"
              className="text-[#F5F5F7] underline decoration-white/20 underline-offset-4 hover:decoration-emerald-400"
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
