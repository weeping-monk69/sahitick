import indiaEnvDeepMapSeedRaw from '@/data/seeds/mapping/india-environment-deep-mapping.json';
import indiaEnvMapSeedRaw from '@/data/seeds/mapping/india-environment-mapping.json';
import indiaGeoMapSeedRaw from '@/data/seeds/mapping/india-geography-mapping.json';
import indiaHistDeepMapSeedRaw from '@/data/seeds/mapping/india-history-deep-mapping.json';
import indiaHistMapSeedRaw from '@/data/seeds/mapping/india-history-culture-mapping.json';
import indiaHumanEconMapSeedRaw from '@/data/seeds/mapping/india-human-economic-mapping.json';
import indiaMtnDeepMapSeedRaw from '@/data/seeds/mapping/india-mountains-hills-peaks-deep-mapping.json';
import indiaRiversDeepMapSeedRaw from '@/data/seeds/mapping/india-rivers-tributaries-deep-mapping.json';
import placesInNews2026MapSeedRaw from '@/data/seeds/mapping/places-in-news-2025-26-mapping.json';
import worldCaMapSeedRaw from '@/data/seeds/mapping/world-and-ca-mapping.json';
import worldGeoDeepMapSeedRaw from '@/data/seeds/mapping/world-geography-deep-mapping.json';
import worldMtnDeepMapSeedRaw from '@/data/seeds/mapping/world-mountains-peaks-deep-mapping.json';
import { getLocalMappingQuestions } from '@/lib/exploreData';
import type { MappingSeedFile } from '@/lib/seedSchemas';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import type { Question } from '@/types/diagnostic';
import {
  derivePillarFromLegacy,
  deriveSubCategoryFromLegacy,
  SUB_CATEGORY_META,
  type MapGeoJsonPath,
  type MapLocation,
  type MapLocationMetadata,
  type MapLocationWithQuestions,
  type MapRegion,
  type SpatialOrderMode,
  type WorldContinent,
} from '@/types/mapping';

const LOCAL_MAPPING_SEEDS: MappingSeedFile[] = [
  indiaGeoMapSeedRaw as unknown as MappingSeedFile,
  indiaRiversDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaMtnDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaHumanEconMapSeedRaw as unknown as MappingSeedFile,
  indiaEnvMapSeedRaw as unknown as MappingSeedFile,
  indiaEnvDeepMapSeedRaw as unknown as MappingSeedFile,
  indiaHistMapSeedRaw as unknown as MappingSeedFile,
  indiaHistDeepMapSeedRaw as unknown as MappingSeedFile,
  worldCaMapSeedRaw as unknown as MappingSeedFile,
  worldGeoDeepMapSeedRaw as unknown as MappingSeedFile,
  worldMtnDeepMapSeedRaw as unknown as MappingSeedFile,
  placesInNews2026MapSeedRaw as unknown as MappingSeedFile,
];

export const REGION_VIEWPORTS: Record<
  MapRegion,
  { center: [number, number]; zoom: number; mobileZoom: number }
> = {
  india: { center: [22.5, 82.0], zoom: 5, mobileZoom: 4 },
  world: { center: [20.0, 15.0], zoom: 2, mobileZoom: 2 },
};

function localMapLocId(slug: string): string {
  return `local-loc:${slug}`;
}

function localQuestionId(slug: string): string {
  return `local-q:${slug}`;
}

function normalizeMetadata(raw: unknown): MapLocationMetadata {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  return raw as MapLocationMetadata;
}

export function normalizeMapLocationRow(
  raw: Partial<MapLocation> & {
    id: string;
    name: string;
    slug: string;
    region: MapRegion;
    category: string;
    lat: number;
    lng: number;
  }
): MapLocation {
  const normalizedMetadata = normalizeMetadata(raw.metadata);
  const subjectPillar = derivePillarFromLegacy(
    raw.category,
    raw.subject_pillar
  );
  const derivedSubCategory = deriveSubCategoryFromLegacy(
    raw.category,
    raw.region,
    raw.sub_category
  );
  const subCategory =
    normalizedMetadata.atlas_sub_category &&
    normalizedMetadata.atlas_sub_category in SUB_CATEGORY_META
      ? normalizedMetadata.atlas_sub_category
      : derivedSubCategory;

  return {
    id: raw.id,
    name: raw.name,
    name_hi: raw.name_hi ?? null,
    slug: raw.slug,
    region: raw.region,
    category: raw.category as MapLocation['category'],
    subject_pillar: subjectPillar,
    sub_category: subCategory,
    state_or_country: raw.state_or_country ?? null,
    era_or_period: raw.era_or_period ?? null,
    metadata: normalizedMetadata,
    lat: raw.lat,
    lng: raw.lng,
    zoom_level: raw.zoom_level ?? 6,
    geojson_path: (raw.geojson_path as MapGeoJsonPath | null) ?? null,
    quick_facts: Array.isArray(raw.quick_facts) ? raw.quick_facts : [],
    quick_facts_hi: Array.isArray(raw.quick_facts_hi)
      ? raw.quick_facts_hi
      : null,
    pyq_years: Array.isArray(raw.pyq_years) ? raw.pyq_years : [],
    is_free_sample: Boolean(raw.is_free_sample),
    created_at: raw.created_at,
  };
}

