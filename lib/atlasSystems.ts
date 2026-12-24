import { findLinkedRiversForLocation } from '@/lib/atlasMnemonics';
import type { MapLocationWithQuestions } from '@/types/mapping';

// ============================================================================
// 1. Canonical Survey of India State & UT Normalizer
//    Matched 100% verbatim against `properties.name` in
//    `public/geojson/india-states.geojson` (all 36 States & UTs).
// ============================================================================

export const CANONICAL_INDIA_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export type CanonicalIndiaState = (typeof CANONICAL_INDIA_STATES)[number];

export const INDIAN_STATE_ABBR: Record<string, string> = {
  'Andaman and Nicobar Islands': 'A&N',
  'Andhra Pradesh': 'AP',
  'Arunachal Pradesh': 'AR',
  Assam: 'AS',
  Bihar: 'BR',
  Chandigarh: 'CH',
  Chhattisgarh: 'CG',
  'Dadra and Nagar Haveli and Daman and Diu': 'DNHDD',
  Delhi: 'DL',
  Goa: 'GA',
  Gujarat: 'GJ',
  Haryana: 'HR',
  'Himachal Pradesh': 'HP',
  'Jammu and Kashmir': 'J&K',
  Jharkhand: 'JH',
  Karnataka: 'KA',
  Kerala: 'KL',
  Ladakh: 'LA',
  Lakshadweep: 'LD',
  'Madhya Pradesh': 'MP',
  Maharashtra: 'MH',
  Manipur: 'MN',
  Meghalaya: 'ML',
  Mizoram: 'MZ',
  Nagaland: 'NL',
  Odisha: 'OD',
  Puducherry: 'PY',
  Punjab: 'PB',
  Rajasthan: 'RJ',
  Sikkim: 'SK',
  'Tamil Nadu': 'TN',
  Telangana: 'TS',
  Tripura: 'TR',
  'Uttar Pradesh': 'UP',
  Uttarakhand: 'UK',
  'West Bengal': 'WB',
};

const STATE_ALIAS_MAP: Record<string, CanonicalIndiaState> = {
  // Exact canonical lowercase
  'andaman and nicobar islands': 'Andaman and Nicobar Islands',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  'andaman & nicobar': 'Andaman and Nicobar Islands',
  'andaman': 'Andaman and Nicobar Islands',
  'nicobar': 'Andaman and Nicobar Islands',
  'a&n': 'Andaman and Nicobar Islands',
  'andhra pradesh': 'Andhra Pradesh',
  andhra: 'Andhra Pradesh',
  ap: 'Andhra Pradesh',
  'arunachal pradesh': 'Arunachal Pradesh',
  arunachal: 'Arunachal Pradesh',
  ar: 'Arunachal Pradesh',
  assam: 'Assam',
  as: 'Assam',
  bihar: 'Bihar',
  br: 'Bihar',
  chandigarh: 'Chandigarh',
  chhattisgarh: 'Chhattisgarh',
  chattisgarh: 'Chhattisgarh',
  cg: 'Chhattisgarh',
  'dadra and nagar haveli and daman and diu':
    'Dadra and Nagar Haveli and Daman and Diu',
  'dadra & nagar haveli and daman & diu':
    'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra & nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
  delhi: 'Delhi',
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  dl: 'Delhi',
  goa: 'Goa',
  ga: 'Goa',
  gujarat: 'Gujarat',
  gj: 'Gujarat',
  haryana: 'Haryana',
  hr: 'Haryana',
  'himachal pradesh': 'Himachal Pradesh',
  himachal: 'Himachal Pradesh',
  hp: 'Himachal Pradesh',
  'jammu and kashmir': 'Jammu and Kashmir',
  'jammu & kashmir': 'Jammu and Kashmir',
  'j & k': 'Jammu and Kashmir',
  'j&k': 'Jammu and Kashmir',
  jk: 'Jammu and Kashmir',
  kashmir: 'Jammu and Kashmir',
  jammu: 'Jammu and Kashmir',
  jharkhand: 'Jharkhand',
  jh: 'Jharkhand',
  karnataka: 'Karnataka',
  ka: 'Karnataka',
  kerala: 'Kerala',
  kl: 'Kerala',
  ladakh: 'Ladakh',
  la: 'Ladakh',
  lakshadweep: 'Lakshadweep',
  'madhya pradesh': 'Madhya Pradesh',
  mp: 'Madhya Pradesh',
  maharashtra: 'Maharashtra',
  mh: 'Maharashtra',
  manipur: 'Manipur',
  mn: 'Manipur',
  meghalaya: 'Meghalaya',
  ml: 'Meghalaya',
  mizoram: 'Mizoram',
  mz: 'Mizoram',
  nagaland: 'Nagaland',
  nl: 'Nagaland',
  odisha: 'Odisha',
  orissa: 'Odisha',
  od: 'Odisha',
  puducherry: 'Puducherry',
  pondicherry: 'Puducherry',
  py: 'Puducherry',
  punjab: 'Punjab',
  pb: 'Punjab',
  rajasthan: 'Rajasthan',
  rj: 'Rajasthan',
  sikkim: 'Sikkim',
  sk: 'Sikkim',
  'tamil nadu': 'Tamil Nadu',
  tamilnadu: 'Tamil Nadu',
  tn: 'Tamil Nadu',
  telangana: 'Telangana',
  ts: 'Telangana',
  tg: 'Telangana',
  tripura: 'Tripura',
  tr: 'Tripura',
  'uttar pradesh': 'Uttar Pradesh',
  up: 'Uttar Pradesh',
  uttarakhand: 'Uttarakhand',
  uttaranchal: 'Uttarakhand',
  uk: 'Uttarakhand',
  'west bengal': 'West Bengal',
  wb: 'West Bengal',
};

/**
 * Normalizes any Indian state/UT name or abbreviation to the exact verbatim
 * `properties.name` inside `public/geojson/india-states.geojson`.
 */
export function normalizeIndianStateName(
  raw: string | null | undefined
): CanonicalIndiaState | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[()[\]]/g, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;
  if (cleaned in STATE_ALIAS_MAP) {
    return STATE_ALIAS_MAP[cleaned];
  }
  const ampNormalized = cleaned.replace(/\s*&\s*/g, ' and ');
  if (ampNormalized in STATE_ALIAS_MAP) {
    return STATE_ALIAS_MAP[ampNormalized];
  }
  return null;
}

