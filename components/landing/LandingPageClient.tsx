'use client';

import React, { useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  Languages,
  Layers,
  ListChecks,
  ShieldAlert,
  SunMoon,
} from 'lucide-react';
import Footer from '@/components/Footer';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import SiteNavbar from '@/components/SiteNavbar';
import type { SAMPLE_WEEKLY_REPORT } from '@/data/seed_data';
import type { Question, QuizWithMeta } from '@/types/diagnostic';

interface LandingPageClientProps {
  initialQuizzes: QuizWithMeta[];
  initialQuestions: Question[];
  sampleReport: typeof SAMPLE_WEEKLY_REPORT;
}

const CARD_ICONS = [BookOpenCheck, Layers, ShieldAlert, Brain] as const;

const COPY = {
  hi: {
    headline:
      'UPSC Prelims में नंबर बढ़ाएँ — असली PYQs, GS-1 + CSAT मॉक्स और 8-Signal ऑडिट के साथ',
    sub: 'आधिकारिक UPSC PYQs (GS-1 और CSAT), UPSC-पैटर्न सिग्नेचर मॉक्स, और हर गलत सवाल का 8-Signal व मिस्टेक वॉल्ट ऑडिट — ताकि नेगेटिव मार्किंग घटे और स्कोर कट-ऑफ के पार जाए।',
    primary: 'फ्री डायग्नोस्टिक मॉक शुरू करें',
    secondary: 'सभी टेस्ट देखें — GS-1 व CSAT',
    proof: [
      'आधिकारिक UPSC PYQs (GS-1 व CSAT)',
      'सिग्नेचर फुल मॉक्स व ड्रिल्स',
      'द्विभाषी (हिंदी | EN)',
      '8-Signal व मिस्टेक वॉल्ट',
    ],
    cardsTitle: 'SahiTick आपका स्कोर कैसे बढ़ाता है',
    cards: [
      {
        title: 'आधिकारिक UPSC PYQ आर्काइव (GS-1 व CSAT)',
        body: 'हू-ब-हू आधिकारिक पेपर, लॉक्ड UPSC आंसर कीज़ और गहरे पोस्ट-मॉर्टम।',
      },
      {
        title: 'UPSC-पैटर्न सिग्नेचर मॉक्स (GS-1 व CSAT)',
        body: '100-प्रश्न GS-1 व 80-प्रश्न CSAT क्वालिफायर मॉक्स, टॉपिक ड्रिल्स और वीकली CA।',
      },
      {
        title: '8-Signal एलिमिनेशन व ट्रैप ऑडिट',
        body: 'एक्स्ट्रीम-स्कोप ट्रैप, फैक्ट-स्वैप और स्मार्ट-स्किप बाउंसर पहचानें — नेगेटिव मार्क्स रोकें।',
      },
      {
        title: 'पर्सनल मिस्टेक वॉल्ट व एक्यूरेसी टेलीमेट्री',
        body: 'कमज़ोर क्लस्टर, राउंड-वार एक्यूरेसी और रिवीज़न ट्रिगर अपने-आप लॉग होते हैं।',
      },
    ],
    workspaceTitle: 'एग्ज़ाम-ग्रेड द्विभाषी वर्कस्पेस',
    workspace: [
      {
        title: 'Archival Paper + Study Lamp',
        body: 'दिन हो या रात — आँखों के लिए आरामदायक पढ़ाई।',
      },
      {
        title: 'स्टेटमेंट-लेवल True / False / Doubt',
        body: 'हर स्टेटमेंट को अलग से ट्रैक करें।',
      },
      {
        title: 'हिंदी | EN तुरंत स्विच',
        body: 'किसी भी प्रश्न के अंदर भाषा बदलें।',
      },
    ],
    seatTitle: 'कम्प्लीट प्रीलिम्स पास ₹699 · GS-1 फाउंडेशन ₹399',
    seatBody:
      'फुल-सीज़न करंट अफेयर्स इंजन + कम्प्लीट CSAT वॉल्ट + अराउंड-PYQ ड्रिल्स + 8-Signal ऑडिट। अपग्रेड से पहले फ्री GS-1 व CSAT डायग्नोस्टिक मॉक देकर क्वालिटी खुद जाँचें।',
    seatCta: 'प्लान्स की तुलना देखें',
  },
  en: {
    headline:
      'Push Your UPSC Prelims Score Past Cutoff — Official PYQs, GS-1 & CSAT Mocks & 8-Signal Audit',
    sub: 'Practice verbatim official UPSC PYQs (GS-1 & CSAT), UPSC-pattern Signature Mocks, and automated 8-Signal elimination & Mistake Vault audits designed to cut negative marking and sharpen accuracy.',
    primary: 'Start Free Diagnostic Mock',
    secondary: 'Explore All Tests (GS-1 & CSAT)',
    proof: [
      'Official UPSC PYQs (GS-1 & CSAT)',
      'Signature Full Mocks & Drills',
      'Bilingual (हिंदी | EN)',
      '8-Signal & Mistake Vault',
    ],
    cardsTitle: 'How SahiTick Increases Your Score',
    cards: [
      {
        title: 'Official UPSC PYQ Archive (GS-1 & CSAT)',
        body: 'Verbatim official papers with locked UPSC answer keys & deep post-mortems.',
      },
      {
        title: 'UPSC-Pattern Signature Mocks (GS-1 & CSAT)',
        body: 'Full-length 100-Q GS-1 & 80-Q CSAT qualifier mocks + topic drills & Weekly CA.',
      },
      {
        title: '8-Signal Elimination & Trap Audit',
        body: 'Spot extreme-scope traps, fact-swaps, and smart-skip bouncers to stop bleeding negative marks.',
      },
      {
        title: 'Personal Mistake Vault & Accuracy Telemetry',
        body: 'Automatically logs weak clusters, round-wise accuracy, and revision triggers.',
      },
    ],
    workspaceTitle: 'Exam-Grade Bilingual Workspace',
    workspace: [
      {
        title: 'Archival Paper + Study Lamp',
        body: 'Reading comfort for day sessions and late nights.',
      },
      {
        title: 'Statement-level True / False / Doubt',
        body: 'Track every statement on its own.',
      },
      {
        title: 'Instant हिंदी | EN switching',
        body: 'Change language inside any question.',
      },
    ],
    seatTitle: 'Complete Prelims Pass ₹699 · GS-1 Foundation ₹399',
    seatBody:
      'Full-Season Current Affairs Engine + Complete CSAT Qualifier Vault + Around-PYQ Drills + 8-Signal Audit. Try our free GS-1 & CSAT diagnostic mocks before upgrading.',
    seatCta: 'Compare Plans',
  },
} as const;

