'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Crosshair,
  Eye,
  Flame,
  HelpCircle,
  Keyboard,
  ListChecks,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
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
  buildUpscStatementTrapQuestion,
  extractParentheticalClue,
  generateRecallOptions,
  isRecallAnswerMatch,
  redactLocationNameFromText,
  resolveRecallEntityType,
  stripRecallOptionSpoilers,
} from '@/lib/recallMatcher';
import type { MapLocationWithQuestions } from '@/types/mapping';
import type { MapFocusTarget } from './InteractiveMapCanvas';
import { InlineConceptChips } from './MapTheorySheet';

const RECALL_MODE_STORAGE_KEY = 'sahitick_map_recall_mode_v1';
const RECALL_DRILL_STORAGE_KEY = 'sahitick_map_recall_drill_v1';
const OPTION_LETTERS: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

export type RecallInputMode = 'type' | 'mcq';
export type RecallDrillPreference = 'mixed' | 'identify' | 'tap_map' | 'upsc_trap';
type ActiveDrillMode = 'identify' | 'tap_map' | 'upsc_trap';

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
      kind: 'map_tap_correct';
      attempts: number;
    }
  | {
      kind: 'trap_correct';
      pickedKey: 'A' | 'B' | 'C' | 'D';
    }
  | {
      kind: 'trap_wrong';
      pickedKey: 'A' | 'B' | 'C' | 'D';
    }
  | {
      kind: 'revealed';
    };

