import type { Question } from '@/types/diagnostic';

export type MapRegion = 'india' | 'world';

export type SubjectPillar =
  | 'geography'
  | 'human_economic'
  | 'environment'
  | 'history_culture'
  | 'current_affairs';

export type WorldContinent =
  | 'all'
  | 'asia'
  | 'west_asia'
  | 'europe'
  | 'africa'
  | 'north_america'
  | 'south_america'
  | 'oceania';

export type WorldContinentValue = Exclude<WorldContinent, 'all'>;

export interface WorldContinentMeta {
  key: WorldContinent;
  label: string;
  label_hi: string;
  center: [number, number];
  zoom: number;
  mobileZoom: number;
}

export const WORLD_CONTINENT_ORDER: WorldContinent[] = [
  'all',
  'asia',
  'west_asia',
  'europe',
  'africa',
  'north_america',
  'south_america',
  'oceania',
];

export const WORLD_CONTINENT_META: Record<WorldContinent, WorldContinentMeta> = {
  all: {
    key: 'all',
    label: 'All',
    label_hi: 'सभी',
    center: [20.0, 15.0],
    zoom: 2.25,
    mobileZoom: 2,
  },
  asia: {
    key: 'asia',
    label: 'Asia',
    label_hi: 'एशिया',
    center: [32.0, 96.0],
    zoom: 3.25,
    mobileZoom: 2.5,
  },
  west_asia: {
    key: 'west_asia',
    label: 'West Asia',
    label_hi: 'पश्चिम एशिया',
    center: [27.5, 45.0],
    zoom: 4.5,
    mobileZoom: 3.5,
  },
  europe: {
    key: 'europe',
    label: 'Europe',
    label_hi: 'यूरोप',
    center: [50.5, 14.0],
    zoom: 4,
    mobileZoom: 3,
  },
  africa: {
    key: 'africa',
    label: 'Africa',
    label_hi: 'अफ्रीका',
    center: [4.0, 20.0],
    zoom: 3.25,
    mobileZoom: 2.5,
  },
  north_america: {
    key: 'north_america',
    label: 'N. America',
    label_hi: 'उ. अमेरिका',
    center: [42.0, -98.0],
    zoom: 3.25,
    mobileZoom: 2.5,
  },
  south_america: {
    key: 'south_america',
    label: 'S. America',
    label_hi: 'द. अमेरिका',
    center: [-16.0, -61.0],
    zoom: 3.25,
    mobileZoom: 2.5,
  },
  oceania: {
    key: 'oceania',
    label: 'Oceania',
    label_hi: 'ओशिनिया',
    center: [-24.0, 138.0],
    zoom: 3.75,
    mobileZoom: 3,
  },
};

export type MapSubCategory =
  // India & Core Physical Geography
  | 'rivers'
  | 'mountains_passes'
  | 'plateaus'
  | 'lakes'
  | 'islands_channels'
  | 'dams_reservoirs'
  | 'coasts_gulfs_glaciers'
  // Human & Economic / Resource Geography
  | 'minerals_belts'
  | 'energy_nuclear_oil'
  | 'ports_waterways'
  | 'tribes_demographics'
  | 'soils_vegetation'
  | 'industrial_corridors'
  // Environment & Ecology
  | 'tiger_reserves'
  | 'national_parks'
  | 'ramsar_biosphere'
  | 'elephant_marine_reserves'
  // History & Art/Culture
  | 'ivc_prehistoric'
  | 'ashokan_buddhist_jain'
  | 'temples_unesco'
  | 'ancient_ports'
  | 'modern_history'
  | 'mahajanapadas_capitals'
  | 'bhakti_sufi_medieval'
  | 'tribal_peasant_revolts'
  // World Geography (Continent-wise Atlas)
  | 'straits_seas'
  | 'world_physical'
  | 'world_rivers_lakes'
  | 'world_mountains_plateaus'
  | 'deserts_grasslands'
  | 'ocean_currents_winds'
  | 'world_minerals_industry'
  // Current Affairs (Places in News)
  | 'places_in_news_india'
  | 'places_in_news_world';

