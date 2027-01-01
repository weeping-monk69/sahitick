'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  Lightbulb,
  ListOrdered,
  RotateCcw,
  Sparkles,
  Target,
  Undo2,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { useTheme } from '@/components/theme/ThemeProvider';
import { isMustMemorizeLocation } from '@/lib/atlasMnemonics';
import { submitInlinePracticeAttempt } from '@/lib/attemptStore';
import { calculateNetScore } from '@/lib/diagnosticEngine';
import {
  buildPinDropChallenges,
  type PinDropChallenge,
} from '@/lib/mappingData';
import { extractConceptsFromText } from '@/lib/mapTheoryGlossary';
import {
  getQuestionBadgeClasses,
  getQuestionSourceBadge,
} from '@/lib/questionBadge';
import { formatQuestionForDisplay } from '@/lib/questionFormatter';
import {
  recordGuestAttempt,
  shouldTriggerGuestSignInGate,
} from '@/lib/guestGate';
import {
  buildUpscStatementTrapQuestion,
  generateRecallOptions,
  haversineDistanceKm,
  redactLocationNameFromText,
  resolveRecallEntityType,
  selectHardDistractors,
  stripRecallOptionSpoilers,
  type RecallDistractorOptions,
  type UpscStatementTrapQuestion,
} from '@/lib/recallMatcher';
import { getDisplayTrapKeywords } from '@/lib/trapKeywords';
import type { OptionKey, Question } from '@/types/diagnostic';
import {
  getSubCategoryMeta,
  SUBJECT_PILLAR_META,
  SUBJECT_PILLAR_ORDER,
  type MapLocationWithQuestions,
  type MapRegion,
  type MapSubCategory,
  type SubjectPillar,
} from '@/types/mapping';
import type {
  MapFocusTarget,
  OrderDrillMapOverlay,
} from './InteractiveMapCanvas';
import { InlineConceptChips } from './MapTheorySheet';

export type MapQuizFormat = 'PIN_DROP' | 'SPATIAL_MCQ';
export type QuizPillarFilter = 'MIXED' | SubjectPillar;

// Re-export tiered Haversine proximity hard-distractor engine & UPSC trap builder
export {
  buildUpscStatementTrapQuestion,
  generateRecallOptions,
  haversineDistanceKm,
  selectHardDistractors,
  stripRecallOptionSpoilers,
  type RecallDistractorOptions,
  type UpscStatementTrapQuestion,
};

/**
 * Tiered UPSC Hard-Distractor wrapper for MapQuizEngine & Recall flows:
 * prioritizes same active deck/day + same category/basin + shortest Haversine distance,
 * then falls back to same macro-region (Himalayan↔Himalayan, Peninsular↔Peninsular,
 * West-flowing↔West-flowing), guaranteeing strictly unique cleaned option labels.
 */
export function selectProximityHardDistractors(
  target: MapLocationWithQuestions,
  pool: MapLocationWithQuestions[],
  deckIds?: Set<string>,
  count = 3
): MapLocationWithQuestions[] {
  return selectHardDistractors(target, pool, count, { deckIds });
}

function isPairMatchQuestion(q: Question): boolean {
  const hay = [
    q.question_text,
    ...q.options.map((o) => o.text),
    ...q.statements.map((s) => s.text),
  ]
    .join(' ')
    .toLowerCase();

  const resolvedYear = q.exam_year ?? q.year ?? null;

  return (
    hay.includes('how many of the above pairs') ||
    hay.includes('pairs given above') ||
    hay.includes('correctly matched') ||
    hay.includes('only one pair') ||
    hay.includes('only two pairs') ||
    hay.includes('only three pairs') ||
    (q.source_type === 'PYQ_15YR' &&
      typeof resolvedYear === 'number' &&
      resolvedYear >= 2023)
  );
}

interface MapQuizEngineProps {
  region: MapRegion;
  quizPillar: QuizPillarFilter;
  onQuizPillarChange: (pillar: QuizPillarFilter) => void;
  availablePillars: SubjectPillar[];
  locations: MapLocationWithQuestions[];
  linkedQuestions: Question[];
  selectedPinEvent: { loc: MapLocationWithQuestions; seq: number } | null;
  onFocusLocation: (target: MapFocusTarget | null) => void;
  onHighlightPins: (highlight: {
    correctLocationId?: string | null;
    wrongLocationId?: string | null;
  }) => void;
  onQuizFormatChange?: (format: MapQuizFormat) => void;
  onRecordPinResult?: (loc: MapLocationWithQuestions, isCorrect: boolean) => void;
  isGuest?: boolean;
  onRequestGuestSignIn?: (context?: { questionIndex?: number }) => void;
}

interface PinDropAnswerRecord {
  challenge: PinDropChallenge;
  pickedLocation: MapLocationWithQuestions;
  isCorrect: boolean;
}

interface McqAnswerRecord {
  question: Question;
  selectedOption: OptionKey;
  isCorrect: boolean;
  timeMs: number;
}

