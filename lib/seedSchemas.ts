import { z } from 'zod';

export const StatementSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  is_correct: z.boolean().optional(),
});

export const OptionSchema = z.object({
  key: z.enum(['A', 'B', 'C', 'D']),
  text: z.string().min(1),
});

export const QuestionFormatSchema = z.enum([
  'standard',
  'how_many_pairs',
  'statement_assertion',
  'chronology_order',
  'mapping',
]);

export const BaseSeedQuestionSchema = z.object({
  slug: z.string().min(3),
  paper_type: z.enum(['GS_1', 'CSAT']).default('GS_1'),
  source_type: z.enum([
    'PYQ_15YR',
    'STATIC_AROUND_PYQ',
    'WEEKLY_CA',
    'REF_STYLE_ONLY',
  ]),
  exam_source: z
    .enum(['CSE', 'CDS', 'CAPF', 'NDA', 'EPFO', 'GENERATED'])
    .default('CSE'),
  exam_year: z.number().int().min(1990).max(2100).nullable().optional(),
  question_format: QuestionFormatSchema.default('standard'),
  topic: z.string().min(1),
  concept_cluster: z.string().min(1),
  selection_tier: z.enum(['MUST_DO', 'FIFTY_FIFTY', 'BOUNCER']),
  peer_accuracy: z.number().min(0).max(100).default(55),
  signal_tags: z.array(z.string()).default([]),
  question_text: z.string().min(5),
  question_text_hi: z.string().nullable().optional(),
  statements: z.array(StatementSchema).default([]),
  statements_hi: z.array(StatementSchema).nullable().optional(),
  options: z.array(OptionSchema).length(4),
  options_hi: z.array(OptionSchema).length(4).nullable().optional(),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  trap_keywords: z.array(z.string()).default([]),
  trap_keywords_hi: z.array(z.string()).nullable().optional(),
  explanation: z.string().min(5),
  explanation_hi: z.string().nullable().optional(),
  step_by_step_logic: z.array(z.string()).default([]),
  step_by_step_logic_hi: z.array(z.string()).nullable().optional(),
});

export const MicroThemeSeedSchema = z.object({
  slug: z.string().min(2),
  name: z.string().min(2),
  name_hi: z.string().nullable().optional(),
  priority_tier: z.enum(['high', 'medium', 'low']).default('medium'),
  sort_order: z.number().int().default(0),
  is_free_sample: z.boolean().default(false),
  short_note: z.string().nullable().optional(),
  short_note_hi: z.string().nullable().optional(),
});

export const ThemeSeedSchema = z.object({
  slug: z.string().min(2),
  name: z.string().min(2),
  name_hi: z.string().nullable().optional(),
  sort_order: z.number().int().default(0),
  micro_themes: z.array(MicroThemeSeedSchema).min(1),
});

export const SubjectSeedSchema = z.object({
  slug: z.string().min(2),
  name: z.string().min(2),
  name_hi: z.string().nullable().optional(),
  icon: z.string().default('BookOpen'),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
  themes: z.array(ThemeSeedSchema).min(1),
});

export const TaxonomyQuestionSeedSchema = BaseSeedQuestionSchema.extend({
  subject_slug: z.string().min(2),
  theme_slug: z.string().min(2),
  micro_theme_slug: z.string().min(2),
});

export const TaxonomySeedFileSchema = z.object({
  version: z.number().int().default(1),
  subjects: z.array(SubjectSeedSchema).min(1),
  questions: z.array(TaxonomyQuestionSeedSchema).default([]),
});

export const GeoJsonPathSchema = z.object({
  type: z.enum(['LineString', 'MultiLineString', 'Polygon', 'MultiPolygon']),
  coordinates: z.union([
    z.array(z.array(z.number())),
    z.array(z.array(z.array(z.number()))),
    z.array(z.array(z.array(z.array(z.number())))),
  ]),
});

export const SubjectPillarSchema = z.enum([
  'geography',
  'human_economic',
  'environment',
  'history_culture',
  'current_affairs',
]);

export const MapSubCategorySchema = z.enum([
  // India & Core Physical Geography
  'rivers',
  'mountains_passes',
  'plateaus',
  'lakes',
  'islands_channels',
  'dams_reservoirs',
  'coasts_gulfs_glaciers',
  // Human & Economic / Resource Geography
  'minerals_belts',
  'energy_nuclear_oil',
  'ports_waterways',
  'tribes_demographics',
  'soils_vegetation',
  'industrial_corridors',
  // Environment & Ecology
  'tiger_reserves',
  'national_parks',
  'ramsar_biosphere',
  'elephant_marine_reserves',
  // History & Art/Culture
  'ivc_prehistoric',
  'ashokan_buddhist_jain',
  'temples_unesco',
  'ancient_ports',
  'modern_history',
  'mahajanapadas_capitals',
  'bhakti_sufi_medieval',
  'tribal_peasant_revolts',
  // World Geography
  'straits_seas',
  'world_physical',
  'world_rivers_lakes',
  'world_mountains_plateaus',
  'deserts_grasslands',
  'ocean_currents_winds',
  'world_minerals_industry',
  // Places in News
  'places_in_news_india',
  'places_in_news_world',
]);