const MULTI_WORD_PATTERNS: Array<{ pattern: RegExp; state: CanonicalIndiaState }> =
  [
    {
      pattern: /\bandaman\b|\bnicobar\b/i,
      state: 'Andaman and Nicobar Islands',
    },
    { pattern: /\bandhra(\s+pradesh)?\b/i, state: 'Andhra Pradesh' },
    { pattern: /\barunachal(\s+pradesh)?\b/i, state: 'Arunachal Pradesh' },
    { pattern: /\bassam\b/i, state: 'Assam' },
    { pattern: /\bbihar\b/i, state: 'Bihar' },
    { pattern: /\bchandigarh\b/i, state: 'Chandigarh' },
    { pattern: /\bchhattis?garh\b/i, state: 'Chhattisgarh' },
    {
      pattern: /\bdadra\b|\bdaman\b|\bdiu\b/i,
      state: 'Dadra and Nagar Haveli and Daman and Diu',
    },
    { pattern: /\bdelhi\b/i, state: 'Delhi' },
    { pattern: /\bgoa\b/i, state: 'Goa' },
    { pattern: /\bgujarat\b/i, state: 'Gujarat' },
    { pattern: /\bharyana\b/i, state: 'Haryana' },
    { pattern: /\bhimachal(\s+pradesh)?\b/i, state: 'Himachal Pradesh' },
    {
      pattern: /\bjammu(\s*(?:&|and)\s*kashmir)?\b|\bkashmir\b|\bj\s*&\s*k\b/i,
      state: 'Jammu and Kashmir',
    },
    { pattern: /\bjharkhand\b/i, state: 'Jharkhand' },
    { pattern: /\bkarnataka\b/i, state: 'Karnataka' },
    { pattern: /\bkerala\b/i, state: 'Kerala' },
    { pattern: /\bladakh\b/i, state: 'Ladakh' },
    { pattern: /\blakshadweep\b/i, state: 'Lakshadweep' },
    { pattern: /\bmadhya\s+pradesh\b/i, state: 'Madhya Pradesh' },
    { pattern: /\bmaharashtra\b/i, state: 'Maharashtra' },
    { pattern: /\bmanipur\b/i, state: 'Manipur' },
    { pattern: /\bmeghalaya\b/i, state: 'Meghalaya' },
    { pattern: /\bmizoram\b/i, state: 'Mizoram' },
    { pattern: /\bnagaland\b/i, state: 'Nagaland' },
    { pattern: /\bodisha\b|\borissa\b/i, state: 'Odisha' },
    { pattern: /\bpuducherry\b|\bpondicherry\b/i, state: 'Puducherry' },
    { pattern: /\bpunjab\b/i, state: 'Punjab' },
    { pattern: /\brajasthan\b/i, state: 'Rajasthan' },
    { pattern: /\bsikkim\b/i, state: 'Sikkim' },
    { pattern: /\btamil\s*nadu\b/i, state: 'Tamil Nadu' },
    { pattern: /\btelangana\b/i, state: 'Telangana' },
    { pattern: /\btripura\b/i, state: 'Tripura' },
    { pattern: /\buttar\s+pradesh\b/i, state: 'Uttar Pradesh' },
    { pattern: /\buttarakhand\b|\buttaranchal\b/i, state: 'Uttarakhand' },
    { pattern: /\bwest\s+bengal\b/i, state: 'West Bengal' },
  ];

const SHORT_CODE_TOKEN_MAP: Record<string, CanonicalIndiaState> = {
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir',
  JH: 'Jharkhand',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  MP: 'Madhya Pradesh',
  MH: 'Maharashtra',
  MN: 'Manipur',
  ML: 'Meghalaya',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TS: 'Telangana',
  TG: 'Telangana',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UK: 'Uttarakhand',
  WB: 'West Bengal',
};

/**
 * Extracts all canonical Indian states mentioned in a freeform string
 * such as "MP–Maharashtra–Gujarat" or "UK, UP, Bihar, Jharkhand, WB".
 */
export function extractIndianStatesFromText(
  rawText: string | null | undefined
): CanonicalIndiaState[] {
  if (!rawText) return [];
  const found = new Set<CanonicalIndiaState>();

  // 1. Direct normalized check on split segments
  const segments = rawText
    .split(/[,;/–—\-()]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const seg of segments) {
    const direct = normalizeIndianStateName(seg);
    if (direct) found.add(direct);
    const upper = seg.toUpperCase();
    if (upper in SHORT_CODE_TOKEN_MAP) {
      found.add(SHORT_CODE_TOKEN_MAP[upper]);
    }
  }

  // 2. Full-text regex scan for multi-word & single-word state names
  for (const { pattern, state } of MULTI_WORD_PATTERNS) {
    if (pattern.test(rawText)) {
      found.add(state);
    }
  }

  return Array.from(found);
}

/**
 * Curated canonical state corridors for flagship multi-state Indian rivers
 * and ranges where terse `state_or_country` labels omit intermediate states.
 */