export interface FlashcardRecallBarProps {
  deck: MapLocationWithQuestions[];
  /** Full loaded Atlas catalog used to pick realistic same-category/region proximity distractors */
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
  /** Direct pin tap events from InteractiveMapCanvas for Reverse Spatial ("Tap on Map") mode */
  selectedPinEvent?: { loc: MapLocationWithQuestions; seq: number } | null;
  /** Highlight correct (Emerald) or wrong (Rose) pin directly on the map canvas */
  onHighlightPins?: (highlight: {
    correctLocationId?: string | null;
    wrongLocationId?: string | null;
  }) => void;
  /** Fly/focus the map camera on reveal or correct Tap-on-Map hit */
  onFocusLocation?: (target: MapFocusTarget | null) => void;
  /** Hide Amber highlight on target pin during unrevealed Tap-on-Map mode */
  onTargetVisibilityChange?: (showAmberTarget: boolean) => void;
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

function readStoredDrillPref(): RecallDrillPreference {
  if (typeof window === 'undefined') return 'mixed';
  try {
    const raw = window.localStorage.getItem(RECALL_DRILL_STORAGE_KEY);
    if (
      raw === 'mixed' ||
      raw === 'identify' ||
      raw === 'tap_map' ||
      raw === 'upsc_trap'
    ) {
      return raw;
    }
    return 'mixed';
  } catch {
    return 'mixed';
  }
}

const TRAP_OPTIONS: ReadonlyArray<{
  key: 'A' | 'B' | 'C' | 'D';
  labelEn: string;
  labelHi: string;
}> = [
  { key: 'A', labelEn: '1 only', labelHi: 'केवल 1' },
  { key: 'B', labelEn: '2 only', labelHi: 'केवल 2' },
  { key: 'C', labelEn: 'Both 1 and 2', labelHi: '1 और 2 दोनों' },
  { key: 'D', labelEn: 'Neither 1 nor 2', labelHi: 'न तो 1 और न ही 2' },
];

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
  selectedPinEvent = null,
  onHighlightPins,
  onFocusLocation,
  onTargetVisibilityChange,
  shortcutsDisabled = false,
  isGuest = false,
  onRequestGuestSignIn,
}: FlashcardRecallBarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [drillPref, setDrillPref] = useState<RecallDrillPreference>('mixed');
  const [preferredMode, setPreferredMode] = useState<RecallInputMode>('type');
  const [pinFallbackMcq, setPinFallbackMcq] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [wrongTryHint, setWrongTryHint] = useState(false);
  const [wrongTapFeedback, setWrongTapFeedback] = useState<{
    locId: string;
    cleanName: string;
  } | null>(null);
  const [tapWrongCount, setTapWrongCount] = useState(0);
  const [verdict, setVerdict] = useState<CardVerdict | null>(null);

  const [revealed, setRevealed] = useState(false);
  // Progressive hint level: 0 = hidden (no state/region leak), 1 = State/Region, 2 = 1st Redacted UPSC Clue
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [knewIds, setKnewIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [vaultToast, setVaultToast] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastHandledPinSeqRef = useRef<number>(selectedPinEvent?.seq ?? 0);

  // Hydrate persisted recall preferences
  useEffect(() => {
    setPreferredMode(readStoredRecallMode());
    setDrillPref(readStoredDrillPref());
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

  const handleSetDrillPref = (nextDrill: RecallDrillPreference) => {
    setDrillPref(nextDrill);
    setWrongTryHint(false);
    setWrongTapFeedback(null);
    setTapWrongCount(0);
    if (!revealed) {
      onHighlightPins?.({});
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(RECALL_DRILL_STORAGE_KEY, nextDrill);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const currentCard = deck[currentIndex] ?? null;

  // Single source of truth for Type vs 4-Options (fixes active-state desync bug!)
  const activeViewMode: RecallInputMode =
    preferredMode === 'mcq' || pinFallbackMcq ? 'mcq' : 'type';

  // Resolve active drill mode for current card
  const activeDrillMode: ActiveDrillMode = useMemo(() => {
    if (drillPref === 'identify') return 'identify';
    if (drillPref === 'tap_map') {
      return deck.length >= 2 ? 'tap_map' : 'identify';
    }
    if (drillPref === 'upsc_trap') return 'upsc_trap';
    // Mixed UPSC default cycles smoothly across Identify -> Tap on Map -> UPSC Trap
    if (deck.length < 2) {
      return currentIndex % 2 === 0 ? 'identify' : 'upsc_trap';
    }
    const slot = currentIndex % 3;
    if (slot === 0) return 'identify';
    if (slot === 1) return 'tap_map';
    return 'upsc_trap';
  }, [drillPref, currentIndex, deck.length]);

  const deckIdSet = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < deck.length; i++) {
      set.add(deck[i].id);
    }
    return set;
  }, [deck]);

  const distractorPool = useMemo(
    () => (allLocations.length > 0 ? allLocations : deck),
    [allLocations, deck]
  );

  // Build smart 1-line clue map for the deck (reuses curated UPSC clues + metadata fallback)
  const clueById = useMemo(() => {
    const challenges = buildPinDropChallenges(deck);
    const map = new Map<string, { en: string; hi: string }>();
    for (const c of challenges) {
      map.set(c.targetLocation.id, { en: c.clueEn, hi: c.clueHi });
    }
    return map;
  }, [deck]);

  // Tiered Haversine proximity + same-deck/category hard distractors (zero duplicate cleaned labels)
  const mcqOptions = useMemo(() => {
    if (!currentCard) return [];
    return generateRecallOptions(currentCard, distractorPool, 4, {
      deckIds: deckIdSet,
    });
  }, [currentCard, distractorPool, deckIdSet]);

  // Dynamic 2-Statement UPSC Prelims Trap question for Mode 2
  const trapQuestion = useMemo(() => {
    if (!currentCard) return null;
    return buildUpscStatementTrapQuestion(
      currentCard,
      distractorPool,
      deckIdSet
    );
  }, [currentCard, distractorPool, deckIdSet]);

  // Entity-type prompt resolver (fixes "Himalayan River" mismatch on Confluences/Passes/etc.)
  const entityMeta = useMemo(
    () => (currentCard ? resolveRecallEntityType(currentCard) : null),
    [currentCard]
  );

  // Build rich, spoiler-free UPSC clue for Tap-on-Map & Progressive Hint Level 2
  const safeClueText = useMemo(() => {
    if (!currentCard) return '';
    const curated = clueById.get(currentCard.id);
    const rawCurated = isHi ? curated?.hi : curated?.en;
    const parenClue = extractParentheticalClue(currentCard.name);
    const fallbackFact =
      (isHi && currentCard.quick_facts_hi && currentCard.quick_facts_hi[0]) ||
      currentCard.quick_facts[0] ||
      currentCard.metadata?.tooltip_hook ||
      '';

    const base = rawCurated || fallbackFact;
    const redactedBase = redactLocationNameFromText(base, currentCard);

    if (
      parenClue &&
      !redactedBase.toLowerCase().includes(parenClue.toLowerCase())
    ) {
      return redactedBase
        ? `${parenClue} — ${redactedBase}`
        : parenClue;
    }
    return redactedBase;
  }, [currentCard, clueById, isHi]);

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

  // Emit live session stats for MappingHubClient's compact top Recall pill -> recordAtlasRecallProgress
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

  // Hide Amber highlight on target pin during unrevealed Tap-on-Map mode; restore on reveal or other modes
  useEffect(() => {
    const shouldShowAmberTarget =
      finished ||
      activeDrillMode !== 'tap_map' ||
      (revealed && verdict?.kind !== 'map_tap_correct');
    onTargetVisibilityChange?.(shouldShowAmberTarget);
    return () => {
      onTargetVisibilityChange?.(true);
    };
  }, [finished, activeDrillMode, revealed, verdict, onTargetVisibilityChange]);

  // Reset per-card local state cleanly whenever index or deck changes
  useEffect(() => {
    setRevealed(false);
    setHintLevel(0);
    setVaultToast(null);
    setTypedAnswer('');
    setWrongTryHint(false);
    setWrongTapFeedback(null);
    setTapWrongCount(0);
    setPinFallbackMcq(false);
    setVerdict(null);
    onHighlightPins?.({});
  }, [currentIndex, deck, onHighlightPins]);

  // Reset entire session when deck identity changes
  useEffect(() => {
    setKnewIds([]);
    setMissedIds([]);
    setStreak(0);
    setFinished(false);
    setRevealed(false);
    setHintLevel(0);
    setVaultToast(null);
    setTypedAnswer('');
    setWrongTryHint(false);
    setWrongTapFeedback(null);
    setTapWrongCount(0);
    setPinFallbackMcq(false);
    setVerdict(null);
    onHighlightPins?.({});
  }, [deck, onHighlightPins]);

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
    onHighlightPins?.({});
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
    onHighlightPins,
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

  // Handle direct map pin taps in Reverse Spatial ("Tap on Map") mode!
  useEffect(() => {
    if (!selectedPinEvent) return;
    if (selectedPinEvent.seq === lastHandledPinSeqRef.current) return;
    lastHandledPinSeqRef.current = selectedPinEvent.seq;

    if (
      finished ||
      revealed ||
      !currentCard ||
      activeDrillMode !== 'tap_map'
    ) {
      return;
    }

    const picked = selectedPinEvent.loc;
    if (picked.id === currentCard.id) {
      if (!checkGuestAttemptGate(currentCard)) return;
      setWrongTapFeedback(null);
      setVerdict({
        kind: 'map_tap_correct',
        attempts: tapWrongCount + 1,
      });
      setRevealed(true);
      onHighlightPins?.({
        correctLocationId: currentCard.id,
        wrongLocationId: null,
      });
      onFocusLocation?.({
        lat: currentCard.lat,
        lng: currentCard.lng,
        zoom: Math.max(currentCard.zoom_level, 6),
        location: currentCard,
        seq: Date.now(),
      });
      recordCorrectRecall(currentCard);
    } else {
      const cleanedPickedName = stripRecallOptionSpoilers(
        pickLang(lang, picked.name, picked.name_hi)
      );
      setTapWrongCount((prev) => prev + 1);
      setWrongTapFeedback({
        locId: picked.id,
        cleanName: cleanedPickedName,
      });
      onHighlightPins?.({
        correctLocationId: null,
        wrongLocationId: picked.id,
      });
    }
  }, [
    selectedPinEvent,
    finished,
    revealed,
    currentCard,
    activeDrillMode,
    tapWrongCount,
    lang,
    checkGuestAttemptGate,
    onHighlightPins,
    onFocusLocation,
    recordCorrectRecall,
  ]);

  // Submit typed answer (Hard Identify — Type Mode)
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

  // Pick one of the 4 proximity MCQ options (Hard Identify — 4 Options Mode)
  const handlePickMcqOption = useCallback(
    (picked: MapLocationWithQuestions) => {
      if (!currentCard || revealed) return;
      if (!checkGuestAttemptGate(currentCard)) return;

      setWrongTryHint(false);
      setRevealed(true);

      if (picked.id === currentCard.id) {
        setVerdict({ kind: 'mcq_correct', pickedOptionId: picked.id });
        onHighlightPins?.({
          correctLocationId: currentCard.id,
          wrongLocationId: null,
        });
        recordCorrectRecall(currentCard);
      } else {
        setVerdict({ kind: 'mcq_wrong', pickedOptionId: picked.id });
        onHighlightPins?.({
          correctLocationId: null,
          wrongLocationId: picked.id,
        });
        void recordMissedRecall(currentCard);
      }
    },
    [
      currentCard,
      revealed,
      checkGuestAttemptGate,
      onHighlightPins,
      recordCorrectRecall,
      recordMissedRecall,
    ]
  );

  // Pick one of the 4 Prelims Statement Trap options (A/B/C/D)
  const handlePickTrapOption = useCallback(
    (pickedKey: 'A' | 'B' | 'C' | 'D') => {
      if (!currentCard || !trapQuestion || revealed) return;
      if (!checkGuestAttemptGate(currentCard)) return;

      setRevealed(true);
      if (pickedKey === trapQuestion.correctKey) {
        setVerdict({ kind: 'trap_correct', pickedKey });
        onHighlightPins?.({
          correctLocationId: currentCard.id,
          wrongLocationId: null,
        });
        recordCorrectRecall(currentCard);
      } else {
        setVerdict({ kind: 'trap_wrong', pickedKey });
        void recordMissedRecall(currentCard);
      }
    },
    [
      currentCard,
      trapQuestion,
      revealed,
      checkGuestAttemptGate,
      onHighlightPins,
      recordCorrectRecall,
      recordMissedRecall,
    ]
  );

  // Progressive Hint button handler (0 -> 1 State -> 2 Clue) without spoiling name or active Trap statement
  const handleCycleHint = useCallback(() => {
    if (!currentCard || revealed) return;
    const canRevealState =
      Boolean(currentCard.state_or_country) &&
      !(activeDrillMode === 'upsc_trap' && trapQuestion?.testsState);

    setHintLevel((prev) => {
      if (prev === 0) {
        return canRevealState ? 1 : 2;
      }
      if (prev === 1) {
        return safeClueText && activeDrillMode !== 'tap_map' ? 2 : 0;
      }
      return 0;
    });
  }, [currentCard, revealed, activeDrillMode, trapQuestion, safeClueText]);

  // Escape-hatch "Reveal Answer"
  const handleRevealEscapeHatch = useCallback(() => {
    if (!currentCard || revealed) return;
    setWrongTryHint(false);
    setVerdict({ kind: 'revealed' });
    setRevealed(true);
    setStreak(0);
    if (activeDrillMode === 'tap_map') {
      // Lock spatial memory: clear wrong flash, glow target in Amber, and fly to it!
      onHighlightPins?.({});
      onTargetVisibilityChange?.(true);
      onFocusLocation?.({
        lat: currentCard.lat,
        lng: currentCard.lng,
        zoom: Math.max(currentCard.zoom_level, 6),
        location: currentCard,
        seq: Date.now(),
      });
    }
  }, [
    currentCard,
    revealed,
    activeDrillMode,
    onHighlightPins,
    onTargetVisibilityChange,
    onFocusLocation,
  ]);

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
    setHintLevel(0);
    setTypedAnswer('');
    setWrongTryHint(false);
    setWrongTapFeedback(null);
    setTapWrongCount(0);
    setPinFallbackMcq(false);
    setVerdict(null);
    onHighlightPins?.({});
    onIndexChange(0);
  };

  // Keyboard shortcuts across all 3 drill modes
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

      // 1-4 picks A-D in Hard Identify (4 Options) OR UPSC Statement Trap
      if (!revealed) {
        const idxMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        const optIdx = idxMap[e.key];
        if (optIdx !== undefined) {
          if (activeDrillMode === 'identify' && activeViewMode === 'mcq') {
            if (mcqOptions[optIdx]) {
              e.preventDefault();
              handlePickMcqOption(mcqOptions[optIdx]);
              return;
            }
          } else if (activeDrillMode === 'upsc_trap') {
            const trapOpt = TRAP_OPTIONS[optIdx];
            if (trapOpt) {
              e.preventDefault();
              handlePickTrapOption(trapOpt.key);
              return;
            }
          }
        }
      }

      if (e.code === 'Space' && !revealed) {
        e.preventDefault();
        handleRevealEscapeHatch();
        return;
      }

      if ((e.key === 'h' || e.key === 'H') && !revealed) {
        e.preventDefault();
        handleCycleHint();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        advanceCard();
        return;
      }

      if (
        revealed &&
        e.key === 'Enter' &&
        verdict &&
        verdict.kind !== 'revealed'
      ) {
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
    activeDrillMode,
    activeViewMode,
    mcqOptions,
    verdict,
    handlePickMcqOption,
    handlePickTrapOption,
    handleCycleHint,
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

  if (!currentCard || !entityMeta) return null;

  const progressPct = Math.round(((currentIndex + 1) / deck.length) * 100);
  const facts = (
    isHi && currentCard.quick_facts_hi && currentCard.quick_facts_hi.length > 0
      ? currentCard.quick_facts_hi
      : currentCard.quick_facts
  ).slice(0, 2);
  const hasMoreCards = currentIndex + 1 < deck.length;
  const isWrongVerdict =
    verdict?.kind === 'mcq_wrong' || verdict?.kind === 'trap_wrong';
  const canShowStateHint =
    Boolean(currentCard.state_or_country) &&
    !(activeDrillMode === 'upsc_trap' && trapQuestion?.testsState);

  return (
    <div className="pointer-events-auto mx-auto max-h-[70vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/97 shadow-[0_18px_50px_rgba(26,24,21,0.24)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/97">
      {/* Slim Amber-Gold Progress Rail */}
      <div className="h-1 w-full bg-[#EDE6D6] dark:bg-[#26231E]">
        <div
          className="h-full bg-[#D97706] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3.5 sm:p-4">
        {/* Top Meta Strip: Progress + Topic + Drill-Style Switcher + Close */}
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

          <div className="flex items-center gap-1.5">
            {/* Compact Drill-Style Selector: Mixed UPSC | Identify | Tap on Map | UPSC Trap */}
            <div
              role="group"
              aria-label={isHi ? 'UPSC ड्रिल प्रकार' : 'UPSC recall drill style'}
              className="inline-flex items-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]"
            >
              {(
                [
                  {
                    id: 'mixed',
                    labelEn: 'Mixed',
                    labelHi: 'मिक्स्ड',
                    Icon: Shuffle,
                  },
                  {
                    id: 'identify',
                    labelEn: 'Identify',
                    labelHi: 'पहचानें',
                    Icon: ListChecks,
                  },
                  {
                    id: 'tap_map',
                    labelEn: 'Tap Map',
                    labelHi: 'मैप टैप',
                    Icon: Crosshair,
                  },
                  {
                    id: 'upsc_trap',
                    labelEn: 'UPSC Trap',
                    labelHi: 'कथन ट्रैप',
                    Icon: ShieldAlert,
                  },
                ] as const
              ).map(({ id, labelEn, labelHi, Icon }) => {
                const isActive = drillPref === id;
                const disabled = id === 'tap_map' && deck.length < 2;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={isActive}
                    onClick={() => handleSetDrillPref(id)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      isActive
                        ? 'bg-[#14532D] text-[#FBF8F1] shadow-xs dark:bg-[#34A876] dark:text-[#141311]'
                        : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                    }`}
                  >
                    <Icon className="h-2.5 w-2.5 shrink-0" />
                    <span>{isHi ? labelHi : labelEn}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onExit}
              aria-label="Exit Flashcard Recall"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* BEFORE REVEAL: 3 UPSC Recall Drill Modes (Zero Spoiler Leaks!)   */}
        {/* ================================================================ */}
        {!revealed ? (
          <div className="mt-3 space-y-3">
            {/* Sub-header row: Drill Badge + Accurate Entity Prompt + (Type|4 Options for Identify) + Hint */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                      activeDrillMode === 'tap_map'
                        ? 'border-sky-700/30 bg-sky-700/10 text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-200'
                        : activeDrillMode === 'upsc_trap'
                          ? 'border-[#B45309]/35 bg-[#B45309]/10 text-[#9A3412] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#FBBF24]'
                          : 'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]'
                    }`}
                  >
                    {activeDrillMode === 'tap_map'
                      ? isHi
                        ? 'रिवर्स मैप टैप'
                        : 'TAP ON MAP'
                      : activeDrillMode === 'upsc_trap'
                        ? isHi
                          ? 'UPSC 2-कथन प्रीलिम्स ट्रैप'
                          : 'UPSC STATEMENT TRAP'
                        : isHi
                          ? 'हार्ड पिन पहचान'
                          : 'HARD IDENTIFY'}
                  </span>
                  <span className="font-mono text-[9.5px] font-semibold text-[#5C564C] dark:text-[#A39B8E]">
                    {isHi ? entityMeta.labelHi : entityMeta.labelEn}
                  </span>
                </div>

                {/* Accurate Dynamic Entity Prompt (ZERO state/region leak before reveal!) */}
                <p
                  className={`text-sm font-semibold text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                >
                  {activeDrillMode === 'tap_map'
                    ? isHi
                      ? `मानचित्र पर इस ${entityMeta.labelHi} के पिन पर टैप करें:`
                      : `Tap the pin on the map for this ${entityMeta.labelEn}:`
                    : activeDrillMode === 'upsc_trap'
                      ? isHi
                        ? `हाइलाइट किए गए ${entityMeta.labelHi} के बारे में निम्नलिखित कथनों पर विचार करें:`
                        : `Consider the following statements about the highlighted ${entityMeta.labelEn}:`
                      : isHi
                        ? entityMeta.promptHi
                        : entityMeta.promptEn}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {/* Fixed Single-Source-of-Truth Type | 4 Options Toggle (Identify mode only) */}
                {activeDrillMode === 'identify' && (
                  <div
                    role="group"
                    aria-label={isHi ? 'उत्तर देने का तरीका' : 'Identify input mode'}
                    className="inline-flex items-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]"
                  >
                    <button
                      type="button"
                      aria-pressed={activeViewMode === 'type'}
                      onClick={() => handleSetPreferredMode('type')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                        activeViewMode === 'type'
                          ? 'bg-[#1A1815] text-[#FBF8F1] shadow-xs dark:bg-[#F3EFE6] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <Keyboard className="h-3 w-3" />
                      <span>{isHi ? 'लिखें' : 'Type'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeViewMode === 'mcq'}
                      onClick={() => handleSetPreferredMode('mcq')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                        activeViewMode === 'mcq'
                          ? 'bg-[#1A1815] text-[#FBF8F1] shadow-xs dark:bg-[#F3EFE6] dark:text-[#141311]'
                          : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                      }`}
                    >
                      <ListChecks className="h-3 w-3" />
                      <span>{isHi ? '4 विकल्प' : '4 Options'}</span>
                    </button>
                  </div>
                )}

                {/* Progressive Hint Button (reveals State -> Redacted Clue ONLY on click!) */}
                {(canShowStateHint ||
                  (safeClueText && activeDrillMode !== 'tap_map')) && (
                  <button
                    type="button"
                    onClick={handleCycleHint}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition ${
                      hintLevel > 0
                        ? 'border-[#B45309]/40 bg-[#B45309]/12 text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]'
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:border-[#14532D]/40 hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                    }`}
                  >
                    <HelpCircle className="h-3 w-3" />
                    <span>
                      {hintLevel === 0
                        ? isHi
                          ? 'हिंट'
                          : 'Hint'
                        : hintLevel === 1 &&
                            safeClueText &&
                            activeDrillMode !== 'tap_map'
                          ? isHi
                            ? 'और हिंट'
                            : 'More Hint'
                          : isHi
                            ? 'हिंट छिपाएँ'
                            : 'Hide Hint'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Progressive Hint Box (Only appears when user explicitly clicks Hint) */}
            {hintLevel > 0 && (
              <div
                className={`space-y-1 rounded-xl border border-[#D97706]/30 bg-[#D97706]/[0.08] px-3 py-2 text-xs leading-relaxed text-[#1A1815] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10 dark:text-[#F3EFE6] ${langFont}`}
              >
                {canShowStateHint && currentCard.state_or_country && (
                  <div>
                    <span className="mr-1.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:text-[#D99B43]">
                      {isHi ? 'राज्य / क्षेत्र:' : 'State / Region:'}
                    </span>
                    <span className="font-semibold">
                      {currentCard.state_or_country}
                    </span>
                  </div>
                )}
                {hintLevel === 2 &&
                  safeClueText &&
                  activeDrillMode !== 'tap_map' && (
                    <div>
                      <span className="mr-1.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:text-[#D99B43]">
                        {isHi ? 'संकेत:' : 'Clue:'}
                      </span>
                      <span>{safeClueText}</span>
                    </div>
                  )}
              </div>
            )}

            {/* ============================================================ */}
            {/* DRILL MODE 1: TAP ON MAP (Reverse Spatial Recall)            */}
            {/* ============================================================ */}
            {activeDrillMode === 'tap_map' ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-sky-700/30 bg-sky-700/[0.07] px-3.5 py-2.5 dark:border-sky-400/30 dark:bg-sky-500/[0.1]">
                  <p
                    className={`text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] sm:text-[13px] ${langFont}`}
                  >
                    {safeClueText ||
                      (isHi
                        ? `मानचित्र पर सही ${entityMeta.labelHi} खोजकर टैप करें।`
                        : `Locate and tap the matching ${entityMeta.labelEn} dot on the map.`)}
                  </p>
                </div>

                {wrongTapFeedback ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#B91C1C]/35 bg-[#B91C1C]/10 px-3 py-2 text-xs font-semibold text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#FCA5A5]">
                    <div className="flex items-center gap-1.5">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span className={langFont}>
                        {isHi
                          ? `आपने "${wrongTapFeedback.cleanName}" टैप किया — फिर प्रयास करें या उत्तर देखें।`
                          : `You tapped ${wrongTapFeedback.cleanName} — try again or Reveal.`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRevealEscapeHatch}
                      className="shrink-0 rounded-lg border border-current/30 bg-[#FBF8F1]/85 px-2 py-0.5 font-mono text-[10px] font-bold transition hover:bg-[#B91C1C] hover:text-white dark:bg-[#141311]/70"
                    >
                      {isHi ? 'उत्तर देखें' : 'Reveal'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#DED5C3] bg-[#F6F1E7]/75 px-3 py-2 text-[11px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311]/75 dark:text-[#A39B8E]">
                    <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#0369A1] dark:text-[#38BDF8]" />
                    <span className={langFont}>
                      {isHi
                        ? 'सभी पिन तटस्थ बिंदुओं के रूप में दिख रहे हैं — सीधे मानचित्र पर सही पिन टैप करें।'
                        : 'Target highlight & labels are hidden — tap any neutral pin directly on the map.'}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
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
            ) : activeDrillMode === 'upsc_trap' && trapQuestion ? (
              /* ============================================================ */
              /* DRILL MODE 2: UPSC 2-STATEMENT PRELIMS TRAP MCQ              */
              /* ============================================================ */
              <div className="space-y-2.5">
                <ul className="space-y-1.5">
                  {trapQuestion.statements.map((stmt) => (
                    <li
                      key={stmt.id}
                      className={`flex items-start gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] ${langFont}`}
                    >
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-[#1A1815] font-mono text-[10px] font-bold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]">
                        {stmt.id}
                      </span>
                      <span>{isHi ? stmt.text_hi : stmt.text_en}</span>
                    </li>
                  ))}
                </ul>

                <p className="font-mono text-[10.5px] font-semibold text-[#5C564C] dark:text-[#A39B8E]">
                  {isHi
                    ? 'उपर्युक्त कथनों में से कौन-सा/से सही है/हैं?'
                    : 'Which of the statements given above is/are correct?'}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {TRAP_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handlePickTrapOption(opt.key)}
                      className={`flex items-center gap-2 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-left text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D] hover:bg-[#FBF8F1] focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:hover:border-[#34A876] dark:hover:bg-[#1D1B18] ${langFont}`}
                    >
                      <span className="metric-num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#DED5C3] bg-[#FBF8F1] font-mono text-[10.5px] font-bold text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#1D1B18] dark:text-[#A39B8E]">
                        {opt.key}
                      </span>
                      <span>{isHi ? opt.labelHi : opt.labelEn}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="hidden font-mono text-[10px] text-[#5C564C]/80 dark:text-[#A39B8E]/80 sm:inline">
                    {isHi ? 'शॉर्टकट: 1–4 चुनें' : 'Keys 1–4 to answer'}
                  </span>
                  <div className="ml-auto flex items-center gap-2">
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
            ) : activeViewMode === 'type' ? (
              /* ============================================================ */
              /* DRILL MODE 3A: HARD IDENTIFY — TYPE-TO-ANSWER                */
              /* ============================================================ */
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
                        ? 'जगह का नाम लिखें (जैसे Devprayag, Kaziranga, Narmada)'
                        : 'Type place name (e.g., Devprayag, Kaziranga, Narmada) — case insensitive'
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
                        : 'Not quite — try again, switch to 4 Options, or Reveal.'}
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
              /* ============================================================ */
              /* DRILL MODE 3B: HARD IDENTIFY — PROXIMITY 4-OPTION MCQ        */
              /* (Parenthetical spoilers stripped until Reveal!)              */
              /* ============================================================ */
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {mcqOptions.map((opt, idx) => {
                    const letter = OPTION_LETTERS[idx] ?? 'A';
                    const cleanLabel = stripRecallOptionSpoilers(
                      pickLang(lang, opt.name, opt.name_hi)
                    );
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
                          {cleanLabel}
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
          /* AFTER REVEAL: Verdict + Explanations + Full Name + Facts + Next*/
          /* ============================================================== */
          <div className="mt-3 space-y-3">
            {/* Instant Verdict Banner */}
            {verdict && verdict.kind !== 'revealed' && (
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isWrongVerdict
                    ? 'border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#FCA5A5]'
                    : 'border-[#14532D]/35 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isWrongVerdict ? (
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
                          ? `✓ लगभग सही! मानक नाम: ${stripRecallOptionSpoilers(currentCard.name)}`
                          : `✓ Close enough! Canonical: ${stripRecallOptionSpoilers(currentCard.name)}`
                      : verdict.kind === 'map_tap_correct'
                        ? isHi
                          ? `✓ सटीक मैप टैप! (${verdict.attempts === 1 ? 'पहला प्रयास' : `${verdict.attempts} प्रयास`})`
                          : `✓ Spot-On Map Tap! (${verdict.attempts === 1 ? 'First try' : `${verdict.attempts} tries`})`
                        : verdict.kind === 'trap_correct'
                          ? isHi
                            ? `✓ सही UPSC कथन विश्लेषण (${verdict.pickedKey})!`
                            : `✓ Cracked the UPSC Trap (${verdict.pickedKey})!`
                          : verdict.kind === 'trap_wrong'
                            ? isHi
                              ? `✗ गलत विकल्प (${verdict.pickedKey}) — सही उत्तर: ${trapQuestion?.correctKey ?? ''}`
                              : `✗ Caught by the trap (${verdict.pickedKey}) — Correct: ${trapQuestion?.correctKey ?? ''}`
                            : verdict.kind === 'mcq_correct'
                              ? isHi
                                ? '✓ सही विकल्प!'
                                : '✓ Correct!'
                              : isHi
                                ? '✗ गलत विकल्प — सही उत्तर नीचे देखें'
                                : '✗ Not quite — review the canonical pin below'}
                  </span>
                </div>
                {streak > 1 && !isWrongVerdict && (
                  <span className="metric-num shrink-0 rounded-md bg-[#14532D]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold dark:bg-[#34A876]/20">
                    {isHi ? `स्ट्रीक ${streak}` : `Streak ${streak}`}
                  </span>
                )}
              </div>
            )}

            {/* Statement-by-Statement True/False Breakdown (UPSC Trap Mode) */}
            {activeDrillMode === 'upsc_trap' && trapQuestion && (
              <div className="space-y-1.5">
                {trapQuestion.statements.map((stmt) => (
                  <div
                    key={stmt.id}
                    className={`rounded-xl border p-2.5 text-xs ${
                      stmt.isTrue
                        ? 'border-[#14532D]/30 bg-[#14532D]/[0.07] dark:border-[#34A876]/35 dark:bg-[#34A876]/10'
                        : 'border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] dark:border-[#F87171]/35 dark:bg-[#F87171]/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`font-medium text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                      >
                        <strong className="mr-1 font-mono">{stmt.id}.</strong>
                        {isHi ? stmt.text_hi : stmt.text_en}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase ${
                          stmt.isTrue
                            ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                            : 'bg-[#B91C1C] text-white dark:bg-[#EF4444]'
                        }`}
                      >
                        {stmt.isTrue
                          ? isHi
                            ? 'सही ✓'
                            : 'TRUE ✓'
                          : isHi
                            ? 'गलत ✗'
                            : 'FALSE ✗'}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#D5CEC2] ${langFont}`}
                    >
                      {isHi ? stmt.reason_hi : stmt.reason_en}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Highlighted 4-Option Recap with FULL Names & Parenthetical Explanations Revealed */}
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
                        className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          isCorrectOpt
                            ? 'border-[#14532D] bg-[#14532D]/12 font-semibold text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                            : isPickedWrong
                              ? 'border-[#B91C1C] bg-[#B91C1C]/10 font-semibold text-[#991B1B] dark:border-[#F87171] dark:bg-[#F87171]/15 dark:text-[#FCA5A5]'
                              : 'border-[#DED5C3]/60 bg-[#F6F1E7]/50 text-[#5C564C] opacity-65 dark:border-[#2E2A24] dark:bg-[#141311]/50 dark:text-[#A39B8E]'
                        }`}
                      >
                        <span className="font-mono text-[10px] font-bold">
                          {letter}.
                        </span>
                        <span className={`leading-snug ${langFont}`}>
                          {pickLang(lang, opt.name, opt.name_hi)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Revealed Canonical Title (FULL with parentheticals) + State/Region + Linked PYQ */}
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
                  <span className="font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
                    {currentCard.region === 'india'
                      ? isHi
                        ? 'भारत एटलस'
                        : 'India Atlas'
                      : isHi
                        ? 'विश्व एटलस'
                        : 'World Atlas'}
                    {currentCard.state_or_country
                      ? ` · ${currentCard.state_or_country}`
                      : ''}
                  </span>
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

            {/* Linked UPSC Visual Map Theory Chips (revealed only after answer) */}
            {revealedTheoryConcepts.length > 0 && (
              <InlineConceptChips
                key={currentCard.id}
                concepts={revealedTheoryConcepts}
                heading={
                  isHi
                    ? 'संबद्ध UPSC दृश्य सिद्धांत'
                    : 'Linked UPSC Visual Theory'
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
