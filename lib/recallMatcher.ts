// Pure, deterministic Active Recall answer matcher, Haversine proximity hard-distractor
// selector, entity-type resolver, and UPSC 2-statement Prelims trap generator.
// Strict ES5-safe TypeScript (zero Map/Set iterator loops, zero `any`).

const MULTI_WORD_SUFFIXES: readonly string[] = [
  'biosphere reserve',
  'wildlife sanctuary',
  'national park',
  'tiger reserve',
  'bird sanctuary',
  'ramsar site',
  'river system',
  'river basin',
  'mountain pass',
];

const SINGLE_WORD_SUFFIXES: readonly string[] = [
  'wetland',
  'river',
  'lake',
  'pass',
  'la',
  'strait',
  'channel',
  'islands',
  'island',
  'hills',
  'range',
  'peak',
  'dam',
  'port',
  'harbour',
  'harbor',
  'np',
  'wls',
  'tr',
  'br',
];

const LEADING_DESCRIPTORS: readonly string[] = [
  'strait of ',
  'gulf of ',
  'bay of ',
  'sea of ',
  'lake ',
  'mount ',
  'mt ',
];

export interface RecallCandidateLike {
  id: string;
  slug?: string | null;
  name: string;
  name_hi?: string | null;
  lat?: number | null;
  lng?: number | null;
  category?: string | null;
  sub_category?: string | null;
  subject_pillar?: string | null;
  state?: string | null;
  state_or_country?: string | null;
  region?: string | null;
  quick_facts?: string[] | null;
  quick_facts_hi?: string[] | null;
  metadata?: {
    tooltip_hook?: string | null;
    origin?: string | null;
    mouth?: string | null;
    parent_river?: string | null;
    left_tributaries?: string[] | null;
    right_tributaries?: string[] | null;
    mountain_type?: string | null;
    lake_type?: string | null;
    salinity?: string | null;
    biome?: string | null;
    flagship_species?: Array<{ name: string; iucn: string }> | null;
    rivers_passing?: string[] | null;
    resource_type?: string | null;
    feature_type?: string | null;
    mineral_or_crop?: string | null;
    state_or_basin?: string | null;
    river_or_coast?: string | null;
    strategic_importance?: string | null;
    dynasty_or_ruler?: string | null;
    architectural_style?: string | null;
    associated_river?: string | null;
    highest_peak?: string | null;
  } | null;
}

/**
 * Strips parenthetical explanations/hints from MCQ option labels during active recall
 * (e.g. "Devprayag (Alaknanda + Bhagirathi = Ganga)" -> "Devprayag").
 */
export function stripRecallOptionSpoilers(raw: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s*[–—:]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 2 ? cleaned : raw.trim();
}

/**
 * Extracts useful clue text inside parentheses (e.g. "Alaknanda + Bhagirathi = Ganga")
 * for Reverse Spatial ("Tap on Map") prompts without leaking the primary place name.
 */
export function extractParentheticalClue(raw: string): string | null {
  if (!raw) return null;
  const match = /\(([^)]+)\)/.exec(raw);
  if (!match || !match[1]) return null;
  const inner = match[1].trim();
  return inner.length >= 6 ? inner : null;
}

/**
 * Normalizes user or canonical location text for case-insensitive,
 * diacritic-stripped, punctuation-free matching (preserves Devanagari intact).
 */
export function normalizeRecallText(raw: string): string {
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-–—'’.,()/:;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips common geographic descriptor suffixes (e.g., "national park", "river",
 * "lake", "pass", "tiger reserve") ONLY when doing so leaves >= 3 characters.
 */
export function stripLocationSuffixes(normalized: string): string {
  let current = normalized.trim();
  if (!current) return '';

  let changed = true;
  while (changed) {
    changed = false;

    for (let i = 0; i < MULTI_WORD_SUFFIXES.length; i++) {
      const suffix = MULTI_WORD_SUFFIXES[i];
      const needle = ` ${suffix}`;
      if (current.endsWith(needle)) {
        const candidate = current
          .slice(0, current.length - needle.length)
          .trim();
        if (candidate.length >= 3) {
          current = candidate;
          changed = true;
          break;
        }
      }
    }
    if (changed) continue;

    for (let i = 0; i < SINGLE_WORD_SUFFIXES.length; i++) {
      const suffix = SINGLE_WORD_SUFFIXES[i];
      const needle = ` ${suffix}`;
      if (current.endsWith(needle)) {
        const candidate = current
          .slice(0, current.length - needle.length)
          .trim();
        if (candidate.length >= 3) {
          current = candidate;
          changed = true;
          break;
        }
      }
    }
  }

  return current;
}

function stripLeadingDescriptor(normalized: string): string {
  for (let i = 0; i < LEADING_DESCRIPTORS.length; i++) {
    const prefix = LEADING_DESCRIPTORS[i];
    if (normalized.startsWith(prefix)) {
      const rest = normalized.slice(prefix.length).trim();
      if (rest.length >= 3) return rest;
    }
  }
  return normalized;
}

/**
 * Computes standard Levenshtein edit distance between two normalized strings.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev: number[] = new Array<number>(n + 1);
  let curr: number[] = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      let best = del < ins ? del : ins;
      if (sub < best) best = sub;
      curr[j] = best;
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[n];
}

function addCandidateVariants(
  rawText: string,
  candidates: string[],
  seen: Set<string>
): void {
  const push = (val: string) => {
    const trimmed = val.trim();
    if (trimmed.length >= 2 && !seen.has(trimmed)) {
      seen.add(trimmed);
      candidates.push(trimmed);
    }
  };

  const fullNorm = normalizeRecallText(rawText);
  if (!fullNorm) return;

  push(fullNorm);

  const stripped = stripLocationSuffixes(fullNorm);
  push(stripped);

  const noLead = stripLeadingDescriptor(fullNorm);
  push(noLead);
  push(stripLocationSuffixes(noLead));
}

function buildTargetCandidates(target: {
  name: string;
  name_hi?: string | null;
  aliases?: string[] | null;
}): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  addCandidateVariants(target.name, candidates, seen);

  const withoutParens = target.name.replace(/\([^)]*\)/g, ' ').trim();
  if (withoutParens && withoutParens !== target.name) {
    addCandidateVariants(withoutParens, candidates, seen);
  }

  const parenRegex = /\(([^)]+)\)/g;
  let match: RegExpExecArray | null = parenRegex.exec(target.name);
  while (match !== null) {
    const inner = match[1];
    const parts = inner.split(/[,/;–—]/);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      if (part.length >= 3) {
        addCandidateVariants(part, candidates, seen);
      }
    }
    match = parenRegex.exec(target.name);
  }

  if (/[–—/]/.test(withoutParens)) {
    const segments = withoutParens.split(/[–—/]/);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i].trim();
      if (seg.length >= 4) {
        addCandidateVariants(seg, candidates, seen);
      }
    }
  }

  if (target.name_hi) {
    addCandidateVariants(target.name_hi, candidates, seen);
    const hiNoParens = target.name_hi.replace(/\([^)]*\)/g, ' ').trim();
    if (hiNoParens && hiNoParens !== target.name_hi) {
      addCandidateVariants(hiNoParens, candidates, seen);
    }
  }

  if (Array.isArray(target.aliases)) {
    for (let i = 0; i < target.aliases.length; i++) {
      const alias = target.aliases[i];
      if (alias) {
        addCandidateVariants(alias, candidates, seen);
      }
    }
  }

  return candidates;
}

/**
 * Case-insensitive, suffix-smart, parenthetical-aware, typo-tolerant answer matcher.
 */