export default function MapQuizEngine({
  region,
  quizPillar,
  onQuizPillarChange,
  availablePillars,
  locations,
  linkedQuestions,
  selectedPinEvent,
  onFocusLocation,
  onHighlightPins,
  onQuizFormatChange,
  onRecordPinResult,
  isGuest = false,
  onRequestGuestSignIn,
}: MapQuizEngineProps) {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isHi = lang === 'hi';
  const isPaper = theme === 'light';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [format, setFormat] = useState<MapQuizFormat>('PIN_DROP');
  const [pairMatchOnly, setPairMatchOnly] = useState(false);

  const pairMatchQuestions = useMemo(
    () => linkedQuestions.filter(isPairMatchQuestion),
    [linkedQuestions]
  );

  const activeMcqPool = useMemo(
    () =>
      pairMatchOnly && pairMatchQuestions.length > 0
        ? pairMatchQuestions
        : linkedQuestions,
    [pairMatchOnly, pairMatchQuestions, linkedQuestions]
  );

  // Format 1: Pin-Drop State (up to 10 high-yield pins per sprint)
  const challenges = useMemo(
    () => buildPinDropChallenges(locations).slice(0, 10),
    [locations]
  );
  const [pinIndex, setPinIndex] = useState(0);
  const [pinAnswers, setPinAnswers] = useState<PinDropAnswerRecord[]>([]);
  const [currentPinResult, setCurrentPinResult] =
    useState<PinDropAnswerRecord | null>(null);
  const [pinFinished, setPinFinished] = useState(false);

  // Format 2: Spatial Order & Linked MCQ State
  const [mcqIndex, setMcqIndex] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<McqAnswerRecord[]>([]);
  const [currentMcqResult, setCurrentMcqResult] =
    useState<McqAnswerRecord | null>(null);
  const [mcqFinished, setMcqFinished] = useState(false);
  const [mcqQuestionStartMs, setMcqQuestionStartMs] = useState<number>(() =>
    Date.now()
  );
  const [syncedToVault, setSyncedToVault] = useState(false);

  // Reset quiz cleanly whenever region, pillar, or location pool changes
  useEffect(() => {
    setPinIndex(0);
    setPinAnswers([]);
    setCurrentPinResult(null);
    setPinFinished(false);
    setMcqIndex(0);
    setMcqAnswers([]);
    setCurrentMcqResult(null);
    setMcqFinished(false);
    setSyncedToVault(false);
    onHighlightPins({});
    onFocusLocation(null);
  }, [
    region,
    quizPillar,
    locations.length,
    pairMatchOnly,
    onHighlightPins,
    onFocusLocation,
  ]);

  useEffect(() => {
    onQuizFormatChange?.(format);
  }, [format, onQuizFormatChange]);

  const activeChallenge = challenges[pinIndex] ?? null;

  // Handle user tapping a pin or river on the Atlas map during Pin-Drop mode
  useEffect(() => {
    if (
      !selectedPinEvent ||
      format !== 'PIN_DROP' ||
      pinFinished ||
      currentPinResult ||
      !activeChallenge
    ) {
      return;
    }

    const picked = selectedPinEvent.loc;
    const target = activeChallenge.targetLocation;
    const attemptKey = `map-pin:${target.id}`;
    if (isGuest) {
      if (shouldTriggerGuestSignInGate(attemptKey)) {
        onRequestGuestSignIn?.({ questionIndex: pinIndex });
        return;
      }
      recordGuestAttempt(attemptKey);
    }
    const isCorrect = picked.id === target.id;
    const record: PinDropAnswerRecord = {
      challenge: activeChallenge,
      pickedLocation: picked,
      isCorrect,
    };

    setCurrentPinResult(record);
    setPinAnswers((prev) => [...prev, record]);
    onRecordPinResult?.(target, isCorrect);
    onHighlightPins({
      correctLocationId: target.id,
      wrongLocationId: isCorrect ? null : picked.id,
    });
    onFocusLocation({
      lat: target.lat,
      lng: target.lng,
      zoom: Math.max(target.zoom_level, 6),
      location: target,
      seq: Date.now(),
    });
  }, [
    selectedPinEvent,
    format,
    pinFinished,
    currentPinResult,
    activeChallenge,
    onHighlightPins,
    onFocusLocation,
    onRecordPinResult,
    isGuest,
    onRequestGuestSignIn,
    pinIndex,
  ]);

  const handleNextPin = () => {
    const nextChallenge = challenges[pinIndex + 1];
    if (
      isGuest &&
      nextChallenge &&
      shouldTriggerGuestSignInGate(`map-pin:${nextChallenge.targetLocation.id}`)
    ) {
      onRequestGuestSignIn?.({ questionIndex: pinIndex + 1 });
      return;
    }
    onHighlightPins({});
    onFocusLocation(null);
    setCurrentPinResult(null);
    if (pinIndex + 1 >= challenges.length) {
      setPinFinished(true);
    } else {
      setPinIndex((i) => i + 1);
    }
  };

  const handleRestartPinDrop = () => {
    setPinIndex(0);
    setPinAnswers([]);
    setCurrentPinResult(null);
    setPinFinished(false);
    onHighlightPins({});
    onFocusLocation(null);
  };

  // Spatial MCQ helpers
  const activeMcq = activeMcqPool[mcqIndex] ?? null;
  const formattedActiveMcq = useMemo(
    () => (activeMcq ? formatQuestionForDisplay(activeMcq, lang) : null),
    [activeMcq, lang]
  );

  const activeMcqTrapKeywords = useMemo(
    () =>
      activeMcq
        ? getDisplayTrapKeywords(activeMcq, lang, formattedActiveMcq)
        : [],
    [activeMcq, lang, formattedActiveMcq]
  );

  // Extract linked UPSC geography concepts ONLY after the user has answered/revealed (zero hints before answer)
  const revealedMcqConcepts = useMemo(() => {
    if (!currentMcqResult || !activeMcq) return [];
    const combinedText = [
      activeMcq.question_text,
      ...activeMcq.statements.map((s) => s.text),
      activeMcq.explanation,
      ...(activeMcq.step_by_step_logic ?? []),
    ]
      .filter(Boolean)
      .join(' ');
    return extractConceptsFromText(combinedText, 3);
  }, [currentMcqResult, activeMcq]);

  const revealedPinConcepts = useMemo(() => {
    if (!currentPinResult || !activeChallenge) return [];
    const loc = activeChallenge.targetLocation;
    const combinedText = [
      loc.name,
      activeChallenge.clueEn,
      ...loc.quick_facts,
    ]
      .filter(Boolean)
      .join(' ');
    return extractConceptsFromText(combinedText, 3);
  }, [currentPinResult, activeChallenge]);

  const locationById = useMemo(() => {
    const map = new Map<string, MapLocationWithQuestions>();
    for (const loc of locations) map.set(loc.id, loc);
    return map;
  }, [locations]);

  const handlePickMcqOption = (optKey: OptionKey) => {
    if (!activeMcq || currentMcqResult) return;
    if (isGuest) {
      if (shouldTriggerGuestSignInGate(activeMcq.id)) {
        onRequestGuestSignIn?.({ questionIndex: mcqIndex });
        return;
      }
      recordGuestAttempt(activeMcq.id);
    }
    const isCorrect = optKey === activeMcq.correct_option;
    const elapsed = Math.max(1000, Date.now() - mcqQuestionStartMs);
    const rec: McqAnswerRecord = {
      question: activeMcq,
      selectedOption: optKey,
      isCorrect,
      timeMs: elapsed,
    };
    setCurrentMcqResult(rec);
    setMcqAnswers((prev) => [...prev, rec]);

    // Auto-fly map to the question's linked geographic feature on reveal!
    const linkedLoc =
      (activeMcq.map_location_id
        ? locationById.get(activeMcq.map_location_id)
        : null) ??
      locations.find((l) => l.question_ids.includes(activeMcq.id)) ??
      null;

    if (linkedLoc) {
      onHighlightPins({ correctLocationId: linkedLoc.id });
      onFocusLocation({
        lat: linkedLoc.lat,
        lng: linkedLoc.lng,
        zoom: Math.max(linkedLoc.zoom_level, 6),
        location: linkedLoc,
        seq: Date.now(),
      });
    }
  };

  const handleNextMcq = async () => {
    const nextMcq = activeMcqPool[mcqIndex + 1];
    if (isGuest && nextMcq && shouldTriggerGuestSignInGate(nextMcq.id)) {
      onRequestGuestSignIn?.({ questionIndex: mcqIndex + 1 });
      return;
    }
    onHighlightPins({});
    onFocusLocation(null);
    setCurrentMcqResult(null);

    if (mcqIndex + 1 >= activeMcqPool.length) {
      setMcqFinished(true);
      try {
        const liveTelemetry = activeMcqPool.map((q, idx) => {
          const ans = mcqAnswers.find((a) => a.question.id === q.id);
          return {
            question_id: q.id,
            question_order: idx,
            time_spent_ms: ans?.timeMs ?? 15000,
            first_click_ms: ans ? Math.round(ans.timeMs * 0.7) : null,
            statement_marks: {},
            eliminated_options: [],
            option_switch_history: ans
              ? [{ option: ans.selectedOption, at_ms: ans.timeMs }]
              : [],
            confidence_tag: null,
            selected_option: ans?.selectedOption ?? null,
            marked_for_review: false,
            visited: true,
            practice_checked: true,
          };
        });

        const pillarLabel =
          quizPillar === 'MIXED'
            ? 'Mixed UPSC Sprint'
            : SUBJECT_PILLAR_META[quizPillar].label;

        await submitInlinePracticeAttempt({
          sessionTitle: `Atlas Quiz (${region === 'india' ? 'India' : 'World'} · ${pillarLabel}${pairMatchOnly ? ' · Pair-Match' : ''})`,
          sessionSource: 'MAPPING',
          microThemeId: null,
          questions: activeMcqPool,
          liveTelemetryList: liveTelemetry,
          startedAt: new Date(Date.now() - 120_000).toISOString(),
        });
        setSyncedToVault(true);
      } catch {
        // Non-blocking
      }
    } else {
      setMcqIndex((i) => i + 1);
      setMcqQuestionStartMs(Date.now());
    }
  };

  const handleRestartMcq = () => {
    setMcqIndex(0);
    setMcqAnswers([]);
    setCurrentMcqResult(null);
    setMcqFinished(false);
    setSyncedToVault(false);
    setMcqQuestionStartMs(Date.now());
    onHighlightPins({});
    onFocusLocation(null);
  };

  // Weak sub-categories computation for Audit Card
  const weakCategories = useMemo(() => {
    const missCount = new Map<MapSubCategory, number>();
    if (format === 'PIN_DROP') {
      for (const ans of pinAnswers) {
        if (!ans.isCorrect) {
          const sub = ans.challenge.targetLocation.sub_category;
          missCount.set(sub, (missCount.get(sub) ?? 0) + 1);
        }
      }
    } else {
      for (const ans of mcqAnswers) {
        if (!ans.isCorrect) {
          const loc = locations.find((l) =>
            l.question_ids.includes(ans.question.id)
          );
          if (loc) {
            missCount.set(
              loc.sub_category,
              (missCount.get(loc.sub_category) ?? 0) + 1
            );
          }
        }
      }
    }
    return Array.from(missCount.entries())
      .map(([subCat, count]) => {
        const meta = getSubCategoryMeta(subCat, region);
        return {
          category: subCat,
          label: isHi ? meta.label_hi : meta.label,
          count,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [format, pinAnswers, mcqAnswers, locations, region, isHi]);

  const pinCorrectCount = pinAnswers.filter((a) => a.isCorrect).length;
  const mcqCorrectCount = mcqAnswers.filter((a) => a.isCorrect).length;
  const mcqWrongCount = mcqAnswers.filter((a) => !a.isCorrect).length;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#DED5C3] bg-[#FBF8F1] shadow-sm dark:border-[#2E2A24] dark:bg-[#1D1B18]">
      {/* Quiz Pillar Selector + Format Switcher Header */}
      <div className="space-y-2.5 border-b border-[#DED5C3] p-3.5 dark:border-[#2E2A24]">
        {/* Pillar Pills */}
        <div>
          <div className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
            <Sparkles className="h-3 w-3 text-[#B45309] dark:text-[#D99B43]" />
            {isHi ? 'क्विज़ विषय चुनें' : 'Select Quiz Pillar'}
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => onQuizPillarChange('MIXED')}
              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                quizPillar === 'MIXED'
                  ? 'border-[#1A1815] bg-[#1A1815] text-[#FBF8F1] dark:border-[#F3EFE6] dark:bg-[#F3EFE6] dark:text-[#141311]'
                  : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
              }`}
            >
              {isHi ? 'मिक्स्ड स्प्रिंट' : 'Mixed Sprint'}
            </button>
            {SUBJECT_PILLAR_ORDER.filter((p) =>
              availablePillars.includes(p)
            ).map((p) => {
              const pMeta = SUBJECT_PILLAR_META[p];
              const active = quizPillar === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onQuizPillarChange(p)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    active
                      ? pMeta.activeTabClass
                      : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                  }`}
                >
                  {isHi ? pMeta.label_hi : pMeta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Format Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-1 dark:border-[#2E2A24] dark:bg-[#141311]">
          <button
            type="button"
            onClick={() => {
              setFormat('PIN_DROP');
              onHighlightPins({});
              onFocusLocation(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
              format === 'PIN_DROP'
                ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>{isHi ? 'पिन-ड्रॉप पहचान' : 'Pin-Drop ID'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormat('SPATIAL_MCQ');
              onHighlightPins({});
              onFocusLocation(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
              format === 'SPATIAL_MCQ'
                ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
            }`}
          >
            <ListOrdered className="h-3.5 w-3.5" />
            <span>{isHi ? 'क्रम व PYQ ड्रिल' : 'Order & MCQ'}</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* ============================================================== */}
        {/* FORMAT 1: PIN-DROP IDENTIFICATION                              */}
        {/* ============================================================== */}
        {format === 'PIN_DROP' ? (
          challenges.length === 0 ? (
            <p className="text-center text-xs text-[#5C564C] dark:text-[#A39B8E]">
              Select a pillar or layer with visible pins to start Pin-Drop
              recall.
            </p>
          ) : pinFinished ? (
            <MappingAuditCard
              title={isHi ? 'पिन-ड्रॉप मैपिंग ऑडिट' : 'Pin-Drop Atlas Audit'}
              correct={pinCorrectCount}
              total={challenges.length}
              netScore={null}
              weakCategories={weakCategories}
              syncedToVault={false}
              onRestart={handleRestartPinDrop}
            />
          ) : activeChallenge ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                  <Target className="h-3.5 w-3.5" />
                  PIN {pinIndex + 1} / {challenges.length}
                </span>
                <span>
                  {pinCorrectCount} {isHi ? 'सही' : 'hits'}
                </span>
              </div>

              {/* Clue Card */}
              <div className="rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                    {(() => {
                      const entityMeta = resolveRecallEntityType(
                        activeChallenge.targetLocation
                      );
                      return isHi
                        ? `मानचित्र पर सही ${entityMeta.labelHi} टैप करें`
                        : `TAP THE MATCHING ${entityMeta.labelEn.toUpperCase()}`;
                    })()}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      SUBJECT_PILLAR_META[
                        activeChallenge.targetLocation.subject_pillar
                      ].badgeClass
                    }`}
                  >
                    {
                      SUBJECT_PILLAR_META[
                        activeChallenge.targetLocation.subject_pillar
                      ].shortLabel
                    }
                  </span>
                </div>
                <p
                  className={`mt-2 text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                >
                  {redactLocationNameFromText(
                    isHi ? activeChallenge.clueHi : activeChallenge.clueEn,
                    activeChallenge.targetLocation
                  )}
                </p>
                {activeChallenge.targetLocation.pyq_years.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {activeChallenge.targetLocation.pyq_years.map((yr) => (
                      <span
                        key={yr}
                        className="rounded bg-[#B45309]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#B45309] dark:bg-[#D99B43]/20 dark:text-[#D99B43]"
                      >
                        UPSC {yr}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Instant Green / Red Feedback */}
              {currentPinResult ? (
                <div className="space-y-3">
                  <div
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                      currentPinResult.isCorrect
                        ? 'border-[#14532D]/35 bg-[#14532D]/12 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                        : 'border-[#B91C1C]/35 bg-[#B91C1C]/12 text-[#991B1B] dark:border-[#E06C65]/40 dark:bg-[#E06C65]/18 dark:text-[#F2ABA6]'
                    }`}
                  >
                    {currentPinResult.isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <div className={langFont}>
                      <div className="font-semibold">
                        {currentPinResult.isCorrect
                          ? isHi
                            ? `सटीक पहचान! ${pickLang(lang, activeChallenge.targetLocation.name, activeChallenge.targetLocation.name_hi)}`
                            : `Spot On! ${activeChallenge.targetLocation.name}`
                          : isHi
                            ? `आपने "${pickLang(lang, currentPinResult.pickedLocation.name, currentPinResult.pickedLocation.name_hi)}" चुना — सही स्थान: ${pickLang(lang, activeChallenge.targetLocation.name, activeChallenge.targetLocation.name_hi)}`
                            : `You tapped "${currentPinResult.pickedLocation.name}" — Correct: ${activeChallenge.targetLocation.name}`}
                      </div>
                      {activeChallenge.targetLocation.state_or_country && (
                        <div className="mt-0.5 font-mono text-[10px] opacity-85">
                          {activeChallenge.targetLocation.state_or_country}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Facts Reveal */}
                  <ul className="space-y-1.5">
                    {(isHi &&
                    activeChallenge.targetLocation.quick_facts_hi?.length
                      ? activeChallenge.targetLocation.quick_facts_hi
                      : activeChallenge.targetLocation.quick_facts
                    )
                      .slice(0, 3)
                      .map((fact, idx) => (
                        <li
                          key={idx}
                          className={`rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-2.5 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
                        >
                          • {fact}
                        </li>
                      ))}
                  </ul>

                  {revealedPinConcepts.length > 0 && (
                    <InlineConceptChips
                      concepts={revealedPinConcepts}
                      heading={
                        isHi
                          ? 'इस प्रश्न के प्रमुख भूगोल शब्द'
                          : 'Key Geography Terms in this Question'
                      }
                      compact
                    />
                  )}

                  <button
                    type="button"
                    onClick={handleNextPin}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    {pinIndex + 1 >= challenges.length
                      ? isHi
                        ? 'एटलस ऑडिट देखें'
                        : 'View Atlas Audit'
                      : isHi
                        ? 'अगला स्थान'
                        : 'Next Pin Challenge'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#DED5C3] bg-[#F6F1E7]/70 p-3 text-xs text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311]/70 dark:text-[#A39B8E]">
                  <Compass className="h-4 w-4 shrink-0 text-[#14532D] dark:text-[#34A876]" />
                  <span className={langFont}>
                    {isHi
                      ? 'पिन लेबल छिपाए गए हैं — सीधे मानचित्र पर किसी पिन या नदी पर टैप करें।'
                      : 'Pin labels are hidden for active recall — tap any pin, river, or ridge on the map to answer.'}
                  </span>
                </div>
              )}
            </div>
          ) : null
        ) : (
          /* ============================================================== */
          /* FORMAT 2: SPATIAL ORDER & LINKED MCQ + PAIR-MATCH SPRINT       */
          /* ============================================================== */
          <div className="space-y-3.5">
            {/* UPSC 2023–26 Pair-Match Sprint Preset Chip */}
            {pairMatchQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => setPairMatchOnly((prev) => !prev)}
                aria-pressed={pairMatchOnly}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-semibold transition ${
                  pairMatchOnly
                    ? 'border-[#B45309] bg-[#B45309] text-[#FBF8F1] shadow-xs dark:border-[#D99B43] dark:bg-[#D99B43] dark:text-[#141311]'
                    : 'border-[#B45309]/35 bg-[#B45309]/[0.07] text-[#9A3412] hover:bg-[#B45309]/14 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/12 dark:text-[#FBBF24]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isHi
                      ? 'UPSC 2023–26 युग्म-मिलान स्प्रिंट'
                      : 'UPSC 2023–26 Pair-Match Sprint'}
                  </span>
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${
                    pairMatchOnly
                      ? 'bg-white/20 text-white dark:bg-black/20 dark:text-[#141311]'
                      : 'bg-[#B45309]/15 text-[#9A3412] dark:bg-[#D99B43]/20 dark:text-[#FDE68A]'
                  }`}
                >
                  {pairMatchQuestions.length} Qs
                </span>
              </button>
            )}

            {activeMcqPool.length === 0 ? (
              <p className="text-center text-xs text-[#5C564C] dark:text-[#A39B8E]">
                No linked spatial MCQ questions available for this pillar/region
                yet.
              </p>
            ) : mcqFinished ? (
              <MappingAuditCard
                title={
                  pairMatchOnly
                    ? isHi
                      ? 'युग्म-मिलान स्प्रिंट ऑडिट'
                      : 'UPSC Pair-Match Sprint Audit'
                    : isHi
                      ? 'स्पेशियल ऑर्डर व PYQ ऑडिट'
                      : 'Spatial Order & MCQ Audit'
                }
                correct={mcqCorrectCount}
                total={activeMcqPool.length}
                netScore={calculateNetScore(
                  mcqCorrectCount,
                  mcqWrongCount,
                  'GS_1'
                )}
                weakCategories={weakCategories}
                syncedToVault={syncedToVault}
                onRestart={handleRestartMcq}
              />
            ) : activeMcq ? (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#5C564C] tabular-nums dark:text-[#A39B8E]">
                  <span className="font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                    Q {mcqIndex + 1} / {activeMcqPool.length}
                  </span>
                  {(() => {
                    const badge = getQuestionSourceBadge({
                      source_type: activeMcq.source_type,
                      exam_year: activeMcq.exam_year,
                      year: activeMcq.year,
                      lang,
                    });
                    if (badge) {
                      return (
                        <span
                          className={getQuestionBadgeClasses(
                            badge.isOfficialPyq
                          )}
                        >
                          {badge.isOfficialPyq
                            ? badge.label
                            : badge.compactLabel}
                        </span>
                      );
                    }
                    return (
                      <span className={getQuestionBadgeClasses(false)}>
                        {pairMatchOnly ? 'PAIR-MATCH' : 'SPATIAL DRILL'}
                      </span>
                    );
                  })()}
                </div>

              <div
                className={`whitespace-pre-line text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${
                  formattedActiveMcq?.isHindiStem ? langFont : ''
                }`}
              >
                <TrapHighlighter
                  text={
                    formattedActiveMcq?.openingStem ??
                    pickLang(
                      lang,
                      activeMcq.question_text,
                      activeMcq.question_text_hi
                    )
                  }
                  trapKeywords={activeMcqTrapKeywords}
                  active={Boolean(currentMcqResult)}
                  lightSurface={isPaper}
                />
              </div>

              {formattedActiveMcq &&
                formattedActiveMcq.displayStatements.length > 0 && (
                  <ul className="space-y-1.5">
                    {formattedActiveMcq.displayStatements.map((stmt) => (
                      <li
                        key={stmt.id}
                        className={`rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${
                          formattedActiveMcq.isHindiStatements ? langFont : ''
                        }`}
                      >
                        <span className="mr-1.5 font-mono font-bold text-[#14532D] dark:text-[#6EE7B7]">
                          {stmt.id}.
                        </span>
                        <TrapHighlighter
                          text={stmt.text}
                          trapKeywords={activeMcqTrapKeywords}
                          active={Boolean(currentMcqResult)}
                          lightSurface={isPaper}
                        />
                      </li>
                    ))}
                  </ul>
                )}

              {formattedActiveMcq?.closingPrompt && (
                <div
                  className={`whitespace-pre-line text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${
                    formattedActiveMcq.isHindiStem ? langFont : ''
                  }`}
                >
                  <TrapHighlighter
                    text={formattedActiveMcq.closingPrompt}
                    trapKeywords={activeMcqTrapKeywords}
                    active={Boolean(currentMcqResult)}
                    lightSurface={isPaper}
                  />
                </div>
              )}

              {/* Options */}
              <div className="space-y-2">
                {activeMcq.options.map((opt, idx) => {
                  const hiOpt = activeMcq.options_hi?.[idx];
                  const isPicked = currentMcqResult?.selectedOption === opt.key;
                  const isAnswer = opt.key === activeMcq.correct_option;

                  let optClass =
                    'border-[#DED5C3] bg-[#F6F1E7] text-[#1A1815] hover:border-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6] dark:hover:border-[#34A876]';
                  if (currentMcqResult) {
                    if (isAnswer) {
                      optClass =
                        'border-[#14532D] bg-[#14532D]/14 text-[#14532D] font-semibold dark:border-[#34A876] dark:bg-[#34A876]/20 dark:text-[#6EE7B7]';
                    } else if (isPicked) {
                      optClass =
                        'border-[#B91C1C] bg-[#B91C1C]/14 text-[#B91C1C] dark:border-[#E06C65] dark:bg-[#E06C65]/20 dark:text-[#F2ABA6]';
                    } else {
                      optClass =
                        'border-[#DED5C3]/60 bg-[#F6F1E7]/50 text-[#5C564C] opacity-65 dark:border-[#2E2A24] dark:bg-[#141311]/50 dark:text-[#A39B8E]';
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={Boolean(currentMcqResult)}
                      onClick={() => handlePickMcqOption(opt.key)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition ${optClass} ${langFont}`}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-[11px] font-bold">
                        {opt.key}
                      </span>
                      <span>{pickLang(lang, opt.text, hiOpt?.text)}</span>
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation + Auto-Fly Notice */}
              {currentMcqResult && (
                <div className="space-y-3 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    {currentMcqResult.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-[#14532D] dark:text-[#34A876]">
                        <CheckCircle2 className="h-4 w-4" />
                        Correct (+2.00)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#E06C65]">
                        <XCircle className="h-4 w-4" />
                        Incorrect (-0.66) · Key: {activeMcq.correct_option}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-[#14532D] dark:text-[#6EE7B7]">
                      Map auto-flew ✓
                    </span>
                  </div>

                  {activeMcq.step_by_step_logic &&
                    activeMcq.step_by_step_logic.length > 0 && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.08] p-2.5 text-[11px] text-[#1A1815] dark:text-[#F3EFE6]">
                        <div className="mb-1 flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                          <Lightbulb className="h-3 w-3" />
                          Logic
                        </div>
                        {(isHi && activeMcq.step_by_step_logic_hi?.length
                          ? activeMcq.step_by_step_logic_hi
                          : activeMcq.step_by_step_logic
                        ).map((s, idx) => (
                          <div key={idx}>• {s}</div>
                        ))}
                      </div>
                    )}

                  <p
                    className={`text-xs leading-relaxed text-[#5C564C] dark:text-[#C5BEB2] ${langFont}`}
                  >
                    {pickLang(
                      lang,
                      activeMcq.explanation,
                      activeMcq.explanation_hi
                    )}
                  </p>

                  {revealedMcqConcepts.length > 0 && (
                    <InlineConceptChips
                      concepts={revealedMcqConcepts}
                      heading={
                        isHi
                          ? 'इस प्रश्न के प्रमुख भूगोल शब्द'
                          : 'Key Geography Terms in this Question'
                      }
                      compact
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => void handleNextMcq()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    {mcqIndex + 1 >= activeMcqPool.length
                      ? isHi
                        ? 'एटलस ऑडिट देखें'
                        : 'Finish & View Atlas Audit'
                      : isHi
                        ? 'अगला प्रश्न'
                        : 'Next Question'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// UPSC Signature Interactive "N→S / W→E Spatial Sequencing Drill"
// ============================================================================

const LETTERS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickDistinctOrderCandidates(
  pool: MapLocationWithQuestions[],
  axis: 'ns' | 'we',
  roundSeed: number
): MapLocationWithQuestions[] {
  if (pool.length < 4) return [];

  const minGap = axis === 'ns' ? 0.8 : 1.0;

  // Prefer Must-Memorize & PYQ hotspots first, then remaining pool
  const highYield = pool.filter(
    (l) => isMustMemorizeLocation(l) || l.pyq_years.length > 0
  );
  const rest = pool.filter(
    (l) => !isMustMemorizeLocation(l) && l.pyq_years.length === 0
  );
  const prioritized = [
    ...seededShuffle(highYield, roundSeed + 17),
    ...seededShuffle(rest, roundSeed + 53),
  ];

  const chosen: MapLocationWithQuestions[] = [];
  for (const candidate of prioritized) {
    if (
      !Number.isFinite(candidate.lat) ||
      !Number.isFinite(candidate.lng)
    ) {
      continue;
    }
    const coord = axis === 'ns' ? candidate.lat : candidate.lng;
    const tooClose = chosen.some((c) => {
      const existingCoord = axis === 'ns' ? c.lat : c.lng;
      return Math.abs(coord - existingCoord) < minGap;
    });
    if (!tooClose) {
      chosen.push(candidate);
      if (chosen.length === 4) break;
    }
  }

  return chosen.length === 4 ? seededShuffle(chosen, roundSeed + 91) : [];
}

function formatCoordTag(loc: MapLocationWithQuestions, axis: 'ns' | 'we'): string {
  if (axis === 'ns') {
    const dir = loc.lat >= 0 ? 'N' : 'S';
    return `${Math.abs(loc.lat).toFixed(1)}°${dir}`;
  }
  const dir = loc.lng >= 0 ? 'E' : 'W';
  return `${Math.abs(loc.lng).toFixed(1)}°${dir}`;
}

export interface SpatialOrderDrillBarProps {
  locations: MapLocationWithQuestions[];
  quizPillar: QuizPillarFilter;
  onQuizPillarChange: (pillar: QuizPillarFilter) => void;
  availablePillars: SubjectPillar[];
  selectedPinEvent: { loc: MapLocationWithQuestions; seq: number } | null;
  onOverlayChange: (overlay: OrderDrillMapOverlay | null) => void;
  onRecordSequenceResults: (result: {
    mastered: MapLocationWithQuestions[];
    weak: MapLocationWithQuestions[];
  }) => void;
}

export function SpatialOrderDrillBar({
  locations,
  quizPillar,
  onQuizPillarChange,
  availablePillars,
  selectedPinEvent,
  onOverlayChange,
  onRecordSequenceResults,
}: SpatialOrderDrillBarProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [axis, setAxis] = useState<'ns' | 'we'>('ns');
  const [roundNum, setRoundNum] = useState(1);
  const [seedCounter, setSeedCounter] = useState(() =>
    Math.floor(Date.now() % 10000)
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [scoreStats, setScoreStats] = useState({ perfectRounds: 0, totalRounds: 0 });

  // Build 4 well-separated candidate locations
  const displayCandidates = useMemo(
    () => pickDistinctOrderCandidates(locations, axis, seedCounter),
    [locations, axis, seedCounter]
  );

  // True geographic order: North -> South (desc lat) or West -> East (asc lng)
  const trueSequence = useMemo(() => {
    return [...displayCandidates].sort((a, b) =>
      axis === 'ns' ? b.lat - a.lat : a.lng - b.lng
    );
  }, [displayCandidates, axis]);

  const trueRankById = useMemo(() => {
    const map = new Map<string, number>();
    trueSequence.forEach((loc, idx) => map.set(loc.id, idx + 1));
    return map;
  }, [trueSequence]);

  // Reset picks cleanly when pool/axis/round changes
  useEffect(() => {
    setPickedIds([]);
    setSubmitted(false);
  }, [axis, quizPillar, seedCounter, locations.length]);

  // Push live visual overlay (A/B/C/D pins before submit; 1->2->3->4 animated trajectory polyline after submit)
  useEffect(() => {
    if (displayCandidates.length !== 4) {
      onOverlayChange(null);
      return;
    }

    const items = displayCandidates.map((loc, idx) => {
      const letter = LETTERS[idx];
      const pickedIdx = pickedIds.indexOf(loc.id);
      const userRank = pickedIdx >= 0 ? pickedIdx + 1 : undefined;
      const trueRank = trueRankById.get(loc.id);
      let status: 'neutral' | 'picked' | 'correct' | 'wrong' = 'neutral';
      if (submitted) {
        status = userRank === trueRank ? 'correct' : 'wrong';
      } else if (userRank !== undefined) {
        status = 'picked';
      }
      return {
        loc,
        letter,
        userRank,
        trueRank,
        status,
      };
    });

    onOverlayChange({
      axis,
      candidates: items,
      submitted,
      trueSequence,
    });
  }, [
    displayCandidates,
    pickedIds,
    submitted,
    axis,
    trueSequence,
    trueRankById,
    onOverlayChange,
  ]);

  // Cleanup overlay on unmount
  useEffect(() => {
    return () => {
      onOverlayChange(null);
    };
  }, [onOverlayChange]);

  const handleTogglePick = useCallback(
    (locId: string) => {
      if (submitted) return;
      setPickedIds((prev) => {
        if (prev.includes(locId)) {
          return prev.filter((id) => id !== locId);
        }
        if (prev.length >= 4) return prev;
        return [...prev, locId];
      });
    },
    [submitted]
  );

  // Allow clicking the A/B/C/D pins directly on the map canvas!
  useEffect(() => {
    if (!selectedPinEvent || submitted) return;
    const isCandidate = displayCandidates.some(
      (c) => c.id === selectedPinEvent.loc.id
    );
    if (isCandidate) {
      handleTogglePick(selectedPinEvent.loc.id);
    }
  }, [selectedPinEvent, submitted, displayCandidates, handleTogglePick]);

  const handleSubmitSequence = () => {
    if (submitted || pickedIds.length !== 4) return;
    setSubmitted(true);

    const wrongLocs: MapLocationWithQuestions[] = [];
    const correctLocs: MapLocationWithQuestions[] = [];

    displayCandidates.forEach((loc) => {
      const userRank = pickedIds.indexOf(loc.id) + 1;
      const trueRank = trueRankById.get(loc.id);
      if (userRank === trueRank) {
        correctLocs.push(loc);
      } else {
        wrongLocs.push(loc);
      }
    });

    const isPerfect = wrongLocs.length === 0;
    setScoreStats((prev) => ({
      perfectRounds: prev.perfectRounds + (isPerfect ? 1 : 0),
      totalRounds: prev.totalRounds + 1,
    }));

    onRecordSequenceResults({
      mastered: isPerfect ? correctLocs : [],
      weak: wrongLocs,
    });
  };

  const handleNextRound = () => {
    setRoundNum((n) => n + 1);
    setSeedCounter((s) => s + 37);
  };

  const correctPositionsCount = submitted
    ? displayCandidates.filter(
        (loc) => pickedIds.indexOf(loc.id) + 1 === trueRankById.get(loc.id)
      ).length
    : 0;

  if (displayCandidates.length < 4) {
    return (
      <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/96 p-4 text-center shadow-xl backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/96">
        <p className="text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
          {isHi
            ? 'इस श्रेणी में पर्याप्त अलग-अलग स्थान नहीं हैं — "मिक्स्ड स्प्रिंट" चुनें।'
            : 'Need at least 4 geographically separated locations for this pillar — switch to Mixed Sprint.'}
        </p>
        <button
          type="button"
          onClick={() => onQuizPillarChange('MIXED')}
          className="mt-2.5 rounded-xl bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]"
        >
          Switch to Mixed Sprint
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#DED5C3] bg-[#FBF8F1]/97 shadow-[0_18px_55px_rgba(26,24,21,0.26)] backdrop-blur-xl dark:border-[#2E2A24] dark:bg-[#1D1B18]/97">
      {/* Slim Top Rail */}
      <div className="h-1.5 w-full bg-[#EDE6D6] dark:bg-[#26231E]">
        <div
          className={`h-full transition-all duration-300 ${
            submitted
              ? correctPositionsCount === 4
                ? 'bg-[#14532D] dark:bg-[#34A876]'
                : 'bg-[#D97706]'
              : 'bg-[#14532D]'
          }`}
          style={{ width: `${(pickedIds.length / 4) * 100}%` }}
        />
      </div>

      <div className="space-y-3 p-3.5 sm:p-4">
        {/* Header: Axis Switch (N→S | W→E) + Pillar Filter + Round Score */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Axis Toggle */}
            <div className="inline-flex rounded-lg border border-[#DED5C3] bg-[#F6F1E7] p-0.5 dark:border-[#2E2A24] dark:bg-[#141311]">
              <button
                type="button"
                onClick={() => setAxis('ns')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10.5px] font-bold transition ${
                  axis === 'ns'
                    ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]'
                }`}
              >
                <ArrowDown className="h-3 w-3" />
                N→S
              </button>
              <button
                type="button"
                onClick={() => setAxis('we')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10.5px] font-bold transition ${
                  axis === 'we'
                    ? 'bg-[#14532D] text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]'
                    : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E]'
                }`}
              >
                <ArrowRight className="h-3 w-3" />
                W→E
              </button>
            </div>

            {/* Compact Pillar Chips */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => onQuizPillarChange('MIXED')}
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                  quizPillar === 'MIXED'
                    ? 'border-[#1A1815] bg-[#1A1815] text-[#FBF8F1] dark:border-[#F3EFE6] dark:bg-[#F3EFE6] dark:text-[#141311]'
                    : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                }`}
              >
                Mixed
              </button>
              {SUBJECT_PILLAR_ORDER.filter((p) =>
                availablePillars.includes(p)
              ).map((p) => {
                const pMeta = SUBJECT_PILLAR_META[p];
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onQuizPillarChange(p)}
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                      quizPillar === p
                        ? pMeta.activeTabClass
                        : 'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]'
                    }`}
                  >
                    {isHi ? pMeta.label_hi : pMeta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tabular-nums text-[#5C564C] dark:text-[#A39B8E]">
            <span className="rounded-md bg-[#EDE6D6] px-2 py-0.5 text-[#1A1815] dark:bg-[#26231E] dark:text-[#F3EFE6]">
              Round #{roundNum}
            </span>
            {scoreStats.totalRounds > 0 && (
              <span className="text-[#14532D] dark:text-[#6EE7B7]">
                ✓ {scoreStats.perfectRounds}/{scoreStats.totalRounds}
              </span>
            )}
          </div>
        </div>

        {/* Prompt Instruction */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            className={`text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6] sm:text-sm ${langFont}`}
          >
            {submitted
              ? correctPositionsCount === 4
                ? isHi
                  ? 'सटीक क्रम! सभी 4 स्थान सही क्रम में — मानचित्र पर 1→2→3→4 पथ देखें।'
                  : 'Perfect 4/4 Sequence! All 4 marked Mastered · Inspect the 1→2→3→4 trajectory on the map.'
                : isHi
                  ? `${correctPositionsCount}/4 सही स्थान — गलत स्थान कमज़ोर डेक में सेव किए गए।`
                  : `${correctPositionsCount}/4 in exact position — missed spots added to your Weak Map Deck.`
              : axis === 'ns'
                ? isHi
                  ? 'इन 4 स्थानों को उत्तर → दक्षिण (1st से 4th) क्रम में टैप करें (या मैप पिन A–D चुनें):'
                  : 'Tap the 4 tiles (or pins A–D on the map) in North → South order (1st → 4th):'
                : isHi
                  ? 'इन 4 स्थानों को पश्चिम → पूर्व (1st से 4th) क्रम में टैप करें (या मैप पिन A–D चुनें):'
                  : 'Tap the 4 tiles (or pins A–D on the map) in West → East order (1st → 4th):'}
          </p>

          {!submitted && pickedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPickedIds((prev) => prev.slice(0, -1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-2 py-1 font-mono text-[10px] font-semibold text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
            >
              <Undo2 className="h-3 w-3" />
              Undo
            </button>
          )}
        </div>

        {/* 4 Tactile Clickable Candidate Tiles (A, B, C, D) */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {displayCandidates.map((loc, idx) => {
            const letter = LETTERS[idx];
            const pickedIdx = pickedIds.indexOf(loc.id);
            const userRank = pickedIdx >= 0 ? pickedIdx + 1 : null;
            const trueRank = trueRankById.get(loc.id) ?? 1;
            const isCorrectPick = submitted && userRank === trueRank;
            const isWrongPick = submitted && userRank !== trueRank;

            return (
              <button
                key={loc.id}
                type="button"
                disabled={submitted}
                onClick={() => handleTogglePick(loc.id)}
                className={`relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  isCorrectPick
                    ? 'border-[#15803D] bg-[#15803D]/12 text-[#14532D] dark:border-[#34A876] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]'
                    : isWrongPick
                      ? 'border-[#DC2626] bg-[#DC2626]/10 text-[#991B1B] dark:border-[#F87171] dark:bg-[#F87171]/15 dark:text-[#FCA5A5]'
                      : userRank !== null
                        ? 'border-[#D97706] bg-[#D97706]/12 shadow-sm dark:border-[#D99B43] dark:bg-[#D99B43]/16'
                        : 'border-[#DED5C3] bg-[#F6F1E7] hover:border-[#14532D]/55 dark:border-[#2E2A24] dark:bg-[#141311] dark:hover:border-[#34A876]/55'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#1A1815] font-mono text-[10.5px] font-extrabold text-[#FBF8F1] dark:bg-[#F3EFE6] dark:text-[#141311]">
                    {letter}
                  </span>

                  {submitted ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-extrabold ${
                        isCorrectPick
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#DC2626] text-white'
                      }`}
                    >
                      True #{trueRank} · {formatCoordTag(loc, axis)}
                    </span>
                  ) : userRank !== null ? (
                    <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-[#D97706] px-1.5 font-mono text-[10px] font-extrabold text-[#FBF8F1]">
                      #{userRank}
                    </span>
                  ) : (
                    <span className="font-mono text-[9.5px] text-[#5C564C]/80 dark:text-[#A39B8E]">
                      Tap
                    </span>
                  )}
                </div>

                <div
                  className={`mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
                >
                  {submitted
                    ? pickLang(lang, loc.name, loc.name_hi)
                    : stripRecallOptionSpoilers(
                        pickLang(lang, loc.name, loc.name_hi)
                      )}
                </div>
                {submitted && isWrongPick && userRank !== null && (
                  <div className="mt-1 font-mono text-[9.5px] font-semibold opacity-85">
                    You picked #{userRank}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Actions: Check Sequence OR Next Round */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED5C3]/75 pt-2.5 dark:border-[#2E2A24]">
          <div className="font-mono text-[10.5px] text-[#5C564C] dark:text-[#A39B8E]">
            {submitted
              ? `True ${axis === 'ns' ? 'N→S' : 'W→E'}: ${trueSequence
                  .map((l, i) => `${i + 1}. ${l.name.split('(')[0].trim()}`)
                  .join(' → ')}`
              : `${pickedIds.length} / 4 selected`}
          </div>

          <div className="flex items-center gap-2">
            {!submitted ? (
              <>
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-1.5 text-xs font-semibold text-[#5C564C] hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isHi ? 'नया सेट' : 'New Set'}
                </button>
                <button
                  type="button"
                  disabled={pickedIds.length !== 4}
                  onClick={handleSubmitSequence}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-1.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#34A876] dark:text-[#141311]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{isHi ? 'क्रम जांचें' : 'Check Sequence'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-1.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <span>{isHi ? 'अगला क्रम चैलेंज' : 'Next Order Challenge'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MappingAuditCard({
  title,
  correct,
  total,
  netScore,
  weakCategories,
  syncedToVault,
  onRestart,
}: {
  title: string;
  correct: number;
  total: number;
  netScore: number | null;
  weakCategories: Array<{
    category: MapSubCategory;
    label: string;
    count: number;
  }>;
  syncedToVault: boolean;
  onRestart: () => void;
}) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#14532D]/30 bg-[#14532D]/[0.07] p-4 text-center dark:border-[#34A876]/35 dark:bg-[#34A876]/12">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#14532D] dark:text-[#6EE7B7]">
          {title}
        </div>
        <div className="mt-2 font-mono text-3xl font-bold text-[#1A1815] tabular-nums dark:text-[#F3EFE6]">
          {accuracy}%
        </div>
        <div className="mt-1 font-mono text-xs text-[#5C564C] tabular-nums dark:text-[#C5BEB2]">
          {correct} / {total} {isHi ? 'सटीक' : 'Correct'}
          {netScore !== null && ` · Net ${netScore.toFixed(2)} M`}
        </div>
      </div>

      {weakCategories.length > 0 && (
        <div className="rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] p-3.5 dark:border-[#E06C65]/35 dark:bg-[#E06C65]/10">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F2ABA6]">
            {isHi ? 'कमज़ोर मैप क्षेत्र' : 'Weak Atlas Zones'}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {weakCategories.map((w) => (
              <span
                key={w.category}
                className="rounded-md border border-[#B91C1C]/25 bg-[#FBF8F1] px-2 py-1 text-xs font-semibold text-[#991B1B] dark:border-[#E06C65]/30 dark:bg-[#1D1B18] dark:text-[#F2ABA6]"
              >
                {w.label} ({w.count} missed)
              </span>
            ))}
          </div>
        </div>
      )}

      {syncedToVault && (
        <div className="rounded-xl border border-[#14532D]/25 bg-[#F6F1E7] px-3 py-2.5 text-xs text-[#14532D] dark:border-[#34A876]/30 dark:bg-[#141311] dark:text-[#6EE7B7]">
          ✓{' '}
          {isHi
            ? 'गलत प्रश्न मिस्टेक वॉल्ट में सिंक हो गए।'
            : 'Missed spatial questions auto-synced to Mistake Vault.'}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1A1815] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#2E2A25] dark:bg-[#F3EFE6] dark:text-[#141311]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {isHi ? 'फिर से अभ्यास करें' : 'Retry Quiz'}
        </button>

        <Link
          href="/mistake-vault"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#14532D]/35 bg-[#F6F1E7] px-4 py-2.5 text-xs font-semibold text-[#14532D] transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#34A876]/40 dark:bg-[#141311] dark:text-[#6EE7B7]"
        >
          <BookMarked className="h-3.5 w-3.5" />
          {isHi ? 'मिस्टेक वॉल्ट खोलें' : 'Open Mistake Vault'}
        </Link>
      </div>
    </div>
  );
}