const WORKSPACE_ICONS = [SunMoon, ListChecks, Languages] as const;

export default function LandingPageClient({
  initialQuizzes,
}: LandingPageClientProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const t = COPY[lang];
  const fontClass = isHi ? 'font-devanagari' : '';
  const headingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.01em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const freeMockHref = useMemo(() => {
    const free = initialQuizzes.find(
      (q) =>
        q.is_free_trial &&
        q.paper_type === 'GS_1' &&
        q.quiz_tier === 'FULL_MOCK'
    );
    return free ? `/quiz/${free.id}?mode=exam` : '/tests';
  }, [initialQuizzes]);

  useEffect(() => {
    try {
      const ref = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (ref && !localStorage.getItem('sahitick_ref_v1')) {
        localStorage.setItem(
          'sahitick_ref_v1',
          JSON.stringify({ ref, landedAt: new Date().toISOString() })
        );
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    // Legacy in-page test hub anchors now live on /tests
    if (
      window.location.hash === '#tests' ||
      window.location.hash === '#test-hub'
    ) {
      window.location.replace('/tests');
    }
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main>
        {/* 1. Hero */}
        <section className="bg-paper-grid border-b border-[#DED5C3]/70 dark:border-[#2E2A24]/80">
          <div className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 md:py-24">
            <h1
              className={`mx-auto max-w-4xl text-balance text-[28px] leading-[1.2] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl md:text-5xl ${headingFont}`}
            >
              {t.headline}
            </h1>
            <p
              className={`mx-auto mt-6 max-w-3xl text-[15px] leading-[1.7] text-[#5C564C] dark:text-[#A39B8E] sm:text-base md:text-lg ${fontClass}`}
            >
              {t.sub}
            </p>

            <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center">
              <Link
                href={freeMockHref}
                className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-7 text-sm font-semibold text-[#FBF8F1] shadow-[0_2px_6px_rgba(26,24,21,0.16)] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${fontClass}`}
              >
                {t.primary}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tests"
                className={`inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-7 text-sm font-medium text-[#1A1815] transition hover:border-[#14532D]/45 hover:bg-[#EDE6D6]/70 active:scale-[0.98] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50 dark:hover:bg-[#26231E] ${fontClass}`}
              >
                {t.secondary}
              </Link>
            </div>

            <ul
              className={`mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
            >
              {t.proof.map((item, idx) => (
                <li key={item} className="inline-flex items-center gap-2">
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-1 w-1 rounded-full bg-[#B45309] dark:bg-[#D99B43] sm:inline-block"
                    />
                  )}
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 2. How SahiTick increases your score */}
        <section className="py-14 md:py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <h2
              className={`text-center text-2xl leading-tight text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${headingFont}`}
            >
              {t.cardsTitle}
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
              {t.cards.map((card, idx) => {
                const Icon = CARD_ICONS[idx] ?? BookOpenCheck;
                return (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-6 shadow-[0_1px_2px_rgba(26,24,21,0.05)] dark:border-[#2E2A24] dark:bg-[#1D1B18] md:p-7"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DED5C3] bg-[#EDE6D6] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#26231E] dark:text-[#34A876]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3
                      className={`mt-4 text-base font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${fontClass}`}
                    >
                      {card.title}
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                    >
                      {card.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Bilingual workspace highlight */}
        <section className="border-y border-[#DED5C3] bg-[#EDE6D6]/55 py-14 dark:border-[#2E2A24] dark:bg-[#1A1815]/60 md:py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <h2
              className={`text-center text-2xl leading-tight text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${headingFont}`}
            >
              {t.workspaceTitle}
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
              {t.workspace.map((item, idx) => {
                const Icon = WORKSPACE_ICONS[idx] ?? SunMoon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] p-5 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                    <div>
                      <h3
                        className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${fontClass}`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`mt-1 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                      >
                        {item.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Founding Seat CTA */}
        <section className="py-14 md:py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#B45309]/30 bg-[#FBF8F1] p-6 dark:border-[#D99B43]/35 dark:bg-[#1D1B18] md:flex-row md:items-center md:p-8">
              <div>
                <h2
                  className={`text-lg font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] sm:text-xl ${fontClass}`}
                >
                  {t.seatTitle}
                </h2>
                <p
                  className={`mt-1.5 text-sm text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                >
                  {t.seatBody}
                </p>
              </div>
              <Link
                href="/pricing"
                className={`inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1A1815] px-6 text-sm font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] md:w-auto ${fontClass}`}
              >
                {t.seatCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