export function isRecallAnswerMatch(
  userInput: string,
  target: { name: string; name_hi?: string | null; aliases?: string[] | null }
): { matched: boolean; exact: boolean } {
  const normInput = normalizeRecallText(userInput);
  if (!normInput || normInput.length < 2) {
    return { matched: false, exact: false };
  }

  const strippedInput = stripLocationSuffixes(normInput);
  const noLeadInput = stripLocationSuffixes(stripLeadingDescriptor(normInput));
  const inputVariants: string[] = [normInput];
  if (strippedInput && strippedInput !== normInput) {
    inputVariants.push(strippedInput);
  }
  if (
    noLeadInput &&
    noLeadInput !== normInput &&
    noLeadInput !== strippedInput
  ) {
    inputVariants.push(noLeadInput);
  }

  const candidates = buildTargetCandidates(target);

  for (let i = 0; i < inputVariants.length; i++) {
    const inp = inputVariants[i];
    for (let j = 0; j < candidates.length; j++) {
      if (inp === candidates[j]) {
        return { matched: true, exact: true };
      }
    }
  }

  for (let i = 0; i < inputVariants.length; i++) {
    const inp = inputVariants[i];
    if (inp.length < 4) continue;

    for (let j = 0; j < candidates.length; j++) {
      const cand = candidates[j];
      const maxDist = cand.length >= 8 ? 2 : cand.length >= 5 ? 1 : 0;
      if (maxDist === 0) continue;

      if (Math.abs(inp.length - cand.length) > maxDist) continue;

      const dist = levenshtein(inp, cand);
      if (dist <= maxDist) {
        return { matched: true, exact: false };
      }
    }
  }

  return { matched: false, exact: false };
}

// ============================================================================
// Entity-Type Resolver (Fixes "Himalayan River" mismatch on Confluences/Passes)
// ============================================================================

export type RecallEntityTypeKey =
  | 'confluence'
  | 'dam'
  | 'pass'
  | 'glacier'
  | 'peak'
  | 'range'
  | 'river'
  | 'lake_wetland'
  | 'tiger_reserve'
  | 'biosphere'
  | 'national_park'
  | 'sanctuary'
  | 'port'
  | 'waterway'
  | 'strait_sea'
  | 'ocean_current'
  | 'plateau'
  | 'desert'
  | 'island'
  | 'mineral_belt'
  | 'corridor'
  | 'heritage_site'
  | 'location';

export interface RecallEntityMeta {
  key: RecallEntityTypeKey;
  labelEn: string;
  labelHi: string;
  promptEn: string;
  promptHi: string;
}