const CURATED_LOCATION_STATES: Record<string, CanonicalIndiaState[]> = {
  'indus-shyok-nubra': ['Ladakh'],
  'jhelum-wular-lake': ['Jammu and Kashmir'],
  'chenab-river-basin': ['Himachal Pradesh', 'Jammu and Kashmir'],
  'ravi-beas-rivers': ['Himachal Pradesh', 'Jammu and Kashmir', 'Punjab'],
  'ravi-river-indus': ['Himachal Pradesh', 'Jammu and Kashmir', 'Punjab'],
  'beas-river-indus': ['Himachal Pradesh', 'Punjab'],
  'sutlej-shipki-la': ['Himachal Pradesh', 'Punjab'],
  'ganga-river-system': [
    'Uttarakhand',
    'Uttar Pradesh',
    'Bihar',
    'Jharkhand',
    'West Bengal',
  ],
  'yamuna-river-system': [
    'Uttarakhand',
    'Himachal Pradesh',
    'Haryana',
    'Delhi',
    'Uttar Pradesh',
  ],
  'chambal-river-system': ['Madhya Pradesh', 'Rajasthan', 'Uttar Pradesh'],
  'betwa-river-yamuna': ['Madhya Pradesh', 'Uttar Pradesh'],
  'ken-river-yamuna': ['Madhya Pradesh', 'Uttar Pradesh'],
  'son-river-system': ['Madhya Pradesh', 'Chhattisgarh', 'Uttar Pradesh', 'Jharkhand', 'Bihar'],
  'damodar-river-rift': ['Jharkhand', 'West Bengal'],
  'brahmaputra-siang-lohit': ['Arunachal Pradesh', 'Assam'],
  'teesta-rangeet-river': ['Sikkim', 'West Bengal'],
  'barak-river-meghna': ['Manipur', 'Mizoram', 'Assam'],
  'narmada-rift-valley': ['Madhya Pradesh', 'Maharashtra', 'Gujarat'],
  'tapi-rift-valley': ['Madhya Pradesh', 'Maharashtra', 'Gujarat'],
  'mahi-river-tropic-cancer': ['Madhya Pradesh', 'Rajasthan', 'Gujarat'],
  'sabarmati-river-gujarat': ['Rajasthan', 'Gujarat'],
  'luni-river-rajasthan': ['Rajasthan', 'Gujarat'],
  'mahanadi-river-basin': ['Chhattisgarh', 'Odisha'],
  'subarnarekha-river-east': ['Jharkhand', 'West Bengal', 'Odisha'],
  'brahmani-river-odisha': ['Jharkhand', 'Chhattisgarh', 'Odisha'],
  'godavari-pranahita-indravati': [
    'Maharashtra',
    'Telangana',
    'Chhattisgarh',
    'Odisha',
    'Andhra Pradesh',
  ],
  'indravati-river-godavari': ['Odisha', 'Chhattisgarh', 'Maharashtra', 'Telangana'],
  'krishna-tungabhadra-bhima': [
    'Maharashtra',
    'Karnataka',
    'Telangana',
    'Andhra Pradesh',
  ],
  'tungabhadra-river': ['Karnataka', 'Telangana', 'Andhra Pradesh'],
  'kaveri-kabini-basin': ['Karnataka', 'Tamil Nadu', 'Kerala', 'Puducherry'],
  'western-ghats-sahyadri': [
    'Gujarat',
    'Maharashtra',
    'Goa',
    'Karnataka',
    'Kerala',
    'Tamil Nadu',
  ],
  'eastern-ghats-discontinuous': [
    'Odisha',
    'Telangana',
    'Andhra Pradesh',
    'Karnataka',
    'Tamil Nadu',
  ],
  'aravalli-range-ridge': ['Gujarat', 'Rajasthan', 'Haryana', 'Delhi'],
  'vindhya-range-escarpment': ['Gujarat', 'Madhya Pradesh', 'Uttar Pradesh', 'Bihar'],
  'satpura-range-block': ['Gujarat', 'Maharashtra', 'Madhya Pradesh', 'Chhattisgarh'],
  'himalayas-greater-arc': [
    'Ladakh',
    'Jammu and Kashmir',
    'Himachal Pradesh',
    'Uttarakhand',
    'Sikkim',
    'Arunachal Pradesh',
  ],
  'deccan-plateau': [
    'Maharashtra',
    'Karnataka',
    'Telangana',
    'Andhra Pradesh',
    'Madhya Pradesh',
    'Tamil Nadu',
  ],
  'chota-nagpur-plateau': ['Jharkhand', 'Odisha', 'West Bengal', 'Chhattisgarh', 'Bihar'],
};

export function extractStatesForLocation(
  loc: MapLocationWithQuestions | null
): CanonicalIndiaState[] {
  if (!loc || loc.region !== 'india') return [];
  if (loc.slug in CURATED_LOCATION_STATES) {
    return CURATED_LOCATION_STATES[loc.slug];
  }
  const combined = [
    loc.state_or_country ?? '',
    loc.metadata?.state_or_basin ?? '',
  ].join(' , ');
  const states = extractIndianStatesFromText(combined);
  if (states.length > 0) return states;

  // Fallback check on name/origin if state_or_country wasn't explicit
  return extractIndianStatesFromText(
    `${loc.name} ${loc.metadata?.origin ?? ''}`
  );
}

// ============================================================================
// 2. 10 Curated High-Yield Indian Systems (100% Verified Seeded Slugs)
// ============================================================================

export interface AtlasSystemSpec {
  id: string;
  shortLabel: string;
  shortLabelHi: string;
  name: string;
  nameHi: string;
  category: 'basin' | 'physiographic' | 'resource';
  /** Exact verbatim GeoJSON state names for primary/main stem */
  mainStates: CanonicalIndiaState[];
  /** Optional extended basin states (e.g. Ganga Main Stem 5 vs Full Basin 11) */
  extendedStates?: CanonicalIndiaState[];
  mainScopeLabel?: string;
  extendedScopeLabel?: string;
  /** Core river / mountain / mineral slugs isolated for this system */
  coreSlugs: string[];
  /** Linked Mountain Ranges, Hills, Plateaus & Glaciers illuminated in warm amber-terracotta */
  mountainSlugs: string[];
  /** Optional Dams, Parks, Tiger Reserves & Ramsar sites inside this basin (1-tap overlay) */
  basinExtrasSlugs: string[];
  xrayNote: string;
  xrayNoteHi: string;
}

