import gs1FullTaxRaw from '@/data/seeds/gs1-full-taxonomy.json';
import politySeedRaw from '@/data/seeds/polity-taxonomy.json';
import indiaEnvDeepMapSeedRaw from '@/data/seeds/mapping/india-environment-deep-mapping.json';
import indiaEnvMapSeedRaw from '@/data/seeds/mapping/india-environment-mapping.json';
import indiaGeoMapSeedRaw from '@/data/seeds/mapping/india-geography-mapping.json';
import indiaHistDeepMapSeedRaw from '@/data/seeds/mapping/india-history-deep-mapping.json';
import indiaHistMapSeedRaw from '@/data/seeds/mapping/india-history-culture-mapping.json';
import indiaHumanEconMapSeedRaw from '@/data/seeds/mapping/india-human-economic-mapping.json';
import indiaMtnDeepMapSeedRaw from '@/data/seeds/mapping/india-mountains-hills-peaks-deep-mapping.json';
import indiaRiversDeepMapSeedRaw from '@/data/seeds/mapping/india-rivers-tributaries-deep-mapping.json';
import placesInNews2026MapSeedRaw from '@/data/seeds/mapping/places-in-news-2025-26-mapping.json';
import worldCaMapSeedRaw from '@/data/seeds/mapping/world-and-ca-mapping.json';
import worldGeoDeepMapSeedRaw from '@/data/seeds/mapping/world-geography-deep-mapping.json';
import worldMtnDeepMapSeedRaw from '@/data/seeds/mapping/world-mountains-peaks-deep-mapping.json';
import { getAllAttemptsWithTelemetry } from '@/lib/attemptStore';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import type {
  MappingSeedFile,
  TaxonomySeedFile,
} from '@/lib/seedSchemas';
import type { Question } from '@/types/diagnostic';
import type {
  MicroThemeNode,
  PracticeModeFilter,
  SubjectNode,
  SyllabusTrendRpcRow,
  ThemeNode,
  YearFilterValue,
} from '@/types/explore';

const gs1FullTax = gs1FullTaxRaw as unknown as TaxonomySeedFile;
const politySeed = politySeedRaw as unknown as TaxonomySeedFile;
const LOCAL_MAPPING_PACKS: MappingSeedFile[] = [
  indiaGeoMapSeedRaw as unknown as MappingSeedFile,
  indiaRiversDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaMtnDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaHumanEconMapSeedRaw as unknown as MappingSeedFile,
  indiaEnvMapSeedRaw as unknown as MappingSeedFile,
  indiaEnvDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaHistMapSeedRaw as unknown as MappingSeedFile,
  indiaHistDeepMapSeedRaw as unknown as MappingSeedFile,
  worldCaMapSeedRaw as unknown as MappingSeedFile,
  worldGeoDeepMapSeedRaw as unknown as MappingSeedFile,
  worldMtnDeepMapSeedRaw as unknown as MappingSeedFile,
  placesInNews2026MapSeedRaw as unknown as MappingSeedFile,
];

const SEED_CREATED_AT = '2026-01-15T06:00:00.000Z';

export const HEATMAP_YEARS = [
  2020, 2021, 2022, 2023, 2024, 2025,
] as const;

export const RECENT_PYQ_MIN_YEAR = 2020;

// ============================================================================
// Local Deterministic Fallback Builders (Powering Local Demo & Pre-Seed Mode)
// ============================================================================

function localSubjectId(slug: string): string {
  return `local-subj:${slug}`;
}

function localThemeId(subjectSlug: string, themeSlug: string): string {
  return `local-theme:${subjectSlug}:${themeSlug}`;
}

function localMicroThemeId(
  subjectSlug: string,
  themeSlug: string,
  mtSlug: string
): string {
  return `local-mt:${subjectSlug}:${themeSlug}:${mtSlug}`;
}

function localQuestionId(slug: string): string {
  return `local-q:${slug}`;
}

function localMapLocId(slug: string): string {
  return `local-loc:${slug}`;
}

let cachedLocalTaxonomyQuestions: Question[] | null = null;
let cachedLocalMapQuestions: Question[] | null = null;

