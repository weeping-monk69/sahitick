-- ============================================================================
-- SahiTick Atlas v3 — Multi-Subject UPSC Interactive Atlas Extension
-- Covers: Geography, Environment & Ecology, History & Art/Culture, Places in News
-- Idempotent, Additive-Only PostgreSQL / Supabase Migration
-- Safe to run multiple times on production (`sahitick-prod`) with ZERO regressions.
-- ============================================================================

-- ============================================================================
-- 1. ADD MULTI-PILLAR ATLAS COLUMNS TO `public.map_locations`
-- ============================================================================

alter table public.map_locations
  add column if not exists subject_pillar text,
  add column if not exists sub_category text,
  add column if not exists state_or_country text,
  add column if not exists era_or_period text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 2. IDEMPOTENT BACKFILL FOR EXISTING v2 ROWS (ONLY WHERE NULL)
-- ============================================================================

update public.map_locations
set subject_pillar = case
  when category in (
    'national_parks',
    'ramsar_minerals',
    'tiger_reserves',
    'ramsar_biosphere'
  ) then 'environment'
  when category in (
    'ivc_prehistoric',
    'ashokan_buddhist_jain',
    'temples_unesco',
    'ancient_ports',
    'modern_history'
  ) then 'history_culture'
  when category in (
    'places_in_news',
    'places_in_news_india',
    'places_in_news_world'
  ) then 'current_affairs'
  else 'geography'
end
where subject_pillar is null;

update public.map_locations
set sub_category = case
  when category in ('straits_chokepoints', 'seas_borders') then 'straits_seas'
  when category = 'ramsar_minerals' then 'ramsar_biosphere'
  when category = 'places_in_news' and region = 'india' then 'places_in_news_india'
  when category = 'places_in_news' and region = 'world' then 'places_in_news_world'
  else category
end
where sub_category is null;

-- Enforce defaults and NOT NULL after safe backfill
alter table public.map_locations
  alter column subject_pillar set default 'geography',
  alter column subject_pillar set not null,
  alter column sub_category set default 'rivers',
  alter column sub_category set not null;

-- ============================================================================
-- 3. BACKWARDS-COMPATIBLE CHECK CONSTRAINTS
-- ============================================================================

-- Replace legacy `category` check constraint (regardless of auto-generated name)
-- so both v2 legacy values and v3 multi-pillar sub-categories are accepted.
do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'map_locations'
      and c.contype = 'c'
      and exists (
        select 1
        from unnest(c.conkey) as colnum
        join pg_attribute a on a.attrelid = t.oid and a.attnum = colnum
        where a.attname = 'category'
      )
  loop
    execute format('alter table public.map_locations drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.map_locations
  add constraint map_locations_category_check check (
    category in (
      -- Legacy v2 categories (kept for full backwards compatibility)
      'rivers',
      'mountains_passes',
      'national_parks',
      'ramsar_minerals',
      'straits_chokepoints',
      'seas_borders',
      'world_physical',
      'places_in_news',
      -- Atlas v3 multi-pillar categories / sub-categories
      'straits_seas',
      'tiger_reserves',
      'ramsar_biosphere',
      'ivc_prehistoric',
      'ashokan_buddhist_jain',
      'temples_unesco',
      'ancient_ports',
      'modern_history',
      'places_in_news_india',
      'places_in_news_world'
    )
  );

-- Pillar constraint
alter table public.map_locations
  drop constraint if exists map_locations_subject_pillar_check;

alter table public.map_locations
  add constraint map_locations_subject_pillar_check check (
    subject_pillar in (
      'geography',
      'environment',
      'history_culture',
      'current_affairs'
    )
  );

-- Sub-category constraint
alter table public.map_locations
  drop constraint if exists map_locations_sub_category_check;

alter table public.map_locations
  add constraint map_locations_sub_category_check check (
    sub_category in (
      -- Geography
      'rivers',
      'mountains_passes',
      'straits_seas',
      'world_physical',
      -- Environment & Ecology
      'tiger_reserves',
      'national_parks',
      'ramsar_biosphere',
      -- History & Art/Culture
      'ivc_prehistoric',
      'ashokan_buddhist_jain',
      'temples_unesco',
      'ancient_ports',
      'modern_history',
      -- Places in News (Current Affairs)
      'places_in_news_india',
      'places_in_news_world',
      -- Legacy aliases retained for backwards compatibility
      'straits_chokepoints',
      'seas_borders',
      'ramsar_minerals',
      'places_in_news'
    )
  );

-- ============================================================================
-- 4. INDEXES FOR FAST MULTI-PILLAR FILTERING & METADATA LOOKUPS
-- ============================================================================

create index if not exists idx_map_locations_region_pillar_subcat
  on public.map_locations (region, subject_pillar, sub_category);

create index if not exists idx_map_locations_pillar
  on public.map_locations (subject_pillar);

create index if not exists idx_map_locations_state_or_country
  on public.map_locations (state_or_country)
  where state_or_country is not null;

create index if not exists idx_map_locations_metadata_gin
  on public.map_locations using gin (metadata);

-- ============================================================================
-- 5. DOCUMENTATION COMMENTS (STRUCTURED METADATA CONTRACT)
-- ============================================================================

comment on column public.map_locations.subject_pillar is
  'Top-level UPSC Atlas pillar: geography | environment | history_culture | current_affairs';

comment on column public.map_locations.sub_category is
  'Fine-grained Atlas layer key within subject_pillar (e.g., rivers, tiger_reserves, ivc_prehistoric, places_in_news_world)';

comment on column public.map_locations.state_or_country is
  'State/UT (for India) or Country/Region (for World), e.g. Gujarat, Ladakh, Yemen / Djibouti';

comment on column public.map_locations.era_or_period is
  'Historical era or dynasty window for history_culture pins (nullable for non-history pins)';

comment on column public.map_locations.metadata is
  'Structured pillar-specific exam card JSONB: Environment={flagship_species:[{name,iucn}],rivers_passing,biome}; History={dynasty_or_ruler,key_findings,architectural_style,associated_river,unesco_year}; Geography={origin,mouth,left_tributaries,right_tributaries,bordering}; CurrentAffairs={why_in_news,year_tag,strategic_significance}';

-- Note: Existing RLS policies (`map_locations_select_public`, `map_location_questions_select_public`,
-- and `questions_select_entitled` checking `ml.is_free_sample = true`) automatically cover all
-- new columns and free teaser pins across Geography, Environment, and History without changes.