export const ATLAS_SYSTEMS: AtlasSystemSpec[] = [
  // 1. INDUS SYSTEM
  {
    id: 'indus-system',
    shortLabel: 'Indus',
    shortLabelHi: 'सिंधु',
    name: 'Indus & Panch-Nad System',
    nameHi: 'सिंधु व पंचनद तंत्र',
    category: 'basin',
    mainStates: ['Ladakh', 'Jammu and Kashmir', 'Himachal Pradesh', 'Punjab'],
    extendedStates: [
      'Ladakh',
      'Jammu and Kashmir',
      'Himachal Pradesh',
      'Punjab',
      'Haryana',
      'Rajasthan',
    ],
    mainScopeLabel: 'Main Flow (4)',
    extendedScopeLabel: 'Full Basin + Canal (6)',
    coreSlugs: [
      'indus-shyok-nubra',
      'jhelum-wular-lake',
      'chenab-river-basin',
      'ravi-beas-rivers',
      'ravi-river-indus',
      'beas-river-indus',
      'sutlej-shipki-la',
      'shyok-river-ladakh',
      'nubra-river-ladakh',
      'zanskar-river-ladakh',
      'kishanganga-neelum-river',
    ],
    mountainSlugs: [
      'karakoram-range-trans-himalaya',
      'ladakh-range-trans-himalaya',
      'zanskar-range-trans-himalaya',
      'pir-panjal-range-lesser-himalaya',
      'himalayas-greater-arc',
      'siachen-glacier-nubra',
      'ladakh-plateau',
    ],
    basinExtrasSlugs: [
      'bhakra-nangal-dam',
      'baglihar-kishanganga-projects',
      'pong-dam-beas',
      'wular-lake-jk',
      'pangong-tso-ladakh',
      'hemis-national-park-ladakh',
      'dachigam-national-park',
    ],
    xrayNote:
      'Indus slices strictly between Ladakh (N) & Zanskar (S); Beas is the ONLY Panch-Nad river wholly inside India!',
    xrayNoteHi:
      'सिंधु ठीक लद्दाख (उ) और जांस्कर (द) के बीच बहती है; ब्यास पूर्णतः भारत में बहने वाली एकमात्र सहायक है!',
  },

  // 2. GANGA–YAMUNA–CHAMBAL SYSTEM
  {
    id: 'ganga-system',
    shortLabel: 'Ganga',
    shortLabelHi: 'गंगा',
    name: 'Ganga–Yamuna–Chambal System',
    nameHi: 'गंगा–यमुना–चंबल तंत्र',
    category: 'basin',
    mainStates: [
      'Uttarakhand',
      'Uttar Pradesh',
      'Bihar',
      'Jharkhand',
      'West Bengal',
    ],
    extendedStates: [
      'Uttarakhand',
      'Himachal Pradesh',
      'Haryana',
      'Delhi',
      'Uttar Pradesh',
      'Rajasthan',
      'Madhya Pradesh',
      'Chhattisgarh',
      'Bihar',
      'Jharkhand',
      'West Bengal',
    ],
    mainScopeLabel: 'Main Stem (5 States)',
    extendedScopeLabel: 'Full Basin (11 States)',
    coreSlugs: [
      'alaknanda-river-ganga',
      'bhagirathi-river-ganga',
      'dhauliganga-river-alaknanda',
      'nandakini-river-alaknanda',
      'pindar-river-alaknanda',
      'mandakini-river-alaknanda',
      'vishnuprayag-confluence',
      'nandaprayag-confluence',
      'karnaprayag-confluence',
      'rudraprayag-confluence',
      'devprayag-confluence',
      'ganga-river-system',
      'yamuna-river-system',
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
    ],
    mountainSlugs: [
      'himalayas-greater-arc',
      'shivalik-range-outer-himalayas',
      'aravalli-range-ridge',
      'vindhya-range-escarpment',
      'malwa-plateau',
      'bundelkhand-plateau',
      'chota-nagpur-plateau',
      'gangotri-glacier',
    ],
    basinExtrasSlugs: [
      'tehri-dam-bhagirathi',
      'jim-corbett-tiger-reserve',
      'dudhwa-tiger-reserve',
      'panna-tiger-reserve-mp',
      'ranthambore-tiger-reserve',
      'madhav-tiger-reserve',
      'valmiki-tiger-reserve-bihar',
      'sundarbans-tiger-reserve',
    ],
    xrayNote:
      'Ganga Main Stem crosses 5 states (UK→UP→BR→JH→WB); Full Basin spans 11 states! Chambal/Betwa/Ken rise from Vindhya–Malwa.',
    xrayNoteHi:
      'गंगा मुख्य धारा 5 राज्यों (UK→UP→BR→JH→WB) से गुजरती है; संपूर्ण बेसिन 11 राज्यों में फैला है!',
  },

  // 3. BRAHMAPUTRA & BARAK SYSTEM
  {
    id: 'brahmaputra-barak',
    shortLabel: 'Brahmaputra',
    shortLabelHi: 'ब्रह्मपुत्र',
    name: 'Brahmaputra & Barak System',
    nameHi: 'ब्रह्मपुत्र व बराक तंत्र',
    category: 'basin',
    mainStates: [
      'Arunachal Pradesh',
      'Assam',
      'Sikkim',
      'West Bengal',
      'Meghalaya',
      'Nagaland',
      'Manipur',
      'Mizoram',
    ],
    coreSlugs: [
      'brahmaputra-siang-lohit',
      'teesta-rangeet-river',
      'subansiri-river-brahmaputra',
      'kameng-river-brahmaputra',
      'manas-river-brahmaputra',
      'sankosh-river-brahmaputra',
      'lohit-river-brahmaputra',
      'dibang-river-brahmaputra',
      'dhansiri-river-brahmaputra',
      'kopili-river-brahmaputra',
      'barak-river-meghna',
    ],
    mountainSlugs: [
      'namcha-barwa-syntaxial-bend',
      'dafla-hills-arunachal',
      'miri-hills-arunachal',
      'abor-hills-arunachal',
      'mishmi-hills-arunachal',
      'patkai-bum-purvanchal',
      'naga-hills-mount-saramati',
      'garo-khasi-jaintia-hills',
      'meghalaya-karbi-anglong-plateau',
      'zemu-glacier-sikkim',
    ],
    basinExtrasSlugs: [
      'kaziranga-national-park',
      'manas-national-park-assam',
      'namdapha-national-park',
      'pakke-tiger-reserve-arunachal',
      'orang-tiger-reserve-assam',
      'keibul-lamjao-national-park',
      'loktak-lake-manipur',
      'lower-subansiri-hydro-project-ca',
    ],
    xrayNote:
      'U-turn around Namcha Barwa (Arunachal); Subansiri is its largest tributary; Barak drains Manipur/Mizoram into Meghna.',
    xrayNoteHi:
      'नामचा बरवा पर यू-टर्न; सुबनसिरी सबसे बड़ी सहायक है; बराक नदी मणिपुर/मिज़ोरम से मेघना तंत्र में मिलती है।',
  },

  // 4. VINDHYA–SATPURA RIFT & GUJARAT WEST-FLOWING
  {
    id: 'vindhya-satpura-rift',
    shortLabel: 'Vindhya–Narmada',
    shortLabelHi: 'विंध्य–नर्मदा',
    name: 'Vindhya–Satpura Rift & Gujarat West-Flowing',
    nameHi: 'विंध्य–सतपुड़ा भ्रंश व गुजरात पश्चिम-प्रवाही',
    category: 'basin',
    mainStates: ['Madhya Pradesh', 'Gujarat', 'Maharashtra', 'Rajasthan'],
    coreSlugs: [
      'narmada-rift-valley',
      'tawa-river-narmada',
      'hiran-river-narmada',
      'shakkar-river-narmada',
      'orsang-river-narmada',
      'tapi-rift-valley',
      'purna-river-tapi',
      'girna-river-tapi',
      'mahi-river-tropic-cancer',
      'sabarmati-river-gujarat',
      'luni-river-rajasthan',
      'shetrunji-river-gujarat',
      'bhadar-river-saurashtra',
      'dhadhar-river-gujarat',
    ],
    mountainSlugs: [
      'vindhya-range-escarpment',
      'satpura-range-block',
      'maikal-range-amarkantak',
      'mahadeo-hills-dhupgarh-peak',
      'gawilgarh-hills-satpura',
      'aravalli-range-ridge',
      'girnar-hills-gujarat',
      'mandav-hills-gujarat',
      'malwa-plateau',
    ],
    basinExtrasSlugs: [
      'sardar-sarovar-dam',
      'kanha-tiger-reserve-mp',
      'satpura-tiger-reserve-mp',
      'melghat-tiger-reserve-mh',
      'ratapani-tiger-reserve',
      'gir-national-park-gujarat',
      'kuno-national-park-mp',
      'tawa-reservoir-mp-ramsar',
    ],
    xrayNote:
      'See the textbook sandwich: Vindhya (N) → Narmada Rift → Satpura Block → Tapi Rift! Mahi crosses 23.5°N TWICE.',
    xrayNoteHi:
      'स्पष्ट भू-संरचना देखें: विंध्य (उत्तर) → नर्मदा भ्रंश → सतपुड़ा → तापी भ्रंश! माही कर्क रेखा को दो बार काटती है।',
  },

  // 5. WESTERN GHATS & SHORT WEST-FLOWING COASTAL SYSTEM
  {
    id: 'western-ghats-coastal',
    shortLabel: 'Western Ghats',
    shortLabelHi: 'पश्चिमी घाट',
    name: 'Western Ghats & Coastal West-Flowing System',
    nameHi: 'पश्चिमी घाट व तटीय नदियाँ (6 राज्य)',
    category: 'basin',
    mainStates: [
      'Gujarat',
      'Maharashtra',
      'Goa',
      'Karnataka',
      'Kerala',
      'Tamil Nadu',
    ],
    coreSlugs: [
      'mandovi-mahadayi-river',
      'zuari-river-goa',
      'kali-kalindi-river-karnataka',
      'sharavathi-river-jog-falls',
      'netravati-river-karnataka',
      'bharathapuzha-ponnani-river',
      'periyar-river-kerala',
      'pamba-river-kerala',
    ],
    mountainSlugs: [
      'western-ghats-sahyadri',
      'satmala-hills-maharashtra',
      'harishchandra-range-kalsubai-peak',
      'baba-budan-hills-mullayanagiri',
      'kudremukh-peak-karnataka',
      'nilgiri-hills-doda-betta',
      'anaimalai-hills-anamudi',
      'cardamom-hills-kerala',
      'palghat-palakkad-gap',
      'konkan-kanara-malabar-coasts',
    ],
    basinExtrasSlugs: [
      'idukki-arch-dam',
      'silent-valley-national-park',
      'eravikulam-national-park',
      'periyar-tiger-reserve-kerala',
      'kali-dandeli-anshi-tr',
      'mudumalai-tiger-reserve',
      'vembanad-lake-kerala',
    ],
    xrayNote:
      'UPSC PYQ Classic: Western Ghats span EXACTLY 6 States (GJ→MH→GA→KA→KL→TN)! Short, swift estuary rivers with high hydro potential.',
    xrayNoteHi:
      'UPSC PYQ: पश्चिमी घाट ठीक 6 राज्यों (GJ→MH→GA→KA→KL→TN) में फैला है! तीव्रगामी लघु नदियाँ एश्चुअरी बनाती हैं।',
  },

  // 6. GODAVARI & MAHANADI SYSTEM
  {
    id: 'godavari-mahanadi',
    shortLabel: 'Godavari–Mahanadi',
    shortLabelHi: 'गोदावरी–महानदी',
    name: 'Godavari & Mahanadi Basin System',
    nameHi: 'गोदावरी–महानदी अपवाह तंत्र',
    category: 'basin',
    mainStates: [
      'Maharashtra',
      'Telangana',
      'Andhra Pradesh',
      'Chhattisgarh',
      'Odisha',
      'Madhya Pradesh',
      'Jharkhand',
    ],
    coreSlugs: [
      'godavari-pranahita-indravati',
      'pranhita-river-godavari',
      'wardha-river-godavari',
      'penganga-river-godavari',
      'wainganga-river-godavari',
      'indravati-river-godavari',
      'sabari-river-godavari',
      'manjira-river-godavari',
      'mahanadi-river-basin',
      'seonath-river-mahanadi',
      'hasdeo-river-mahanadi',
      'tel-river-mahanadi',
      'subarnarekha-river-east',
      'brahmani-river-odisha',
      'baitarani-river-odisha',
      'rushikulya-river-odisha',
      'vamsadhara-river-east',
    ],
    mountainSlugs: [
      'western-ghats-sahyadri',
      'ajanta-range-maharashtra',
      'satmala-hills-maharashtra',
      'balaghat-range-maharashtra',
      'maikal-range-amarkantak',
      'chota-nagpur-plateau',
      'garhjat-hills-odisha',
      'eastern-ghats-discontinuous',
      'mahendragiri-peak-odisha',
    ],
    basinExtrasSlugs: [
      'hirakud-dam-mahanadi',
      'polavaram-project-godavari',
      'simlipal-tiger-reserve-odisha',
      'satkosia-tiger-reserve-odisha',
      'bhitarkanika-national-park',
      'tadoba-andhari-tiger-reserve',
      'pench-tiger-reserve-mp-mh',
      'papikonda-national-park',
      'chilika-lake-odisha',
    ],
    xrayNote:
      'Godavari ("Dakshin Ganga"): Pranhita = largest tributary (L), Manjira = only major right-bank! Brahmani & Subarnarekha rise from Chota Nagpur.',
    xrayNoteHi:
      'गोदावरी में प्राणहिता सबसे बड़ी सहायक (बाएँ) और मंजीरा एकमात्र प्रमुख दाएँ तट की सहायक है!',
  },

  // 7. KRISHNA & KAVERI SYSTEM
  {
    id: 'krishna-kaveri',
    shortLabel: 'Krishna–Kaveri',
    shortLabelHi: 'कृष्णा–कावेरी',
    name: 'Krishna & Kaveri Basin System',
    nameHi: 'कृष्णा–कावेरी अपवाह तंत्र',
    category: 'basin',
    mainStates: [
      'Maharashtra',
      'Karnataka',
      'Telangana',
      'Andhra Pradesh',
      'Tamil Nadu',
      'Kerala',
    ],
    coreSlugs: [
      'krishna-tungabhadra-bhima',
      'bhima-river-krishna',
      'tungabhadra-river',
      'koyna-river-krishna',
      'musi-river-krishna',
      'ghataprabha-river-krishna',
      'malaprabha-river-krishna',
      'kaveri-kabini-basin',
      'hemavati-river-kaveri',
      'kabini-river-kaveri',
      'bhavani-river-kaveri',
      'amaravati-river-kaveri',
      'pennar-penna-river',
      'vaigai-river-tn',
      'tamiraparani-river-tn',
    ],
    mountainSlugs: [
      'western-ghats-sahyadri',
      'deccan-plateau',
      'karnataka-mysore-plateau',
      'telangana-plateau',
      'nallamala-hills-andhra',
      'velikonda-range-andhra',
      'palkonda-range-andhra',
      'nilgiri-hills-doda-betta',
      'biligirirangan-brt-hills',
      'javadi-hills-tamil-nadu',
      'shevaroy-hills-yercaud-tn',
    ],
    basinExtrasSlugs: [
      'nagarjuna-sagar-dam',
      'almatti-dam-krishna',
      'mettur-dam-kaveri',
      'nagarjunasagar-srisailam-tr',
      'sathyamangalam-tiger-reserve',
      'bandipur-nagarhole-tr',
      'brt-biligiri-ranganatha-tr',
      'hampi-vijayanagara-unesco',
    ],
    xrayNote:
      'Krishna cuts Nallamala gorge (India’s largest TR); Kaveri gets BOTH SW + NE Monsoons; Tamiraparani is India’s southernmost perennial river.',
    xrayNoteHi:
      'कृष्णा नल्लामाला गॉर्ज से गुजरती है; कावेरी को दक्षिण-पश्चिम और उत्तर-पूर्वी दोनों मानसून से जल मिलता है।',
  },

  // 8. HIMALAYAN & PURVANCHAL MOUNTAIN SYSTEM
  {
    id: 'himalayan-purvanchal',
    shortLabel: 'Himalayas',
    shortLabelHi: 'हिमालय',
    name: 'Himalayan & Purvanchal Mountain System',
    nameHi: 'हिमालय व पूर्वांचल पर्वत तंत्र',
    category: 'physiographic',
    mainStates: [
      'Ladakh',
      'Jammu and Kashmir',
      'Himachal Pradesh',
      'Uttarakhand',
      'Sikkim',
      'West Bengal',
      'Arunachal Pradesh',
      'Nagaland',
      'Manipur',
      'Mizoram',
      'Tripura',
      'Assam',
      'Meghalaya',
    ],
    coreSlugs: [
      'himalayas-greater-arc',
      'karakoram-range-trans-himalaya',
      'k2-godwin-austen-peak',
      'ladakh-range-trans-himalaya',
      'zanskar-range-trans-himalaya',
      'pir-panjal-range-lesser-himalaya',
      'dhauladhar-range-himachal',
      'shivalik-range-outer-himalayas',
      'zoji-la-pass',
      'khardung-la-nubra',
      'lipulekh-pass-tri-junction',
      'nanda-devi-peak-uttarakhand',
      'kamet-peak-uttarakhand',
      'kanchenjunga-peak-sikkim',
      'nathu-la-jelep-la',
      'sela-pass-bomdi-la',
      'kangto-peak-arunachal',
      'namcha-barwa-syntaxial-bend',
      'dafla-hills-arunachal',
      'miri-hills-arunachal',
      'abor-hills-arunachal',
      'mishmi-hills-arunachal',
      'patkai-bum-purvanchal',
      'naga-hills-mount-saramati',
      'barail-range-ne-india',
      'mizo-lushai-hills-phawngpui',
      'siachen-glacier-nubra',
      'gangotri-glacier',
      'milam-pindari-glaciers',
      'zemu-glacier-sikkim',
    ],
    mountainSlugs: [
      'karakoram-range-trans-himalaya',
      'himalayas-greater-arc',
      'pir-panjal-range-lesser-himalaya',
      'shivalik-range-outer-himalayas',
      'patkai-bum-purvanchal',
      'ladakh-plateau',
    ],
    basinExtrasSlugs: [
      'hemis-national-park-ladakh',
      'dachigam-national-park',
      'nanda-devi-biosphere-reserve',
      'namdapha-national-park',
      'cold-desert-biosphere-hp',
    ],
    xrayNote:
      'N→S Order: K-L-Z-P-D-S (Karakoram→Ladakh→Zanskar→Pir Panjal→Dhauladhar→Shivalik). W→E Arunachal: Dafla→Miri→Abor→Mishmi.',
    xrayNoteHi:
      'उत्तर→दक्षिण क्रम: K-L-Z-P-D-S; अरुणाचल पहाड़ियाँ पश्चिम→पूर्व: डफला→मिरी→अबोर→मिश्मी।',
  },

  // 9. PENINSULAR HILLS, GHATS & PLATEAUS SYSTEM
  {
    id: 'peninsular-hills-plateaus',
    shortLabel: 'Peninsular Hills',
    shortLabelHi: 'प्रायद्वीपीय पहाड़ियाँ',
    name: 'Peninsular Hills, Ghats & Plateaus System',
    nameHi: 'प्रायद्वीपीय पहाड़ियाँ, घाट व पठार तंत्र',
    category: 'physiographic',
    mainStates: [
      'Rajasthan',
      'Gujarat',
      'Madhya Pradesh',
      'Maharashtra',
      'Chhattisgarh',
      'Jharkhand',
      'Odisha',
      'Karnataka',
      'Telangana',
      'Andhra Pradesh',
      'Tamil Nadu',
      'Kerala',
    ],
    coreSlugs: [
      'aravalli-range-ridge',
      'guru-shikhar-mount-abu-peak',
      'vindhya-range-escarpment',
      'kaimur-range-vindhya',
      'satpura-range-block',
      'maikal-range-amarkantak',
      'mahadeo-hills-dhupgarh-peak',
      'gawilgarh-hills-satpura',
      'western-ghats-sahyadri',
      'satmala-hills-maharashtra',
      'ajanta-range-maharashtra',
      'harishchandra-range-kalsubai-peak',
      'balaghat-range-maharashtra',
      'baba-budan-hills-mullayanagiri',
      'nilgiri-hills-doda-betta',
      'palghat-palakkad-gap',
      'anaimalai-hills-anamudi',
      'cardamom-hills-kerala',
      'eastern-ghats-discontinuous',
      'garhjat-hills-odisha',
      'jindhagada-arma-konda-eastern-ghats-peak',
      'nallamala-hills-andhra',
      'seshachalam-hills-red-sanders',
      'javadi-hills-tamil-nadu',
      'shevaroy-hills-yercaud-tn',
      'deccan-plateau',
      'malwa-plateau',
      'bundelkhand-plateau',
      'baghelkhand-plateau',
      'chota-nagpur-plateau',
      'meghalaya-karbi-anglong-plateau',
      'telangana-plateau',
      'karnataka-mysore-plateau',
    ],
    mountainSlugs: [
      'aravalli-range-ridge',
      'vindhya-range-escarpment',
      'satpura-range-block',
      'western-ghats-sahyadri',
      'eastern-ghats-discontinuous',
      'deccan-plateau',
      'chota-nagpur-plateau',
    ],
    basinExtrasSlugs: [
      'nilgiri-biosphere-reserve',
      'agasthyamalai-biosphere-reserve',
      'pachmarhi-panna-biosphere',
      'sathyamangalam-tiger-reserve',
    ],
    xrayNote:
      'Nilgiri Knot joins Western & Eastern Ghats; Anamudi (2,695 m) tops Western Ghats; Jindhagada (1,690 m) tops Eastern Ghats.',
    xrayNoteHi:
      'नीलगिरि गाँठ पश्चिमी व पूर्वी घाट को जोड़ती है; अनामुडी (2,695 मी) व जिंदगड़ा (1,690 मी) सर्वोच्च शिखर हैं।',
  },

  // 10. CENTRAL INDIA MINERAL & TRIBAL SPINE
  {
    id: 'central-mineral-tribal',
    shortLabel: 'Mineral Spine',
    shortLabelHi: 'खनिज–जनजाति पट्टी',
    name: 'Central India Mineral & Tribal Spine',
    nameHi: 'मध्य भारत खनिज व जनजातीय पट्टी',
    category: 'resource',
    mainStates: [
      'Jharkhand',
      'Odisha',
      'Chhattisgarh',
      'West Bengal',
      'Madhya Pradesh',
    ],
    coreSlugs: [
      'singhbhum-noamundi-iron',
      'bailadila-iron-ore',
      'koraput-panchpatmali-bauxite',
      'jharia-coalfield',
      'raniganj-coalfield',
      'jaduguda-uranium-mine',
      'malanjkhand-copper-mine',
      'panna-diamond-belt',
      'santhal-munda-chotanagpur',
      'gond-baiga-central-india',
      'dongria-kondh-bonda-odisha',
      'damodar-river-rift',
      'mahanadi-river-basin',
      'subarnarekha-river-east',
      'brahmani-river-odisha',
      'indravati-river-godavari',
    ],
    mountainSlugs: [
      'chota-nagpur-plateau',
      'rajmahal-hills-jharkhand',
      'parasnath-hill-jharkhand',
      'garhjat-hills-odisha',
      'baghelkhand-plateau',
      'bundelkhand-plateau',
    ],
    basinExtrasSlugs: [
      'singhbhum-elephant-reserve',
      'lemru-elephant-reserve-cg',
      'guru-ghasidas-tamor-pingla-tr',
      'simlipal-tiger-reserve-odisha',
      'santhal-hul-damin-i-koh',
      'munda-ulgulan-ulihatu',
    ],
    xrayNote:
      'Chota Nagpur ("Ruhr of India") + Bastar/Odisha Gondwana–Dharwar belt holds India’s prime coal (Jharia), hematite iron (Singhbhum/Bailadila) & uranium (Jaduguda).',
    xrayNoteHi:
      'छोटा नागपुर ("भारत का रूर") व बस्तर–ओडिशा पट्टी में कोयला (झरिया), लौह अयस्क (सिंहभूम/बैलाडीला) व यूरेनियम (जादूगोड़ा) केंद्रित हैं।',
  },
];

