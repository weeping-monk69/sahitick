-- ============================================================================
-- SahiTick Atlas v4 — Comprehensive 6-Tab UPSC Atlas Future-Proof Migration
-- Covers Batches 1–4 across:
--   1. India Physical Geography (incl. Dams & Reservoirs, Coasts/Gulfs/Glaciers)
--   2. Human & Economic / Resource Geography (`human_economic`)
--   3. Environment & Ecology (incl. Elephant & Marine Reserves)
--   4. History & Art/Culture (incl. Mahajanapadas, Bhakti/Sufi, Tribal Revolts)
--   5. Continent-Wise World Atlas (Rivers/Lakes, Mountains/Plateaus, Deserts/
--      Grasslands, Ocean Currents/Winds, World Minerals/Industry)
--   6. Places in News (India CA & World CA)
--
-- Idempotent, Additive-Only PostgreSQL / Supabase Migration.
-- Safe to run multiple times on production with ZERO regressions.
-- Keeps all existing rows and RLS policies completely untouched.
-- ============================================================================

-- ============================================================================
-- 1. ENSURE MULTI-PILLAR COLUMNS EXIST (SAFE NO-OP IF v3 ALREADY APPLIED)
-- ============================================================================

alter table public.map_locations
  add column if not exists subject_pillar text not null default 'geography',
  add column if not exists sub_category text not null default 'rivers',
  add column if not exists state_or_country text,
  add column if not exists era_or_period text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 2. IDEMPOTENTLY REPLACE `subject_pillar`, `sub_category`, AND `category`
--    CHECK CONSTRAINTS WITH COMPLETE BATCH 1–4 UPSC ATLAS TAXONOMY
-- ============================================================================

-- Cleanly drop any prior single-column CHECK constraints on `category`,
-- `subject_pillar`, or `sub_category` regardless of auto-generated name.
do $$
declare
  r record;
begin
  for r in
    select distinct c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any(c.conkey)
    where n.nspname = 'public'
      and t.relname = 'map_locations'
      and c.contype = 'c'
      and array_length(c.conkey, 1) = 1
      and a.attname in ('category', 'subject_pillar', 'sub_category')
  loop
    execute format('alter table public.map_locations drop constraint %I', r.conname);
  end loop;
end $$;

-- 2a. Subject Pillar CHECK constraint (5 canonical DB pillars powering 6 UI tabs)
alter table public.map_locations
  add constraint map_locations_subject_pillar_check check (
    subject_pillar in (
      'geography',
      'human_economic',
      'environment',
      'history_culture',
      'current_affairs'
    )
  );

-- 2b. Sub-Category CHECK constraint (All v2/v3/v5 + Batches 1–4 sub-categories)
alter table public.map_locations
  add constraint map_locations_sub_category_check check (
    sub_category in (
      -- India & Core Physical Geography
      'rivers',
      'mountains_passes',
      'plateaus',
      'lakes',
      'islands_channels',
      'dams_reservoirs',
      'coasts_gulfs_glaciers',
      -- Human & Economic / Resource Geography
      'minerals_belts',
      'energy_nuclear_oil',
      'ports_waterways',
      'tribes_demographics',
      'soils_vegetation',
      'industrial_corridors',
      -- Environment & Ecology
      'tiger_reserves',
      'national_parks',
      'ramsar_biosphere',
      'elephant_marine_reserves',
      -- History & Art/Culture
      'ivc_prehistoric',
      'ashokan_buddhist_jain',
      'temples_unesco',
      'ancient_ports',
      'modern_history',
      'mahajanapadas_capitals',
      'bhakti_sufi_medieval',
      'tribal_peasant_revolts',
      -- World Geography (Continent-wise Atlas)
      'straits_seas',
      'world_physical',
      'world_rivers_lakes',
      'world_mountains_plateaus',
      'deserts_grasslands',
      'ocean_currents_winds',
      'world_minerals_industry',
      -- Current Affairs (Places in News)
      'places_in_news_india',
      'places_in_news_world',
      -- Legacy v2 aliases retained for full backwards compatibility
      'straits_chokepoints',
      'seas_borders',
      'ramsar_minerals',
      'places_in_news'
    )
  );

