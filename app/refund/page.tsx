import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy — SahiTick',
  description:
    'Transparent cancellation and 7-day refund policy for SahiTick one-time digital passes processed via Razorpay.',
};

const ELIGIBLE_CASES = [
  {
    title: 'Duplicate Charges',
    detail:
      'If your card, UPI, or bank account was accidentally debited more than once for the same Founding Seat pass, the duplicate payment is refunded in full.',
  },
  {
    title: 'Payment Debited Without Plan Activation',
    detail:
      'If money was deducted during checkout but your SahiTick Pro entitlement did not activate and cannot be reconciled promptly upon verification.',
  },
  {
    title: 'Unresolved Technical Access Issues',
    detail:
      'If a verified technical issue on SahiTick prevents you from accessing core paid diagnostics and our support team cannot resolve it within 48 business hours.',
  },
] as const;

export default function RefundPage() {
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
            Billing Transparency
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="mt-3 font-mono text-xs text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
            Effective Date: December 2026 · Platform: SahiTick (sahitick.in)
          </p>
        </div>

        {/* At-a-Glance Summary Cards */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Auto-Renewal
            </div>
            <div className="mt-2 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
              One-Time Digital Season Pass
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              SahiTick does not run recurring subscriptions. You are never
              auto-charged again, so no subscription cancellation is required.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
              <Clock className="h-3.5 w-3.5" />
              Processing Timeline
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
              5–7 Business Days
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Approved refunds are issued back to your original payment method
              (UPI, card, or bank account) via Razorpay.
            </p>
          </div>
        </section>

        {/* Detailed Sections */}
        <div className="mt-10 divide-y divide-[#DED5C3] dark:divide-[#2E2A24]">
          <section className="pb-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                01
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                No Subscriptions &amp; Cancellation Policy
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              All Founding Seat passes on SahiTick (₹399 GS-1 Full Pass and ₹599
              Complete GS-1 + CSAT Pass) are one-time digital purchases with
              zero auto-renewal or hidden recurring mandates. Because digital
              access to the 15-Year PYQ archive, diagnostic reports, and Mistake
              Vault is unlocked immediately upon payment confirmation, orders
              cannot be cancelled mid-cycle once active usage has begun—except
              under the clear refund conditions below.
            </p>
          </section>

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                02
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                7-Day Full Refund Eligibility
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              You are eligible for a{' '}
              <strong className="text-[#1A1815] dark:text-[#F3EFE6]">
                100% full refund
              </strong>{' '}
              when requested within{' '}
              <span className="font-mono font-medium text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                7 days
              </span>{' '}
              of your purchase date in any of the following cases:
            </p>
            <div className="mt-4 space-y-3 pl-7">
              {ELIGIBLE_CASES.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-4 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                03
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                Try Before You Upgrade
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Every aspirant receives 1 Free Full Diagnostic Mock and 2 Free
              Around-PYQ Mini Drills with 100% unlocked Post-Mortem Reports
              before paying anything. Refunds are generally not issued for
              change-of-mind requests after substantial consumption of paid
              digital test sets.
            </p>
          </section>

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                04
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                How to Request a Refund
              </h2>
            </div>
            <div className="mt-3 space-y-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              <p>
                Email{' '}
                <a
                  href="mailto:teamsahitick@gmail.com"
                  className="font-mono font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
                >
                  teamsahitick@gmail.com
                </a>{' '}
                with the subject line{' '}
                <span className="font-mono text-xs font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                  Refund Request — [Your Razorpay Order ID]
                </span>{' '}
                along with your registered email address and a brief note on the
                issue.
              </p>
              <p>
                Once verified, approved refunds are initiated immediately via
                Razorpay and credited back to your original payment method
                within{' '}
                <strong className="font-mono text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  5–7 business days
                </strong>
                , depending on your bank or UPI provider.
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
