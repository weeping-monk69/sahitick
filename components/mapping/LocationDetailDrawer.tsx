'use client';

import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Crosshair,
  Flame,
  Landmark,
  Leaf,
  Lock,
  MapPin,
  Mountain,
  Newspaper,
  Play,
  Sparkles,
  Waves,
  X,
} from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getSubCategoryMeta,
  SUBJECT_PILLAR_META,
  type MapLocationWithQuestions,
} from '@/types/mapping';

interface LocationDetailDrawerProps {
  location: MapLocationWithQuestions | null;
  isLocked?: boolean;
  onClose: () => void;
  onFocusOnMap: (location: MapLocationWithQuestions) => void;
  onLaunchQuestions: (location: MapLocationWithQuestions) => void;
  onRequestUpgrade?: (location: MapLocationWithQuestions) => void;
}

function getIucnBadgeClass(iucn: string): string {
  const code = iucn.trim().toUpperCase();
  if (code === 'CR') {
    return 'border-red-600/40 bg-red-600/15 text-red-700 dark:border-red-400/40 dark:bg-red-500/20 dark:text-red-300';
  }
  if (code === 'EN') {
    return 'border-orange-600/40 bg-orange-600/15 text-orange-700 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-300';
  }
  if (code === 'VU') {
    return 'border-amber-600/40 bg-amber-600/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-300';
  }
  if (code === 'NT') {
    return 'border-lime-700/35 bg-lime-600/12 text-lime-800 dark:border-lime-400/35 dark:bg-lime-500/15 dark:text-lime-300';
  }
  return 'border-emerald-700/35 bg-emerald-600/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300';
}

