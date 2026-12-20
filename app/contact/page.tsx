import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock, Globe, Mail, MapPin, ShieldCheck } from 'lucide-react';
import SahiTickLogo from '@/components/brand/SahiTickLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Contact & Support — SahiTick',
  description:
    'Reach the SahiTick support team for account assistance, Razorpay billing queries, or UPSC Prelims diagnostic feedback.',
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#090A0D] text-[#F5F5F7]">
      {/* Translucent Glass Header */}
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
        {/* Page Heading */}
        <div className="border-b border-white/[0.07] pb-8">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-400">
            Support &amp; Billing Desk
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#F5F5F7] sm:text-4xl">
            Contact SahiTick
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9CA3AF]">
            Direct, founder-monitored support for aspirants using{' '}
            <span className="font-mono text-[#F5F5F7]">sahitick.in</span>.
            Whether you have a billing question, a question-bank flag, or need
            help accessing your Founding Seat pass, write to us anytime.
          </p>
        </div>

        {/* Contact Details Grid */}
        <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] transition hover:border-emerald-500/35">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <Mail className="h-4 w-4" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
              Official Support Email
            </div>
            <a
              href="mailto:teamsahitick@gmail.com"
              className="mt-1.5 block font-mono text-sm font-medium text-[#F5F5F7] transition hover:text-emerald-400"
            >
              teamsahitick@gmail.com
            </a>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
              Primary channel for account access, Razorpay order verification,
              refunds, and content feedback.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04] transition hover:border-emerald-500/35">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#14171F] text-[#F5F5F7]">
              <Clock className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
              Response SLA
            </div>
            <div className="mt-1.5 font-mono text-sm font-medium text-[#F5F5F7] tabular-nums">
              24–48 Business Hours
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
              Monday to Saturday (IST). Urgent payment-activation issues are
              prioritized within the same business day.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#14171F] text-[#F5F5F7]">
              <Globe className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
              Platform Website
            </div>
            <a
              href="https://sahitick.in"
              className="mt-1.5 block font-mono text-sm font-medium text-[#F5F5F7] transition hover:text-emerald-400"
            >
              https://sahitick.in
            </a>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
              Operated under the brand name <strong className="text-[#F5F5F7]">SahiTick</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#14171F] text-[#F5F5F7]">
              <MapPin className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
              Operating Location
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#F5F5F7]">
              India
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
              Built and operated in India for UPSC Civil Services Examination
              aspirants nationwide.
            </p>
          </div>
        </section>

        {/* Billing Support Note */}
        <section className="mt-8 rounded-2xl border border-emerald-500/25 bg-[#101217] p-6 ring-1 ring-inset ring-white/[0.04]">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#F5F5F7]">
                For Faster Billing &amp; Payment Resolution
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                If you are writing regarding a payment, activation check, or
                refund request, please include your{' '}
                <strong className="text-[#F5F5F7]">Razorpay Order ID</strong>{' '}
                (or Payment ID) and the{' '}
                <strong className="text-[#F5F5F7]">
                  registered email address
                </strong>{' '}
                used on SahiTick. This allows our team to verify your transaction
                immediately and resolve it within 24–48 business hours.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
                <Link
                  href="/refund"
                  className="font-medium text-emerald-400 transition hover:text-emerald-300"
                >
                  Read Refund Policy →
                </Link>
                <Link
                  href="/privacy"
                  className="font-medium text-[#9CA3AF] transition hover:text-[#F5F5F7]"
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
