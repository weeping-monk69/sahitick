import type { MapLocationWithQuestions, MapSubCategory } from '@/types/mapping';

// ============================================================================
// 1. "क्या पढ़ना है, क्या रटना है" — UPSC Yield Priority Classification
//    Zero SQL changes: computed deterministically from pyq_years, sub_category,
//    and curated non-negotiable Prelims hotspots (~155 Must-Memorize anchors).
// ============================================================================

export type AtlasYieldTier = 'must_memorize' | 'high_yield' | 'deep_bonus';

export interface YieldTierMeta {
  tier: AtlasYieldTier;
  emoji: string;
  label: string;
  labelHi: string;
  shortLabel: string;
  badgeClass: string;
}

export const YIELD_TIER_META: Record<AtlasYieldTier, YieldTierMeta> = {
  must_memorize: {
    tier: 'must_memorize',
    emoji: '🔥',
    label: 'Must-Memorize',
    labelHi: 'रटना है',
    shortLabel: 'Must-Memorize',
    badgeClass:
      'border-[#B45309]/45 bg-[#B45309]/12 text-[#9A3412] dark:border-[#D99B43]/45 dark:bg-[#D99B43]/18 dark:text-[#FBBF24]',
  },
  high_yield: {
    tier: 'high_yield',
    emoji: '⚡',
    label: 'High-Yield',
    labelHi: 'समझें',
    shortLabel: 'High-Yield',
    badgeClass:
      'border-[#14532D]/35 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/40 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]',
  },
  deep_bonus: {
    tier: 'deep_bonus',
    emoji: '📌',
    label: 'Deep / Bonus',
    labelHi: 'अतिरिक्त',
    shortLabel: 'Deep / Bonus',
    badgeClass:
      'border-[#DED5C3] bg-[#F6F1E7] text-[#5C564C] dark:border-[#2E2A24] dark:bg-[#141311] dark:text-[#A39B8E]',
  },
};

/**
 * Curated ~155 non-negotiable UPSC Prelims anchors across India & World Atlas.
 * Combined with multi-year PYQ hotspots, this gives anxious aspirants an instant
 * 30-day pre-exam high-ROI filter without losing any of the 730+ total locations.
 */
export const MUST_MEMORIZE_SLUGS: ReadonlySet<string> = new Set([
  // India Rivers — Core Drainage & UPSC Traps
  'indus-shyok-nubra',
  'shyok-river-ladakh',
  'zanskar-river-ladakh',
  'jhelum-wular-lake',
  'chenab-river-basin',
  'ravi-beas-rivers',
  'beas-river-indus',
  'sutlej-shipki-la',
  'ganga-river-system',
  'yamuna-river-system',
  'chambal-river-system',
  'banas-river-chambal',
  'betwa-river-yamuna',
  'ken-river-yamuna',
  'son-river-system',
  'damodar-river-rift',
  'gomti-river-ganga',
  'ghaghara-river-ganga',
  'gandak-river-ganga',
  'kosi-river-ganga',
  'teesta-rangeet-river',
  'brahmaputra-siang-lohit',
  'mahanadi-river-basin',
  'subarnarekha-river-east',
  'brahmani-river-odisha',
  'godavari-pranahita-indravati',
  'pranhita-river-godavari',
  'indravati-river-godavari',
  'manjira-river-godavari',
  'krishna-tungabhadra-bhima',
  'tungabhadra-river',
  'kaveri-kabini-basin',
  'narmada-rift-valley',
  'tapi-rift-valley',
  'luni-river-rajasthan',
  'mahi-river-tropic-cancer',
  'sabarmati-river-gujarat',

  // India Mountains, Ranges, Peaks & Passes
  'himalayas-greater-arc',
  'karakoram-range-trans-himalaya',
  'k2-godwin-austen-peak',
  'ladakh-range-trans-himalaya',
  'zanskar-range-trans-himalaya',
  'pir-panjal-range-lesser-himalaya',
  'dhauladhar-range-himachal',
  'shivalik-range-outer-himalayas',
  'siachen-glacier-nubra',
  'zoji-la-pass',
  'khardung-la-nubra',
  'lipulekh-pass-tri-junction',
  'nanda-devi-peak-uttarakhand',
  'kanchenjunga-peak-sikkim',
  'nathu-la-jelep-la',
  'sela-pass-bomdi-la',
  'namcha-barwa-syntaxial-bend',
  'aravalli-range-ridge',
  'guru-shikhar-mount-abu-peak',
  'vindhya-range-escarpment',
  'satpura-range-block',
  'mahadeo-hills-dhupgarh-peak',
  'satmala-hills-maharashtra',
  'ajanta-range-maharashtra',
  'balaghat-range-maharashtra',
  'western-ghats-sahyadri',
  'eastern-ghats-discontinuous',
  'nilgiri-hills-doda-betta',
  'anaimalai-hills-anamudi',
  'cardamom-hills-kerala',
  'palghat-palakkad-gap',
  'nallamala-hills-andhra',
  'seshachalam-hills-red-sanders',
  'javadi-hills-tamil-nadu',
  'shevaroy-hills-yercaud-tn',
  'jindhagada-arma-konda-eastern-ghats-peak',
  'deccan-plateau',
  'chota-nagpur-plateau',
  'meghalaya-karbi-anglong-plateau',
  'bundelkhand-plateau',

  // Environment — Flagship Tiger Reserves, NPs & Ramsar Hotspots
  'jim-corbett-tiger-reserve',
  'kaziranga-national-park',
  'manas-national-park-assam',
  'namdapha-national-park',
  'keibul-lamjao-national-park',
  'dachigam-national-park',
  'hemis-national-park-ladakh',
  'kuno-national-park-mp',
  'kanha-tiger-reserve-mp',
  'panna-tiger-reserve-mp',
  'bandhavgarh-tiger-reserve',
  'madhav-tiger-reserve',
  'ratapani-tiger-reserve',
  'guru-ghasidas-tamor-pingla-tr',
  'ranthambore-tiger-reserve',
  'gir-national-park-gujarat',
  'desert-national-park-rajasthan',
  'nagarjunasagar-srisailam-tr',
  'sathyamangalam-tiger-reserve',
  'periyar-tiger-reserve-kerala',
  'simlipal-tiger-reserve-odisha',
  'sundarbans-tiger-reserve',

  // History & Culture — Core IVC, Ashokan, Mahajanapadas & UNESCO
  'mehrgarh-neolithic-balochistan',
  'harappa-ivc-ravi',
  'mohenjodaro-ivc-indus',
  'dholavira-ivc-gujarat',
  'lothal-ivc-gujarat',
  'kalibangan-ivc-rajasthan',
  'rakhigarhi-ivc-haryana',
  'bhimbetka-rock-shelters-mp',
  'burzahom-neolithic-kashmir',
  'magadha-rajagriha',
  'assaka-asmaka-potana',
  'avanti-ujjain',
  'gandhara-taxila',
  'maski-ashokan-edict-karnataka',
  'dhauli-ashokan-edict-odisha',
  'girnar-junagadh-rock-edict',
  'sanchi-stupa-mp',
  'amaravati-stupa-andhra',
  'ajanta-caves-maharashtra',
  'ellora-caves-maharashtra',
  'nalanda-mahavihara-bihar',
  'hampi-vijayanagara-unesco',
  'mahabalipuram-pallava-unesco',
  'brihadeeswarar-thanjavur-chola',

  // Human & Economic — Core Minerals, All 7 Nuclear Plants, Ports & NW-1
  'singhbhum-noamundi-iron',
  'bailadila-iron-ore',
  'jharia-coalfield',
  'jaduguda-uranium-mine',
  'tummalapalle-uranium-belt',
  'khetri-copper-belt',
  'reasi-degana-lithium-reserves',
  'tarapur-nuclear-plant',
  'rawatbhata-nuclear-plant',
  'narora-nuclear-plant',
  'kakrapar-nuclear-plant',
  'kaiga-nuclear-plant',
  'kalpakkam-nuclear-plant',
  'kudankulam-nuclear-plant',
  'deendayal-kandla-port',
  'jnpt-nhava-sheva-port',
  'kochi-port',
  'visakhapatnam-port',
  'paradip-port',
  'national-waterway-1-ganga',

  // World Geography — Chokepoints, Seas, Rift Lakes, Currents & Deserts
  'red-sea-suez-corridor',
  'bab-el-mandeb-strait',
  'strait-of-hormuz',
  'persian-gulf',
  'suez-canal-egypt',
  'dead-sea-levant',
  'strait-of-malacca',
  'bosporus-dardanelles-straits',
  'strait-of-gibraltar',
  'black-sea-littoral',
  'caspian-sea-five-states',
  'nile-river-africa',
  'congo-zaire-river',
  'limpopo-river-africa',
  'lake-turkana-kenya',
  'lake-victoria-africa',
  'lake-tanganyika-rift',
  'lake-malawi-nyasa-rift',
  'lake-chad-basin',
  'mekong-river-se-asia',
  'gulf-stream-current',
  'labrador-current',
  'canary-current',
  'benguela-current',
  'humboldt-peru-current',
  'kuroshio-current',
  'oyashio-current',
  'sahara-desert-africa',
  'namib-desert-africa',
  'atacama-desert-chile',
  'lithium-triangle-andes',
  'sahel-region-west-africa',

  // 2025–26 High-Probability Places in News
  'sarnath-45th-unesco-2026-ca',
  'maratha-military-landscapes-44th-unesco-ca',
  'vizhinjam-international-seaport-kerala-ca',
  'madhav-tiger-reserve-58th-news',
  'ratapani-tiger-reserve-57th-news',
  'great-nicobar-transshipment-port-news',
  'gerd-blue-nile-ethiopia',
  'gulf-of-aqaba-eilat-red-sea-ca',
  'port-of-haifa-israel-imec-ca',
  'muscat-oman-india-cepa-2026-ca',
  'golan-heights-levant',
  'horn-of-africa-somaliland-djibouti',
  'baltic-states-suwalki-gap-ca',
  'chagos-archipelago-diego-garcia-ca',
  'point-nemo-south-pacific-ca',
  'anak-krakatau-sunda-strait-2026-ca',
]);