export function getLocalTaxonomyQuestions(): Question[] {
  if (cachedLocalTaxonomyQuestions) return cachedLocalTaxonomyQuestions;

  const subjectNameBySlug = new Map<string, string>();
  const themeNameByKey = new Map<string, string>();
  for (const s of politySeed.subjects) {
    subjectNameBySlug.set(s.slug, s.name);
    for (const t of s.themes) {
      themeNameByKey.set(`${s.slug}/${t.slug}`, t.name);
    }
  }

  cachedLocalTaxonomyQuestions = politySeed.questions.map((q) => ({
    id: localQuestionId(q.slug),
    slug: q.slug,
    paper_type: q.paper_type ?? 'GS_1',
    source_type: q.source_type,
    practice_source: q.source_type === 'PYQ_15YR' ? 'PYQ' : 'MOCK',
    exam_source: q.exam_source ?? 'CSE',
    parent_pyq_id: null,
    year: q.exam_year ?? null,
    exam_year: q.exam_year ?? null,
    subject: subjectNameBySlug.get(q.subject_slug) ?? 'Indian Polity',
    subject_id: localSubjectId(q.subject_slug),
    theme_id: localThemeId(q.subject_slug, q.theme_slug),
    micro_theme_id: localMicroThemeId(
      q.subject_slug,
      q.theme_slug,
      q.micro_theme_slug
    ),
    question_format: q.question_format ?? 'standard',
    map_location_id: null,
    module_name:
      themeNameByKey.get(`${q.subject_slug}/${q.theme_slug}`) ?? 'Polity',
    topic: q.topic,
    concept_cluster: q.concept_cluster,
    peripheral_angles: [],
    csat_category: null,
    question_text: q.question_text,
    question_text_hi: q.question_text_hi ?? null,
    statements: q.statements ?? [],
    statements_hi: q.statements_hi ?? null,
    options: q.options,
    options_hi: q.options_hi ?? null,
    correct_option: q.correct_option,
    explanation: q.explanation,
    explanation_hi: q.explanation_hi ?? null,
    step_by_step_logic: q.step_by_step_logic ?? [],
    step_by_step_logic_hi: q.step_by_step_logic_hi ?? null,
    selection_tier: q.selection_tier,
    trap_keywords: q.trap_keywords ?? [],
    trap_keywords_hi: q.trap_keywords_hi ?? null,
    signal_tags: q.signal_tags ?? [],
    peer_accuracy: q.peer_accuracy ?? 55,
    created_at: SEED_CREATED_AT,
  }));

  return cachedLocalTaxonomyQuestions;
}

export function getLocalMappingQuestions(): Question[] {
  if (cachedLocalMapQuestions) return cachedLocalMapQuestions;

  const allSeeds = LOCAL_MAPPING_PACKS.flatMap((pack) => pack.questions);
  cachedLocalMapQuestions = allSeeds.map((q) => ({
    id: localQuestionId(q.slug),
    slug: q.slug,
    paper_type: q.paper_type ?? 'GS_1',
    source_type: q.source_type,
    practice_source: q.source_type === 'PYQ_15YR' ? 'PYQ' : 'MOCK',
    exam_source: q.exam_source ?? 'CSE',
    parent_pyq_id: null,
    year: q.exam_year ?? null,
    exam_year: q.exam_year ?? null,
    subject: q.subject ?? 'Geography',
    subject_id: null,
    theme_id: null,
    micro_theme_id: null,
    question_format: q.question_format ?? 'mapping',
    map_location_id: q.location_slugs[0]
      ? localMapLocId(q.location_slugs[0])
      : null,
    module_name: q.module_name ?? 'Interactive Mapping',
    topic: q.topic,
    concept_cluster: q.concept_cluster,
    peripheral_angles: [],
    csat_category: null,
    question_text: q.question_text,
    question_text_hi: q.question_text_hi ?? null,
    statements: q.statements ?? [],
    statements_hi: q.statements_hi ?? null,
    options: q.options,
    options_hi: q.options_hi ?? null,
    correct_option: q.correct_option,
    explanation: q.explanation,
    explanation_hi: q.explanation_hi ?? null,
    step_by_step_logic: q.step_by_step_logic ?? [],
    step_by_step_logic_hi: q.step_by_step_logic_hi ?? null,
    selection_tier: q.selection_tier,
    trap_keywords: q.trap_keywords ?? [],
    trap_keywords_hi: q.trap_keywords_hi ?? null,
    signal_tags: q.signal_tags ?? [],
    peer_accuracy: q.peer_accuracy ?? 55,
    created_at: SEED_CREATED_AT,
  }));

  return cachedLocalMapQuestions;
}