export function buildLocalMapCatalog(): MapLocationWithQuestions[] {
  const localQuestions = getLocalMappingQuestions();
  const questionById = new Map<string, Question>(
    localQuestions.map((q) => [q.id, q])
  );

  // Build slug -> question IDs mapping from modular seed packs
  const qIdsByLocSlug = new Map<string, string[]>();
  for (const seed of LOCAL_MAPPING_SEEDS) {
    for (const q of seed.questions) {
      const qId = localQuestionId(q.slug);
      for (const locSlug of q.location_slugs) {
        const list = qIdsByLocSlug.get(locSlug) ?? [];
        if (!list.includes(qId)) list.push(qId);
        qIdsByLocSlug.set(locSlug, list);
      }
    }
  }

  // Deduplicate by slug (first seed wins so v3 modular packs take precedence)
  const seenSlugs = new Set<string>();
  const result: MapLocationWithQuestions[] = [];

  for (const seed of LOCAL_MAPPING_SEEDS) {
    for (const loc of seed.locations) {
      if (seenSlugs.has(loc.slug)) continue;
      seenSlugs.add(loc.slug);

      const qIds = qIdsByLocSlug.get(loc.slug) ?? [];
      const linkedQuestions = qIds
        .map((id) => questionById.get(id))
        .filter((q): q is Question => Boolean(q));

      const pyqCount = linkedQuestions.filter(
        (q) => q.source_type === 'PYQ_15YR'
      ).length;
      const mockCount = linkedQuestions.length - pyqCount;

      const normalized = normalizeMapLocationRow({
        id: localMapLocId(loc.slug),
        name: loc.name,
        name_hi: loc.name_hi ?? null,
        slug: loc.slug,
        region: loc.region,
        category: loc.category,
        subject_pillar: loc.subject_pillar,
        sub_category: loc.sub_category,
        state_or_country: loc.state_or_country ?? null,
        era_or_period: loc.era_or_period ?? null,
        metadata: loc.metadata ?? {},
        lat: loc.lat,
        lng: loc.lng,
        zoom_level: loc.zoom_level ?? 6,
        geojson_path: (loc.geojson_path as MapGeoJsonPath | null) ?? null,
        quick_facts: loc.quick_facts,
        quick_facts_hi: loc.quick_facts_hi ?? null,
        pyq_years: loc.pyq_years ?? [],
        is_free_sample: Boolean(loc.is_free_sample),
      });

      result.push({
        ...normalized,
        question_ids: qIds,
        linked_questions: linkedQuestions,
        pyq_count: pyqCount,
        mock_count: mockCount,
      });
    }
  }

  return result;
}

