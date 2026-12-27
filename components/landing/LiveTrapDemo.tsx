'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

type DemoOptionKey = 'A' | 'B' | 'C' | 'D';

const CORRECT_OPTION: DemoOptionKey = 'C';

interface DemoOption {
  key: DemoOptionKey;
  en: string;
  hi: string;
}

const DEMO_OPTIONS: readonly DemoOption[] = [
  { key: 'A', en: '1 and 2 only', hi: 'केवल 1 और 2' },
  { key: 'B', en: '2 and 3 only', hi: 'केवल 2 और 3' },
  { key: 'C', en: '1 and 3 only', hi: 'केवल 1 और 3' },
  { key: 'D', en: '1, 2 and 3', hi: '1, 2 और 3' },
];

interface DemoStatement {
  num: number;
  before: string;
  trap: string;
  after: string;
  trap2?: string;
  after2?: string;
}

interface DemoCopySpec {
  eyebrow: string;
  subjectTag: string;
  prompt: string;
  statements: readonly DemoStatement[];
  question: string;
  pickHint: string;
  scoredLabel: string;
  leakedLabel: string;
  diagnosisCorrect: string;
  diagnosisWrong: string;
  explanationCorrect: string;
  explanationWrong: string;
  ctaLabel: string;
  resetLabel: string;
}

const DEMO_COPY: Record<'en' | 'hi', DemoCopySpec> = {
  en: {
    eyebrow: '5-SECOND -0.66 TRAP DIAGNOSTIC',
    subjectTag: 'GS-1 Polity · Fundamental Rights & Writs',
    prompt: 'Consider the following statements regarding Constitutional Rights and Writs in India:',
    statements: [
      {
        num: 1,
        before:
          'The writ of Mandamus cannot be issued against a private individual or body unless entrusted with a public duty.',
        trap: '',
        after: '',
      },
      {
        num: 2,
        before: '',
        trap: 'All',
        after:
          ' Fundamental Rights under Part III of the Constitution are available ',
        trap2: 'exclusively',
        after2: ' to Indian citizens.',
      },
      {
        num: 3,
        before:
          'High Courts exercise a wider writ jurisdiction than the Supreme Court under Article 226.',
        trap: '',
        after: '',
      },
    ],
    question: 'Which of the statements given above are correct?',
    pickHint: 'Click an option to run an instant -0.66 leak diagnosis',
    scoredLabel: '+2.00 Scored',
    leakedLabel: '-0.66 Leaked',
    diagnosisCorrect: '50-50 Elimination Edge',
    diagnosisWrong: 'Extreme Qualifier Trap',
    explanationCorrect:
      'Sharp catch. Spotting the extreme qualifier “All … exclusively” in Statement 2 eliminates A, B, and D immediately — only Articles 15, 16, 19, 29 & 30 are citizen-only (Art. 14 & 21 cover foreigners too).',
    explanationWrong:
      'Statement 2 uses the classic UPSC extreme qualifier “All … exclusively” — only Articles 15, 16, 19, 29 & 30 are citizen-only (Art. 14 & 21 apply to foreigners too). One missed qualifier caused a 2.66-mark swing.',
    ctaLabel: 'Audit Your Own Leaks Free',
    resetLabel: 'Reset',
  },
  hi: {
    eyebrow: '5-सेकंड -0.66 ट्रैप डायग्नोस्टिक',
    subjectTag: 'GS-1 राजव्यवस्था · मौलिक अधिकार व रिट',
    prompt: 'भारत में संवैधानिक अधिकारों और रिट के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        num: 1,
        before:
          'परमादेश (Mandamus) रिट किसी निजी व्यक्ति या संस्था के विरुद्ध जारी नहीं की जा सकती, जब तक उसे सार्वजनिक कर्तव्य न सौंपा गया हो।',
        trap: '',
        after: '',
      },
      {
        num: 2,
        before: 'संविधान के भाग III के ',
        trap: 'सभी',
        after: ' मौलिक अधिकार ',
        trap2: 'केवल',
        after2: ' भारतीय नागरिकों को ही प्राप्त हैं।',
      },
      {
        num: 3,
        before:
          'अनुच्छेद 226 के अंतर्गत उच्च न्यायालयों की रिट अधिकारिता सर्वोच्च न्यायालय से अधिक व्यापक है।',
        trap: '',
        after: '',
      },
    ],
    question: 'उपर्युक्त कथनों में से कौन-से सही हैं?',
    pickHint: 'तुरंत -0.66 लीक ऑडिट देखने के लिए एक विकल्प चुनें',
    scoredLabel: '+2.00 अंक प्राप्त',
    leakedLabel: '-0.66 अंक लीक',
    diagnosisCorrect: '50-50 एलिमिनेशन एज',
    diagnosisWrong: 'अतिवादी शब्द ट्रैप (Extreme Qualifier)',
    explanationCorrect:
      'सटीक पहचान! कथन 2 में “सभी … केवल” अतिवादी शब्द पकड़ते ही विकल्प A, B और D तुरंत कट जाते हैं — केवल अनुच्छेद 15, 16, 19, 29 व 30 ही नागरिकों तक सीमित हैं (अनु. 14 व 21 विदेशियों को भी प्राप्त हैं)।',
    explanationWrong:
      'कथन 2 में UPSC का क्लासिक अतिवादी शब्द “सभी … केवल” छिपा है — केवल अनुच्छेद 15, 16, 19, 29 व 30 ही नागरिकों तक सीमित हैं (अनु. 14 व 21 विदेशियों को भी प्राप्त हैं)। एक ट्रैप से 2.66 अंकों का अंतर पड़ गया।',
    ctaLabel: 'अपने लीक्स फ्री ऑडिट करें',
    resetLabel: 'रीसेट',
  },
};

