import type { AtlasTab } from '@/components/mapping/AtlasSidebar';
import {
  isHimalayanRiverLocation,
  loadAtlasWeakLocations,
  recordAtlasWeakLocationLocal,
  removeAtlasWeakLocationLocal,
} from '@/lib/atlasPalette';
import { matchesWorldContinent } from '@/lib/mappingData';
import type { AtlasTourPillar } from '@/lib/atlasTours';
import type { Profile } from '@/types/diagnostic';
import type {
  MapLocationWithQuestions,
  MapSubCategory,
  WorldContinent,
} from '@/types/mapping';

// ============================================================================
// 1. Per-User Persistent Atlas Mastery Store (Zero SQL Migrations)
// ============================================================================

const MASTERY_STORAGE_PREFIX = 'sahitick_atlas_mastery_v1:';

export interface AtlasMasteryState {
  masteredSlugs: string[];
  weakSlugs: string[];
  completedTours: string[];
  streakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD
}

const EMPTY_MASTERY_STATE: AtlasMasteryState = {
  masteredSlugs: [],
  weakSlugs: [],
  completedTours: [],
  streakDays: 0,
  lastActiveDate: null,
};

export function getAtlasUserScopeKey(
  profile: Profile | null | undefined
): string {
  const email = profile?.email?.trim().toLowerCase();
  if (email) return email;
  if (profile?.id) return profile.id;
  return 'guest';
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

function bumpStreak(state: AtlasMasteryState): {
  streakDays: number;
  lastActiveDate: string;
} {
  const today = getLocalDateKey();
  if (state.lastActiveDate === today) {
    return {
      streakDays: Math.max(1, state.streakDays),
      lastActiveDate: today,
    };
  }
  const yesterday = getYesterdayDateKey();
  if (state.lastActiveDate === yesterday) {
    return {
      streakDays: Math.max(1, state.streakDays) + 1,
      lastActiveDate: today,
    };
  }
  return {
    streakDays: 1,
    lastActiveDate: today,
  };
}

function dedupeStrings(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item.trim() && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function loadAtlasMastery(userScope: string): AtlasMasteryState {
  if (typeof window === 'undefined') return { ...EMPTY_MASTERY_STATE };
  try {
    const raw = window.localStorage.getItem(
      `${MASTERY_STORAGE_PREFIX}${userScope}`
    );
    const parsed = raw ? (JSON.parse(raw) as Partial<AtlasMasteryState>) : null;
    const masteredSlugs = dedupeStrings(parsed?.masteredSlugs);
    const masteredSet = new Set(masteredSlugs);

    // Also pull in any legacy local weak-list slugs not yet mastered (graceful migration)
    const legacyWeak = loadAtlasWeakLocations();
    const legacySlugs = Object.values(legacyWeak)
      .map((e) => e.slug)
      .filter((s) => Boolean(s) && !masteredSet.has(s));

    const weakSlugs = dedupeStrings([
      ...dedupeStrings(parsed?.weakSlugs).filter((s) => !masteredSet.has(s)),
      ...(raw ? [] : legacySlugs),
    ]);

    return {
      masteredSlugs,
      weakSlugs,
      completedTours: dedupeStrings(parsed?.completedTours),
      streakDays:
        typeof parsed?.streakDays === 'number' && parsed.streakDays >= 0
          ? Math.floor(parsed.streakDays)
          : 0,
      lastActiveDate:
        typeof parsed?.lastActiveDate === 'string'
          ? parsed.lastActiveDate
          : null,
    };
  } catch {
    return { ...EMPTY_MASTERY_STATE };
  }
}

export function saveAtlasMastery(
  userScope: string,
  state: AtlasMasteryState
): AtlasMasteryState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        `${MASTERY_STORAGE_PREFIX}${userScope}`,
        JSON.stringify(state)
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return state;
}

export function recordAtlasMasteredLocations(
  userScope: string,
  locs: MapLocationWithQuestions[]
): AtlasMasteryState {
  const prev = loadAtlasMastery(userScope);
  if (locs.length === 0) return prev;

  const masteredSet = new Set(prev.masteredSlugs);
  const weakSet = new Set(prev.weakSlugs);
  for (const loc of locs) {
    masteredSet.add(loc.slug);
    weakSet.delete(loc.slug);
    removeAtlasWeakLocationLocal(loc.id);
  }

  const streak = bumpStreak(prev);
  return saveAtlasMastery(userScope, {
    ...prev,
    masteredSlugs: Array.from(masteredSet),
    weakSlugs: Array.from(weakSet),
    ...streak,
  });
}

export function recordAtlasWeakLocations(
  userScope: string,
  locs: MapLocationWithQuestions[]
): AtlasMasteryState {
  const prev = loadAtlasMastery(userScope);
  if (locs.length === 0) return prev;

  const masteredSet = new Set(prev.masteredSlugs);
  const weakSet = new Set(prev.weakSlugs);
  for (const loc of locs) {
    weakSet.add(loc.slug);
    masteredSet.delete(loc.slug);
    recordAtlasWeakLocationLocal(loc);
  }

  const streak = bumpStreak(prev);
  return saveAtlasMastery(userScope, {
    ...prev,
    masteredSlugs: Array.from(masteredSet),
    weakSlugs: Array.from(weakSet),
    ...streak,
  });
}

export function recordAtlasTourCompleted(
  userScope: string,
  tourId: string
): AtlasMasteryState {
  const prev = loadAtlasMastery(userScope);
  const completedSet = new Set(prev.completedTours);
  completedSet.add(tourId);
  const streak = bumpStreak(prev);
  return saveAtlasMastery(userScope, {
    ...prev,
    completedTours: Array.from(completedSet),
    ...streak,
  });
}

// ============================================================================
// 2. 14-Day Guided UPSC Mapping Study Plan (Covers All 6 Atlas Tabs!)
// ============================================================================

export type RoadmapDayScopeFilter =
  | 'himalayan_rivers'
  | 'peninsular_rivers'
  | 'himalayan_mountains'
  | 'peninsular_physical'
  | 'day5_infra_minerals'
  | 'day6_energy_tribes'
  | 'day7_parks_tigers'
  | 'day8_ramsar_biosphere'
  | 'day9_ancient_ivc'
  | 'day10_art_medieval'
  | 'day11_modern_revolts'
  | 'day12_world_west_asia_europe'
  | 'day13_world_africa_americas_currents'
  | 'day14_news_2026';

export interface MappingRoadmapDay {
  day: number;
  title: string;
  titleHi: string;
  focusTag: string;
  description: string;
  estimatedMinutes: number;
  targetTab: AtlasTab;
  worldContinent?: WorldContinent;
  layers: MapSubCategory[];
  scopeFilter: RoadmapDayScopeFilter;
  /** Subject pillar badge (India Geo / Human & Econ / Environment / History / World Atlas / In News) */
  pillar: AtlasTourPillar;
  /** Curated Guided Story Tour ID linked to this day (every day has one) */
  tourId: string;
  /** Day 1 is free for visitors to preview the 14-day workflow */
  isFreePreview: boolean;
}

export const MAPPING_ROADMAP_DAYS: MappingRoadmapDay[] = [
  {
    day: 1,
    title: 'Himalayan Rivers — Indus & Ganga–Yamuna–Chambal',
    titleHi: 'हिमालयी नदियाँ — सिंधु व गंगा–यमुना–चंबल तंत्र',
    focusTag: 'India Physical · Drainage I',
    description:
      'Indus & Panch-Nad (IWT 1960), Panch Prayag, Ganga left/right banks, Yamuna C-S-B-K, Son, Damodar & Brahmaputra.',
    estimatedMinutes: 25,
    targetTab: 'india_geo',
    layers: ['rivers'],
    scopeFilter: 'himalayan_rivers',
    pillar: 'india_geo',
    tourId: 'indus-panch-nad',
    isFreePreview: true,
  },
  {
    day: 2,
    title: 'Peninsular Rivers — West-Flowing, Gujarat & East-Flowing',
    titleHi: 'प्रायद्वीपीय नदियाँ — पश्चिम व पूर्व प्रवाही बेसिन',
    focusTag: 'India Physical · Drainage II',
    description:
      'Luni, Mahi (2× Tropic of Cancer), Narmada–Tapi rifts, Mahanadi, Godavari (Pranhita/Manjira), Krishna & Kaveri.',
    estimatedMinutes: 25,
    targetTab: 'india_geo',
    layers: ['rivers'],
    scopeFilter: 'peninsular_rivers',
    pillar: 'india_geo',
    tourId: 'peninsular-rivers-west-east',
    isFreePreview: false,
  },
  {
    day: 3,
    title: 'Himalayas, Trans-Himalayas, Passes, Peaks & Glaciers',
    titleHi: 'हिमालय, ट्रांस-हिमालय, दर्रे, शिखर व ग्लेशियर',
    focusTag: 'India Physical · Relief I',
    description:
      'K-L-Z-P-D-S order, Siachen/Nubra, Zoji La to Sela W→E passes, K2 vs Kanchenjunga vs Nanda Devi & Arunachal hills.',
    estimatedMinutes: 25,
    targetTab: 'india_geo',
    layers: ['mountains_passes', 'coasts_gulfs_glaciers'],
    scopeFilter: 'himalayan_mountains',
    pillar: 'india_geo',
    tourId: 'himalayas-peninsular-hills-ns',
    isFreePreview: false,
  },
  {
    day: 4,
    title: 'Peninsular Hills (N→S), Plateaus, Lakes, Coasts & Islands',
    titleHi: 'प्रायद्वीपीय पहाड़ियाँ, पठार, झीलें, तट व द्वीप',
    focusTag: 'India Physical · Relief II',
    description:
      'Aravalli → Satpura → Satmala/Ajanta → Nilgiri/Anamudi, Eastern Ghats N→S, 9 Plateaus, Major Lakes & 8°/9°/10° Channels.',
    estimatedMinutes: 30,
    targetTab: 'india_geo',
    layers: [
      'mountains_passes',
      'plateaus',
      'lakes',
      'coasts_gulfs_glaciers',
      'islands_channels',
    ],
    scopeFilter: 'peninsular_physical',
    pillar: 'india_geo',
    tourId: 'himalayas-peninsular-hills-ns',
    isFreePreview: false,
  },
  {
    day: 5,
    title: 'India Dams, Major Ports, National Waterways & Mineral Belts',
    titleHi: 'बांध, प्रमुख बंदरगाह, राष्ट्रीय जलमार्ग व खनिज पेटियाँ',
    focusTag: 'Human & Economic I',
    description:
      'West vs East Coast Ports N→S, NW-1/2/3, Singbhum/Bailadila iron, Jharia coal, Jaduguda uranium & key river dams.',
    estimatedMinutes: 25,
    targetTab: 'human_econ',
    layers: ['dams_reservoirs', 'ports_waterways', 'minerals_belts'],
    scopeFilter: 'day5_infra_minerals',
    pillar: 'human_economic',
    tourId: 'mineral-belts-industrial-spine',
    isFreePreview: false,
  },
  {
    day: 6,
    title: 'Nuclear Plants, Oilfields, Tribes & PVTGs of India',
    titleHi: 'परमाणु संयंत्र, तेल क्षेत्र, जनजातियाँ व PVTG',
    focusTag: 'Human & Economic II',
    description:
      'All 7 operational nuclear stations N→S, offshore/onshore oil basins, 75 PVTGs hotspots, soils & industrial corridors.',
    estimatedMinutes: 20,
    targetTab: 'human_econ',
    layers: [
      'energy_nuclear_oil',
      'tribes_demographics',
      'soils_vegetation',
      'industrial_corridors',
    ],
    scopeFilter: 'day6_energy_tribes',
    pillar: 'human_economic',
    tourId: 'nuclear-plants-oilfields',
    isFreePreview: false,
  },
  {
    day: 7,
    title: "National Parks & India's 58 Tiger Reserves (Park ↔ River Links)",
    titleHi: 'राष्ट्रीय उद्यान व भारत के 58 टाइगर रिज़र्व',
    focusTag: 'Environment · Wildlife I',
    description:
      'Corbett, Kaziranga, Kanha, Panna (Ken), Madhav (58th TR), Ratapani (57th), Sathyamangalam & flagship IUCN habitats.',
    estimatedMinutes: 30,
    targetTab: 'environment',
    layers: ['tiger_reserves', 'national_parks'],
    scopeFilter: 'day7_parks_tigers',
    pillar: 'environment',
    tourId: 'tiger-reserves-passing-rivers',
    isFreePreview: false,
  },
  {
    day: 8,
    title: "India's Ramsar Sites, Biosphere, Elephant & Marine Reserves",
    titleHi: 'रामसर आर्द्रभूमियाँ, बायोस्फीयर, हाथी व समुद्री रिज़र्व',
    focusTag: 'Environment · Wildlife II',
    description:
      '18 Biosphere Reserves (MAB UNESCO), high-yield Ramsar wetlands, Project Elephant corridors & marine sanctuaries.',
    estimatedMinutes: 25,
    targetTab: 'environment',
    layers: ['ramsar_biosphere', 'elephant_marine_reserves'],
    scopeFilter: 'day8_ramsar_biosphere',
    pillar: 'environment',
    tourId: 'ramsar-biosphere-reserves',
    isFreePreview: false,
  },
  {
    day: 9,
    title: 'Ancient History — IVC, 16 Mahajanapadas & Ashokan Edicts',
    titleHi: 'प्राचीन इतिहास — सिंधु सभ्यता, 16 महाजनपद व अशोक अभिलेख',
    focusTag: 'History & Culture I',
    description:
      'Mehrgarh → Harappa/Dholavira/Lothal, all 16 Mahajanapadas (Assaka south of Vindhyas!), Maski, Dhauli & Sanchi.',
    estimatedMinutes: 30,
    targetTab: 'history',
    layers: [
      'ivc_prehistoric',
      'mahajanapadas_capitals',
      'ashokan_buddhist_jain',
    ],
    scopeFilter: 'day9_ancient_ivc',
    pillar: 'history_culture',
    tourId: 'ivc-prehistoric-sites',
    isFreePreview: false,
  },
  {
    day: 10,
    title: 'Art, Architecture & Medieval — Caves, Temples, Ports & Bhakti/Sufi',
    titleHi: 'कला, स्थापत्य व मध्यकाल — मंदिर, प्राचीन बंदरगाह व भक्ति/सूफ़ी',
    focusTag: 'History & Culture II',
    description:
      'Ajanta/Ellora, Hampi, Chola/Pallava/Chalukya temples, Muziris/Arikamedu ancient ports & Bhakti–Sufi shrines.',
    estimatedMinutes: 25,
    targetTab: 'history',
    layers: ['temples_unesco', 'ancient_ports', 'bhakti_sufi_medieval'],
    scopeFilter: 'day10_art_medieval',
    pillar: 'history_culture',
    tourId: 'caves-temples-unesco-heritage',
    isFreePreview: false,
  },
  {
    day: 11,
    title: 'Modern History — Tribal, Peasant & 1857 Revolt Centers',
    titleHi: 'आधुनिक इतिहास — जनजातीय, किसान व 1857 विद्रोह केंद्र',
    focusTag: 'History & Culture III',
    description:
      'Santhal, Munda, Paika, Moplah, Indigo, Champaran, Bardoli, Dandi, Kakori & key INC session / 1857 centers.',
    estimatedMinutes: 20,
    targetTab: 'history',
    layers: ['modern_history', 'tribal_peasant_revolts'],
    scopeFilter: 'day11_modern_revolts',
    pillar: 'history_culture',
    tourId: 'bhakti-sufi-revolts-1857',
    isFreePreview: false,
  },
  {
    day: 12,
    title: 'World Atlas I — West Asia, Asia & Europe (Seas, Straits & Peaks)',
    titleHi: 'विश्व एटलस I — पश्चिम एशिया, एशिया व यूरोप',
    focusTag: 'World Geography I',
    description:
      'Red Sea (DESSEY), Caspian (TARIK), Black Sea (G-BURR-T), Hormuz, Malacca, Mekong, Levant, Alps & Baltic traps.',
    estimatedMinutes: 30,
    targetTab: 'world',
    worldContinent: 'west_asia',
    layers: [
      'straits_seas',
      'world_rivers_lakes',
      'world_mountains_plateaus',
      'world_physical',
    ],
    scopeFilter: 'day12_world_west_asia_europe',
    pillar: 'world',
    tourId: 'west-asia-red-sea-traps',
    isFreePreview: false,
  },
  {
    day: 13,
    title: 'World Atlas II — Africa, Americas, Oceania, Currents & Grasslands',
    titleHi: 'विश्व एटलस II — अफ़्रीका, अमेरिका, ओशिनिया व महासागरीय धाराएँ',
    focusTag: 'World Geography II',
    description:
      'Rift Lakes N→S (T-V-T-M), Congo & Limpopo 2× crossings, Great Lakes (HOMES), Warm/Cold Currents, Deserts & Lithium Triangle.',
    estimatedMinutes: 30,
    targetTab: 'world',
    worldContinent: 'africa',
    layers: [
      'world_rivers_lakes',
      'ocean_currents_winds',
      'deserts_grasslands',
      'world_mountains_plateaus',
      'world_minerals_industry',
      'world_physical',
    ],
    scopeFilter: 'day13_world_africa_americas_currents',
    pillar: 'world',
    tourId: 'africa-rift-currents-world-peaks',
    isFreePreview: false,
  },
  {
    day: 14,
    title: 'Prelims 2027 — 2025–26 Places in News (India + World) & Revision',
    titleHi: 'प्रीलिम्स 2027 — चर्चा में प्रमुख स्थान (2025–26) व पूर्ण दोहराव',
    focusTag: 'Current Affairs · Capstone',
    description:
      'Sarnath 45th UNESCO, Maratha Forts 44th, Vizhinjam, GERD, Gulf of Aqaba, Muscat CEPA, Point Nemo & Anak Krakatau.',
    estimatedMinutes: 25,
    targetTab: 'news',
    layers: ['places_in_news_india', 'places_in_news_world'],
    scopeFilter: 'day14_news_2026',
    pillar: 'in_news',
    tourId: 'india-places-in-news-2025-26',
    isFreePreview: false,
  },
];

const GANGA_YAMUNA_EXTRA_SLUGS = new Set([
  'chambal-river-system',
  'banas-river-chambal',
  'kali-sindh-river-chambal',
  'parbati-river-chambal',
  'shipra-river-ujjain',
  'sindh-river-yamuna',
  'betwa-river-yamuna',
  'ken-river-yamuna',
  'tons-tamsa-river-yamuna',
  'hindon-river-yamuna',
  'ramganga-river-ganga',
  'gomti-river-ganga',
  'ghaghara-river-ganga',
  'gandak-river-ganga',
  'kosi-river-ganga',
  'mahananda-river-ganga',
  'son-river-system',
  'rihand-river-son',
  'damodar-river-rift',
  'barakar-river-damodar',
  'shyok-river-ladakh',
  'nubra-river-ladakh',
  'zanskar-river-ladakh',
  'kishanganga-neelum-river',
  'ravi-beas-rivers',
  'ravi-river-indus',
  'beas-river-indus',
]);

function isDay1HimalayanRiver(loc: MapLocationWithQuestions): boolean {
  if (loc.region !== 'india' || loc.sub_category !== 'rivers') return false;
  return isHimalayanRiverLocation(loc) || GANGA_YAMUNA_EXTRA_SLUGS.has(loc.slug);
}

function isHimalayanMountainOrGlacier(loc: MapLocationWithQuestions): boolean {
  if (loc.region !== 'india') return false;
  if (
    loc.sub_category !== 'mountains_passes' &&
    loc.sub_category !== 'coasts_gulfs_glaciers'
  ) {
    return false;
  }
  if (loc.metadata?.feature_type === 'glacier') return true;
  if (loc.sub_category === 'coasts_gulfs_glaciers') return false;
  const hay = `${loc.slug} ${loc.name} ${loc.state_or_country ?? ''}`.toLowerCase();
  if (
    hay.includes('himalay') ||
    hay.includes('karakoram') ||
    hay.includes('ladakh') ||
    hay.includes('zanskar') ||
    hay.includes('pir-panjal') ||
    hay.includes('dhauladhar') ||
    hay.includes('shivalik') ||
    hay.includes('siachen') ||
    hay.includes('sikkim') ||
    hay.includes('arunachal') ||
    hay.includes('uttarakhand') ||
    hay.includes('himachal') ||
    hay.includes('kashmir') ||
    hay.includes('purvanchal') ||
    hay.includes('namcha')
  ) {
    return true;
  }
  return loc.lat >= 26.2;
}

export function getRoadmapDayLocations(
  day: MappingRoadmapDay,
  allLocations: MapLocationWithQuestions[]
): MapLocationWithQuestions[] {
  switch (day.scopeFilter) {
    case 'himalayan_rivers':
      return allLocations.filter(isDay1HimalayanRiver);
    case 'peninsular_rivers':
      return allLocations.filter(
        (l) =>
          l.region === 'india' &&
          l.sub_category === 'rivers' &&
          !isDay1HimalayanRiver(l)
      );
    case 'himalayan_mountains':
      return allLocations.filter(isHimalayanMountainOrGlacier);
    case 'peninsular_physical':
      return allLocations.filter(
        (l) =>
          l.region === 'india' &&
          l.subject_pillar === 'geography' &&
          (l.sub_category === 'plateaus' ||
            l.sub_category === 'lakes' ||
            l.sub_category === 'islands_channels' ||
            ((l.sub_category === 'mountains_passes' ||
              l.sub_category === 'coasts_gulfs_glaciers') &&
              !isHimalayanMountainOrGlacier(l)))
      );
    case 'day5_infra_minerals':
      return allLocations.filter(
        (l) =>
          l.region === 'india' &&
          (l.sub_category === 'dams_reservoirs' ||
            l.sub_category === 'ports_waterways' ||
            l.sub_category === 'minerals_belts')
      );
    case 'day6_energy_tribes':
      return allLocations.filter(
        (l) =>
          l.region === 'india' &&
          (l.sub_category === 'energy_nuclear_oil' ||
            l.sub_category === 'tribes_demographics' ||
            l.sub_category === 'soils_vegetation' ||
            l.sub_category === 'industrial_corridors')
      );
    case 'day7_parks_tigers':
      return allLocations.filter(
        (l) =>
          l.sub_category === 'tiger_reserves' ||
          l.sub_category === 'national_parks'
      );
    case 'day8_ramsar_biosphere':
      return allLocations.filter(
        (l) =>
          l.sub_category === 'ramsar_biosphere' ||
          l.sub_category === 'elephant_marine_reserves'
      );
    case 'day9_ancient_ivc':
      return allLocations.filter(
        (l) =>
          l.sub_category === 'ivc_prehistoric' ||
          l.sub_category === 'mahajanapadas_capitals' ||
          l.sub_category === 'ashokan_buddhist_jain'
      );
    case 'day10_art_medieval':
      return allLocations.filter(
        (l) =>
          l.sub_category === 'temples_unesco' ||
          l.sub_category === 'ancient_ports' ||
          l.sub_category === 'bhakti_sufi_medieval'
      );
    case 'day11_modern_revolts':
      return allLocations.filter(
        (l) =>
          l.sub_category === 'modern_history' ||
          l.sub_category === 'tribal_peasant_revolts'
      );
    case 'day12_world_west_asia_europe':
      return allLocations.filter(
        (l) =>
          l.region === 'world' &&
          l.subject_pillar === 'geography' &&
          (matchesWorldContinent(l, 'west_asia') ||
            matchesWorldContinent(l, 'asia') ||
            matchesWorldContinent(l, 'europe'))
      );
    case 'day13_world_africa_americas_currents':
      return allLocations.filter(
        (l) =>
          l.region === 'world' &&
          l.subject_pillar === 'geography' &&
          !(
            matchesWorldContinent(l, 'west_asia') ||
            matchesWorldContinent(l, 'asia') ||
            matchesWorldContinent(l, 'europe')
          )
      );
    case 'day14_news_2026':
      return allLocations.filter(
        (l) => l.subject_pillar === 'current_affairs'
      );
  }
}

export interface RoadmapDayProgress {
  day: MappingRoadmapDay;
  locations: MapLocationWithQuestions[];
  totalCount: number;
  masteredCount: number;
  weakCount: number;
  pct: number;
  isComplete: boolean;
}

export interface RoadmapOverallSummary {
  totalLocations: number;
  totalMastered: number;
  overallPct: number;
  recommendedDay: number;
  completedDaysCount: number;
  days: RoadmapDayProgress[];
}

export function computeRoadmapSummary(
  allLocations: MapLocationWithQuestions[],
  mastery: AtlasMasteryState
): RoadmapOverallSummary {
  const masteredSet = new Set(mastery.masteredSlugs);
  const weakSet = new Set(mastery.weakSlugs);

  const days: RoadmapDayProgress[] = MAPPING_ROADMAP_DAYS.map((day) => {
    const locs = getRoadmapDayLocations(day, allLocations);
    const totalCount = locs.length;
    const masteredCount = locs.filter((l) => masteredSet.has(l.slug)).length;
    const weakCount = locs.filter((l) => weakSet.has(l.slug)).length;
    const pct =
      totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
    return {
      day,
      locations: locs,
      totalCount,
      masteredCount,
      weakCount,
      pct,
      isComplete: totalCount > 0 && masteredCount >= totalCount,
    };
  });

  const totalLocations = allLocations.length;
  const totalMastered = allLocations.filter((l) =>
    masteredSet.has(l.slug)
  ).length;
  const overallPct =
    totalLocations > 0 ? Math.round((totalMastered / totalLocations) * 100) : 0;
  const completedDaysCount = days.filter((d) => d.isComplete).length;
  const firstIncomplete = days.find((d) => !d.isComplete);
  const recommendedDay = firstIncomplete ? firstIncomplete.day.day : 14;

  return {
    totalLocations,
    totalMastered,
    overallPct,
    recommendedDay,
    completedDaysCount,
    days,
  };
}