/**
 * Legacy v2 + v3 + v4 category union retained for full backwards compatibility
 * with existing Supabase rows and queries.
 */
export type MapCategory =
  | MapSubCategory
  | 'ramsar_minerals'
  | 'straits_chokepoints'
  | 'seas_borders'
  | 'places_in_news';

export type SpatialOrderMode = 'off' | 'ns' | 'we';

export type IucnStatus = 'CR' | 'EN' | 'VU' | 'NT' | 'LC' | 'EW' | 'DD';

export interface FlagshipSpeciesItem {
  name: string;
  iucn: IucnStatus | string;
}

export type MapFeatureType =
  | 'river'
  | 'mountain_range'
  | 'plateau'
  | 'lake'
  | 'island_channel'
  | 'pass'
  | 'glacier'
  | 'peak'
  | 'dam'
  | 'coast'
  | 'gulf'
  | 'strait'
  | 'sea'
  | 'site'
  | 'reserve'
  | 'wetland'
  | 'hotspot'
  | 'mineral'
  | 'energy'
  | 'port'
  | 'waterway'
  | 'tribe'
  | 'soil'
  | 'corridor'
  | 'ocean_current'
  | 'desert'
  | 'grassland';

export interface MapLocationMetadata {
  /** Optional YouTube ID for future inline explainer video embeds (zero SQL change) */
  video_youtube_id?: string;
  /** Visual rendering hint for polylines, polygons, and markers */
  feature_type?: MapFeatureType;
  /** Optional logical sub-category override for backwards-compatible DB rows */
  atlas_sub_category?: MapSubCategory;
  /** Concise short label rendered inline on map canvas */
  short_label?: string;
  short_label_hi?: string;
  /** Inline label priority: 1 = always shown at zoom <= 5, 2 = shown at zoom >= 6 */
  label_tier?: 1 | 2;
  /** Concise 1-line UPSC hover tooltip hook */
  tooltip_hook?: string;
  tooltip_hook_hi?: string;

  // World Atlas & Ocean Currents
  continent?: WorldContinentValue | string;
  current_type?: 'warm' | 'cold';

  // Human & Economic / Resource Geography
  resource_type?: string;
  mineral_or_crop?: string;
  state_or_basin?: string;
  river_or_coast?: string;
  tribe_status?: string;
  strategic_importance?: string;

  // Environment & Ecology
  flagship_species?: FlagshipSpeciesItem[];
  rivers_passing?: string[];
  biome?: string;

  // History & Art/Culture
  dynasty_or_ruler?: string;
  key_findings?: string[];
  architectural_style?: string;
  associated_river?: string;
  unesco_year?: number;

  // Geography
  origin?: string;
  mouth?: string;
  river_tier?: 'major' | 'tributary';
  parent_river?: string;
  feature_kind?: 'peak' | 'range' | 'pass';
  elevation_m?: number;
  mountain_type?: string;
  left_tributaries?: string[];
  right_tributaries?: string[];
  bordering?: string[];
  highest_peak?: string;
  length_km?: number;
  lake_type?: string;
  salinity?: string;

  // Places in News (Current Affairs)
  why_in_news?: string;
  year_tag?: string;
  strategic_significance?: string;
}

export interface MapGeoJsonPath {
  type: 'LineString' | 'MultiLineString' | 'Polygon' | 'MultiPolygon';
  coordinates: number[][] | number[][][] | number[][][][];
}

export interface MapLocation {
  id: string;
  name: string;
  name_hi: string | null;
  slug: string;
  region: MapRegion;
  category: MapCategory;
  subject_pillar: SubjectPillar;
  sub_category: MapSubCategory;
  state_or_country: string | null;
  era_or_period: string | null;
  metadata: MapLocationMetadata;
  lat: number;
  lng: number;
  zoom_level: number;
  geojson_path: MapGeoJsonPath | null;
  quick_facts: string[];
  quick_facts_hi: string[] | null;
  pyq_years: number[];
  is_free_sample: boolean;
  created_at?: string;
}

