'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getSemanticFeaturePalette,
  removeAtlasWeakLocationLocal,
  saveMissedRecallToMistakeVault,
} from '@/lib/atlasPalette';
import {
  recordGuestAttempt,
  shouldTriggerGuestSignInGate,
} from '@/lib/guestGate';
import { buildPinDropChallenges } from '@/lib/mappingData';
import type { MapLocationWithQuestions } from '@/types/mapping';

export interface FlashcardRecallBarProps {
  deck: MapLocationWithQuestions[];
  topicLabel: string;
  currentIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onExit: () => void;
  onLaunchLinkedPyq: (loc: MapLocationWithQuestions) => void;
  onRetrySubset?: (missedLocations: MapLocationWithQuestions[]) => void;
  onWeakListMutated?: () => void;
  /** Persist mastery when the learner taps "Knew It (✓)" */
  onMarkMastered?: (loc: MapLocationWithQuestions) => void;
  /** Persist weak location when the learner taps "Missed It (✗)" */
  onMarkWeak?: (loc: MapLocationWithQuestions) => void;
  /** Notify map canvas when the current card's answer is revealed so only that label appears */
  onRevealStateChange?: (revealedLocationId: string | null) => void;
  /** Disable keyboard shortcuts when a modal or inline practice runner is open */
  shortcutsDisabled?: boolean;
  isGuest?: boolean;
  onRequestGuestSignIn?: (context?: { questionIndex?: number }) => void;
}

