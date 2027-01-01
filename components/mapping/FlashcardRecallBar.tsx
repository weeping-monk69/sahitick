'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Keyboard,
  ListChecks,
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
import { getConceptsForMapLocation } from '@/lib/mapTheoryGlossary';
import {
  generateRecallOptions,
  isRecallAnswerMatch,
} from '@/lib/recallMatcher';
import type { MapLocationWithQuestions } from '@/types/mapping';
import { InlineConceptChips } from './MapTheorySheet';

const RECALL_MODE_STORAGE_KEY = 'sahitick_map_recall_mode_v1';
const OPTION_LETTERS: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

export type RecallInputMode = 'type' | 'mcq';

export interface RecallSessionStats {
  recalled: number;
  attempted: number;
  streak: number;
}

type CardVerdict =
  | {
      kind: 'typed_correct';
      exact: boolean;
      typedValue: string;
    }
  | {
      kind: 'mcq_correct';
      pickedOptionId: string;
    }
  | {
      kind: 'mcq_wrong';
      pickedOptionId: string;
    }
  | {
      kind: 'revealed';
    };

export interface FlashcardRecallBarProps {
  deck: MapLocationWithQuestions[];
  /** Full loaded Atlas catalog used to pick realistic same-category/region distractors */
  allLocations?: MapLocationWithQuestions[];
  topicLabel: string;
  currentIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onExit: () => void;
  onLaunchLinkedPyq: (loc: MapLocationWithQuestions) => void;
  onRetrySubset?: (missedLocations: MapLocationWithQuestions[]) => void;
  onWeakListMutated?: () => void;
  /** Persist mastery when the learner recalls correctly or taps "Knew It (✓)" */
  onMarkMastered?: (loc: MapLocationWithQuestions) => void;
  /** Persist weak location when the learner misses or taps "Missed It (✗)" */
  onMarkWeak?: (loc: MapLocationWithQuestions) => void;
  /** Notify map canvas when the current card's answer is revealed so only that label appears */
  onRevealStateChange?: (revealedLocationId: string | null) => void;
  /** Notify parent toolbar of live Recalled / Attempted / Streak counts */
  onSessionStatsChange?: (stats: RecallSessionStats) => void;
  /** Disable keyboard shortcuts when a modal or inline practice runner is open */
  shortcutsDisabled?: boolean;
  isGuest?: boolean;
  onRequestGuestSignIn?: (context?: { questionIndex?: number }) => void;
}

function readStoredRecallMode(): RecallInputMode {
  if (typeof window === 'undefined') return 'type';
  try {
    const raw = window.localStorage.getItem(RECALL_MODE_STORAGE_KEY);
    return raw === 'mcq' ? 'mcq' : 'type';
  } catch {
    return 'type';
  }
}

