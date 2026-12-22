-- ============================================================================
-- SahiTick Atlas v5 — Plateaus, Lakes & Islands/Channels Extension (Idempotent)
-- Extends `map_locations` category & sub_category CHECK constraints cleanly
-- and upgrades any metadata-tagged rows into their canonical sub_category.
-- ============================================================================

alter table public.map_locations
  drop constraint if exists map_locations_category_check;

alter table public.map_locations
  add constraint map_locations_category_check check (
    category in (
      'rivers',
      'mountains_passes',
      'plateaus',
      'lakes',
      'islands_channels',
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
      'lakes',
      'islands_channels',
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
set category = metadata->>'atlas_sub_category',
    sub_category = metadata->>'atlas_sub_category'
where metadata->>'atlas_sub_category' in ('plateaus', 'lakes', 'islands_channels')
  and sub_category <> metadata->>'atlas_sub_category';
