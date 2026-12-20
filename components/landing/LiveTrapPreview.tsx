'use client';

import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, X, XCircle } from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { SignalPill } from '@/components/signals/SignalPill';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { GOLDEN_RULE } from '@/lib/signals';
import type { OptionKey } from '@/types/diagnostic';

interface DemoStatement {
  id: string;
  en: string;
  hi: string;
  isCorrect: boolean;
}

interface DemoOption {
  key: OptionKey;
  en: string;
  hi: string;
}

const DEMO_PYQ = {
  correctOption: 'B' as OptionKey,
  stemEn: 'Consider the following statements:',
  stemHi: 'निम्नलिखित कथनों पर विचार कीजिए:',
  promptEn: 'Which of the statements given above is/are correct?',
  promptHi: 'उपर्युक्त कथनों में से कौन-सा/से सही है/हैं?',
  statements: [
    {
      id: '1',
      en: 'The Constitution of India classifies the ministers into four ranks viz. Cabinet Minister, Minister of State with Independent Charge, Minister of State and Deputy Minister.',
      hi: 'भारत का संविधान मंत्रियों को चार श्रेणियों अर्थात् कैबिनेट मंत्री, स्वतंत्र प्रभार वाले राज्य मंत्री, राज्य मंत्री और उप मंत्री में वर्गीकृत करता है।',
      isCorrect: false,
    },
    {
      id: '2',
      en: 'The total number of ministers in the Union Government, including the Prime Minister, shall not exceed 15 percent of the total number of members in the Lok Sabha.',
      hi: 'प्रधानमंत्री सहित संघ सरकार में मंत्रियों की कुल संख्या लोक सभा के सदस्यों की कुल संख्या के 15 प्रतिशत से अधिक नहीं होगी।',
      isCorrect: true,
    },
  ] as DemoStatement[],
  options: [
    { key: 'A', en: '1 only', hi: 'केवल 1' },
    { key: 'B', en: '2 only', hi: 'केवल 2' },
    { key: 'C', en: 'Both 1 and 2', hi: '1 और 2 दोनों' },
    { key: 'D', en: 'Neither 1 nor 2', hi: 'न तो 1, न ही 2' },
  ] as DemoOption[],
  trapKeywordsEn: ['Constitution of India classifies', 'four ranks'],
  trapKeywordsHi: ['संविधान मंत्रियों को चार श्रेणियों', 'वर्गीकृत करता है'],
  explanationEn:
    'Statement 1 is FALSE: The Constitution of India does NOT classify ministers into four ranks—this 4-tier hierarchy stems from parliamentary convention and the Salaries and Allowances of Ministers Act, 1952 (the word "Cabinet" appears only once in Article 352). Statement 2 is TRUE: Article 75(1A), inserted by the 91st Constitutional Amendment Act (2003), caps the Union Council of Ministers (including the PM) at 15% of total Lok Sabha strength.',
  explanationHi:
    'कथन 1 गलत है: भारत का संविधान मंत्रियों को चार श्रेणियों में वर्गीकृत नहीं करता—यह चार-स्तरीय व्यवस्था संसदीय परंपरा और मंत्रियों के वेतन एवं भत्ते अधिनियम, 1952 से आती है ("कैबिनेट" शब्द संविधान में केवल अनुच्छेद 352 में आता है)। कथन 2 सही है: 91वें संविधान संशोधन अधिनियम (2003) द्वारा जोड़े गए अनुच्छेद 75(1A) के अनुसार प्रधानमंत्री सहित संघीय मंत्रिपरिषद की कुल संख्या लोक सभा की कुल सदस्य संख्या के 15% से अधिक नहीं हो सकती।',
};