export default function LiveTrapDemo() {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const t = DEMO_COPY[lang];
  const fontClass = isHi ? 'font-devanagari leading-relaxed' : '';
  const headingFont = isHi
    ? 'font-devanagari font-bold tracking-[-0.015em]'
    : 'font-serif font-medium tracking-[-0.02em]';

  const [selected, setSelected] = useState<DemoOptionKey | null>(null);
  const isAnswered = selected !== null;
  const isCorrect = selected === CORRECT_OPTION;

  return (
    <section
      aria-label="Interactive -0.66 Trap Demo"
      className="border-b border-[#DED5C3]/75 bg-[#EDE6D6]/35 py-10 dark:border-[#2E2A24]/80 dark:bg-[#1A1815]/40 md:py-14"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="editorial-card overflow-hidden rounded-2xl border border-stone-200/80 bg-[#FBF8F1] dark:border-zinc-800/80 dark:bg-[#1D1B18]">
          {/* Compact Editorial Top Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED5C3]/80 bg-[#F6F1E7]/75 px-5 py-3 dark:border-[#2E2A24] dark:bg-[#141311]/70">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#B91C1C] dark:bg-[#E06C65]" />
              <span className="metric-num font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#14532D] dark:text-[#6EE7B7]">
                {t.eyebrow}
              </span>
            </div>
            <span
              className={`rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 font-mono text-[10.5px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] ${
                isHi ? 'font-devanagari font-medium' : ''
              }`}
            >
              {t.subjectTag}
            </span>
          </div>

          {/* Question & Interactive Options */}
          <div className="p-5 sm:p-6">
            <h2
              className={`text-base leading-snug text-[#1A1815] dark:text-[#F3EFE6] sm:text-lg ${headingFont}`}
            >
              {t.prompt}
            </h2>

            <ol className="mt-3.5 space-y-2">
              {t.statements.map((stmt) => {
                const hasTrap = Boolean(stmt.trap);
                return (
                  <li
                    key={stmt.num}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs leading-relaxed transition-colors duration-150 sm:text-[13px] ${
                      isAnswered && hasTrap
                        ? 'border-[#B91C1C]/35 bg-[#B91C1C]/[0.05] text-[#1A1815] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/10 dark:text-[#F3EFE6]'
                        : 'border-[#DED5C3]/75 bg-[#F6F1E7]/60 text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311]/60 dark:text-[#E5DFD3]'
                    } ${fontClass}`}
                  >
                    <span className="metric-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#DED5C3] bg-[#FBF8F1] font-mono text-[10.5px] font-semibold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
                      {stmt.num}
                    </span>
                    <span>
                      {stmt.before}
                      {stmt.trap && (
                        <mark
                          className={`rounded px-1 py-0.5 transition-colors ${
                            isAnswered
                              ? 'bg-[#B91C1C]/15 font-semibold text-[#991B1B] dark:bg-[#E06C65]/25 dark:text-[#F2ABA6]'
                              : 'bg-transparent font-normal text-inherit'
                          }`}
                        >
                          {stmt.trap}
                        </mark>
                      )}
                      {stmt.after}
                      {stmt.trap2 && (
                        <mark
                          className={`rounded px-1 py-0.5 transition-colors ${
                            isAnswered
                              ? 'bg-[#B91C1C]/15 font-semibold text-[#991B1B] dark:bg-[#E06C65]/25 dark:text-[#F2ABA6]'
                              : 'bg-transparent font-normal text-inherit'
                          }`}
                        >
                          {stmt.trap2}
                        </mark>
                      )}
                      {stmt.after2 ?? null}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p
                className={`text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${fontClass}`}
              >
                {t.question}
              </p>
              {!isAnswered && (
                <span
                  className={`font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E] ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  {t.pickHint}
                </span>
              )}
            </div>

            {/* 4 Compact Option Buttons */}
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_OPTIONS.map((opt) => {
                const isSelected = selected === opt.key;
                const isRightOption = opt.key === CORRECT_OPTION;
                const showCorrectStyle = isAnswered && isRightOption;
                const showWrongStyle =
                  isAnswered && isSelected && !isRightOption;

                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelected(opt.key)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all duration-150 sm:text-[13px] ${
                      showCorrectStyle
                        ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                        : showWrongStyle
                          ? 'border-[#B91C1C] bg-[#B91C1C]/10 text-[#991B1B] dark:border-[#E06C65] dark:bg-[#E06C65]/15 dark:text-[#F2ABA6]'
                          : isAnswered
                            ? 'border-[#DED5C3]/70 bg-[#F6F1E7]/45 text-[#5C564C] opacity-70 dark:border-[#2E2A24]/70 dark:bg-[#141311]/45 dark:text-[#A39B8E]'
                            : 'border-[#DED5C3] bg-[#F6F1E7]/80 text-[#1A1815] hover:border-[#14532D]/50 hover:bg-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#141311]/75 dark:text-[#F3EFE6] dark:hover:border-[#34A876]/50 dark:hover:bg-[#26231E]'
                    } ${fontClass}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold transition-colors ${
                          showCorrectStyle
                            ? 'border-[#14532D] bg-[#14532D] text-[#FBF8F1] dark:border-[#34A876] dark:bg-[#34A876] dark:text-[#141311]'
                            : showWrongStyle
                              ? 'border-[#B91C1C] bg-[#B91C1C] text-[#FBF8F1] dark:border-[#E06C65] dark:bg-[#E06C65] dark:text-[#141311]'
                              : 'border-[#D4C9B4] bg-[#FBF8F1] text-[#5C564C] dark:border-[#3A352D] dark:bg-[#1D1B18] dark:text-[#A39B8E]'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span>{isHi ? opt.hi : opt.en}</span>
                    </span>

                    {showCorrectStyle && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#6EE7B7]" />
                    )}
                    {showWrongStyle && (
                      <XCircle className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-[#F2ABA6]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Diagnosis Reveal Panel */}
            {isAnswered && (
              <div
                role="status"
                className={`animate-disclosure-in mt-4 rounded-xl border p-4 ${
                  isCorrect
                    ? 'border-[#14532D]/35 bg-[#14532D]/[0.07] dark:border-[#34A876]/35 dark:bg-[#34A876]/12'
                    : 'border-[#B91C1C]/35 bg-[#B91C1C]/[0.06] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/12'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`metric-num inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                        isCorrect
                          ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                          : 'bg-[#B91C1C] text-[#FBF8F1] dark:bg-[#E06C65] dark:text-[#141311]'
                      }`}
                    >
                      {isCorrect ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {isCorrect ? t.scoredLabel : t.leakedLabel}
                    </span>

                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                        isCorrect
                          ? 'border-[#14532D]/30 bg-[#FBF8F1] text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#1D1B18] dark:text-[#6EE7B7]'
                          : 'border-[#B45309]/35 bg-[#FBF8F1] text-[#9A3412] dark:border-[#D99B43]/40 dark:bg-[#1D1B18] dark:text-[#FBBF24]'
                      } ${isHi ? 'font-devanagari' : ''}`}
                    >
                      {isCorrect ? t.diagnosisCorrect : t.diagnosisWrong}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className={`inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#5C564C] transition hover:border-[#1A1815]/30 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6] ${
                      isHi ? 'font-devanagari' : ''
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t.resetLabel}
                  </button>
                </div>

                <p
                  className={`mt-2.5 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3] sm:text-[13px] ${fontClass}`}
                >
                  {isCorrect ? t.explanationCorrect : t.explanationWrong}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/70 pt-3 dark:border-[#2E2A24]">
                  <span className="metric-num font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                    GS-1 · +2.00 / -0.66 · 2.66-mark trap swing
                  </span>
                  <Link
                    href="/explore"
                    className={`inline-flex items-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] active:scale-[0.98] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E7E0D2] ${fontClass}`}
                  >
                    <span>{t.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
