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
    'Cancellation and refund policy for SahiTick one-time digital passes processed via Razorpay, including free trial access and duplicate debit protection.',
};

const POLICY_PILLARS = [
  {
    number: '01',
    title: 'Free Trial Before Purchase',
    paragraphs: [
      'Every aspirant can try our free GS-1 & CSAT diagnostic mocks along with unlocked Post-Mortem Reports before upgrading. This lets you experience the bilingual interface, question depth, and 8-Signal negative-marking audit firsthand so you can decide with full confidence.',
    ],
  },
  {
    number: '02',
    title: 'Instant Digital Access & One-Time Pass',
    paragraphs: [
      'All passes on SahiTick (₹399 GS-1 Foundation Pass and ₹699 Complete Prelims Pass) are one-time digital purchases with zero auto-renewal or hidden recurring mandates, so no subscription cancellation is ever required.',
      'Because full digital access to PYQ archives, mocks, Current Affairs drills, CSAT modules, and analytics unlocks immediately upon payment confirmation, completed purchases are final once activated.',
    ],
  },
  {
    number: '03',
    title: 'Duplicate & Failed Debit Protection',
    paragraphs: [
      'If your card, UPI, or bank account is accidentally debited more than once for the same pass, or if an amount is deducted during checkout without plan activation and cannot be reconciled promptly, you are protected by a 100% refund.',
      'Verified duplicate or failed-activation debits are refunded in full via Razorpay back to your original payment method within 5–7 business days, depending on your bank or UPI provider.',
    ],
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
            Billing &amp; Payment Protection
          </div>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.02em] leading-[1.08] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="mt-3 font-mono text-xs text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
            Effective Date: December 2026 · Platform: SahiTick (sahitick.in)
          </p>
        </div>

        {/* Calm Try Free First Summary */}
        <section className="mt-8 rounded-2xl border border-[#14532D]/25 bg-[#FBF8F1] p-5 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#34A876]/30 dark:bg-[#1D1B18]">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#34A876]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Try Free First
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
            Try our free GS-1 &amp; CSAT diagnostic mocks before upgrading.
            Since full digital access unlocks instantly, completed purchases are
            final (100% refund within 5–7 business days for any verified
            duplicate debit).
          </p>
          <p className="mt-2 font-devanagari text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
            अपग्रेड से पहले फ्री GS-1 व CSAT डायग्नोस्टिक मॉक देकर क्वालिटी खुद
            जाँचें। डिजिटल एक्सेस तुरंत अनलॉक होने के कारण पूर्ण भुगतान अंतिम
            होता है (किसी तकनीकी डुप्लिकेट कटौती पर 5–7 कार्यदिवसों में 100%
            रिफंड)।
          </p>
        </section>

        {/* At-a-Glance Summary Cards */}
        <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              Duplicate Debit Timeline
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
              5–7 Business Days
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              Verified duplicate or failed-activation debits are refunded 100%
              back to your original payment method (UPI, card, or bank account)
              via Razorpay.
            </p>
          </div>
        </section>

        {/* Detailed 3 Calm Points */}
        <div className="mt-10 divide-y divide-[#DED5C3] dark:divide-[#2E2A24]">
          {POLICY_PILLARS.map((sec) => (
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

          <section className="py-7">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums dark:text-[#34A876]">
                04
              </span>
              <h2 className="text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6]">
                How to Report a Duplicate or Failed Debit
              </h2>
            </div>
            <div className="mt-3 space-y-3 pl-7 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E]">
              <p>
                Email{' '}
                <a
                  href="mailto:team@sahitick.in"
                  className="font-mono font-medium text-[#14532D] hover:underline dark:text-[#34A876]"
                >
                  team@sahitick.in
                </a>{' '}
                with the subject line{' '}
                <span className="font-mono text-xs font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                  Payment Verification — [Your Razorpay Order ID]
                </span>{' '}
                along with your registered email address and transaction
                reference.
              </p>
              <p>
                Once verified by the SahiTick team, any duplicate or unfulfilled
                debit is refunded immediately via Razorpay and credited back to
                your original payment method within{' '}
                <strong className="font-mono text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
                  5–7 business days
                </strong>
                .
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