export function LiveTrapPreview() {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<OptionKey | null>(null);
  const [eliminated, setEliminated] = useState<OptionKey[]>([]);
  const [revealed, setRevealed] = useState(false);

  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';
  const activeTraps = isHi ? DEMO_PYQ.trapKeywordsHi : DEMO_PYQ.trapKeywordsEn;

  const toggleEliminate = (key: OptionKey, e: React.MouseEvent) => {
    e.stopPropagation();
    if (revealed) return;
    setEliminated((prev) => {
      if (prev.includes(key)) {
        return prev.filter((k) => k !== key);
      }
      if (selected === key) {
        setSelected(null);
      }
      return [...prev, key];
    });
  };

  const handleSelect = (key: OptionKey) => {
    if (revealed || eliminated.includes(key)) return;
    setSelected((prev) => (prev === key ? null : key));
  };

  const handleReset = () => {
    setSelected(null);
    setEliminated([]);
    setRevealed(false);
  };

  const isCorrect = selected === DEMO_PYQ.correctOption;
  const scoreDelta =
    selected === null ? '0.00' : isCorrect ? '+2.00' : '-0.66';

  return (
    <section
      aria-label="Live PYQ Signal Demo"
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6"
    >
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101216] shadow-2xl shadow-black/40">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              LIVE PYQ SIGNAL DEMO · UPSC CSE 2022
            </span>
          </div>
          <div className="flex items-center gap-2">
            {revealed && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                {isHi ? 'फिर से प्रयास' : 'Reset'}
              </button>
            )}
            <LanguageToggle compact />
          </div>
        </div>

        {/* Question Body */}
        <div className="space-y-5 p-4 sm:p-6">
          <div className="space-y-3">
            <p className={`text-sm font-medium text-slate-200 ${langFont}`}>
              {pickLang(lang, DEMO_PYQ.stemEn, DEMO_PYQ.stemHi)}
            </p>

            <div className="space-y-2.5">
              {DEMO_PYQ.statements.map((stmt) => (
                <div
                  key={stmt.id}
                  className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm transition ${
                    revealed
                      ? stmt.isCorrect
                        ? 'border-emerald-500/25 bg-emerald-500/[0.04] text-slate-100'
                        : 'border-rose-500/25 bg-rose-500/[0.04] text-slate-100'
                      : 'border-white/[0.07] bg-[#0B0D11] text-slate-200'
                  }`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] font-mono text-[11px] font-semibold text-slate-300">
                    {stmt.id}
                  </span>
                  <p className={`flex-1 ${langFont}`}>
                    <TrapHighlighter
                      text={pickLang(lang, stmt.en, stmt.hi)}
                      trapKeywords={activeTraps}
                      active={revealed}
                    />
                  </p>
                  {revealed && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        stmt.isCorrect
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {stmt.isCorrect ? 'TRUE' : 'FALSE'}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <p className={`text-sm font-medium text-slate-300 ${langFont}`}>
              {pickLang(lang, DEMO_PYQ.promptEn, DEMO_PYQ.promptHi)}
            </p>
          </div>

          {/* OMR Options */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {DEMO_PYQ.options.map((opt) => {
              const isSelected = selected === opt.key;
              const isEliminated = eliminated.includes(opt.key);
              const isOptionCorrect = opt.key === DEMO_PYQ.correctOption;

              let rowClasses =
                'border-white/[0.08] bg-[#0B0D11] hover:border-white/[0.18]';
              let bubbleClasses =
                'border-white/[0.16] bg-white/[0.03] text-slate-300';

              if (revealed) {
                if (isOptionCorrect) {
                  rowClasses = 'border-emerald-500/45 bg-emerald-500/[0.09]';
                  bubbleClasses =
                    'border-emerald-500 bg-emerald-600 text-white ring-2 ring-emerald-500/30';
                } else if (isSelected && !isOptionCorrect) {
                  rowClasses = 'border-rose-500/45 bg-rose-500/[0.09]';
                  bubbleClasses =
                    'border-rose-500 bg-rose-600 text-white ring-2 ring-rose-500/30';
                }
              } else if (isSelected) {
                rowClasses = 'border-emerald-500/50 bg-emerald-500/[0.08]';
                bubbleClasses =
                  'border-emerald-500 bg-emerald-600 text-white ring-2 ring-emerald-500/30';
              } else if (isEliminated) {
                rowClasses = 'border-white/[0.05] bg-white/[0.01]';
                bubbleClasses = 'border-white/[0.08] text-slate-500';
              }

              return (
                <div
                  key={opt.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelect(opt.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelect(opt.key);
                    }
                  }}
                  className={`group flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${rowClasses}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold transition ${bubbleClasses}`}
                    >
                      {opt.key}
                    </span>
                    <span
                      className={`text-sm font-medium text-slate-100 transition ${langFont} ${
                        isEliminated && !revealed
                          ? 'line-through opacity-35'
                          : ''
                      }`}
                    >
                      {pickLang(lang, opt.en, opt.hi)}
                    </span>
                  </div>

                  {!revealed && (
                    <button
                      type="button"
                      onClick={(e) => toggleEliminate(opt.key, e)}
                      title={
                        isEliminated
                          ? isHi
                            ? 'विकल्प वापस लाएँ'
                            : 'Restore option'
                          : isHi
                            ? 'विकल्प काटें'
                            : 'Eliminate option'
                      }
                      aria-label={
                        isEliminated
                          ? `Restore option ${opt.key}`
                          : `Eliminate option ${opt.key}`
                      }
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs transition ${
                        isEliminated
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                          : 'border-white/[0.08] bg-white/[0.02] text-slate-500 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300'
                      }`}
                    >
                      {isEliminated ? (
                        <RotateCcw className="h-3 w-3" />
                      ) : (
                        <X className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Primary Action */}
          {!revealed && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className={`text-xs text-slate-400 ${langFont}`}>
                {isHi
                  ? 'टिप: किसी विकल्प को काटने के लिए दाईं ओर X दबाएँ — ठीक SahiTick टेस्ट प्लेयर की तरह।'
                  : 'Tip: Click X on any option to strike it out — just like the SahiTick exam player.'}
              </p>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className={`inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 ${
                  isHi ? 'font-devanagari' : ''
                }`}
              >
                <Sparkles className="h-4 w-4" />
                {isHi ? '8-सिग्नल विश्लेषण देखें' : 'Reveal 8-Signal Diagnosis'}
              </button>
            </div>
          )}

          {/* Revealed 8-Signal Diagnosis Panel */}
          {revealed && (
            <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#0B0D11] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {selected === null ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/30 bg-slate-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-300">
                      SKIPPED · {scoreDelta}
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      CORRECT · {scoreDelta}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-rose-300">
                      <XCircle className="h-3.5 w-3.5" />
                      TRAP HIT · {scoreDelta}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SignalPill code="FACT_DATA_SWAP_TRAP" />
                  <SignalPill code="EXTREME_SCOPE_TRAP" />
                </div>
              </div>

              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-slate-300">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-rose-300">
                  {isHi ? 'पकड़े गए ट्रैप शब्द' : 'Highlighted Examiner Trap'}
                </span>
                <p className={langFont}>
                  <TrapHighlighter
                    text={pickLang(
                      lang,
                      DEMO_PYQ.statements[0].en,
                      DEMO_PYQ.statements[0].hi
                    )}
                    trapKeywords={activeTraps}
                    active
                  />
                </p>
              </div>

              <p className={`text-sm text-slate-300 ${langFont}`}>
                {pickLang(
                  lang,
                  DEMO_PYQ.explanationEn,
                  DEMO_PYQ.explanationHi
                )}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
                <p
                  className={`text-xs font-medium text-slate-400 ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  <span className="text-emerald-400">★</span>{' '}
                  {GOLDEN_RULE[lang]}
                </p>
                <a
                  href="#test-hub"
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300 ${
                    isHi ? 'font-devanagari' : ''
                  }`}
                >
                  {isHi
                    ? 'फ्री डायग्नोस्टिक टेस्ट शुरू करें →'
                    : 'Try Full Free Diagnostic Test →'}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default LiveTrapPreview;
