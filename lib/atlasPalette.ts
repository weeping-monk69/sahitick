import { submitInlinePracticeAttempt } from '@/lib/attemptStore';
import type { MapLocationWithQuestions, MapSubCategory } from '@/types/mapping';

export const ATLAS_WEAK_LIST_STORAGE_KEY = 'sahitick_atlas_weak_list_v1';

export interface AtlasWeakLocationEntry {
  locationId: string;
  slug: string;
  name: string;
  name_hi: string | null;
  subCategory: MapSubCategory;
  missedCount: number;
  lastMissedAt: string;
}

export interface SemanticFeaturePalette {
  stroke: string;
  glow: string;
  crest?: string;
  fill?: string;
  badgeColor: string;
  kindLabel: string;
  kindLabelHi: string;
  isHimalayanRiver: boolean;
  isPeninsularRiver: boolean;
  isPass: boolean;
  isPeakOrGlacier: boolean;
  isWarmCurrent?: boolean;
  isColdCurrent?: boolean;
  isWaterway?: boolean;
}

const HIMALAYAN_RIVER_SLUGS = new Set([
  'indus-shyok-nubra',
  'jhelum-wular-lake',
  'chenab-river-basin',
  'sutlej-shipki-la',
  'ganga-river-system',
  'yamuna-river-system',
  'teesta-rangeet-river',
  'brahmaputra-siang-lohit',
]);

const HIMALAYAN_RIVER_KEYWORDS = [
  'indus',
  'jhelum',
  'chenab',
  'ravi',
  'beas',
  'sutlej',
  'satluj',
  'ganga',
  'yamuna',
  'ghaghara',
  'gandak',
  'kosi',
  'teesta',
  'brahmaputra',
  'tsangpo',
  'glacier',
  'himalay',
  'tibet',
  'kailash',
  'ladakh',
  'kashmir',
  'verinag',
  'bandarpunch',
  'sikkim',
  'devprayag',
];

/**
 * Deterministically distinguishes Himalayan rivers from Peninsular rivers
 * without requiring seed schema modifications.
 */