export default function LocationDetailDrawer({
  location,
  isLocked = false,
  onClose,
  onFocusOnMap,
  onLaunchQuestions,
  onRequestUpgrade,
}: LocationDetailDrawerProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';
  const langFont = isHi ? 'font-devanagari leading-relaxed' : '';

  if (!location) return null;

  const pillarMeta = SUBJECT_PILLAR_META[location.subject_pillar];
  const subCatMeta = getSubCategoryMeta(location.sub_category, location.region);
  const meta = location.metadata ?? {};
  const facts =
    isHi && location.quick_facts_hi && location.quick_facts_hi.length > 0
      ? location.quick_facts_hi
      : location.quick_facts;
  const totalLinked = Math.max(
    location.linked_questions.length,
    location.question_ids.length
  );

  return (
    <>
      {/* Mobile subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
      />

      <aside
        aria-label={location.name}
        className="fixed inset-x-0 bottom-0 z-40 flex max-h-[78vh] flex-col rounded-t-2xl border-t border-[#DED5C3] bg-[#FBF8F1]/98 shadow-[0_-14px_45px_rgba(26,24,21,0.22)] backdrop-blur-xl transition-transform duration-200 dark:border-[#2E2A24] dark:bg-[#1D1B18]/98 lg:absolute lg:inset-x-auto lg:bottom-3 lg:right-3 lg:top-[64px] lg:z-[25] lg:max-h-none lg:w-[396px] lg:max-w-[calc(100%-24px)] lg:rounded-2xl lg:border lg:shadow-[0_14px_48px_rgba(26,24,21,0.18)]"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2 lg:hidden">
          <span className="h-1 w-11 rounded-full bg-[#DED5C3] dark:bg-[#3A352D]" />
        </div>

        {/* ============================================================== */}
        {/* Drawer Header                                                  */}
        {/* ============================================================== */}
        <div className="flex items-start justify-between gap-2 border-b border-[#DED5C3] p-4 dark:border-[#2E2A24]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${pillarMeta.badgeClass}`}
              >
                {isHi ? pillarMeta.label_hi : pillarMeta.label}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${subCatMeta.badgeClass}`}
              >
                {isHi ? subCatMeta.label_hi : subCatMeta.label}
              </span>
              {location.is_free_sample && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#14532D]/30 bg-[#14532D]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]">
                  <Sparkles className="h-2.5 w-2.5" />
                  FREE
                </span>
              )}
              {isLocked && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
                  <Lock className="h-2.5 w-2.5" />
                  PRO
                </span>
              )}
            </div>

            <h3
              className={`mt-2 text-base font-semibold tracking-[-0.015em] text-[#1A1815] dark:text-[#F3EFE6] ${langFont}`}
            >
              {pickLang(lang, location.name, location.name_hi)}
            </h3>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {location.name_hi && !isHi && (
                <span className="font-devanagari text-xs text-[#5C564C] dark:text-[#A39B8E]">
                  {location.name_hi}
                </span>
              )}
              {location.state_or_country && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
                  <MapPin className="h-2.5 w-2.5" />
                  {location.state_or_country}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] transition hover:text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ============================================================== */}
        {/* Scrollable Polymorphic Body                                    */}
        {/* ============================================================== */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* UPSC PYQ Year Badges */}
          {location.pyq_years.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#D99B43]">
                <Flame className="h-3.5 w-3.5" />
                {isHi ? 'UPSC PYQ में पूछा गया' : 'UPSC PYQ Hotspot Years'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {location.pyq_years.map((yr) => (
                  <span
                    key={yr}
                    className="rounded-md border border-[#B45309]/35 bg-[#B45309]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#B45309] tabular-nums dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]"
                  >
                    UPSC {yr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* POLYMORPHIC PILLAR CARD (Unlocked OR Preview Teaser)         */}
          {/* ------------------------------------------------------------ */}
          {!isLocked && (
            <>
              {/* 1. ENVIRONMENT & ECOLOGY CARD */}
              {location.subject_pillar === 'environment' &&
                ((meta.flagship_species && meta.flagship_species.length > 0) ||
                  (meta.rivers_passing && meta.rivers_passing.length > 0) ||
                  meta.biome) && (
                  <div className="space-y-3 rounded-xl border border-emerald-700/25 bg-emerald-700/[0.06] p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        <Leaf className="h-3.5 w-3.5" />
                        {isHi ? 'पारिस्थितिकी व प्रजातियाँ' : 'Ecology & Species Card'}
                      </span>
                      {meta.biome && (
                        <span className="rounded bg-emerald-700/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                          {meta.biome}
                        </span>
                      )}
                    </div>

                    {meta.flagship_species && meta.flagship_species.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Flagship Species & IUCN Status
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.flagship_species.map((sp) => (
                            <span
                              key={`${sp.name}-${sp.iucn}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2 py-1 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#F3EFE6]"
                            >
                              <span>{sp.name}</span>
                              <span
                                className={`rounded border px-1 py-0.2 font-mono text-[9px] font-extrabold ${getIucnBadgeClass(
                                  sp.iucn
                                )}`}
                              >
                                {sp.iucn}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {meta.rivers_passing && meta.rivers_passing.length > 0 && (
                      <div>
                        <div className="mb-1.5 flex items-center gap-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          <Waves className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                          Rivers Passing Through
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.rivers_passing.map((r) => (
                            <span
                              key={r}
                              className="rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* 2. HISTORY & ART/CULTURE CARD */}
              {location.subject_pillar === 'history_culture' &&
                (location.era_or_period ||
                  meta.dynasty_or_ruler ||
                  meta.architectural_style ||
                  meta.associated_river ||
                  (meta.key_findings && meta.key_findings.length > 0)) && (
                  <div className="space-y-3 rounded-xl border border-amber-700/25 bg-amber-700/[0.06] p-3.5 dark:border-amber-400/25 dark:bg-amber-500/[0.08]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        <Landmark className="h-3.5 w-3.5" />
                        {location.era_or_period ??
                          (isHi ? 'ऐतिहासिक धरोहर' : 'Historical & Cultural Dossier')}
                      </span>
                      {meta.unesco_year && (
                        <span className="rounded bg-violet-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-violet-700 dark:bg-violet-400/20 dark:text-violet-300">
                          UNESCO {meta.unesco_year}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {meta.dynasty_or_ruler && (
                        <span className="rounded-md border border-amber-700/30 bg-[#FBF8F1] px-2 py-0.5 text-[11px] font-semibold text-[#1A1815] dark:border-amber-400/30 dark:bg-[#141311] dark:text-[#F3EFE6]">
                          Dynasty: {meta.dynasty_or_ruler}
                        </span>
                      )}
                      {meta.architectural_style && (
                        <span className="rounded-md border border-violet-600/30 bg-violet-600/10 px-2 py-0.5 text-[11px] font-semibold text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/15 dark:text-violet-300">
                          {meta.architectural_style}
                        </span>
                      )}
                      {meta.associated_river && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300">
                          <Waves className="h-3 w-3" />
                          {meta.associated_river}
                        </span>
                      )}
                    </div>

                    {meta.key_findings && meta.key_findings.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Archaeological Findings / Cultural Significance
                        </div>
                        <ul className="space-y-1.5">
                          {meta.key_findings.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[#1A1815] dark:text-[#E5DFD3]"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

              {/* 3. GEOGRAPHY CARD (Rivers Flow / Tributaries / Ranges / Lakes / Straits) */}
              {location.subject_pillar === 'geography' &&
                (meta.origin ||
                  meta.mouth ||
                  meta.highest_peak ||
                  meta.lake_type ||
                  meta.salinity ||
                  (meta.left_tributaries && meta.left_tributaries.length > 0) ||
                  (meta.right_tributaries && meta.right_tributaries.length > 0) ||
                  (meta.bordering && meta.bordering.length > 0)) && (
                  <div className="space-y-3 rounded-xl border border-sky-700/25 bg-sky-700/[0.06] p-3.5 dark:border-sky-400/25 dark:bg-sky-500/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                        {location.sub_category === 'rivers' ? (
                          <Waves className="h-3.5 w-3.5" />
                        ) : (
                          <Mountain className="h-3.5 w-3.5" />
                        )}
                        {location.sub_category === 'rivers'
                          ? isHi
                            ? 'नदी प्रवाह एवं सहायक नदियाँ'
                            : 'River Course & Tributaries'
                          : isHi
                            ? 'भौगोलिक प्रोफ़ाइल'
                            : 'Geographic Profile'}
                      </span>
                      {meta.length_km && (
                        <span className="rounded bg-sky-600/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800 dark:bg-sky-400/15 dark:text-sky-200">
                          ~{meta.length_km.toLocaleString()} km
                        </span>
                      )}
                    </div>

                    {/* Origin -> Mouth Flow Pill */}
                    {(meta.origin || meta.mouth) && (
                      <div className="flex flex-col gap-1.5 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] p-2.5 text-[11px] dark:border-[#2E2A24] dark:bg-[#141311]">
                        {meta.origin && (
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                              Origin
                            </span>
                            <span className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                              {meta.origin}
                            </span>
                          </div>
                        )}
                        {meta.origin && meta.mouth && (
                          <div className="pl-3 text-[#5C564C] dark:text-[#A39B8E]">
                            <ArrowRight className="h-3 w-3 rotate-90" />
                          </div>
                        )}
                        {meta.mouth && (
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 rounded bg-sky-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-sky-700 dark:bg-sky-400/20 dark:text-sky-300">
                              Mouth
                            </span>
                            <span className="font-medium text-[#1A1815] dark:text-[#F3EFE6]">
                              {meta.mouth}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Left vs Right Bank Tributaries */}
                    {((meta.left_tributaries && meta.left_tributaries.length > 0) ||
                      (meta.right_tributaries &&
                        meta.right_tributaries.length > 0)) && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {meta.left_tributaries &&
                          meta.left_tributaries.length > 0 && (
                            <div className="rounded-lg border border-[#DED5C3]/80 bg-[#FBF8F1] p-2 dark:border-[#2E2A24] dark:bg-[#141311]">
                              <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                                Left Bank
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {meta.left_tributaries.map((t) => (
                                  <span
                                    key={t}
                                    className="rounded bg-sky-600/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-900 dark:bg-sky-400/15 dark:text-sky-200"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        {meta.right_tributaries &&
                          meta.right_tributaries.length > 0 && (
                            <div className="rounded-lg border border-[#DED5C3]/80 bg-[#FBF8F1] p-2 dark:border-[#2E2A24] dark:bg-[#141311]">
                              <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                                Right Bank
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {meta.right_tributaries.map((t) => (
                                  <span
                                    key={t}
                                    className="rounded bg-teal-600/10 px-1.5 py-0.5 text-[10px] font-medium text-teal-900 dark:bg-teal-400/15 dark:text-teal-200"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    )}

                    {/* Lake Type & Salinity Pills */}
                    {(meta.lake_type || meta.salinity) && (
                      <div className="flex flex-wrap gap-1.5">
                        {meta.lake_type && (
                          <span className="rounded-md border border-cyan-600/30 bg-cyan-600/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300">
                            {meta.lake_type}
                          </span>
                        )}
                        {meta.salinity && (
                          <span className="rounded-md border border-sky-600/30 bg-sky-600/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300">
                            {meta.salinity}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Highest Peak */}
                    {meta.highest_peak && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#DED5C3] bg-[#FBF8F1] px-2.5 py-2 text-[11px] dark:border-[#2E2A24] dark:bg-[#141311]">
                        <span className="font-mono text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                          Peak
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.highest_peak}
                        </span>
                      </div>
                    )}

                    {/* Bordering / Connected Regions */}
                    {meta.bordering && meta.bordering.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                          Bordering / Key Links
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {meta.bordering.map((b) => (
                            <span
                              key={b}
                              className="rounded-md border border-[#DED5C3] bg-[#FBF8F1] px-2 py-0.5 text-[11px] font-medium text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* 4. PLACES IN NEWS (CURRENT AFFAIRS) CARD */}
              {location.subject_pillar === 'current_affairs' &&
                (meta.why_in_news || meta.strategic_significance) && (
                  <div className="space-y-2.5 rounded-xl border border-rose-600/30 bg-rose-600/[0.07] p-3.5 dark:border-rose-400/35 dark:bg-rose-500/[0.1]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        <Newspaper className="h-3.5 w-3.5" />
                        Why in News ({meta.year_tag ?? '2025–26'})
                      </span>
                    </div>
                    {meta.why_in_news && (
                      <p className="text-xs font-medium leading-relaxed text-[#1A1815] dark:text-[#F3EFE6]">
                        {meta.why_in_news}
                      </p>
                    )}
                    {meta.strategic_significance && (
                      <div className="rounded-lg border border-rose-600/20 bg-[#FBF8F1]/85 p-2.5 text-[11px] leading-relaxed text-[#5C564C] dark:border-rose-400/20 dark:bg-[#141311]/85 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                          Strategic Significance:{' '}
                        </span>
                        {meta.strategic_significance}
                      </div>
                    )}
                  </div>
                )}
            </>
          )}

          {/* High-Yield Quick Facts */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
              <BookOpen className="h-3.5 w-3.5 text-[#14532D] dark:text-[#34A876]" />
              {isHi ? 'हाई-यील्ड परीक्षा तथ्य' : 'High-Yield Exam Quick Facts'}
            </div>

            {isLocked ? (
              <div className="space-y-2.5">
                {facts[0] && (
                  <div className="rounded-xl border border-[#DED5C3] bg-[#F6F1E7] p-3 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3]">
                    {facts[0]}
                  </div>
                )}
                <div className="rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.07] p-3.5 dark:border-[#D99B43]/35 dark:bg-[#D99B43]/10">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                    <Lock className="h-3.5 w-3.5 text-[#B45309] dark:text-[#D99B43]" />
                    {isHi
                      ? 'पूर्ण UPSC एटलस अनलॉक करें'
                      : 'Unlock Full Multi-Subject UPSC Atlas'}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5C564C] dark:text-[#C5BEB2]">
                    {isHi
                      ? `इस स्थान के सभी ${facts.length} तथ्य, संरचित परीक्षा कार्ड और ${totalLinked} संबद्ध PYQ/मॉक प्रश्न Pro पास के साथ अनलॉक करें।`
                      : `Unlock structured exam cards, all ${facts.length} high-yield facts, ${totalLinked} linked PYQ/Mock drill${totalLinked === 1 ? '' : 's'}, and Active Recall Pin-Drop Quiz mode.`}
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {facts.map((fact, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 rounded-xl border border-[#DED5C3]/80 bg-[#F6F1E7] p-2.5 text-xs leading-relaxed text-[#1A1815] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] ${langFont}`}
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#14532D]/12 font-mono text-[10px] font-bold text-[#14532D] dark:bg-[#34A876]/18 dark:text-[#6EE7B7]">
                      {idx + 1}
                    </span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* Action Footer: Focus on Map + Solve Linked PYQs & Mocks        */}
        {/* ============================================================== */}
        <div className="flex flex-col gap-2 border-t border-[#DED5C3] p-3.5 dark:border-[#2E2A24]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFocusOnMap(location)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DED5C3] bg-[#F6F1E7] px-3 py-2.5 text-xs font-semibold text-[#1A1815] transition hover:border-[#14532D]/40 hover:text-[#14532D] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#E5DFD3] dark:hover:border-[#34A876]/50 dark:hover:text-[#6EE7B7]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{isHi ? 'मैप पर फ़ोकस' : 'Focus on Map'}</span>
            </button>

            {isLocked ? (
              <button
                type="button"
                onClick={() => onRequestUpgrade?.(location)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] dark:bg-[#34A876] dark:text-[#141311]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="truncate">
                  {isHi
                    ? `अनलॉक करें (${totalLinked} प्रश्न)`
                    : `Unlock (${totalLinked} Qs)`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={location.linked_questions.length === 0}
                onClick={() => onLaunchQuestions(location)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2.5 text-xs font-semibold text-[#FBF8F1] shadow-sm transition hover:bg-[#114526] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#34A876] dark:text-[#141311] dark:hover:bg-[#2E996B]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="truncate">
                  {location.linked_questions.length > 0
                    ? isHi
                      ? `PYQs व मॉक्स (${location.linked_questions.length})`
                      : `Solve Linked PYQs & Mocks (${location.linked_questions.length})`
                    : isHi
                      ? 'जल्द ही प्रश्न जुड़ेंगे'
                      : 'Questions Coming Soon'}
                </span>
              </button>
            )}
          </div>
          {meta.video_youtube_id && (
            <div className="flex items-center justify-between rounded-lg border border-[#DED5C3]/80 bg-[#F6F1E7] px-2.5 py-1.5 font-mono text-[10px] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]">
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3 w-3" />
                Video Explainer Linked
              </span>
              <span>#{meta.video_youtube_id}</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
