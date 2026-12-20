import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';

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
            Billing Transparency
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-4xl">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="mt-3 font-mono text-xs text-[#6B7280] tabular-nums">
            Effective Date: December 2026 · Platform: SahiTick (sahitick.in)
          </p>
        </div>

        {/* At-a-Glance Summary Cards */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04]">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Auto-Renewal
            </div>
            <div className="mt-2 text-sm font-semibold text-[#F5F5F7]">
              One-Time Digital Season Pass
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
              SahiTick does not run recurring subscriptions. You are never
              auto-charged again, so no subscription cancellation is required.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-5 ring-1 ring-inset ring-white/[0.04]">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
              <Clock className="h-3.5 w-3.5" />
              Processing Timeline
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-[#F5F5F7] tabular-nums">
              5–7 Business Days
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
              Approved refunds are issued back to your original payment method
              (UPI, card, or bank account) via Razorpay.
            </p>
          </div>
        </section>

        {/* Detailed Sections */}
        <div className="mt-10 divide-y divide-white/[0.07]">
          <section className="pb-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                01
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                No Subscriptions &amp; Cancellation Policy
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#9CA3AF]">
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
              <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                02
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                7-Day Full Refund Eligibility
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#9CA3AF]">
              You are eligible for a{' '}
              <strong className="text-[#F5F5F7]">100% full refund</strong>{' '}
              when requested within{' '}
              <span className="font-mono text-[#F5F5F7] tabular-nums">
                7 days
              </span>{' '}
              of your purchase date in any of the following cases:
            </p>
            <div className="mt-4 space-y-3 pl-7">
              {ELIGIBLE_CASES.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#101217] p-4"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <div className="text-xs font-semibold text-[#F5F5F7]">
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                03
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                Try Before You Upgrade
              </h2>
            </div>
            <p className="mt-3 pl-7 text-sm leading-relaxed text-[#9CA3AF]">
              Every aspirant receives 1 Free Full Diagnostic Mock and 2 Free
              Around-PYQ Mini Drills with 100% unlocked Post-Mortem Reports
              before paying anything. Refunds are generally not issued for
              change-of-mind requests after substantial consumption of paid
              digital test sets.
            </p>
          </section>

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                04
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F5F5F7]">
                How to Request a Refund
              </h2>
            </div>
            <div className="mt-3 space-y-3 pl-7 text-sm leading-relaxed text-[#9CA3AF]">
              <p>
                Email{' '}
                <a
                  href="mailto:teamsahitick@gmail.com"
                  className="font-mono text-emerald-400 hover:text-emerald-300"
                >
                  teamsahitick@gmail.com
                </a>{' '}
                with the subject line{' '}
                <span className="font-mono text-xs text-[#F5F5F7]">
                  Refund Request — [Your Razorpay Order ID]
                </span>{' '}
                along with your registered email address and a brief note on the
                issue.
              </p>
              <p>
                Once verified, approved refunds are initiated immediately via
                Razorpay and credited back to your original payment method
                within{' '}
                <strong className="font-mono text-[#F5F5F7] tabular-nums">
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