export function isHimalayanRiverLocation(loc: MapLocationWithQuestions): boolean {
  if (loc.region !== 'india') return false;
  if (loc.sub_category !== 'rivers' && loc.metadata?.feature_type !== 'river') {
    return false;
  }
  if (HIMALAYAN_RIVER_SLUGS.has(loc.slug)) return true;

  const haystack = [
    loc.slug,
    loc.name,
    loc.state_or_country ?? '',
    loc.metadata?.origin ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (HIMALAYAN_RIVER_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return true;
  }

  return loc.region === 'india' && loc.lat >= 25.2;
}

export function isRiverFeature(loc: MapLocationWithQuestions): boolean {
  return (
    loc.sub_category === 'rivers' ||
    loc.sub_category === 'world_rivers_lakes' &&
      Boolean(loc.geojson_path) &&
      (loc.geojson_path?.type === 'LineString' ||
        loc.geojson_path?.type === 'MultiLineString') ||
    loc.metadata?.feature_type === 'river'
  );
}

export function isWaterwayFeature(loc: MapLocationWithQuestions): boolean {
  return (
    Boolean(loc.geojson_path) &&
    (loc.geojson_path?.type === 'LineString' ||
      loc.geojson_path?.type === 'MultiLineString') &&
    (loc.metadata?.feature_type === 'waterway' ||
      loc.sub_category === 'ports_waterways')
  );
}

export function isOceanCurrentFeature(loc: MapLocationWithQuestions): boolean {
  return (
    Boolean(loc.geojson_path) &&
    (loc.geojson_path?.type === 'LineString' ||
      loc.geojson_path?.type === 'MultiLineString') &&
    (loc.sub_category === 'ocean_currents_winds' ||
      loc.metadata?.feature_type === 'ocean_current')
  );
}

export function isCoastLineFeature(loc: MapLocationWithQuestions): boolean {
  return (
    Boolean(loc.geojson_path) &&
    (loc.geojson_path?.type === 'LineString' ||
      loc.geojson_path?.type === 'MultiLineString') &&
    (loc.metadata?.feature_type === 'coast' ||
      loc.sub_category === 'coasts_gulfs_glaciers')
  );
}

export function isPolygonFeature(loc: MapLocationWithQuestions): boolean {
  return (
    loc.geojson_path?.type === 'Polygon' ||
    loc.geojson_path?.type === 'MultiPolygon'
  );
}

export function isMountainRidgeFeature(loc: MapLocationWithQuestions): boolean {
  return (
    Boolean(loc.geojson_path) &&
    loc.geojson_path?.type !== 'Polygon' &&
    loc.geojson_path?.type !== 'MultiPolygon' &&
    (loc.metadata?.feature_type === 'mountain_range' ||
      loc.sub_category === 'mountains_passes' ||
      loc.sub_category === 'world_mountains_plateaus')
  );
}

export function isPassFeature(loc: MapLocationWithQuestions): boolean {
  return (
    loc.metadata?.feature_type === 'pass' ||
    loc.metadata?.feature_kind === 'pass'
  );
}

export function isPeakOrGlacierFeature(loc: MapLocationWithQuestions): boolean {
  return (
    loc.metadata?.feature_type === 'peak' ||
    loc.metadata?.feature_type === 'glacier' ||
    loc.metadata?.feature_kind === 'peak'
  );
}

export function isPeakOnlyFeature(loc: MapLocationWithQuestions): boolean {
  return (
    loc.metadata?.feature_kind === 'peak' ||
    loc.metadata?.feature_type === 'peak'
  );
}

export function isTributaryRiverFeature(loc: MapLocationWithQuestions): boolean {
  return loc.metadata?.river_tier === 'tributary';
}

/**
 * SahiTick Semantic Color System tuned for warm editorial parchment & Esri Relief tiles.
 * Guarantees overlapping geographic, resource, ecological, historical & CA layers stay visually distinct.
 */
export const SEMANTIC_COLORS = {
  himalayanRiver: '#0369A1', // Deep Cobalt / Sapphire
  himalayanRiverGlow: '#38BDF8',
  peninsularRiver: '#0F766E', // Rich Teal
  peninsularRiverGlow: '#2DD4BF',
  mountainRidge: '#B45309', // Warm Burnt Terracotta
  mountainCrest: '#D97706',
  plateauOlive: '#A16207', // Hatched Olive-Gold
  passPeakIndigo: '#4338CA', // Deep Indigo / Slate
  damSteelBlue: '#0284C7', // Steel Blue Dam
  coastCyan: '#0E7490', // Coastal / Gulf Deep Cyan
  mineralCopper: '#78350F', // Deep Charcoal/Copper Pickaxe
  energyAmber: '#C2410C', // Amber-Orange Energy / Nuclear
  portNavy: '#1E3A8A', // Navy Anchor / National Waterways
  tribeSienna: '#9A3412', // Warm Ochre / Sienna Tribes & PVTGs
  soilMoss: '#4D7C0F', // Editorial Moss
  corridorSlate: '#475569', // Industrial Corridor Slate
  envEmerald: '#15803D', // SahiTick Emerald (Tiger Reserves & Parks)
  envLagoon: '#0D9488', // Lagoon Teal (Ramsar & Biosphere)
  envMarine: '#047857', // Deep Forest Emerald (Elephant & Marine)
  historyMaroon: '#9F1239', // Heritage Maroon
  historyBronze: '#92400E', // Antique Bronze
  historyPlum: '#9333EA', // Bhakti / Sufi Plum
  historyRevolt: '#BE123C', // Tribal / Peasant Revolt Crimson
  placesInNewsCoral: '#E11D48', // Crisp Coral-Red
  warmCurrentCrimson: '#DC2626', // Warm Ocean Current Crimson
  coldCurrentCerulean: '#0284C7', // Cold Ocean Current Cerulean
  desertGold: '#D97706', // Deserts & Grasslands
  worldMineralGraphite: '#57534E', // World Minerals & Industry
  recallGold: '#D97706', // Bright SahiTick Amber-Gold glow
  recallGoldGlow: '#F59E0B',
  straitCobalt: '#1D4ED8',
  lakeCerulean: '#0891B2',
} as const;

export function getSemanticFeaturePalette(
  loc: MapLocationWithQuestions
): SemanticFeaturePalette {
  // 0. Ocean Currents & Local Winds (Warm Crimson vs Cold Cerulean)
  if (
    loc.sub_category === 'ocean_currents_winds' ||
    loc.metadata?.feature_type === 'ocean_current'
  ) {
    const isCold = loc.metadata?.current_type === 'cold';
    const isLineCurrent = Boolean(loc.geojson_path);
    return {
      stroke: isCold
        ? SEMANTIC_COLORS.coldCurrentCerulean
        : SEMANTIC_COLORS.warmCurrentCrimson,
      glow: isCold ? '#38BDF8' : '#F87171',
      badgeColor: isCold
        ? SEMANTIC_COLORS.coldCurrentCerulean
        : SEMANTIC_COLORS.warmCurrentCrimson,
      kindLabel: isLineCurrent
        ? isCold
          ? 'Cold Ocean Current'
          : 'Warm Ocean Current'
        : isCold
          ? 'Cold Local Wind'
          : 'Warm Local Wind',
      kindLabelHi: isLineCurrent
        ? isCold
          ? 'शीत महासागरीय धारा'
          : 'उष्ण महासागरीय धारा'
        : isCold
          ? 'शीत स्थानीय पवन'
          : 'उष्ण स्थानीय पवन',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
      isWarmCurrent: !isCold && isLineCurrent,
      isColdCurrent: isCold && isLineCurrent,
    };
  }

  // 1. National Waterways (Navy Anchor flowing polylines)
  if (isWaterwayFeature(loc)) {
    return {
      stroke: SEMANTIC_COLORS.portNavy,
      glow: '#60A5FA',
      badgeColor: SEMANTIC_COLORS.portNavy,
      kindLabel: 'National Waterway',
      kindLabelHi: 'राष्ट्रीय जलमार्ग',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
      isWaterway: true,
    };
  }

  const isRiver = isRiverFeature(loc);
  const isHimalayan = isRiver && isHimalayanRiverLocation(loc);
  const isPeninsular = isRiver && !isHimalayan;
  const isPass = isPassFeature(loc);
  const isPeakOrGlacier = isPeakOrGlacierFeature(loc);

  if (isHimalayan) {
    return {
      stroke: SEMANTIC_COLORS.himalayanRiver,
      glow: SEMANTIC_COLORS.himalayanRiverGlow,
      badgeColor: SEMANTIC_COLORS.himalayanRiver,
      kindLabel: 'Himalayan River',
      kindLabelHi: 'हिमालयी नदी',
      isHimalayanRiver: true,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (isPeninsular) {
    return {
      stroke: SEMANTIC_COLORS.peninsularRiver,
      glow: SEMANTIC_COLORS.peninsularRiverGlow,
      badgeColor: SEMANTIC_COLORS.peninsularRiver,
      kindLabel: loc.region === 'world' ? 'World River' : 'Peninsular River',
      kindLabelHi: loc.region === 'world' ? 'विश्व नदी' : 'प्रायद्वीपीय नदी',
      isHimalayanRiver: false,
      isPeninsularRiver: true,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (isPolygonFeature(loc)) {
    const isDesert = loc.sub_category === 'deserts_grasslands';
    const isSoil = loc.sub_category === 'soils_vegetation';
    const color = isDesert
      ? SEMANTIC_COLORS.desertGold
      : isSoil
        ? SEMANTIC_COLORS.soilMoss
        : SEMANTIC_COLORS.plateauOlive;
    return {
      stroke: color,
      glow: '#CA8A04',
      fill: color,
      badgeColor: color,
      kindLabel: isDesert
        ? 'Desert / Grassland'
        : isSoil
          ? 'Soil / Vegetation Zone'
          : 'Plateau / Region',
      kindLabelHi: isDesert
        ? 'मरुस्थल / घास मैदान'
        : isSoil
          ? 'मृदा / वनस्पति क्षेत्र'
          : 'पठार / क्षेत्र',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'dams_reservoirs' || loc.metadata?.feature_type === 'dam') {
    return {
      stroke: SEMANTIC_COLORS.damSteelBlue,
      glow: '#38BDF8',
      badgeColor: SEMANTIC_COLORS.damSteelBlue,
      kindLabel: 'Dam & Hydro Project',
      kindLabelHi: 'बांध व जलविद्युत परियोजना',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (isPass || isPeakOrGlacier) {
    return {
      stroke: SEMANTIC_COLORS.passPeakIndigo,
      glow: '#818CF8',
      badgeColor: SEMANTIC_COLORS.passPeakIndigo,
      kindLabel: isPass ? 'Mountain Pass' : 'Peak / Glacier',
      kindLabelHi: isPass ? 'पर्वतीय दर्रा' : 'शिखर / ग्लेशियर',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass,
      isPeakOrGlacier,
    };
  }

  if (loc.sub_category === 'coasts_gulfs_glaciers') {
    return {
      stroke: SEMANTIC_COLORS.coastCyan,
      glow: '#22D3EE',
      badgeColor: SEMANTIC_COLORS.coastCyan,
      kindLabel:
        loc.metadata?.feature_type === 'gulf'
          ? 'Gulf / Strait'
          : 'Coast / Glacier',
      kindLabelHi:
        loc.metadata?.feature_type === 'gulf'
          ? 'खाड़ी / जलसंधि'
          : 'तट / ग्लेशियर',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (
    isMountainRidgeFeature(loc) ||
    loc.sub_category === 'mountains_passes' ||
    loc.sub_category === 'world_mountains_plateaus'
  ) {
    return {
      stroke: SEMANTIC_COLORS.mountainRidge,
      glow: '#F59E0B',
      crest: SEMANTIC_COLORS.mountainCrest,
      badgeColor: SEMANTIC_COLORS.mountainRidge,
      kindLabel: 'Mountain Range',
      kindLabelHi: 'पर्वत श्रेणी',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  // Human & Economic / Resource Geography
  if (loc.sub_category === 'minerals_belts') {
    return {
      stroke: SEMANTIC_COLORS.mineralCopper,
      glow: '#D97706',
      badgeColor: SEMANTIC_COLORS.mineralCopper,
      kindLabel: 'Mineral Belt',
      kindLabelHi: 'खनिज क्षेत्र',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'energy_nuclear_oil') {
    return {
      stroke: SEMANTIC_COLORS.energyAmber,
      glow: '#FB923C',
      badgeColor: SEMANTIC_COLORS.energyAmber,
      kindLabel: 'Energy / Nuclear / Oil',
      kindLabelHi: 'ऊर्जा / परमाणु / तेल',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'ports_waterways') {
    return {
      stroke: SEMANTIC_COLORS.portNavy,
      glow: '#60A5FA',
      badgeColor: SEMANTIC_COLORS.portNavy,
      kindLabel: 'Major Port',
      kindLabelHi: 'प्रमुख बंदरगाह',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'tribes_demographics') {
    return {
      stroke: SEMANTIC_COLORS.tribeSienna,
      glow: '#FDBA74',
      badgeColor: SEMANTIC_COLORS.tribeSienna,
      kindLabel: loc.metadata?.tribe_status?.toUpperCase().includes('PVTG')
        ? 'PVTG Tribe'
        : 'Tribe / Community',
      kindLabelHi: loc.metadata?.tribe_status?.toUpperCase().includes('PVTG')
        ? 'PVTG जनजाति'
        : 'जनजाति / समुदाय',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'soils_vegetation') {
    return {
      stroke: SEMANTIC_COLORS.soilMoss,
      glow: '#A3E635',
      badgeColor: SEMANTIC_COLORS.soilMoss,
      kindLabel: 'Soil & Vegetation',
      kindLabelHi: 'मृदा व वनस्पति',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'industrial_corridors') {
    return {
      stroke: SEMANTIC_COLORS.corridorSlate,
      glow: '#94A3B8',
      badgeColor: SEMANTIC_COLORS.corridorSlate,
      kindLabel: 'Industrial Corridor',
      kindLabelHi: 'औद्योगिक गलियारा',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (
    loc.sub_category === 'lakes' ||
    loc.sub_category === 'world_rivers_lakes' ||
    loc.metadata?.feature_type === 'lake'
  ) {
    return {
      stroke: SEMANTIC_COLORS.lakeCerulean,
      glow: '#22D3EE',
      badgeColor: SEMANTIC_COLORS.lakeCerulean,
      kindLabel: 'Major Lake',
      kindLabelHi: 'प्रमुख झील',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (
    loc.sub_category === 'islands_channels' ||
    loc.metadata?.feature_type === 'island_channel'
  ) {
    return {
      stroke: SEMANTIC_COLORS.straitCobalt,
      glow: '#60A5FA',
      badgeColor: SEMANTIC_COLORS.straitCobalt,
      kindLabel: 'Island / Channel',
      kindLabelHi: 'द्वीप / चैनल',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'straits_seas') {
    return {
      stroke: SEMANTIC_COLORS.straitCobalt,
      glow: '#60A5FA',
      badgeColor: SEMANTIC_COLORS.straitCobalt,
      kindLabel: 'Strait / Sea',
      kindLabelHi: 'जलडमरूमध्य / सागर',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'deserts_grasslands') {
    return {
      stroke: SEMANTIC_COLORS.desertGold,
      glow: '#FBBF24',
      badgeColor: SEMANTIC_COLORS.desertGold,
      kindLabel: 'Desert / Grassland',
      kindLabelHi: 'मरुस्थल / घास मैदान',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'world_minerals_industry') {
    return {
      stroke: SEMANTIC_COLORS.worldMineralGraphite,
      glow: '#A8A29E',
      badgeColor: SEMANTIC_COLORS.worldMineralGraphite,
      kindLabel: 'World Minerals / Industry',
      kindLabelHi: 'विश्व खनिज / उद्योग',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.sub_category === 'world_physical') {
    return {
      stroke: SEMANTIC_COLORS.plateauOlive,
      glow: '#D97706',
      badgeColor: SEMANTIC_COLORS.plateauOlive,
      kindLabel: 'World Physical',
      kindLabelHi: 'विश्व भौतिक',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.subject_pillar === 'environment') {
    const isRamsar = loc.sub_category === 'ramsar_biosphere';
    const isMarine = loc.sub_category === 'elephant_marine_reserves';
    const color = isRamsar
      ? SEMANTIC_COLORS.envLagoon
      : isMarine
        ? SEMANTIC_COLORS.envMarine
        : SEMANTIC_COLORS.envEmerald;
    return {
      stroke: color,
      glow: isRamsar ? '#2DD4BF' : '#34D399',
      badgeColor: color,
      kindLabel: isRamsar
        ? 'Ramsar & Biosphere'
        : isMarine
          ? 'Elephant / Marine Reserve'
          : 'Reserve / Park',
      kindLabelHi: isRamsar
        ? 'रामसर व बायोस्फीयर'
        : isMarine
          ? 'हाथी / समुद्री रिज़र्व'
          : 'रिज़र्व / उद्यान',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.subject_pillar === 'history_culture') {
    const useBronze =
      loc.sub_category === 'ivc_prehistoric' ||
      loc.sub_category === 'ashokan_buddhist_jain' ||
      loc.sub_category === 'ancient_ports' ||
      loc.sub_category === 'mahajanapadas_capitals';
    const usePlum = loc.sub_category === 'bhakti_sufi_medieval';
    const useRevolt = loc.sub_category === 'tribal_peasant_revolts';
    const color = usePlum
      ? SEMANTIC_COLORS.historyPlum
      : useRevolt
        ? SEMANTIC_COLORS.historyRevolt
        : useBronze
          ? SEMANTIC_COLORS.historyBronze
          : SEMANTIC_COLORS.historyMaroon;
    return {
      stroke: color,
      glow: useBronze ? '#D97706' : usePlum ? '#C084FC' : '#FB7185',
      badgeColor: color,
      kindLabel: 'History & Culture',
      kindLabelHi: 'इतिहास व कला',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  if (loc.subject_pillar === 'current_affairs') {
    return {
      stroke: SEMANTIC_COLORS.placesInNewsCoral,
      glow: '#FB7185',
      badgeColor: SEMANTIC_COLORS.placesInNewsCoral,
      kindLabel: 'Places in News',
      kindLabelHi: 'चर्चा में स्थान',
      isHimalayanRiver: false,
      isPeninsularRiver: false,
      isPass: false,
      isPeakOrGlacier: false,
    };
  }

  return {
    stroke: SEMANTIC_COLORS.himalayanRiver,
    glow: SEMANTIC_COLORS.himalayanRiverGlow,
    badgeColor: SEMANTIC_COLORS.himalayanRiver,
    kindLabel: 'Atlas Feature',
    kindLabelHi: 'मानचित्र स्थान',
    isHimalayanRiver: false,
    isPeninsularRiver: false,
    isPass: false,
    isPeakOrGlacier: false,
  };
}

export function getSubCategorySwatchColor(subCategory: MapSubCategory): string {
  switch (subCategory) {
    case 'rivers':
      return SEMANTIC_COLORS.himalayanRiver;
    case 'mountains_passes':
    case 'world_mountains_plateaus':
      return SEMANTIC_COLORS.mountainRidge;
    case 'plateaus':
    case 'world_physical':
      return SEMANTIC_COLORS.plateauOlive;
    case 'lakes':
    case 'world_rivers_lakes':
      return SEMANTIC_COLORS.lakeCerulean;
    case 'islands_channels':
    case 'straits_seas':
      return SEMANTIC_COLORS.straitCobalt;
    case 'dams_reservoirs':
      return SEMANTIC_COLORS.damSteelBlue;
    case 'coasts_gulfs_glaciers':
      return SEMANTIC_COLORS.coastCyan;
    case 'minerals_belts':
      return SEMANTIC_COLORS.mineralCopper;
    case 'energy_nuclear_oil':
      return SEMANTIC_COLORS.energyAmber;
    case 'ports_waterways':
      return SEMANTIC_COLORS.portNavy;
    case 'tribes_demographics':
      return SEMANTIC_COLORS.tribeSienna;
    case 'soils_vegetation':
      return SEMANTIC_COLORS.soilMoss;
    case 'industrial_corridors':
      return SEMANTIC_COLORS.corridorSlate;
    case 'tiger_reserves':
    case 'national_parks':
      return SEMANTIC_COLORS.envEmerald;
    case 'ramsar_biosphere':
      return SEMANTIC_COLORS.envLagoon;
    case 'elephant_marine_reserves':
      return SEMANTIC_COLORS.envMarine;
    case 'ivc_prehistoric':
    case 'ashokan_buddhist_jain':
    case 'ancient_ports':
    case 'mahajanapadas_capitals':
      return SEMANTIC_COLORS.historyBronze;
    case 'bhakti_sufi_medieval':
      return SEMANTIC_COLORS.historyPlum;
    case 'tribal_peasant_revolts':
      return SEMANTIC_COLORS.historyRevolt;
    case 'temples_unesco':
    case 'modern_history':
      return SEMANTIC_COLORS.historyMaroon;
    case 'deserts_grasslands':
      return SEMANTIC_COLORS.desertGold;
    case 'ocean_currents_winds':
      return SEMANTIC_COLORS.warmCurrentCrimson;
    case 'world_minerals_industry':
      return SEMANTIC_COLORS.worldMineralGraphite;
    case 'places_in_news_india':
    case 'places_in_news_world':
      return SEMANTIC_COLORS.placesInNewsCoral;
  }
}

// ============================================================================
// Atlas Flashcard Weak-List Persistence & Mistake Vault Sync
// ============================================================================

export function loadAtlasWeakLocations(): Record<string, AtlasWeakLocationEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ATLAS_WEAK_LIST_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, AtlasWeakLocationEntry>;
  } catch {
    return {};
  }
}

export function recordAtlasWeakLocationLocal(
  loc: MapLocationWithQuestions
): Record<string, AtlasWeakLocationEntry> {
  const existing = loadAtlasWeakLocations();
  const prev = existing[loc.id];
  const updated: Record<string, AtlasWeakLocationEntry> = {
    ...existing,
    [loc.id]: {
      locationId: loc.id,
      slug: loc.slug,
      name: loc.name,
      name_hi: loc.name_hi,
      subCategory: loc.sub_category,
      missedCount: (prev?.missedCount ?? 0) + 1,
      lastMissedAt: new Date().toISOString(),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        ATLAS_WEAK_LIST_STORAGE_KEY,
        JSON.stringify(updated)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return updated;
}

export function removeAtlasWeakLocationLocal(
  locationId: string
): Record<string, AtlasWeakLocationEntry> {
  const existing = loadAtlasWeakLocations();
  if (!(locationId in existing)) return existing;
  const next = { ...existing };
  delete next[locationId];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        ATLAS_WEAK_LIST_STORAGE_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

/**
 * Saves a missed Flashcard Recall location to the local Atlas Weak-List
 * AND syncs its linked questions (if any) into SahiTick's Mistake Vault
 * as a missed recall signal so it surfaces automatically in /mistake-vault.
 */
export async function saveMissedRecallToMistakeVault(
  loc: MapLocationWithQuestions
): Promise<{ syncedVaultQuestions: number }> {
  recordAtlasWeakLocationLocal(loc);

  if (!loc.linked_questions || loc.linked_questions.length === 0) {
    return { syncedVaultQuestions: 0 };
  }

  try {
    const linked = loc.linked_questions.slice(0, 3);
    const liveTelemetryList = linked.map((q, idx) => {
      // Pick a deterministic non-correct option so diagnostic engine records a Mistake Vault leak
      const wrongOpt =
        q.options.find((o) => o.key !== q.correct_option)?.key ?? 'A';
      return {
        question_id: q.id,
        question_order: idx,
        time_spent_ms: 12000,
        first_click_ms: 9000,
        statement_marks: {},
        eliminated_options: [],
        option_switch_history: [{ option: wrongOpt, at_ms: 9000 }],
        confidence_tag: null,
        selected_option: wrongOpt,
        marked_for_review: true,
        visited: true,
        practice_checked: true,
      };
    });

    await submitInlinePracticeAttempt({
      sessionTitle: `Atlas Recall Leak: ${loc.name}`,
      sessionSource: 'MAPPING',
      microThemeId: null,
      questions: linked,
      liveTelemetryList,
      startedAt: new Date(Date.now() - 15_000).toISOString(),
    });

    return { syncedVaultQuestions: linked.length };
  } catch {
    return { syncedVaultQuestions: 0 };
  }
}