export const MapCategorySchema = z.enum([
  // India & Core Physical Geography
  'rivers',
  'mountains_passes',
  'plateaus',
  'lakes',
  'islands_channels',
  'dams_reservoirs',
  'coasts_gulfs_glaciers',
  // Human & Economic / Resource Geography
  'minerals_belts',
  'energy_nuclear_oil',
  'ports_waterways',
  'tribes_demographics',
  'soils_vegetation',
  'industrial_corridors',
  // Environment & Ecology
  'tiger_reserves',
  'national_parks',
  'ramsar_biosphere',
  'elephant_marine_reserves',
  // History & Art/Culture
  'ivc_prehistoric',
  'ashokan_buddhist_jain',
  'temples_unesco',
  'ancient_ports',
  'modern_history',
  'mahajanapadas_capitals',
  'bhakti_sufi_medieval',
  'tribal_peasant_revolts',
  // World Geography
  'straits_seas',
  'world_physical',
  'world_rivers_lakes',
  'world_mountains_plateaus',
  'deserts_grasslands',
  'ocean_currents_winds',
  'world_minerals_industry',
  // Places in News
  'places_in_news_india',
  'places_in_news_world',
  // Legacy v2 categories retained for full backwards compatibility
  'ramsar_minerals',
  'straits_chokepoints',
  'seas_borders',
  'places_in_news',
]);

export const MapLocationMetadataSchema = z
  .object({
    video_youtube_id: z.string().min(3).optional(),
    feature_type: z
      .enum([
        'river',
        'mountain_range',
        'plateau',
        'lake',
        'island_channel',
        'pass',
        'glacier',
        'peak',
        'dam',
        'coast',
        'gulf',
        'strait',
        'sea',
        'site',
        'reserve',
        'wetland',
        'hotspot',
        'mineral',
        'energy',
        'port',
        'waterway',
        'tribe',
        'soil',
        'corridor',
        'ocean_current',
        'desert',
        'grassland',
      ])
      .optional(),
    atlas_sub_category: MapSubCategorySchema.optional(),
    short_label: z.string().optional(),
    short_label_hi: z.string().optional(),
    label_tier: z.union([z.literal(1), z.literal(2)]).optional(),
    tooltip_hook: z.string().optional(),
    tooltip_hook_hi: z.string().optional(),
    // World Atlas & Ocean Currents
    continent: z.string().optional(),
    current_type: z.enum(['warm', 'cold']).optional(),
    // Human & Economic Geography
    resource_type: z.string().optional(),
    mineral_or_crop: z.string().optional(),
    state_or_basin: z.string().optional(),
    river_or_coast: z.string().optional(),
    tribe_status: z.string().optional(),
    strategic_importance: z.string().optional(),
    // Environment
    flagship_species: z
      .array(
        z.object({
          name: z.string().min(1),
          iucn: z.string().min(1),
        })
      )
      .optional(),
    rivers_passing: z.array(z.string()).optional(),
    biome: z.string().optional(),
    // History & Art/Culture
    dynasty_or_ruler: z.string().optional(),
    key_findings: z.array(z.string()).optional(),
    architectural_style: z.string().optional(),
    associated_river: z.string().optional(),
    unesco_year: z.number().int().min(1970).max(2100).optional(),
    // Geography
    origin: z.string().optional(),
    mouth: z.string().optional(),
    river_tier: z.enum(['major', 'tributary']).optional(),
    parent_river: z.string().optional(),
    feature_kind: z.enum(['peak', 'range', 'pass']).optional(),
    elevation_m: z.number().positive().optional(),
    mountain_type: z.string().optional(),
    left_tributaries: z.array(z.string()).optional(),
    right_tributaries: z.array(z.string()).optional(),
    bordering: z.array(z.string()).optional(),
    highest_peak: z.string().optional(),
    length_km: z.number().positive().optional(),
    lake_type: z.string().optional(),
    salinity: z.string().optional(),
    // Places in News
    why_in_news: z.string().optional(),
    year_tag: z.string().optional(),
    strategic_significance: z.string().optional(),
  })
  .default({});

export const MapLocationSeedSchema = z.object({
  slug: z.string().min(2),
  name: z.string().min(2),
  name_hi: z.string().nullable().optional(),
  region: z.enum(['india', 'world']),
  subject_pillar: SubjectPillarSchema.optional(),
  sub_category: MapSubCategorySchema.optional(),
  category: MapCategorySchema,
  state_or_country: z.string().nullable().optional(),
  era_or_period: z.string().nullable().optional(),
  metadata: MapLocationMetadataSchema.optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  zoom_level: z.number().int().min(2).max(16).default(6),
  is_free_sample: z.boolean().default(false),
  pyq_years: z.array(z.number().int().min(1990).max(2100)).default([]),
  geojson_path: GeoJsonPathSchema.nullable().optional(),
  quick_facts: z.array(z.string().min(3)).min(1),
  quick_facts_hi: z.array(z.string().min(3)).nullable().optional(),
});

export const MappingQuestionSeedSchema = BaseSeedQuestionSchema.extend({
  location_slugs: z.array(z.string().min(2)).min(1),
  subject: z.string().default('Geography'),
  module_name: z.string().default('Interactive Mapping'),
});

export const MappingSeedFileSchema = z.object({
  version: z.number().int().default(4),
  region: z.enum(['india', 'world', 'mixed']),
  pillar: z
    .enum([
      'geography',
      'human_economic',
      'environment',
      'history_culture',
      'current_affairs',
      'mixed',
    ])
    .optional(),
  locations: z.array(MapLocationSeedSchema).min(1),
  questions: z.array(MappingQuestionSeedSchema).default([]),
});

export type TaxonomySeedFile = z.infer<typeof TaxonomySeedFileSchema>;
export type MappingSeedFile = z.infer<typeof MappingSeedFileSchema>;
export type TaxonomyQuestionSeed = z.infer<typeof TaxonomyQuestionSeedSchema>;
export type MappingQuestionSeed = z.infer<typeof MappingQuestionSeedSchema>;
export type MapLocationSeed = z.infer<typeof MapLocationSeedSchema>;