const HIGH_YIELD_SUBCATEGORIES: ReadonlySet<MapSubCategory> = new Set<MapSubCategory>([
  'rivers',
  'mountains_passes',
  'plateaus',
  'tiger_reserves',
  'national_parks',
  'ramsar_biosphere',
  'ivc_prehistoric',
  'ashokan_buddhist_jain',
  'temples_unesco',
  'energy_nuclear_oil',
  'ports_waterways',
  'minerals_belts',
  'straits_seas',
  'ocean_currents_winds',
  'places_in_news_india',
  'places_in_news_world',
]);

export function getLocationYieldTier(
  loc: MapLocationWithQuestions
): AtlasYieldTier {
  if (MUST_MEMORIZE_SLUGS.has(loc.slug) || loc.pyq_years.length >= 2) {
    return 'must_memorize';
  }
  if (
    loc.pyq_years.length === 1 ||
    loc.metadata?.label_tier === 1 ||
    loc.metadata?.river_tier === 'major' ||
    (HIGH_YIELD_SUBCATEGORIES.has(loc.sub_category) &&
      loc.metadata?.river_tier !== 'tributary' &&
      loc.metadata?.label_tier !== 2)
  ) {
    return 'high_yield';
  }
  return 'deep_bonus';
}

export function isMustMemorizeLocation(loc: MapLocationWithQuestions): boolean {
  return getLocationYieldTier(loc) === 'must_memorize';
}

// ============================================================================
// 2. "Why UPSC Asks This" — Exam Angle Tag Classification
// ============================================================================

export interface ExamAngleTag {
  label: string;
  labelHi: string;
  badgeClass: string;
}

