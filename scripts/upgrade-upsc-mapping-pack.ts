import fs from 'node:fs';
import path from 'node:path';
import {
  MappingSeedFileSchema,
  type MapLocationSeed,
  type MappingSeedFile,
} from '../lib/seedSchemas';

const MAPPING_DIR = path.resolve(process.cwd(), 'data', 'seeds', 'mapping');
const NEW_PACK_FILENAME = 'upsc-deep-mountains-ports-corridors-mapping.json';

/**
 * 1) Backfill explicit geological classification (`mountain_type`) on all 54
 *    existing mountains/plateaus where it was previously empty.
 */
const MOUNTAIN_TYPE_BACKFILL: Record<string, string> = {
  // india-geography-mapping.json (21)
  'himalayas-greater-arc': 'Young Fold Mountain Range (Alpine–Himalayan Orogeny)',
  'western-ghats-sahyadri': 'Block Fault Escarpment (Deccan Western Rim — Not True Fold)',
  'eastern-ghats-discontinuous': 'Old Fold / Discontinuous Residual Mountain Range',
  'aravalli-range-ridge': 'Old Fold / Residual (Relict Precambrian Range)',
  'vindhya-range-escarpment': 'Block / Fault-Line Escarpment (Sandstone)',
  'satpura-range-block': 'Block Mountain (Classic Horst between Narmada & Tapi Rifts)',
  'zoji-la-pass': 'Greater Himalayan High Mountain Pass (Fold Belt)',
  'khardung-la-nubra': 'Trans-Himalayan Mountain Pass (Ladakh Range)',
  'lipulekh-pass-tri-junction': 'Greater Himalayan Border Pass (Fold Belt)',
  'nathu-la-jelep-la': 'Eastern Himalayan Mountain Pass (Dongkya Range)',
  'sela-pass-bomdi-la': 'Eastern Himalayan High Mountain Pass (Fold Belt)',
  'palghat-palakkad-gap': 'Structural Tectonic Gap (Western Ghats Escarpment)',
  'namcha-barwa-syntaxial-bend': 'Young Fold Mountain Peak (Eastern Himalayan Syntaxial Bend)',
  'siachen-glacier-nubra': 'Trans-Himalayan Valley Glacier (Karakoram Fold Belt)',
  'nilgiri-hills-doda-betta': 'Block / Crystalline Horst Massif (Western–Eastern Ghats Knot)',
  'anaimalai-hills-anamudi': 'Block Fault Escarpment / Crystalline Horst (Western Ghats)',
  'cardamom-hills-kerala': 'Block Fault Escarpment / Southern Western Ghats',
  'nallamala-hills-andhra': 'Old Fold / Residual Range (Eastern Ghats Quartzite)',
  'garo-khasi-jaintia-hills': 'Residual Peninsular Plateau Block (Meghalaya — NOT Himalayas)',
  'maikal-range-amarkantak': 'Block Mountain Spur (Eastern Satpura Horst)',
  'rajmahal-hills-jharkhand': 'Volcanic / Residual Basalt Hills (Jurassic Trap)',

  // world-and-ca-mapping.json (3)
  'andes-mountains-south-america': 'Young Fold Mountain Range (Ocean–Continent Subduction)',
  'alps-mountains-europe': 'Young Fold Mountain Range (Alpine Orogeny)',
  'rocky-mountains-north-america': 'Young Fold Mountain Range (Laramide Cordilleran Orogeny)',

  // world-geography-deep-mapping.json (30)
  'sinai-peninsula': 'Fault-Block Desert Peninsula (Red Sea–Aqaba Rift)',
  'anatolian-plateau': 'Intermontane Tectonic Plateau (Pontic–Taurus Fold Belt)',
  'zagros-mountains': 'Young Fold Mountain Range (Arabian–Eurasian Collision)',
  'taurus-mountains': 'Young Fold Mountain Range (Alpine–Himalayan Belt)',
  'pamir-knot-asia': 'Tectonic Mountain Knot (Convergence of Young Fold Belts)',
  'tibetan-plateau': 'Tectonic Intermontane Plateau (Collision Uplift)',
  'kunlun-shan-mountains': 'Fold Mountain Range (Northern Rim of Tibetan Plateau)',
  'tian-shan-mountains': 'Rejuvenated Fold & Fault-Block Range (Central Asia)',
  'altai-mountains': 'Rejuvenated Old Fold / Fault-Block Mountain Range',
  'ural-mountains': 'Old Fold / Residual Mountain Range (Hercynian — Europe/Asia Divide)',
  'pyrenees-mountains': 'Young Fold Mountain Range (Iberia–Eurasia Collision)',
  'carpathian-mountains': 'Young Fold Mountain Range (Alpine Arc)',
  'apennines-mountains': 'Young Fold Mountain Range (Italian Peninsula Spine)',
  'caucasus-mountains-elbrus': 'Young Fold Mountain Range (with Dormant Volcanic Peak Elbrus)',
  'scandinavian-mountains': 'Old Fold / Residual Mountain Range (Caledonian)',
  'atlas-mountains-africa': 'Young Fold Mountain Range (Africa–Eurasia Collision)',
  'ethiopian-highlands': 'Volcanic Flood-Basalt Dome Plateau (East African Rift)',
  'drakensberg-mountains': 'Great Escarpment / Residual Basalt-Capped Mountains',
  'mount-kilimanjaro-tanzania': 'Volcanic Mountain (Dormant Stratovolcano — Free-Standing)',
  'appalachian-mountains': 'Old Fold / Residual Mountain Range (Caledonian–Hercynian)',
  'sierra-nevada-usa': 'Block Mountain (Tilted Fault-Block Horst — USA)',
  'cascade-range-pacific': 'Volcanic Arc Mountain Range (Subduction Stratovolcanoes)',
  'alaska-range-denali': 'Young Fold & Plutonic Mountain Range',
  'colorado-plateau': 'Uplifted Sedimentary Tableland Plateau (Grand Canyon)',
  'mexican-plateau': 'Intermontane Volcanic–Sedimentary Plateau',
  'brazilian-highlands': 'Ancient Precambrian Shield / Residual Plateau',
  'guiana-highlands': 'Ancient Precambrian Shield Plateau (Tepuis)',
  'bolivian-altiplano': 'Intermontane Endorheic Plateau (Andean Fold Belt)',
  'great-dividing-range': 'Old Fold / Residual Mountain Range & Escarpment',
  'great-artesian-basin': 'Confined Sedimentary Aquifer Basin (Structural)',
};

/**
 * 2) Enrich existing 13 Major Indian Ports with explicit Port Type, Cargo Hinterland,
 *    and Road / Rail / Waterway Connectivity.
 */
const PORT_ENRICHMENT: Record<
  string,
  {
    resource_type: string;
    mineral_or_crop: string;
    strategic_importance: string;
    connectivity_fact: string;
    connectivity_fact_hi: string;
  }
> = {
  'deendayal-kandla-port': {
    resource_type: 'Tidal Major Port (Artificial Creek)',
    mineral_or_crop: 'Crude Oil, POL, Fertilizers, Salt, Timber & Foodgrains (NW India Hinterland)',
    strategic_importance:
      'Tidal port on Gulf of Kutch; Connectivity: NH-41 & NH-27 (East–West Corridor), Western Railway & WDFC feeder link serving Punjab, Haryana, Rajasthan, Delhi & J&K.',
    connectivity_fact:
      'Connectivity & Hinterland: Linked via NH-27 (EW Corridor), NH-41, and Western DFC feeder rail; serves landlocked NW India (Gujarat, Rajasthan, Punjab, Haryana, NCR).',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-27 (पूर्व-पश्चिम कॉरिडोर), NH-41 व WDFC फीडर रेल से जुड़ा; उत्तर-पश्चिमी भारत (पंजाब, हरियाणा, राजस्थान, दिल्ली) का मुख्य प्रवेश द्वार।',
  },
  'vadhavan-deepwater-port': {
    resource_type: 'Natural Deep-Draft Greenfield Major Port (20m Draft)',
    mineral_or_crop: 'Mega Container Transshipment, Automobiles & IMEC / WDFC Export Cargo',
    strategic_importance:
      '13th Major Port (20m natural draft for 24,000+ TEU mega-ships); Connectivity: Direct Western DFC rail spur, Mumbai–Vadodara Expressway & NH-48 (key IMEC hub).',
    connectivity_fact:
      'Connectivity & Hinterland: Direct Western Dedicated Freight Corridor (WDFC) & Delhi–Mumbai Expressway linkage; positioned as India’s mega-container hub for IMEC.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: वेस्टर्न DFC और दिल्ली-मुंबई एक्सप्रेसवे से सीधा जुड़ाव; 20 मी प्राकृतिक गहराई के कारण IMEC का प्रमुख मेगा-कंटेनर हब।',
  },
  'mumbai-port': {
    resource_type: 'Natural Deep-Water Harbour (Estuarine)',
    mineral_or_crop: 'Crude Oil, Petroleum Products, Automobiles, Ro-Ro & General Cargo (Maharashtra–MP–Gujarat)',
    strategic_importance:
      'India’s largest natural deep-water harbour (sheltered by Elephanta/Salsette); Connectivity: NH-48 (GQ), Central & Western Railways, Atal Setu (MTHL) & Samruddhi corridor link.',
    connectivity_fact:
      'Connectivity & Hinterland: Connected via NH-48 (Golden Quadrilateral), Central/Western Rail, and Atal Setu (MTHL); serves Maharashtra, MP, Gujarat, and Deccan belt.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-48 (स्वर्णिम चतुर्भुज), मध्य/पश्चिम रेलवे और अटल सेतु (MTHL) से जुड़ा; महाराष्ट्र, मध्य प्रदेश व गुजरात का प्रमुख प्राकृतिक बंदरगाह।',
  },
  'jnpt-nhava-sheva-port': {
    resource_type: 'Artificial Satellite Major Port (India’s Largest Container Major Port)',
    mineral_or_crop: 'Containerized Cargo (>50% of Major Port Containers), Textiles, Pharma & Engineering Goods',
    strategic_importance:
      'Built to decongest Mumbai Port; Connectivity: Southern terminus of Western DFC (Dadri–JNPT), NH-348, Mumbai–Pune Expressway & Atal Setu; serves NCR–Gujarat–Pune industrial belt.',
    connectivity_fact:
      'Connectivity & Hinterland: Terminal anchor of the Western Dedicated Freight Corridor (WDFC), NH-348, and Mumbai–Pune Expressway; handles containerized exports from Pune, Gujarat & NCR.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: वेस्टर्न DFC का दक्षिणी टर्मिनल, NH-348 व मुंबई-पुणे एक्सप्रेसवे से जुड़ा; पुणे-गुजरात-NCR औद्योगिक पट्टी का सबसे बड़ा कंटेनर बंदरगाह।',
  },
  'mormugao-port': {
    resource_type: 'Natural Estuarine Major Port (Zuari River Mouth)',
    mineral_or_crop: 'Iron Ore (Goa–Ballari–Chitradurga Belt), Coal, Bauxite & Cruise Tourism',
    strategic_importance:
      'Natural harbour at Zuari estuary; Connectivity: Konkan Railway, NH-66 (West Coast), NH-748 (Belagavi/Karnataka) & inland Mandovi–Zuari barge waterways.',
    connectivity_fact:
      'Connectivity & Hinterland: Linked by Konkan Railway, NH-66, NH-748 (into Karnataka), and Mandovi–Zuari inland iron-ore barge waterways.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: कोंकण रेलवे, NH-66, NH-748 व मांडवी-जुआरी अंतर्देशीय जलमार्ग से जुड़ा; गोवा और उत्तरी कर्नाटक का लौह अयस्क निर्यात केंद्र।',
  },
  'new-mangalore-port': {
    resource_type: 'Artificial All-Weather Lagoon Major Port',
    mineral_or_crop: 'Kudremukh Iron Ore Concentrates, Coorg/Chikmagalur Coffee, Cashew, Granite & MRPL Crude/POL',
    strategic_importance:
      'Karnataka’s only Major Port (deep lagoon basin); Connectivity: NH-66, NH-75 (Hassan–Bengaluru), Konkan Railway & Mangaluru–Hassan rail line.',
    connectivity_fact:
      'Connectivity & Hinterland: Served by NH-66, NH-75 (to Bengaluru), and Konkan Railway; key outlet for Kudremukh iron ore, Western Ghats coffee/spices, and MRPL refinery.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-66, NH-75 (बेंगलुरु मार्ग) व कोंकण रेलवे से जुड़ा; कुद्रेमुख लौह अयस्क, कॉफी व MRPL रिफाइनरी का प्रमुख बंदरगाह।',
  },
  'kochi-port': {
    resource_type: 'Natural Lagoon / Estuarine Major Port (Vembanad Lake)',
    mineral_or_crop: 'Spices, Tea, Coffee, Coir, Marine Products, Crude (BPCL) & Vallarpadam Container Transshipment',
    strategic_importance:
      '“Queen of the Arabian Sea” at Vembanad mouth; Connectivity: Direct terminus of NW-3 (West Coast Canal), NH-66, NH-544 (Palghat Gap to Coimbatore/TN) & Southern Railway.',
    connectivity_fact:
      'Connectivity & Hinterland: Integrated with National Waterway 3 (Kollam–Kottapuram), NH-66, and NH-544 through Palghat Gap into Tamil Nadu’s Coimbatore industrial belt.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: राष्ट्रीय जलमार्ग-3 (NW-3), NH-66 व पालघाट दर्रे से NH-544 द्वारा कोयंबटूर-केरल पृष्ठप्रदेश से जुड़ा।',
  },
  'voc-tuticorin-port': {
    resource_type: 'Artificial Shallow-Water Major Port (Protected by Breakwaters)',
    mineral_or_crop: 'Thermal Coal, Salt, Textiles (Tiruppur/Madurai), Granite, Fertilizers & Green Hydrogen Hub',
    strategic_importance:
      'Southernmost East Coast Major Port (Gulf of Mannar); Connectivity: NH-44 (North–South Corridor via Madurai), NH-38, NH-138 & Southern Railway.',
    connectivity_fact:
      'Connectivity & Hinterland: Linked to NH-44 (NS Corridor) and NH-138; serves southern Tamil Nadu (Madurai, Tiruppur textiles, coastal salt & thermal power coal).',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-44 (उत्तर-दक्षिण कॉरिडोर) व NH-138 से जुड़ा; दक्षिणी तमिलनाडु के वस्त्र, नमक व ताप विद्युत कोयला आयात का केंद्र।',
  },
  'chennai-port': {
    resource_type: 'Artificial Open-Roadstead Major Port (Oldest Artificial Port)',
    mineral_or_crop: 'Automobiles (Detroit of India), Containers, Leather, Electronics & Iron Ore',
    strategic_importance:
      'One of India’s oldest artificial ports (1881); Connectivity: Golden Quadrilateral (NH-48 & NH-16), Chennai–Bengaluru Industrial Corridor (CBIC) & Southern Railway.',
    connectivity_fact:
      'Connectivity & Hinterland: Anchor of Golden Quadrilateral (NH-48/NH-16) and Chennai–Bengaluru Industrial Corridor (CBIC); serves TN–Rayalaseema–Bengaluru auto/manufacturing belt.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: स्वर्णिम चतुर्भुज (NH-48/NH-16) और चेन्नई-बेंगलुरु औद्योगिक कॉरिडोर (CBIC) का प्रमुख केंद्र; ऑटोमोबाइल व इलेक्ट्रॉनिक्स निर्यात हब।',
  },
  'kamarajar-ennore-port': {
    resource_type: 'Artificial Corporate Major Port (India’s 1st Corporatized Major Port)',
    mineral_or_crop: 'Thermal Coal (TANGEDCO), Automobiles, LNG & Bulk Liquid Cargo',
    strategic_importance:
      'First Major Port registered as a company under Companies Act (2001) to decongest Chennai; Connectivity: NH-16, Chennai Outer Ring Road & East Coast rail.',
    connectivity_fact:
      'Connectivity & Hinterland: Connected via NH-16 and Chennai Outer Ring Road; dedicated satellite bulk/auto port serving northern Tamil Nadu thermal plants & auto clusters.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: भारत का पहला निगमित (कॉर्पोरेट) प्रमुख बंदरगाह; NH-16 व चेन्नई आउटर रिंग रोड से जुड़ा, कोयला व ऑटोमोबाइल हैंडलिंग हेतु।',
  },
  'visakhapatnam-port': {
    resource_type: 'Natural Landlocked Deep-Water Major Port (Protected by Dolphin’s Nose)',
    mineral_or_crop: 'Bailadila (Chhattisgarh) Iron Ore to Japan/S. Korea, Alumina, Crude & Thermal Coal',
    strategic_importance:
      'Deepest landlocked natural port protected from cyclones by Dolphin’s Nose headland; Connectivity: NH-16 (GQ), KK Line (Kirandul–Kottavalasa rail from Bailadila) & VCIC corridor.',
    connectivity_fact:
      'Connectivity & Hinterland: Linked by NH-16 (GQ), Visakhapatnam–Chennai Industrial Corridor (VCIC), and the Kirandul–Kottavalasa (KK) rail line hauling Bailadila iron ore from Chhattisgarh.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-16 (GQ), VCIC कॉरिडोर और किरंदुल-कोट्टावलसा (KK) रेल लाइन से जुड़ा जो छत्तीसगढ़ के बैलाडीला से लौह अयस्क लाती है।',
  },
  'paradip-port': {
    resource_type: 'Artificial Lagoon Major Port (Mahanadi–Bay of Bengal Confluence)',
    mineral_or_crop: 'Odisha–Jharkhand Iron Ore, Thermal Coal, Chromite (Sukinda), Aluminium & Fertilizers',
    strategic_importance:
      'Top Major Port in India by cargo tonnage; Connectivity: NH-53, East Coast Railway (Daitari–Banspani & Haridaspur–Paradip iron/coal lines) & NW-5 (Brahmani–Mahanadi Delta).',
    connectivity_fact:
      'Connectivity & Hinterland: Linked via NH-53, dedicated East Coast mineral rail lines, and NW-5 (Brahmani–Mahanadi); gateway for Odisha, Jharkhand, and Chhattisgarh mineral belt.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: NH-53, ईस्ट कोस्ट मिनरल रेल लाइन और NW-5 (ब्राह्मणी-महानदी) से जुड़ा; ओडिशा-झारखंड खनिज पट्टी (लौह, कोयला, क्रोमाइट) का सबसे बड़ा निर्यातक।',
  },
  'spm-kolkata-haldia-port': {
    resource_type: 'Riverine Tidal Major Port (Hooghly River — Only Riverine Major Port)',
    mineral_or_crop: 'Jute, Tea (Assam/Darjeeling), Steel, Coal, POL & Transit Cargo for Landlocked Nepal & Bhutan',
    strategic_importance:
      'India’s ONLY Riverine Major Port (Kolkata + deep-draft satellite Haldia); Connectivity: NW-1 (Ganga–Haldia), Eastern DFC (Dankuni), NH-16/19 & Kaladan sea-leg to Sittwe.',
    connectivity_fact:
      'Connectivity & Hinterland: Terminus of NW-1 (Ganga) and Eastern DFC (Dankuni), sea-leg origin for Kaladan (to Sittwe), and transit port for landlocked Nepal & Bhutan.',
    connectivity_fact_hi:
      'कनेक्टिविटी व पृष्ठप्रदेश: भारत का एकमात्र नदीय (Riverine) प्रमुख बंदरगाह; NW-1 (गंगा), ईस्टर्न DFC, कलादान प्रोजेक्ट (सितवे) तथा नेपाल-भूटान के ट्रांजिट व्यापार का केंद्र।',
  },
};