export function resolveRecallEntityType(
  loc: RecallCandidateLike
): RecallEntityMeta {
  const cleanName = stripRecallOptionSpoilers(loc.name).toLowerCase();
  const fullName = loc.name.toLowerCase();
  const slug = (loc.slug ?? '').toLowerCase();
  const subCat = (loc.sub_category ?? '').toLowerCase();
  const cat = (loc.category ?? '').toLowerCase();
  const featureType = (loc.metadata?.feature_type ?? '').toLowerCase();
  const resourceType = (loc.metadata?.resource_type ?? '').toLowerCase();
  const hay = `${cleanName} ${slug} ${cat} ${featureType}`;

  // 1. Confluence / Prayag (MUST check BEFORE generic rivers!)
  if (
    /prayag\b|confluence|sangam|triveni/.test(hay) ||
    /\+.*=/.test(fullName)
  ) {
    return {
      key: 'confluence',
      labelEn: 'Confluence point',
      labelHi: 'संगम स्थल',
      promptEn: 'Identify the glowing Confluence point on the map.',
      promptHi: 'मानचित्र पर चमकते हुए संगम स्थल (Confluence) की पहचान करें।',
    };
  }

  // 2. Dam / Barrage / Hydro Project
  if (
    featureType === 'dam' ||
    /\b(dam|barrage|hydro|project|reservoir)\b/.test(hay)
  ) {
    return {
      key: 'dam',
      labelEn: 'Dam / Hydro Project',
      labelHi: 'बाँध / जलविद्युत परियोजना',
      promptEn: 'Identify the highlighted Dam / Hydro Project on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए बाँध / जलविद्युत परियोजना की पहचान करें।',
    };
  }

  // 3. Mountain Pass / La / Ghat / Gap
  if (
    featureType === 'pass' ||
    /\b(pass|la|ghat|gap|dara)\b/.test(cleanName) ||
    slug.endsWith('-la') ||
    slug.includes('-pass')
  ) {
    return {
      key: 'pass',
      labelEn: 'Mountain Pass',
      labelHi: 'पर्वतीय दर्रा',
      promptEn: 'Identify the highlighted Mountain Pass on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए पर्वतीय दर्रे की पहचान करें।',
    };
  }

  // 4. Glacier
  if (featureType === 'glacier' || /\bglacier\b/.test(hay)) {
    return {
      key: 'glacier',
      labelEn: 'Glacier',
      labelHi: 'हिमनद (Glacier)',
      promptEn: 'Identify the highlighted Glacier on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए हिमनद की पहचान करें।',
    };
  }

  // 5. Lakes, Wetlands & Ramsar Sites
  if (
    subCat === 'lakes_wetlands' ||
    subCat === 'ramsar_wetlands' ||
    /\b(lake|tso|tal|taal|lagoon|kayal|wetland|marsh|beel|ramsar)\b/.test(
      cleanName
    )
  ) {
    return {
      key: 'lake_wetland',
      labelEn: 'Lake / Wetland',
      labelHi: 'झील / आर्द्रभूमि',
      promptEn: 'Identify the highlighted Lake / Wetland on the map.',
      promptHi: 'मानचित्र पर हाइलाइट की गई झील / आर्द्रभूमि की पहचान करें।',
    };
  }

  // 6. Protected Areas
  if (subCat === 'tiger_reserves' || /\btiger reserve\b/.test(cleanName)) {
    return {
      key: 'tiger_reserve',
      labelEn: 'Tiger Reserve',
      labelHi: 'टाइगर रिज़र्व',
      promptEn: 'Identify the highlighted Tiger Reserve on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए टाइगर रिज़र्व की पहचान करें।',
    };
  }
  if (
    subCat === 'biosphere_reserves' ||
    /\bbiosphere\b/.test(cleanName)
  ) {
    return {
      key: 'biosphere',
      labelEn: 'Biosphere Reserve',
      labelHi: 'बायोस्फीयर रिज़र्व',
      promptEn: 'Identify the highlighted Biosphere Reserve on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए बायोस्फीयर रिज़र्व की पहचान करें।',
    };
  }
  if (subCat === 'national_parks' || /\bnational park\b/.test(cleanName)) {
    return {
      key: 'national_park',
      labelEn: 'National Park',
      labelHi: 'राष्ट्रीय उद्यान',
      promptEn: 'Identify the highlighted National Park on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए राष्ट्रीय उद्यान की पहचान करें।',
    };
  }
  if (
    subCat === 'wildlife_sanctuaries' ||
    /\bsanctuary\b/.test(cleanName)
  ) {
    return {
      key: 'sanctuary',
      labelEn: 'Wildlife Sanctuary',
      labelHi: 'वन्यजीव अभयारण्य',
      promptEn: 'Identify the highlighted Wildlife Sanctuary on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए वन्यजीव अभयारण्य की पहचान करें।',
    };
  }

  // 7. Ports, Waterways, Straits & Ocean Currents
  if (
    featureType === 'port' ||
    /\b(port|harbour|harbor)\b/.test(cleanName) ||
    resourceType.includes('port')
  ) {
    return {
      key: 'port',
      labelEn: 'Port / Harbour',
      labelHi: 'बंदरगाह',
      promptEn: 'Identify the highlighted Port / Harbour on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए बंदरगाह की पहचान करें।',
    };
  }
  if (
    featureType === 'waterway' ||
    /\b(nw-\d|waterway|canal)\b/.test(cleanName)
  ) {
    return {
      key: 'waterway',
      labelEn: 'Waterway / Canal',
      labelHi: 'जलमार्ग / नहर',
      promptEn: 'Identify the highlighted Waterway / Canal on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए जलमार्ग की पहचान करें।',
    };
  }
  if (subCat === 'ocean_currents_winds' || /\bcurrent\b/.test(cleanName)) {
    return {
      key: 'ocean_current',
      labelEn: 'Ocean Current / Wind',
      labelHi: 'महासागरीय धारा / पवन',
      promptEn: 'Identify the highlighted Ocean Current on the map.',
      promptHi: 'मानचित्र पर हाइलाइट की गई महासागरीय धारा की पहचान करें।',
    };
  }
  if (
    subCat === 'straits_seas' ||
    /\b(strait|channel|sea|gulf|bay|isthmus|passage)\b/.test(cleanName)
  ) {
    return {
      key: 'strait_sea',
      labelEn: 'Strait / Sea Corridor',
      labelHi: 'जलडमरूमध्य / सागर',
      promptEn: 'Identify the highlighted Strait / Sea feature on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए जलडमरूमध्य / सागर की पहचान करें।',
    };
  }

  // 8. Mountains: Peaks vs Ranges
  if (
    subCat === 'mountains_passes' ||
    subCat === 'world_mountains_plateaus'
  ) {
    if (
      /\b(peak|mount|mt|parbat|barwa|shikhar|anamudi|doddabetta|k2|kangchenjunga|kanchenjunga|nanda devi|kamet|dhupgarh|mahendragiri|saramati)\b/.test(
        cleanName
      )
    ) {
      return {
        key: 'peak',
        labelEn: 'Mountain Peak',
        labelHi: 'पर्वत शिखर',
        promptEn: 'Identify the highlighted Mountain Peak on the map.',
        promptHi: 'मानचित्र पर हाइलाइट किए गए पर्वत शिखर की पहचान करें।',
      };
    }
    if (/\bplateau\b/.test(cleanName)) {
      return {
        key: 'plateau',
        labelEn: 'Plateau',
        labelHi: 'पठार',
        promptEn: 'Identify the highlighted Plateau on the map.',
        promptHi: 'मानचित्र पर हाइलाइट किए गए पठार की पहचान करें।',
      };
    }
    return {
      key: 'range',
      labelEn: 'Mountain Range / Hills',
      labelHi: 'पर्वत श्रेणी / पहाड़ियाँ',
      promptEn: 'Identify the highlighted Mountain Range / Hills on the map.',
      promptHi: 'मानचित्र पर हाइलाइट की गई पर्वत श्रेणी / पहाड़ियों की पहचान करें।',
    };
  }

  // 9. Islands, Deserts, Plateaus
  if (/\b(island|islands|atoll|archipelago)\b/.test(cleanName)) {
    return {
      key: 'island',
      labelEn: 'Island / Archipelago',
      labelHi: 'द्वीप / द्वीपसमूह',
      promptEn: 'Identify the highlighted Island / Archipelago on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए द्वीप की पहचान करें।',
    };
  }
  if (
    subCat === 'world_deserts_grasslands' ||
    /\b(desert|rann|steppe|prairie|pampas|savanna|veld|downs)\b/.test(cleanName)
  ) {
    return {
      key: 'desert',
      labelEn: 'Desert / Grassland',
      labelHi: 'मरुस्थल / घासभूमि',
      promptEn: 'Identify the highlighted Desert / Grassland on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए मरुस्थल / घासभूमि की पहचान करें।',
    };
  }
  if (
    subCat === 'plateaus_plains_deserts' ||
    /\b(plateau|plain|valley|basin|doab)\b/.test(cleanName)
  ) {
    return {
      key: 'plateau',
      labelEn: 'Plateau / Landform',
      labelHi: 'पठार / स्थलाकृति',
      promptEn: 'Identify the highlighted Plateau / Landform on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए पठार / स्थलाकृति की पहचान करें।',
    };
  }

  // 10. Rivers (pure river line/point, never spoiling Himalayan vs Peninsular!)
  if (subCat === 'rivers' || /\briver\b/.test(cleanName)) {
    return {
      key: 'river',
      labelEn: 'River',
      labelHi: 'नदी',
      promptEn: 'Identify the highlighted River on the map.',
      promptHi: 'मानचित्र पर हाइलाइट की गई नदी की पहचान करें।',
    };
  }

  // 11. Minerals, Corridors, History & Culture
  if (
    featureType === 'corridor' ||
    /\b(corridor|imec|instc|kaladan)\b/.test(hay)
  ) {
    return {
      key: 'corridor',
      labelEn: 'Strategic Corridor',
      labelHi: 'सामरिक गलियारा',
      promptEn: 'Identify the highlighted Strategic Corridor on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए सामरिक गलियारे की पहचान करें।',
    };
  }
  if (
    subCat === 'minerals_belts' ||
    subCat === 'energy_industry' ||
    subCat === 'world_minerals_industry'
  ) {
    return {
      key: 'mineral_belt',
      labelEn: 'Mineral / Resource Site',
      labelHi: 'खनिज / संसाधन क्षेत्र',
      promptEn: 'Identify the highlighted Mineral / Resource site on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए खनिज / संसाधन स्थल की पहचान करें।',
    };
  }
  if (
    loc.subject_pillar === 'history_culture' ||
    subCat === 'ivc_prehistoric' ||
    subCat === 'ancient_medieval_sites' ||
    subCat === 'buddhist_jain_caves' ||
    subCat === 'temples_heritage'
  ) {
    return {
      key: 'heritage_site',
      labelEn: 'Historical / Cultural Site',
      labelHi: 'ऐतिहासिक / सांस्कृतिक स्थल',
      promptEn: 'Identify the highlighted Historical / Cultural site on the map.',
      promptHi: 'मानचित्र पर हाइलाइट किए गए ऐतिहासिक / सांस्कृतिक स्थल की पहचान करें।',
    };
  }

  return {
    key: 'location',
    labelEn: 'Atlas Location',
    labelHi: 'मानचित्र स्थल',
    promptEn: 'Identify the highlighted location on the map.',
    promptHi: 'मानचित्र पर हाइलाइट किए गए स्थान की पहचान करें।',
  };
}

// ============================================================================
// Haversine Geographic Proximity + Tiered Hard-Distractor Engine
// ============================================================================

