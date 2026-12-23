'use client';

import React from 'react';
import { Crosshair, ListOrdered, Lock, Target, Zap } from 'lucide-react';
import { useLanguage } from '@/components/i18n/LanguageProvider';

export interface AtlasPracticePanelProps {
  quizModeUnlocked: boolean;
  weakCount: number;
  onStartFlashcards: () => void;
  onStartOrderDrill: () => void;
  onStartPyqQuiz: () => void;
  onReviseWeakSpots: () => void;
}

/**
 * Clean Practice hub. Selecting a mode switches the map into a
 * distraction-free practice workspace (sidebar auto-collapses).
 */
export default function AtlasPracticePanel({
  quizModeUnlocked,
  weakCount,
  onStartFlashcards,
  onStartOrderDrill,
  onStartPyqQuiz,
  onReviseWeakSpots,
}: AtlasPracticePanelProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';

  const cards = [
    {
      key: 'flash',
      Icon: Zap,
      title: isHi ? 'फ़्लैशकार्ड रिकॉल' : 'Flashcard Recall',
      desc: isHi
        ? 'सक्रिय परतों पर छिपे लेबल से नाम पहचानें।'
        : 'Name the highlighted feature, reveal, self-grade.',
      onClick: onStartFlashcards,
      locked: false,
      accent: '#D97706',
    },
    {
      key: 'order',
      Icon: ListOrdered,
      title: isHi ? 'N→S / W→E क्रम ड्रिल' : 'N→S / W→E Order Drill',
      desc: isHi
        ? 'A–D पिन को सही क्रम में लगाएँ।'
        : 'Sequence blank A–D pins in the right geographic order.',
      onClick: onStartOrderDrill,
      locked: !quizModeUnlocked,
      accent: '#14532D',
    },
    {
      key: 'pyq',
      Icon: Crosshair,
      title: isHi ? 'PYQ मैप क्विज़' : 'PYQ Map Quiz',
      desc: isHi
        ? 'पिछले वर्षों के मैप-आधारित प्रश्न हल करें।'
        : 'Pin-drop practice on real UPSC map-based PYQs.',
      onClick: onStartPyqQuiz,
      locked: !quizModeUnlocked,
      accent: '#14532D',
    },
    {
      key: 'weak',
      Icon: Target,
      title: isHi
        ? `कमज़ोर स्थान दोहराएँ (${weakCount})`
        : `Revise Weak Spots (${weakCount})`,
      desc: isHi
        ? 'केवल वे स्थान जो आपसे छूटे।'
        : 'Only the locations you previously missed.',
      onClick: onReviseWeakSpots,
      locked: false,
      disabled: weakCount === 0,
      accent: '#B45309',
    },
  ];

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-3">
      <div>
        <h2
          className={`font-serif text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${isHi ? 'font-devanagari' : ''}`}
        >
          {isHi ? 'अभ्यास केंद्र' : 'Practice Hub'}
        </h2>
        <p className="mt-0.5 text-[11px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
          {isHi
            ? 'एक मोड चुनें — मैप ध्यान-भंग-मुक्त अभ्यास मोड में बदल जाएगा।'
            : 'Pick a mode — the map switches to distraction-free practice.'}
        </p>
      </div>

      <ul className="space-y-1.5">
        {cards.map(({ key, Icon, title, desc, onClick, locked, disabled, accent }) => (
          <li key={key}>
            <button
              type="button"
              onClick={onClick}
              disabled={disabled}
              className="group flex w-full items-start gap-2.5 rounded-xl border border-[#DED5C3] bg-[#FBF8F1] p-3 text-left transition hover:border-[#14532D]/45 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:hover:border-[#34A876]/50"
            >
              <span
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${accent}1F`, color: accent }}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                  {title}
                  {locked && <Lock className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />}
                </span>
                <span className="mt-0.5 block text-[10.5px] leading-snug text-[#5C564C] dark:text-[#A39B8E]">
                  {desc}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