export function getAllLocalPracticeQuestions(): Question[] {
  return [...getLocalTaxonomyQuestions(), ...getLocalMappingQuestions()];
}

export function getLocalMicroThemeLabelMap(): Record<
  string,
  { name: string; name_hi: string | null; subject: string; theme: string }
> {
  const map: Record<
    string,
    { name: string; name_hi: string | null; subject: string; theme: string }
  > = {};
  for (const s of gs1FullTax.subjects) {
    for (const t of s.themes) {
      for (const mt of t.micro_themes) {
        map[localMicroThemeId(s.slug, t.slug, mt.slug)] = {
          name: mt.name,
          name_hi: mt.name_hi ?? null,
          subject: s.name,
          theme: t.name,
        };
      }
    }
  }
  return map;
}

// ============================================================================
// Tree Assembly from Flat RPC Rows
// ============================================================================

function mergeYearCounts(
  target: Record<string, number>,
  source: Record<string, number>
): void {
  for (const [yr, cnt] of Object.entries(source)) {
    const num = Number(cnt) || 0;
    if (num > 0) {
      target[yr] = (target[yr] ?? 0) + num;
    }
  }
}

export function buildSubjectTreeFromRows(
  rows: SyllabusTrendRpcRow[]
): SubjectNode[] {
  const subjectMap = new Map<string, SubjectNode>();
  const themeMap = new Map<string, ThemeNode>();

  for (const r of rows) {
    let subject = subjectMap.get(r.subject_id);
    if (!subject) {
      subject = {
        id: r.subject_id,
        name: r.subject_name,
        name_hi: r.subject_name_hi,
        slug: r.subject_slug,
        icon: r.subject_icon,
        sort_order: r.subject_sort_order,
        total_pyqs: 0,
        total_mocks: 0,
        total_questions: 0,
        attempted_count: 0,
        correct_count: 0,
        mastery_pct: 0,
        year_counts: {},
        themes: [],
      };
      subjectMap.set(r.subject_id, subject);
    }

    let theme = themeMap.get(r.theme_id);
    if (!theme) {
      theme = {
        id: r.theme_id,
        subject_id: r.subject_id,
        name: r.theme_name,
        name_hi: r.theme_name_hi,
        slug: r.theme_slug,
        sort_order: r.theme_sort_order,
        total_pyqs: 0,
        total_mocks: 0,
        year_counts: {},
        attempted_count: 0,
        correct_count: 0,
        accuracy_pct: null,
        micro_themes: [],
      };
      themeMap.set(r.theme_id, theme);
      subject.themes.push(theme);
    }

    const yearCounts: Record<string, number> =
      r.year_counts && typeof r.year_counts === 'object' ? r.year_counts : {};

    const mt: MicroThemeNode = {
      id: r.micro_theme_id,
      theme_id: r.theme_id,
      subject_id: r.subject_id,
      subject_name: r.subject_name,
      theme_name: r.theme_name,
      name: r.micro_theme_name,
      name_hi: r.micro_theme_name_hi,
      slug: r.micro_theme_slug,
      priority_tier: r.priority_tier,
      sort_order: r.micro_theme_sort_order,
      short_note: r.short_note,
      short_note_hi: r.short_note_hi,
      is_free_sample: Boolean(r.is_free_sample),
      total_pyqs: Number(r.total_pyqs) || 0,
      total_mocks: Number(r.total_mocks) || 0,
      year_counts: yearCounts,
      recent_5yr_active_years: Number(r.recent_5yr_active_years) || 0,
      hot_score: Number(r.hot_score) || 0,
      trend_badge: r.trend_badge ?? null,
      attempted_count: Number(r.attempted_count) || 0,
      correct_count: Number(r.correct_count) || 0,
      wrong_count: Number(r.wrong_count) || 0,
      accuracy_pct:
        typeof r.accuracy_pct === 'number' ? Number(r.accuracy_pct) : null,
      negative_bleed_marks: Number(r.negative_bleed_marks) || 0,
      weak_flag: Boolean(r.weak_flag),
    };

    theme.micro_themes.push(mt);
    theme.total_pyqs += mt.total_pyqs;
    theme.total_mocks += mt.total_mocks;
    theme.attempted_count += mt.attempted_count;
    theme.correct_count += mt.correct_count;
    mergeYearCounts(theme.year_counts, yearCounts);

    subject.total_pyqs += mt.total_pyqs;
    subject.total_mocks += mt.total_mocks;
    subject.attempted_count += mt.attempted_count;
    subject.correct_count += mt.correct_count;
    mergeYearCounts(subject.year_counts, yearCounts);
  }

  const subjects = Array.from(subjectMap.values()).sort(
    (a, b) => a.sort_order - b.sort_order
  );

  for (const subject of subjects) {
    subject.total_questions = subject.total_pyqs + subject.total_mocks;
    subject.mastery_pct =
      subject.total_questions > 0
        ? Math.min(
            100,
            Math.round((subject.correct_count / subject.total_questions) * 100)
          )
        : 0;
    subject.themes.sort((a, b) => a.sort_order - b.sort_order);
    for (const theme of subject.themes) {
      theme.micro_themes.sort((a, b) => a.sort_order - b.sort_order);
      theme.accuracy_pct =
        theme.attempted_count > 0
          ? Math.round((theme.correct_count / theme.attempted_count) * 1000) /
            10
          : null;
    }
  }

  return subjects;
}

