import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  Globe,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export const metadata: Metadata = {
  title: 'Contact & Support — SahiTick',
  description:
    'Reach the SahiTick support team for account assistance, Razorpay billing queries, or UPSC Prelims diagnostic feedback.',
};

export default function ContactPage() {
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
        {/* Page Heading */}
        <div className="border-b border-[#DED5C3] pb-8 dark:border-[#2E2A24]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:text-[#34A876]">
            Support &amp; Billing Desk
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl">
            Contact SahiTick
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
            Direct, founder-monitored support for aspirants using{' '}
            <span className="font-mono font-medium text-[#1A1815] dark:text-[#F3EFE6]">
              sahitick.in
            </span>
            . Whether you have a billing question, a question-bank flag, or need
            help accessing your Founding Seat pass, write to us anytime.
          </p>
        </div>

        {/* Contact Details Grid */}
        <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#14532D]/25 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#34A876]">
              <Mail className="h-4 w-4" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
              Official Support Email
            </div>
            <a
              href="mailto:teamsahitick@gmail.com"
              className="mt-1.5 block font-mono text-sm font-semibold text-[#1A1815] transition hover:text-[#14532D] dark:text-[#F3EFE6] dark:hover:text-[#34A876]"
            >
              teamsahitick@gmail.com
            </a>
            <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Primary channel for account access, Razorpay order verification,
              refunds, and content feedback.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] transition hover:border-[#14532D]/40 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#EDE6D6] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#34A876]">
              <Clock className="h-4 w-4" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
              Response SLA
            </div>
            <div className="mt-1.5 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
              24–48 Business Hours
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Monday to Saturday (IST). Urgent payment-activation issues are
              prioritized within the same business day.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#EDE6D6] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#34A876]">
              <Globe className="h-4 w-4" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
              Platform Website
            </div>
            <a
              href="https://sahitick.in"
              className="mt-1.5 block font-mono text-sm font-semibold text-[#1A1815] transition hover:text-[#14532D] dark:text-[#F3EFE6] dark:hover:text-[#34A876]"
            >
              https://sahitick.in
            </a>
            <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Operated under the brand name{' '}
              <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
                SahiTick
              </strong>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#EDE6D6] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#34A876]">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C564C] dark:text-[#A39B8E]">
              Operating Location
            </div>
            <div className="mt-1.5 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              India
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Built and operated in India for UPSC Civil Services Examination
              aspirants nationwide.
            </p>
          </div>
        </section>

        {/* Billing Support Note */}
        <section className="mt-8 rounded-2xl border border-[#14532D]/30 bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#34A876]/30 dark:bg-[#1D1B18]">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#34A876]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                For Faster Billing &amp; Payment Resolution
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                If you are writing regarding a payment, activation check, or
                refund request, please include your{' '}
                <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
                  Razorpay Order ID
                </strong>{' '}
                (or Payment ID) and the{' '}
                <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
                  registered email address
                </strong>{' '}
                used on SahiTick. This allows our team to verify your
                transaction immediately and resolve it within 24–48 business
                hours.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
                <Link
                  href="/refund"
                  className="font-semibold text-[#14532D] transition hover:underline dark:text-[#34A876]"
                >
                  Read Refund Policy →
                </Link>
                <Link
                  href="/privacy"
                  className="font-medium text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                >
                  Privacy Policy →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
