import type { Question } from '@/types/diagnostic';

export type PriorityTier = 'high' | 'medium' | 'low';

export type QuestionFormat =
  | 'standard'
  | 'how_many_pairs'
  | 'statement_assertion'
  | 'chronology_order'
  | 'mapping';

export type PracticeSource = 'PYQ' | 'MOCK';

export type PracticeModeFilter = 'PYQ' | 'MOCK' | 'MIXED';

export type ExploreModeTab = 'PYQ' | 'MOCK';

export type YearFilterValue = 'ALL' | 'PRE_2020' | number;

export interface SubjectRow {
  id: string;
  name: string;
  name_hi?: string | null;
  slug: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface ThemeRow {
  id: string;
  subject_id: string;
  name: string;
  name_hi?: string | null;
  slug: string;
  sort_order: number;
  created_at?: string;
}

export interface MicroThemeRow {
  id: string;
  theme_id: string;
  name: string;
  name_hi?: string | null;
  slug: string;
  priority_tier: PriorityTier;
  sort_order: number;
  short_note?: string | null;
  short_note_hi?: string | null;
  is_free_sample: boolean;
  created_at?: string;
}

/**
 * Flat row returned directly by `public.get_syllabus_trends()` RPC.
 */
export interface SyllabusTrendRpcRow {
  subject_id: string;
  subject_name: string;
  subject_name_hi: string | null;
  subject_slug: string;
  subject_icon: string;
  subject_sort_order: number;
  theme_id: string;
  theme_name: string;
  theme_name_hi: string | null;
  theme_slug: string;
  theme_sort_order: number;
  micro_theme_id: string;
  micro_theme_name: string;
  micro_theme_name_hi: string | null;
  micro_theme_slug: string;
  priority_tier: PriorityTier;
  micro_theme_sort_order: number;
  short_note: string | null;
  short_note_hi: string | null;
  is_free_sample: boolean;
  total_pyqs: number;
  total_mocks: number;
  year_counts: Record<string, number>;
  recent_5yr_active_years: number;
  hot_score: number;
  trend_badge: string | null;
  attempted_count: number;
  correct_count: number;
  wrong_count: number;
  accuracy_pct: number | null;
  negative_bleed_marks: number;
  weak_flag: boolean;
}

export interface MicroThemeNode {
  id: string;
  theme_id: string;
  subject_id: string;
  subject_name: string;
  theme_name: string;
  name: string;
  name_hi: string | null;
  slug: string;
  priority_tier: PriorityTier;
  sort_order: number;
  short_note: string | null;
  short_note_hi: string | null;
  is_free_sample: boolean;
  total_pyqs: number;
  total_mocks: number;
  year_counts: Record<string, number>;
  recent_5yr_active_years: number;
  hot_score: number;
  trend_badge: string | null;
  attempted_count: number;
  correct_count: number;
  wrong_count: number;
  accuracy_pct: number | null;
  negative_bleed_marks: number;
  weak_flag: boolean;
}

export interface ThemeNode {
  id: string;
  subject_id: string;
  name: string;
  name_hi: string | null;
  slug: string;
  sort_order: number;
  total_pyqs: number;
  total_mocks: number;
  year_counts: Record<string, number>;
  attempted_count: number;
  correct_count: number;
  accuracy_pct: number | null;
  micro_themes: MicroThemeNode[];
}

export interface SubjectNode {
  id: string;
  name: string;
  name_hi: string | null;
  slug: string;
  icon: string;
  sort_order: number;
  total_pyqs: number;
  total_mocks: number;
  total_questions: number;
  attempted_count: number;
  correct_count: number;
  mastery_pct: number;
  year_counts: Record<string, number>;
  themes: ThemeNode[];
}

export interface ExplorePracticeSessionSpec {
  id: string;
  title: string;
  title_hi?: string | null;
  source: 'MICRO_THEME' | 'MAPPING';
  microThemeId?: string | null;
  microThemeName?: string | null;
  subjectName?: string | null;
  themeId?: string | null;
  themeName?: string | null;
  modeFilter?: PracticeModeFilter;
  yearFilter?: YearFilterValue;
  questions: Question[];
  isFreeSample?: boolean;
}