export function haversineDistanceKm(
  lat1?: number | null,
  lng1?: number | null,
  lat2?: number | null,
  lng2?: number | null
): number {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return R * c;
}

function getMacroRegionBucket(loc: RecallCandidateLike): string {
  const region = (loc.region ?? '').toLowerCase();
  const state = (loc.state_or_country ?? loc.state ?? '').toLowerCase();
  const mouth = (loc.metadata?.mouth ?? '').toLowerCase();
  const name = loc.name.toLowerCase();
  const lat = typeof loc.lat === 'number' && Number.isFinite(loc.lat) ? loc.lat : null;
  const lng = typeof loc.lng === 'number' && Number.isFinite(loc.lng) ? loc.lng : null;

  if (region === 'india') {
    if (
      /andaman|nicobar|lakshadweep/.test(state) ||
      /andaman|nicobar|lakshadweep/.test(name)
    ) {
      return 'india_islands';
    }
    if (
      (loc.sub_category ?? '').toLowerCase() === 'rivers' &&
      (mouth.includes('arabian') ||
        mouth.includes('khambhat') ||
        mouth.includes('kutch') ||
        /\b(narmada|tapi|tapti|mahi|sabarmati|luni|mandovi|zuari|sharavathi|periyar|bharathapuzha)\b/.test(
          name
        ))
    ) {
      return 'india_west_flowing';
    }
    if (
      /jammu|kashmir|ladakh|himachal|uttarakhand|sikkim|arunachal|assam|meghalaya|manipur|mizoram|nagaland|tripura|tibet|nepal/.test(
        state
      ) ||
      (lat !== null && lat >= 25.5)
    ) {
      if (lng !== null && lng >= 88.5) return 'india_northeast_himalayan';
      return 'india_himalayan';
    }
    return 'india_peninsular';
  }

  // World macro-quadrant fallback
  if (lat !== null && lng !== null) {
    if (lng < -30) return lat >= 12 ? 'world_americas_n' : 'world_americas_s';
    if (lng >= -30 && lng <= 60) {
      if (lat >= 34) return 'world_europe_med';
      if (lat >= 12) return 'world_mena';
      return 'world_africa_sub';
    }
    return lat >= 15 ? 'world_asia_e' : 'world_indo_pacific';
  }
  return 'world_other';
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface RecallDistractorOptions {
  /** IDs belonging to the current active Day / Topic Recall Deck (highest Tier 1 priority) */
  deckIds?: Set<string>;
}

/**
 * Tiered UPSC Hard-Distractor Selector:
 *   Tier 1: Same region + (same active deck OR same sub_category/category) within
 *           geographic proximity, ranked by Haversine distance + entity-kind/basin affinity
 *           (e.g. Devprayag -> Rudraprayag, Karnaprayag, Vishnuprayag — never southern rivers).
 *   Tier 2: Same macro-region (Himalayan↔Himalayan, Peninsular↔Peninsular, West-flowing↔West-flowing)
 *           + same atlas & category, ordered by shortest Haversine distance.
 *   Tier 3+: Expanding same-atlas fallbacks, strictly enforcing unique cleaned option labels.
 */
export function selectHardDistractors<T extends RecallCandidateLike>(
  target: T,
  pool: T[],
  desiredCount = 3,
  options?: RecallDistractorOptions
): T[] {
  if (desiredCount <= 0) return [];

  const targetCleanNorm = normalizeRecallText(
    stripRecallOptionSpoilers(target.name)
  );
  const targetSubCat = (target.sub_category ?? '').toLowerCase();
  const targetCat = (target.category ?? '').toLowerCase();
  const targetRegion = (target.region ?? '').toLowerCase();
  const targetState = (
    target.state_or_country ??
    target.state ??
    ''
  ).toLowerCase();
  const targetEntity = resolveRecallEntityType(target).key;
  const targetMacro = getMacroRegionBucket(target);
  const targetParent = (target.metadata?.parent_river ?? '').toLowerCase().trim();
  const deckIds = options?.deckIds;

  const seenCleanNames = new Set<string>([targetCleanNorm]);

  interface ScoredCandidate {
    item: T;
    tier: number;
    score: number;
    distKm: number;
  }

  const scored: ScoredCandidate[] = [];

  for (let i = 0; i < pool.length; i++) {
    const item = pool[i];
    if (!item || item.id === target.id) continue;

    const cleanName = stripRecallOptionSpoilers(item.name);
    const normClean = normalizeRecallText(cleanName);
    if (!normClean || seenCleanNames.has(normClean)) continue;
    seenCleanNames.add(normClean);

    const itemSubCat = (item.sub_category ?? '').toLowerCase();
    const itemCat = (item.category ?? '').toLowerCase();
    const itemRegion = (item.region ?? '').toLowerCase();
    const itemState = (
      item.state_or_country ??
      item.state ??
      ''
    ).toLowerCase();
    const itemEntity = resolveRecallEntityType(item).key;
    const itemMacro = getMacroRegionBucket(item);
    const itemParent = (item.metadata?.parent_river ?? '').toLowerCase().trim();

    const sameRegion =
      Boolean(targetRegion) &&
      Boolean(itemRegion) &&
      targetRegion === itemRegion;
    const sameSubCat =
      Boolean(targetSubCat) &&
      Boolean(itemSubCat) &&
      targetSubCat === itemSubCat;
    const sameCat =
      sameSubCat ||
      (Boolean(targetCat) && Boolean(itemCat) && targetCat === itemCat);
    const sameEntity = targetEntity === itemEntity;
    const inSameDeck = Boolean(deckIds && deckIds.has(item.id));
    const sameMacro = sameRegion && targetMacro === itemMacro;
    const sameParent =
      Boolean(targetParent) &&
      Boolean(itemParent) &&
      targetParent === itemParent;
    const sameState =
      Boolean(targetState) &&
      Boolean(itemState) &&
      (targetState === itemState ||
        targetState.includes(itemState) ||
        itemState.includes(targetState));

    const rawDist = haversineDistanceKm(
      target.lat,
      target.lng,
      item.lat,
      item.lng
    );
    const distKm = Number.isFinite(rawDist) ? rawDist : 12000;

    let tier = 5;
    let score = distKm;

    // Tier 1: Geographic Proximity + Same Deck / Category / Basin / Entity
    if (
      sameRegion &&
      (inSameDeck || sameCat) &&
      (distKm <= 750 || sameEntity || sameParent || inSameDeck)
    ) {
      tier = 1;
      score = distKm;
      if (sameEntity) score -= 340;
      if (inSameDeck) score -= 240;
      if (sameParent) score -= 180;
      if (sameSubCat) score -= 140;
      if (sameState) score -= 110;
      if (sameMacro) score -= 90;
    } else if (sameRegion && sameCat && sameMacro) {
      // Tier 2: Same Macro-Region + Same Atlas & Category
      tier = 2;
      score = distKm - (sameEntity ? 220 : 0) - (sameState ? 80 : 0);
    } else if (sameRegion && sameCat) {
      // Tier 3: Same Atlas & Category (wider radius)
      tier = 3;
      score = distKm - (sameEntity ? 150 : 0);
    } else if (sameRegion) {
      // Tier 4: Same Atlas fallback (nearest pins)
      tier = 4;
      score = distKm - (sameMacro ? 150 : 0);
    }

    scored.push({ item, tier, score, distKm });
  }

  scored.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (Math.abs(a.score - b.score) > 0.5) return a.score - b.score;
    return hashString(`${target.id}::${a.item.id}`) - hashString(`${target.id}::${b.item.id}`);
  });

  return scored.slice(0, desiredCount).map((entry) => entry.item);
}