export interface MapLocationWithQuestions extends MapLocation {
  question_ids: string[];
  linked_questions: Question[];
  pyq_count: number;
  mock_count: number;
}

export interface SubjectPillarMeta {
  key: SubjectPillar;
  label: string;
  label_hi: string;
  shortLabel: string;
  color: string;
  activeTabClass: string;
  badgeClass: string;
}

export const SUBJECT_PILLAR_ORDER: SubjectPillar[] = [
  'geography',
  'human_economic',
  'environment',
  'history_culture',
  'current_affairs',
];

export const SUBJECT_PILLAR_META: Record<SubjectPillar, SubjectPillarMeta> = {
  geography: {
    key: 'geography',
    label: 'Physical Geography',
    label_hi: 'भौतिक भूगोल',
    shortLabel: 'Geo',
    color: '#0284C7',
    activeTabClass:
      'border-sky-600/40 bg-sky-600 text-white shadow-sm dark:border-sky-400/50 dark:bg-sky-500 dark:text-[#0B1116]',
    badgeClass:
      'border-sky-600/30 bg-sky-600/10 text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300',
  },
  human_economic: {
    key: 'human_economic',
    label: 'Human & Economic',
    label_hi: 'मानव व आर्थिक भूगोल',
    shortLabel: 'Human & Econ',
    color: '#78350F',
    activeTabClass:
      'border-[#78350F]/45 bg-[#78350F] text-[#FBF8F1] shadow-sm dark:border-[#D99B43]/50 dark:bg-[#C27824] dark:text-[#141311]',
    badgeClass:
      'border-[#78350F]/30 bg-[#78350F]/10 text-[#78350F] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#FBBF24]',
  },
  environment: {
    key: 'environment',
    label: 'Environment',
    label_hi: 'पर्यावरण',
    shortLabel: 'Env',
    color: '#059669',
    activeTabClass:
      'border-emerald-700/40 bg-emerald-700 text-white shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500 dark:text-[#0B1611]',
    badgeClass:
      'border-emerald-700/30 bg-emerald-700/10 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-300',
  },
  history_culture: {
    key: 'history_culture',
    label: 'History & Culture',
    label_hi: 'इतिहास व कला',
    shortLabel: 'History',
    color: '#B45309',
    activeTabClass:
      'border-amber-700/40 bg-amber-700 text-white shadow-sm dark:border-amber-400/50 dark:bg-amber-500 dark:text-[#1A1308]',
    badgeClass:
      'border-amber-700/30 bg-amber-700/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300',
  },
  current_affairs: {
    key: 'current_affairs',
    label: 'Places in News',
    label_hi: 'चर्चा में स्थान',
    shortLabel: 'News',
    color: '#E11D48',
    activeTabClass:
      'border-rose-600/40 bg-rose-600 text-white shadow-sm dark:border-rose-400/50 dark:bg-rose-500 dark:text-white',
    badgeClass:
      'border-rose-600/30 bg-rose-600/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300',
  },
};

export interface MapSubCategoryMeta {
  key: MapSubCategory;
  pillar: SubjectPillar;
  label: string;
  label_hi: string;
  region: MapRegion | 'both';
  color: string;
  badgeClass: string;
}