export function getAtlasSystemById(id: string | null): AtlasSystemSpec | null {
  if (!id) return null;
  return ATLAS_SYSTEMS.find((s) => s.id === id) ?? null;
}

export function resolveSystemLocations(
  system: AtlasSystemSpec,
  allLocations: MapLocationWithQuestions[],
  includeExtras = false
): {
  visible: MapLocationWithQuestions[];
  mountains: MapLocationWithQuestions[];
  extrasCount: number;
} {
  const bySlug = new Map<string, MapLocationWithQuestions>();
  for (const loc of allLocations) {
    bySlug.set(loc.slug, loc);
  }

  const seenIds = new Set<string>();
  const visible: MapLocationWithQuestions[] = [];
  const mountains: MapLocationWithQuestions[] = [];

  const pushUnique = (slug: string, into: MapLocationWithQuestions[]) => {
    const loc = bySlug.get(slug);
    if (!loc || seenIds.has(loc.id)) return;
    seenIds.add(loc.id);
    into.push(loc);
  };

  for (const slug of system.coreSlugs) {
    pushUnique(slug, visible);
  }

  for (const slug of system.mountainSlugs) {
    const loc = bySlug.get(slug);
    if (loc) {
      mountains.push(loc);
      if (!seenIds.has(loc.id)) {
        seenIds.add(loc.id);
        visible.push(loc);
      }
    }
  }

  let extrasCount = 0;
  for (const slug of system.basinExtrasSlugs) {
    const loc = bySlug.get(slug);
    if (loc) {
      extrasCount += 1;
      if (includeExtras && !seenIds.has(loc.id)) {
        seenIds.add(loc.id);
        visible.push(loc);
      }
    }
  }

  return { visible, mountains, extrasCount };
}

