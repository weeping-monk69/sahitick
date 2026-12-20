import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Privacy Policy — SahiTick',
  description:
    'How SahiTick collects, stores, and protects aspirant account data, diagnostic telemetry, Razorpay payments, and weekly emails.',
};

const SECTIONS = [
  {
    number: '01',
    title: 'Account & Authentication Data (Supabase Auth & Google OAuth)',
    paragraphs: [
      'When you sign in to SahiTick via Google OAuth, Magic Link, or email and password, we authenticate your session using Supabase Auth. We store only the basic profile identifiers required to run your workspace: your email address, display name, plan entitlement tier, and email notification preference.',
      'Database access is protected by PostgreSQL Row-Level Security (RLS) so that your attempts, Mistake Vault entries, and weekly reports remain strictly scoped to your authenticated account.',
    ],
  },
  {
    number: '02',
    title: 'Diagnostic Attempt & Behavioral Telemetry Storage',
    paragraphs: [
      'To generate your 8-Signal Post-Mortem Report, 50-50 ROI audit, and Mistake Vault, SahiTick records in-quiz interactions during your test attempts: selected options, statement-marking states, struck-out eliminations, confidence tags, option-switch sequences, and time spent per question.',
      'This telemetry is used exclusively to compute your personal diagnostic feedback, build targeted Fix-My-Leaks drills, and improve aggregated exam calibration. We never sell or rent your personal data or study history to third parties.',
    ],
  },
  {
    number: '03',
    title: 'Secure Payment Processing via Razorpay',
    paragraphs: [
      'All Founding Seat payments are processed securely through Razorpay. SahiTick does NOT collect, process, or store your debit/credit card numbers, CVV, UPI PINs, or net-banking credentials on our servers.',
      'We store only payment verification references (such as Razorpay Order ID, Payment ID, plan tier, and verified payment status) strictly to activate your pass and assist with billing support or refunds.',
    ],
  },
  {
    number: '04',
    title: 'Weekly Pulse Emails (Resend) & Opt-Out',
    paragraphs: [
      'For opted-in users, SahiTick delivers automated Sunday Weekly Pulse diagnostic summaries and transactional authentication emails via Resend. You may opt out of Weekly Pulse digests at any time via your account settings or by emailing teamsahitick@gmail.com.',
    ],
  },
  {
    number: '05',
    title: 'Cookies & Local Storage',
    paragraphs: [
      'SahiTick uses essential session cookies for authentication and browser local storage to preserve in-progress quiz telemetry and offline preview state. We do not deploy invasive third-party advertising trackers.',
    ],
  },
  {
    number: '06',
    title: 'Data Retention & Account Deletion Requests',
    paragraphs: [
      'You retain full control over your account data. To request an export or permanent deletion of your SahiTick account, attempt telemetry, and Mistake Vault records, send an email from your registered address to teamsahitick@gmail.com. Verified deletion requests are processed within 7 business days (subject to statutory billing-record retention requirements).',
    ],
  },
] as const;

export default function PrivacyPage() {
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
            Data &amp; Security
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-4xl">
            Privacy Policy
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
            Privacy &amp; Data Deletion Contact
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
            For any privacy inquiry, email opt-out, or account deletion request,
            write to{' '}
            <a
              href="mailto:teamsahitick@gmail.com"
              className="font-mono text-emerald-400 hover:text-emerald-300"
            >
              teamsahitick@gmail.com
            </a>
            .
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