export const SUB_CATEGORY_META: Record<MapSubCategory, MapSubCategoryMeta> = {
  // India & Core Physical Geography
  rivers: {
    key: 'rivers',
    pillar: 'geography',
    label: 'Rivers',
    label_hi: 'नदियाँ',
    region: 'both',
    color: '#0369A1',
    badgeClass:
      'border-sky-600/30 bg-sky-600/10 text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300',
  },
  mountains_passes: {
    key: 'mountains_passes',
    pillar: 'geography',
    label: 'Mountains & Passes',
    label_hi: 'पर्वत व दर्रे',
    region: 'both',
    color: '#B45309',
    badgeClass:
      'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#D99B43]',
  },
  plateaus: {
    key: 'plateaus',
    pillar: 'geography',
    label: 'Plateaus',
    label_hi: 'पठार',
    region: 'both',
    color: '#A16207',
    badgeClass:
      'border-[#A16207]/30 bg-[#A16207]/10 text-[#A16207] dark:border-[#CA8A04]/35 dark:bg-[#CA8A04]/15 dark:text-[#FACC15]',
  },
  lakes: {
    key: 'lakes',
    pillar: 'geography',
    label: 'Major Lakes',
    label_hi: 'प्रमुख झीलें',
    region: 'both',
    color: '#0891B2',
    badgeClass:
      'border-cyan-600/30 bg-cyan-600/10 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300',
  },
  islands_channels: {
    key: 'islands_channels',
    pillar: 'geography',
    label: 'Islands & Channels',
    label_hi: 'द्वीप व चैनल',
    region: 'india',
    color: '#1D4ED8',
    badgeClass:
      'border-blue-700/30 bg-blue-700/10 text-blue-800 dark:border-blue-400/35 dark:bg-blue-400/15 dark:text-blue-300',
  },
  dams_reservoirs: {
    key: 'dams_reservoirs',
    pillar: 'geography',
    label: 'Dams & Reservoirs',
    label_hi: 'बांध व जलाशय',
    region: 'india',
    color: '#0284C7',
    badgeClass:
      'border-[#0284C7]/30 bg-[#0284C7]/10 text-[#0369A1] dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300',
  },
  coasts_gulfs_glaciers: {
    key: 'coasts_gulfs_glaciers',
    pillar: 'geography',
    label: 'Glaciers, Coasts & Gulfs',
    label_hi: 'ग्लेशियर, तट व खाड़ियाँ',
    region: 'india',
    color: '#0E7490',
    badgeClass:
      'border-cyan-700/30 bg-cyan-700/10 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300',
  },

  // Human & Economic / Resource Geography
  minerals_belts: {
    key: 'minerals_belts',
    pillar: 'human_economic',
    label: 'Mineral Belts',
    label_hi: 'खनिज पेटियाँ',
    region: 'india',
    color: '#78350F',
    badgeClass:
      'border-[#78350F]/30 bg-[#78350F]/10 text-[#78350F] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
  },
  energy_nuclear_oil: {
    key: 'energy_nuclear_oil',
    pillar: 'human_economic',
    label: 'Energy, Oil & Nuclear',
    label_hi: 'ऊर्जा, तेल व परमाणु',
    region: 'india',
    color: '#C2410C',
    badgeClass:
      'border-[#C2410C]/30 bg-[#C2410C]/10 text-[#C2410C] dark:border-orange-400/35 dark:bg-orange-400/15 dark:text-orange-300',
  },
  ports_waterways: {
    key: 'ports_waterways',
    pillar: 'human_economic',
    label: 'Major Ports & Waterways',
    label_hi: 'बंदरगाह व जलमार्ग',
    region: 'india',
    color: '#1E3A8A',
    badgeClass:
      'border-[#1E3A8A]/30 bg-[#1E3A8A]/10 text-[#1E3A8A] dark:border-blue-400/35 dark:bg-blue-400/15 dark:text-blue-300',
  },
  tribes_demographics: {
    key: 'tribes_demographics',
    pillar: 'human_economic',
    label: 'Tribes & PVTGs',
    label_hi: 'जनजातियाँ व PVTG',
    region: 'india',
    color: '#9A3412',
    badgeClass:
      'border-[#9A3412]/30 bg-[#9A3412]/10 text-[#9A3412] dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-300',
  },
  soils_vegetation: {
    key: 'soils_vegetation',
    pillar: 'human_economic',
    label: 'Soils & Vegetation',
    label_hi: 'मृदा व वनस्पति',
    region: 'india',
    color: '#4D7C0F',
    badgeClass:
      'border-lime-700/30 bg-lime-700/10 text-lime-800 dark:border-lime-400/35 dark:bg-lime-400/15 dark:text-lime-300',
  },
  industrial_corridors: {
    key: 'industrial_corridors',
    pillar: 'human_economic',
    label: 'Industrial Corridors',
    label_hi: 'औद्योगिक गलियारे',
    region: 'india',
    color: '#475569',
    badgeClass:
      'border-slate-600/30 bg-slate-600/10 text-slate-700 dark:border-slate-400/35 dark:bg-slate-400/15 dark:text-slate-300',
  },

  // Environment & Ecology
  tiger_reserves: {
    key: 'tiger_reserves',
    pillar: 'environment',
    label: 'Tiger Reserves',
    label_hi: 'टाइगर रिज़र्व',
    region: 'india',
    color: '#059669',
    badgeClass:
      'border-emerald-600/30 bg-emerald-600/10 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-300',
  },
  national_parks: {
    key: 'national_parks',
    pillar: 'environment',
    label: 'National Parks',
    label_hi: 'राष्ट्रीय उद्यान',
    region: 'india',
    color: '#15803D',
    badgeClass:
      'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]',
  },
  ramsar_biosphere: {
    key: 'ramsar_biosphere',
    pillar: 'environment',
    label: 'Ramsar & Biosphere',
    label_hi: 'रामसर व बायोस्फीयर',
    region: 'both',
    color: '#0D9488',
    badgeClass:
      'border-teal-600/30 bg-teal-600/10 text-teal-800 dark:border-teal-400/35 dark:bg-teal-400/15 dark:text-teal-300',
  },
  elephant_marine_reserves: {
    key: 'elephant_marine_reserves',
    pillar: 'environment',
    label: 'Elephant & Marine Reserves',
    label_hi: 'हाथी व समुद्री रिज़र्व',
    region: 'india',
    color: '#047857',
    badgeClass:
      'border-emerald-700/30 bg-emerald-700/10 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-300',
  },

  // History & Art/Culture
  ivc_prehistoric: {
    key: 'ivc_prehistoric',
    pillar: 'history_culture',
    label: 'IVC & Prehistoric',
    label_hi: 'सिंधु घाटी सभ्यता',
    region: 'india',
    color: '#C2410C',
    badgeClass:
      'border-orange-700/30 bg-orange-700/10 text-orange-800 dark:border-orange-400/35 dark:bg-orange-400/15 dark:text-orange-300',
  },
  ashokan_buddhist_jain: {
    key: 'ashokan_buddhist_jain',
    pillar: 'history_culture',
    label: 'Ashokan, Buddhist & Jain',
    label_hi: 'अशोक, बौद्ध व जैन',
    region: 'india',
    color: '#CA8A04',
    badgeClass:
      'border-yellow-700/30 bg-yellow-700/10 text-yellow-800 dark:border-yellow-400/35 dark:bg-yellow-400/15 dark:text-yellow-300',
  },
  mahajanapadas_capitals: {
    key: 'mahajanapadas_capitals',
    pillar: 'history_culture',
    label: 'Mahajanapadas & Capitals',
    label_hi: 'महाजनपद व राजधानियाँ',
    region: 'india',
    color: '#B45309',
    badgeClass:
      'border-amber-700/30 bg-amber-700/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300',
  },
  temples_unesco: {
    key: 'temples_unesco',
    pillar: 'history_culture',
    label: 'Temples & UNESCO',
    label_hi: 'मंदिर व यूनेस्को',
    region: 'india',
    color: '#7C3AED',
    badgeClass:
      'border-violet-600/30 bg-violet-600/10 text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/15 dark:text-violet-300',
  },
  ancient_ports: {
    key: 'ancient_ports',
    pillar: 'history_culture',
    label: 'Ancient Ports',
    label_hi: 'प्राचीन बंदरगाह',
    region: 'india',
    color: '#4338CA',
    badgeClass:
      'border-indigo-600/30 bg-indigo-600/10 text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-400/15 dark:text-indigo-300',
  },
  bhakti_sufi_medieval: {
    key: 'bhakti_sufi_medieval',
    pillar: 'history_culture',
    label: 'Bhakti, Sufi & Medieval',
    label_hi: 'भक्ति, सूफ़ी व मध्यकाल',
    region: 'india',
    color: '#9333EA',
    badgeClass:
      'border-purple-600/30 bg-purple-600/10 text-purple-800 dark:border-purple-400/35 dark:bg-purple-400/15 dark:text-purple-300',
  },
  modern_history: {
    key: 'modern_history',
    pillar: 'history_culture',
    label: 'Modern History',
    label_hi: 'आधुनिक इतिहास',
    region: 'india',
    color: '#9F1239',
    badgeClass:
      'border-rose-800/30 bg-rose-800/10 text-rose-800 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300',
  },
  tribal_peasant_revolts: {
    key: 'tribal_peasant_revolts',
    pillar: 'history_culture',
    label: 'Tribal & Peasant Revolts',
    label_hi: 'जनजातीय व किसान विद्रोह',
    region: 'india',
    color: '#BE123C',
    badgeClass:
      'border-rose-700/30 bg-rose-700/10 text-rose-800 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300',
  },

  // World Geography (Continent-wise Atlas)
  straits_seas: {
    key: 'straits_seas',
    pillar: 'geography',
    label: 'Straits & Seas',
    label_hi: 'जलडमरूमध्य व सागर',
    region: 'world',
    color: '#2563EB',
    badgeClass:
      'border-blue-600/30 bg-blue-600/10 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/15 dark:text-blue-300',
  },
  world_physical: {
    key: 'world_physical',
    pillar: 'geography',
    label: 'World Physical',
    label_hi: 'विश्व भौतिक भूगोल',
    region: 'world',
    color: '#CA8A04',
    badgeClass:
      'border-amber-600/30 bg-amber-600/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300',
  },
  world_rivers_lakes: {
    key: 'world_rivers_lakes',
    pillar: 'geography',
    label: 'World Rivers & Lakes',
    label_hi: 'विश्व नदियाँ व झीलें',
    region: 'world',
    color: '#0284C7',
    badgeClass:
      'border-sky-600/30 bg-sky-600/10 text-sky-800 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300',
  },
  world_mountains_plateaus: {
    key: 'world_mountains_plateaus',
    pillar: 'geography',
    label: 'Mountains & Plateaus',
    label_hi: 'पर्वत व पठार (विश्व)',
    region: 'world',
    color: '#A16207',
    badgeClass:
      'border-[#A16207]/30 bg-[#A16207]/10 text-[#A16207] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300',
  },
  deserts_grasslands: {
    key: 'deserts_grasslands',
    pillar: 'geography',
    label: 'Deserts & Grasslands',
    label_hi: 'मरुस्थल व घास के मैदान',
    region: 'world',
    color: '#D97706',
    badgeClass:
      'border-amber-600/30 bg-amber-600/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300',
  },
  ocean_currents_winds: {
    key: 'ocean_currents_winds',
    pillar: 'geography',
    label: 'Ocean Currents & Winds',
    label_hi: 'महासागरीय धाराएँ व पवनें',
    region: 'world',
    color: '#DC2626',
    badgeClass:
      'border-red-600/30 bg-red-600/10 text-red-700 dark:border-red-400/35 dark:bg-red-400/15 dark:text-red-300',
  },
  world_minerals_industry: {
    key: 'world_minerals_industry',
    pillar: 'geography',
    label: 'World Minerals & Industry',
    label_hi: 'विश्व खनिज व उद्योग',
    region: 'world',
    color: '#57534E',
    badgeClass:
      'border-stone-600/30 bg-stone-600/10 text-stone-700 dark:border-stone-400/35 dark:bg-stone-400/15 dark:text-stone-300',
  },

  // Places in News
  places_in_news_india: {
    key: 'places_in_news_india',
    pillar: 'current_affairs',
    label: 'India in News',
    label_hi: 'चर्चा में भारत',
    region: 'india',
    color: '#E11D48',
    badgeClass:
      'border-rose-600/30 bg-rose-600/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300',
  },
  places_in_news_world: {
    key: 'places_in_news_world',
    pillar: 'current_affairs',
    label: 'World in News',
    label_hi: 'चर्चा में विश्व',
    region: 'world',
    color: '#E11D48',
    badgeClass:
      'border-rose-600/30 bg-rose-600/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300',
  },
};