// ============================================================================
// 3. Single-Feature Corridor X-Ray (Forward & Reverse Cross-Pillar Linking!)
//    - River -> exact States + Origin/Passage Mountain Ranges & Plateaus
//    - Mountain / Plateau -> exact States + Originating / Cutting Rivers
//    - Park / TR / Dam / Site / Mineral -> exact State + Linked Rivers
// ============================================================================

const RIVER_TO_MOUNTAINS: Record<string, string[]> = {
  'indus-shyok-nubra': [
    'ladakh-range-trans-himalaya',
    'zanskar-range-trans-himalaya',
    'karakoram-range-trans-himalaya',
  ],
  'shyok-river-ladakh': [
    'karakoram-range-trans-himalaya',
    'ladakh-range-trans-himalaya',
    'siachen-glacier-nubra',
  ],
  'nubra-river-ladakh': ['karakoram-range-trans-himalaya', 'siachen-glacier-nubra'],
  'zanskar-river-ladakh': ['zanskar-range-trans-himalaya'],
  'jhelum-wular-lake': ['pir-panjal-range-lesser-himalaya', 'himalayas-greater-arc'],
  'chenab-river-basin': ['himalayas-greater-arc', 'pir-panjal-range-lesser-himalaya'],
  'ravi-beas-rivers': ['pir-panjal-range-lesser-himalaya', 'dhauladhar-range-himachal'],
  'ravi-river-indus': ['pir-panjal-range-lesser-himalaya', 'dhauladhar-range-himachal'],
  'beas-river-indus': ['pir-panjal-range-lesser-himalaya', 'dhauladhar-range-himachal'],
  'sutlej-shipki-la': ['himalayas-greater-arc', 'zanskar-range-trans-himalaya'],
  'ganga-river-system': [
    'himalayas-greater-arc',
    'shivalik-range-outer-himalayas',
    'gangotri-glacier',
  ],
  'yamuna-river-system': ['himalayas-greater-arc', 'shivalik-range-outer-himalayas'],
  'chambal-river-system': ['vindhya-range-escarpment', 'malwa-plateau'],
  'banas-river-chambal': ['aravalli-range-ridge'],
  'shipra-river-ujjain': ['vindhya-range-escarpment', 'malwa-plateau'],
  'betwa-river-yamuna': ['vindhya-range-escarpment', 'bundelkhand-plateau'],
  'ken-river-yamuna': ['kaimur-range-vindhya', 'bundelkhand-plateau'],
  'son-river-system': ['maikal-range-amarkantak', 'kaimur-range-vindhya'],
  'damodar-river-rift': ['chota-nagpur-plateau'],
  'barakar-river-damodar': ['chota-nagpur-plateau'],
  'brahmaputra-siang-lohit': [
    'namcha-barwa-syntaxial-bend',
    'mishmi-hills-arunachal',
    'meghalaya-karbi-anglong-plateau',
  ],
  'teesta-rangeet-river': ['kanchenjunga-peak-sikkim', 'zemu-glacier-sikkim'],
  'barak-river-meghna': ['barail-range-ne-india', 'naga-hills-mount-saramati'],
  'narmada-rift-valley': [
    'vindhya-range-escarpment',
    'satpura-range-block',
    'maikal-range-amarkantak',
  ],
  'tawa-river-narmada': ['satpura-range-block', 'mahadeo-hills-dhupgarh-peak'],
  'tapi-rift-valley': [
    'satpura-range-block',
    'gawilgarh-hills-satpura',
    'ajanta-range-maharashtra',
  ],
  'mahi-river-tropic-cancer': ['vindhya-range-escarpment', 'malwa-plateau'],
  'sabarmati-river-gujarat': ['aravalli-range-ridge'],
  'luni-river-rajasthan': ['aravalli-range-ridge'],
  'mahanadi-river-basin': [
    'maikal-range-amarkantak',
    'garhjat-hills-odisha',
    'eastern-ghats-discontinuous',
  ],
  'subarnarekha-river-east': ['chota-nagpur-plateau'],
  'brahmani-river-odisha': ['chota-nagpur-plateau', 'garhjat-hills-odisha'],
  'godavari-pranahita-indravati': [
    'western-ghats-sahyadri',
    'ajanta-range-maharashtra',
    'balaghat-range-maharashtra',
  ],
  'indravati-river-godavari': ['eastern-ghats-discontinuous'],
  'krishna-tungabhadra-bhima': [
    'western-ghats-sahyadri',
    'deccan-plateau',
    'nallamala-hills-andhra',
  ],
  'tungabhadra-river': ['western-ghats-sahyadri', 'karnataka-mysore-plateau'],
  'kaveri-kabini-basin': ['western-ghats-sahyadri', 'nilgiri-hills-doda-betta'],
  'periyar-river-kerala': ['western-ghats-sahyadri', 'cardamom-hills-kerala'],
  'sharavathi-river-jog-falls': ['western-ghats-sahyadri'],
  'mandovi-mahadayi-river': ['western-ghats-sahyadri'],
};

