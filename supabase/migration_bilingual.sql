-- ============================================================================
-- Bilingual Support Migration (English + Hindi / EN | हिंदी)
-- Adds nullable Hindi fields to `questions` and `preferred_language` to `profiles`
-- ============================================================================

-- 1. Add nullable Hindi translation columns to public.questions
alter table public.questions
  add column if not exists question_text_hi text null,
  add column if not exists statements_hi jsonb null,
  add column if not exists options_hi jsonb null,
  add column if not exists explanation_hi text null,
  add column if not exists trap_keywords_hi text[] null;

comment on column public.questions.question_text_hi is
  'UPSC-standard Hindi translation of question_text (nullable; falls back to English)';
comment on column public.questions.statements_hi is
  'Hindi translation of statements JSONB array [{id, text, is_correct}]';
comment on column public.questions.options_hi is
  'Hindi translation of options JSONB array [{key, text}]';
comment on column public.questions.explanation_hi is
  'Hindi translation of the detailed explanation';
comment on column public.questions.trap_keywords_hi is
  'Hindi trap phrases highlighted during post-test review';

-- 2. Add preferred_language ('en' | 'hi', default 'en') to public.profiles
alter table public.profiles
  add column if not exists preferred_language text not null default 'en'
    check (preferred_language in ('en', 'hi'));

comment on column public.profiles.preferred_language is
  'User UI and default question language preference: en (English) or hi (Hindi)';

-- Ensure authenticated users can update their own preferred_language
grant update (preferred_language) on public.profiles to authenticated;