export function getLocationExamAngle(
  loc: MapLocationWithQuestions
): ExamAngleTag {
  const meta = loc.metadata ?? {};

  if (loc.subject_pillar === 'current_affairs') {
    return {
      label: `${meta.year_tag ?? '2025–26'} Current Affairs`,
      labelHi: `${meta.year_tag ?? '2025–26'} समसामयिक`,
      badgeClass:
        'border-rose-600/35 bg-rose-600/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300',
    };
  }

  if (
    loc.sub_category === 'straits_seas' ||
    (meta.bordering && meta.bordering.length >= 3 && loc.region === 'world')
  ) {
    return {
      label: 'Bordering Countries Trap',
      labelHi: 'सीमावर्ती देश ट्रैप',
      badgeClass:
        'border-blue-600/35 bg-blue-600/10 text-blue-800 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-300',
    };
  }

  if (loc.subject_pillar === 'environment') {
    if (meta.rivers_passing && meta.rivers_passing.length > 0) {
      return {
        label: 'Park–River Match',
        labelHi: 'उद्यान–नदी मिलान',
        badgeClass:
          'border-emerald-700/35 bg-emerald-700/10 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    }
    return {
      label: 'Species & IUCN Habitat',
      labelHi: 'प्रजाति व IUCN आवास',
      badgeClass:
        'border-teal-700/35 bg-teal-700/10 text-teal-800 dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-teal-300',
    };
  }

  if (
    loc.sub_category === 'rivers' ||
    meta.feature_type === 'river' ||
    (meta.left_tributaries && meta.left_tributaries.length > 0) ||
    (meta.right_tributaries && meta.right_tributaries.length > 0)
  ) {
    return {
      label:
        meta.river_tier === 'tributary' || meta.parent_river
          ? 'Tributary & Confluence Trap'
          : 'Left vs Right Bank Trap',
      labelHi:
        meta.river_tier === 'tributary' || meta.parent_river
          ? 'सहायक नदी व संगम ट्रैप'
          : 'बायाँ बनाम दायाँ तट ट्रैप',
      badgeClass:
        'border-sky-600/35 bg-sky-600/10 text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-300',
    };
  }

  if (
    loc.sub_category === 'mountains_passes' ||
    loc.sub_category === 'islands_channels' ||
    loc.sub_category === 'ports_waterways' ||
    loc.sub_category === 'energy_nuclear_oil'
  ) {
    return {
      label: 'N→S / W→E Ordering Trap',
      labelHi: 'उत्तर→दक्षिण / प→पू क्रम ट्रैप',
      badgeClass:
        'border-amber-700/35 bg-amber-700/10 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300',
    };
  }

  if (loc.subject_pillar === 'history_culture') {
    return {
      label: 'Site–Finding & Dynasty Match',
      labelHi: 'स्थल–प्राप्ति व राजवंश मिलान',
      badgeClass:
        'border-violet-600/35 bg-violet-600/10 text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-300',
    };
  }

  if (
    loc.sub_category === 'ocean_currents_winds' ||
    loc.sub_category === 'deserts_grasslands'
  ) {
    return {
      label: 'Current–Desert–Fishery Link',
      labelHi: 'धारा–मरुस्थल–मत्स्य लिंक',
      badgeClass:
        'border-orange-600/35 bg-orange-600/10 text-orange-800 dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-300',
    };
  }

  if (loc.subject_pillar === 'human_economic') {
    return {
      label: 'Resource–State–Basin Match',
      labelHi: 'संसाधन–राज्य–बेसिन मिलान',
      badgeClass:
        'border-[#78350F]/35 bg-[#78350F]/10 text-[#78350F] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#FBBF24]',
    };
  }

  return {
    label: 'UPSC Spatial Anchor',
    labelHi: 'UPSC स्थानिक आधार',
    badgeClass:
      'border-[#14532D]/30 bg-[#14532D]/10 text-[#14532D] dark:border-[#34A876]/35 dark:bg-[#34A876]/15 dark:text-[#6EE7B7]',
  };
}

// ============================================================================
// 3. Curated UPSC Prelims Mnemonics & Exam Traps Library (37 Groups)
// ============================================================================

export interface AtlasMnemonic {
  id: string;
  code: string;
  title: string;
  titleHi: string;
  expansion: string;
  examTrap: string;
  examTrapHi?: string;
  slugs: string[];
}

export const ATLAS_MNEMONICS: AtlasMnemonic[] = [
  {
    id: 'red-sea-dessey',
    code: 'DESSEY',
    title: '6 Countries Bordering the Red Sea',
    titleHi: 'लाल सागर से सीमा साझा करने वाले 6 देश',
    expansion: 'Djibouti · Egypt · Saudi Arabia · Sudan · Eritrea · Yemen',
    examTrap:
      'Israel & Jordan touch ONLY the Gulf of Aqaba (NE arm), NOT the main Red Sea basin; Ethiopia is landlocked!',
    examTrapHi:
      'इज़राइल व जॉर्डन केवल अकाबा की खाड़ी को छूते हैं; इथियोपिया स्थलरुद्ध (landlocked) है!',
    slugs: [
      'red-sea-suez-corridor',
      'bab-el-mandeb-strait',
      'suez-canal-egypt',
      'gulf-of-aqaba-eilat-red-sea-ca',
    ],
  },
  {
    id: 'caspian-tarik',
    code: 'TARIK',
    title: '5 Countries Bordering the Caspian Sea',
    titleHi: 'कैस्पियन सागर के 5 तटवर्ती देश',
    expansion: 'Turkmenistan · Azerbaijan · Russia · Iran · Kazakhstan',
    examTrap:
      'Uzbekistan & Armenia do NOT touch the Caspian Sea (UPSC favourite elimination trap!).',
    examTrapHi:
      'उज़्बेकिस्तान और आर्मेनिया कैस्पियन सागर की सीमा नहीं बनाते!',
    slugs: ['caspian-sea-five-states'],
  },
  {
    id: 'black-sea-gburrt',
    code: 'G-BURR-T',
    title: '6 Countries Bordering the Black Sea',
    titleHi: 'काला सागर के 6 तटवर्ती देश',
    expansion: 'Georgia · Bulgaria · Ukraine · Russia · Romania · Türkiye',
    examTrap:
      'Moldova, Belarus & Greece do NOT touch the Black Sea; Sea of Azov connects via Kerch Strait.',
    examTrapHi:
      'मोल्दोवा, बेलारूस और ग्रीस काला सागर से नहीं लगते; आज़ोव सागर केर्च जलडमरूमध्य से जुड़ता है।',
    slugs: ['black-sea-littoral', 'bosporus-dardanelles-straits'],
  },
  {
    id: 'lake-victoria-kut',
    code: 'KUT',
    title: '3 Countries Sharing Lake Victoria',
    titleHi: 'विक्टोरिया झील से लगे 3 देश',
    expansion: 'Kenya · Uganda · Tanzania',
    examTrap:
      'Lake Victoria sits RIGHT ON the Equator (0°), is the source of White Nile, and is NOT a Rift Valley lake (unlike Tanganyika & Malawi)!',
    examTrapHi:
      'विक्टोरिया झील विषुवत रेखा पर है, व्हाइट नील का उद्गम है, पर यह रिफ्ट वैली झील नहीं है!',
    slugs: ['lake-victoria-africa'],
  },
  {
    id: 'lake-chad-cnnc',
    code: 'CNNC',
    title: '4 Countries Bordering Lake Chad',
    titleHi: 'चाड झील के 4 सीमावर्ती देश',
    expansion: 'Cameroon · Niger · Nigeria · Chad',
    examTrap:
      'Endorheic Sahel basin shrunk by ~90% since the 1960s; Central African Republic & Mali do NOT border Lake Chad.',
    examTrapHi:
      'साहेल का अंतर्देशीय बेसिन 1960 के बाद ~90% सिकुड़ चुका है; माली व CAR इसकी सीमा पर नहीं हैं।',
    slugs: ['lake-chad-basin', 'sahel-region-west-africa'],
  },
  {
    id: 'horn-of-africa-seed',
    code: 'SEED',
    title: '4 Countries of the Horn of Africa',
    titleHi: 'हॉर्न ऑफ़ अफ़्रीका के 4 देश',
    expansion: 'Somalia · Ethiopia · Eritrea · Djibouti',
    examTrap:
      'Kenya & Sudan are NOT strictly part of the 4-state Horn of Africa; Ethiopia is landlocked (hence the Somaliland/Berbera MoU news!).',
    examTrapHi:
      'केन्या और सूडान मूल 4 देशों में शामिल नहीं हैं; इथियोपिया स्थलरुद्ध है।',
    slugs: [
      'horn-of-africa-somaliland-djibouti',
      'ethiopian-highlands',
      'bab-el-mandeb-strait',
    ],
  },
  {
    id: 'baltic-states-ell',
    code: 'ELL (N→S)',
    title: '3 Baltic States Ordered North → South',
    titleHi: '3 बाल्टिक देश (उत्तर → दक्षिण क्रम)',
    expansion: 'Estonia (N) → Latvia (Middle) → Lithuania (S)',
    examTrap:
      'All 3 exited the Russian BRELL power grid in 2025; Lithuania borders Kaliningrad & Poland via the ~65 km Suwalki Gap!',
    examTrapHi:
      'तीनों 2025 में रूसी BRELL ग्रिड से अलग हुए; लिथुआनिया सुवाल्की गैप के पास है।',
    slugs: ['baltic-states-suwalki-gap-ca', 'baltic-sea-europe'],
  },
  {
    id: 'tropic-of-cancer-8-states',
    code: 'G-R-M-C · J-W-T-M (W→E)',
    title: '8 Indian States on the Tropic of Cancer (23.5°N)',
    titleHi: 'कर्क रेखा (23.5°N) पर स्थित 8 भारतीय राज्य (प→पू)',
    expansion:
      'Gujarat → Rajasthan → Madhya Pradesh → Chhattisgarh → Jharkhand → West Bengal → Tripura → Mizoram',
    examTrap:
      'Mahi River crosses 23.5°N TWICE! Manipur, Odisha & Bihar are NOT crossed. Closest capital: Ranchi; Udaipur (Tripura) is closest city.',
    examTrapHi:
      'माही नदी कर्क रेखा को दो बार काटती है! मणिपुर, ओडिशा और बिहार से यह रेखा नहीं गुजरती।',
    slugs: [
      'mahi-river-tropic-cancer',
      'sanchi-stupa-mp',
      'chota-nagpur-plateau',
      'damodar-river-rift',
      'sabarmati-river-gujarat',
    ],
  },
  {
    id: 'ist-5-states',
    code: 'U-M-C-O-A (N→S)',
    title: '5 Indian States on the IST Meridian (82.5°E)',
    titleHi: 'भारतीय मानक समय (82.5°E) पर स्थित 5 राज्य (उ→द)',
    expansion:
      'Uttar Pradesh → Madhya Pradesh → Chhattisgarh → Odisha → Andhra Pradesh',
    examTrap:
      'Passes near Mirzapur/Prayagraj (UP) and intersects the Tropic of Cancer in Koriya / Surajpur district of Chhattisgarh! Does NOT pass through Bihar, Jharkhand, or Telangana.',
    examTrapHi:
      'मिर्ज़ापुर/प्रयागराज से गुजरती है और छत्तीसगढ़ के कोरिया/सूरजपुर में कर्क रेखा को काटती है!',
    slugs: [
      'son-river-system',
      'mahanadi-river-basin',
      'guru-ghasidas-tamor-pingla-tr',
      'visakhapatnam-port',
    ],
  },
  {
    id: 'panch-prayag-order',
    code: 'V-N-K-R-D (N→S)',
    title: 'Panch Prayag Confluences Along Alaknanda (N→S)',
    titleHi: 'अलकनंदा पर पंच प्रयाग का उत्तर→दक्षिण क्रम',
    expansion:
      'Vishnuprayag (Dhauliganga) → Nandaprayag (Nandakini) → Karnaprayag (Pindar) → Rudraprayag (Mandakini) → Devprayag (Bhagirathi = Ganga)',
    examTrap:
      'Alaknanda is the common thread at ALL 5 Prayags; Mandakini joins from Kedarnath at Rudraprayag, NOT Devprayag!',
    examTrapHi:
      'पाँचों प्रयागों में अलकनंदा समान है; मंदाकिनी रुद्रप्रयाग में मिलती है, देवप्रयाग में नहीं!',
    slugs: ['ganga-river-system', 'tehri-dam-bhagirathi'],
  },
  {
    id: 'himalayan-ranges-klzpds',
    code: 'K-L-Z-P-D-S (N→S)',
    title: 'Himalayan & Trans-Himalayan Ranges (North → South)',
    titleHi: 'हिमालयी श्रेणियों का उत्तर→दक्षिण क्रम',
    expansion:
      'Karakoram → Ladakh → Zanskar → Pir Panjal → Dhauladhar → Shivalik',
    examTrap:
      'Indus flows strictly BETWEEN Ladakh (N) & Zanskar (S); Shyok flows between Karakoram & Ladakh. Kashmir Valley lies between Greater Himalayas & Pir Panjal!',
    examTrapHi:
      'सिंधु नदी लद्दाख और जांस्कर के बीच बहती है; कश्मीर घाटी महान हिमालय और पीर पंजाल के बीच है!',
    slugs: [
      'karakoram-range-trans-himalaya',
      'ladakh-range-trans-himalaya',
      'zanskar-range-trans-himalaya',
      'pir-panjal-range-lesser-himalaya',
      'dhauladhar-range-himachal',
      'shivalik-range-outer-himalayas',
      'himalayas-greater-arc',
      'siachen-glacier-nubra',
    ],
  },
  {
    id: 'indus-panch-nad-order',
    code: 'I-J-C-R-B-S (N→S)',
    title: 'Indus & Panch-Nad Rivers (North → South) + IWT 1960',
    titleHi: 'सिंधु व पंचनद का उत्तर→दक्षिण क्रम + सिंधु जल संधि 1960',
    expansion:
      'Western (Pakistan): Indus · Jhelum · Chenab | Eastern (India): Ravi · Beas · Sutlej',
    examTrap:
      'BEAS is the ONLY major Indus tributary that originates AND ends wholly within India (meets Sutlej at Harike); CHENAB is the largest by volume (UPSC 2021 PYQ: Chenab receives Jhelum, Ravi & Sutlej!).',
    examTrapHi:
      'ब्यास एकमात्र प्रमुख सहायक है जो पूर्णतः भारत में बहती है; चेनाब आयतन में सबसे बड़ी है।',
    slugs: [
      'indus-shyok-nubra',
      'jhelum-wular-lake',
      'chenab-river-basin',
      'ravi-beas-rivers',
      'ravi-river-indus',
      'beas-river-indus',
      'sutlej-shipki-la',
      'shyok-river-ladakh',
      'zanskar-river-ladakh',
    ],
  },
  {
    id: 'ganga-left-bank-we',
    code: 'R-G-G-G-K-M (W→E)',
    title: 'Ganga Left-Bank Tributaries (West → East)',
    titleHi: 'गंगा की बाएँ तट की सहायक नदियाँ (पश्चिम→पूर्व)',
    expansion:
      'Ramganga → Gomti → Ghaghara → Gandak → Kosi → Mahananda',
    examTrap:
      'GOMTI is the ONLY major plains-fed (non-Himalayan) left-bank tributary (rises from Gomat Taal, Pilibhit); MAHANANDA is the easternmost left-bank tributary.',
    examTrapHi:
      'गोमती एकमात्र मैदानी उद्गम वाली प्रमुख बाएँ तट की सहायक है (पीलीभीत); महानंदा सबसे पूर्वी है।',
    slugs: [
      'ganga-river-system',
      'ramganga-river-ganga',
      'gomti-river-ganga',
      'ghaghara-river-ganga',
      'gandak-river-ganga',
      'kosi-river-ganga',
      'mahananda-river-ganga',
    ],
  },
  {
    id: 'yamuna-peninsular-csbk',
    code: 'C-S-B-K (W→E)',
    title: 'Yamuna Right-Bank Peninsular Tributaries (W→E)',
    titleHi: 'यमुना की दाएँ तट की प्रायद्वीपीय सहायक (प→पू)',
    expansion: 'Chambal → Sindh → Betwa → Ken',
    examTrap:
      'Banas (left) and Shipra/Kali Sindh/Parbati (right) join CHAMBAL, not Yamuna directly! Son joins GANGA directly (not Yamuna).',
    examTrapHi:
      'बनास और शिप्रा चंबल में मिलती हैं, सीधे यमुना में नहीं; सोन सीधे गंगा में मिलती है।',
    slugs: [
      'yamuna-river-system',
      'chambal-river-system',
      'sindh-river-yamuna',
      'betwa-river-yamuna',
      'ken-river-yamuna',
      'banas-river-chambal',
      'shipra-river-ujjain',
      'kali-sindh-river-chambal',
      'parbati-river-chambal',
    ],
  },
  {
    id: 'western-ghats-passes-tbps',
    code: 'Thal – Bhor – Pal – Shencottah (N→S)',
    title: '4 Classic Western Ghats Passes (North → South)',
    titleHi: 'पश्चिमी घाट के 4 प्रमुख दर्रे (उत्तर→दक्षिण)',
    expansion:
      'Thal Ghat (Mumbai–Nashik) → Bhor Ghat (Mumbai–Pune) → Palghat (Nilgiri–Anaimalai) → Shencottah Gap (Cardamom Hills, Kollam–Madurai)',
    examTrap:
      'Palghat (Palakkad) Gap separates Nilgiri Hills (N) from Anaimalai Hills (S) — NOT Anaimalai from Cardamom!',
    examTrapHi:
      'पालघाट दर्रा नीलगिरि (उत्तर) को अन्नामलाई (दक्षिण) से अलग करता है!',
    slugs: ['palghat-palakkad-gap', 'western-ghats-sahyadri'],
  },
  {
    id: 'southern-hills-nac',
    code: 'N-A-C (N→S)',
    title: 'Southern Peninsular Hill Knots (North → South)',
    titleHi: 'दक्षिणी प्रायद्वीपीय पहाड़ियाँ (उत्तर→दक्षिण)',
    expansion:
      'Nilgiri (Doddabetta, 2,637 m) → [Palghat Gap] → Anaimalai (Anamudi, 2,695 m) → Cardamom Hills (Elamala)',
    examTrap:
      'Anamudi (Anaimalai, Kerala) is the highest peak of Peninsular India — NOT Doddabetta! Nilgiri is the meeting knot of Western & Eastern Ghats.',
    examTrapHi:
      'अनामुडी (अन्नामलाई, केरल) प्रायद्वीपीय भारत का सर्वोच्च शिखर है, डोड्डाबेट्टा नहीं!',
    slugs: [
      'nilgiri-hills-doda-betta',
      'doddabetta-peak-nilgiris',
      'anaimalai-hills-anamudi',
      'anamudi-peak-kerala',
      'cardamom-hills-kerala',
    ],
  },
  {
    id: 'eastern-ghats-hills-ns',
    code: 'N-S-J-S (N→S)',
    title: 'Eastern Ghats Hills Sequence (North → South)',
    titleHi: 'पूर्वी घाट की पहाड़ियों का उत्तर→दक्षिण क्रम',
    expansion:
      'Nallamala → Velikonda/Palkonda → Seshachalam (AP) → Javadi → Shevaroy (TN) → Nilgiri Knot',
    examTrap:
      'Highest peak of Eastern Ghats is Jindhagada / Arma Konda (1,690 m, Andhra), NOT Mahendragiri (Odisha, 1,501 m)!',
    examTrapHi:
      'पूर्वी घाट का सर्वोच्च शिखर जिंदगड़ा/अर्मा कोंडा (1,690 मी, आंध्र) है, महेंद्रगिरि नहीं!',
    slugs: [
      'eastern-ghats-discontinuous',
      'nallamala-hills-andhra',
      'seshachalam-hills-red-sanders',
      'javadi-hills-tamil-nadu',
      'shevaroy-hills-yercaud-tn',
      'jindhagada-arma-konda-eastern-ghats-peak',
      'mahendragiri-peak-odisha',
    ],
  },
  {
    id: 'maharashtra-ranges-sabh',
    code: 'S-A-B-H (N→S)',
    title: 'Deccan Maharashtra Ranges (North → South)',
    titleHi: 'महाराष्ट्र की पर्वत श्रेणियाँ (उत्तर→दक्षिण)',
    expansion:
      'Satmala → Ajanta (wholly in MH) → Balaghat (Godavari–Bhima divide) → Harishchandra (Kalsubai)',
    examTrap:
      'Ajanta Range lies WHOLLY within Maharashtra (UPSC PYQ!). Satpura lies north of Tapi, while Satmala–Ajanta lie south of Tapi.',
    examTrapHi:
      'अजंता श्रेणी पूर्णतः महाराष्ट्र में स्थित है; सतपुड़ा तापी के उत्तर में और सतमाला–अजंता दक्षिण में हैं।',
    slugs: [
      'satmala-hills-maharashtra',
      'ajanta-range-maharashtra',
      'balaghat-range-maharashtra',
      'harishchandra-range-kalsubai-peak',
      'satpura-range-block',
      'mahadeo-hills-dhupgarh-peak',
    ],
  },
  {
    id: 'arunachal-hills-dmam',
    code: 'D-M-A-M (W→E)',
    title: 'Arunachal Pradesh Shivalik Hills (West → East)',
    titleHi: 'अरुणाचल की पहाड़ियाँ (पश्चिम→पूर्व क्रम)',
    expansion: 'Dafla → Miri → Abor → Mishmi (then Patkai Bum turns South)',
    examTrap:
      'All four are named after local tribes and represent the eastern Shivalik/Lesser Himalaya continuation north of the Brahmaputra.',
    examTrapHi:
      'चारों पहाड़ियाँ स्थानीय जनजातियों के नाम पर हैं और ब्रह्मपुत्र के उत्तर में प→पू क्रम में हैं।',
    slugs: [
      'dafla-hills-arunachal',
      'miri-hills-arunachal',
      'abor-hills-arunachal',
      'mishmi-hills-arunachal',
      'patkai-bum-purvanchal',
    ],
  },
  {
    id: 'meghalaya-gkj',
    code: 'G-K-J (W→E)',
    title: 'Meghalaya Plateau Hills (West → East)',
    titleHi: 'मेघालय पठार की पहाड़ियाँ (पश्चिम→पूर्व)',
    expansion: 'Garo (Nokrek) → Khasi (Mawsynram/Cherrapunji) → Jaintia',
    examTrap:
      'Geologically part of the PENINSULAR BLOCK (separated by Malda Fault / Garo–Rajmahal Gap), NOT the Himalayas!',
    examTrapHi:
      'भूवैज्ञानिक रूप से यह प्रायद्वीपीय पठार का हिस्सा है (मालदा भ्रंश द्वारा अलग), हिमालय का नहीं!',
    slugs: ['meghalaya-karbi-anglong-plateau'],
  },
  {
    id: 'east-flowing-peninsular-ns',
    code: 'S-B-M-G-K-K (N→S)',
    title: 'East-Flowing Peninsular Rivers (North → South)',
    titleHi: 'पूर्व-प्रवाही प्रायद्वीपीय नदियाँ (उत्तर→दक्षिण)',
    expansion:
      'Subarnarekha → Brahmani → Mahanadi → Godavari → Krishna → Pennar → Kaveri → Vaigai',
    examTrap:
      'UPSC 2021 PYQ: Brahmani & Subarnarekha rise from the Chota Nagpur Plateau (NOT Eastern Ghats!), whereas Nagavali & Vamsadhara rise in the Eastern Ghats.',
    examTrapHi:
      'ब्राह्मणी और सुवर्णरेखा छोटा नागपुर पठार से निकलती हैं, पूर्वी घाट से नहीं (UPSC 2021 PYQ)!',
    slugs: [
      'subarnarekha-river-east',
      'brahmani-river-odisha',
      'mahanadi-river-basin',
      'godavari-pranahita-indravati',
      'krishna-tungabhadra-bhima',
      'kaveri-kabini-basin',
    ],
  },
  {
    id: 'west-flowing-rivers-ns',
    code: 'L-S-M-N-T (N→S)',
    title: 'West-Flowing Rivers of Western India (N→S)',
    titleHi: 'पश्चिम भारत की पश्चिम-प्रवाही नदियाँ (उ→द)',
    expansion: 'Luni → Sabarmati → Mahi → Narmada → Tapi',
    examTrap:
      'Luni is ephemeral/inland (vanishes in Rann of Kutch); Narmada & Tapi flow in structural rift valleys and form ESTUARIES, not deltas!',
    examTrapHi:
      'लूनी अंतर्देशीय नदी है (कच्छ के रण में विलीन); नर्मदा व तापी भ्रंश घाटियों में बहकर एश्चुअरी बनाती हैं।',
    slugs: [
      'luni-river-rajasthan',
      'sabarmati-river-gujarat',
      'mahi-river-tropic-cancer',
      'narmada-rift-valley',
      'tapi-rift-valley',
    ],
  },
  {
    id: 'godavari-tributaries-trap',
    code: 'Left: P-P-I-S | Right: Manjira',
    title: 'Godavari Left-Bank vs Right-Bank Split',
    titleHi: 'गोदावरी के बाएँ व दाएँ तट की सहायक नदियाँ',
    expansion:
      'Left: Purna · Pranhita (Wardha+Wainganga+Penganga) · Indravati · Sabari | Right: Pravara · Manjira · Maner',
    examTrap:
      'UPSC PYQ favorite: Pranhita is Godavari’s LARGEST tributary; Manjira is its ONLY major right-bank tributary (Nizam Sagar Dam)!',
    examTrapHi:
      'प्राणहिता गोदावरी की सबसे बड़ी सहायक है; मंजीरा एकमात्र प्रमुख दाएँ तट की सहायक नदी है!',
    slugs: [
      'godavari-pranahita-indravati',
      'pranhita-river-godavari',
      'indravati-river-godavari',
      'manjira-river-godavari',
    ],
  },
  {
    id: 'great-lakes-homes',
    code: 'HOMES / SMHEO (W→E)',
    title: 'North American Great Lakes (West → East)',
    titleHi: 'उत्तरी अमेरिका की महान झीलें (पश्चिम→पूर्व)',
    expansion: 'Superior → Michigan → Huron → Erie → Ontario',
    examTrap:
      'Lake MICHIGAN is the ONLY Great Lake lying ENTIRELY inside the USA; all other four lie on the US–Canada border!',
    examTrapHi:
      'मिशिगन झील एकमात्र ग्रेट लेक है जो पूर्णतः अमेरिका के भीतर स्थित है!',
    slugs: [
      'lake-superior-great-lakes',
      'lake-michigan-great-lakes',
      'lake-huron-great-lakes',
      'lake-erie-great-lakes',
      'lake-ontario-great-lakes',
    ],
  },
  {
    id: 'africa-rift-lakes-tvtm',
    code: 'T-V-T-M (N→S)',
    title: 'East African Great Lakes (North → South)',
    titleHi: 'पूर्वी अफ़्रीका की महान झीलें (उत्तर→दक्षिण)',
    expansion:
      'Turkana (Kenya) → Victoria (Non-Rift!) → Tanganyika (2nd deepest) → Malawi / Nyasa',
    examTrap:
      'Lake Tanganyika is the world’s LONGEST freshwater lake (2nd deepest after Baikal); Lake Victoria sits between the Western & Eastern Rift arms, NOT inside a rift trough!',
    examTrapHi:
      'तांगानिका विश्व की सबसे लंबी मीठे पानी की झील है; विक्टोरिया रिफ्ट घाटी के भीतर नहीं है!',
    slugs: [
      'lake-turkana-kenya',
      'lake-victoria-africa',
      'lake-tanganyika-rift',
      'lake-malawi-nyasa-rift',
      'lake-albert-rift',
    ],
  },
  {
    id: 'two-cross-rivers-clm',
    code: 'C-L-M (2x Crossings)',
    title: '3 Rivers That Cross Major Latitudes TWICE',
    titleHi: 'प्रमुख अक्षांशों को दो बार काटने वाली 3 नदियाँ',
    expansion:
      'Congo (Equator 0° ×2) · Limpopo (Tropic of Capricorn 23.5°S ×2) · Mahi (Tropic of Cancer 23.5°N ×2)',
    examTrap:
      'Classic UPSC match-the-pairs staple: Congo = Equator, Limpopo = Capricorn, Mahi = Cancer!',
    examTrapHi:
      'कांगो = विषुवत रेखा (×2), लिम्पोपो = मकर रेखा (×2), माही = कर्क रेखा (×2)!',
    slugs: [
      'congo-zaire-river',
      'limpopo-river-africa',
      'mahi-river-tropic-cancer',
    ],
  },
  {
    id: 'mekong-6-states',
    code: 'C-M-L-T-C-V (N→S)',
    title: '6 Countries of the Mekong River Basin',
    titleHi: 'मेकांग नदी बेसिन के 6 देश',
    expansion: 'China → Myanmar → Laos → Thailand → Cambodia → Vietnam',
    examTrap:
      'Mekong–Ganga Cooperation (MGC) = India + 5 Lower Mekong ASEAN states (Myanmar, Laos, Thailand, Cambodia, Vietnam) — China is NOT in MGC!',
    examTrapHi:
      'मेकांग–गंगा सहयोग (MGC) में भारत + 5 आसियान देश हैं; चीन इसका सदस्य नहीं है!',
    slugs: ['mekong-river-se-asia'],
  },
  {
    id: 'persian-gulf-8-states',
    code: 'I-I-K-S-B-Q-U-O',
    title: '8 Countries Bordering the Persian Gulf',
    titleHi: 'फ़ारस की खाड़ी के 8 सीमावर्ती देश',
    expansion:
      'Iran · Iraq · Kuwait · Saudi Arabia · Bahrain · Qatar · UAE · Oman (Musandam exclave)',
    examTrap:
      'Oman touches the Strait of Hormuz via its MUSANDAM Peninsula exclave; Yemen & Jordan do NOT touch the Persian Gulf!',
    examTrapHi:
      'ओमान अपने मुसंदम प्रायद्वीप (exclave) के कारण होर्मुज़ जलडमरूमध्य पर स्थित है!',
    slugs: [
      'persian-gulf',
      'strait-of-hormuz',
      'gulf-of-oman',
      'muscat-oman-india-cepa-2026-ca',
    ],
  },
  {
    id: 'gulf-of-aqaba-eijs',
    code: 'E-I-J-S',
    title: '4 Countries Bordering the Gulf of Aqaba',
    titleHi: 'अकाबा की खाड़ी से लगे 4 देश',
    expansion: 'Egypt · Israel (Eilat) · Jordan (Aqaba) · Saudi Arabia',
    examTrap:
      'Connected to the Red Sea via the Strait of Tiran; this is Jordan’s ONLY outlet to the sea!',
    examTrapHi:
      'तिरान जलडमरूमध्य से लाल सागर से जुड़ती है; यह जॉर्डन का एकमात्र समुद्री मार्ग है!',
    slugs: [
      'gulf-of-aqaba-eilat-red-sea-ca',
      'strait-of-tiran',
      'sinai-peninsula',
    ],
  },
  {
    id: 'nuclear-plants-ns',
    code: 'N-R-K-T-K-K-K (N→S)',
    title: 'India’s 7 Operational Nuclear Plants (N→S)',
    titleHi: 'भारत के 7 कार्यशील परमाणु संयंत्र (उत्तर→दक्षिण)',
    expansion:
      'Narora (UP) → Rawatbhata (RJ) → Kakrapar (GJ) → Tarapur (MH) → Kaiga (KA) → Kalpakkam (TN) → Kudankulam (TN)',
    examTrap:
      'Tarapur is India’s oldest (1969, US BWR); Kudankulam is India’s largest (Russian VVER); Kalpakkam hosts PFBR fast breeder!',
    examTrapHi:
      'तारापुर सबसे पुराना (1969), कुडनकुलम सबसे बड़ा (रूसी VVER), कलपक्कम में PFBR स्थित है!',
    slugs: [
      'narora-nuclear-plant',
      'rawatbhata-nuclear-plant',
      'kakrapar-nuclear-plant',
      'tarapur-nuclear-plant',
      'kaiga-nuclear-plant',
      'kalpakkam-nuclear-plant',
      'kudankulam-nuclear-plant',
    ],
  },
  {
    id: 'west-coast-ports-ns',
    code: 'K-M-J-M-N-K (N→S)',
    title: 'West Coast Major Ports Ordered North → South',
    titleHi: 'पश्चिमी तट के प्रमुख बंदरगाह (उत्तर→दक्षिण)',
    expansion:
      'Kandla (Deendayal) → Mumbai → JNPT (Nhava Sheva) → Mormugao → New Mangalore → Kochi (+ Vizhinjam)',
    examTrap:
      'Kandla is a tidal port; JNPT is India’s largest container port; Vizhinjam (Kerala) is India’s 1st deepwater transshipment port (2024–25)!',
    examTrapHi:
      'कांडला ज्वारीय बंदरगाह है; विझिनजाम (केरल) भारत का पहला डीपवाटर ट्रांसशिपमेंट पोर्ट है!',
    slugs: [
      'deendayal-kandla-port',
      'mumbai-port',
      'jnpt-nhava-sheva-port',
      'mormugao-port',
      'new-mangalore-port',
      'kochi-port',
      'vizhinjam-international-seaport-kerala-ca',
    ],
  },
  {
    id: 'east-coast-ports-ns',
    code: 'K-P-V-E-C-T (N→S)',
    title: 'East Coast Major Ports Ordered North → South',
    titleHi: 'पूर्वी तट के प्रमुख बंदरगाह (उत्तर→दक्षिण)',
    expansion:
      'Kolkata/Haldia (Riverine) → Paradip → Visakhapatnam (Deepest landlocked) → Ennore (Kamarajar, corporatized) → Chennai (Artificial) → Tuticorin (VOC)',
    examTrap:
      'Visakhapatnam is India’s deepest landlocked natural harbour (Dolphin’s Nose); Kamarajar (Ennore) is the ONLY corporatized major port!',
    examTrapHi:
      'विशाखापत्तनम सबसे गहरा स्थलरुद्ध बंदरगाह है; कामराजार (एन्नोर) एकमात्र कॉर्पोरेटाइज्ड प्रमुख पोर्ट है!',
    slugs: [
      'spm-kolkata-haldia-port',
      'paradip-port',
      'visakhapatnam-port',
      'kamarajar-ennore-port',
      'chennai-port',
      'voc-tuticorin-port',
    ],
  },
  {
    id: 'cold-current-deserts',
    code: 'C-B-H-C-W → West-Coast Deserts',
    title: 'Cold Currents Driving Tropical West-Coast Deserts',
    titleHi: 'शीत महासागरीय धाराएँ व पश्चिमी तट के मरुस्थल',
    expansion:
      'Canary → Sahara · Benguela → Namib · Humboldt/Peru → Atacama · California → Mojave/Sonoran · W. Australian → Great Victoria',
    examTrap:
      'Cold currents suppress convection & create coastal fog + aridity on subtropical WESTERN margins (15°–30° N/S), while Patagonia is a rain-shadow desert!',
    examTrapHi:
      'शीत धाराएँ 15°–30° अक्षांश पर पश्चिमी तटों पर शुष्कता लाती हैं; पैटागोनिया वृष्टि-छाया मरुस्थल है!',
    slugs: [
      'canary-current',
      'sahara-desert-africa',
      'benguela-current',
      'namib-desert-africa',
      'humboldt-peru-current',
      'atacama-desert-chile',
      'california-current',
      'mojave-sonoran-deserts',
      'west-australian-current',
      'great-victoria-desert',
    ],
  },
  {
    id: 'fishing-banks-mixing',
    code: 'G+L & K+O = Richest Fishing Grounds',
    title: 'Warm + Cold Current Convergence Zones',
    titleHi: 'उष्ण व शीत धाराओं के संगम = समृद्ध मत्स्य क्षेत्र',
    expansion:
      'Gulf Stream + Labrador → Grand Banks (Newfoundland) | Kuroshio + Oyashio → Hokkaido / NW Pacific',
    examTrap:
      'Convergence creates dense advection fog AND massive plankton blooms supporting the world’s top commercial fisheries!',
    examTrapHi:
      'उष्ण व शीत धाराओं के मिलन से घना कोहरा और प्लवक (plankton) वृद्धि होती है — श्रेष्ठ मत्स्य क्षेत्र!',
    slugs: [
      'gulf-stream-current',
      'labrador-current',
      'kuroshio-current',
      'oyashio-current',
    ],
  },
  {
    id: 'indian-ocean-channels',
    code: '8° · 9° · 10° Channels (S→N)',
    title: 'Indian Ocean Island Channels (South → North)',
    titleHi: 'हिंद महासागर के प्रमुख चैनल (दक्षिण→उत्तर)',
    expansion:
      '8° Channel (Maldives–Minicoy) · 9° Channel (Minicoy–Lakshadweep) · 10° Channel (Little Andaman–Car Nicobar) · Duncan Passage (S. Andaman–Little Andaman)',
    examTrap:
      'UPSC trap: 10° Channel separates LITTLE Andaman from CAR Nicobar (NOT South Andaman); Great Channel lies between Great Nicobar & Sumatra!',
    examTrapHi:
      '10° चैनल लिटिल अंडमान और कार निकोबार के बीच है; डंकन पास साउथ व लिटिल अंडमान के बीच है!',
    slugs: [
      'minicoy-island-ins-jatayu-lakshadweep-ca',
      'sri-vijaya-puram-andaman-ca',
      'great-nicobar-transshipment-port-news',
    ],
  },
  {
    id: 'lithium-triangle-abc',
    code: 'A-B-C (Lithium Triangle)',
    title: 'Andean Lithium Triangle Brine Belt',
    titleHi: 'एंडीज़ लिथियम त्रिभुज',
    expansion: 'Argentina · Bolivia (Salar de Uyuni) · Chile (Salar de Atacama)',
    examTrap:
      'Holds >50% of world’s lithium brine resources; India’s KABIL signed a lithium exploration pact in Catamarca, Argentina!',
    examTrapHi:
      'विश्व के 50% से अधिक लिथियम भंडार; भारत की KABIL ने अर्जेंटीना के साथ समझौता किया है!',
    slugs: ['lithium-triangle-andes', 'atacama-desert-chile'],
  },
  {
    id: 'dead-sea-borders',
    code: 'I-J-P (Dead Sea)',
    title: 'Dead Sea Bordering Territories',
    titleHi: 'मृत सागर के सीमावर्ती क्षेत्र',
    expansion: 'Israel · Jordan · West Bank (Palestine)',
    examTrap:
      'Fed by the Jordan River; Lebanon & Syria do NOT touch the Dead Sea (classic UPSC elimination trap!).',
    examTrapHi:
      'जॉर्डन नदी इसमें गिरती है; लेबनान और सीरिया मृत सागर की सीमा नहीं बनाते!',
    slugs: ['dead-sea-levant', 'golan-heights-levant'],
  },
];

// Build fast O(1) lookup index by slug
const MNEMONICS_BY_SLUG = new Map<string, AtlasMnemonic[]>();
for (const mn of ATLAS_MNEMONICS) {
  for (const slug of mn.slugs) {
    const list = MNEMONICS_BY_SLUG.get(slug) ?? [];
    list.push(mn);
    MNEMONICS_BY_SLUG.set(slug, list);
  }
}

export function getMnemonicsForLocation(
  loc: MapLocationWithQuestions
): AtlasMnemonic[] {
  return MNEMONICS_BY_SLUG.get(loc.slug) ?? [];
}

// ============================================================================
// 4. Cross-Feature Live River Knowledge Graph Matcher
//    Matches parks, tiger reserves, dams, IVC/history sites, nuclear plants,
//    and tributaries to real seeded river features in our Atlas!
// ============================================================================

const RIVER_TOKEN_ALIASES: Record<string, string> = {
  satluj: 'sutlej-shipki-la',
  sutlej: 'sutlej-shipki-la',
  indus: 'indus-shyok-nubra',
  sindhu: 'indus-shyok-nubra',
  shyok: 'shyok-river-ladakh',
  nubra: 'nubra-river-ladakh',
  zanskar: 'zanskar-river-ladakh',
  jhelum: 'jhelum-wular-lake',
  kishanganga: 'kishanganga-neelum-river',
  neelum: 'kishanganga-neelum-river',
  chenab: 'chenab-river-basin',
  ravi: 'ravi-river-indus',
  beas: 'beas-river-indus',
  ganga: 'ganga-river-system',
  ganges: 'ganga-river-system',
  hooghly: 'ganga-river-system',
  hugli: 'ganga-river-system',
  bhagirathi: 'ganga-river-system',
  alaknanda: 'ganga-river-system',
  yamuna: 'yamuna-river-system',
  chambal: 'chambal-river-system',
  banas: 'banas-river-chambal',
  shipra: 'shipra-river-ujjain',
  kshipra: 'shipra-river-ujjain',
  'kali sindh': 'kali-sindh-river-chambal',
  parbati: 'parbati-river-chambal',
  sindh: 'sindh-river-yamuna',
  betwa: 'betwa-river-yamuna',
  ken: 'ken-river-yamuna',
  tons: 'tons-tamsa-river-yamuna',
  tamsa: 'tons-tamsa-river-yamuna',
  hindon: 'hindon-river-yamuna',
  ramganga: 'ramganga-river-ganga',
  gomti: 'gomti-river-ganga',
  ghaghara: 'ghaghara-river-ganga',
  sarayu: 'ghaghara-river-ganga',
  karnali: 'ghaghara-river-ganga',
  gandak: 'gandak-river-ganga',
  kosi: 'kosi-river-ganga',
  mahananda: 'mahananda-river-ganga',
  son: 'son-river-system',
  sone: 'son-river-system',
  rihand: 'rihand-river-son',
  damodar: 'damodar-river-rift',
  barakar: 'barakar-river-damodar',
  teesta: 'teesta-rangeet-river',
  tista: 'teesta-rangeet-river',
  brahmaputra: 'brahmaputra-siang-lohit',
  siang: 'brahmaputra-siang-lohit',
  lohit: 'brahmaputra-siang-lohit',
  subansiri: 'brahmaputra-siang-lohit',
  mahanadi: 'mahanadi-river-basin',
  subarnarekha: 'subarnarekha-river-east',
  brahmani: 'brahmani-river-odisha',
  godavari: 'godavari-pranahita-indravati',
  pranhita: 'pranhita-river-godavari',
  pranahita: 'pranhita-river-godavari',
  indravati: 'indravati-river-godavari',
  manjira: 'manjira-river-godavari',
  manjra: 'manjira-river-godavari',
  krishna: 'krishna-tungabhadra-bhima',
  tungabhadra: 'tungabhadra-river',
  kaveri: 'kaveri-kabini-basin',
  cauvery: 'kaveri-kabini-basin',
  kabini: 'kaveri-kabini-basin',
  narmada: 'narmada-rift-valley',
  tapi: 'tapi-rift-valley',
  tapti: 'tapi-rift-valley',
  luni: 'luni-river-rajasthan',
  mahi: 'mahi-river-tropic-cancer',
  sabarmati: 'sabarmati-river-gujarat',
  nile: 'nile-river-africa',
  'blue nile': 'nile-river-africa',
  'white nile': 'nile-river-africa',
  congo: 'congo-zaire-river',
  limpopo: 'limpopo-river-africa',
  zambezi: 'zambezi-river-victoria-falls',
  mekong: 'mekong-river-se-asia',
};

function cleanRiverQueryText(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[→/&,;]+/g, ' | ')
    .replace(/\briver\b|\bbasin\b|\bsystem\b|\bleft\b|\bright\b|\bbank\b|\bconfluence\b|\bnear\b|\bof\b|\band\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function isSeededRiverWithGeometry(loc: MapLocationWithQuestions): boolean {
  return (
    Boolean(loc.geojson_path) &&
    (loc.geojson_path?.type === 'LineString' ||
      loc.geojson_path?.type === 'MultiLineString') &&
    (loc.sub_category === 'rivers' ||
      loc.sub_category === 'world_rivers_lakes' ||
      loc.metadata?.feature_type === 'river')
  );
}

/**
 * Resolves a single tributary/river text string (e.g. "Pranahita (Wardha+Wainganga)", "Ken", "Tungabhadra")
 * to a real seeded river feature in the Atlas catalog if one exists.
 */
export function findTributaryLocation(
  rawLabel: string,
  allLocations: MapLocationWithQuestions[],
  excludeLocationId?: string
): MapLocationWithQuestions | null {
  const cleaned = cleanRiverQueryText(rawLabel);
  if (!cleaned) return null;

  const bySlug = new Map<string, MapLocationWithQuestions>();
  for (const l of allLocations) {
    bySlug.set(l.slug, l);
  }

  // 1. Check multi-word and single-word aliases first
  const segments = cleaned
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const seg of segments) {
    const directAlias = RIVER_TOKEN_ALIASES[seg];
    if (directAlias) {
      const hit = bySlug.get(directAlias);
      if (hit && hit.id !== excludeLocationId) return hit;
    }
    const words = seg.split(/\s+/).filter((w) => w.length >= 3);
    for (const word of words) {
      const aliasSlug = RIVER_TOKEN_ALIASES[word];
      if (aliasSlug) {
        const hit = bySlug.get(aliasSlug);
        if (hit && hit.id !== excludeLocationId) return hit;
      }
    }
  }

  // 2. Fallback prefix/word match on seeded river names & slugs
  const primaryWord = segments[0]?.split(/\s+/)[0] ?? '';
  if (primaryWord.length < 4) return null;

  for (const loc of allLocations) {
    if (loc.id === excludeLocationId) continue;
    if (!isSeededRiverWithGeometry(loc)) continue;
    const slugHead = loc.slug.split('-')[0];
    const nameLower = loc.name.toLowerCase();
    if (slugHead === primaryWord || nameLower.startsWith(`${primaryWord} `)) {
      return loc;
    }
  }

  return null;
}

/**
 * Finds all real seeded river features linked to a National Park, Tiger Reserve,
 * Dam, IVC/History Site, Nuclear Plant, Mineral Belt, or Tributary via metadata.
 */
export function findLinkedRiversForLocation(
  loc: MapLocationWithQuestions | null,
  allLocations: MapLocationWithQuestions[]
): MapLocationWithQuestions[] {
  if (!loc || allLocations.length === 0) return [];
  const meta = loc.metadata ?? {};
  const candidates: string[] = [];

  if (Array.isArray(meta.rivers_passing)) {
    candidates.push(...meta.rivers_passing);
  }
  if (meta.associated_river) {
    candidates.push(meta.associated_river);
  }
  if (meta.parent_river) {
    candidates.push(meta.parent_river);
  }
  if (meta.river_or_coast) {
    candidates.push(meta.river_or_coast);
  }

  if (candidates.length === 0) return [];

  const matched: MapLocationWithQuestions[] = [];
  const seenIds = new Set<string>([loc.id]);

  for (const raw of candidates) {
    // Split compound river strings like "Ganga, Son & Punpun" into pieces
    const parts = raw
      .replace(/\([^)]*\)/g, ' ')
      .split(/[,;&/→]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    for (const part of parts) {
      const hit = findTributaryLocation(part, allLocations, loc.id);
      if (hit && !seenIds.has(hit.id) && isSeededRiverWithGeometry(hit)) {
        // Keep region aligned unless global cross-link
        if (hit.region === loc.region) {
          seenIds.add(hit.id);
          matched.push(hit);
        }
      }
    }
  }

  return matched.slice(0, 3);
}