export default function FlashcardRecallBar({
  deck,
  topicLabel,
  currentIndex,
  onIndexChange,
  onExit,
  onLaunchLinkedPyq,
  onRetrySubset,
  onWeakListMutated,
  onMarkMastered,
  onMarkWeak,
  onRevealStateChange,
  shortcutsDisabled = false,
  isGuest = false,
  onRequestGuestSignIn,
}: FlashcardRecallBarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [knewIds, setKnewIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [vaultToast, setVaultToast] = useState<string | null>(null);

  const currentCard = deck[currentIndex] ?? null;

  // Build smart 1-line clue map for the deck (reuses curated UPSC clues + metadata fallback)
  const clueById = useMemo(() => {
    const challenges = buildPinDropChallenges(deck);
    const map = new Map<string, { en: string; hi: string }>();
    for (const c of challenges) {
      map.set(c.targetLocation.id, { en: c.clueEn, hi: c.clueHi });
    }
    return map;
  }, [deck]);

  // Notify parent whenever revealed state changes so map reveals ONLY the answered feature's inline label
  useEffect(() => {
    if (!finished && revealed && currentCard) {
      onRevealStateChange?.(currentCard.id);
    } else {
      onRevealStateChange?.(null);
    }
    return () => {
      onRevealStateChange?.(null);
    };
  }, [revealed, finished, currentCard, onRevealStateChange]);

  // Reset card reveal/hint state whenever index or deck changes
  useEffect(() => {
    setRevealed(false);
    setShowHint(false);
    setVaultToast(null);
  }, [currentIndex, deck]);

  // Reset entire session when deck identity changes
  useEffect(() => {
    setKnewIds([]);
    setMissedIds([]);
    setFinished(false);
    setRevealed(false);
    setShowHint(false);
    setVaultToast(null);
  }, [deck]);

  const advanceCard = useCallback(() => {
    if (currentIndex + 1 >= deck.length) {
      setFinished(true);
    } else {
      const nextCard = deck[currentIndex + 1];
      if (
        isGuest &&
        nextCard &&
        shouldTriggerGuestSignInGate(`map-recall:${nextCard.id}`)
      ) {
        onRequestGuestSignIn?.({ questionIndex: currentIndex + 1 });
        return;
      }
      onIndexChange(currentIndex + 1);
    }
  }, [
    currentIndex,
    deck,
    isGuest,
    onIndexChange,
    onRequestGuestSignIn,
  ]);

  const handleMarkKnew = useCallback(() => {
    if (!currentCard) return;
    const attemptKey = `map-recall:${currentCard.id}`;
    if (isGuest) {
      if (shouldTriggerGuestSignInGate(attemptKey)) {
        onRequestGuestSignIn?.({ questionIndex: currentIndex });
        return;
      }
      recordGuestAttempt(attemptKey);
    }
    setKnewIds((prev) =>
      prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
    );
    setMissedIds((prev) => prev.filter((id) => id !== currentCard.id));
    removeAtlasWeakLocationLocal(currentCard.id);
    onMarkMastered?.(currentCard);
    onWeakListMutated?.();
    advanceCard();
  }, [
    currentCard,
    currentIndex,
    isGuest,
    onRequestGuestSignIn,
    advanceCard,
    onMarkMastered,
    onWeakListMutated,
  ]);

  const handleMarkMissed = useCallback(async () => {
    if (!currentCard || savingVault) return;
    const attemptKey = `map-recall:${currentCard.id}`;
    if (isGuest) {
      if (shouldTriggerGuestSignInGate(attemptKey)) {
        onRequestGuestSignIn?.({ questionIndex: currentIndex });
        return;
      }
      recordGuestAttempt(attemptKey);
    }
    setSavingVault(true);
    setMissedIds((prev) =>
      prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
    );
    setKnewIds((prev) => prev.filter((id) => id !== currentCard.id));

    onMarkWeak?.(currentCard);
    const { syncedVaultQuestions } =
      await saveMissedRecallToMistakeVault(currentCard);
    onWeakListMutated?.();
    setSavingVault(false);

    setVaultToast(
      syncedVaultQuestions > 0
        ? isHi
          ? `कमज़ोर डेक + मिस्टेक वॉल्ट में ${syncedVaultQuestions} प्रश्न सेव हुए`
          : `Saved to Weak Map Deck + ${syncedVaultQuestions} Q${syncedVaultQuestions === 1 ? '' : 's'} synced to Mistake Vault`
        : isHi
          ? 'कमज़ोर मैप डेक में सेव किया गया'
          : 'Saved to Weak Map Deck for spaced revision'
    );

    window.setTimeout(() => {
      advanceCard();
    }, 450);
  }, [
    currentCard,
    currentIndex,
    isGuest,
    onRequestGuestSignIn,
    savingVault,
    isHi,
    advanceCard,
    onMarkWeak,
    onWeakListMutated,
  ]);

  const handleRestart = () => {
    setKnewIds([]);
    setMissedIds([]);
    setFinished(false);
    setRevealed(false);
    setShowHint(false);
    onIndexChange(0);
  };

  // Keyboard shortcuts: Space = Reveal, ArrowRight = Next, H = Hint, 1/K = Knew, 2/M = Missed
  useEffect(() => {
    if (shortcutsDisabled || finished || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        advanceCard();
        return;
      }

      if ((e.key === 'h' || e.key === 'H') && !revealed) {
        e.preventDefault();
        setShowHint((prev) => !prev);
        return;
      }

      if (revealed && (e.key === '1' || e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        handleMarkKnew();
        return;
      }

      if (revealed && (e.key === '2' || e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        void handleMarkMissed();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsDisabled,
    finished,
    currentCard,
    revealed,
    advanceCard,
    handleMarkKnew,
    handleMarkMissed,
    onExit,
  ]);

  if (deck.length === 0) return null;

  // =========================================================================
  // Session Completion Summary Bar
  // =========================================================================
  if (finished) {
    const missedLocations = deck.filter((loc) => missedIds.includes(loc.id));
    const accuracy =
      deck.length > 0 ? Math.round((knewIds.length / deck.length) * 100) : 0;

    return (
      <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/96 p-4 shadow-[0_18px_50px_rgba(26,24,21,0.22)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/96">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
              <Sparkles className="h-3.5 w-3.5" />
              {isHi ? 'रिकॉल सत्र पूर्ण' : 'FLASHCARD RECALL COMPLETE'} ·{' '}
              {topicLabel}
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-serif text-xl font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {accuracy}% {isHi ? 'सटीक' : 'Recall'}
              </span>
              <span className="font-mono text-xs font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                ✓ {knewIds.length} {isHi ? 'सही' : 'Knew'}
              </span>
              <span className="font-mono text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                ✗ {missedIds.length} {isHi ? 'चूके' : 'Missed'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {missedLocations.length > 0 && onRetrySubset && (
              <button
                type="button"
                onClick={() => onRetrySubset(missedLocations)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45309] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#92400E] dark:bg-[#D99B43] dark:text-[#141311]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isHi
                  ? `चूके हुए दोहराएँ (${missedLocations.length})`
                  : `Retry Missed (${missedLocations.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isHi ? 'फिर से शुरू करें' : 'Restart'}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
            >
              {isHi ? 'एटलस पर लौटें' : 'Back to Atlas'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentCard) return null;

  const palette = getSemanticFeaturePalette(currentCard);
  const progressPct = Math.round(((currentIndex + 1) / deck.length) * 100);
  const clue = clueById.get(currentCard.id);
  const clueText = isHi ? clue?.hi : clue?.en;
  const facts = (
    isHi && currentCard.quick_facts_hi && currentCard.quick_facts_hi.length > 0
      ? currentCard.quick_facts_hi
      : currentCard.quick_facts
  ).slice(0, 2);

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/96 shadow-[0_18px_50px_rgba(26,24,21,0.24)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/96">
      {/* Slim Amber-Gold Progress Rail */}
      <div className="h-1 w-full bg-[#EDE6D6] dark:bg-[#26231E]">
        <div
          className="h-full bg-[#D97706] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3.5 sm:p-4">
        {/* Top Meta Strip: Progress + Topic + Tallies + Close */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#B45309] tabular-nums dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              {currentIndex + 1} / {deck.length}
            </span>

            <span className="rounded-md bg-[#EDE6D6] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]">
              {topicLabel}
            </span>

            {currentCard.pyq_years.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/30 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                <Flame className="h-2.5 w-2.5" />
                UPSC {currentCard.pyq_years.join(', ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tabular-nums">
              <span className="text-[#14532D] dark:text-[#6EE7B7]">
                ✓ {knewIds.length}
              </span>
              <span className="text-[#B91C1C] dark:text-[#F87171]">
                ✗ {missedIds.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit Flashcard Recall"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* BEFORE REVEAL: Prompt + Optional 1-line Smart Clue + Reveal CTA  */}
        {/* ================================================================ */}
        {!revealed ? (
          <div className="mt-3 space-y-3">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                >
                  {isHi
                    ? `मानचित्र पर सुनहरे रंग में हाइलाइट किए गए ${palette.kindLabelHi} की पहचान करें।`
                    : `Identify the highlighted ${palette.kindLabel} glowing in Amber-Gold on the map.`}
                </p>
                {currentCard.state_or_country && !showHint && (
                  <p className="mt-0.5 font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                    {isHi ? 'संकेत के लिए "हिंट" पर क्लिक करें या Space दबाएँ।' : 'Test your recall before revealing · Press Space to reveal'}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-3 py-1.5 text-xs font-semibold transition sm:self-center ${
                  showHint
                    ? 'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]'
                    : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{isHi ? 'हिंट चाहिए?' : 'Need a hint?'}</span>
              </button>
            </div>

            {showHint && clueText && (
              <div
                className={`rounded-xl border border-[#D97706]/30 bg-[#D97706]/[0.08] px-3 py-2 text-xs leading-relaxed text-[#1A1815] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10 dark:text-[#F3EFE6] ${langFont}`}
              >
                <span className="mr-1.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:text-[#D99B43]">
                  {isHi ? 'संकेत:' : 'Clue:'}
                </span>
                {clueText}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.99] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <Eye className="h-4 w-4" />
                <span>{isHi ? 'उत्तर देखें' : 'Reveal Answer'}</span>
                <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline">
                  Space
                </kbd>
              </button>

              <button
                type="button"
                onClick={advanceCard}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3.5 py-2.5 text-xs font-semibold text-[#5C564C] transition hover:border-[#1A1815]/30 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              >
                <span>{isHi ? 'अगला' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
                <kbd className="hidden rounded border border-[#DED5C3] bg-[#FBF8F1] px-1 py-0.5 font-mono text-[9px] dark:border-[#2E2A24] dark:bg-[#1D1B18] sm:inline">
                  →
                </kbd>
              </button>
            </div>
          </div>
        ) : (
          /* ============================================================== */
          /* AFTER REVEAL: Name + Hindi + 2 Exam Facts + Self-Rating CTAs   */
          /* ============================================================== */
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3
                  className={`font-serif text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] sm:text-lg ${langFont}`}
                >
                  {pickLang(lang, currentCard.name, currentCard.name_hi)}
                </h3>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  {!isHi && currentCard.name_hi && (
                    <span className="font-devanagari text-xs font-medium text-[#5C564C] dark:text-[#A39B8E]">
                      {currentCard.name_hi}
                    </span>
                  )}
                  {currentCard.state_or_country && (
                    <span className="font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                      · {currentCard.state_or_country}
                    </span>
                  )}
                </div>
              </div>

              {currentCard.linked_questions.length > 0 && (
                <button
                  type="button"
                  onClick={() => onLaunchLinkedPyq(currentCard)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#14532D]/10 px-3 py-1.5 text-[11px] font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>
                    {isHi
                      ? `PYQ हल करें (${currentCard.linked_questions.length})`
                      : `Solve Linked PYQ (${currentCard.linked_questions.length})`}
                  </span>
                </button>
              )}
            </div>

            {/* 2 Crisp UPSC Exam Facts */}
            {facts.length > 0 && (
              <ul className="space-y-1.5">
                {facts.map((fact, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2 rounded-xl border border-[#DED5C3]/85 bg-[#F6F1E7] px-3 py-2 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#14532D]/12 font-mono text-[9.5px] font-bold text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                      {idx + 1}
                    </span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            )}

            {vaultToast && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{vaultToast}</span>
              </div>
            )}

            {/* Self-Assessment Buttons: Knew It | Missed It -> Mistake Vault | Next */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleMarkKnew}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.99] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isHi ? 'याद था (✓)' : 'Knew It (✓)'}</span>
              </button>

              <button
                type="button"
                disabled={savingVault}
                onClick={() => void handleMarkMissed()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B] transition hover:bg-[#B91C1C] hover:text-white active:scale-[0.99] disabled:opacity-60 dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#FCA5A5] dark:hover:bg-[#DC2626] dark:hover:text-white"
              >
                {currentCard.linked_questions.length > 0 ? (
                  <BookmarkPlus className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">
                  {isHi
                    ? 'भूल गया — मिस्टेक वॉल्ट में सेव करें'
                    : 'Missed It — Save to Mistake Vault'}
                </span>
              </button>

              <button
                type="button"
                onClick={advanceCard}
                title="Skip to next card (→)"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