async function buildLocalFallbackTrendRows(): Promise<SyllabusTrendRpcRow[]> {
  const localQuestions = getLocalTaxonomyQuestions();

  // Compute user's latest per-question result from local attempts for live mastery feedback
  const latestByQId = new Map<string, { isCorrect: boolean }>();
  try {
    const { attempts, telemetryByAttemptId } =
      await getAllAttemptsWithTelemetry();
    const sorted = [...attempts].sort((a, b) =>
      (b.submitted_at ?? b.started_at).localeCompare(
        a.submitted_at ?? a.started_at
      )
    );
    for (const att of sorted) {
      const rows = telemetryByAttemptId[att.id] ?? [];
      for (const row of rows) {
        if (row.selected_option === null || latestByQId.has(row.question_id)) {
          continue;
        }
        latestByQId.set(row.question_id, { isCorrect: row.is_correct === true });
      }
    }
  } catch {
    // Ignore local storage errors during SSR
  }

  const rows: SyllabusTrendRpcRow[] = [];

  for (const s of gs1FullTax.subjects) {
    const sId = localSubjectId(s.slug);
    for (const t of s.themes) {
      const tId = localThemeId(s.slug, t.slug);
      for (const mt of t.micro_themes) {
        const mtId = localMicroThemeId(s.slug, t.slug, mt.slug);
        const mtQuestions = localQuestions.filter(
          (q) => q.micro_theme_id === mtId
        );

        let totalPyqs = 0;
        let totalMocks = 0;
        const yearCounts: Record<string, number> = {};
        const recentYearsSet = new Set<number>();
        let recentPyqs = 0;

        let attempted = 0;
        let correct = 0;
        let wrong = 0;

        for (const q of mtQuestions) {
          if (q.source_type === 'PYQ_15YR') {
            totalPyqs += 1;
            const yr = q.exam_year ?? q.year;
            if (yr) {
              yearCounts[String(yr)] = (yearCounts[String(yr)] ?? 0) + 1;
              if (yr >= 2021 && yr <= 2025) {
                recentYearsSet.add(yr);
                recentPyqs += 1;
              }
            }
          } else {
            totalMocks += 1;
          }

          const latest = latestByQId.get(q.id);
          if (latest) {
            attempted += 1;
            if (latest.isCorrect) correct += 1;
            else wrong += 1;
          }
        }

        const recent5yrActive = recentYearsSet.size;
        const hotScore = recent5yrActive * 20 + recentPyqs * 10 + totalPyqs * 5;
        let trendBadge: string | null = null;
        if (recent5yrActive >= 3) {
          trendBadge = `Asked in ${recent5yrActive} of last 5 years`;
        } else if (totalPyqs >= 3) {
          trendBadge = `High-Yield (${totalPyqs} PYQs)`;
        } else if (recent5yrActive === 2) {
          trendBadge = 'Recurring Recently';
        }

        const accuracyPct =
          attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : null;
        const bleed = Math.round(wrong * 0.66 * 100) / 100;
        const weakFlag =
          attempted >= 2 && ((accuracyPct !== null && accuracyPct < 60) || bleed >= 1.32);

        rows.push({
          subject_id: sId,
          subject_name: s.name,
          subject_name_hi: s.name_hi ?? null,
          subject_slug: s.slug,
          subject_icon: s.icon,
          subject_sort_order: s.sort_order,
          theme_id: tId,
          theme_name: t.name,
          theme_name_hi: t.name_hi ?? null,
          theme_slug: t.slug,
          theme_sort_order: t.sort_order,
          micro_theme_id: mtId,
          micro_theme_name: mt.name,
          micro_theme_name_hi: mt.name_hi ?? null,
          micro_theme_slug: mt.slug,
          priority_tier: mt.priority_tier,
          micro_theme_sort_order: mt.sort_order,
          short_note: mt.short_note ?? null,
          short_note_hi: mt.short_note_hi ?? null,
          is_free_sample: mt.is_free_sample,
          total_pyqs: totalPyqs,
          total_mocks: totalMocks,
          year_counts: yearCounts,
          recent_5yr_active_years: recent5yrActive,
          hot_score: hotScore,
          trend_badge: trendBadge,
          attempted_count: attempted,
          correct_count: correct,
          wrong_count: wrong,
          accuracy_pct: accuracyPct,
          negative_bleed_marks: bleed,
          weak_flag: weakFlag,
        });
      }
    }
  }

  return rows;
}