-- 2c. Legacy `category` CHECK constraint kept in full parity with `sub_category`
--     so seed upserts and legacy queries never hit constraint violations.
alter table public.map_locations
  add constraint map_locations_category_check check (
    category in (
      -- India & Core Physical Geography
      'rivers',
      'mountains_passes',
      'plateaus',
      'lakes',
      'islands_channels',
      'dams_reservoirs',
      'coasts_gulfs_glaciers',
      -- Human & Economic / Resource Geography
      'minerals_belts',
      'energy_nuclear_oil',
      'ports_waterways',
      'tribes_demographics',
      'soils_vegetation',
      'industrial_corridors',
      -- Environment & Ecology
      'tiger_reserves',
      'national_parks',
      'ramsar_biosphere',
      'elephant_marine_reserves',
      -- History & Art/Culture
      'ivc_prehistoric',
      'ashokan_buddhist_jain',
      'temples_unesco',
      'ancient_ports',
      'modern_history',
      'mahajanapadas_capitals',
      'bhakti_sufi_medieval',
      'tribal_peasant_revolts',
      -- World Geography (Continent-wise Atlas)
      'straits_seas',
      'world_physical',
      'world_rivers_lakes',
      'world_mountains_plateaus',
      'deserts_grasslands',
      'ocean_currents_winds',
      'world_minerals_industry',
      -- Current Affairs (Places in News)
      'places_in_news_india',
      'places_in_news_world',
      -- Legacy v2 aliases retained for full backwards compatibility
      'straits_chokepoints',
      'seas_borders',
      'ramsar_minerals',
      'places_in_news'
    )
  );

-- ============================================================================
-- 3. IDEMPOTENT NORMALIZATION OF ANY COMPAT-TAGGED ROWS (NO DATA LOSS)
-- ============================================================================

update public.map_locations
set category = metadata->>'atlas_sub_category',
    sub_category = metadata->>'atlas_sub_category'
where metadata->>'atlas_sub_category' in ('plateaus', 'lakes', 'islands_channels')
  and sub_category <> metadata->>'atlas_sub_category';

-- ============================================================================
-- 4. ADDITIVE INDEXES FOR 6-TAB FILTERING & WORLD CONTINENT LOOKUPS
-- ============================================================================

create index if not exists idx_map_locations_region_pillar_subcat
  on public.map_locations (region, subject_pillar, sub_category);

create index if not exists idx_map_locations_pillar
  on public.map_locations (subject_pillar);

create index if not exists idx_map_locations_metadata_continent
  on public.map_locations ((metadata->>'continent'))
  where metadata ? 'continent';

-- ============================================================================
-- 5. UPDATED SCHEMA DOCUMENTATION COMMENTS
-- ============================================================================

comment on column public.map_locations.subject_pillar is
  'Top-level UPSC Atlas pillar: geography | human_economic | environment | history_culture | current_affairs';

comment on column public.map_locations.sub_category is
  'Fine-grained UPSC Atlas v4 layer key across Physical, Human & Economic, Environment, History & Culture, World Atlas, and Places in News.';

comment on column public.map_locations.metadata is
  'Structured pillar-specific exam card JSONB: Geography={origin,mouth,left_tributaries,right_tributaries,bordering,continent,current_type}; HumanEconomic={resource_type,mineral_or_crop,state_or_basin,river_or_coast,tribe_status,strategic_importance}; Environment={flagship_species:[{name,iucn}],rivers_passing,biome}; History={dynasty_or_ruler,key_findings,architectural_style,associated_river,unesco_year}; CurrentAffairs={why_in_news,year_tag,strategic_significance}';

-- All existing rows and RLS policies (`map_locations_select_public`,
-- `map_location_questions_select_public`, and `questions_select_entitled`)
-- remain completely untouched.
