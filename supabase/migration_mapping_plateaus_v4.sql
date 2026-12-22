-- ============================================================================
-- SahiTick Atlas v4 — Plateaus Sub-Category Extension (Additive, Idempotent)
-- Adds `plateaus` to `map_locations` category & sub_category check constraints
-- and upgrades any plateau-tagged rows cleanly.
-- ============================================================================

alter table public.map_locations
  drop constraint if exists map_locations_category_check;

alter table public.map_locations
  add constraint map_locations_category_check check (
    category in (
      'rivers',
      'mountains_passes',
      'plateaus',
      'national_parks',
      'ramsar_minerals',
      'straits_chokepoints',
      'seas_borders',
      'world_physical',
      'places_in_news',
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

alter table public.map_locations
  drop constraint if exists map_locations_sub_category_check;

alter table public.map_locations
  add constraint map_locations_sub_category_check check (
    sub_category in (
      'rivers',
      'mountains_passes',
      'plateaus',
      'straits_seas',
      'world_physical',
      'tiger_reserves',
      'national_parks',
      'ramsar_biosphere',
      'ivc_prehistoric',
      'ashokan_buddhist_jain',
      'temples_unesco',
      'ancient_ports',
      'modern_history',
      'places_in_news_india',
      'places_in_news_world',
      'straits_chokepoints',
      'seas_borders',
      'ramsar_minerals',
      'places_in_news'
    )
  );

update public.map_locations
set category = 'plateaus',
    sub_category = 'plateaus'
where (metadata->>'feature_type' = 'plateau' or metadata->>'atlas_sub_category' = 'plateaus')
  and sub_category <> 'plateaus';
