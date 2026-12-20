import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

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
            Data &amp; Security
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl">
            Privacy Policy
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
            Privacy &amp; Data Deletion Contact
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
            For any privacy inquiry, email opt-out, or account deletion request,
            write to{' '}
            <a
              href="mailto:teamsahitick@gmail.com"
              className="font-mono font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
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