/**
 * 3) Comprehensive UPSC Deep Upgrade Pack (45 new high-yield locations):
 *    - Nepal & Great Himalayan W->E 8000m Peaks + Ranges (15)
 *    - Indian Volcanic / Block / Residual / Strategic Tunnels (11)
 *    - World Block / Volcanic Mountains (7)
 *    - Strategic Indian & Overseas Ports + NW-4 / NW-5 (10)
 *    - Strategic Highways, Tri-Lateral & International Corridors with GeoJSON Polylines (10)
 *    - Critical Minerals & Economic Geography Gaps (5)
 */
const NEW_UPSC_LOCATIONS: MapLocationSeed[] = [
  // =========================================================================
  // A. GREAT HIMALAYAS & NEPAL PEAKS (W -> E COMPLETE UPSC SPINE)
  // =========================================================================
  {
    slug: 'nanga-parbat-western-syntaxial-bend',
    name: 'Nanga Parbat (Western Syntaxial Bend — 8,126 m)',
    name_hi: 'नंगा पर्वत (पश्चिमी अक्षसंघीय मोड़ — 8,126 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Ladakh / Gilgit-Baltistan (Western Himalayas)',
    lat: 35.2375,
    lng: 74.5892,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014, 2021],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (Western Anchor of Greater Himalayas)',
      elevation_m: 8126,
      highest_peak: 'Nanga Parbat (8,126 m — World #9)',
      short_label: 'Nanga Parbat',
      short_label_hi: 'नंगा पर्वत',
      label_tier: 1,
      tooltip_hook:
        'Western anchor of the Greater Himalayas (8,126 m); Indus River carves the deep Bunji gorge immediately north of this syntaxial bend.',
      tooltip_hook_hi:
        'वृहद हिमालय का पश्चिमी छोर (8,126 मी); इसके ठीक उत्तर में सिंधु नदी गहरा महाखड्ड (Bunji Gorge) बनाती है।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (9th highest peak in the world) marking the Western Syntaxial Bend of the Greater Himalayas.',
      'The Indus River takes a sharp hairpin turn southwards around Nanga Parbat, mirroring the Brahmaputra’s bend around Namcha Barwa in the east.',
      'UPSC Anchor Pair: Greater Himalayas stretch 2,400 km from Nanga Parbat (West) to Namcha Barwa (East).',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (Young Fold); वृहद हिमालय का पश्चिमी छोर (पश्चिम में नंगा पर्वत से पूर्व में नामचा बरवा तक)।',
      'सिंधु नदी इसके चारों ओर तीखा मोड़ (Syntaxial Bend) लेकर गहरा महाखड्ड बनाती है।',
    ],
  },
  {
    slug: 'nun-kun-massif-zanskar',
    name: 'Nun–Kun Massif (7,135 m)',
    name_hi: 'नून-कुन पर्वत श्रृंखला (7,135 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Ladakh / J&K (Zanskar–Greater Himalaya)',
    lat: 33.9808,
    lng: 76.0206,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (Greater Himalaya / Zanskar)',
      elevation_m: 7135,
      short_label: 'Nun–Kun',
      short_label_hi: 'नून-कुन',
      label_tier: 2,
      tooltip_hook:
        'Highest Himalayan massif on the Indian side of the LoC in Ladakh (Nun 7,135 m, Kun 7,077 m); flanked by Suru Valley.',
      tooltip_hook_hi:
        'लद्दाख में नियंत्रण रेखा के भारतीय हिस्से की सबसे ऊँची हिमालयी चोटी (नून 7,135 मी); सुरू घाटी के पास स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain twin massif (Nun 7,135 m & Kun 7,077 m) rising above the Suru Valley in Kargil/Zanskar.',
      'Highest peak in the Himalayan range within the Indian-administered part of Ladakh/J&K.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत; सुरू घाटी (कारगिल-ज़ांस्कर) के ऊपर स्थित युग्म चोटी।',
    ],
  },
  {
    slug: 'bandarpoonch-peak-uttarakhand',
    name: 'Bandarpoonch Peak (Yamuna Source — 6,316 m)',
    name_hi: 'बंदरपूँछ चोटी (यमुना उद्गम — 6,316 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Uttarakhand (Garhwal Himalayas)',
    lat: 31.0117,
    lng: 78.5542,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2019],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (Garhwal Greater Himalayas)',
      elevation_m: 6316,
      short_label: 'Bandarpoonch',
      short_label_hi: 'बंदरपूँछ',
      label_tier: 2,
      tooltip_hook:
        'Garhwal Himalayan massif whose western slopes host Yamunotri Glacier (source of Yamuna) and Tons River.',
      tooltip_hook_hi:
        'गढ़वाल हिमालय की चोटी जिसके पश्चिमी ढलान पर यमुनोत्री हिमनद (यमुना का उद्गम) स्थित है।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain massif in the Sankri / Garhwal range of Uttarakhand.',
      'UPSC PYQ Fact: Yamunotri Glacier on the western flank of Bandarpoonch is the source of the Yamuna River; northern flank feeds the Tons River.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (गढ़वाल हिमालय); यमुनोत्री हिमनद यहीं से यमुना नदी को जन्म देता है।',
    ],
  },
  {
    slug: 'trishul-panchachuli-peaks-uttarakhand',
    name: 'Trishul & Panchachuli Peaks (Kumaon Himalayas)',
    name_hi: 'त्रिशूल व पंचाचूली चोटियाँ (कुमाऊँ हिमालय)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Uttarakhand (Kumaon Himalayas)',
    lat: 30.3125,
    lng: 79.7769,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peaks (Kumaon Greater Himalayas)',
      elevation_m: 7120,
      short_label: 'Trishul–Panchachuli',
      short_label_hi: 'त्रिशूल-पंचाचूली',
      label_tier: 2,
      tooltip_hook:
        'Trishul (7,120 m, southwest of Nanda Devi Sanctuary) and five-peak Panchachuli massif (6,904 m) separating Gori & Darma valleys.',
      tooltip_hook_hi:
        'त्रिशूल (7,120 मी, नंदा देवी के दक्षिण-पश्चिम) व पंचाचूली (6,904 मी, गोरी व दारमा घाटियों के बीच)।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain peaks of the Kumaon Himalayas (Uttarakhand).',
      'W→E Uttarakhand Sequence: Bandarpoonch → Gangotri/Chaukhamba → Kamet → Trishul → Nanda Devi → Panchachuli.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (कुमाऊँ हिमालय); उत्तराखंड पश्चिम→पूर्व क्रम: बंदरपूँछ → कामेट → त्रिशूल → नंदा देवी → पंचाचूली।',
    ],
  },
  {
    slug: 'dhaulagiri-peak-nepal',
    name: 'Dhaulagiri I Peak (8,167 m — Nepal)',
    name_hi: 'धौलागिरि-I चोटी (8,167 मी — नेपाल)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal (Central Greater Himalayas)',
    lat: 28.6983,
    lng: 83.4875,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014, 2022],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (8,000er — Central Himalayas)',
      elevation_m: 8167,
      highest_peak: 'Dhaulagiri I (8,167 m — World #7)',
      short_label: 'Dhaulagiri',
      short_label_hi: 'धौलागिरि',
      label_tier: 1,
      tooltip_hook:
        'World’s 7th highest peak (8,167 m) in Western Nepal; Kali Gandaki River carves Earth’s deepest gorge between Dhaulagiri (W) & Annapurna (E).',
      tooltip_hook_hi:
        'विश्व की 7वीं सबसे ऊँची चोटी (8,167 मी, नेपाल); धौलागिरि व अन्नपूर्णा के बीच काली गंडकी विश्व की सबसे गहरी घाटी बनाती है।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (8,167 m — 7th highest mountain on Earth), located wholly inside Nepal (NOT in India — classic UPSC trap!).',
      'Separated from Annapurna I (just 34 km east) by the Kali Gandaki Gorge — one of the deepest gorges in the world.',
      'UPSC W→E Nepal Sequence: Dhaulagiri → Annapurna → Manaslu → Cho Oyu → Everest → Lhotse → Makalu → Kanchenjunga.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (8,167 मी, विश्व #7); पूरी तरह नेपाल में स्थित (भारत में नहीं — प्रमुख UPSC ट्रैप)।',
      'पश्चिम→पूर्व क्रम: धौलागिरि → अन्नपूर्णा → मनास्लू → चो ओयू → एवरेस्ट → ल्होत्से → मकालू → कंचनजंगा।',
    ],
  },
  {
    slug: 'annapurna-peak-nepal',
    name: 'Annapurna I Peak (8,091 m — Nepal)',
    name_hi: 'अन्नपूर्णा-I चोटी (8,091 मी — नेपाल)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal (Central Greater Himalayas)',
    lat: 28.5961,
    lng: 83.8203,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014, 2022],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (8,000er — Central Himalayas)',
      elevation_m: 8091,
      highest_peak: 'Annapurna I (8,091 m — World #10)',
      short_label: 'Annapurna',
      short_label_hi: 'अन्नपूर्णा',
      label_tier: 1,
      tooltip_hook:
        'World’s 10th highest peak (8,091 m) in Nepal — first 8,000er ever climbed (1950); lies directly east of Dhaulagiri across Kali Gandaki Gorge.',
      tooltip_hook_hi:
        'विश्व की 10वीं सबसे ऊँची चोटी (8,091 मी, नेपाल); धौलागिरि के ठीक पूर्व में और मनास्लू के पश्चिम में स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain massif (8,091 m) in north-central Nepal; bounded by Kali Gandaki Gorge (W) and Marshyangdi River (E).',
      'First 8,000-metre peak ever summited (1950); lies between Dhaulagiri (west) and Manaslu (east).',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (8,091 मी, नेपाल); धौलागिरि (पश्चिम) और मनास्लू (पूर्व) के बीच स्थित।',
    ],
  },
  {
    slug: 'manaslu-peak-nepal',
    name: 'Manaslu Peak (8,163 m — Nepal)',
    name_hi: 'मनास्लू चोटी (8,163 मी — नेपाल)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal (Mansiri Himal — Central Himalayas)',
    lat: 28.5497,
    lng: 84.5597,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (8,000er — Central Himalayas)',
      elevation_m: 8163,
      highest_peak: 'Manaslu (8,163 m — World #8)',
      short_label: 'Manaslu',
      short_label_hi: 'मनास्लू',
      label_tier: 1,
      tooltip_hook:
        'World’s 8th highest peak (8,163 m) in Mansiri Himal, Nepal — sits between Annapurna (W) and Shishapangma / Cho Oyu (E).',
      tooltip_hook_hi:
        'विश्व की 8वीं सबसे ऊँची चोटी (8,163 मी, नेपाल); अन्नपूर्णा (पश्चिम) और चो ओयू (पूर्व) के मध्य स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (8,163 m — World #8) in west-central Nepal; name derives from Sanskrit “Manasa” (Mountain of the Spirit).',
      'Drained by the Budhi Gandaki and Marshyangdi tributaries of the Gandak (Narayani) River system.',
      'W→E Position: Immediately east of Annapurna and west of Cho Oyu / Everest.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (8,163 मी, विश्व #8); बूढ़ी गंडकी बेसिन में अन्नपूर्णा के ठीक पूर्व में स्थित।',
    ],
  },
  {
    slug: 'cho-oyu-shishapangma-tibet-nepal',
    name: 'Cho Oyu (8,188 m) & Shishapangma (8,027 m)',
    name_hi: 'चो ओयू (8,188 मी) व शीशापंगमा (8,027 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal–Tibet Border (Mahalangur Himal)',
    lat: 28.0942,
    lng: 86.6608,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peaks (8,000ers — Mahalangur Himal)',
      elevation_m: 8188,
      short_label: 'Cho Oyu',
      short_label_hi: 'चो ओयू',
      label_tier: 2,
      tooltip_hook:
        'Cho Oyu (World #6, 20 km west of Everest on Nepal–Tibet border) & Shishapangma (the only 8,000er wholly inside Tibet/China).',
      tooltip_hook_hi:
        'चो ओयू (विश्व #6, एवरेस्ट से 20 किमी पश्चिम) व शीशापंगमा (एकमात्र 8,000 मी चोटी जो पूरी तरह तिब्बत में है)।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountains on the Mahalangur / Jugal Himalayan spine.',
      'Cho Oyu (8,188 m, World #6) sits immediately west of Mount Everest; Shishapangma (8,027 m) is the ONLY 8,000er located wholly within Tibet.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत; चो ओयू (विश्व #6) एवरेस्ट के ठीक पश्चिम में है, जबकि शीशापंगमा पूरी तरह तिब्बत में स्थित एकमात्र 8,000er है।',
    ],
  },
  {
    slug: 'lhotse-peak-nepal-tibet',
    name: 'Lhotse Peak (8,516 m — World #4)',
    name_hi: 'ल्होत्से चोटी (8,516 मी — विश्व #4)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal–Tibet Border (Khumbu / Mahalangur)',
    lat: 27.9617,
    lng: 86.9333,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (8,000er — Greater Himalayas)',
      elevation_m: 8516,
      highest_peak: 'Lhotse (8,516 m — World #4)',
      short_label: 'Lhotse',
      short_label_hi: 'ल्होत्से',
      label_tier: 2,
      tooltip_hook:
        'World’s 4th highest mountain (8,516 m), physically connected to Mount Everest via the South Col.',
      tooltip_hook_hi:
        'विश्व की चौथी सबसे ऊँची चोटी (8,516 मी); साउथ कोल (South Col) द्वारा माउंट एवरेस्ट से जुड़ी हुई।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (World #4 at 8,516 m) directly south-east of Mount Everest on the Nepal–Tibet border.',
      'Connected to Everest via the South Col; lies immediately west of Makalu.',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (8,516 मी, विश्व #4); एवरेस्ट के ठीक दक्षिण-पूर्व में स्थित।',
    ],
  },
  {
    slug: 'makalu-peak-nepal-tibet',
    name: 'Makalu Peak (8,485 m — World #5)',
    name_hi: 'मकालू चोटी (8,485 मी — विश्व #5)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal–Tibet Border (East of Everest)',
    lat: 27.8897,
    lng: 87.0889,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014, 2022],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (8,000er — Greater Himalayas)',
      elevation_m: 8485,
      highest_peak: 'Makalu (8,485 m — World #5)',
      short_label: 'Makalu',
      short_label_hi: 'मकालू',
      label_tier: 1,
      tooltip_hook:
        'World’s 5th highest peak (8,485 m), four-sided pyramid 19 km SE of Everest — bridges Everest (W) & Kanchenjunga (E).',
      tooltip_hook_hi:
        'विश्व की 5वीं सबसे ऊँची चोटी (8,485 मी); एवरेस्ट (पश्चिम) और कंचनजंगा (पूर्व) के बीच स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (8,485 m — World #5) forming an isolated four-sided pyramid east of Everest.',
      'Arun River (main trans-Himalayan headstream of the Kosi River) cuts a deep gorge just east of Makalu.',
      'UPSC Sequence Trap: Everest → Lhotse → Makalu → Kanchenjunga (West to East).',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत (8,485 मी, विश्व #5); कोसी की मुख्य धारा अरुण नदी इसके पूर्व से निकलती है।',
      'पश्चिम→पूर्व क्रम: एवरेस्ट → ल्होत्से → मकालू → कंचनजंगा।',
    ],
  },
  {
    slug: 'mount-kailash-range-tibet',
    name: 'Kailash Range & Mount Kailash (6,638 m)',
    name_hi: 'कैलाश श्रेणी व कैलाश पर्वत (6,638 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Tibet (Trans-Himalayan Offshoot of Ladakh Range)',
    lat: 31.0675,
    lng: 81.3119,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2016, 2020],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Trans-Himalayan Fold / Conglomerate Range (Ladakh Extension)',
      elevation_m: 6638,
      highest_peak: 'Mount Kailash (6,638 m)',
      short_label: 'Kailash Range',
      short_label_hi: 'कैलाश श्रेणी',
      label_tier: 1,
      tooltip_hook:
        'Eastern offshoot of the Ladakh Range in western Tibet; hydrological hub near sources of Indus, Sutlej, Brahmaputra & Karnali (Ghaghara).',
      tooltip_hook_hi:
        'लद्दाख श्रेणी का पूर्वी विस्तार (तिब्बत); सिंधु, सतलज, ब्रह्मपुत्र व घाघरा (करनाली) के उद्गम क्षेत्र के निकट।',
    },
    quick_facts: [
      'Geological Type: Trans-Himalayan Range (southeastern extension of the Ladakh Range in Tibet).',
      'Four major Himalayan rivers originate around the Kailash–Mansarovar–Rakshastal hub: Indus (N), Brahmaputra/Yarlung Tsangpo (E), Karnali/Ghaghara (S), and Sutlej (W).',
    ],
    quick_facts_hi: [
      'प्रकार: ट्रांस-हिमालयी श्रेणी (लद्दाख श्रेणी का विस्तार); इसके चारों ओर सिंधु, सतलज, ब्रह्मपुत्र व घाघरा नदियों का उद्गम क्षेत्र है।',
    ],
  },
  {
    slug: 'gangkhar-puensum-bhutan',
    name: 'Gangkhar Puensum (7,570 m — Bhutan)',
    name_hi: 'गंगखर पुएनसुम (7,570 मी — भूटान)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Bhutan–Tibet Border (Eastern Himalayas)',
    lat: 28.0472,
    lng: 90.4556,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Young Fold Mountain Peak (Eastern Himalayas)',
      elevation_m: 7570,
      short_label: 'Gangkhar Puensum',
      short_label_hi: 'गंगखर पुएनसुम',
      label_tier: 2,
      tooltip_hook:
        'Highest mountain in Bhutan (7,570 m) and the highest UNCLIMBED mountain in the world; lies between Kanchenjunga (W) & Kangto (E).',
      tooltip_hook_hi:
        'भूटान की सबसे ऊँची चोटी (7,570 मी) व विश्व का सबसे ऊँचा अजेय (Unclimbed) पर्वत; कंचनजंगा और कांगतो के बीच।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain in the Eastern Himalayas (Bhutan–Tibet border).',
      'World’s highest unclimbed peak (mountaineering above 6,000 m is banned in Bhutan for spiritual reasons).',
    ],
    quick_facts_hi: [
      'प्रकार: नवीन वलित पर्वत; भूटान की सबसे ऊँची चोटी और विश्व का सबसे ऊँचा अनक्लाइम्ब्ड (Unclimbed) शिखर।',
    ],
  },
  {
    slug: 'mahabharat-range-nepal-lesser-himalaya',
    name: 'Mahabharat Lekh (Lesser Himalayas — Nepal)',
    name_hi: 'महाभारत श्रेणी (लघु हिमालय — नेपाल)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Nepal (Middle / Lesser Himalayas)',
    lat: 27.55,
    lng: 85.3,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [80.8, 29.1],
        [82.5, 28.35],
        [84.2, 27.85],
        [85.3, 27.55],
        [86.8, 27.15],
        [87.9, 26.95],
      ],
    },
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Lesser (Middle) Himalayan Young Fold Range',
      elevation_m: 3000,
      short_label: 'Mahabharat Range',
      short_label_hi: 'महाभारत श्रेणी',
      label_tier: 2,
      tooltip_hook:
        'Nepal’s continuation of the Lesser (Himachal) Himalayas parallel to the Shivaliks (Churia Hills); encloses Kathmandu & Pokhara valleys.',
      tooltip_hook_hi:
        'नेपाल में लघु हिमालय का विस्तार (पीर पंजाल → धौलाधार → नाग टिब्बा → महाभारत श्रेणी); काठमांडू घाटी के दक्षिण में स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain (Lesser / Middle Himalayas), running parallel north of the Shivaliks (locally called Churia Hills in Nepal).',
      'UPSC Lesser Himalayas W→E Sequence: Pir Panjal (J&K) → Dhauladhar (HP) → Nag Tibba & Mussoorie (UK) → Mahabharat Range (Nepal).',
    ],
    quick_facts_hi: [
      'प्रकार: लघु हिमालय नवीन वलित श्रेणी; पश्चिम→पूर्व क्रम: पीर पंजाल → धौलाधार → नाग टिब्बा → महाभारत श्रेणी (नेपाल)।',
    ],
  },
  {
    slug: 'nag-tibba-mussoorie-range-uttarakhand',
    name: 'Nag Tibba & Mussoorie Range (Lesser Himalayas)',
    name_hi: 'नाग टिब्बा व मसूरी श्रेणी (लघु हिमालय)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Uttarakhand (Lesser Himalayas)',
    lat: 30.5861,
    lng: 78.1517,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Lesser (Middle) Himalayan Young Fold Range',
      elevation_m: 3022,
      short_label: 'Nag Tibba',
      short_label_hi: 'नाग टिब्बा',
      label_tier: 2,
      tooltip_hook:
        'Uttarakhand segment of the Lesser Himalayas (between Dhauladhar & Mahabharat Range); flanks Dehradun Valley (a classic longitudinal Dun).',
      tooltip_hook_hi:
        'उत्तराखंड का लघु हिमालयी भाग (धौलाधार और महाभारत श्रेणी के बीच); देहरादून घाटी इसी व शिवालिक के बीच स्थित है।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain range of the Lesser (Himachal) Himalayas in Uttarakhand.',
      'Dehradun (classic longitudinal Dun valley) lies structurally between the Mussoorie/Nag Tibba Range (north) and the Shivalik Hills (south).',
    ],
    quick_facts_hi: [
      'प्रकार: लघु हिमालय वलित श्रेणी; देहरादून (दून घाटी) मसूरी/नाग टिब्बा (उत्तर) व शिवालिक (दक्षिण) के बीच स्थित है।',
    ],
  },

  // =========================================================================
  // B. INDIAN VOLCANIC, BLOCK, RESIDUAL HILLS & STRATEGIC TUNNELS
  // =========================================================================
  {
    slug: 'barren-island-active-volcano-andaman',
    name: 'Barren Island Volcano (India’s Only Active Volcano)',
    name_hi: 'बैरन द्वीप ज्वालामुखी (भारत का एकमात्र सक्रिय ज्वालामुखी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Andaman & Nicobar Islands (Andaman Sea)',
    lat: 12.2778,
    lng: 93.8583,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2018],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Volcanic Mountain (Active Stratovolcano — Subduction Arc)',
      elevation_m: 354,
      short_label: 'Barren Island',
      short_label_hi: 'बैरन द्वीप',
      label_tier: 1,
      tooltip_hook:
        'Only confirmed ACTIVE volcano in South Asia (~140 km NE of Port Blair); sits on the Indian–Burmese plate subduction arc.',
      tooltip_hook_hi:
        'भारत व दक्षिण एशिया का एकमात्र सक्रिय ज्वालामुखी (पोर्ट ब्लेयर से ~140 किमी उत्तर-पूर्व); सबडक्शन आर्क पर स्थित।',
    },
    quick_facts: [
      'Geological Type: Active Volcanic Mountain (Stratovolcano) formed by subduction of the Indian Plate beneath the Burma Microplate.',
      'UPSC 2018 PYQ Trap: Barren Island lies ~140 km EAST/NE of Port Blair (NOT west), and its last major eruption cycle began in 1991 with recurrent eruptions up to 2017–2022.',
    ],
    quick_facts_hi: [
      'प्रकार: सक्रिय ज्वालामुखी पर्वत (Active Stratovolcano); भारतीय प्लेट के बर्मा माइक्रोप्लेट के नीचे क्षेपण से निर्मित।',
      'UPSC 2018 ट्रैप: यह पोर्ट ब्लेयर के पूर्व/उत्तर-पूर्व में ~140 किमी दूर स्थित है।',
    ],
  },
  {
    slug: 'narcondam-island-dormant-volcano',
    name: 'Narcondam Island Volcano (Dormant — Andaman)',
    name_hi: 'नारकोंडम द्वीप ज्वालामुखी (सुषुप्त — अंडमान)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Andaman & Nicobar Islands (Andaman Sea)',
    lat: 13.4333,
    lng: 94.2833,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014, 2018],
    metadata: {
      feature_type: 'peak',
      mountain_type: 'Volcanic Mountain (Dormant / Extinct Stratovolcano)',
      elevation_m: 710,
      short_label: 'Narcondam',
      short_label_hi: 'नारकोंडम',
      label_tier: 2,
      tooltip_hook:
        'Dormant volcanic island north of Barren Island (710 m); sole global habitat of the Endangered Narcondam Hornbill.',
      tooltip_hook_hi:
        'बैरन द्वीप के उत्तर में स्थित सुषुप्त ज्वालामुखी द्वीप (710 मी); संकटापन्न नारकोंडम हॉर्नबिल का एकमात्र आवास।',
    },
    quick_facts: [
      'Geological Type: Dormant Volcanic Mountain (Andesitic Stratovolcano) on the Andaman volcanic arc, north-northeast of Barren Island.',
      'Environment Link: Sole endemic habitat of the Narcondam Hornbill (IUCN: Vulnerable/Endangered history, WPA Schedule I).',
    ],
    quick_facts_hi: [
      'प्रकार: सुषुप्त ज्वालामुखी पर्वत; बैरन द्वीप के उत्तर में स्थित तथा नारकोंडम हॉर्नबिल का एकमात्र प्राकृतिक आवास।',
    ],
  },
  {
    slug: 'rajpipla-hills-western-satpura',
    name: 'Rajpipla Hills (Western Satpura Block)',
    name_hi: 'राजपीपला पहाड़ियाँ (पश्चिमी सतपुड़ा ब्लॉक)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Gujarat–Maharashtra Border',
    lat: 21.75,
    lng: 73.65,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Block Mountain Range (Western Satpura Horst)',
      elevation_m: 882,
      short_label: 'Rajpipla Hills',
      short_label_hi: 'राजपीपला पहाड़ियाँ',
      label_tier: 2,
      tooltip_hook:
        'Westernmost segment of the Satpura Block Range (W→E: Rajpipla → Gawilgarh → Mahadeo → Maikal); lies between Narmada & Tapi.',
      tooltip_hook_hi:
        'सतपुड़ा ब्लॉक पर्वत का सबसे पश्चिमी भाग (पश्चिम→पूर्व: राजपीपला → गाविलगढ़ → महादेव → मैकाल)।',
    },
    quick_facts: [
      'Geological Type: Block Mountain (Horst) forming the western end of the Satpura Range between the Narmada and Tapi rift valleys.',
      'UPSC Satpura W→E Sequence: Rajpipla Hills → Gawilgarh Hills → Mahadeo Hills (Dhupgarh) → Maikal Range (Amarkantak).',
    ],
    quick_facts_hi: [
      'प्रकार: ब्लॉक पर्वत (Horst); सतपुड़ा पश्चिम→पूर्व क्रम: राजपीपला → गाविलगढ़ → महादेव → मैकाल।',
    ],
  },
  {
    slug: 'bhander-range-vindhya-mp',
    name: 'Bhander Range & Goodwill Peak (Central Vindhyas)',
    name_hi: 'भांडेर श्रेणी व सद्भावना शिखर (मध्य विंध्य)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Madhya Pradesh (Central Vindhyas)',
    lat: 24.15,
    lng: 79.85,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Block / Fault-Line Escarpment (Vindhyan Sandstone)',
      elevation_m: 752,
      highest_peak: 'Goodwill Peak / Kalumar (752 m)',
      short_label: 'Bhander Range',
      short_label_hi: 'भांडेर श्रेणी',
      label_tier: 2,
      tooltip_hook:
        'Central Vindhya range hosting Sad-Bhawna / Goodwill Peak (752 m, highest point of Vindhyas); W→E: Vindhya → Bhander → Kaimur.',
      tooltip_hook_hi:
        'मध्य विंध्य श्रेणी जहाँ विंध्य का सर्वोच्च शिखर सद्भावना/गुडविल पीक (752 मी) स्थित है; क्रम: विंध्य → भांडेर → कैमूर।',
    },
    quick_facts: [
      'Geological Type: Block / Fault-Line Escarpment (non-tectonic sandstone scarp north of the Narmada rift).',
      'Hosts Goodwill Peak (Kalumar / Sad-Bhawna Shikhar, 752 m) — highest peak of the Vindhya Range; W→E sequence: Vindhya → Bhander → Kaimur.',
    ],
    quick_facts_hi: [
      'प्रकार: ब्लॉक / भ्रंश कगार (Vindhyan Sandstone); विंध्य की सर्वोच्च चोटी सद्भावना शिखर (752 मी) यहीं स्थित है।',
    ],
  },
  {
    slug: 'palani-hills-kodaikanal-tn',
    name: 'Palani Hills (Eastern Spur of Western Ghats)',
    name_hi: 'पलानी पहाड़ियाँ (पश्चिमी घाट की पूर्वी शाखा)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Tamil Nadu',
    lat: 10.2381,
    lng: 77.4892,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2014],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Block / Crystalline Horst Spur (Western Ghats)',
      elevation_m: 2533,
      highest_peak: 'Vandaravu (2,533 m)',
      short_label: 'Palani Hills',
      short_label_hi: 'पलानी पहाड़ियाँ',
      label_tier: 2,
      tooltip_hook:
        'Eastward extension of Anaimalai Hills in Tamil Nadu; hosts Kodaikanal hill station and Shola-grassland ecosystem.',
      tooltip_hook_hi:
        'तमिलनाडु में अन्नामलाई पहाड़ियों का पूर्वी विस्तार; कोडाइकनाल हिल स्टेशन व शोला घासभूमि यहीं स्थित।',
    },
    quick_facts: [
      'Geological Type: Crystalline Block Mountain spur extending eastward from the Anaimalai Hills (Western Ghats) into Tamil Nadu.',
      'UPSC Trap: Hosts Kodaikanal (NOT in Nilgiris — Ooty is in Nilgiris, Kodaikanal is in Palani Hills!).',
    ],
    quick_facts_hi: [
      'प्रकार: ब्लॉक/क्रिस्टलीय पर्वत शाखा; कोडाइकनाल पलानी पहाड़ियों में है (नीलगिरि में नहीं — ऊटी नीलगिरि में है)।',
    ],
  },
  {
    slug: 'manipur-laimatol-hills-mt-iso',
    name: 'Manipur (Laimatol) Hills & Mount Iso (2,994 m)',
    name_hi: 'मणिपुर (लैमाटोल) पहाड़ियाँ व माउंट इसो (2,994 मी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Manipur (Purvanchal Hills)',
    lat: 25.53,
    lng: 94.08,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Young Fold Mountain Range (Purvanchal Tertiary Belt)',
      elevation_m: 2994,
      highest_peak: 'Mount Iso / Tenipu (2,994 m)',
      short_label: 'Manipur Hills',
      short_label_hi: 'मणिपुर पहाड़ियाँ',
      label_tier: 2,
      tooltip_hook:
        'Purvanchal fold hills ringing the central Imphal Valley & Loktak Lake; separates Manipur from Myanmar’s Chindwin basin.',
      tooltip_hook_hi:
        'पूर्वांचल की वलित पहाड़ियाँ जो इंफाल घाटी व लोकटक झील को घेरती हैं; भारत-म्यांमार सीमा पर स्थित।',
    },
    quick_facts: [
      'Geological Type: Young Fold Mountain range of the Purvanchal arc (N→S sequence: Patkai Bum → Naga Hills → Manipur Hills → Mizo/Lushai Hills).',
      'Encircles the intermontane Imphal Basin containing Loktak Lake and Keibul Lamjao National Park.',
    ],
    quick_facts_hi: [
      'प्रकार: पूर्वांचल नवीन वलित श्रेणी (उत्तर→दक्षिण: पटकाई बूम → नागा → मणिपुर → मिज़ो पहाड़ियाँ); लोकटक झील इसी घाटी में है।',
    ],
  },
  {
    slug: 'erramala-nagari-hills-andhra',
    name: 'Erramala & Nagari Hills (Eastern Ghats)',
    name_hi: 'एरामाला व नागरी पहाड़ियाँ (पूर्वी घाट)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Andhra Pradesh (Rayalaseema)',
    lat: 15.35,
    lng: 78.15,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      mountain_type: 'Old Fold / Residual Range (Eastern Ghats — Cuddapah Basin)',
      elevation_m: 600,
      short_label: 'Erramala–Nagari',
      short_label_hi: 'एरामाला-नागरी',
      label_tier: 2,
      tooltip_hook:
        'Low residual hills of Rayalaseema (Andhra) lying west of Nallamala Hills between Krishna and Penner basins.',
      tooltip_hook_hi:
        'रायलसीमा (आंध्र प्रदेश) की अवशिष्ट पहाड़ियाँ; नल्लामाला के पश्चिम में कृष्णा और पेन्नार बेसिन के बीच स्थित।',
    },
    quick_facts: [
      'Geological Type: Old Fold / Residual Hills (Eastern Ghats) in Andhra Pradesh’s Cuddapah sedimentary basin.',
      'UPSC N→S Eastern Ghats Order: Garhjat → Nallamala/Erramala → Velikonda → Palkonda → Seshachalam/Nagari → Javadi → Shevaroy → Panchamalai → Sirumalai.',
    ],
    quick_facts_hi: [
      'प्रकार: प्राचीन वलित/अवशिष्ट पहाड़ियाँ (पूर्वी घाट); आंध्र प्रदेश में नल्लामाला के पश्चिम में स्थित।',
    ],
  },
  {
    slug: 'atal-tunnel-rohtang-pir-panjal',
    name: 'Atal Tunnel (Rohtang — Pir Panjal Range)',
    name_hi: 'अटल सुरंग (रोहतांग — पीर पंजाल श्रेणी)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Himachal Pradesh (Manali–Lahaul)',
    lat: 32.3642,
    lng: 77.1331,
    zoom_level: 8,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'pass',
      mountain_type: 'Strategic Highway Tunnel (Pir Panjal Fold Range)',
      elevation_m: 3060,
      short_label: 'Atal Tunnel',
      short_label_hi: 'अटल सुरंग',
      label_tier: 2,
      tooltip_hook:
        'World’s longest highway tunnel above 10,000 ft (9.02 km) under Rohtang Pass in Eastern Pir Panjal; all-weather Manali–Leh link.',
      tooltip_hook_hi:
        '10,000 फीट से ऊपर विश्व की सबसे लंबी राजमार्ग सुरंग (9.02 किमी); पूर्वी पीर पंजाल में मनाली-लाहौल-लेह को जोड़ती है।',
    },
    quick_facts: [
      '9.02 km horseshoe-shaped BRO tunnel piercing the Eastern Pir Panjal Range (under Rohtang Pass) on the Leh–Manali Highway (NH-3).',
      'Cuts Manali–Keylong distance by ~46 km and provides all-weather connectivity to Lahaul Valley and strategic access toward Ladakh.',
    ],
    quick_facts_hi: [
      'पूर्वी पीर पंजाल श्रेणी (रोहतांग दर्रे के नीचे) में BRO द्वारा निर्मित 9.02 किमी लंबी सुरंग; मनाली को लाहौल-स्पीति व लेह से जोड़ती है।',
    ],
  },
  {
    slug: 'sela-tunnel-arunachal-tawang',
    name: 'Sela Tunnel (World’s Longest Bi-Lane >13,000 ft)',
    name_hi: 'सेला सुरंग (13,000 फीट से ऊपर विश्व की सबसे लंबी द्वि-लेन सुरंग)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Arunachal Pradesh (West Kameng–Tawang)',
    lat: 27.5036,
    lng: 92.1047,
    zoom_level: 8,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'pass',
      mountain_type: 'Strategic Bi-Lane Tunnel (Eastern Himalayas Fold Belt)',
      elevation_m: 4000,
      short_label: 'Sela Tunnel',
      short_label_hi: 'सेला सुरंग',
      label_tier: 2,
      tooltip_hook:
        'BRO’s all-weather tunnel on Balipara–Chariduar–Tawang (BCT) Road bypassing snowbound Sela Pass (13,700 ft) for LAC logistics.',
      tooltip_hook_hi:
        'अरुणाचल में बालीपारा-चारिदुआर-तवांग मार्ग पर BRO की सुरंग; तवांग व LAC को वर्ष भर सड़क संपर्क प्रदान करती है।',
    },
    quick_facts: [
      'Inaugurated in 2024 by BRO under Project Vartak; provides all-weather strategic connectivity from Tezpur (Assam) to Tawang near the LAC.',
      'World’s longest bi-lane tunnel above 13,000 feet, bypassing winter snow blockages at Sela Pass.',
    ],
    quick_facts_hi: [
      'BRO (प्रोजेक्ट वर्तक) द्वारा निर्मित; तेजपुर (असम) से तवांग तक वर्ष भर रणनीतिक संपर्क प्रदान करती है।',
    ],
  },
  {
    slug: 'shinku-la-tunnel-zanskar',
    name: 'Shinku La (Shingo La) Tunnel — Nimmu–Padam–Darcha',
    name_hi: 'शिंकू ला सुरंग — निम्मू-पदम-दारचा मार्ग',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'Himachal Pradesh–Ladakh (Zanskar Range)',
    lat: 32.9078,
    lng: 77.1997,
    zoom_level: 8,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'pass',
      mountain_type: 'Strategic High-Altitude Tunnel (Zanskar Fold Range)',
      elevation_m: 4815,
      short_label: 'Shinku La Tunnel',
      short_label_hi: 'शिंकू ला सुरंग',
      label_tier: 2,
      tooltip_hook:
        'World’s highest upcoming tunnel (~15,800 ft) on the 3rd all-weather Ladakh axis (Nimmu–Padam–Darcha), out of enemy artillery range.',
      tooltip_hook_hi:
        '~15,800 फीट पर विश्व की सबसे ऊँची निर्माणाधीन सुरंग; लद्दाख के तीसरे रणनीतिक मार्ग (निम्मू-पदम-दारचा) पर स्थित।',
    },
    quick_facts: [
      '4.1 km twin-tube tunnel under Shinku La Pass (Zanskar Range) linking Lahaul (HP) directly to Zanskar Valley and Leh (Nimmu–Padam–Darcha road).',
      'Creates the shortest and safest 3rd all-weather highway axis into Ladakh (alongside Srinagar–Zoji La and Manali–Sarchu).',
    ],
    quick_facts_hi: [
      'ज़ांस्कर श्रेणी के शिंकू ला दर्रे के नीचे 4.1 किमी सुरंग; लाहौल (हिमाचल) को ज़ांस्कर व लेह से जोड़ने वाला तीसरा व सबसे सुरक्षित मार्ग।',
    ],
  },
  {
    slug: 'zoji-la-tunnel-ladakh-kashmir',
    name: 'Zoji La Tunnel (Asia’s Longest Bi-Directional High-Altitude)',
    name_hi: 'ज़ोजी ला सुरंग (एशिया की सबसे लंबी द्वि-दिशात्मक उच्च-तुंगता सुरंग)',
    region: 'india',
    subject_pillar: 'geography',
    sub_category: 'mountains_passes',
    category: 'mountains_passes',
    state_or_country: 'J&K–Ladakh Border (Greater Himalayas)',
    lat: 34.282,
    lng: 75.4719,
    zoom_level: 8,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'pass',
      mountain_type: 'Strategic High-Altitude Tunnel (Greater Himalayas)',
      elevation_m: 3528,
      short_label: 'Zoji La Tunnel',
      short_label_hi: 'ज़ोजी ला सुरंग',
      label_tier: 2,
      tooltip_hook:
        '~13.15 km tunnel on NH-1 connecting Sonamarg (Kashmir) to Drass/Kargil (Ladakh) for year-round connectivity.',
      tooltip_hook_hi:
        'NH-1 पर ~13.15 किमी सुरंग जो सोनमर्ग (कश्मीर) को द्रास/कारगिल (लद्दाख) से वर्ष भर जोड़ेगी।',
    },
    quick_facts: [
      'Under-construction ~13.15 km tunnel along NH-1 linking Srinagar–Sonamarg to Drass–Kargil–Leh, slashing Zoji La crossing time from 3 hours to 15 minutes.',
      'Complements the Z-Morh Tunnel (Sonamarg) to keep Ladakh open through winter snowstorms.',
    ],
    quick_facts_hi: [
      'NH-1 पर सोनमर्ग को द्रास-कारगिल-लेह से जोड़ने वाली ~13.15 किमी सुरंग; सर्दियों में भी लद्दाख को खुला रखेगी।',
    ],
  },

  // =========================================================================
  // C. WORLD BLOCK & VOLCANIC MOUNTAINS (MISSING UPSC CLASSICS)
  // =========================================================================
  {
    slug: 'harz-mountains-block-germany',
    name: 'Harz Mountains (Classic Block Mountain — Germany)',
    name_hi: 'हार्ज़ पर्वत (क्लासिक ब्लॉक पर्वत — जर्मनी)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Germany (Central Europe)',
    lat: 51.75,
    lng: 10.62,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      continent: 'europe',
      mountain_type: 'Block Mountain (Classic Horst — Hercynian)',
      elevation_m: 1141,
      highest_peak: 'Brocken (1,141 m)',
      short_label: 'Harz (Block)',
      short_label_hi: 'हार्ज़ (ब्लॉक)',
      label_tier: 2,
      tooltip_hook:
        'Textbook European Block Mountain (Horst) in northern Germany alongside Vosges & Black Forest; highest peak: Brocken.',
      tooltip_hook_hi:
        'जर्मनी का पाठ्यपुस्तकीय ब्लॉक पर्वत (Horst); वॉस्जेस और ब्लैक फॉरेस्ट के साथ प्रमुख यूरोपीय ब्लॉक उदाहरण।',
    },
    quick_facts: [
      'Geological Type: Classic Block Mountain (Horst) uplifted during the Variscan/Hercynian orogeny in northern Germany.',
      'UPSC Block Mountain Set: Satpura (India), Vosges (France), Black Forest (Germany), Harz (Germany), Sierra Nevada (USA), Ruwenzori (Africa).',
    ],
    quick_facts_hi: [
      'प्रकार: ब्लॉक पर्वत (Horst — जर्मनी); प्रमुख ब्लॉक उदाहरण: सतपुड़ा, वॉस्जेस, ब्लैक फॉरेस्ट, हार्ज़, सिएरा नेवादा, रुवेनज़ोरी।',
    ],
  },
  {
    slug: 'ruwenzori-mountains-block-africa',
    name: 'Ruwenzori Mountains (“Mountains of the Moon” — Block)',
    name_hi: 'रुवेनज़ोरी पर्वत (ब्लॉक पर्वत — पूर्वी अफ्रीका)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Uganda–DR Congo Border (East African Rift)',
    lat: 0.386,
    lng: 29.872,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      continent: 'africa',
      mountain_type: 'Block Mountain (Non-Volcanic Horst in East African Rift)',
      elevation_m: 5109,
      highest_peak: 'Mount Stanley / Margherita Peak (5,109 m)',
      short_label: 'Ruwenzori (Block)',
      short_label_hi: 'रुवेनज़ोरी (ब्लॉक)',
      label_tier: 2,
      tooltip_hook:
        'UPSC Trap: Unlike volcanic Kilimanjaro & Mt. Kenya, Ruwenzori (5,109 m) is a NON-VOLCANIC crystalline Block Mountain (Horst) on the Albertine Rift.',
      tooltip_hook_hi:
        'UPSC ट्रैप: किलिमंजारो व माउंट केन्या (ज्वालामुखी) के विपरीत, रुवेनज़ोरी एक गैर-ज्वालामुखीय ब्लॉक पर्वत (Horst) है।',
    },
    quick_facts: [
      'Geological Type: Non-Volcanic Block Mountain (Horst) pushed up within the Western (Albertine) branch of the East African Rift.',
      'Africa’s 3rd highest mountain (Mt. Stanley, 5,109 m) and a key glacier-fed source of the White Nile via Lake Albert.',
    ],
    quick_facts_hi: [
      'प्रकार: गैर-ज्वालामुखीय ब्लॉक पर्वत (Horst); युगांडा-डीआर कांगो सीमा पर स्थित व श्वेत नील (White Nile) का महत्वपूर्ण स्रोत।',
    ],
  },
  {
    slug: 'salt-range-block-pakistan',
    name: 'Salt Range (Block / Fault Mountain — Pakistan)',
    name_hi: 'सॉल्ट रेंज (ब्लॉक / भ्रंश पर्वत — पाकिस्तान)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Punjab, Pakistan (Potohar Plateau Rim)',
    lat: 32.65,
    lng: 72.7,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mountain_range',
      continent: 'asia',
      mountain_type: 'Block / Thrust-Fault Mountain Range',
      elevation_m: 1522,
      highest_peak: 'Sakesar (1,522 m)',
      short_label: 'Salt Range (Block)',
      short_label_hi: 'सॉल्ट रेंज (ब्लॉक)',
      label_tier: 2,
      tooltip_hook:
        'NCERT Block Mountain example between Jhelum and Indus rivers; hosts Khewra Salt Mines (world’s 2nd largest rock salt deposit).',
      tooltip_hook_hi:
        'झेलम व सिंधु के बीच स्थित ब्लॉक/भ्रंश पर्वत (NCERT उदाहरण); खेवड़ा नमक की खानें यहीं स्थित हैं।',
    },
    quick_facts: [
      'Geological Type: Block / Thrust-Fault Mountain Range forming the southern rim of the Potohar Plateau between the Jhelum and Indus rivers.',
      'Home to the Khewra Salt Mine and key geological boundary sequences.',
    ],
    quick_facts_hi: [
      'प्रकार: ब्लॉक / थ्रस्ट-फॉल्ट पर्वत श्रेणी (झेलम-सिंधु के बीच); प्रसिद्ध खेवड़ा रॉक सॉल्ट खदान यहीं स्थित है।',
    ],
  },
  {
    slug: 'mount-chimborazo-volcano-ecuador',
    name: 'Mount Chimborazo (6,263 m — Farthest from Earth’s Center)',
    name_hi: 'माउंट चिम्बोराज़ो (6,263 मी — पृथ्वी के केंद्र से सर्वाधिक दूर)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Ecuador (Andes)',
    lat: -1.4692,
    lng: -78.8175,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      continent: 'south_america',
      mountain_type: 'Volcanic Mountain (Inactive Andean Stratovolcano)',
      elevation_m: 6263,
      short_label: 'Chimborazo',
      short_label_hi: 'चिम्बोराज़ो',
      label_tier: 2,
      tooltip_hook:
        'Inactive Ecuadorian stratovolcano sitting on the equatorial bulge — its summit is the farthest point from Earth’s center (farther than Everest).',
      tooltip_hook_hi:
        'इक्वाडोर का सुषुप्त ज्वालामुखी; विषुवतीय उभार के कारण इसका शिखर पृथ्वी के केंद्र से सबसे दूरस्थ बिंदु है।',
    },
    quick_facts: [
      'Geological Type: Volcanic Mountain (Inactive Stratovolcano) in the Ecuadorian Andes, just 1° south of the Equator.',
      'Because Earth bulges at the Equator, Chimborazo’s peak is ~2.1 km farther from Earth’s center than Mount Everest.',
    ],
    quick_facts_hi: [
      'प्रकार: ज्वालामुखी पर्वत (एंडीज, इक्वाडोर); पृथ्वी के विषुवतीय उभार के कारण इसका शिखर केंद्र से सबसे दूर है।',
    ],
  },
  {
    slug: 'krakatoa-volcano-sunda-strait',
    name: 'Krakatoa / Anak Krakatau (Sunda Strait Volcano)',
    name_hi: 'क्राकाटोआ / अनक क्राकाटाउ (सुंडा जलडमरूमध्य ज्वालामुखी)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Indonesia (Sunda Strait — Java/Sumatra)',
    lat: -6.102,
    lng: 105.423,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      continent: 'asia',
      mountain_type: 'Volcanic Island / Caldera (Active Subduction Volcano)',
      elevation_m: 157,
      short_label: 'Krakatoa',
      short_label_hi: 'क्राकाटोआ',
      label_tier: 2,
      tooltip_hook:
        'Active volcanic caldera in the Sunda Strait between Java & Sumatra (Ring of Fire); 1883 eruption & 2018 tsunami collapse.',
      tooltip_hook_hi:
        'जावा और सुमात्रा के बीच सुंडा जलडमरूमध्य में स्थित सक्रिय ज्वालामुखी (रिंग ऑफ फायर); 1883 विस्फोट व 2018 सुनामी।',
    },
    quick_facts: [
      'Geological Type: Active Volcanic Caldera (Indo-Australian Plate subducting under Eurasian/Sunda Plate) inside Sunda Strait.',
      'Anak Krakatau (“Child of Krakatoa”) emerged in 1927 from the 1883 caldera and caused a deadly flank-collapse tsunami in 2018.',
    ],
    quick_facts_hi: [
      'प्रकार: सक्रिय ज्वालामुखी काल्डेरा; जावा व सुमात्रा के बीच सुंडा जलडमरूमध्य में स्थित।',
    ],
  },
  {
    slug: 'mount-merapi-volcano-indonesia',
    name: 'Mount Merapi (Indonesia’s Most Active Stratovolcano)',
    name_hi: 'माउंट मेरापी (इंडोनेशिया का सर्वाधिक सक्रिय ज्वालामुखी)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'Central Java, Indonesia',
    lat: -7.5407,
    lng: 110.4457,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      continent: 'asia',
      mountain_type: 'Volcanic Mountain (Active Stratovolcano — Pacific Ring of Fire)',
      elevation_m: 2910,
      short_label: 'Mt. Merapi',
      short_label_hi: 'माउंट मेरापी',
      label_tier: 2,
      tooltip_hook:
        'Most active stratovolcano in Indonesia (“Fire Mountain” on Java), frequently in news for pyroclastic flows.',
      tooltip_hook_hi:
        'इंडोनेशिया (जावा) का सबसे सक्रिय स्ट्रैटोवोल्केनो; पायरोक्लास्टिक प्रवाह व विस्फोटों के कारण अक्सर चर्चा में।',
    },
    quick_facts: [
      'Geological Type: Active Stratovolcano on the Pacific Ring of Fire in Central Java, Indonesia (distinct from Mt. Marapi in Sumatra — UPSC news trap!).',
      'Frequently in news for lava dome collapses and glowing pyroclastic flows.',
    ],
    quick_facts_hi: [
      'प्रकार: सक्रिय स्ट्रैटोवोल्केनो (जावा, इंडोनेशिया); सुमात्रा के माउंट मरापी (Marapi) से अलग है।',
    ],
  },
  {
    slug: 'mount-nyiragongo-rift-volcano-drc',
    name: 'Mount Nyiragongo (Virunga Rift Volcano — DRC)',
    name_hi: 'माउंट न्यारागोंगो (विरंगा रिफ्ट ज्वालामुखी — डीआर कांगो)',
    region: 'world',
    subject_pillar: 'geography',
    sub_category: 'world_mountains_plateaus',
    category: 'world_mountains_plateaus',
    state_or_country: 'DR Congo (East African Rift — Lake Kivu)',
    lat: -1.522,
    lng: 29.25,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'peak',
      continent: 'africa',
      mountain_type: 'Volcanic Mountain (Active Rift Stratovolcano — Lava Lake)',
      elevation_m: 3470,
      short_label: 'Nyiragongo',
      short_label_hi: 'न्यारागोंगो',
      label_tier: 2,
      tooltip_hook:
        'Active East African Rift stratovolcano near Lake Kivu & Goma; famous for persistent lava lake and ultra-fluid fast lava.',
      tooltip_hook_hi:
        'पूर्वी अफ्रीकी रिफ्ट (लेक किवू के पास) का सक्रिय ज्वालामुखी; स्थायी लावा झील व अत्यंत तरल लावा के लिए प्रसिद्ध।',
    },
    quick_facts: [
      'Geological Type: Active Rift-Zone Stratovolcano in the Virunga Mountains (DR Congo), immediately north of Lake Kivu.',
      'Produces unusually low-silica, fast-flowing alkaline lava (erupted in 2021 threatening Goma).',
    ],
    quick_facts_hi: [
      'प्रकार: सक्रिय रिफ्ट ज्वालामुखी (विरंगा पर्वत, डीआर कांगो); लेक किवू के उत्तर में स्थित।',
    ],
  },

  // =========================================================================
  // D. STRATEGIC INDIAN PORTS & NATIONAL WATERWAYS (NW-4, NW-5)
  // =========================================================================
  {
    slug: 'vizhinjam-international-transshipment-port',
    name: 'Vizhinjam International Deepwater Transshipment Port',
    name_hi: 'विझिनजाम अंतर्राष्ट्रीय डीपवाटर ट्रांसशिपमेंट बंदरगाह',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'ports_waterways',
    category: 'ports_waterways',
    state_or_country: 'Kerala (Thiruvananthapuram)',
    lat: 8.376,
    lng: 76.989,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'port',
      resource_type: 'Natural Deep-Water Transshipment Port (18–20m Draft — PPP)',
      mineral_or_crop: 'Mother-Vessel Container Transshipment (Replaces Colombo/Singapore Dependence)',
      state_or_basin: 'Kerala · Southern Tip (10 Nautical Miles from East–West Shipping Lane)',
      river_or_coast: 'Arabian Sea / Laccadive Sea',
      short_label: 'Vizhinjam Port',
      short_label_hi: 'विझिनजाम पोर्ट',
      label_tier: 1,
      tooltip_hook:
        'India’s 1st dedicated deepwater container transshipment port (18–20m natural draft, minimal dredging) just 10 nm from international shipping lane.',
      tooltip_hook_hi:
        'भारत का पहला समर्पित डीपवाटर ट्रांसशिपमेंट पोर्ट (18-20 मी प्राकृतिक गहराई); अंतर्राष्ट्रीय शिपिंग लेन से मात्र 10 नॉटिकल मील दूर।',
      strategic_importance:
        'Cuts India’s reliance on Colombo, Singapore & Jebel Ali for transshipment; Connectivity: NH-66 (Thiruvananthapuram bypass) & upcoming Balaramapuram rail tunnel.',
    },
    quick_facts: [
      'Port Type: India’s first dedicated Deepwater Container Transshipment Port (natural 18–20 m draft requiring virtually zero maintenance dredging).',
      'Strategic Location: Sits just 10 nautical miles from the busy Europe–Persian Gulf–East Asia international shipping lane — saves $200M+/yr previously paid to Colombo/Singapore.',
      'Connectivity: Linked to NH-66 (Kazhakootam–Mukkola bypass) and an upcoming dedicated underground rail spur to Balaramapuram on the Southern Railway.',
    ],
    quick_facts_hi: [
      'प्रकार: भारत का पहला समर्पित डीपवाटर ट्रांसशिपमेंट पोर्ट (18-20 मी प्राकृतिक गहराई); कोलंबो/सिंगापुर पर निर्भरता कम करता है।',
      'कनेक्टिविटी: NH-66 बाईपास व बलरामपुरम अंडरग्राउंड रेल लिंक से जुड़ा।',
    ],
  },
  {
    slug: 'mundra-port-gujarat',
    name: 'Mundra Port (India’s Largest Commercial / Private Port)',
    name_hi: 'मुंद्रा बंदरगाह (भारत का सबसे बड़ा वाणिज्यिक/निजी बंदरगाह)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'ports_waterways',
    category: 'ports_waterways',
    state_or_country: 'Gujarat (Kutch — Gulf of Kutch)',
    lat: 22.74,
    lng: 69.701,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2023],
    metadata: {
      feature_type: 'port',
      resource_type: 'Non-Major / Private Deep-Draft All-Weather Port',
      mineral_or_crop: 'Containers, Crude Oil, Coal, LNG, Edible Oils & Automobiles (NW & Central India)',
      state_or_basin: 'Gujarat · Gulf of Kutch (West of Kandla)',
      river_or_coast: 'Gulf of Kutch (Arabian Sea)',
      short_label: 'Mundra Port',
      short_label_hi: 'मुंद्रा पोर्ट',
      label_tier: 1,
      tooltip_hook:
        'India’s largest private/commercial port by cargo & container volume (UPSC 2023 PYQ); key Indian western node for IMEC & WDFC double-stack trains.',
      tooltip_hook_hi:
        'कार्गो व कंटेनर वॉल्यूम में भारत का सबसे बड़ा निजी बंदरगाह (UPSC 2023 PYQ); WDFC डबल-स्टैक ट्रेन व IMEC का प्रमुख केंद्र।',
      strategic_importance:
        'Non-Major Port under Gujarat Maritime Board (not one of the 12/13 Union Major Ports — classic UPSC trap!); Connectivity: Direct double-stack rail to WDFC (Palanpur), NH-41 & Mundra–Bathinda/Panipat crude pipelines.',
    },
    quick_facts: [
      'Port Type: India’s largest private / Non-Major deep-draft all-weather port (regulated by Gujarat Maritime Board — NOT a Union Major Port).',
      'UPSC 2023 PYQ: Explicitly tested as India’s largest privately owned port.',
      'Connectivity & Hinterland: Linked to the Western DFC (double-stack container trains to NCR/Punjab), NH-41, and cross-country crude pipelines to Panipat & Bathinda refineries; proposed IMEC gateway.',
    ],
    quick_facts_hi: [
      'प्रकार: भारत का सबसे बड़ा निजी (गैर-प्रमुख) बंदरगाह (UPSC 2023 PYQ); गुजरात मैरीटाइम बोर्ड के अधीन।',
      'कनेक्टिविटी: वेस्टर्न DFC डबल-स्टैक रेल, NH-41 व पानीपत-बठिंडा क्रूड पाइपलाइन से जुड़ा; IMEC का प्रस्तावित पोर्ट।',
    ],
  },
  {
    slug: 'galathea-bay-transshipment-port-great-nicobar',
    name: 'Galathea Bay International Container Transshipment Port',
    name_hi: 'गैलाथिया खाड़ी अंतर्राष्ट्रीय ट्रांसशिपमेंट बंदरगाह (ग्रेट निकोबार)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'ports_waterways',
    category: 'ports_waterways',
    state_or_country: 'Great Nicobar Island (Andaman & Nicobar)',
    lat: 6.815,
    lng: 93.868,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'port',
      resource_type: 'Notified Major Port (Proposed Natural Deep-Water Transshipment — >20m)',
      mineral_or_crop: 'International East–West Container Transshipment (Malacca Strait Axis)',
      state_or_basin: 'Great Nicobar · Southernmost Tip (Near Indira Point)',
      river_or_coast: 'Andaman Sea / Six Degree Channel (Malacca Approach)',
      short_label: 'Galathea Bay',
      short_label_hi: 'गैलाथिया खाड़ी',
      label_tier: 1,
      tooltip_hook:
        'Notified as a Major Port (2024) on Great Nicobar just 40 nm from the Malacca Strait shipping lane; also a key Leatherback Turtle nesting site.',
      tooltip_hook_hi:
        '2024 में प्रमुख बंदरगाह अधिसूचित; मलक्का जलडमरूमध्य से 40 नॉटिकल मील दूर स्थित (लेदरबैक कछुए का घोंसला स्थल भी)।',
      strategic_importance:
        'Geo-strategic Indo-Pacific maritime hub overlooking the Six Degree Channel / Malacca Strait; paired with dual-use international airport & power plant.',
    },
    quick_facts: [
      'Port Type: Notified as a Major Port (Sept 2024) with >20 m natural water depth — planned as India’s eastern transshipment rival to Singapore & Port Klang.',
      'Strategic Location: Just ~40 nautical miles from the international East–West shipping lane entering the Strait of Malacca.',
      'Environment Link: Galathea Bay is a critical nesting site for the Giant Leatherback Sea Turtle and home to the Shompen PVTG.',
    ],
    quick_facts_hi: [
      'प्रकार: 2024 में अधिसूचित प्रमुख डीप-वाटर ट्रांसशिपमेंट पोर्ट (ग्रेट निकोबार); मलक्का जलडमरूमध्य के प्रवेश द्वार पर स्थित।',
      'पर्यावरण लिंक: विशाल लेदरबैक समुद्री कछुए का प्रमुख प्रजनन स्थल व शोम्पेन जनजाति क्षेत्र।',
    ],
  },
  {
    slug: 'national-waterway-4-godavari-krishna',
    name: 'National Waterway 4 (NW-4: Kakinada–Puducherry)',
    name_hi: 'राष्ट्रीय जलमार्ग-4 (NW-4: काकीनाडा-पुदुचेरी)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'ports_waterways',
    category: 'ports_waterways',
    state_or_country: 'Andhra Pradesh, Telangana, Tamil Nadu & Puducherry',
    lat: 16.51,
    lng: 81.75,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [2016],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [82.24, 16.98],
        [81.78, 16.99],
        [80.65, 16.51],
        [80.18, 15.5],
        [80.27, 13.08],
        [79.81, 11.94],
      ],
    },
    metadata: {
      feature_type: 'waterway',
      resource_type: 'Inland National Waterway (Rivers + Buckingham / Kakinada Canals)',
      mineral_or_crop: 'Cement, Coal, Rice, Limestone & Construction Material (Krishna–Godavari Delta)',
      state_or_basin: 'AP · Telangana · TN · Puducherry (~1,078 km original / 2,890 km extended)',
      river_or_coast: 'Godavari, Krishna Rivers & Buckingham–Eluru–Kakinada Canals',
      short_label: 'NW-4 (Godavari–Krishna)',
      short_label_hi: 'NW-4 (गोदावरी-कृष्णा)',
      label_tier: 2,
      tooltip_hook:
        'Connects Kakinada to Puducherry along Godavari, Krishna rivers and the coastal Buckingham Canal.',
      tooltip_hook_hi:
        'गोदावरी, कृष्णा नदियों व बकिंघम नहर के माध्यम से काकीनाडा को पुदुचेरी से जोड़ने वाला जलमार्ग।',
    },
    quick_facts: [
      'Links Kakinada and Puducherry via the Kakinada, Eluru, Commamur, and Buckingham Canals integrated with stretches of the Godavari (Bhadrachalam–Rajahmundry) and Krishna (Wazirabad–Vijayawada) rivers.',
      'Provides low-cost bulk cargo barge connectivity to Kakinada, Machilipatnam, Krishnapatnam & Chennai ports.',
    ],
    quick_facts_hi: [
      'गोदावरी व कृष्णा नदियों को काकीनाडा, एलुरु व बकिंघम नहरों से जोड़कर काकीनाडा से पुदुचेरी तक परिवहन प्रदान करता है।',
    ],
  },
  {
    slug: 'national-waterway-5-brahmani-mahanadi',
    name: 'National Waterway 5 (NW-5: Brahmani–Mahanadi Delta)',
    name_hi: 'राष्ट्रीय जलमार्ग-5 (NW-5: ब्राह्मणी-महानदी डेल्टा)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'ports_waterways',
    category: 'ports_waterways',
    state_or_country: 'Odisha & West Bengal',
    lat: 20.85,
    lng: 86.65,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2016],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [85.22, 20.95],
        [86.1, 20.85],
        [86.65, 20.72],
        [86.7, 20.26],
        [86.95, 20.8],
        [87.98, 22.02],
      ],
    },
    metadata: {
      feature_type: 'waterway',
      resource_type: 'Inland National Waterway (Mineral-to-Port Corridor)',
      mineral_or_crop: 'Talcher Coal, Kalinganagar Steel & Iron Ore to Paradip & Dhamra Ports',
      state_or_basin: 'Odisha · West Bengal (~588 km)',
      river_or_coast: 'Brahmani, Kharsua, Mahanadi Delta Rivers & East Coast Canal',
      short_label: 'NW-5 (Brahmani–Paradip)',
      short_label_hi: 'NW-5 (ब्राह्मणी-पारादीप)',
      label_tier: 2,
      tooltip_hook:
        'Connects Talcher coalfields & Kalinganagar industrial hub via Brahmani–Mahanadi delta & Matai River to Paradip, Dhamra & Haldia ports.',
      tooltip_hook_hi:
        'तलचर कोयला क्षेत्र को ब्राह्मणी-महानदी डेल्टा व ईस्ट कोस्ट कैनाल द्वारा पारादीप, धामरा व हल्दिया बंदरगाहों से जोड़ता है।',
    },
    quick_facts: [
      'Stretches ~588 km across Odisha and West Bengal combining the East Coast Canal, Matai River, Brahmani–Kharsua system, and Mahanadi delta.',
      'Direct mineral barge artery linking Talcher coal & Kalinganagar steel clusters to Paradip and Dhamra ports.',
    ],
    quick_facts_hi: [
      'ओडिशा व पश्चिम बंगाल में ~588 किमी; तलचर कोयला व कलिंगनगर इस्पात को पारादीप व धामरा बंदरगाहों से जोड़ता है।',
    ],
  },

  // =========================================================================
  // E. STRATEGIC HIGHWAYS, TRI-LATERAL & DOMESTIC CORRIDORS (INDIA)
  // =========================================================================
  {
    slug: 'imt-trilateral-highway-corridor',
    name: 'IMT Trilateral Highway (India–Myanmar–Thailand)',
    name_hi: 'IMT त्रिपक्षीय राजमार्ग (भारत-म्यांमार-थाईलैंड)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Manipur (India) → Myanmar → Thailand',
    lat: 21.96,
    lng: 96.08,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [2016, 2022],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [94.3, 24.25],
        [94.31, 24.22],
        [94.3, 23.2],
        [94.86, 21.17],
        [96.08, 21.96],
        [96.15, 19.75],
        [97.62, 16.49],
        [98.57, 16.71],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Trans-National Strategic Highway (~1,360 km — Act East Policy)',
      mineral_or_crop: 'ASEAN–Northeast India Overland Trade, Cross-Border Transit & Regional Integration',
      state_or_basin: 'Moreh (Manipur) → Tamu → Kalewa → Bagan → Mandalay → Myawaddy → Mae Sot (Thailand)',
      river_or_coast: 'Chindwin & Irrawaddy River Crossings',
      short_label: 'IMT Trilateral Hwy',
      short_label_hi: 'IMT त्रिपक्षीय हाईवे',
      label_tier: 1,
      tooltip_hook:
        'Flagship Act East ~1,360 km highway linking Moreh (Manipur) via Kalewa–Mandalay (Myanmar) to Mae Sot (Thailand); proposed eastward to Cambodia–Laos–Vietnam.',
      tooltip_hook_hi:
        'एक्ट ईस्ट नीति का प्रमुख ~1,360 किमी राजमार्ग: मोरेह (मणिपुर) → तमू → कालेवा → मांडले (म्यांमार) → माए सोट (थाईलैंड)।',
      strategic_importance:
        'Connects India’s NH-102 (Imphal–Moreh) to ASEAN Highway Network (AH-1); India is upgrading the Tamu–Kyigone–Kalewa (TKK) friendship road & Kalewa–Yagyi stretch.',
    },
    quick_facts: [
      'Route Sequence: Moreh (Manipur, India) → Tamu → Kalewa → Yagyi → Monywa → Mandalay → Naypyidaw → Myawaddy (Myanmar) → Mae Sot (Thailand).',
      'Core pillar of India’s Act East Policy (part of Asian Highway 1); proposed extension reaches Cambodia, Laos, and Vietnam (CLV).',
      'UPSC Trap: Starts at Moreh (Manipur) via NH-102 — NOT Assam directly, and NOT Mizoram (Mizoram is the Kaladan Multimodal Project!).',
    ],
    quick_facts_hi: [
      'मार्ग: मोरेह (मणिपुर) → तमू → कालेवा → मांडले → म्यावाडी (म्यांमार) → माए सोट (थाईलैंड); कंबोडिया-लाओस-वियतनाम तक विस्तार प्रस्तावित।',
      'UPSC ट्रैप: IMT मणिपुर (मोरेह) से शुरू होता है, जबकि कलादान प्रोजेक्ट मिज़ोरम (ज़ोरिनपुई) से जुड़ता है।',
    ],
  },
  {
    slug: 'kaladan-multimodal-transit-corridor',
    name: 'Kaladan Multimodal Transit Transport Project (KMTTP)',
    name_hi: 'कलादान मल्टीमॉडल ट्रांजिट ट्रांसपोर्ट प्रोजेक्ट (KMTTP)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'West Bengal → Myanmar (Sittwe/Paletwa) → Mizoram',
    lat: 21.3,
    lng: 92.85,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [2017, 2023],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [88.32, 22.54],
        [92.89, 20.14],
        [92.85, 21.3],
        [92.95, 22.02],
        [92.72, 23.73],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Sea + River + Road Multimodal Strategic Corridor',
      mineral_or_crop: 'Alternate Sea-Access to Landlocked Northeast India (Bypasses Siliguri Corridor)',
      state_or_basin: 'Kolkata Port → (Sea 539 km) → Sittwe Port → (Kaladan River 158 km) → Paletwa → (Road 109 km) → Zorinpui (Mizoram) → Aizawl',
      river_or_coast: 'Bay of Bengal + Kaladan River (Rakhine & Chin States)',
      short_label: 'Kaladan Multimodal',
      short_label_hi: 'कलादान मल्टीमॉडल',
      label_tier: 1,
      tooltip_hook:
        '3-mode corridor bypassing the Siliguri Chicken’s Neck: Kolkata → Sittwe (Sea) → Paletwa (Kaladan River) → Zorinpui, Mizoram (Road).',
      tooltip_hook_hi:
        'सिलीगुड़ी कॉरिडोर का रणनीतिक विकल्प: कोलकाता → सितवे (समुद्र) → पलेटवा (कलादान नदी) → ज़ोरिनपुई, मिज़ोरम (सड़क)।',
      strategic_importance:
        'Cuts Kolkata–Aizawl transport distance by ~1,000 km; India operates Sittwe Port (operational since 2023) to anchor Northeast maritime access.',
    },
    quick_facts: [
      'Exact 3-Leg Sequence: (1) Sea: Kolkata Port → Sittwe Port (539 km) → (2) Inland River: Sittwe → Paletwa on Kaladan River (158 km) → (3) Highway: Paletwa → Zorinpui (Mizoram border) → Lawngtlai/Aizawl.',
      'Strategic Objective: Provides an alternative maritime gateway to Northeast India, reducing over-dependence on the narrow 22-km Siliguri Corridor (“Chicken’s Neck”).',
      'UPSC Trap: Uses Sea + River + Road (NO railway leg); enters India at Zorinpui in MIZORAM (not Manipur).',
    ],
    quick_facts_hi: [
      '3 चरण: कोलकाता→सितवे (समुद्र) → पलेटवा (कलादान नदी) → ज़ोरिनपुई, मिज़ोरम (सड़क); इसमें रेल खंड नहीं है।',
      'सिलीगुड़ी कॉरिडोर (चिकन्स नेक) पर निर्भरता कम कर पूर्वोत्तर को समुद्री मार्ग देता है।',
    ],
  },
  {
    slug: 'bbin-motor-vehicles-corridor',
    name: 'BBIN Corridor (Bangladesh–Bhutan–India–Nepal)',
    name_hi: 'BBIN कॉरिडोर (बांग्लादेश-भूटान-भारत-नेपाल)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Eastern India · Nepal · Bhutan · Bangladesh',
    lat: 25.5,
    lng: 89.2,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [2016],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [85.32, 27.71],
        [88.43, 26.72],
        [89.64, 27.47],
        [90.41, 23.81],
        [91.28, 23.83],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Sub-Regional Road & Transit Corridor (MVA 2015)',
      mineral_or_crop: 'Cross-Border Passenger/Cargo Transit, Chattogram–Mongla Port Access to NE India',
      state_or_basin: 'Kathmandu · Siliguri · Kolkata · Dhaka · Agartala (Tripura)',
      river_or_coast: 'Ganga–Brahmaputra–Meghna Delta & Chattogram/Mongla Ports',
      short_label: 'BBIN Corridor',
      short_label_hi: 'BBIN कॉरिडोर',
      label_tier: 2,
      tooltip_hook:
        'Sub-regional motor vehicles connectivity framework (signed 2015); UPSC Trap: Bhutan opted out of ratifying the MVA (observer status) over environmental concerns.',
      tooltip_hook_hi:
        '2015 में हस्ताक्षरित उप-क्षेत्रीय मोटर वाहन समझौता; UPSC ट्रैप: भूटान ने पर्यावरणीय कारणों से MVA की पुष्टि नहीं की (पर्यवेक्षक स्थिति)।',
    },
    quick_facts: [
      'Signed in Thimphu (2015) for seamless cross-border passenger and cargo movement after SAARC MVA stalled.',
      'UPSC Trap: Bangladesh, India, and Nepal are moving ahead with BBIN MVA implementation while BHUTAN temporarily opted out of ratification (retaining observer status) to protect its Gross National Happiness / environment.',
      'Complements India’s transit use of Chattogram and Mongla ports (Bangladesh) to supply Tripura and Assam.',
    ],
    quick_facts_hi: [
      '2015 में थिम्पू में हस्ताक्षरित; भूटान ने पर्यावरणीय चिंताओं के चलते MVA का अनुमोदन नहीं किया है (भारत, नेपाल, बांग्लादेश आगे बढ़ रहे हैं)।',
    ],
  },
  {
    slug: 'golden-quadrilateral-nh-network',
    name: 'Golden Quadrilateral (GQ — 5,846 km)',
    name_hi: 'स्वर्णिम चतुर्भुज (Golden Quadrilateral — 5,846 किमी)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Pan-India (Delhi–Mumbai–Chennai–Kolkata)',
    lat: 21.15,
    lng: 79.09,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [2014],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [77.21, 28.61],
        [75.79, 26.91],
        [72.57, 23.02],
        [72.88, 19.08],
        [73.86, 18.52],
        [77.59, 12.97],
        [80.27, 13.08],
        [83.22, 17.69],
        [88.36, 22.57],
        [83.0, 25.32],
        [77.21, 28.61],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'National Highway Express Network (NHAI — 4/6 Lane)',
      mineral_or_crop: 'Links India’s 4 Metros & Major Ports (Mumbai, JNPT, Chennai, Vizag, Kolkata)',
      state_or_basin: 'NH-48 (Delhi–Mumbai–Chennai) · NH-16 (Chennai–Kolkata) · NH-19 (Kolkata–Delhi)',
      river_or_coast: 'Crosses 13 States (Longest Arm: Kolkata–Chennai ~1,684 km)',
      short_label: 'Golden Quadrilateral',
      short_label_hi: 'स्वर्णिम चतुर्भुज',
      label_tier: 1,
      tooltip_hook:
        '5,846 km highway loop linking Delhi–Mumbai–Chennai–Kolkata via NH-48, NH-16 & NH-19; directly connects major East & West Coast ports.',
      tooltip_hook_hi:
        'दिल्ली-मुंबई-चेन्नई-कोलकाता को जोड़ने वाला 5,846 किमी राजमार्ग नेटवर्क (NH-48, NH-16, NH-19)।',
    },
    quick_facts: [
      'Four Arms & New NH Numbers: Delhi–Kolkata (NH-19), Delhi–Mumbai–Bengaluru–Chennai (NH-48), Chennai–Visakhapatnam–Kolkata (NH-16).',
      'Port Connectivity: Directly integrates Mumbai, JNPT, Chennai, Ennore, Visakhapatnam, and Kolkata–Haldia ports into India’s industrial backbone.',
    ],
    quick_facts_hi: [
      'प्रमुख राजमार्ग: दिल्ली-कोलकाता (NH-19), दिल्ली-मुंबई-चेन्नई (NH-48), चेन्नई-विशाखापत्तनम-कोलकाता (NH-16)।',
    ],
  },
  {
    slug: 'north-south-corridor-nh44',
    name: 'North–South Corridor (NH-44: Srinagar–Kanyakumari)',
    name_hi: 'उत्तर-दक्षिण कॉरिडोर (NH-44: श्रीनगर-कन्याकुमारी)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Pan-India (J&K to Tamil Nadu — ~4,000 km)',
    lat: 21.15,
    lng: 79.09,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [74.8, 34.08],
        [77.21, 28.61],
        [78.57, 25.45],
        [79.09, 21.15],
        [78.49, 17.38],
        [77.59, 12.97],
        [77.54, 8.09],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Longest National Highway Spine (NH-44)',
      mineral_or_crop: 'Srinagar–Delhi–Agra–Jhansi–Nagpur–Hyderabad–Bengaluru–Madurai–Kanyakumari',
      state_or_basin: 'Intersects East–West Corridor (NH-27) at JHANSI (Uttar Pradesh)',
      short_label: 'NS Corridor (NH-44)',
      short_label_hi: 'उत्तर-दक्षिण (NH-44)',
      label_tier: 2,
      tooltip_hook:
        'India’s longest highway corridor (NH-44, Srinagar→Kanyakumari) with a Kochi spur; intersects the East–West Corridor at Jhansi.',
      tooltip_hook_hi:
        'भारत का सबसे लंबा राजमार्ग (NH-44: श्रीनगर से कन्याकुमारी); पूर्व-पश्चिम कॉरिडोर से झाँसी (UP) में मिलता है।',
    },
    quick_facts: [
      'Runs ~4,000 km via Srinagar → Jammu → Delhi → Agra → Gwalior → Jhansi → Nagpur → Hyderabad → Bengaluru → Salem → Madurai → Kanyakumari (with a spur from Salem to Kochi Port).',
      'Classic UPSC Geography Fact: North–South Corridor (NH-44) and East–West Corridor (NH-27) intersect at JHANSI (Uttar Pradesh).',
    ],
    quick_facts_hi: [
      'श्रीनगर से कन्याकुमारी (NH-44) + कोच्चि शाखा; उत्तर-दक्षिण और पूर्व-पश्चिम कॉरिडोर का मिलन बिंदु झाँसी (UP) है।',
    ],
  },
  {
    slug: 'east-west-corridor-nh27',
    name: 'East–West Corridor (NH-27: Porbandar–Silchar)',
    name_hi: 'पूर्व-पश्चिम कॉरिडोर (NH-27: पोरबंदर-सिलचर)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Gujarat to Assam (~3,300 km)',
    lat: 25.45,
    lng: 78.57,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [69.63, 21.64],
        [73.71, 24.58],
        [78.57, 25.45],
        [80.95, 26.85],
        [85.14, 25.6],
        [88.43, 26.72],
        [91.74, 26.14],
        [92.78, 24.83],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Trans-India National Highway Corridor (NH-27)',
      mineral_or_crop: 'Links Gujarat Ports (Kandla/Porbandar) to Siliguri Corridor & Barak Valley (Silchar)',
      state_or_basin: 'Porbandar → Rajkot → Udaipur → Jhansi → Lucknow → Gorakhpur → Siliguri → Guwahati → Silchar',
      short_label: 'EW Corridor (NH-27)',
      short_label_hi: 'पूर्व-पश्चिम (NH-27)',
      label_tier: 2,
      tooltip_hook:
        '3,300 km NH-27 corridor connecting Porbandar (Gujarat) to Silchar (Assam); crosses NS Corridor at Jhansi and passes through Siliguri Chicken’s Neck.',
      tooltip_hook_hi:
        'पोरबंदर (गुजरात) को सिलचर (असम) से जोड़ने वाला NH-27; झाँसी में NS कॉरिडोर से मिलता है और सिलीगुड़ी से गुजरता है।',
    },
    quick_facts: [
      'Links Gujarat’s western coast (Porbandar & Kandla feeder) through Rajasthan, MP, UP, Bihar, West Bengal (Siliguri Corridor) to Assam (Guwahati & Silchar).',
      'Intersects the North–South Corridor (NH-44) at Jhansi (UP).',
    ],
    quick_facts_hi: [
      'पोरबंदर से सिलचर तक (NH-27); कांडला फीडर से जुड़कर सिलीगुड़ी कॉरिडोर होते हुए पूर्वोत्तर को जोड़ता है।',
    ],
  },
  {
    slug: 'western-dedicated-freight-corridor-wdfc',
    name: 'Western Dedicated Freight Corridor (WDFC: Dadri–JNPT)',
    name_hi: 'वेस्टर्न डेडिकेटेड फ्रेट कॉरिडोर (WDFC: दादरी-JNPT)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'UP · Haryana · Rajasthan · Gujarat · Maharashtra (1,506 km)',
    lat: 23.5,
    lng: 73.2,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [77.55, 28.55],
        [76.62, 28.2],
        [74.63, 26.45],
        [72.57, 23.02],
        [72.83, 21.17],
        [72.95, 18.95],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'High-Speed Double-Stack Electric Freight Rail (JICA-Funded)',
      mineral_or_crop: 'Container Exports, DMIC Industrial Cargo (Links NCR directly to JNPT, Mundra, Pipavav & Kandla)',
      state_or_basin: 'Dadri (UP) → Rewari → Phulera → Palanpur → Vadodara → Vadhavan → JNPT (Mumbai)',
      short_label: 'Western DFC',
      short_label_hi: 'वेस्टर्न DFC',
      label_tier: 1,
      tooltip_hook:
        '1,506 km JICA-funded double-stack electric freight rail backbone of DMIC; directly links NCR to Mundra, Kandla, Vadhavan & JNPT ports.',
      tooltip_hook_hi:
        'JICA वित्तपोषित 1,506 किमी डबल-स्टैक मालगाड़ी कॉरिडोर (दादरी→JNPT); DMIC की रीढ़ और मुंद्रा-कांडला-वधावन-JNPT से सीधा जुड़ाव।',
    },
    quick_facts: [
      'Backbone of the Delhi–Mumbai Industrial Corridor (DMIC); funded primarily by JICA (Japan) for high-axle-load double-stack container trains.',
      'Direct Port Connectivity: Connects landlocked NCR/Haryana/Rajasthan directly to Mundra, Kandla, Pipavav, Hazira, Vadhavan, and JNPT ports.',
    ],
    quick_facts_hi: [
      'DMIC की रीढ़ (JICA द्वारा वित्तपोषित); दादरी (UP) को रेवाड़ी-पालनपुर-वडोदरा होते हुए JNPT, मुंद्रा, कांडला व वधावन पोर्ट से जोड़ता है।',
    ],
  },
  {
    slug: 'eastern-dedicated-freight-corridor-edfc',
    name: 'Eastern Dedicated Freight Corridor (EDFC: Ludhiana–Sonnagar/Dankuni)',
    name_hi: 'ईस्टर्न डेडिकेटेड फ्रेट कॉरिडोर (EDFC: लुधियाना-सोननगर/दानकुनी)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'industrial_corridors',
    category: 'industrial_corridors',
    state_or_country: 'Punjab · Haryana · UP · Bihar · Jharkhand · WB (~1,875 km)',
    lat: 25.44,
    lng: 81.85,
    zoom_level: 5,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [75.85, 30.9],
        [77.55, 28.55],
        [80.33, 26.45],
        [81.85, 25.44],
        [84.16, 24.71],
        [88.3, 22.68],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      resource_type: 'Dedicated Coal & Foodgrain Electric Freight Rail (World Bank Funded)',
      mineral_or_crop: 'Eastern Coalfields → Northern Thermal Plants; Punjab/Haryana Foodgrains → Eastern India & Kolkata/Haldia Port',
      state_or_basin: 'Sahnewal (Ludhiana) → Khurja (Links to WDFC/Dadri) → Kanpur → Prayagraj → DDU → Sonnagar → Dankuni (WB)',
      short_label: 'Eastern DFC',
      short_label_hi: 'ईस्टर्न DFC',
      label_tier: 1,
      tooltip_hook:
        'World Bank-funded freight rail linking Ludhiana (Punjab) to Sonnagar (Bihar) & Dankuni (WB); meets WDFC via the Khurja–Dadri spur.',
      tooltip_hook_hi:
        'विश्व बैंक वित्तपोषित मालगाड़ी कॉरिडोर (लुधियाना→सोननगर/दानकुनी); खुर्जा-दादरी लिंक से वेस्टर्न DFC से जुड़ता है।',
    },
    quick_facts: [
      'Ludhiana–Sonnagar (1,337 km, World Bank funded) is fully operational; Sonnagar–Dankuni (WB) extends freight directly to Kolkata–Haldia Port.',
      'UPSC Compare: WDFC = JICA funded (double-stack containers to West Coast ports); EDFC = World Bank funded (coal & foodgrains across Indo-Gangetic Plain). Both meet via Khurja–Dadri.',
    ],
    quick_facts_hi: [
      'तुलना: WDFC (JICA वित्तपोषित, कंटेनर) बनाम EDFC (विश्व बैंक वित्तपोषित, कोयला व खाद्यान्न); दोनों खुर्जा-दादरी पर जुड़ते हैं।',
    ],
  },

  // =========================================================================
  // F. OVERSEAS STRATEGIC PORTS & GLOBAL CORRIDORS (WORLD ATLAS)
  // =========================================================================
  {
    slug: 'instc-north-south-transport-corridor',
    name: 'INSTC (International North–South Transport Corridor)',
    name_hi: 'INSTC (अंतर्राष्ट्रीय उत्तर-दक्षिण परिवहन कॉरिडोर)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'India → Iran → Caspian Sea / Azerbaijan → Russia (7,200 km)',
    lat: 38.0,
    lng: 51.0,
    zoom_level: 3,
    is_free_sample: false,
    pyq_years: [2017, 2023],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [72.95, 18.95],
        [60.64, 25.29],
        [56.28, 27.18],
        [51.39, 35.69],
        [49.87, 40.41],
        [48.03, 46.35],
        [37.62, 55.75],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      continent: 'west_asia',
      resource_type: 'Multimodal Ship–Rail–Road Corridor (7,200 km)',
      mineral_or_crop: 'India–Central Asia–Russia–Europe Trade (40% Shorter, 30% Cheaper than Suez)',
      state_or_basin: 'Mumbai/JNPT → Bandar Abbas / Chabahar (Iran) → Baku / Caspian → Astrakhan → Moscow → St. Petersburg',
      short_label: 'INSTC Corridor',
      short_label_hi: 'INSTC कॉरिडोर',
      label_tier: 1,
      tooltip_hook:
        '7,200 km Ship–Rail–Road corridor initiated by India, Iran & Russia (2000) linking Mumbai to Moscow via Iran & Caspian Sea, bypassing Suez Canal & Pakistan.',
      tooltip_hook_hi:
        'भारत-ईरान-रूस (2000) द्वारा शुरू 7,200 किमी मल्टीमॉडल कॉरिडोर (मुंबई→बंदर अब्बास/चाबहार→कैस्पियन→मॉस्को); स्वेज़ नहर का विकल्प।',
    },
    quick_facts: [
      'Founding Members (2000): India, Iran, and Russia (now 13 members including Azerbaijan, Kazakhstan, Armenia, Belarus, Oman, Tajikistan, etc.).',
      '3 Branches via Iran: Western (Azerbaijan–Baku), Trans-Caspian (Bandar Anzali/Amirabad → Astrakhan), and Eastern (Turkmenistan–Kazakhstan to Russia).',
      'Bypasses Pakistan and cuts transit time by ~40% compared to the Red Sea–Suez Canal–Mediterranean sea route.',
    ],
    quick_facts_hi: [
      'संस्थापक (2000): भारत, ईरान व रूस; स्वेज़ नहर की तुलना में दूरी व समय ~40% कम करता है और पाकिस्तान को बाईपास करता है।',
    ],
  },
  {
    slug: 'imec-india-middle-east-europe-corridor',
    name: 'IMEC (India–Middle East–Europe Economic Corridor)',
    name_hi: 'IMEC (भारत-मध्य पूर्व-यूरोप आर्थिक कॉरिडोर)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'India → UAE → Saudi Arabia → Jordan → Israel → Europe',
    lat: 29.5,
    lng: 42.5,
    zoom_level: 3,
    is_free_sample: false,
    pyq_years: [],
    geojson_path: {
      type: 'LineString',
      coordinates: [
        [69.7, 22.74],
        [56.33, 25.13],
        [46.68, 24.71],
        [35.93, 31.95],
        [34.99, 32.82],
        [23.65, 37.94],
      ],
    },
    metadata: {
      feature_type: 'corridor',
      continent: 'west_asia',
      resource_type: 'Ship-to-Rail Multimodal + Clean Hydrogen & Subsea Cable Corridor (G20 2023)',
      mineral_or_crop: 'Container Transit, Clean Hydrogen Pipeline, High-Speed Optical Fiber & Power Grid',
      state_or_basin: 'Mundra / Kandla / JNPT → Fujairah / Jebel Ali (UAE) → Saudi Rail → Jordan → Haifa (Israel) → Piraeus (Greece)',
      short_label: 'IMEC Corridor',
      short_label_hi: 'IMEC कॉरिडोर',
      label_tier: 1,
      tooltip_hook:
        'Launched at New Delhi G20 (2023) under PGII; East Corridor (India→UAE sea) + North Corridor (UAE–Saudi–Jordan–Haifa rail → Piraeus/Europe sea).',
      tooltip_hook_hi:
        'नई दिल्ली G20 (2023) में घोषित शिप-टू-रेल कॉरिडोर: मुंद्रा/JNPT → फुजैरा (UAE) → सऊदी-जॉर्डन रेल → हाइफा (इज़राइल) → पीरियस (ग्रीस)।',
    },
    quick_facts: [
      'Signatories (G20 New Delhi, Sept 2023): India, USA, Saudi Arabia, UAE, France, Germany, Italy, and the European Union (under G7 PGII).',
      'Two Segments: Eastern Corridor (India West Coast ports ↔ UAE ports) and Northern Corridor (UAE → Saudi Arabia → Jordan → Haifa Port, Israel → Piraeus/Marseille, Europe).',
      'Includes rail freight, electricity cable, clean hydrogen pipeline, and high-speed data cable — bypasses Bab-el-Mandeb & Suez choke points.',
    ],
    quick_facts_hi: [
      'G20 नई दिल्ली (2023) में घोषित; इसमें रेल नेटवर्क के साथ क्लीन हाइड्रोजन पाइपलाइन, बिजली व ऑप्टिकल फाइबर केबल भी शामिल हैं।',
    ],
  },
  {
    slug: 'chabahar-shahid-beheshti-port-iran',
    name: 'Chabahar Port (Shahid Beheshti Terminal — Iran)',
    name_hi: 'चाबहार बंदरगाह (शहीद बेहेश्ती टर्मिनल — ईरान)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'Iran (Sistan–Baluchestan — Gulf of Oman)',
    lat: 25.296,
    lng: 60.604,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [2017],
    metadata: {
      feature_type: 'port',
      continent: 'west_asia',
      resource_type: 'Natural Deep-Water Oceanic Port (India-Operated 10-Yr Contract)',
      mineral_or_crop: 'India–Afghanistan–Central Asia Transit & INSTC Gateway',
      state_or_basin: 'Gulf of Oman (Outside Strait of Hormuz — 72 km West of Gwadar)',
      river_or_coast: 'Makran Coast (Gulf of Oman / Indian Ocean)',
      short_label: 'Chabahar Port',
      short_label_hi: 'चाबहार पोर्ट',
      label_tier: 1,
      tooltip_hook:
        'Iran’s ONLY oceanic port outside the Strait of Hormuz; India (IPGL) signed a 10-yr pact (2024) to operate Shahid Beheshti terminal — links to Zaranj–Delaram & INSTC.',
      tooltip_hook_hi:
        'होर्मुज जलडमरूमध्य के बाहर ईरान का एकमात्र महासागरीय बंदरगाह; भारत (IPGL) ने 2024 में 10-वर्षीय संचालन समझौता किया।',
    },
    quick_facts: [
      'Port Type: Iran’s ONLY deep-water oceanic port directly on the Gulf of Oman (outside the Strait of Hormuz chokepoint).',
      'Connectivity: Links Kandla/Mumbai (~550 nm) to Afghanistan (via India-built Zaranj–Delaram highway) and Central Asia / INSTC — completely bypassing Pakistan.',
      'UPSC Compare: Lies just ~72 km west of China-backed Gwadar Port (Pakistan).',
    ],
    quick_facts_hi: [
      'प्रकार: गल्फ ऑफ ओमान पर स्थित ईरान का एकमात्र महासागरीय बंदरगाह; कांडला/मुंबई को अफगानिस्तान (जरंज-डेलाराम) व INSTC से जोड़ता है।',
    ],
  },
  {
    slug: 'sittwe-port-myanmar-kaladan',
    name: 'Sittwe Port (Myanmar — Kaladan Sea Gateway)',
    name_hi: 'सितवे बंदरगाह (म्यांमार — कलादान समुद्री द्वार)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'Rakhine State, Myanmar',
    lat: 20.146,
    lng: 92.898,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [2017],
    metadata: {
      feature_type: 'port',
      continent: 'asia',
      resource_type: 'Estuarine Deep-Water Port (India-Funded & Operated)',
      mineral_or_crop: 'Kolkata–Mizoram Multimodal Transit & Bay of Bengal Maritime Trade',
      state_or_basin: 'Mouth of Kaladan River (Rakhine State, Myanmar)',
      river_or_coast: 'Kaladan Estuary / Bay of Bengal',
      short_label: 'Sittwe Port',
      short_label_hi: 'सितवे पोर्ट',
      label_tier: 1,
      tooltip_hook:
        'India-built & operated port at the mouth of the Kaladan River (operationalized 2023); connects Kolkata Port by sea to Paletwa & Mizoram.',
      tooltip_hook_hi:
        'कलादान नदी के मुहाने पर भारत द्वारा निर्मित व संचालित बंदरगाह (2023 से शुरू); कोलकाता को मिज़ोरम से जोड़ता है।',
    },
    quick_facts: [
      'Port Type: Estuarine port built by India at the confluence of the Kaladan, Mayu, and Lay Mro rivers in Rakhine State, Myanmar.',
      'India Ports Global Ltd (IPGL) took over operations in 2024; serves as the sea-to-river transshipment anchor of the Kaladan Multimodal Project.',
    ],
    quick_facts_hi: [
      'प्रकार: एस्टुअरी बंदरगाह (राखाइन राज्य, म्यांमार); भारत (IPGL) द्वारा संचालित और कलादान मल्टीमॉडल प्रोजेक्ट का प्रमुख केंद्र।',
    ],
  },
  {
    slug: 'duqm-port-oman-strategic',
    name: 'Port of Duqm (Oman — Indian Strategic Logistics Access)',
    name_hi: 'दुक्म बंदरगाह (ओमान — भारत की रणनीतिक नौसैनिक पहुँच)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'Oman (Arabian Sea Coast)',
    lat: 19.671,
    lng: 57.705,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'port',
      continent: 'west_asia',
      resource_type: 'Deep-Water Maritime & Naval Logistics Hub (Arabian Sea)',
      mineral_or_crop: 'Western Indian Ocean Naval Logistics, Dry-Dock Maintenance & Energy Trade',
      state_or_basin: 'SE Oman Coast (Directly Facing Arabian Sea — Outside Hormuz)',
      river_or_coast: 'Arabian Sea',
      short_label: 'Duqm Port',
      short_label_hi: 'दुक्म पोर्ट',
      label_tier: 2,
      tooltip_hook:
        'Strategic Omani deepwater port on the Arabian Sea where India has naval maintenance & logistics access, countering Gwadar & Djibouti.',
      tooltip_hook_hi:
        'ओमान का रणनीतिक डीप-वाटर बंदरगाह जहाँ भारतीय नौसेना को लॉजिस्टिक्स व रखरखाव की सुविधा प्राप्त है।',
    },
    quick_facts: [
      'Located on Oman’s southeastern Arabian Sea coast outside the Strait of Hormuz — strategically positioned between Gwadar (Pakistan) and Djibouti.',
      'India secured naval & military logistics access at Duqm (2018), strengthening Indian Ocean maritime domain awareness.',
    ],
    quick_facts_hi: [
      'होर्मुज के बाहर अरब सागर तट पर स्थित; 2018 से भारतीय नौसेना को यहाँ लॉजिस्टिक्स व रखरखाव पहुँच प्राप्त है।',
    ],
  },
  {
    slug: 'haifa-port-israel-imec',
    name: 'Haifa Port (Israel — IMEC Mediterranean Gateway)',
    name_hi: 'हाइफा बंदरगाह (इज़राइल — IMEC भूमध्यसागरीय द्वार)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'Israel (Eastern Mediterranean)',
    lat: 32.821,
    lng: 34.999,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'port',
      continent: 'west_asia',
      resource_type: 'Natural Deep-Water Mediterranean Port (Indian Consortium Operated)',
      mineral_or_crop: 'IMEC Rail-to-Sea Transshipment Hub toward Greece/Europe',
      state_or_basin: 'Haifa Bay · Eastern Mediterranean (Levant)',
      river_or_coast: 'Mediterranean Sea',
      short_label: 'Haifa Port',
      short_label_hi: 'हाइफा पोर्ट',
      label_tier: 2,
      tooltip_hook:
        'Israel’s largest port on the Mediterranean (operated by an Indian-led consortium since 2023) — crucial rail-to-sea hinge of IMEC.',
      tooltip_hook_hi:
        'भूमध्य सागर पर इज़राइल का प्रमुख बंदरगाह (भारतीय कंसोर्टियम द्वारा संचालित) — IMEC का यूरोपीय समुद्री द्वार।',
    },
    quick_facts: [
      'Natural deepwater harbour on Haifa Bay; acquired/operated by an Indian-led consortium (Adani–Gadot) in 2023.',
      'Serves as the Mediterranean rail-to-sea link of IMEC connecting Jordan/Saudi rail to Piraeus (Greece) and European ports.',
    ],
    quick_facts_hi: [
      'पूर्वी भूमध्य सागर पर स्थित प्राकृतिक डीप-वाटर बंदरगाह; IMEC के रेल खंड को यूरोपीय समुद्री मार्ग से जोड़ता है।',
    ],
  },
  {
    slug: 'gwadar-port-pakistan-cpec',
    name: 'Gwadar Port (Pakistan — CPEC Arabian Sea Terminus)',
    name_hi: 'ग्वादर बंदरगाह (पाकिस्तान — CPEC का समुद्री टर्मिनल)',
    region: 'world',
    subject_pillar: 'human_economic',
    sub_category: 'world_minerals_industry',
    category: 'world_minerals_industry',
    state_or_country: 'Balochistan, Pakistan (Arabian Sea)',
    lat: 25.115,
    lng: 62.337,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'port',
      continent: 'asia',
      resource_type: 'Natural Warm-Water Deep-Sea Port (China-Operated CPEC Node)',
      mineral_or_crop: 'China–Pakistan Economic Corridor (CPEC) Outlet from Kashgar (Xinjiang)',
      state_or_basin: 'Makran Coast · 72 km East of Chabahar',
      river_or_coast: 'Arabian Sea (Approaches to Strait of Hormuz)',
      short_label: 'Gwadar Port',
      short_label_hi: 'ग्वादर पोर्ट',
      label_tier: 2,
      tooltip_hook:
        'Warm-water deep-sea port in Balochistan operated by China (CPEC terminus from Kashgar); sits just 72 km east of India-backed Chabahar.',
      tooltip_hook_hi:
        'बलूचिस्तान में चीन द्वारा संचालित CPEC का समुद्री टर्मिनल; चाबहार बंदरगाह से मात्र 72 किमी पूर्व में स्थित।',
    },
    quick_facts: [
      'Southern maritime terminus of the China–Pakistan Economic Corridor (CPEC) linking Kashgar (Xinjiang) to the Arabian Sea via Gilgit-Baltistan.',
      'UPSC Map Order (West → East along Gulf of Oman / Arabian Sea): Chabahar (Iran) → Gwadar (Pakistan) → Karachi → Mundra → Kandla.',
    ],
    quick_facts_hi: [
      'CPEC का दक्षिणी समुद्री टर्मिनल; पश्चिम→पूर्व क्रम: चाबहार (ईरान) → ग्वादर (पाकिस्तान) → कराची → मुंद्रा → कांडला।',
    ],
  },

  // =========================================================================
  // G. CRITICAL MINERALS & HUMAN GEOGRAPHY GAPS (INDIA)
  // =========================================================================
  {
    slug: 'sukinda-valley-chromite-odisha',
    name: 'Sukinda Valley Chromite Belt (Odisha — >95% India)',
    name_hi: 'सुकिंदा घाटी क्रोमाइट पट्टी (ओडिशा — भारत का >95%)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'minerals_belts',
    category: 'minerals_belts',
    state_or_country: 'Odisha (Jajpur District)',
    lat: 21.02,
    lng: 85.78,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2015, 2022],
    metadata: {
      feature_type: 'mineral',
      resource_type: 'Critical / Ferrous Alloy Mineral (Chromite & Nickel)',
      mineral_or_crop: 'Chromite (>95% of India’s Reserves) & Lateritic Nickel',
      state_or_basin: 'Jajpur, Odisha · Linked to Kalinganagar Steel & Paradip Port (NW-5)',
      short_label: 'Sukinda (Chromite)',
      short_label_hi: 'सुकिंदा (क्रोमाइट)',
      label_tier: 1,
      tooltip_hook:
        'Holds >95% of India’s chromite reserves (essential for stainless steel); also flagged for hexavalent chromium groundwater pollution.',
      tooltip_hook_hi:
        'भारत के >95% क्रोमाइट भंडार यहीं (जाजपुर, ओडिशा); स्टेनलेस स्टील निर्माण व पारादीप पोर्ट से जुड़ा।',
    },
    quick_facts: [
      'Accounts for over 95% of India’s total chromite reserves and major nickel resources in Odisha’s Jajpur district.',
      'Port & Industry Link: Supplies Kalinganagar stainless-steel cluster and exports via Paradip & Dhamra ports.',
      'Environment Trap: Frequently linked with Hexavalent Chromium (Cr-VI) contamination in the Brahmani River basin.',
    ],
    quick_facts_hi: [
      'भारत के >95% क्रोमाइट भंडार यहीं हैं; कलिंगनगर इस्पात उद्योग व पारादीप बंदरगाह से जुड़ा और हेक्सावेलेंट क्रोमियम प्रदूषण हेतु चर्चित।',
    ],
  },
  {
    slug: 'kerala-odisha-monazite-thorium-ree-belt',
    name: 'Chavara–Manavalakurichi–Chatrapur Monazite & REE Sands',
    name_hi: 'चावरा-मनावलकुरिची-छत्रपुर मोनाज़ाइट व दुर्लभ मृदा (REE) तटीय रेत',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'minerals_belts',
    category: 'minerals_belts',
    state_or_country: 'Kerala · Tamil Nadu · Odisha · Andhra Coast',
    lat: 8.99,
    lng: 76.53,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [2022],
    metadata: {
      feature_type: 'mineral',
      resource_type: 'Atomic & Critical Mineral (Thorium + Rare Earths + Ilmenite)',
      mineral_or_crop: 'Monazite (Thorium-232, Light Rare Earth Elements), Ilmenite, Rutile & Zircon',
      state_or_basin: 'Chavara (Kerala) · Manavalakurichi (TN) · Chatrapur/OSCOM (Odisha)',
      river_or_coast: 'Beach Placer Sands (Processed by IREL under Dept. of Atomic Energy)',
      short_label: 'Monazite / Thorium Belt',
      short_label_hi: 'मोनाज़ाइट / थोरियम पट्टी',
      label_tier: 1,
      tooltip_hook:
        'India’s coastal beach-placer monazite sands hold ~25% of world Thorium & key Light REEs; UPSC 2022 PYQ: ONLY public sector (IREL) can process/export monazite.',
      tooltip_hook_hi:
        'केरल, तमिलनाडु व ओडिशा की तटीय मोनाज़ाइट रेत में थोरियम व REE; UPSC 2022 PYQ: केवल सरकारी उपक्रम (IREL) इसे प्रोसेस कर सकता है।',
    },
    quick_facts: [
      'UPSC 2022 PYQ Direct Hit: Monazite is a prescribed atomic mineral containing Thorium and Rare Earths; occurs across Kerala, TN, Odisha, AP & WB coasts (NOT solely Kerala!).',
      'Private bodies CANNOT process or export monazite — exclusively handled by IREL (India) Limited under the Department of Atomic Energy.',
      'Feeds India’s Stage-3 Thorium nuclear fuel cycle (PFBR at Kalpakkam).',
    ],
    quick_facts_hi: [
      'UPSC 2022 PYQ: मोनाज़ाइट में थोरियम व दुर्लभ मृदा (REE) होते हैं; यह केवल केरल में नहीं बल्कि तमिलनाडु, आंध्र व ओडिशा के तटों पर भी मिलता है।',
      'केवल सरकारी कंपनी IREL (परमाणु ऊर्जा विभाग) ही इसका प्रसंस्करण कर सकती है।',
    ],
  },
  {
    slug: 'koderma-gaya-hazaribagh-mica-belt',
    name: 'Koderma–Gaya–Hazaribagh Mica Belt (Jharkhand–Bihar)',
    name_hi: 'कोडरमा-गया-हजारीबाग अभ्रक (Mica) पट्टी',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'minerals_belts',
    category: 'minerals_belts',
    state_or_country: 'Jharkhand & Bihar (Chota Nagpur Edge)',
    lat: 24.47,
    lng: 85.59,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mineral',
      resource_type: 'Non-Metallic Insulator Mineral (Ruby Muscovite Mica)',
      mineral_or_crop: 'High-Grade Sheet Mica (Electrical & Electronics Insulation)',
      state_or_basin: 'Koderma–Hazaribagh (Jharkhand) · Gaya (Bihar) · Plus Nellore (AP) & Bhilwara (RJ)',
      short_label: 'Koderma (Mica)',
      short_label_hi: 'कोडरमा (अभ्रक)',
      label_tier: 2,
      tooltip_hook:
        'Historic “Mica Capital of India” yielding high-grade ruby mica; Andhra Pradesh (Nellore) currently leads India in mica production.',
      tooltip_hook_hi:
        'भारत की ऐतिहासिक अभ्रक (Mica) पट्टी; वर्तमान में आंध्र प्रदेश (नेल्लोर) उत्पादन में अग्रणी है।',
    },
    quick_facts: [
      'Famous for superior-grade ruby muscovite sheet mica used in electrical/electronics insulation.',
      'UPSC Production Trap: While Koderma–Hazaribagh is the classic historic belt, ANDHRA PRADESH (Nellore) accounts for the largest share of India’s current mica output (followed by Rajasthan).',
    ],
    quick_facts_hi: [
      'उच्च श्रेणी के रूबी अभ्रक हेतु प्रसिद्ध; वर्तमान उत्पादन में आंध्र प्रदेश (नेल्लोर) प्रथम स्थान पर है।',
    ],
  },
  {
    slug: 'korba-mandya-lithium-blocks',
    name: 'Korba (Chhattisgarh) & Mandya (Karnataka) Lithium Blocks',
    name_hi: 'कोरबा (छत्तीसगढ़) व मांड्या (कर्नाटक) लिथियम ब्लॉक',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'minerals_belts',
    category: 'minerals_belts',
    state_or_country: 'Chhattisgarh (Katghora) & Karnataka (Marlagalla)',
    lat: 22.35,
    lng: 82.7,
    zoom_level: 6,
    is_free_sample: false,
    pyq_years: [],
    metadata: {
      feature_type: 'mineral',
      resource_type: 'Critical Battery Mineral (Hard-Rock Pegmatite Lithium)',
      mineral_or_crop: 'Lithium (EV Batteries & Energy Storage — India’s 1st Auctioned Block)',
      state_or_basin: 'Katghora, Korba (Chhattisgarh) · Marlagalla, Mandya (Karnataka)',
      short_label: 'Korba–Mandya (Lithium)',
      short_label_hi: 'कोरबा-मांड्या (लिथियम)',
      label_tier: 2,
      tooltip_hook:
        'Katghora (Korba, Chhattisgarh) became India’s FIRST successfully auctioned Lithium block (2024); complements Reasi (J&K) & Mandya (Karnataka) finds.',
      tooltip_hook_hi:
        'कटघोरा (कोरबा, छत्तीसगढ़) भारत का पहला नीलाम हुआ लिथियम ब्लॉक (2024); रियासी (J&K) व मांड्या के साथ क्रिटिकल मिनरल मिशन का आधार।',
    },
    quick_facts: [
      'Katghora block in Korba (Chhattisgarh) became India’s FIRST lithium block successfully auctioned under the 2023 MMDR Amendment (Critical Minerals Mission).',
      'Mandya (Marlagalla, Karnataka) hosts igneous pegmatite lithium identified by AMD, distinct from Reasi’s (J&K) bauxitic clay lithium.',
    ],
    quick_facts_hi: [
      'कटघोरा (कोरबा) भारत का पहला सफलतापूर्वक नीलाम लिथियम ब्लॉक है; मांड्या (कर्नाटक) में पेग्माटाइट लिथियम मिला है।',
    ],
  },
  {
    slug: 'makum-margherita-tertiary-coalfield-assam',
    name: 'Makum–Margherita Tertiary Coalfield (Assam)',
    name_hi: 'माकुम-मार्घेरिटा तृतीयक (Tertiary) कोयला क्षेत्र (असम)',
    region: 'india',
    subject_pillar: 'human_economic',
    sub_category: 'minerals_belts',
    category: 'minerals_belts',
    state_or_country: 'Upper Assam (Tinsukia — Patkai Foothills)',
    lat: 27.28,
    lng: 95.67,
    zoom_level: 7,
    is_free_sample: false,
    pyq_years: [2020],
    metadata: {
      feature_type: 'mineral',
      resource_type: 'Tertiary Coal (Oligocene — High Sulphur, Low Ash)',
      mineral_or_crop: 'Tertiary Coal (Contrast with Gondwana Bituminous Coal of Damodar/Mahanadi)',
      state_or_basin: 'Upper Assam (Makum, Nazira, Jaipur) & Meghalaya/Arunachal',
      short_label: 'Makum (Tertiary Coal)',
      short_label_hi: 'माकुम (तृतीयक कोयला)',
      label_tier: 2,
      tooltip_hook:
        'Key UPSC Coal Trap: India’s ~98% coal is Gondwana (low sulphur, high ash), while NE India’s Makum/Assam coal is TERTIARY (younger, HIGH sulphur, low ash).',
      tooltip_hook_hi:
        'UPSC कोयला ट्रैप: गोंडवाना कोयले (कम सल्फर, अधिक राख) के विपरीत असम का माकुम तृतीयक कोयला अधिक सल्फर व कम राख वाला होता है।',
    },
    quick_facts: [
      'Geological Contrast (UPSC Favourite): Gondwana Coal (~98% of India — Damodar, Son, Mahanadi, Godavari valleys) is ~250 Ma old, high-ash, low-sulphur; Tertiary Coal (~2% — Assam, Meghalaya, Arunachal, J&K) is ~15–60 Ma old, low-ash, HIGH-sulphur.',
      'Makum (Tinsukia, Upper Assam) is the most developed Tertiary coalfield in Northeast India.',
    ],
    quick_facts_hi: [
      'गोंडवाना कोयला (~98%): कम सल्फर, अधिक राख; तृतीयक कोयला (~2%, माकुम-असम/मेघालय): अधिक सल्फर, कम राख।',
    ],
  },
];