/**
 * Deterministically generates `count` (default 4) MCQ options containing `target`
 * plus UPSC-grade proximity hard distractors with strictly unique cleaned display labels.
 */
export function generateRecallOptions<T extends RecallCandidateLike>(
  target: T,
  pool: T[],
  count = 4,
  options?: RecallDistractorOptions
): T[] {
  const desiredDistractors = Math.max(0, count - 1);
  if (desiredDistractors === 0) return [target];

  const distractors = selectHardDistractors(
    target,
    pool,
    desiredDistractors,
    options
  );
  const selected: T[] = [target, ...distractors];

  // Deterministic Fisher-Yates shuffle seeded by target.id
  let seed = hashString(`shuffle::${target.id}`) || 1;
  const nextRand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = selected[i];
    selected[i] = selected[j];
    selected[j] = tmp;
  }

  return selected;
}

// ============================================================================
// Name Redactor + UPSC 2-Statement Prelims Trap Question Generator
// ============================================================================

function escapeRegexChars(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Redacts the target location's own name (EN & HI) from any clue or fact
 * so hints, Tap-on-Map clues, and Statement Traps never leak the answer!
 */
export function redactLocationNameFromText(
  text: string,
  target: { name: string; name_hi?: string | null },
  replacementEn = 'this location',
  replacementHi = 'यह स्थान'
): string {
  if (!text) return '';
  let result = text;
  const isDevanagari = /[\u0900-\u097F]/.test(text);
  const repl = isDevanagari ? replacementHi : replacementEn;

  const tokensToRedact: string[] = [];
  const cleanEn = stripRecallOptionSpoilers(target.name);
  if (cleanEn.length >= 3) tokensToRedact.push(cleanEn);
  const strippedEn = stripLocationSuffixes(normalizeRecallText(cleanEn));
  if (strippedEn.length >= 4 && strippedEn !== cleanEn.toLowerCase()) {
    tokensToRedact.push(strippedEn);
  }
  if (target.name_hi) {
    const cleanHi = stripRecallOptionSpoilers(target.name_hi);
    if (cleanHi.length >= 2) tokensToRedact.push(cleanHi);
  }

  // Sort longest first so multi-word names are redacted cleanly before single words
  tokensToRedact.sort((a, b) => b.length - a.length);

  for (let i = 0; i < tokensToRedact.length; i++) {
    const tok = tokensToRedact[i].trim();
    if (!tok) continue;
    const isAscii = /^[a-z0-9\s-]+$/i.test(tok);
    const re = isAscii
      ? new RegExp(`\\b${escapeRegexChars(tok)}\\b`, 'gi')
      : new RegExp(escapeRegexChars(tok), 'g');
    result = result.replace(re, repl);
  }

  return result.replace(/\s+/g, ' ').trim();
}

export interface UpscTrapStatement {
  id: 1 | 2;
  topicKey: string;
  text_en: string;
  text_hi: string;
  isTrue: boolean;
  reason_en: string;
  reason_hi: string;
}

export interface UpscStatementTrapQuestion {
  targetId: string;
  statements: [UpscTrapStatement, UpscTrapStatement];
  correctKey: 'A' | 'B' | 'C' | 'D';
  /** True if either statement directly tests state_or_country (so Hint avoids spoiling it) */
  testsState: boolean;
}

interface CandidateStatement {
  topicKey: string;
  text_en: string;
  text_hi: string;
  reason_en: string;
  reason_hi: string;
}

function getDistinctStatePeer<T extends RecallCandidateLike>(
  target: T,
  peers: T[]
): T | null {
  const tState = normalizeRecallText(target.state_or_country ?? target.state ?? '');
  if (!tState) return null;
  for (let i = 0; i < peers.length; i++) {
    const pState = normalizeRecallText(
      peers[i].state_or_country ?? peers[i].state ?? ''
    );
    if (
      pState &&
      pState !== tState &&
      !tState.includes(pState) &&
      !pState.includes(tState)
    ) {
      return peers[i];
    }
  }
  return null;
}

function cleanShortClause(raw: string, maxLen = 145): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (trimmed.length <= maxLen) return trimmed;
  const cut = trimmed.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > 80 ? cut.slice(0, lastSpace) : cut}…`;
}

/**
 * Generates a genuine 2-statement UPSC Prelims MCQ for `target` using its own
 * verified attributes and plausible trap statements swapped from its closest
 * Haversine peer pins (left vs right bank swap, neighbor state swap, peer fact swap).
 */
export function buildUpscStatementTrapQuestion<T extends RecallCandidateLike>(
  target: T,
  pool: T[],
  deckIds?: Set<string>
): UpscStatementTrapQuestion {
  const cleanTarget = stripRecallOptionSpoilers(target.name);
  const cleanTargetHi = stripRecallOptionSpoilers(target.name_hi || target.name);
  const entity = resolveRecallEntityType(target);
  const meta = target.metadata ?? {};

  // Pull closest peer pins (Haversine proximity + same category) for hyper-realistic traps!
  const nearbyPeers = selectHardDistractors(target, pool, 6, { deckIds });
  const primaryPeer = nearbyPeers[0] ?? null;
  const primaryPeerClean = primaryPeer
    ? stripRecallOptionSpoilers(primaryPeer.name)
    : 'a neighboring feature';
  const primaryPeerCleanHi = primaryPeer
    ? stripRecallOptionSpoilers(primaryPeer.name_hi || primaryPeer.name)
    : 'एक पड़ोसी स्थल';

  const truePool: CandidateStatement[] = [];
  const falsePool: CandidateStatement[] = [];

  // 1. Tributary Left vs Right Bank OR Parent River
  const leftTribs = meta.left_tributaries ?? [];
  const rightTribs = meta.right_tributaries ?? [];
  if (leftTribs.length > 0) {
    const lt = stripRecallOptionSpoilers(leftTribs[0]);
    truePool.push({
      topicKey: 'tributary',
      text_en: `${lt} joins this river as a left-bank tributary.`,
      text_hi: `${lt} इस नदी की बाएँ तट (Left-bank) की सहायक नदी है।`,
      reason_en: `True — ${lt} is indeed a left-bank tributary of ${cleanTarget}.`,
      reason_hi: `सही — ${lt} वास्तव में ${cleanTargetHi} के बाएँ तट की सहायक नदी है।`,
    });
    falsePool.push({
      topicKey: 'tributary',
      text_en: `${lt} joins this river as a right-bank tributary.`,
      text_hi: `${lt} इस नदी की दाएँ तट (Right-bank) की सहायक नदी है।`,
      reason_en: `False (Bank-Swap Trap) — ${lt} is a LEFT-bank tributary of ${cleanTarget}, not right-bank.`,
      reason_hi: `गलत (तट-अदलाबदली ट्रैप) — ${lt}, ${cleanTargetHi} के बाएँ तट की सहायक नदी है, दाएँ तट की नहीं।`,
    });
  } else if (rightTribs.length > 0) {
    const rt = stripRecallOptionSpoilers(rightTribs[0]);
    truePool.push({
      topicKey: 'tributary',
      text_en: `${rt} joins this river as a right-bank tributary.`,
      text_hi: `${rt} इस नदी की दाएँ तट (Right-bank) की सहायक नदी है।`,
      reason_en: `True — ${rt} is a right-bank tributary of ${cleanTarget}.`,
      reason_hi: `सही — ${rt}, ${cleanTargetHi} के दाएँ तट की सहायक नदी है।`,
    });
    falsePool.push({
      topicKey: 'tributary',
      text_en: `${rt} joins this river as a left-bank tributary.`,
      text_hi: `${rt} इस नदी की बाएँ तट (Left-bank) की सहायक नदी है।`,
      reason_en: `False (Bank-Swap Trap) — ${rt} is a RIGHT-bank tributary of ${cleanTarget}, not left-bank.`,
      reason_hi: `गलत (तट-अदलाबदली ट्रैप) — ${rt}, ${cleanTargetHi} के दाएँ तट की सहायक नदी है, बाएँ तट की नहीं।`,
    });
  } else if (meta.parent_river) {
    const parent = stripRecallOptionSpoilers(meta.parent_river);
    truePool.push({
      topicKey: 'tributary',
      text_en: `It forms part of the ${parent} river system.`,
      text_hi: `यह ${parent} नदी तंत्र का हिस्सा है।`,
      reason_en: `True — ${cleanTarget} belongs to the ${parent} drainage system.`,
      reason_hi: `सही — ${cleanTargetHi}, ${parent} नदी तंत्र से जुड़ा है।`,
    });
    const diffParentPeer = nearbyPeers.find(
      (p) =>
        p.metadata?.parent_river &&
        normalizeRecallText(p.metadata.parent_river) !==
          normalizeRecallText(parent)
    );
    if (diffParentPeer && diffParentPeer.metadata?.parent_river) {
      const wrongParent = stripRecallOptionSpoilers(
        diffParentPeer.metadata.parent_river
      );
      falsePool.push({
        topicKey: 'tributary',
        text_en: `It forms part of the ${wrongParent} river system.`,
        text_hi: `यह ${wrongParent} नदी तंत्र का हिस्सा है।`,
        reason_en: `False — ${cleanTarget} belongs to the ${parent} system, not ${wrongParent}.`,
        reason_hi: `गलत — ${cleanTargetHi}, ${parent} तंत्र का भाग है, ${wrongParent} का नहीं।`,
      });
    }
  }

  // 2. Mouth / Drainage Direction (Arabian Sea vs Bay of Bengal swap or Peer swap)
  if (meta.mouth) {
    const mouthClean = redactLocationNameFromText(meta.mouth, target);
    truePool.push({
      topicKey: 'mouth',
      text_en: `Its outflow / mouth drains into ${mouthClean}.`,
      text_hi: `इसका मुहाना / जल निकास ${mouthClean} में मिलता है।`,
      reason_en: `True — ${cleanTarget} drains into ${meta.mouth}.`,
      reason_hi: `सही — ${cleanTargetHi} का मुहाना ${meta.mouth} है।`,
    });
    const mouthLower = meta.mouth.toLowerCase();
    if (mouthLower.includes('bay of bengal')) {
      falsePool.push({
        topicKey: 'mouth',
        text_en: 'It drains westward directly into the Arabian Sea.',
        text_hi: 'यह पश्चिम की ओर बहकर सीधे अरब सागर में गिरती है।',
        reason_en: `False — ${cleanTarget} drains into ${meta.mouth}, not the Arabian Sea.`,
        reason_hi: `गलत — ${cleanTargetHi} अरब सागर में नहीं बल्कि ${meta.mouth} में गिरती है।`,
      });
    } else if (mouthLower.includes('arabian sea') || mouthLower.includes('khambhat')) {
      falsePool.push({
        topicKey: 'mouth',
        text_en: 'It drains eastward directly into the Bay of Bengal.',
        text_hi: 'यह पूर्व की ओर बहकर सीधे बंगाल की खाड़ी में गिरती है।',
        reason_en: `False — ${cleanTarget} drains into ${meta.mouth}, not the Bay of Bengal.`,
        reason_hi: `गलत — ${cleanTargetHi} बंगाल की खाड़ी में नहीं बल्कि ${meta.mouth} में गिरती है।`,
      });
    }
  }

  // 3. Origin Statement (with peer origin swap)
  if (meta.origin) {
    const originClean = redactLocationNameFromText(meta.origin, target);
    truePool.push({
      topicKey: 'origin',
      text_en: `It originates near ${originClean}.`,
      text_hi: `इसका उद्गम ${originClean} के निकट होता है।`,
      reason_en: `True — ${cleanTarget} originates at ${meta.origin}.`,
      reason_hi: `सही — ${cleanTargetHi} का उद्गम ${meta.origin} से होता है।`,
    });
    const diffOriginPeer = nearbyPeers.find(
      (p) =>
        p.metadata?.origin &&
        normalizeRecallText(p.metadata.origin) !==
          normalizeRecallText(meta.origin ?? '')
    );
    if (diffOriginPeer && diffOriginPeer.metadata?.origin) {
      const peerOrigin = redactLocationNameFromText(
        diffOriginPeer.metadata.origin,
        diffOriginPeer
      );
      falsePool.push({
        topicKey: 'origin',
        text_en: `It originates near ${peerOrigin}.`,
        text_hi: `इसका उद्गम ${peerOrigin} के निकट होता है।`,
        reason_en: `False — ${peerOrigin} is the origin of ${stripRecallOptionSpoilers(diffOriginPeer.name)}, whereas ${cleanTarget} originates near ${meta.origin}.`,
        reason_hi: `गलत — ${peerOrigin} से ${stripRecallOptionSpoilers(diffOriginPeer.name_hi || diffOriginPeer.name)} निकलती है, जबकि ${cleanTargetHi} का उद्गम ${meta.origin} है।`,
      });
    }
  }

  // 4. Lake Type / Mountain Type / Flagship Species / Dynasty / Parenthetical Confluence
  const parenClue = extractParentheticalClue(target.name);
  if (parenClue) {
    truePool.push({
      topicKey: 'signature',
      text_en: `It is specifically noted for: ${parenClue}.`,
      text_hi: `इस स्थान की प्रमुख पहचान है: ${parenClue}।`,
      reason_en: `True — ${cleanTarget} is famous for ${parenClue}.`,
      reason_hi: `सही — ${cleanTargetHi} की पहचान (${parenClue}) से है।`,
    });
    const diffParenPeer = nearbyPeers.find((p) => {
      const pc = extractParentheticalClue(p.name);
      return Boolean(pc && normalizeRecallText(pc) !== normalizeRecallText(parenClue));
    });
    if (diffParenPeer) {
      const peerParen = extractParentheticalClue(diffParenPeer.name);
      if (peerParen) {
        falsePool.push({
          topicKey: 'signature',
          text_en: `It is specifically noted for: ${peerParen}.`,
          text_hi: `इस स्थान की प्रमुख पहचान है: ${peerParen}।`,
          reason_en: `False — "${peerParen}" describes nearby ${stripRecallOptionSpoilers(diffParenPeer.name)}, whereas ${cleanTarget} is ${parenClue}.`,
          reason_hi: `गलत — "${peerParen}" निकटवर्ती ${stripRecallOptionSpoilers(diffParenPeer.name_hi || diffParenPeer.name)} की विशेषता है, ${cleanTargetHi} की नहीं।`,
        });
      }
    }
  }

  if (meta.mountain_type) {
    truePool.push({
      topicKey: 'geo_type',
      text_en: `Geologically, this feature is classified as ${meta.mountain_type}.`,
      text_hi: `भूगर्भिक रूप से इसे ${meta.mountain_type} की श्रेणी में रखा जाता है।`,
      reason_en: `True — ${cleanTarget} is classified as ${meta.mountain_type}.`,
      reason_hi: `सही — ${cleanTargetHi} को ${meta.mountain_type} के रूप में वर्गीकृत किया जाता है।`,
    });
    const mtLower = meta.mountain_type.toLowerCase();
    const swappedMt = mtLower.includes('block') || mtLower.includes('horst')
      ? 'Young Fold Mountain'
      : mtLower.includes('residual') || mtLower.includes('old fold')
        ? 'Young Fold Mountain'
        : 'Block Mountain (Horst)';
    falsePool.push({
      topicKey: 'geo_type',
      text_en: `Geologically, this feature is classified as a ${swappedMt}.`,
      text_hi: `भूगर्भिक रूप से यह एक ${swappedMt} है।`,
      reason_en: `False — ${cleanTarget} is ${meta.mountain_type}, NOT a ${swappedMt}.`,
      reason_hi: `गलत — ${cleanTargetHi}, ${meta.mountain_type} है, ${swappedMt} नहीं।`,
    });
  }

  if (meta.lake_type) {
    truePool.push({
      topicKey: 'lake_type',
      text_en: `It is a ${meta.lake_type}${meta.salinity ? ` (${meta.salinity})` : ''} waterbody.`,
      text_hi: `यह एक ${meta.lake_type}${meta.salinity ? ` (${meta.salinity})` : ''} जलाशय है।`,
      reason_en: `True — ${cleanTarget} is a ${meta.lake_type}${meta.salinity ? ` (${meta.salinity})` : ''} feature.`,
      reason_hi: `सही — ${cleanTargetHi} एक ${meta.lake_type} जलाशय है।`,
    });
    const ltLower = meta.lake_type.toLowerCase();
    const swappedLt = ltLower.includes('lagoon')
      ? 'Tectonic Freshwater Lake'
      : ltLower.includes('tectonic')
        ? 'Coastal Brackish Lagoon'
        : 'Meteoritic Crater Lake';
    falsePool.push({
      topicKey: 'lake_type',
      text_en: `It is classified as a ${swappedLt}.`,
      text_hi: `इसे ${swappedLt} के रूप में वर्गीकृत किया जाता है।`,
      reason_en: `False — ${cleanTarget} is a ${meta.lake_type}, not a ${swappedLt}.`,
      reason_hi: `गलत — ${cleanTargetHi} एक ${meta.lake_type} है, ${swappedLt} नहीं।`,
    });
  }

  if (meta.flagship_species && meta.flagship_species.length > 0) {
    const sp = meta.flagship_species[0];
    truePool.push({
      topicKey: 'species',
      text_en: `It is a key protected habitat for ${sp.name} (IUCN: ${sp.iucn}).`,
      text_hi: `यह ${sp.name} (IUCN: ${sp.iucn}) का एक प्रमुख संरक्षित आवास है।`,
      reason_en: `True — ${sp.name} (${sp.iucn}) is a flagship species of ${cleanTarget}.`,
      reason_hi: `सही — ${sp.name} (${sp.iucn}), ${cleanTargetHi} की प्रमुख प्रजाति है।`,
    });
    const diffSpPeer = nearbyPeers.find(
      (p) =>
        p.metadata?.flagship_species &&
        p.metadata.flagship_species.length > 0 &&
        normalizeRecallText(p.metadata.flagship_species[0].name) !==
          normalizeRecallText(sp.name)
    );
    if (diffSpPeer && diffSpPeer.metadata?.flagship_species?.[0]) {
      const wrongSp = diffSpPeer.metadata.flagship_species[0];
      falsePool.push({
        topicKey: 'species',
        text_en: `Its primary flagship species highlighted in UPSC PYQs is ${wrongSp.name}.`,
        text_hi: `UPSC में इसकी प्रमुख पहचान ${wrongSp.name} के आवास के रूप में की जाती है।`,
        reason_en: `False — ${wrongSp.name} is associated with ${stripRecallOptionSpoilers(diffSpPeer.name)}, whereas ${cleanTarget} is known for ${sp.name}.`,
        reason_hi: `गलत — ${wrongSp.name}, ${stripRecallOptionSpoilers(diffSpPeer.name_hi || diffSpPeer.name)} से जुड़ी है, जबकि ${cleanTargetHi}, ${sp.name} के लिए प्रसिद्ध है।`,
      });
    }
  }

  // 5. State / Country Statement (with nearby neighbor state swap)
  const targetState = (target.state_or_country ?? target.state ?? '').trim();
  if (targetState) {
    truePool.push({
      topicKey: 'state',
      text_en: `It lies in / flows through ${targetState}.`,
      text_hi: `यह ${targetState} में स्थित है / से होकर गुजरता है।`,
      reason_en: `True — ${cleanTarget} is located in ${targetState}.`,
      reason_hi: `सही — ${cleanTargetHi}, ${targetState} में स्थित है।`,
    });
    const diffStatePeer = getDistinctStatePeer(target, nearbyPeers);
    if (diffStatePeer) {
      const wrongState = (
        diffStatePeer.state_or_country ??
        diffStatePeer.state ??
        ''
      ).trim();
      if (wrongState) {
        falsePool.push({
          topicKey: 'state',
          text_en: `It is located exclusively in ${wrongState}.`,
          text_hi: `यह मुख्यतः ${wrongState} में स्थित है।`,
          reason_en: `False — ${cleanTarget} is in ${targetState}, whereas ${wrongState} is where nearby ${stripRecallOptionSpoilers(diffStatePeer.name)} is located.`,
          reason_hi: `गलत — ${cleanTargetHi}, ${targetState} में स्थित है; ${wrongState} में निकटवर्ती ${stripRecallOptionSpoilers(diffStatePeer.name_hi || diffStatePeer.name)} स्थित है।`,
        });
      }
    }
  }

  // 6. Redacted Quick Facts (guaranteed universal fallback for TRUE and Peer-Swapped FALSE)
  const targetFactsEn = target.quick_facts ?? [];
  const targetFactsHi = target.quick_facts_hi ?? [];
  for (let i = 0; i < Math.min(2, targetFactsEn.length); i++) {
    const rawEn = targetFactsEn[i];
    if (!rawEn || rawEn.trim().length < 15) continue;
    const redactedEn = cleanShortClause(
      redactLocationNameFromText(rawEn, target, `This ${entity.labelEn.toLowerCase()}`)
    );
    const rawHi = targetFactsHi[i] ?? rawEn;
    const redactedHi = cleanShortClause(
      redactLocationNameFromText(rawHi, target, `This ${entity.labelEn.toLowerCase()}`, `यह ${entity.labelHi}`)
    );
    truePool.push({
      topicKey: `fact_${i}`,
      text_en: redactedEn,
      text_hi: redactedHi,
      reason_en: `True — verified UPSC fact for ${cleanTarget}.`,
      reason_hi: `सही — यह ${cleanTargetHi} का सत्यापित UPSC तथ्य है।`,
    });
  }

  // Borrow peer quick fact as plausible FALSE trap statement
  for (let pIdx = 0; pIdx < Math.min(3, nearbyPeers.length); pIdx++) {
    const peer = nearbyPeers[pIdx];
    const peerFactsEn = peer.quick_facts ?? [];
    const peerFactsHi = peer.quick_facts_hi ?? [];
    const rawPeerEn = peerFactsEn[0];
    if (!rawPeerEn || rawPeerEn.trim().length < 15) continue;
    const peerClean = stripRecallOptionSpoilers(peer.name);
    const peerCleanHi = stripRecallOptionSpoilers(peer.name_hi || peer.name);
    const redactedEn = cleanShortClause(
      redactLocationNameFromText(rawPeerEn, peer, `This ${entity.labelEn.toLowerCase()}`)
    );
    const rawPeerHi = peerFactsHi[0] ?? rawPeerEn;
    const redactedHi = cleanShortClause(
      redactLocationNameFromText(rawPeerHi, peer, `This ${entity.labelEn.toLowerCase()}`, `यह ${entity.labelHi}`)
    );
    // Avoid collision if peer fact happens to be identical text
    const duplicatesTrue = truePool.some(
      (t) => normalizeRecallText(t.text_en) === normalizeRecallText(redactedEn)
    );
    if (!duplicatesTrue) {
      falsePool.push({
        topicKey: `peer_fact_${pIdx}`,
        text_en: redactedEn,
        text_hi: redactedHi,
        reason_en: `False (Peer-Swap Trap) — this fact describes nearby ${peerClean}, NOT ${cleanTarget}.`,
        reason_hi: `गलत (पड़ोसी-अदलाबदली ट्रैप) — यह तथ्य निकटवर्ती ${peerCleanHi} का है, ${cleanTargetHi} का नहीं।`,
      });
    }
  }

  // Ultimate fallback safety net (if a pin had minimal metadata)
  if (truePool.length === 0) {
    truePool.push({
      topicKey: 'entity_true',
      text_en: `The highlighted feature is classified as a ${entity.labelEn}.`,
      text_hi: `हाइलाइट किया गया स्थल एक ${entity.labelHi} के रूप में वर्गीकृत है।`,
      reason_en: `True — ${cleanTarget} is a ${entity.labelEn}.`,
      reason_hi: `सही — ${cleanTargetHi} एक ${entity.labelHi} है।`,
    });
  }
  if (truePool.length === 1) {
    truePool.push({
      topicKey: 'atlas_true',
      text_en:
        target.region === 'world'
          ? 'It is part of the World Geography & International Relations Atlas syllabus.'
          : 'It is a high-yield location inside the Indian subcontinent Atlas syllabus.',
      text_hi:
        target.region === 'world'
          ? 'यह विश्व भूगोल एवं अंतर्राष्ट्रीय संबंध एटलस पाठ्यक्रम का भाग है।'
          : 'यह भारतीय उपमहाद्वीप एटलस पाठ्यक्रम का एक प्रमुख स्थल है।',
      reason_en: `True — ${cleanTarget} is mapped in the ${target.region === 'world' ? 'World' : 'India'} Atlas.`,
      reason_hi: `सही — ${cleanTargetHi}, ${target.region === 'world' ? 'विश्व' : 'भारत'} एटलस का महत्वपूर्ण स्थल है।`,
    });
  }
  if (falsePool.length === 0) {
    falsePool.push({
      topicKey: 'fallback_false_1',
      text_en: `It is identical to nearby ${primaryPeerClean} in exact geographic coordinates.`,
      text_hi: `इसकी भौगोलिक स्थिति पूरी तरह ${primaryPeerCleanHi} के समान है।`,
      reason_en: `False — ${cleanTarget} and ${primaryPeerClean} are distinct Atlas locations.`,
      reason_hi: `गलत — ${cleanTargetHi} और ${primaryPeerCleanHi} दो अलग-अलग स्थान हैं।`,
    });
  }
  if (falsePool.length === 1) {
    falsePool.push({
      topicKey: 'fallback_false_2',
      text_en:
        target.region === 'world'
          ? 'It lies entirely within Peninsular India.'
          : 'It lies entirely outside the Indian subcontinent in the Southern Hemisphere.',
      text_hi:
        target.region === 'world'
          ? 'यह पूरी तरह प्रायद्वीपीय भारत के भीतर स्थित है।'
          : 'यह भारतीय उपमहाद्वीप के बाहर दक्षिणी गोलार्ध में स्थित है।',
      reason_en: `False — ${cleanTarget} belongs to the ${target.region === 'world' ? 'World' : 'India'} Atlas.`,
      reason_hi: `गलत — ${cleanTargetHi}, ${target.region === 'world' ? 'विश्व' : 'भारत'} एटलस में स्थित है।`,
    });
  }

  // Deterministically pick truth pattern: 0=(T,F)->A, 1=(F,T)->B, 2=(T,T)->C, 3=(F,F)->D
  const pattern = hashString(`upsc-trap-pattern::${target.id}`) % 4;
  const s1WantTrue = pattern === 0 || pattern === 2;
  const s2WantTrue = pattern === 1 || pattern === 2;

  const pickFrom = (
    list: CandidateStatement[],
    excludeTopicKey?: string
  ): CandidateStatement => {
    for (let i = 0; i < list.length; i++) {
      if (!excludeTopicKey || list[i].topicKey !== excludeTopicKey) {
        return list[i];
      }
    }
    return list[0];
  };

  const firstRaw = pickFrom(s1WantTrue ? truePool : falsePool);
  const secondList = s2WantTrue ? truePool : falsePool;
  // Prefer a different topicKey for statement 2 so we never ask two statements about the same attribute
  const secondRaw =
    secondList.find(
      (c) =>
        c.topicKey !== firstRaw.topicKey &&
        normalizeRecallText(c.text_en) !== normalizeRecallText(firstRaw.text_en)
    ) ??
    secondList.find(
      (c) =>
        normalizeRecallText(c.text_en) !== normalizeRecallText(firstRaw.text_en)
    ) ??
    secondList[0];

  const stmt1: UpscTrapStatement = {
    id: 1,
    topicKey: firstRaw.topicKey,
    text_en: firstRaw.text_en,
    text_hi: firstRaw.text_hi,
    isTrue: s1WantTrue,
    reason_en: firstRaw.reason_en,
    reason_hi: firstRaw.reason_hi,
  };

  const stmt2: UpscTrapStatement = {
    id: 2,
    topicKey: secondRaw.topicKey,
    text_en: secondRaw.text_en,
    text_hi: secondRaw.text_hi,
    isTrue: s2WantTrue,
    reason_en: secondRaw.reason_en,
    reason_hi: secondRaw.reason_hi,
  };

  const correctKey: 'A' | 'B' | 'C' | 'D' =
    stmt1.isTrue && !stmt2.isTrue
      ? 'A'
      : !stmt1.isTrue && stmt2.isTrue
        ? 'B'
        : stmt1.isTrue && stmt2.isTrue
          ? 'C'
          : 'D';

  return {
    targetId: target.id,
    statements: [stmt1, stmt2],
    correctKey,
    testsState: stmt1.topicKey === 'state' || stmt2.topicKey === 'state',
  };
}