const MOUNTAIN_TO_RIVERS: Record<string, string[]> = {
  'karakoram-range-trans-himalaya': ['shyok-river-ladakh', 'nubra-river-ladakh'],
  'ladakh-range-trans-himalaya': ['indus-shyok-nubra', 'shyok-river-ladakh'],
  'zanskar-range-trans-himalaya': ['indus-shyok-nubra', 'zanskar-river-ladakh'],
  'pir-panjal-range-lesser-himalaya': [
    'jhelum-wular-lake',
    'chenab-river-basin',
    'ravi-river-indus',
    'beas-river-indus',
  ],
  'himalayas-greater-arc': [
    'ganga-river-system',
    'yamuna-river-system',
    'brahmaputra-siang-lohit',
  ],
  'aravalli-range-ridge': [
    'luni-river-rajasthan',
    'sabarmati-river-gujarat',
    'banas-river-chambal',
  ],
  'vindhya-range-escarpment': [
    'narmada-rift-valley',
    'chambal-river-system',
    'betwa-river-yamuna',
    'mahi-river-tropic-cancer',
  ],
  'kaimur-range-vindhya': ['son-river-system', 'ken-river-yamuna'],
  'satpura-range-block': ['narmada-rift-valley', 'tapi-rift-valley'],
  'maikal-range-amarkantak': [
    'narmada-rift-valley',
    'son-river-system',
    'mahanadi-river-basin',
  ],
  'mahadeo-hills-dhupgarh-peak': ['tawa-river-narmada', 'narmada-rift-valley'],
  'western-ghats-sahyadri': [
    'godavari-pranahita-indravati',
    'krishna-tungabhadra-bhima',
    'kaveri-kabini-basin',
  ],
  'ajanta-range-maharashtra': ['tapi-rift-valley', 'godavari-pranahita-indravati'],
  'balaghat-range-maharashtra': [
    'godavari-pranahita-indravati',
    'bhima-river-krishna',
  ],
  'nilgiri-hills-doda-betta': ['kaveri-kabini-basin', 'bhavani-river-kaveri'],
  'nallamala-hills-andhra': ['krishna-tungabhadra-bhima'],
  'chota-nagpur-plateau': [
    'damodar-river-rift',
    'subarnarekha-river-east',
    'brahmani-river-odisha',
  ],
  'malwa-plateau': ['chambal-river-system', 'shipra-river-ujjain', 'betwa-river-yamuna'],
  'bundelkhand-plateau': ['betwa-river-yamuna', 'ken-river-yamuna'],
  'namcha-barwa-syntaxial-bend': ['brahmaputra-siang-lohit'],
  'meghalaya-karbi-anglong-plateau': ['brahmaputra-siang-lohit', 'kopili-river-brahmaputra'],
};