export function derivePillarFromLegacy(
  category: string,
  explicitPillar?: string | null
): SubjectPillar {
  if (
    explicitPillar === 'geography' ||
    explicitPillar === 'human_economic' ||
    explicitPillar === 'environment' ||
    explicitPillar === 'history_culture' ||
    explicitPillar === 'current_affairs'
  ) {
    return explicitPillar;
  }
  if (
    category === 'minerals_belts' ||
    category === 'energy_nuclear_oil' ||
    category === 'ports_waterways' ||
    category === 'tribes_demographics' ||
    category === 'soils_vegetation' ||
    category === 'industrial_corridors'
  ) {
    return 'human_economic';
  }
  if (
    category === 'national_parks' ||
    category === 'ramsar_minerals' ||
    category === 'tiger_reserves' ||
    category === 'ramsar_biosphere' ||
    category === 'elephant_marine_reserves'
  ) {
    return 'environment';
  }
  if (
    category === 'ivc_prehistoric' ||
    category === 'ashokan_buddhist_jain' ||
    category === 'temples_unesco' ||
    category === 'ancient_ports' ||
    category === 'modern_history' ||
    category === 'mahajanapadas_capitals' ||
    category === 'bhakti_sufi_medieval' ||
    category === 'tribal_peasant_revolts'
  ) {
    return 'history_culture';
  }
  if (
    category === 'places_in_news' ||
    category === 'places_in_news_india' ||
    category === 'places_in_news_world'
  ) {
    return 'current_affairs';
  }
  return 'geography';
}