export default function FlashcardRecallBar({
  deck,
  allLocations = [],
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
  onSessionStatsChange,
  shortcutsDisabled = false,
  isGuest = false,
  onRequestGuestSignIn,
}: FlashcardRecallBarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [preferredMode, setPreferredMode] = useState<RecallInputMode>('type');
  const [pinFallbackMcq, setPinFallbackMcq] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [wrongTryHint, setWrongTryHint] = useState(false);
  const [verdict, setVerdict] = useState<CardVerdict | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [knewIds, setKnewIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [vaultToast, setVaultToast] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate persisted recall style preference
  useEffect(() => {
    setPreferredMode(readStoredRecallMode());
  }, []);

  const handleSetPreferredMode = (nextMode: RecallInputMode) => {
    setPreferredMode(nextMode);
    setPinFallbackMcq(false);
    setWrongTryHint(false);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(RECALL_MODE_STORAGE_KEY, nextMode);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const currentCard = deck[currentIndex] ?? null;
  const activeViewMode: RecallInputMode =
    preferredMode === 'mcq' || pinFallbackMcq ? 'mcq' : 'type';

  // Build smart 1-line clue map for the deck (reuses curated UPSC clues + metadata fallback)
  const clueById = useMemo(() => {
    const challenges = buildPinDropChallenges(deck);
    const map = new Map<string, { en: string; hi: string }>();
    for (const c of challenges) {
      map.set(c.targetLocation.id, { en: c.clueEn, hi: c.clueHi });
    }
    return map;
  }, [deck]);

  // Deterministic 4-option set for current card
  const mcqOptions = useMemo(() => {
    if (!currentCard) return [];
    const pool = allLocations.length > 0 ? allLocations : deck;
    return generateRecallOptions(currentCard, pool, 4);
  }, [currentCard, allLocations, deck]);

  // Linked UPSC Map Theory concepts (only rendered AFTER reveal so zero hints leak!)
  const revealedTheoryConcepts = useMemo(() => {
    if (!revealed || !currentCard) return [];
    const meta = currentCard.metadata ?? {};
    const summaryParts = [
      meta.tooltip_hook ?? '',
      meta.origin ?? '',
      meta.mouth ?? '',
      meta.mountain_type ?? '',
      meta.lake_type ?? '',
      meta.biome ?? '',
      meta.resource_type ?? '',
      meta.strategic_importance ?? '',
      meta.why_in_news ?? '',
    ].filter(Boolean);
    return getConceptsForMapLocation({
      name: currentCard.name,
      category: currentCard.category,
      subcategory: currentCard.sub_category,
      subject_pillar: currentCard.subject_pillar,
      summary: summaryParts.join(' '),
      facts: currentCard.quick_facts,
      state: currentCard.state_or_country ?? undefined,
    });
  }, [revealed, currentCard]);

  // Emit live session stats for MappingHubClient's compact top Recall pill
  useEffect(() => {
    const attemptedSet = new Set<string>([...knewIds, ...missedIds]);
    onSessionStatsChange?.({
      recalled: knewIds.length,
      attempted: attemptedSet.size,
      streak,
    });
  }, [knewIds, missedIds, streak, onSessionStatsChange]);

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

  // Reset per-card local state cleanly whenever index or deck changes
  useEffect(() => {
    setRevealed(false);
    setShowHint(false);
    setVaultToast(null);
    setTypedAnswer('');
    setWrongTryHint(false);
    setPinFallbackMcq(false);
    setVerdict(null);
  }, [currentIndex, deck]);

  // Reset entire session when deck identity changes
  useEffect(() => {
    setKnewIds([]);
    setMissedIds([]);
    setStreak(0);
    setFinished(false);
    setRevealed(false);
    setShowHint(false);
    setVaultToast(null);
    setTypedAnswer('');
    setWrongTryHint(false);
    setPinFallbackMcq(false);
    setVerdict(null);
  }, [deck]);

  const checkGuestAttemptGate = useCallback(
    (card: MapLocationWithQuestions): boolean => {
      if (!isGuest) return true;
      const attemptKey = `map-recall:${card.id}`;
      if (shouldTriggerGuestSignInGate(attemptKey)) {
        onRequestGuestSignIn?.({ questionIndex: currentIndex });
        return false;
      }
      recordGuestAttempt(attemptKey);
      return true;
    },
    [isGuest, currentIndex, onRequestGuestSignIn]
  );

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

  const recordCorrectRecall = useCallback(
    (card: MapLocationWithQuestions) => {
      setKnewIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
      setMissedIds((prev) => prev.filter((id) => id !== card.id));
      setStreak((prev) => prev + 1);
      removeAtlasWeakLocationLocal(card.id);
      onMarkMastered?.(card);
      onWeakListMutated?.();
    },
    [onMarkMastered, onWeakListMutated]
  );

  const recordMissedRecall = useCallback(
    async (card: MapLocationWithQuestions) => {
      setMissedIds((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]));
      setKnewIds((prev) => prev.filter((id) => id !== card.id));
      setStreak(0);
      onMarkWeak?.(card);
      setSavingVault(true);
      try {
        const { syncedVaultQuestions } =
          await saveMissedRecallToMistakeVault(card);
        onWeakListMutated?.();
        setVaultToast(
          syncedVaultQuestions > 0
            ? isHi
              ? `कमज़ोर डेक + मिस्टेक वॉल्ट में ${syncedVaultQuestions} प्रश्न सेव हुए`
              : `Saved to Weak Map Deck + ${syncedVaultQuestions} Q${syncedVaultQuestions === 1 ? '' : 's'} synced to Mistake Vault`
            : isHi
              ? 'कमज़ोर मैप डेक में सेव किया गया'
              : 'Saved to Weak Map Deck for spaced revision'
        );
      } finally {
        setSavingVault(false);
      }
    },
    [isHi, onMarkWeak, onWeakListMutated]
  );

  // Submit typed answer
  const handleTypedSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!currentCard || revealed) return;

      const trimmed = typedAnswer.trim();
      if (!trimmed) {
        inputRef.current?.focus();
        return;
      }

      const result = isRecallAnswerMatch(trimmed, {
        name: currentCard.name,
        name_hi: currentCard.name_hi,
      });

      if (result.matched) {
        if (!checkGuestAttemptGate(currentCard)) return;
        setWrongTryHint(false);
        setVerdict({
          kind: 'typed_correct',
          exact: result.exact,
          typedValue: trimmed,
        });
        setRevealed(true);
        recordCorrectRecall(currentCard);
      } else {
        setWrongTryHint(true);
        inputRef.current?.focus();
      }
    },
    [
      currentCard,
      revealed,
      typedAnswer,
      checkGuestAttemptGate,
      recordCorrectRecall,
    ]
  );

  // Pick one of the 4 MCQ options
  const handlePickMcqOption = useCallback(
    (picked: MapLocationWithQuestions) => {
      if (!currentCard || revealed) return;
      if (!checkGuestAttemptGate(currentCard)) return;

      setWrongTryHint(false);
      setRevealed(true);

      if (picked.id === currentCard.id) {
        setVerdict({ kind: 'mcq_correct', pickedOptionId: picked.id });
        recordCorrectRecall(currentCard);
      } else {
        setVerdict({ kind: 'mcq_wrong', pickedOptionId: picked.id });
        void recordMissedRecall(currentCard);
      }
    },
    [
      currentCard,
      revealed,
      checkGuestAttemptGate,
      recordCorrectRecall,
      recordMissedRecall,
    ]
  );

  // Escape-hatch "Reveal Answer"
  const handleRevealEscapeHatch = useCallback(() => {
    if (!currentCard || revealed) return;
    setWrongTryHint(false);
    setVerdict({ kind: 'revealed' });
    setRevealed(true);
    setStreak(0);
  }, [currentCard, revealed]);

  // Manual Knew / Missed buttons (for passive Reveal flow)
  const handleMarkKnewAndNext = useCallback(() => {
    if (!currentCard) return;
    if (!checkGuestAttemptGate(currentCard)) return;
    recordCorrectRecall(currentCard);
    advanceCard();
  }, [currentCard, checkGuestAttemptGate, recordCorrectRecall, advanceCard]);

  const handleMarkMissedAndNext = useCallback(async () => {
    if (!currentCard || savingVault) return;
    if (!checkGuestAttemptGate(currentCard)) return;
    await recordMissedRecall(currentCard);
    window.setTimeout(() => {
      advanceCard();
    }, 450);
  }, [
    currentCard,
    savingVault,
    checkGuestAttemptGate,
    recordMissedRecall,
    advanceCard,
  ]);

  const handleRestart = () => {
    setKnewIds([]);
    setMissedIds([]);
    setStreak(0);
    setFinished(false);
    setRevealed(false);
    setShowHint(false);
    setTypedAnswer('');
    setWrongTryHint(false);
    setPinFallbackMcq(false);
    setVerdict(null);
    onIndexChange(0);
  };

  // Keyboard shortcuts:
  // - In MCQ mode (unrevealed, not in input): 1-4 picks A-D
  // - H = toggle Hint (unrevealed, not in input)
  // - Space = Reveal (unrevealed, not in input)
  // - ArrowRight / Enter (after reveal, not in input) = Next Pin
  // - Escape = Exit Recall
  useEffect(() => {
    if (shortcutsDisabled || finished || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable)
      );

      if (e.key === 'Escape') {
        if (isTextInput && target) {
          target.blur();
          return;
        }
        e.preventDefault();
        onExit();
        return;
      }

      if (isTextInput) return;

      // 1-4 selects 4-Option MCQ choices when open
      if (!revealed && activeViewMode === 'mcq') {
        const idxMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        const optIdx = idxMap[e.key];
        if (optIdx !== undefined && mcqOptions[optIdx]) {
          e.preventDefault();
          handlePickMcqOption(mcqOptions[optIdx]);
          return;
        }
      }

      if (e.code === 'Space' && !revealed) {
        e.preventDefault();
        handleRevealEscapeHatch();
        return;
      }

      if ((e.key === 'h' || e.key === 'H') && !revealed) {
        e.preventDefault();
        setShowHint((prev) => !prev);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        advanceCard();
        return;
      }

      if (revealed && e.key === 'Enter' && verdict && verdict.kind !== 'revealed') {
        e.preventDefault();
        advanceCard();
        return;
      }

      if (
        revealed &&
        verdict?.kind === 'revealed' &&
        (e.key === 'k' || e.key === 'K')
      ) {
        e.preventDefault();
        handleMarkKnewAndNext();
        return;
      }

      if (
        revealed &&
        verdict?.kind === 'revealed' &&
        (e.key === 'm' || e.key === 'M')
      ) {
        e.preventDefault();
        void handleMarkMissedAndNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcutsDisabled,
    finished,
    currentCard,
    revealed,
    activeViewMode,
    mcqOptions,
    verdict,
    handlePickMcqOption,
    handleRevealEscapeHatch,
    advanceCard,
    handleMarkKnewAndNext,
    handleMarkMissedAndNext,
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
              {isHi ? 'रिकॉल सत्र पूर्ण' : 'ACTIVE RECALL COMPLETE'} ·{' '}
              {topicLabel}
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="metric-num font-serif text-xl font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                {accuracy}% {isHi ? 'सटीक' : 'Recall'}
              </span>
              <span className="metric-num font-mono text-xs font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                ✓ {knewIds.length} {isHi ? 'सही' : 'Recalled'}
              </span>
              <span className="metric-num font-mono text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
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
  const hasMoreCards = currentIndex + 1 < deck.length;

  return (
    <div className="pointer-events-auto mx-auto max-h-[68vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/97 shadow-[0_18px_50px_rgba(26,24,21,0.24)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/97">
      {/* Slim Amber-Gold Progress Rail */}
      <div className="h-1 w-full bg-[#EDE6D6] dark:bg-[#26231E]">
        <div
          className="h-full bg-[#D97706] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3.5 sm:p-4">
        {/* Top Meta Strip: Progress + Topic + Mode Segmented Toggle (Type | 4 Options) + Close */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="metric-num inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#D97706]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#B45309] tabular-nums dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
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

          <div className="flex items-center gap-2">
            {/* Compact Mode Preference Segmented Pill: Type | 4 Options */}
            <div
              role="group"
              aria-label={isHi ? 'रिकॉल मोड शैली' : 'Recall answer style'}
              className="inline-flex items-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]"
            >
              <button
                type="button"
                aria-pressed={preferredMode === 'type'}
                onClick={() => handleSetPreferredMode('type')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                  preferredMode === 'type'
                    ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                <Keyboard className="h-3 w-3" />
                <span>{isHi ? 'लिखें' : 'Type'}</span>
              </button>
              <button
                type="button"
                aria-pressed={preferredMode === 'mcq'}
                onClick={() => handleSetPreferredMode('mcq')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                  preferredMode === 'mcq'
                    ? 'bg-[#1A1815] text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                <ListChecks className="h-3 w-3" />
                <span>{isHi ? '4 विकल्प' : '4 Options'}</span>
              </button>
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
        {/* BEFORE REVEAL: Active Typing Recall OR 4-Option MCQ + Escape     */}
        {/* ================================================================ */}
        {!revealed ? (
          <div className="mt-3 space-y-3">
            {/* Prompt + Non-leaking Clues + Hint Toggle */}
            <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                >
                  {isHi
                    ? `मानचित्र पर सुनहरे रंग में हाइलाइट किए गए ${palette.kindLabelHi} की पहचान करें।`
                    : `Identify the highlighted ${palette.kindLabel} glowing in Amber-Gold on the map.`}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                  <span>
                    {currentCard.region === 'india'
                      ? isHi
                        ? 'भारत एटलस'
                        : 'India Atlas'
                      : isHi
                        ? 'विश्व एटलस'
                        : 'World Atlas'}
                  </span>
                  {currentCard.state_or_country && (
                    <span>· {currentCard.state_or_country}</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition sm:self-center ${
                  showHint
                    ? 'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]'
                    : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{isHi ? 'हिंट' : 'Hint'}</span>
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

            {/* MODE A: TYPE-TO-ANSWER FLOW */}
            {activeViewMode === 'type' ? (
              <form onSubmit={handleTypedSubmit} className="space-y-2.5">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={typedAnswer}
                    onChange={(e) => {
                      setTypedAnswer(e.target.value);
                      if (wrongTryHint) setWrongTryHint(false);
                    }}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={
                      isHi
                        ? 'जगह का नाम लिखें (जैसे Kaziranga, Narmada)'
                        : 'Type place name (e.g., Kaziranga, Narmada) — case insensitive'
                    }
                    className={`w-full rounded-xl border bg-[#F6F1E7] px-3.5 py-2.5 text-xs font-medium text-[#1A1815] placeholder:text-[#5C564C]/75 focus:outline-none focus:ring-2 dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#A39B8E]/70 sm:text-sm ${
                      wrongTryHint
                        ? 'border-[#B91C1C]/60 focus:border-[#B91C1C] focus:ring-[#B91C1C]/20 dark:border-[#F87171]/60 dark:focus:ring-[#F87171]/20'
                        : 'border-[#DED5C3] focus:border-[#14532D] focus:ring-[#14532D]/20 dark:border-[#2E2A24] dark:focus:border-[#34A876] dark:focus:ring-[#34A876]/20'
                    }`}
                  />
                </div>

                {wrongTryHint && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isHi
                        ? 'सही नहीं — फिर प्रयास करें, 4 विकल्प चुनें या उत्तर देखें।'
                        : 'Not quite — try again, use 4 Options, or Reveal.'}
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2 text-xs font-semibold text-[#FBF8F1] shadow-xs transition hover:bg-[#2E2A25] focus:outline-none focus:ring-2 focus:ring-[#1A1815]/30 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-[#E5DFD3]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isHi ? 'जाँचें' : 'Check'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPinFallbackMcq(true);
                        setWrongTryHint(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/50 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/55 dark:hover:text-[#6EE7B7]"
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      <span>{isHi ? '4 विकल्प दिखाएँ' : '4 Options'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRevealEscapeHatch}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{isHi ? 'उत्तर देखें' : 'Reveal'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={advanceCard}
                      title={isHi ? 'अगला पिन' : 'Skip to next pin (→)'}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                    >
                      <span>{isHi ? 'अगला' : 'Skip'}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* MODE B: 4-OPTION MCQ FLOW */
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {mcqOptions.map((opt, idx) => {
                    const letter = OPTION_LETTERS[idx] ?? 'A';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handlePickMcqOption(opt)}
                        className={`flex items-center gap-2.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 text-left text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D] hover:bg-[#FBF8F1] focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:hover:border-[#34A876] dark:hover:bg-[#1D1B18] ${langFont}`}
                      >
                        <span className="metric-num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#DED5C3] bg-[#FBF8F1] font-mono text-[10.5px] font-bold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
                          {letter}
                        </span>
                        <span className="line-clamp-2 leading-snug">
                          {pickLang(lang, opt.name, opt.name_hi)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    {pinFallbackMcq && preferredMode === 'type' && (
                      <button
                        type="button"
                        onClick={() => setPinFallbackMcq(false)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                      >
                        <Keyboard className="h-3 w-3" />
                        <span>{isHi ? 'लिखकर उत्तर दें' : 'Back to Type'}</span>
                      </button>
                    )}
                    <span className="hidden font-mono text-[10px] text-[#5C564C]/80 dark:text-[#A39B8E]/80 sm:inline">
                      {isHi ? 'शॉर्टकट: 1–4 चुनें' : 'Keys 1–4 to pick'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRevealEscapeHatch}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{isHi ? 'उत्तर देखें' : 'Reveal'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={advanceCard}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-2.5 py-1 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                    >
                      <span>{isHi ? 'अगला' : 'Skip'}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ============================================================== */
          /* AFTER REVEAL: Verdict + Details + Facts + Theory Chips + Next  */
          /* ============================================================== */
          <div className="mt-3 space-y-3">
            {/* Instant Verdict Banner */}
            {verdict && verdict.kind !== 'revealed' && (
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  verdict.kind === 'mcq_wrong'
                    ? 'border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#FCA5A5]'
                    : 'border-[#14532D]/35 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {verdict.kind === 'mcq_wrong' ? (
                    <XCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span className={langFont}>
                    {verdict.kind === 'typed_correct'
                      ? verdict.exact
                        ? isHi
                          ? '✓ बिल्कुल सही पहचान!'
                          : '✓ Correct!'
                        : isHi
                          ? `✓ लगभग सही! मानक नाम: ${currentCard.name}`
                          : `✓ Close enough! Canonical: ${currentCard.name}`
                      : verdict.kind === 'mcq_correct'
                        ? isHi
                          ? '✓ सही विकल्प!'
                          : '✓ Correct!'
                        : isHi
                          ? '✗ गलत विकल्प — सही उत्तर नीचे देखें'
                          : '✗ Not quite — review the canonical pin below'}
                  </span>
                </div>
                {streak > 1 && verdict.kind !== 'mcq_wrong' && (
                  <span className="metric-num shrink-0 rounded-md bg-[#14532D]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold dark:bg-[#34A876]/20">
                    {isHi ? `स्ट्रीक ${streak}` : `Streak ${streak}`}
                  </span>
                )}
              </div>
            )}

            {/* Highlighted 4-Option Recap when answered via MCQ */}
            {verdict &&
              (verdict.kind === 'mcq_correct' || verdict.kind === 'mcq_wrong') &&
              mcqOptions.length > 0 && (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {mcqOptions.map((opt, idx) => {
                    const letter = OPTION_LETTERS[idx] ?? 'A';
                    const isCorrectOpt = opt.id === currentCard.id;
                    const isPickedWrong =
                      verdict.kind === 'mcq_wrong' &&
                      opt.id === verdict.pickedOptionId;
                    return (
                      <div
                        key={opt.id}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          isCorrectOpt
                            ? 'border-[#14532D] bg-[#14532D]/12 font-semibold text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                            : isPickedWrong
                              ? 'border-[#B91C1C] bg-[#B91C1C]/10 font-semibold text-[#991B1B] dark:border-[#F87171] dark:bg-[#F87171]/15 dark:text-[#FCA5A5]'
                              : 'border-[#DED5C3]/60 bg-[#F6F1E7]/50 text-[#5C564C] opacity-60 dark:border-[#2E2A24] dark:bg-[#141311]/50 dark:text-[#A39B8E]'
                        }`}
                      >
                        <span className="font-mono text-[10px] font-bold">
                          {letter}.
                        </span>
                        <span className={`truncate ${langFont}`}>
                          {pickLang(lang, opt.name, opt.name_hi)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Revealed Canonical Title + State + Linked PYQ */}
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

            {/* Linked UPSC Map Theory Chips (revealed only after answer) */}
            {revealedTheoryConcepts.length > 0 && (
              <InlineConceptChips
                concepts={revealedTheoryConcepts}
                heading={
                  isHi
                    ? 'संबद्ध UPSC मानचित्र सिद्धांत'
                    : 'Linked UPSC Map Theory'
                }
                compact
              />
            )}

            {vaultToast && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{vaultToast}</span>
              </div>
            )}

            {/* Action Footer: Direct Next Pin after active check OR Knew/Missed after passive Reveal */}
            {verdict && verdict.kind !== 'revealed' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={advanceCard}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.99] dark:bg-[#34A876] dark:text-[#141311]"
                >
                  <span>
                    {hasMoreCards
                      ? isHi
                        ? 'अगला पिन'
                        : 'Next Pin'
                      : isHi
                        ? 'सत्र सारांश देखें'
                        : 'View Recall Summary'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkKnewAndNext}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.99] dark:bg-[#34A876] dark:text-[#141311]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isHi ? 'याद था (✓)' : 'Knew It (✓)'}</span>
                </button>

                <button
                  type="button"
                  disabled={savingVault}
                  onClick={() => void handleMarkMissedAndNext()}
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
                  title={isHi ? 'अगला पिन' : 'Next Pin (→)'}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-semibold text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