export interface FeatureXRayCorridor {
  states: CanonicalIndiaState[];
  linkedMountains: MapLocationWithQuestions[];
  linkedRivers: MapLocationWithQuestions[];
}

export function resolveFeatureXRayCorridor(
  loc: MapLocationWithQuestions | null,
  allLocations: MapLocationWithQuestions[]
): FeatureXRayCorridor {
  if (!loc || loc.region !== 'india') {
    return { states: [], linkedMountains: [], linkedRivers: [] };
  }

  const bySlug = new Map<string, MapLocationWithQuestions>();
  for (const item of allLocations) {
    bySlug.set(item.slug, item);
  }

  const states = extractStatesForLocation(loc);

  // 1. Linked Mountains / Ranges / Plateaus (for Rivers)
  const linkedMountains: MapLocationWithQuestions[] = [];
  const mountainSlugList = RIVER_TO_MOUNTAINS[loc.slug] ?? [];
  for (const slug of mountainSlugList) {
    const mLoc = bySlug.get(slug);
    if (mLoc && mLoc.id !== loc.id) {
      linkedMountains.push(mLoc);
    }
  }

  // 2. Linked Rivers (Reverse X-Ray for Mountains/Plateaus + Metadata links for Parks/Dams/Sites)
  const riverMap = new Map<string, MapLocationWithQuestions>();
  for (const r of findLinkedRiversForLocation(loc, allLocations)) {
    riverMap.set(r.id, r);
  }
  const reverseRiverSlugs = MOUNTAIN_TO_RIVERS[loc.slug] ?? [];
  for (const slug of reverseRiverSlugs) {
    const rLoc = bySlug.get(slug);
    if (rLoc && rLoc.id !== loc.id) {
      riverMap.set(rLoc.id, rLoc);
    }
  }

  return {
    states,
    linkedMountains,
    linkedRivers: Array.from(riverMap.values()).slice(0, 4),
  };
}