export async function fetchMapCatalog(): Promise<{
  locations: MapLocationWithQuestions[];
  allQuestions: Question[];
  source: 'supabase' | 'local';
}> {
  const client = getSupabaseBrowserClient();
  if (client) {
    try {
      const [locRes, linkRes] = await Promise.all([
        client
          .from('map_locations')
          .select('*')
          .order('is_free_sample', { ascending: false })
          .order('name', { ascending: true }),
        client
          .from('map_location_questions')
          .select('map_location_id, question_id'),
      ]);

      if (!locRes.error && Array.isArray(locRes.data) && locRes.data.length > 0) {
        const rawLocs = locRes.data as Array<
          Partial<MapLocation> & {
            id: string;
            name: string;
            slug: string;
            region: MapRegion;
            category: string;
            lat: number;
            lng: number;
          }
        >;
        const links = (linkRes.data ?? []) as Array<{
          map_location_id: string;
          question_id: string;
        }>;

        const allQuestionIds = Array.from(
          new Set(links.map((l) => l.question_id))
        );

        let questionsById = new Map<string, Question>();
        if (allQuestionIds.length > 0) {
          const { data: qRows } = await client
            .from('questions')
            .select('*')
            .in('id', allQuestionIds);

          if (Array.isArray(qRows)) {
            questionsById = new Map(
              (qRows as Question[]).map((q) => [q.id, q])
            );
          }
        }

        const qIdsByLocId = new Map<string, string[]>();
        for (const l of links) {
          const list = qIdsByLocId.get(l.map_location_id) ?? [];
          if (!list.includes(l.question_id)) list.push(l.question_id);
          qIdsByLocId.set(l.map_location_id, list);
        }

        const locations: MapLocationWithQuestions[] = rawLocs.map((rawLoc) => {
          const normalized = normalizeMapLocationRow(rawLoc);
          const qIds = qIdsByLocId.get(normalized.id) ?? [];
          const linkedQuestions = qIds
            .map((id) => questionsById.get(id))
            .filter((q): q is Question => Boolean(q));
          const pyqCount = linkedQuestions.filter(
            (q) => q.source_type === 'PYQ_15YR'
          ).length;
          const mockCount = linkedQuestions.length - pyqCount;

          return {
            ...normalized,
            question_ids: qIds,
            linked_questions: linkedQuestions,
            pyq_count: pyqCount,
            mock_count: mockCount,
          };
        });

        return {
          locations,
          allQuestions: Array.from(questionsById.values()),
          source: 'supabase',
        };
      }
    } catch {
      // Fall back to local seeds cleanly
    }
  }

  const localLocations = buildLocalMapCatalog();
  const uniqueQMap = new Map<string, Question>();
  for (const loc of localLocations) {
    for (const q of loc.linked_questions) {
      uniqueQMap.set(q.id, q);
    }
  }

  return {
    locations: localLocations,
    allQuestions: Array.from(uniqueQMap.values()),
    source: 'local',
  };
}

// ============================================================================
// Atlas Search & Spatial Ordering Helpers
// ============================================================================

export function matchesWorldContinent(
  loc: MapLocationWithQuestions,
  continent: WorldContinent
): boolean {
  if (continent === 'all') return true;
  const raw = (loc.metadata?.continent ?? '').trim().toLowerCase();
  if (!raw) return false;
  const normalized = raw.replace(/[\s-]+/g, '_');
  if (normalized === continent) return true;
  if (continent === 'north_america' && (normalized === 'n_america' || normalized === 'n._america')) {
    return true;
  }
  if (continent === 'south_america' && (normalized === 's_america' || normalized === 's._america')) {
    return true;
  }
  if (continent === 'west_asia' && (normalized === 'middle_east' || normalized === 'mena')) {
    return true;
  }
  if (continent === 'oceania' && normalized === 'australia') {
    return true;
  }
  return false;
}