export function deriveSubCategoryFromLegacy(
  category: string,
  region: MapRegion,
  explicitSubCat?: string | null
): MapSubCategory {
  if (explicitSubCat && explicitSubCat in SUB_CATEGORY_META) {
    return explicitSubCat as MapSubCategory;
  }
  if (category in SUB_CATEGORY_META) {
    return category as MapSubCategory;
  }
  if (category === 'straits_chokepoints' || category === 'seas_borders') {
    return 'straits_seas';
  }
  if (category === 'ramsar_minerals') {
    return 'ramsar_biosphere';
  }
  if (category === 'places_in_news') {
    return region === 'india' ? 'places_in_news_india' : 'places_in_news_world';
  }
  return 'rivers';
}

export function getSubCategoryMeta(
  subCategory: string,
  region: MapRegion = 'india'
): MapSubCategoryMeta {
  const normalized = deriveSubCategoryFromLegacy(subCategory, region);
  return SUB_CATEGORY_META[normalized];
}

// Backwards-compatible alias for any legacy callers referencing MAP_CATEGORY_META
export const MAP_CATEGORY_META: Record<string, MapSubCategoryMeta> = {
  ...SUB_CATEGORY_META,
  ramsar_minerals: SUB_CATEGORY_META.ramsar_biosphere,
  straits_chokepoints: SUB_CATEGORY_META.straits_seas,
  seas_borders: SUB_CATEGORY_META.straits_seas,
  places_in_news: SUB_CATEGORY_META.places_in_news_world,
};
