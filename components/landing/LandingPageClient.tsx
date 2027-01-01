'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  Check,
  Compass,
  Layers,
} from 'lucide-react';
import Footer from '@/components/Footer';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import LiveTrapDemo from '@/components/landing/LiveTrapDemo';
import SiteNavbar from '@/components/SiteNavbar';
import type { SAMPLE_WEEKLY_REPORT } from '@/data/seed_data';
import type { Question, QuizWithMeta } from '@/types/diagnostic';

interface LandingPageClientProps {
  initialQuizzes: QuizWithMeta[];
  initialQuestions: Question[];
  sampleReport: typeof SAMPLE_WEEKLY_REPORT;
}

type PillarKey = 'planner' | 'mapping' | 'vault' | 'pyq';

interface PillarSpec {
  key: PillarKey;
  tabLabel: string;
  title: string;
  bullets: readonly [string, string, string];
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

const PILLAR_ICONS: Record<PillarKey, React.ComponentType<{ className?: string }>> = {
  planner: CalendarClock,
  mapping: Compass,
  vault: BookMarked,
  pyq: Layers,
};

const COPY = {
  en: {
    eyebrow: 'SAHITICK UPSC PRELIMS OS',
    headline:
      'Cross the UPSC Prelims Cutoff by Fixing -0.66 Leaks & Unstructured Revision',
    sub: 'One calm study operating system combining an Adaptive Prelims Planner, 823+ Location Mapping Atlas, Auto Mistake Vault v2, and 2,100+ GS-1 Questions with 13-Year Official UPSC PYQs (2013–2025).',
    primaryCta: 'Start Free Diagnostic',
    secondaryCta: 'Explore Mapping Atlas',
    tertiaryCta: 'Open Study OS',
    proof: [
      { value: '242', label: 'Canonical Micro-Themes' },
      { value: '823+', label: 'Mapped Locations' },
      { value: '2,100+', label: '13-Year Official UPSC PYQs (2013–2025)' },
      { value: '-0.66', label: 'Leak Diagnostics' },
    ],
    showcaseTitle: 'Four Connected Engines. Zero Clutter.',
    showcaseSub:
      'Switch between the four core pillars of SahiTick UPSC OS to see how daily planning, maps, PYQs, and mistake recall reinforce each other.',
    pillars: [
      {
        key: 'planner' as PillarKey,
        tabLabel: 'Adaptive Planner',
        title: 'Adaptive Prelims Planner Across 242 Micro-Themes',
        bullets: [
          'Time-horizon scheduling calibrated to your target exam date, daily hours, and mock score band.',
          'Zero-guilt gap recovery absorbs missed days automatically without piling up overdue backlogs.',
          '1-tap daily energy modes (Light, Normal, Deep, Revision Only) and live mentor adjustments.',
        ],
        ctaLabel: 'Open Prelims Planner',
        ctaHref: '/planner',
      },
      {
        key: 'mapping' as PillarKey,
        tabLabel: 'Mapping Atlas',
        title: 'Interactive Mapping Atlas With 823+ UPSC Pins',
        bullets: [
          'India & World layers covering rivers, Himalayan passes, tiger reserves, ports, chokepoints, and ancient sites.',
          'System X-Ray basin isolation, geological/port filters, and curated guided tours.',
          'Built-in spatial Prelims PYQ drills, flashcards, and North→South / West→East ordering tests.',
        ],
        ctaLabel: 'Explore Mapping Atlas',
        ctaHref: '/mapping',
      },
      {
        key: 'vault' as PillarKey,
        tabLabel: 'Mistake Vault v2',
        title: 'Auto Mistake Vault & -0.66 Leak Diagnostics',
        bullets: [
          'Automatically captures every wrong answer and low-confidence 50-50 guess across mocks and drills.',
          'Separates 50-50 elimination traps and Right→Wrong switches from genuine conceptual gaps.',
          '1-click Fix My Leaks quizzes paired with Day 1 → 3 → 7 → 11 → 21 spaced recall.',
        ],
        ctaLabel: 'Open Mistake Vault',
        ctaHref: '/mistake-vault',
      },
      {
        key: 'pyq' as PillarKey,
        tabLabel: 'PYQ & Test Engine',
        title: 'Canonical PYQ Explorer & Full-Length Test Engine',
        bullets: [
          '100% micro-theme tagged UPSC PYQs and static-around-PYQ drills across all 7 GS-1 subjects.',
          'Instant bilingual toggle (English | हिंदी) with statement-level True / False / Doubt tracking.',
          'Full-length GS-1 & CSAT Signature Mocks with automated Sunday Weekly Progress Reports.',
        ],
        ctaLabel: 'Browse Topic Explorer',
        ctaHref: '/explore',
        secondaryLabel: 'Open Test Library',
        secondaryHref: '/tests',
      },
    ] as readonly PillarSpec[],
    sessionTitle: 'How a 90-Minute SahiTick Session Works',
    steps: [
      {
        num: '01',
        title: "Follow Today's Queue",
        body: 'Pick your energy mode on /planner and lock onto 3–4 cutoff-weighted slots for the day.',
      },
      {
        num: '02',
        title: 'Lock PYQs & Maps',
        body: 'Drill micro-theme PYQs on /explore and anchor spatial hot-spots on the 823+ pin Atlas.',
      },
      {
        num: '03',
        title: 'Clear -0.66 Leaks',
        body: 'Run a 10-minute Fix My Leaks spaced-recall set so the same trap never costs you twice.',
      },
    ],
    footerCtaTitle: 'Start Free. Upgrade Once Till Prelims 2027.',
    footerCtaBody:
      'Test the full diagnostic engine with free GS-1 mocks, sample micro-themes, and India Rivers mapping. One-time plans at ₹399 (GS-1 Foundation) and ₹699 (Complete Prelims + CSAT) — zero auto-renewal.',
    footerPrimary: 'Create Free Account',
    footerSecondary: 'View Plans (₹399 / ₹699)',
  },
  hi: {
    eyebrow: 'SAHITICK UPSC प्रीलिम्स OS',
    headline:
      '-0.66 नेगेटिव मार्किंग और बिखरे रिवीज़न को ठीक कर UPSC प्रीलिम्स कट-ऑफ पार करें',
    sub: 'एक शांत, सटीक स्टडी ऑपरेटिंग सिस्टम — अडैप्टिव प्रीलिम्स प्लानर, 823+ लोकेशन मैपिंग एटलस, ऑटो मिस्टेक वॉल्ट v2 और 2,100+ GS-1 प्रश्न (13-वर्षीय आधिकारिक UPSC PYQs, 2013–2025)।',
    primaryCta: 'फ्री डायग्नोस्टिक शुरू करें',
    secondaryCta: 'मैपिंग एटलस देखें',
    tertiaryCta: 'स्टडी OS खोलें',
    proof: [
      { value: '242', label: 'कैनोनिकल माइक्रो-थीम' },
      { value: '823+', label: 'मैप्ड लोकेशन्स' },
      { value: '2,100+', label: '13-वर्षीय आधिकारिक UPSC PYQs (2013–2025)' },
      { value: '-0.66', label: 'लीक डायग्नोस्टिक्स' },
    ],
    showcaseTitle: 'चार जुड़े हुए इंजन। शून्य उलझन।',
    showcaseSub:
      'नीचे दिए गए चार टैब में देखें कि कैसे डेली प्लानर, मैप्स, PYQs और मिस्टेक रिकॉल मिलकर आपका स्कोर बढ़ाते हैं।',
    pillars: [
      {
        key: 'planner' as PillarKey,
        tabLabel: 'अडैप्टिव प्लानर',
        title: '242 माइक्रो-थीम पर आधारित अडैप्टिव प्रीलिम्स प्लानर',
        bullets: [
          'एग्ज़ाम डेट, डेली स्टडी आवर्स और मॉक स्कोर के हिसाब से स्मार्ट शेड्यूलिंग।',
          'गैप-अवेयर री-एंट्री: छूटे हुए दिन बिना किसी ओवरड्यू गिल्ट के अपने-आप रीबैलेंस होते हैं।',
          '1-क्लिक डेली एनर्जी स्विच (Light, Normal, Deep, Revision Only) और लाइव मेंटर एडजस्टमेंट।',
        ],
        ctaLabel: 'प्रीलिम्स प्लानर खोलें',
        ctaHref: '/planner',
      },
      {
        key: 'mapping' as PillarKey,
        tabLabel: 'मैपिंग एटलस',
        title: '823+ UPSC लोकेशन्स वाला इंटरैक्टिव मैपिंग एटलस',
        bullets: [
          'भारत और विश्व की नदियाँ, दर्रे, टाइगर रिज़र्व, पोर्ट्स, जलडमरूमध्य और प्राचीन स्थल।',
          'सिस्टम X-Ray बेसिन आइसोलेशन, जियोलॉजिकल व पोर्ट फ़िल्टर और गाइडेड टूर्स।',
          'स्पेशियल प्रीलिम्स PYQ ड्रिल्स, फ़्लैशकार्ड और N→S / W→E क्रम अभ्यास।',
        ],
        ctaLabel: 'मैपिंग एटलस देखें',
        ctaHref: '/mapping',
      },
      {
        key: 'vault' as PillarKey,
        tabLabel: 'मिस्टेक वॉल्ट v2',
        title: 'ऑटो मिस्टेक वॉल्ट और -0.66 लीक ऑडिट',
        bullets: [
          'हर गलत उत्तर और 50-50 तुक्का अपने-आप मिस्टेक वॉल्ट में लॉग होता है।',
          '50-50 एलिमिनेशन ट्रैप, Right→Wrong स्विच और कॉन्सेप्ट गैप को साफ़ अलग करता है।',
          '1-क्लिक Fix My Leaks क्विज़ और Day 1 → 3 → 7 → 11 → 21 स्पेस्ड रिकॉल।',
        ],
        ctaLabel: 'मिस्टेक वॉल्ट खोलें',
        ctaHref: '/mistake-vault',
      },
      {
        key: 'pyq' as PillarKey,
        tabLabel: 'PYQ व टेस्ट इंजन',
        title: '100% माइक्रो-थीम टैग्ड PYQ व मॉक टेस्ट इंजन',
        bullets: [
          'सभी 7 GS-1 विषयों के आधिकारिक UPSC PYQs और स्टैटिक अराउंड-PYQ ड्रिल्स।',
          'तुरंत द्विभाषी टॉगल (हिंदी | EN) और स्टेटमेंट-लेवल True / False / Doubt ट्रैकर।',
          'फुल-लेंथ GS-1 व CSAT मॉक्स और हर संडे ऑटोमेटेड वीकली प्रोग्रेस रिपोर्ट।',
        ],
        ctaLabel: 'टॉपिक एक्सप्लोरर खोलें',
        ctaHref: '/explore',
        secondaryLabel: 'टेस्ट लाइब्रेरी',
        secondaryHref: '/tests',
      },
    ] as readonly PillarSpec[],
    sessionTitle: '90 मिनट का SahiTick स्टडी सेशन कैसे काम करता है',
    steps: [
      {
        num: '01',
        title: 'आज की क्यू फॉलो करें',
        body: '/planner पर आज का एनर्जी मोड चुनें और 3–4 हाई-यील्ड स्लॉट्स पर फोकस करें।',
      },
      {
        num: '02',
        title: 'PYQs और मैप्स पक्के करें',
        body: '/explore पर माइक्रो-थीम PYQs हल करें और 823+ पिन एटलस पर लोकेशन लॉक करें।',
      },
      {
        num: '03',
        title: '-0.66 लीक्स बंद करें',
        body: '10 मिनट का Fix My Leaks रिकॉल सेट दें ताकि वही ट्रैप दोबारा नंबर न काटे।',
      },
    ],
    footerCtaTitle: 'फ्री शुरू करें। प्रीलिम्स 2027 तक वन-टाइम अपग्रेड।',
    footerCtaBody:
      'फ्री GS-1 डायग्नोस्टिक मॉक, सैंपल माइक्रो-थीम और इंडिया रिवर्स मैप से खुद क्वालिटी परखें। वन-टाइम प्लान ₹399 (GS-1) और ₹699 (कम्प्लीट प्रीलिम्स + CSAT) — कोई ऑटो-रिन्यूअल नहीं।',
    footerPrimary: 'फ्री अकाउंट बनाएँ',
    footerSecondary: 'प्लान्स देखें (₹399 / ₹699)',
  },
} as const;

function PillarPreviewCard({ activeKey }: { activeKey: PillarKey }) {
  if (activeKey === 'planner') {
    return (
      <div className="space-y-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
          <span className="font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
            TODAY&apos;S QUEUE · NORMAL (3H)
          </span>
          <span className="metric-num">142d to Prelims</span>
        </div>
        {[
          {
            slot: 'Core PYQ',
            title: 'Fundamental Rights & Writs',
            time: '55m',
            tag: 'Tier 1',
          },
          {
            slot: 'Atlas Anchor',
            title: 'Indus & Ganga Tributaries (N→S)',
            time: '30m',
            tag: 'Mapping',
          },
          {
            slot: 'Leak Recall',
            title: '6 Due -0.66 Traps (Fix My Leaks)',
            time: '25m',
            tag: 'Recall',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] px-3 py-2.5 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
          >
            <div className="min-w-0">
              <div className="metric-num font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                {item.slot} · {item.time}
              </div>
              <div className="truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {item.title}
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-[#14532D]/25 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
              {item.tag}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (activeKey === 'mapping') {
    return (
      <div className="space-y-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
          <span className="font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
            INTERACTIVE ATLAS · 823+ PINS
          </span>
          <span>India &amp; World</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { name: 'Rivers & Passes', count: '185+ pins' },
            { name: 'Tiger & Ramsar', count: '140+ pins' },
            { name: 'Ports & Minerals', count: '120+ pins' },
            { name: 'Straits & News', count: '210+ pins' },
          ].map((layer) => (
            <div
              key={layer.name}
              className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] px-3 py-2 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
            >
              <div className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {layer.name}
              </div>
              <div className="metric-num mt-0.5 font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                {layer.count}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[#14532D]/25 bg-[#14532D]/[0.07] px-3 py-2 font-mono text-[10.5px] text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#34A876]/12 dark:text-[#6EE7B7]">
          <span>N→S Spatial Drill Active</span>
          <span>PYQ Linked</span>
        </div>
      </div>
    );
  }

  if (activeKey === 'vault') {
    return (
      <div className="space-y-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
          <span className="font-semibold uppercase tracking-wider text-[#B91C1C] dark:text-[#F2ABA6]">
            -0.66 LEAK AUDIT
          </span>
          <span>Spaced Recall D1→D21</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#DED5C3] rounded-lg border border-[#DED5C3] bg-[#FBF8F1] py-2.5 text-center font-mono dark:divide-[#2E2A24] dark:border-[#2E2A24] dark:bg-[#1D1B18]">
          <div>
            <div className="metric-num text-sm font-bold text-[#B91C1C] dark:text-[#F2ABA6]">
              -14.66
            </div>
            <div className="text-[9.5px] text-[#5C564C] dark:text-[#A39B8E]">
              Negative Bleed
            </div>
          </div>
          <div>
            <div className="metric-num text-sm font-bold text-[#1A1815] dark:text-[#F3EFE6]">
              54%
            </div>
            <div className="text-[9.5px] text-[#5C564C] dark:text-[#A39B8E]">
              50-50 Hit Rate
            </div>
          </div>
          <div>
            <div className="metric-num text-sm font-bold text-[#14532D] dark:text-[#6EE7B7]">
              +11.3
            </div>
            <div className="text-[9.5px] text-[#5C564C] dark:text-[#A39B8E]">
              What-If Gain
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] px-3 py-2 text-xs text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#C5BEB2]">
          <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            #1 Trap:
          </span>{' '}
          Right→Wrong option switches after 60s on extreme-scope statements.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-4 dark:border-[#2E2A24] dark:bg-[#141311]">
      <div className="flex items-center justify-between font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
        <span className="font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
          CANONICAL QUESTION BANK
        </span>
        <span>EN | हिंदी</span>
      </div>
      <div className="space-y-2">
        {[
          {
            topic: 'RBI Monetary Policy & Liquidity Tools',
            meta: '14 PYQs · 22 Drills',
            acc: '74%',
          },
          {
            topic: 'Biodiversity Acts & Protected Areas',
            meta: '18 PYQs · 26 Drills',
            acc: '68%',
          },
          {
            topic: 'Parliamentary Procedures & Money Bills',
            meta: '16 PYQs · 20 Drills',
            acc: '81%',
          },
        ].map((row) => (
          <div
            key={row.topic}
            className="flex items-center justify-between gap-2 rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] px-3 py-2 dark:border-[#2E2A24] dark:bg-[#1D1B18]"
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {row.topic}
              </div>
              <div className="font-mono text-[10px] text-[#5C564C] dark:text-[#A39B8E]">
                {row.meta}
              </div>
            </div>
            <span className="metric-num shrink-0 font-mono text-[11px] font-semibold text-[#14532D] dark:text-[#6EE7B7]">
              {row.acc}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LandingPageClient({
  initialQuizzes,
}: LandingPageClientProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const t = COPY[lang];
  const fontClass = isHi ? 'font-devanagari' : '';
  const headingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [activePillarKey, setActivePillarKey] = useState<PillarKey>('planner');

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
    if (
      window.location.hash === '#tests' ||
      window.location.hash === '#test-hub'
    ) {
      window.location.replace('/tests');
    }
  }, []);

  const activePillar =
    t.pillars.find((p) => p.key === activePillarKey) ?? t.pillars[0];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1A1815] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE6]">
      <SiteNavbar />

      <main>
        {/* 1. Minimalist Editorial Hero */}
        <section className="bg-paper-grid border-b border-[#DED5C3]/80 dark:border-[#2E2A24]/80">
          <div className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 md:py-24">
            <div className="mb-4 inline-flex items-center rounded-full border border-[#DED5C3] bg-[#FBF8F1] px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#14532D] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#6EE7B7]">
              {t.eyebrow}
            </div>

            <h1
              className={`mx-auto max-w-3xl text-balance text-[28px] leading-[1.16] text-[#1A1815] dark:text-[#F3EFE6] sm:text-4xl md:text-[46px] ${headingFont}`}
            >
              {t.headline}
            </h1>

            <p
              className={`mx-auto mt-5 max-w-2xl text-sm leading-[1.7] text-[#5C564C] dark:text-[#A39B8E] sm:text-base ${fontClass}`}
            >
              {t.sub}
            </p>

            {/* Clean Dual CTA */}
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link
                href={freeMockHref}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-6 text-sm font-semibold text-[#FBF8F1] shadow-[0_2px_8px_rgba(20,83,45,0.22)] transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B] ${fontClass}`}
              >
                {t.primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/mapping"
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] px-6 text-sm font-medium text-[#1A1815] transition hover:border-[#14532D]/45 hover:bg-[#EDE6D6]/60 active:scale-[0.98] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50 ${fontClass}`}
              >
                <Compass className="h-4 w-4 text-[#14532D] dark:text-[#34A876]" />
                {t.secondaryCta}
              </Link>
            </div>

                    {/* Atlas Recall Mode highlight (visual differentiator) */}
            <Link
              href="/mapping"
              className="editorial-card mx-auto mt-8 flex max-w-2xl flex-col items-start gap-3 rounded-2xl border border-stone-200/80 bg-[#FBF8F1] px-5 py-4 text-left transition hover:border-[#14532D]/45 dark:border-zinc-800/80 dark:bg-[#1D1B18] dark:hover:border-[#34A876]/50 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <Compass className="h-4 w-4" />
                </span>
                <span>
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#6EE7B7]">
                    {isHi ? '2-मिनट विज़ुअल ड्रिल' : '2-MIN VISUAL DRILL'}
                  </span>
                  <span
                    className={`mt-0.5 block text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${fontClass}`}
                  >
                    {isHi
                      ? 'एटलस रिकॉल मोड — डायग्नोस्टिक व 13-वर्षीय PYQs के साथ'
                      : 'Atlas Recall Mode — alongside the Diagnostic & 13-Year PYQs'}
                  </span>
                  <span
                    className={`mt-0.5 block text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                  >
                    {isHi
                      ? 'UPSC PYQs में पूछे गए राष्ट्रीय उद्यान, नदियाँ, जलडमरूमध्य व रामसर साइट्स पिन करें।'
                      : 'Pin National Parks, Rivers, Straits & Ramsar Sites asked in UPSC PYQs.'}
                  </span>
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                {isHi ? 'एटलस रिकॉल खोलें' : 'Open Atlas Recall'}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            {/* Quiet 4-Metric Hairline Proof Strip */}
            <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 divide-y divide-[#DED5C3]/80 rounded-2xl border border-stone-200/80 bg-[#FBF8F1]/90 dark:divide-[#2E2A24] dark:border-zinc-800/80 dark:bg-[#1D1B18]/90 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {t.proof.map((metric) => (
                <div key={metric.label} className="px-4 py-3.5 text-center">
                  <dt className="metric-num font-mono text-lg font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    {metric.value}
                  </dt>
                  <dd
                    className={`mt-0.5 text-[11px] text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                  >
                    {metric.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 1.5. Interactive 5-Second -0.66 Trap Demo Widget */}
        <LiveTrapDemo />

        {/* 2. Interactive 4-Pillar Product Showcase (1 Focused Frame) */}
        <section className="py-14 md:py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2
                className={`text-2xl leading-tight text-[#1A1815] dark:text-[#F3EFE6] sm:text-3xl ${headingFont}`}
              >
                {t.showcaseTitle}
              </h2>
              <p
                className={`mt-2.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${fontClass}`}
              >
                {t.showcaseSub}
              </p>
            </div>

            {/* Segmented Tab Switcher */}
            <div
              role="tablist"
              aria-label="SahiTick Study OS Pillars"
              className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-1.5 rounded-2xl border border-[#DED5C3] bg-[#EDE6D6]/70 p-1.5 dark:border-[#2E2A24] dark:bg-[#1A1815] sm:grid-cols-4"
            >
              {t.pillars.map((pillar) => {
                const Icon = PILLAR_ICONS[pillar.key];
                const active = activePillarKey === pillar.key;
                return (
                  <button
                    key={pillar.key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActivePillarKey(pillar.key)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#FBF8F1] text-[#14532D] shadow-sm dark:bg-[#1D1B18] dark:text-[#6EE7B7]'
                        : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    } ${fontClass}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{pillar.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Single Focused Editorial Frame */}
            <div className="editorial-card mt-5 grid grid-cols-1 items-center gap-7 rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-6 dark:border-zinc-800/80 dark:bg-[#1D1B18] md:grid-cols-12 md:p-8">
              <div className="space-y-4 md:col-span-6">
                <h3
                  className={`text-xl leading-snug text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${headingFont}`}
                >
                  {activePillar.title}
                </h3>

                <ul className="space-y-2.5">
                  {activePillar.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className={`flex items-start gap-2.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] sm:text-sm ${fontClass}`}
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={activePillar.ctaHref}
                    className={`inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${fontClass}`}
                  >
                    {activePillar.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {activePillar.secondaryHref && activePillar.secondaryLabel && (
                    <Link
                      href={activePillar.secondaryHref}
                      className={`inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline dark:text-[#6EE7B7] ${fontClass}`}
                    >
                      {activePillar.secondaryLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="md:col-span-6">
                <PillarPreviewCard activeKey={activePillar.key} />
              </div>
            </div>
          </div>
        </section>

        {/* 3. How a 90-Minute SahiTick Session Works (3-Step Horizontal Strip) */}
        <section className="border-y border-[#DED5C3]/80 bg-[#EDE6D6]/45 py-12 dark:border-[#2E2A24] dark:bg-[#1A1815]/50 md:py-16">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <h2
              className={`text-center text-xl leading-tight text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${headingFont}`}
            >
              {t.sessionTitle}
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {t.steps.map((step) => (
                <div
                  key={step.num}
                  className="editorial-card rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-5 dark:border-zinc-800/80 dark:bg-[#1D1B18]"
                >
                  <div className="metric-num font-mono text-[11px] font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                    {step.num}
                  </div>
                  <h3
                    className={`mt-2 text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-base ${fontClass}`}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={`mt-1.5 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] ${fontClass}`}
                  >
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Clean Footer CTA */}
        <section className="py-14 md:py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="editorial-card flex flex-col items-start justify-between gap-6 rounded-2xl border border-stone-200/80 bg-[#FBF8F1] p-6 dark:border-zinc-800/80 dark:bg-[#1D1B18] md:flex-row md:items-center md:p-8">
              <div className="max-w-xl">
                <h2
                  className={`text-xl text-[#1A1815] dark:text-[#F3EFE6] sm:text-2xl ${headingFont}`}
                >
                  {t.footerCtaTitle}
                </h2>
                <p
                  className={`mt-2 text-xs leading-relaxed text-[#5C564C] dark:text-[#A39B8E] sm:text-sm ${fontClass}`}
                >
                  {t.footerCtaBody}
                </p>
              </div>
              <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
                <Link
                  href="/login"
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311] sm:text-sm ${fontClass}`}
                >
                  {t.footerPrimary}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pricing"
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/45 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] sm:text-sm ${fontClass}`}
                >
                  {t.footerSecondary}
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