export function matchesAtlasSearch(
  loc: MapLocationWithQuestions,
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const meta = loc.metadata ?? {};
  const haystackParts: string[] = [
    loc.name,
    loc.name_hi ?? '',
    loc.slug,
    loc.state_or_country ?? '',
    loc.era_or_period ?? '',
    loc.sub_category.replace(/_/g, ' '),
    loc.subject_pillar.replace(/_/g, ' '),
    meta.tooltip_hook ?? '',
    meta.continent ?? '',
    meta.current_type ?? '',
    meta.resource_type ?? '',
    meta.mineral_or_crop ?? '',
    meta.state_or_basin ?? '',
    meta.river_or_coast ?? '',
    meta.tribe_status ?? '',
    meta.strategic_importance ?? '',
    meta.dynasty_or_ruler ?? '',
    meta.architectural_style ?? '',
    meta.associated_river ?? '',
    meta.biome ?? '',
    meta.origin ?? '',
    meta.mouth ?? '',
    meta.highest_peak ?? '',
    meta.why_in_news ?? '',
    meta.strategic_significance ?? '',
    ...(meta.flagship_species?.map((s) => `${s.name} ${s.iucn}`) ?? []),
    ...(meta.rivers_passing ?? []),
    ...(meta.key_findings ?? []),
    ...(meta.left_tributaries ?? []),
    ...(meta.right_tributaries ?? []),
    ...(meta.bordering ?? []),
    ...loc.quick_facts,
    ...(loc.quick_facts_hi ?? []),
    ...loc.pyq_years.map(String),
  ];

  const haystack = haystackParts.join(' ').toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export function computeSpatialOrderRanks(
  locations: MapLocationWithQuestions[],
  mode: SpatialOrderMode
): Map<string, number> {
  const ranks = new Map<string, number>();
  if (mode === 'off' || locations.length === 0) return ranks;

  const sorted = [...locations].sort((a, b) => {
    if (mode === 'ns') {
      if (b.lat !== a.lat) return b.lat - a.lat; // North -> South
      return a.lng - b.lng;
    }
    // West -> East
    if (a.lng !== b.lng) return a.lng - b.lng;
    return b.lat - a.lat;
  });

  sorted.forEach((loc, idx) => {
    ranks.set(loc.id, idx + 1);
  });
  return ranks;
}

export function getLocationTooltipHook(
  loc: MapLocationWithQuestions,
  isHi: boolean
): string {
  if (isHi && loc.metadata?.tooltip_hook_hi) {
    return loc.metadata.tooltip_hook_hi;
  }
  if (loc.metadata?.tooltip_hook) {
    return loc.metadata.tooltip_hook;
  }
  if (loc.metadata?.why_in_news) {
    return loc.metadata.why_in_news;
  }
  const facts =
    isHi && loc.quick_facts_hi && loc.quick_facts_hi.length > 0
      ? loc.quick_facts_hi
      : loc.quick_facts;
  const raw = facts[0] ?? loc.state_or_country ?? '';
  return raw.length > 96 ? `${raw.slice(0, 93)}…` : raw;
}

// ============================================================================
// Active Recall Pin-Drop Clue Generator
// ============================================================================

const CURATED_PIN_CLUES: Record<string, { en: string; hi: string }> = {
  'indus-shyok-nubra': {
    en: 'Tap the trans-Himalayan river system flowing northwest strictly between the Ladakh and Zanskar ranges.',
    hi: 'लद्दाख और जांस्कर श्रेणियों के बीच उत्तर-पश्चिम दिशा में बहने वाली ट्रांस-हिमालयी नदी प्रणाली पर टैप करें।',
  },
  'jhelum-wular-lake': {
    en: 'Locate the Kashmir Valley river rising from Verinag spring that directly feeds Wular Lake.',
    hi: 'वेरीनाग झरने से निकलकर वुलर झील का भरण करने वाली कश्मीर घाटी की नदी को चिह्नित करें।',
  },
  'chenab-river-basin': {
    en: 'Tap the largest Indus tributary by volume, formed by Chandra and Bhaga streams near Bara Lacha La.',
    hi: 'बारा लाचा ला के पास चंद्रा और भागा धाराओं से बनने वाली सिंधु की सबसे बड़ी सहायक नदी पर टैप करें।',
  },
  'sutlej-shipki-la': {
    en: 'Locate the antecedent river rising near Rakshastal (Tibet) that enters India through Shipki La pass.',
    hi: 'तिब्बत के राक्षसताल से निकलकर शिपकी ला दर्रे से भारत में प्रवेश करने वाली पूर्ववर्ती नदी को चुनें।',
  },
  'ganga-river-system': {
    en: 'Tap the river formed at Devprayag by Bhagirathi & Alaknanda, fed on the left by Ramganga, Gomti, Ghaghara, Gandak & Kosi.',
    hi: 'देवप्रयाग में भागीरथी और अलकनंदा के संगम से बनने वाली उस नदी पर टैप करें जिसकी बाएँ तट की सहायक गोमती, घाघरा व कोसी हैं।',
  },
  'yamuna-river-system': {
    en: 'Locate the longest tributary of the Ganga rising from Bandarpunch and joined from the south by Chambal, Betwa & Ken.',
    hi: 'बंदरपूँछ से निकलने वाली गंगा की सबसे लंबी सहायक नदी को चिह्नित करें जिसमें चंबल, बेतवा और केन मिलती हैं।',
  },
  'teesta-rangeet-river': {
    en: 'Tap the Sikkim river rising from Tso Lhamo (NOT Brahmaputra source) fed by the Rangeet tributary.',
    hi: 'सिक्किम से निकलने वाली उस नदी पर टैप करें जिसकी प्रमुख सहायक नदी रंगीत है।',
  },
  'brahmaputra-siang-lohit': {
    en: 'Locate the river entering Arunachal Pradesh as Siang and joined by Dibang & Lohit near Sadiya.',
    hi: 'अरुणाचल में सियांग के रूप में प्रवेश कर दिबांग व लोहित से मिलने वाली नदी पर टैप करें।',
  },
  'mahanadi-river-basin': {
    en: 'Tap the east-flowing river rising in Sihawa Hills (Chhattisgarh) that hosts Hirakud Dam & Satkosia Gorge.',
    hi: 'सिहावा पहाड़ियों (छत्तीसगढ़) से निकलने वाली उस नदी पर टैप करें जिस पर हीराकुंड बांध और सतकोसिया गॉर्ज स्थित हैं।',
  },
  'godavari-pranahita-indravati': {
    en: 'Tap the "Dakshin Ganga" basin fed by left-bank tributaries Pranahita and Indravati.',
    hi: 'प्राणहिता और इंद्रावती सहायक नदियों से पोषित "दक्षिण गंगा" बेसिन को चुनें।',
  },
  'krishna-tungabhadra-bhima': {
    en: 'Locate the peninsular river rising near Mahabaleshwar whose basin hosts Nagarjunasagar–Srisailam Tiger Reserve.',
    hi: 'महाबलेश्वर से निकलने वाली उस प्रायद्वीपीय नदी पर टैप करें जिसके गॉर्ज में नागार्जुनसागर टाइगर रिज़र्व है।',
  },
  'kaveri-kabini-basin': {
    en: 'Tap the southern river rising in Brahmagiri Hills that receives water from BOTH SW and NE monsoons.',
    hi: 'ब्रह्मगिरि पहाड़ियों से निकलने वाली उस नदी पर टैप करें जो दक्षिण-पश्चिम और उत्तर-पूर्वी दोनों मानसून से जल पाती है।',
  },
  'narmada-rift-valley': {
    en: 'Locate the largest west-flowing peninsular river flowing through a rift valley between Vindhya and Satpura.',
    hi: 'विंध्य और सतपुड़ा के बीच भ्रंश घाटी में पश्चिम की ओर बहने वाली सबसे बड़ी नदी को चुनें।',
  },
  'tapi-rift-valley': {
    en: 'Tap the west-flowing rift river rising at Multai (Betul, MP) between the Satpura and Ajanta ranges.',
    hi: 'सतपुड़ा और अजंता श्रेणियों के बीच मध्य प्रदेश के मुलताई से निकलने वाली पश्चिम-प्रवाही नदी पर टैप करें।',
  },
  'himalayas-greater-arc': {
    en: 'Tap the 2,400 km young fold mountain arc stretching from Nanga Parbat to Namcha Barwa.',
    hi: 'नंगा पर्वत से नामचा बरवा तक फैले 2,400 किमी लंबे नवीन वलित पर्वत चाप पर टैप करें।',
  },
  'western-ghats-sahyadri': {
    en: 'Locate the continuous escarpment spanning 6 states whose elevation increases North to South (Anamudi highest peak).',
    hi: '6 राज्यों में फैले उस सतत कगार को चिह्नित करें जिसकी ऊँचाई उत्तर से दक्षिण बढ़ती है (सर्वोच्च शिखर अनामुडी)।',
  },
  'eastern-ghats-discontinuous': {
    en: 'Tap the discontinuous hill chain (Nallamala, Seshachalam, Javadi, Shevaroy) dissected by east-flowing rivers.',
    hi: 'पूर्व-प्रवाही नदियों द्वारा विच्छेदित असतत पर्वत शृंखला (नल्लामाला, शेषाचलम, जवादी) पर टैप करें।',
  },
  'aravalli-range-ridge': {
    en: 'Locate India’s oldest Pre-Cambrian residual fold range crowned by Guru Shikhar (1,722 m).',
    hi: 'गुरु शिखर (1,722 मी) से सुशोभित भारत की प्राचीनतम प्री-कैम्ब्रियन अवशिष्ट पर्वत श्रेणी को चुनें।',
  },
  'vindhya-range-escarpment': {
    en: 'Tap the escarpment range (with Kaimur Hills) forming the northern wall of the Narmada Rift Valley.',
    hi: 'नर्मदा भ्रंश घाटी की उत्तरी दीवार बनाने वाली कगार पर्वत श्रेणी (कैमूर पहाड़ियों सहित) पर टैप करें।',
  },
  'satpura-range-block': {
    en: 'Locate the classic horst block mountain sandwiched between Narmada (N) & Tapi (S), crowned by Dhupgarh.',
    hi: 'नर्मदा (उत्तर) और तापी (दक्षिण) के बीच स्थित धूपगढ़ शिखर वाले ब्लॉक पर्वत को चिह्नित करें।',
  },
  'zoji-la-pass': {
    en: 'Tap the Greater Himalayan pass on NH-1 connecting Srinagar Valley to Dras, Kargil & Leh.',
    hi: 'NH-1 पर श्रीनगर घाटी को द्रास, कारगिल और लेह से जोड़ने वाले दर्रे पर टैप करें।',
  },
  'khardung-la-nubra': {
    en: 'Tap the Ladakh Range pass connecting Leh (Indus Valley) to Shyok and Nubra Valley.',
    hi: 'लेह को श्योक और नुब्रा घाटी से जोड़ने वाले लद्दाख श्रेणी के दर्रे पर टैप करें।',
  },
  'lipulekh-pass-tri-junction': {
    en: 'Locate the Kumaon (Uttarakhand) tri-junction pass used for the Kailash Mansarovar Yatra.',
    hi: 'कैलाश मानसरोवर यात्रा मार्ग पर स्थित उत्तराखंड के त्रिसंगम दर्रे को चिह्नित करें।',
  },
  'nathu-la-jelep-la': {
    en: 'Tap the Sikkim border passes connecting India to Tibet’s Chumbi Valley near Doklam.',
    hi: 'सिक्किम को तिब्बत की चुंबी घाटी से जोड़ने वाले दर्रों पर टैप करें।',
  },
  'sela-pass-bomdi-la': {
    en: 'Locate the Arunachal Pradesh high-altitude tunnel axis ensuring all-weather access to Tawang.',
    hi: 'तवांग को बारहमासी संपर्क प्रदान करने वाले अरुणाचल प्रदेश के दर्रे/सुरंग को चुनें।',
  },
  'palghat-palakkad-gap': {
    en: 'Tap the Western Ghats gap separating the Nilgiri Hills (North) from Anaimalai Hills (South).',
    hi: 'नीलगिरि (उत्तर) को अन्नामलाई (दक्षिण) से अलग करने वाले पश्चिमी घाट के दर्रे पर टैप करें।',
  },
  'namcha-barwa-syntaxial-bend': {
    en: 'Locate the eastern Himalayan syntaxial bend peak where Yarlung Tsangpo makes its U-turn into India.',
    hi: 'पूर्वी हिमालय के उस अक्षसंघीय मोड़ शिखर पर टैप करें जहाँ यारलुंग त्सांगपो भारत की ओर मुड़ती है।',
  },
  'siachen-glacier-nubra': {
    en: 'Tap the eastern Karakoram glacier situated directly NORTH of Nubra Valley (UPSC 2020 PYQ).',
    hi: 'नुब्रा घाटी के ठीक उत्तर में स्थित पूर्वी काराकोरम ग्लेशियर को चिह्नित करें (UPSC 2020 PYQ)।',
  },
  'chambal-river-system': {
    en: 'Locate the north-flowing Malwa river famous for deep badland ravines and the National Gharial Sanctuary.',
    hi: 'बीहड़ स्थलाकृति और राष्ट्रीय घड़ियाल अभयारण्य के लिए प्रसिद्ध मालवा से उत्तरगामी नदी को चिह्नित करें।',
  },
  'son-river-system': {
    en: 'Tap the Amarkantak radial-drainage river flowing parallel to the Kaimur Range to join the Ganga near Patna.',
    hi: 'अमरकंटक से निकलकर कैमूर श्रेणी के समानांतर बहते हुए पटना के पास गंगा में मिलने वाली नदी को चुनें।',
  },
  'ravi-beas-rivers': {
    en: 'Locate the Himachal–Punjab pair containing the ONLY major Indus tributary flowing entirely inside India.',
    hi: 'हिमाचल–पंजाब की उस नदी जोड़ी को चिह्नित करें जिसमें पूर्णतः भारत में बहने वाली एकमात्र सिंधु सहायक शामिल है।',
  },
  'tungabhadra-river': {
    en: 'Tap Krishna’s largest tributary whose boulder-strewn southern bank hosts UNESCO Hampi (Vijayanagara).',
    hi: 'कृष्णा की सबसे बड़ी सहायक नदी को चुनें जिसके दक्षिणी तट पर यूनेस्को स्थल हम्पी स्थित है।',
  },
  'deccan-plateau': {
    en: 'Identify the Late Cretaceous basaltic lava plateau famed for Black Regur soil and gentle W→E drainage.',
    hi: 'काली रेगुर मिट्टी और क्रेटेशियस बेसाल्ट लावा से निर्मित विशाल प्रायद्वीपीय पठार की पहचान करें।',
  },
  'malwa-plateau': {
    en: 'Locate the triangular volcanic plateau between Aravalli and Vindhya draining into both Arabian Sea & Ganga.',
    hi: 'अरावली और विंध्य के बीच स्थित दोहरे अपवाह तंत्र वाले ज्वालामुखीय पठार को चिह्नित करें।',
  },
  'chota-nagpur-plateau': {
    en: 'Identify the "Ruhr of India" mineral heartland divided by the Damodar rift valley (Parasnath highest peak).',
    hi: 'दामोदर भ्रंश घाटी द्वारा विभाजित "भारत का रूर" कहे जाने वाले खनिज पठार को चुनें।',
  },
  'bundelkhand-plateau': {
    en: 'Locate the Archaean granite-gneiss upland hosting Panna diamonds and the Ken–Betwa interlinking corridor.',
    hi: 'पन्ना हीरा क्षेत्र और केन–बेतवा नदी जोड़ो परियोजना वाले प्राचीन ग्रेनाइट पठार को चिह्नित करें।',
  },
  'baghelkhand-plateau': {
    en: 'Tap the eastern MP–Chhattisgarh plateau acting as the water divide between the Son (N) and Mahanadi (S).',
    hi: 'उत्तर में सोन और दक्षिण में महानदी बेसिन के बीच जल-विभाजक बनाने वाले पठार को चुनें।',
  },
  'meghalaya-karbi-anglong-plateau': {
    en: 'Identify the NE Peninsular Block outlier separated by the Malda Fault (Garo–Khasi–Jaintia W→E).',
    hi: 'मालदा भ्रंश द्वारा अलग प्रायद्वीपीय खंड के उत्तर-पूर्वी विस्तार (गारो–खासी–जयंतिया) की पहचान करें।',
  },
  'telangana-plateau': {
    en: 'Locate the Archaean gneiss plateau dissected by Godavari & Krishna, famous for Kakatiya tanks & Singareni coal.',
    hi: 'गोदावरी व कृष्णा द्वारा विच्छेदित, तालाब सिंचाई और सिंगरेनी कोयला हेतु प्रसिद्ध पठार को चुनें।',
  },
  'karnataka-mysore-plateau': {
    en: 'Tap the southern plateau split into Malnad (W) & Maidan (E), famed for Baba Budan coffee & Dharwar iron/gold.',
    hi: 'मालनाड व मैदान में विभाजित, बाबा बूदन कॉफ़ी व धारवाड़ खनिजों हेतु प्रसिद्ध दक्षिणी पठार को चिह्नित करें।',
  },
  'ladakh-plateau': {
    en: 'Identify India’s highest Trans-Himalayan cold desert plateau hosting Changthang plains & Pangong Tso.',
    hi: 'चांगथांग मैदान और पैंगोंग त्सो झील वाले भारत के सबसे ऊँचे ट्रांस-हिमालयी शीत मरुस्थलीय पठार को चुनें।',
  },
  'bab-el-mandeb-strait': {
    en: 'Locate the maritime chokepoint linking the Red Sea to the Gulf of Aden between Yemen and Djibouti.',
    hi: 'लाल सागर को अदन की खाड़ी से जोड़ने वाले यमन व जिबूती के बीच के जलडमरूमध्य पर टैप करें।',
  },
  'strait-of-hormuz': {
    en: 'Tap the oil chokepoint linking the Persian Gulf to the Gulf of Oman between Iran and Oman/UAE.',
    hi: 'फारस की खाड़ी को ओमान की खाड़ी से जोड़ने वाले सामरिक जलडमरूमध्य को चिह्नित करें।',
  },
  'strait-of-malacca': {
    en: 'Locate the Southeast Asian strait linking the Andaman Sea to the South China Sea near Great Nicobar.',
    hi: 'अंडमान सागर को दक्षिण चीन सागर से जोड़ने वाले दक्षिण-पूर्व एशियाई जलडमरूमध्य पर टैप करें।',
  },
  'bosporus-dardanelles-straits': {
    en: 'Tap the Turkish Straits governed by the Montreux Convention connecting the Black Sea to the Mediterranean.',
    hi: 'मॉन्ट्रेक्स कन्वेंशन द्वारा शासित उन तुर्की जलडमरूमध्यों पर टैप करें जो काला सागर को भूमध्य सागर से जोड़ते हैं।',
  },
  'strait-of-gibraltar': {
    en: 'Locate the ~14 km strait separating Spain (Europe) from Morocco (Africa) at the Atlantic–Mediterranean mouth.',
    hi: 'स्पेन (यूरोप) को मोरक्को (अफ्रीका) से अलग करने वाले अटलांटिक–भूमध्य प्रवेश द्वार पर टैप करें।',
  },
  'black-sea-littoral': {
    en: 'Tap the Eurasian sea bordered by the GURT-BR littoral nations (Georgia, Ukraine, Russia, Türkiye, Bulgaria, Romania).',
    hi: 'GURT-BR तटवर्ती देशों से घिरे यूरेशियाई सागर को चिह्नित करें।',
  },
  'caspian-sea-five-states': {
    en: 'Locate the world’s largest inland water body bordered by the 5 TARIK nations.',
    hi: '5 TARIK देशों से घिरे विश्व के सबसे बड़े अंतर्देशीय जलाशय पर टैप करें।',
  },
  'red-sea-suez-corridor': {
    en: 'Tap the divergent-boundary sea with ZERO perennial river inflows, bordered by the DESSEY states.',
    hi: 'बिना किसी बारहमासी नदी के, DESSEY देशों से घिरे अपसारी सीमांत वाले सागर को चुनें।',
  },
  'golan-heights-levant': {
    en: 'Locate the basaltic plateau in southwestern Syria overlooking the Sea of Galilee in the Levant.',
    hi: 'दक्षिण-पश्चिमी सीरिया में गैलिली सागर के ऊपर स्थित बेसाल्टिक पठार पर टैप करें।',
  },
  'nagorno-karabakh-caucasus': {
    en: 'Tap the landlocked South Caucasus region internationally recognized as part of Azerbaijan (Lachin Corridor).',
    hi: 'दक्षिण कॉकेशस के उस स्थलरुद्ध क्षेत्र को चुनें जो लाचिन कॉरिडोर के कारण चर्चा में रहा।',
  },
  'sahel-region-west-africa': {
    en: 'Locate the semi-arid West African belt south of the Sahara where Mali, Niger & Burkina Faso formed AES.',
    hi: 'सहारा के दक्षिण में स्थित उस अर्ध-शुष्क अफ्रीकी पट्टी पर टैप करें जहाँ माली, नाइजर व बुर्किना फासो ने AES बनाया।',
  },
  'lithium-triangle-andes': {
    en: 'Tap the Andean salt-flat triangle (Argentina, Bolivia, Chile) holding >50% of global lithium reserves.',
    hi: 'विश्व के 50% से अधिक लिथियम भंडार वाले एंडीज़ (अर्जेंटीना–बोलीविया–चिली) त्रिभुज को चिह्नित करें।',
  },
};

export interface PinDropChallenge {
  targetLocation: MapLocationWithQuestions;
  clueEn: string;
  clueHi: string;
}

function buildSmartMetadataClue(loc: MapLocationWithQuestions): string | null {
  const m = loc.metadata ?? {};
  if (loc.subject_pillar === 'human_economic') {
    if (m.tribe_status) {
      return `Locate this ${m.tribe_status} community region${m.state_or_basin ? ` in ${m.state_or_basin}` : ''}${m.strategic_importance ? `: ${m.strategic_importance}` : '.'}`;
    }
    if (m.mineral_or_crop) {
      return `Identify this key ${m.resource_type ?? 'resource'} hotspot famous for ${m.mineral_or_crop}${m.state_or_basin ? ` (${m.state_or_basin})` : ''}.`;
    }
    if (m.river_or_coast && m.resource_type) {
      return `Locate this ${m.resource_type} along ${m.river_or_coast}${m.strategic_importance ? ` — ${m.strategic_importance}` : '.'}`;
    }
  }
  if (loc.subject_pillar === 'environment' && m.flagship_species?.length) {
    const sp = m.flagship_species
      .slice(0, 2)
      .map((s) => `${s.name} (${s.iucn})`)
      .join(' & ');
    const riverPart = m.rivers_passing?.length
      ? ` drained by ${m.rivers_passing[0]}`
      : '';
    return `Tap the protected area famous for ${sp}${riverPart}.`;
  }
  if (loc.subject_pillar === 'history_culture' && m.key_findings?.length) {
    const era = loc.era_or_period ? ` (${loc.era_or_period})` : '';
    return `Locate the heritage site${era} renowned for: ${m.key_findings[0]}`;
  }
  if (loc.subject_pillar === 'current_affairs' && m.why_in_news) {
    return `Locate this Places-in-News hotspot: ${m.why_in_news}`;
  }
  if (m.tooltip_hook) {
    return `Locate this feature: ${m.tooltip_hook}`;
  }
  return null;
}

export function buildPinDropChallenges(
  locations: MapLocationWithQuestions[]
): PinDropChallenge[] {
  return locations.map((loc) => {
    const curated = CURATED_PIN_CLUES[loc.slug];
    const smart = buildSmartMetadataClue(loc);
    return {
      targetLocation: loc,
      clueEn:
        curated?.en ??
        smart ??
        loc.quick_facts[0] ??
        `Locate this ${loc.sub_category.replace(/_/g, ' ')} feature on the map.`,
      clueHi:
        curated?.hi ??
        loc.metadata?.tooltip_hook_hi ??
        loc.quick_facts_hi?.[0] ??
        smart ??
        loc.quick_facts[0] ??
        'मानचित्र पर इस स्थान को चिह्नित करें।',
    };
  });
}
