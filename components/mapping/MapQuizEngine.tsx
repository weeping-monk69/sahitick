'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Compass,
  Crosshair,
  Lightbulb,
  ListOrdered,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import TrapHighlighter from '@/components/quiz/TrapHighlighter';
import { useTheme } from '@/components/theme/ThemeProvider';
import { submitInlinePracticeAttempt } from '@/lib/attemptStore';
import { calculateNetScore } from '@/lib/diagnosticEngine';
import {
  buildPinDropChallenges,
  type PinDropChallenge,
} from '@/lib/mappingData';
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
import type { MapFocusTarget } from './InteractiveMapCanvas';

export type MapQuizFormat = 'PIN_DROP' | 'SPATIAL_MCQ';
export type QuizPillarFilter = 'MIXED' | SubjectPillar;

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
}: MapQuizEngineProps) {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const isHi = lang === 'hi';
  const isPaper = theme === 'light';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  const [format, setFormat] = useState<MapQuizFormat>('PIN_DROP');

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
  }, [region, quizPillar, locations.length, onHighlightPins, onFocusLocation]);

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
    const isCorrect = picked.id === target.id;
    const record: PinDropAnswerRecord = {
      challenge: activeChallenge,
      pickedLocation: picked,
      isCorrect,
    };

    setCurrentPinResult(record);
    setPinAnswers((prev) => [...prev, record]);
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
  ]);

  const handleNextPin = () => {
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
  const activeMcq = linkedQuestions[mcqIndex] ?? null;

  const locationById = useMemo(() => {
    const map = new Map<string, MapLocationWithQuestions>();
    for (const loc of locations) map.set(loc.id, loc);
    return map;
  }, [locations]);

  const handlePickMcqOption = (optKey: OptionKey) => {
    if (!activeMcq || currentMcqResult) return;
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
    onHighlightPins({});
    onFocusLocation(null);
    setCurrentMcqResult(null);

    if (mcqIndex + 1 >= linkedQuestions.length) {
      setMcqFinished(true);
      try {
        const liveTelemetry = linkedQuestions.map((q, idx) => {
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
          sessionTitle: `Atlas Quiz (${region === 'india' ? 'India' : 'World'} · ${pillarLabel})`,
          sessionSource: 'MAPPING',
          microThemeId: null,
          questions: linkedQuestions,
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
                    {isHi
                      ? 'मानचित्र पर सही स्थान टैप करें'
                      : 'TAP THE MATCHING PIN OR RIVER'}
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
                  {isHi ? activeChallenge.clueHi : activeChallenge.clueEn}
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
          /* FORMAT 2: SPATIAL ORDER & LINKED MCQ DRILL                     */
          /* ============================================================== */
          linkedQuestions.length === 0 ? (
            <p className="text-center text-xs text-[#5C564C] dark:text-[#A39B8E]">
              No linked spatial MCQ questions available for this pillar/region
              yet.
            </p>
          ) : mcqFinished ? (
            <MappingAuditCard
              title={
                isHi
                  ? 'स्पेशियल ऑर्डर व PYQ ऑडिट'
                  : 'Spatial Order & MCQ Audit'
              }
              correct={mcqCorrectCount}
              total={linkedQuestions.length}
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
                  Q {mcqIndex + 1} / {linkedQuestions.length}
                </span>
                {activeMcq.exam_year ? (
                  <span className="rounded bg-[#B45309]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                    UPSC {activeMcq.exam_year}
                  </span>
                ) : (
                  <span className="rounded bg-[#EDE6D6] px-1.5 py-0.5 text-[10px] font-semibold text-[#1A1815] dark:bg-[#26231E] dark:text-[#E5DFD3]">
                    SPATIAL DRILL
                  </span>
                )}
              </div>

              <div
                className={`text-sm font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
              >
                <TrapHighlighter
                  text={pickLang(
                    lang,
                    activeMcq.question_text,
                    activeMcq.question_text_hi
                  )}
                  trapKeywords={
                    isHi && activeMcq.trap_keywords_hi?.length
                      ? activeMcq.trap_keywords_hi
                      : activeMcq.trap_keywords
                  }
                  active={Boolean(currentMcqResult)}
                  lightSurface={isPaper}
                />
              </div>

              {activeMcq.statements.length > 0 && (
                <ul className="space-y-1.5">
                  {activeMcq.statements.map((stmt, idx) => {
                    const hiStmt = activeMcq.statements_hi?.[idx];
                    return (
                      <li
                        key={stmt.id}
                        className={`rounded-lg border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2 text-xs text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
                      >
                        <span className="mr-1.5 font-mono font-bold text-[#14532D] dark:text-[#6EE7B7]">
                          {stmt.id}.
                        </span>
                        {pickLang(lang, stmt.text, hiStmt?.text)}
                      </li>
                    );
                  })}
                </ul>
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

                  <button
                    type="button"
                    onClick={() => void handleNextMcq()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#114526] dark:bg-[#34A876] dark:text-[#141311]"
                  >
                    {mcqIndex + 1 >= linkedQuestions.length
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
          ) : null
        )}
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