function readJson(filePath: string): MappingSeedFile {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as MappingSeedFile;
}

function writeJson(filePath: string, data: MappingSeedFile): void {
  MappingSeedFileSchema.parse(data);
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}

function main() {
  const existingFiles = fs
    .readdirSync(MAPPING_DIR)
    .filter((f) => f.endsWith('-mapping.json') && f !== NEW_PACK_FILENAME)
    .sort();

  let mountainTypesUpdated = 0;
  let portsEnriched = 0;
  const globalSlugs = new Set<string>();

  // Step 1 & 2: Backfill mountain_type & enrich existing 13 Major Ports
  for (const filename of existingFiles) {
    const filePath = path.join(MAPPING_DIR, filename);
    const data = readJson(filePath);
    let dirty = false;

    for (const loc of data.locations) {
      globalSlugs.add(loc.slug);

      // Backfill missing mountain_type
      const mtype = MOUNTAIN_TYPE_BACKFILL[loc.slug];
      if (mtype) {
        loc.metadata = loc.metadata ?? {};
        const current = (loc.metadata as Record<string, unknown>).mountain_type;
        if (!current) {
          (loc.metadata as Record<string, unknown>).mountain_type = mtype;
          const typePrefix = `Geological Type: ${mtype}.`;
          if (
            !loc.quick_facts.some((f) =>
              f.toLowerCase().startsWith('geological type:')
            )
          ) {
            loc.quick_facts = [typePrefix, ...loc.quick_facts];
          }
          mountainTypesUpdated++;
          dirty = true;
        }
      }

      // Enrich existing Major Indian Ports with Port Type, Hinterland & Connectivity
      const portPatch = PORT_ENRICHMENT[loc.slug];
      if (portPatch) {
        loc.metadata = loc.metadata ?? {};
        loc.metadata.resource_type = portPatch.resource_type;
        loc.metadata.mineral_or_crop = portPatch.mineral_or_crop;
        loc.metadata.strategic_importance = portPatch.strategic_importance;

        if (
          !loc.quick_facts.some((f) =>
            f.startsWith('Connectivity & Hinterland:')
          )
        ) {
          loc.quick_facts.push(portPatch.connectivity_fact);
        }
        if (Array.isArray(loc.quick_facts_hi)) {
          if (
            !loc.quick_facts_hi.some((f) =>
              f.startsWith('कनेक्टिविटी व पृष्ठप्रदेश:')
            )
          ) {
            loc.quick_facts_hi.push(portPatch.connectivity_fact_hi);
          }
        }
        portsEnriched++;
        dirty = true;
      }
    }

    if (dirty) {
      writeJson(filePath, data);
      console.log(`Updated ${filename}`);
    }
  }

  // Step 3: Filter out any slug that might already exist in another pack, then write new pack
  const freshLocations: MapLocationSeed[] = [];
  const skippedSlugs: string[] = [];

  for (const loc of NEW_UPSC_LOCATIONS) {
    if (globalSlugs.has(loc.slug)) {
      skippedSlugs.push(loc.slug);
      continue;
    }
    globalSlugs.add(loc.slug);
    freshLocations.push(loc);
  }

  const newPack: MappingSeedFile = {
    version: 4,
    region: 'mixed',
    pillar: 'mixed',
    locations: freshLocations,
    questions: [],
  };

  const newPackPath = path.join(MAPPING_DIR, NEW_PACK_FILENAME);
  writeJson(newPackPath, newPack);

  console.log('\n=== UPSC MAPPING UPGRADE COMPLETE ===');
  console.log(`Existing mountains tagged with geological type : ${mountainTypesUpdated}`);
  console.log(`Existing major ports enriched (hinterland/links): ${portsEnriched}`);
  console.log(`New UPSC locations added in ${NEW_PACK_FILENAME} : ${freshLocations.length}`);
  if (skippedSlugs.length > 0) {
    console.log(`Skipped already-existing slugs: ${skippedSlugs.join(', ')}`);
  }
}

main();