// ============================================================================
// Public Data Fetchers (Supabase-First + Local Seed Fallback)
// ============================================================================

export async function fetchSyllabusTrends(): Promise<{
  subjects: SubjectNode[];
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const { data, error } = await client.rpc('get_syllabus_trends');
      if (!error && Array.isArray(data) && data.length > 0) {
        return {
          subjects: buildSubjectTreeFromRows(data as SyllabusTrendRpcRow[]),
          source: 'supabase',
        };
      }
    } catch {
      // Gracefully fall back to local seed pack
    }
  }

  const localRows = await buildLocalFallbackTrendRows();
  return {
    subjects: buildSubjectTreeFromRows(localRows),
    source: 'local',
  };
}

function matchesYearFilter(
  q: { exam_year?: number | null; year?: number | null },
  yearFilter?: YearFilterValue
): boolean {
  if (!yearFilter || yearFilter === 'ALL') return true;
  const yr = q.exam_year ?? q.year ?? null;
  if (yr === null) return false;
  if (yearFilter === 'PRE_2020') return yr < RECENT_PYQ_MIN_YEAR;
  return yr === yearFilter;
}

export function getCountForYearFilter(
  yearCounts: Record<string, number>,
  totalPyqs: number,
  yearFilter: YearFilterValue
): number {
  if (yearFilter === 'ALL') return totalPyqs;
  if (yearFilter === 'PRE_2020') {
    let sum = 0;
    for (const [yrStr, cnt] of Object.entries(yearCounts)) {
      const yr = Number(yrStr);
      if (Number.isFinite(yr) && yr < RECENT_PYQ_MIN_YEAR) {
        sum += Number(cnt) || 0;
      }
    }
    return sum;
  }
  return Number(yearCounts[String(yearFilter)] ?? 0);
}

export async function fetchMicroThemeQuestions(
  microThemeId: string,
  modeFilter: PracticeModeFilter,
  yearFilter: YearFilterValue = 'ALL'
): Promise<{
  questions: Question[];
  source: 'supabase' | 'local';
}> {
  const isLocalId = microThemeId.startsWith('local-mt:');

  if (!isLocalId) {
    const client = getSupabaseBrowserClient();
    if (client) {
      try {
        let query = client
          .from('questions')
          .select('*')
          .eq('micro_theme_id', microThemeId);

        if (modeFilter === 'PYQ') {
          query = query.eq('source_type', 'PYQ_15YR');
          if (yearFilter === 'PRE_2020') {
            query = query.or(
              `exam_year.lt.${RECENT_PYQ_MIN_YEAR},and(exam_year.is.null,year.lt.${RECENT_PYQ_MIN_YEAR})`
            );
          } else if (typeof yearFilter === 'number') {
            query = query.or(
              `exam_year.eq.${yearFilter},and(exam_year.is.null,year.eq.${yearFilter})`
            );
          }
        } else if (modeFilter === 'MOCK') {
          query = query.neq('source_type', 'PYQ_15YR');
        }

        const { data, error } = await query
          .order('exam_year', { ascending: false, nullsFirst: false })
          .limit(60);

        if (!error && Array.isArray(data)) {
          const sortedSupabase = [...(data as Question[])].sort(
            (a, b) => (b.exam_year ?? b.year ?? 0) - (a.exam_year ?? a.year ?? 0)
          );
          return {
            questions: sortedSupabase,
            source: 'supabase',
          };
        }
      } catch {
        // Fall through
      }
    }
  }

  const allLocal = getLocalTaxonomyQuestions().filter(
    (q) => q.micro_theme_id === microThemeId
  );

  const filtered =
    modeFilter === 'PYQ'
      ? allLocal.filter(
          (q) =>
            q.source_type === 'PYQ_15YR' && matchesYearFilter(q, yearFilter)
        )
      : modeFilter === 'MOCK'
        ? allLocal.filter((q) => q.source_type !== 'PYQ_15YR')
        : allLocal;

  const sorted = [...filtered]
    .sort((a, b) => (b.exam_year ?? b.year ?? 0) - (a.exam_year ?? a.year ?? 0))
    .slice(0, 60);

  return {
    questions: sorted,
    source: 'local',
  };
}

export async function fetchThemeQuestions(
  themeId: string,
  modeFilter: PracticeModeFilter,
  yearFilter: YearFilterValue = 'ALL'
): Promise<{
  questions: Question[];
  source: 'supabase' | 'local';
}> {
  const isLocalId = themeId.startsWith('local-theme:');

  if (!isLocalId) {
    const client = getSupabaseBrowserClient();
    if (client) {
      try {
        let query = client
          .from('questions')
          .select('*')
          .eq('theme_id', themeId);

        if (modeFilter === 'PYQ') {
          query = query.eq('source_type', 'PYQ_15YR');
          if (yearFilter === 'PRE_2020') {
            query = query.or(
              `exam_year.lt.${RECENT_PYQ_MIN_YEAR},and(exam_year.is.null,year.lt.${RECENT_PYQ_MIN_YEAR})`
            );
          } else if (typeof yearFilter === 'number') {
            query = query.or(
              `exam_year.eq.${yearFilter},and(exam_year.is.null,year.eq.${yearFilter})`
            );
          }
        } else if (modeFilter === 'MOCK') {
          query = query.neq('source_type', 'PYQ_15YR');
        }

        const { data, error } = await query
          .order('exam_year', { ascending: false, nullsFirst: false })
          .limit(100);

        if (!error && Array.isArray(data)) {
          const sortedSupabase = [...(data as Question[])].sort(
            (a, b) => (b.exam_year ?? b.year ?? 0) - (a.exam_year ?? a.year ?? 0)
          );
          return {
            questions: sortedSupabase,
            source: 'supabase',
          };
        }
      } catch {
        // Fall through
      }
    }
  }

  const allLocal = getLocalTaxonomyQuestions().filter(
    (q) => q.theme_id === themeId
  );

  const filtered =
    modeFilter === 'PYQ'
      ? allLocal.filter(
          (q) =>
            q.source_type === 'PYQ_15YR' && matchesYearFilter(q, yearFilter)
        )
      : modeFilter === 'MOCK'
        ? allLocal.filter((q) => q.source_type !== 'PYQ_15YR')
        : allLocal;

  const sorted = [...filtered]
    .sort((a, b) => (b.exam_year ?? b.year ?? 0) - (a.exam_year ?? a.year ?? 0))
    .slice(0, 100);

  return {
    questions: sorted,
    source: 'local',
  };
}
