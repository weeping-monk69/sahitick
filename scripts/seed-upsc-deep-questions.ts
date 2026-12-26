import fs from 'node:fs';
import path from 'node:path';
import {
  MappingSeedFileSchema,
  type MappingQuestionSeed,
  type MappingSeedFile,
} from '../lib/seedSchemas';

const TARGET_PACK = path.resolve(
  process.cwd(),
  'data',
  'seeds',
  'mapping',
  'upsc-deep-mountains-ports-corridors-mapping.json'
);

const QUESTIONS: MappingQuestionSeed[] = [
  // =========================================================================
  // 1–4: NEPAL & GREAT HIMALAYAS (W -> E SPINE, GORGES & HYDROLOGICAL HUBS)
  // =========================================================================
  {
    slug: 'map-deep-q01-nepal-himalaya-w-to-e-8000ers',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'standard',
    topic: 'Himalayan 8,000m Peaks Sequence',
    concept_cluster: 'West-to-East Ordering of Nepal & Tibet 8,000m Peaks',
    selection_tier: 'MUST_DO',
    peer_accuracy: 42,
    signal_tags: ['HIMALAYAS_SEQUENCE', 'WEST_TO_EAST'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Arrange the following 8,000-metre Himalayan peaks in their correct sequence from West to East:\n1. Manaslu\n2. Dhaulagiri I\n3. Makalu\n4. Annapurna I\n5. Cho Oyu\n\nSelect the correct answer using the code given below:',
    question_text_hi:
      'निम्नलिखित 8,000-मीटर हिमालयी चोटियों को पश्चिम से पूर्व (West to East) के सही क्रम में व्यवस्थित कीजिए:\n1. मनास्लू\n2. धौलागिरि-I\n3. मकालू\n4. अन्नपूर्णा-I\n5. चो ओयू\n\nनीचे दिए गए कूट का प्रयोग कर सही उत्तर चुनिए:',
    statements: [],
    statements_hi: [],
    options: [
      { key: 'A', text: '4 - 2 - 1 - 5 - 3' },
      { key: 'B', text: '2 - 4 - 1 - 5 - 3' },
      { key: 'C', text: '2 - 1 - 4 - 3 - 5' },
      { key: 'D', text: '4 - 1 - 2 - 5 - 3' },
    ],
    options_hi: [
      { key: 'A', text: '4 - 2 - 1 - 5 - 3' },
      { key: 'B', text: '2 - 4 - 1 - 5 - 3' },
      { key: 'C', text: '2 - 1 - 4 - 3 - 5' },
      { key: 'D', text: '4 - 1 - 2 - 5 - 3' },
    ],
    correct_option: 'B',
    trap_keywords: ['Dhaulagiri vs Annapurna order', 'Cho Oyu vs Makalu'],
    trap_keywords_hi: ['धौलागिरि बनाम अन्नपूर्णा क्रम', 'चो ओयू बनाम मकालू'],
    explanation:
      'The West-to-East sequence across Central/Nepal Himalayas is Dhaulagiri I (83.48°E) → Annapurna I (83.82°E) → Manaslu (84.56°E) → Cho Oyu (86.66°E) → Everest/Lhotse → Makalu (87.09°E) → Kanchenjunga.',
    explanation_hi:
      'मध्य/नेपाल हिमालय का पश्चिम से पूर्व सही क्रम है: धौलागिरि-I → अन्नपूर्णा-I → मनास्लू → चो ओयू → एवरेस्ट/ल्होत्से → मकालू → कंचनजंगा।',
    step_by_step_logic: [
      'Dhaulagiri I sits immediately WEST of Annapurna I across the Kali Gandaki Gorge -> starts with 2 - 4.',
      'Manaslu lies east of Annapurna -> 2 - 4 - 1.',
      'Cho Oyu lies ~20 km west of Everest, while Makalu lies SE of Everest -> ends with 5 - 3.',
    ],
    step_by_step_logic_hi: [
      'धौलागिरि, काली गंडकी महाखड्ड के पश्चिम में व अन्नपूर्णा पूर्व में है -> 2 - 4 से शुरुआत।',
      'मनास्लू अन्नपूर्णा के पूर्व में है और चो ओयू एवरेस्ट के पश्चिम जबकि मकालू पूर्व में है -> विकल्प B।',
    ],
    location_slugs: [
      'dhaulagiri-peak-nepal',
      'annapurna-peak-nepal',
      'manaslu-peak-nepal',
      'cho-oyu-shishapangma-tibet-nepal',
      'makalu-peak-nepal-tibet',
    ],
  },
  {
    slug: 'map-deep-q02-kali-gandaki-shishapangma-unclimbed',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Nepal & Eastern Himalayan Peaks',
    concept_cluster: 'Kali Gandaki Gorge, Shishapangma & Gangkhar Puensum',
    selection_tier: 'MUST_DO',
    peer_accuracy: 48,
    signal_tags: ['COUNTRY_TRAP', 'HIMALAYAN_PEAKS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding major Himalayan peaks:\n1. The Kali Gandaki River carves one of the world’s deepest gorges between Dhaulagiri I and Annapurna I.\n2. Both Dhaulagiri I and Annapurna I are located wholly within Uttarakhand in India.\n3. Shishapangma is the only 8,000-metre peak located wholly inside Tibet, while Gangkhar Puensum in Bhutan is the world’s highest unclimbed mountain.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'प्रमुख हिमालयी चोटियों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. काली गंडकी नदी धौलागिरि-I और अन्नपूर्णा-I के बीच विश्व की सबसे गहरी घाटियों में से एक बनाती है।\n2. धौलागिरि-I और अन्नपूर्णा-I दोनों पूरी तरह भारत के उत्तराखंड राज्य में स्थित हैं।\n3. शीशापंगमा एकमात्र 8,000-मीटर चोटी है जो पूरी तरह तिब्बत में स्थित है, जबकि भूटान का गंगखर पुएनसुम विश्व का सबसे ऊँचा अजेय (Unclimbed) पर्वत है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Kali Gandaki carves a deep gorge between Dhaulagiri I and Annapurna I.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Dhaulagiri I and Annapurna I lie wholly inside Uttarakhand, India.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'Shishapangma is wholly inside Tibet, and Gangkhar Puensum (Bhutan) is the highest unclimbed peak.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'काली गंडकी धौलागिरि-I और अन्नपूर्णा-I के बीच गहरा महाखड्ड बनाती है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'धौलागिरि-I और अन्नपूर्णा-I पूरी तरह उत्तराखंड (भारत) में स्थित हैं।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'शीशापंगमा पूरी तरह तिब्बत में है और गंगखर पुएनसुम (भूटान) विश्व का सबसे ऊँचा अनक्लाइम्ब्ड शिखर है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'C',
    trap_keywords: ['wholly within Uttarakhand', 'Nepal vs India peak trap'],
    trap_keywords_hi: ['पूरी तरह उत्तराखंड', 'नेपाल बनाम भारत ट्रैप'],
    explanation:
      'Statements 1 and 3 are correct. Statement 2 is a classic UPSC trap: both Dhaulagiri I (8,167 m) and Annapurna I (8,091 m) lie wholly inside NEPAL, not Uttarakhand.',
    explanation_hi:
      'कथन 1 और 3 सही हैं। कथन 2 गलत है क्योंकि धौलागिरि-I और अन्नपूर्णा-I दोनों पूरी तरह नेपाल में स्थित हैं, उत्तराखंड में नहीं।',
    step_by_step_logic: [
      'Kali Gandaki flows directly between Dhaulagiri (W) and Annapurna (E) -> Statement 1 is True.',
      'Dhaulagiri and Annapurna are in Nepal (India’s wholly-within peak is Nanda Devi) -> Statement 2 is False.',
      'Shishapangma is wholly inside Tibet, and Bhutan bans climbing above 6,000 m leaving Gangkhar Puensum unclimbed -> Statement 3 is True.',
    ],
    step_by_step_logic_hi: [
      'कथन 2 गलत है (धौलागिरि व अन्नपूर्णा नेपाल में हैं); कथन 1 और 3 सही हैं -> विकल्प C।',
    ],
    location_slugs: [
      'dhaulagiri-peak-nepal',
      'annapurna-peak-nepal',
      'cho-oyu-shishapangma-tibet-nepal',
      'lhotse-peak-nepal-tibet',
      'gangkhar-puensum-bhutan',
    ],
  },
  {
    slug: 'map-deep-q03-nanga-parbat-lesser-himalaya-kailash',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Himalayan Structure & Ranges',
    concept_cluster: 'Syntaxial Bend, Lesser Himalayas W→E & Kailash Range',
    selection_tier: 'MUST_DO',
    peer_accuracy: 52,
    signal_tags: ['SYNTAXIAL_BEND', 'LESSER_HIMALAYAS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements about Himalayan mountain architecture:\n1. Nanga Parbat marks the Western Syntaxial Bend of the Greater Himalayas, around which the Indus River carves the deep Bunji Gorge.\n2. The Nag Tibba–Mussoorie Range in Uttarakhand and the Mahabharat Lekh in Nepal are eastward continuations of the Lesser (Middle) Himalayas.\n3. The Kailash Range in western Tibet is an offshoot of the Ladakh Range situated near the source region of the Indus, Sutlej, Brahmaputra, and Karnali (Ghaghara) rivers.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'हिमालयी पर्वत संरचना के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. नंगा पर्वत वृहद हिमालय के पश्चिमी अक्षसंघीय मोड़ (Syntaxial Bend) को चिह्नित करता है, जिसके पास सिंधु नदी गहरा बुंजी महाखड्ड बनाती है।\n2. उत्तराखंड की नाग टिब्बा-मसूरी श्रेणी और नेपाल की महाभारत श्रेणी लघु (मध्य) हिमालय के पूर्वी विस्तार हैं।\n3. पश्चिमी तिब्बत की कैलाश श्रेणी लद्दाख श्रेणी का विस्तार है जो सिंधु, सतलज, ब्रह्मपुत्र और करनाली (घाघरा) नदियों के उद्गम क्षेत्र के निकट स्थित है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Nanga Parbat marks the Western Syntaxial Bend beside the Indus Bunji Gorge.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Nag Tibba–Mussoorie (UK) and Mahabharat Lekh (Nepal) belong to the Lesser Himalayas.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Kailash Range is an eastern offshoot of Ladakh Range near the sources of Indus, Sutlej, Brahmaputra & Ghaghara.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'नंगा पर्वत पश्चिमी अक्षसंघीय मोड़ है जहाँ सिंधु नदी बुंजी महाखड्ड बनाती है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'नाग टिब्बा-मसूरी व महाभारत श्रेणी लघु हिमालय का भाग हैं।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'कैलाश श्रेणी लद्दाख श्रेणी की शाखा है व चार प्रमुख नदियों के उद्गम के निकट है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'D',
    trap_keywords: ['Western Syntaxial Bend', 'Mahabharat Range Lesser Himalaya'],
    trap_keywords_hi: ['पश्चिमी अक्षसंघीय मोड़', 'महाभारत श्रेणी लघु हिमालय'],
    explanation:
      'All three statements are correct. Greater Himalayas stretch from Nanga Parbat (W) to Namcha Barwa (E); Lesser Himalayas run Pir Panjal → Dhauladhar → Nag Tibba → Mahabharat Range; Kailash Range is the Tibetan continuation of Ladakh Range.',
    explanation_hi:
      'तीनों कथन सही हैं। वृहद हिमालय पश्चिम में नंगा पर्वत से पूर्व में नामचा बरवा तक है; लघु हिमालय का क्रम पीर पंजाल → धौलाधार → नाग टिब्बा → महाभारत श्रेणी है; कैलाश श्रेणी लद्दाख श्रेणी का विस्तार है।',
    step_by_step_logic: [
      'Nanga Parbat = Western Syntaxial Bend (Indus), Namcha Barwa = Eastern Syntaxial Bend (Brahmaputra) -> True.',
      'Lesser Himalayas W→E: Pir Panjal → Dhauladhar → Nag Tibba/Mussoorie → Mahabharat Lekh -> True.',
      'Kailash–Mansarovar–Rakshastal feeds Indus, Sutlej, Yarlung Tsangpo, and Karnali -> True.',
    ],
    step_by_step_logic_hi: ['तीनों कथन पूर्णतः सही हैं -> विकल्प D।'],
    location_slugs: [
      'nanga-parbat-western-syntaxial-bend',
      'nag-tibba-mussoorie-range-uttarakhand',
      'mahabharat-range-nepal-lesser-himalaya',
      'mount-kailash-range-tibet',
    ],
  },
  {
    slug: 'map-deep-q04-bandarpoonch-nunkun-kumaon-peaks',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Western & Central Indian Himalayan Peaks',
    concept_cluster: 'Bandarpoonch (Yamuna), Nun–Kun (Suru) & Trishul–Panchachuli',
    selection_tier: 'FIFTY_FIFTY',
    peer_accuracy: 49,
    signal_tags: ['GLACIER_RIVER_LINK', 'UTTARAKHAND_PEAKS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding Indian Himalayan peaks:\n1. The Yamunotri Glacier, source of the Yamuna River, lies on the western flank of the Bandarpoonch massif in Uttarakhand.\n2. The Nun–Kun twin massif rising above the Suru Valley is the highest Himalayan peak on the Indian side of the LoC in Ladakh.\n3. The Trishul and Panchachuli peaks are located in the Sikkim Himalayas.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारतीय हिमालयी चोटियों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. यमुना नदी का उद्गम यमुनोत्री हिमनद उत्तराखंड में बंदरपूँछ पर्वत के पश्चिमी ढलान पर स्थित है।\n2. सुरू घाटी के ऊपर स्थित नून-कुन पर्वत लद्दाख में नियंत्रण रेखा के भारतीय हिस्से की सबसे ऊँची हिमालयी चोटी है।\n3. त्रिशूल और पंचाचूली चोटियाँ सिक्किम हिमालय में स्थित हैं।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Yamunotri Glacier (Yamuna source) lies on the western slopes of Bandarpoonch.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Nun–Kun massif overlooks the Suru Valley in Ladakh/Zanskar.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Trishul and Panchachuli are located in Sikkim Himalayas.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'यमुनोत्री हिमनद बंदरपूँछ के पश्चिमी ढलान पर स्थित है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'नून-कुन पर्वत लद्दाख में सुरू घाटी के ऊपर स्थित है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'त्रिशूल और पंचाचूली सिक्किम हिमालय में स्थित हैं।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['Sikkim Himalayas', 'Kumaon vs Sikkim trap'],
    trap_keywords_hi: ['सिक्किम हिमालय', 'कुमाऊँ बनाम सिक्किम ट्रैप'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 is incorrect: both Trishul (7,120 m) and Panchachuli (6,904 m) lie in the KUMAON Himalayas of Uttarakhand, not Sikkim.',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 गलत है क्योंकि त्रिशूल और पंचाचूली दोनों उत्तराखंड के कुमाऊँ हिमालय में स्थित हैं, सिक्किम में नहीं।',
    step_by_step_logic: [
      'Bandarpoonch feeds Yamuna (via Yamunotri) & Tons -> Statement 1 is True.',
      'Nun (7,135 m) & Kun (7,077 m) rise above Suru Valley in Ladakh -> Statement 2 is True.',
      'Trishul & Panchachuli are in Kumaon, Uttarakhand -> Statement 3 is False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'त्रिशूल व पंचाचूली उत्तराखंड (कुमाऊँ) में हैं -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'bandarpoonch-peak-uttarakhand',
      'nun-kun-massif-zanskar',
      'trishul-panchachuli-peaks-uttarakhand',
    ],
  },

  // =========================================================================
  // 5–8: GEOLOGICAL TYPES (FOLD vs BLOCK vs RESIDUAL vs VOLCANIC)
  // =========================================================================
  {
    slug: 'map-deep-q05-block-vs-volcanic-world-pairs',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'World Mountain Classification',
    concept_cluster: 'Block Mountains (Horsts) vs Volcanic Mountains Trap',
    selection_tier: 'MUST_DO',
    peer_accuracy: 38,
    signal_tags: ['HOW_MANY_PAIRS', 'GEOLOGICAL_TYPE_TRAP'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following pairs of World Mountains and their Geological Type:\n1. Ruwenzori Mountains (Uganda–DRC) — Volcanic Mountain\n2. Harz Mountains (Germany) — Block Mountain (Horst)\n3. Salt Range (Pakistan) — Block / Thrust-Fault Mountain\n4. Mount Chimborazo (Ecuador) — Old Fold / Residual Mountain\n\nHow many of the above pairs are correctly matched?',
    question_text_hi:
      'विश्व के पर्वतों और उनके भूवैज्ञानिक प्रकार के निम्नलिखित युग्मों पर विचार कीजिए:\n1. रुवेनज़ोरी पर्वत (युगांडा-डीआरसी) — ज्वालामुखी पर्वत\n2. हार्ज़ पर्वत (जर्मनी) — ब्लॉक पर्वत (Horst)\n3. सॉल्ट रेंज (पाकिस्तान) — ब्लॉक / भ्रंश पर्वत\n4. माउंट चिम्बोराज़ो (इक्वाडोर) — प्राचीन वलित / अवशिष्ट पर्वत\n\nउपर्युक्त में से कितने युग्म सही सुमेलित हैं?',
    statements: [
      { id: '1', text: 'Ruwenzori Mountains — Volcanic Mountain', is_correct: false },
      { id: '2', text: 'Harz Mountains — Block Mountain (Horst)', is_correct: true },
      { id: '3', text: 'Salt Range — Block / Thrust-Fault Mountain', is_correct: true },
      { id: '4', text: 'Mount Chimborazo — Old Fold / Residual Mountain', is_correct: false },
    ],
    statements_hi: [
      { id: '1', text: 'रुवेनज़ोरी पर्वत — ज्वालामुखी पर्वत', is_correct: false },
      { id: '2', text: 'हार्ज़ पर्वत — ब्लॉक पर्वत (Horst)', is_correct: true },
      { id: '3', text: 'सॉल्ट रेंज — ब्लॉक / भ्रंश पर्वत', is_correct: true },
      { id: '4', text: 'माउंट चिम्बोराज़ो — प्राचीन वलित / अवशिष्ट पर्वत', is_correct: false },
    ],
    options: [
      { key: 'A', text: 'Only one pair' },
      { key: 'B', text: 'Only two pairs' },
      { key: 'C', text: 'Only three pairs' },
      { key: 'D', text: 'All four pairs' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक युग्म' },
      { key: 'B', text: 'केवल दो युग्म' },
      { key: 'C', text: 'केवल तीन युग्म' },
      { key: 'D', text: 'सभी चार युग्म' },
    ],
    correct_option: 'B',
    trap_keywords: ['Ruwenzori non-volcanic block', 'Chimborazo stratovolcano'],
    trap_keywords_hi: ['रुवेनज़ोरी गैर-ज्वालामुखीय ब्लॉक', 'चिम्बोराज़ो ज्वालामुखी'],
    explanation:
      'Only pairs 2 and 3 are correctly matched! Pair 1 is a classic trap: unlike volcanic Kilimanjaro and Mt. Kenya, Ruwenzori is a NON-VOLCANIC crystalline Block Mountain (Horst) in the Albertine Rift. Pair 4 is wrong because Mount Chimborazo is an inactive Andean Stratovolcano (and the farthest point from Earth’s center).',
    explanation_hi:
      'केवल युग्म 2 और 3 सही हैं! रुवेनज़ोरी एक गैर-ज्वालामुखीय ब्लॉक पर्वत (Horst) है, और चिम्बोराज़ो एंडीज का एक निष्क्रिय स्ट्रैटोवोल्केनो (ज्वालामुखी) है।',
    step_by_step_logic: [
      'Ruwenzori = Non-volcanic Block/Horst (not volcanic) -> Pair 1 False.',
      'Harz (Germany) = Textbook European Block Mountain alongside Vosges & Black Forest -> Pair 2 True.',
      'Salt Range (Pakistan) = NCERT Block/Thrust-Fault Mountain -> Pair 3 True.',
      'Chimborazo = Inactive Stratovolcano in Ecuador -> Pair 4 False -> Only two pairs (B).',
    ],
    step_by_step_logic_hi: [
      'युग्म 2 (हार्ज़) और 3 (सॉल्ट रेंज) सही हैं; रुवेनज़ोरी ब्लॉक पर्वत है व चिम्बोराज़ो ज्वालामुखी -> विकल्प B।',
    ],
    location_slugs: [
      'ruwenzori-mountains-block-africa',
      'harz-mountains-block-germany',
      'salt-range-block-pakistan',
      'mount-chimborazo-volcano-ecuador',
    ],
  },
  {
    slug: 'map-deep-q06-barren-narcondam-volcanoes-andaman',
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    exam_year: 2018,
    question_format: 'statement_assertion',
    topic: 'Volcanic Mountains of India',
    concept_cluster: 'Barren Island (Active) vs Narcondam Island (Dormant)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 58,
    signal_tags: ['PYQ_ANCHOR', 'DIRECTION_TRAP'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding India’s volcanic islands in the Andaman Sea:\n1. Barren Island is the only confirmed active volcano in India and lies about 140 km east-northeast of Port Blair.\n2. Narcondam Island lies to the south of Barren Island and is an active shield volcano.\n3. Narcondam Island is the sole global endemic habitat of the Narcondam Hornbill.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'अंडमान सागर में भारत के ज्वालामुखी द्वीपों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. बैरन द्वीप भारत का एकमात्र सक्रिय ज्वालामुखी है और पोर्ट ब्लेयर से लगभग 140 किमी पूर्व-उत्तर-पूर्व में स्थित है।\n2. नारकोंडम द्वीप बैरन द्वीप के दक्षिण में स्थित है और एक सक्रिय शील्ड ज्वालामुखी है।\n3. नारकोंडम द्वीप नारकोंडम हॉर्नबिल का एकमात्र वैश्विक स्थानिक आवास है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Barren Island is India’s only active volcano, ~140 km E/NE of Port Blair.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Narcondam lies south of Barren Island and is an active shield volcano.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'Narcondam Island is the sole endemic habitat of the Narcondam Hornbill.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'बैरन द्वीप भारत का एकमात्र सक्रिय ज्वालामुखी है जो पोर्ट ब्लेयर के ~140 किमी पूर्व-उत्तर-पूर्व में है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'नारकोंडम बैरन द्वीप के दक्षिण में स्थित सक्रिय शील्ड ज्वालामुखी है।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'नारकोंडम द्वीप नारकोंडम हॉर्नबिल का एकमात्र स्थानिक आवास है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'C',
    trap_keywords: ['south of Barren Island', 'active vs dormant'],
    trap_keywords_hi: ['बैरन द्वीप के दक्षिण में', 'सक्रिय बनाम सुषुप्त'],
    explanation:
      'Statements 1 and 3 are correct. Statement 2 has two errors: Narcondam Island lies NORTH-NORTHEAST of Barren Island (13.43°N vs 12.28°N) and is a DORMANT/extinct andesitic stratovolcano, not active.',
    explanation_hi:
      'कथन 1 और 3 सही हैं। कथन 2 गलत है क्योंकि नारकोंडम द्वीप बैरन द्वीप के उत्तर में स्थित है और यह एक सुषुप्त (Dormant) स्ट्रैटोवोल्केनो है।',
    step_by_step_logic: [
      'Barren Island = active subduction stratovolcano ~140 km E/NE of Port Blair -> True.',
      'Narcondam (13.43°N) is NORTH of Barren (12.28°N) and is dormant -> False.',
      'Narcondam Hornbill is strictly endemic to Narcondam Island -> True -> Option C.',
    ],
    step_by_step_logic_hi: [
      'नारकोंडम बैरन के उत्तर में व सुषुप्त है -> कथन 2 गलत -> विकल्प C।',
    ],
    location_slugs: [
      'barren-island-active-volcano-andaman',
      'narcondam-island-dormant-volcano',
    ],
  },
  {
    slug: 'map-deep-q07-satpura-vindhya-palani-hills-traps',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Peninsular Block & Residual Hills',
    concept_cluster: 'Rajpipla (Satpura), Bhander (Vindhya) & Palani vs Nilgiris Trap',
    selection_tier: 'MUST_DO',
    peer_accuracy: 46,
    signal_tags: ['HILL_STATION_TRAP', 'PENINSULAR_BLOCK'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding Peninsular Indian ranges:\n1. The Rajpipla Hills form the westernmost segment of the Satpura Block Range between the Narmada and Tapi rift valleys.\n2. Goodwill Peak (Sad-Bhawna Shikhar) in the Bhander Range is the highest point of the Vindhya Range.\n3. Kodaikanal hill station is situated in the Nilgiri Hills, whereas Ooty lies in the Palani Hills.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'प्रायद्वीपीय भारत की श्रेणियों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. राजपीपला पहाड़ियाँ नर्मदा और तापी भ्रंश घाटियों के बीच सतपुड़ा ब्लॉक श्रेणी का सबसे पश्चिमी भाग बनाती हैं।\n2. भांडेर श्रेणी में स्थित सद्भावना शिखर (Goodwill Peak) विंध्य श्रेणी का सर्वोच्च शिखर है।\n3. कोडाइकनाल हिल स्टेशन नीलगिरि पहाड़ियों में स्थित है, जबकि ऊटी पलानी पहाड़ियों में स्थित है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Rajpipla Hills form the westernmost segment of Satpura between Narmada and Tapi.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Goodwill Peak (Bhander Range) is the highest point of the Vindhyas.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Kodaikanal is in the Nilgiris and Ooty is in the Palani Hills.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'राजपीपला पहाड़ियाँ सतपुड़ा ब्लॉक का सबसे पश्चिमी भाग हैं।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'भांडेर श्रेणी का सद्भावना शिखर विंध्य की सर्वोच्च चोटी है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'कोडाइकनाल नीलगिरि में तथा ऊटी पलानी पहाड़ियों में है।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['Kodaikanal in Nilgiris', 'Swapped hill stations'],
    trap_keywords_hi: ['कोडाइकनाल नीलगिरि में', 'उल्टे हिल स्टेशन ट्रैप'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 swaps the two hill stations: Kodaikanal lies in the PALANI Hills (an eastward spur of Anaimalai), while Ooty (Udhagamandalam) is in the NILGIRI Hills.',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 में दोनों हिल स्टेशन उलट दिए गए हैं: कोडाइकनाल पलानी पहाड़ियों में है, जबकि ऊटी नीलगिरि में स्थित है।',
    step_by_step_logic: [
      'Satpura W→E: Rajpipla → Gawilgarh → Mahadeo (Dhupgarh) → Maikal (Amarkantak) -> Statement 1 True.',
      'Vindhya W→E: Vindhya → Bhander (Goodwill Peak, 752 m) → Kaimur -> Statement 2 True.',
      'Kodaikanal = Palani Hills; Ooty = Nilgiri Hills -> Statement 3 False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'कोडाइकनाल पलानी में व ऊटी नीलगिरि में है -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'rajpipla-hills-western-satpura',
      'bhander-range-vindhya-mp',
      'palani-hills-kodaikanal-tn',
      'erramala-nagari-hills-andhra',
    ],
  },
  {
    slug: 'map-deep-q08-world-active-volcanoes-ring-of-fire-rift',
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'CSE',
    exam_year: 2025,
    question_format: 'statement_assertion',
    topic: 'World Volcanoes & Tectonic Settings',
    concept_cluster: 'Krakatoa (Sunda Strait), Mt. Merapi (Java) & Mt. Nyiragongo (Rift)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 54,
    signal_tags: ['RING_OF_FIRE', 'RIFT_VOLCANISM'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding active volcanoes frequently in news:\n1. Krakatoa (Anak Krakatau) lies in the Sunda Strait between the Indonesian islands of Java and Sumatra.\n2. Mount Merapi is Indonesia’s most active stratovolcano located on Central Java along the Pacific Ring of Fire.\n3. Mount Nyiragongo is an active rift-zone stratovolcano in the Virunga Mountains (DR Congo) north of Lake Kivu, known for its persistent lava lake.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'चर्चा में रहने वाले सक्रिय ज्वालामुखियों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. क्राकाटोआ (अनक क्राकाटाउ) इंडोनेशिया के जावा और सुमात्रा द्वीपों के बीच सुंडा जलडमरूमध्य में स्थित है।\n2. माउंट मेरापी प्रशांत रिंग ऑफ फायर के साथ मध्य जावा में स्थित इंडोनेशिया का सर्वाधिक सक्रिय स्ट्रैटोवोल्केनो है।\n3. माउंट न्यारागोंगो लेक किवू के उत्तर में विरंगा पर्वतों (डीआर कांगो) का सक्रिय रिफ्ट ज्वालामुखी है जो अपनी स्थायी लावा झील के लिए प्रसिद्ध है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Krakatoa / Anak Krakatau lies in Sunda Strait between Java and Sumatra.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Mount Merapi is an active stratovolcano in Central Java.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Mount Nyiragongo (DR Congo) is an East African Rift volcano north of Lake Kivu.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'क्राकाटोआ जावा व सुमात्रा के बीच सुंडा जलडमरूमध्य में स्थित है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'माउंट मेरापी मध्य जावा का सक्रिय स्ट्रैटोवोल्केनो है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'माउंट न्यारागोंगो डीआर कांगो में लेक किवू के उत्तर में रिफ्ट ज्वालामुखी है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'D',
    trap_keywords: ['Merapi (Java) vs Marapi (Sumatra)', 'Sunda Strait'],
    trap_keywords_hi: ['मेरापी (जावा) बनाम मरापी (सुमात्रा)', 'सुंडा जलडमरूमध्य'],
    explanation:
      'All three statements are correct. Note the news trap: Mount MERAPI is in Central Java, while Mount MARAPI is on Sumatra; Krakatoa sits right between them in the Sunda Strait.',
    explanation_hi:
      'तीनों कथन सही हैं। ध्यान दें: माउंट मेरापी (Merapi) जावा में है जबकि माउंट मरापी (Marapi) सुमात्रा में; क्राकाटोआ दोनों के बीच सुंडा जलडमरूमध्य में स्थित है।',
    step_by_step_logic: [
      'Sunda Strait separates Java & Sumatra and hosts Krakatoa -> True.',
      'Mt. Merapi = Central Java’s most active stratovolcano -> True.',
      'Mt. Nyiragongo = Virunga Rift volcano near Goma / Lake Kivu -> True -> Option D.',
    ],
    step_by_step_logic_hi: ['तीनों कथन पूर्णतः सही हैं -> विकल्प D।'],
    location_slugs: [
      'krakatoa-volcano-sunda-strait',
      'mount-merapi-volcano-indonesia',
      'mount-nyiragongo-rift-volcano-drc',
    ],
  },

  // =========================================================================
  // 9–10: STRATEGIC HIMALAYAN TUNNELS & NORTHEAST HILLS
  // =========================================================================
  {
    slug: 'map-deep-q09-strategic-himalayan-tunnels-pairs',
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'CSE',
    exam_year: 2025,
    question_format: 'statement_assertion',
    topic: 'Strategic Border Tunnels of India',
    concept_cluster: 'Atal, Zoji La, Shinku La & Sela Tunnels Mapped to Ranges',
    selection_tier: 'MUST_DO',
    peer_accuracy: 45,
    signal_tags: ['HOW_MANY_PAIRS', 'STRATEGIC_INFRASTRUCTURE'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following pairs of Strategic Himalayan Tunnels and the Mountain Range they pierce:\n1. Atal Tunnel (Rohtang) — Pir Panjal Range\n2. Zoji La Tunnel (NH-1) — Greater Himalayas\n3. Shinku La Tunnel (Nimmu–Padam–Darcha) — Zanskar Range\n4. Sela Tunnel (BCT Road to Tawang) — Ladakh Range\n\nHow many of the above pairs are correctly matched?',
    question_text_hi:
      'रणनीतिक हिमालयी सुरंगों और उनसे संबंधित पर्वत श्रेणियों के निम्नलिखित युग्मों पर विचार कीजिए:\n1. अटल सुरंग (रोहतांग) — पीर पंजाल श्रेणी\n2. ज़ोजी ला सुरंग (NH-1) — वृहद हिमालय\n3. शिंकू ला सुरंग (निम्मू-पदम-दारचा) — ज़ांस्कर श्रेणी\n4. सेला सुरंग (तवांग मार्ग) — लद्दाख श्रेणी\n\nउपर्युक्त में से कितने युग्म सही सुमेलित हैं?',
    statements: [
      { id: '1', text: 'Atal Tunnel — Pir Panjal Range', is_correct: true },
      { id: '2', text: 'Zoji La Tunnel — Greater Himalayas', is_correct: true },
      { id: '3', text: 'Shinku La Tunnel — Zanskar Range', is_correct: true },
      { id: '4', text: 'Sela Tunnel — Ladakh Range', is_correct: false },
    ],
    statements_hi: [
      { id: '1', text: 'अटल सुरंग — पीर पंजाल श्रेणी', is_correct: true },
      { id: '2', text: 'ज़ोजी ला सुरंग — वृहद हिमालय', is_correct: true },
      { id: '3', text: 'शिंकू ला सुरंग — ज़ांस्कर श्रेणी', is_correct: true },
      { id: '4', text: 'सेला सुरंग — लद्दाख श्रेणी', is_correct: false },
    ],
    options: [
      { key: 'A', text: 'Only one pair' },
      { key: 'B', text: 'Only two pairs' },
      { key: 'C', text: 'Only three pairs' },
      { key: 'D', text: 'All four pairs' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक युग्म' },
      { key: 'B', text: 'केवल दो युग्म' },
      { key: 'C', text: 'केवल तीन युग्म' },
      { key: 'D', text: 'सभी चार युग्म' },
    ],
    correct_option: 'C',
    trap_keywords: ['Sela Tunnel Ladakh trap', 'Nimmu–Padam–Darcha'],
    trap_keywords_hi: ['सेला सुरंग लद्दाख ट्रैप', 'निम्मू-पदम-दारचा'],
    explanation:
      'Only three pairs (1, 2, and 3) are correctly matched! Pair 4 is wrong: Sela Tunnel (world’s longest bi-lane tunnel above 13,000 ft) is in the EASTERN HIMALAYAS of Arunachal Pradesh (West Kameng–Tawang), not the Ladakh Range.',
    explanation_hi:
      'केवल तीन युग्म (1, 2 और 3) सही हैं! सेला सुरंग अरुणाचल प्रदेश के पूर्वी हिमालय (तवांग मार्ग) में स्थित है, लद्दाख श्रेणी में नहीं।',
    step_by_step_logic: [
      'Atal Tunnel (9.02 km) pierces Eastern Pir Panjal under Rohtang Pass -> True.',
      'Zoji La Tunnel links Sonamarg to Drass/Kargil across Greater Himalayas -> True.',
      'Shinku La Tunnel pierces Zanskar Range creating the 3rd all-weather Ladakh axis -> True.',
      'Sela Tunnel is in Arunachal Pradesh (Eastern Himalayas), not Ladakh -> False -> Only three pairs (C).',
    ],
    step_by_step_logic_hi: [
      'सेला सुरंग अरुणाचल (पूर्वी हिमालय) में है -> युग्म 4 गलत -> केवल तीन युग्म (विकल्प C)।',
    ],
    location_slugs: [
      'atal-tunnel-rohtang-pir-panjal',
      'zoji-la-tunnel-ladakh-kashmir',
      'shinku-la-tunnel-zanskar',
      'sela-tunnel-arunachal-tawang',
    ],
  },
  {
    slug: 'map-deep-q10-purvanchal-manipur-loktak-hills',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Purvanchal & Eastern Ghats Hills',
    concept_cluster: 'Manipur (Laimatol) Hills & Erramala–Nagari Hills',
    selection_tier: 'FIFTY_FIFTY',
    peer_accuracy: 53,
    signal_tags: ['PURVANCHAL_ORDER', 'INTERMONTANE_BASIN'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements:\n1. The Manipur (Laimatol) Hills are Tertiary young fold hills of the Purvanchal arc that encircle the Imphal Valley and Loktak Lake.\n2. The Erramala and Nagari Hills are old fold/residual ranges of the Eastern Ghats situated in Andhra Pradesh.\n3. In the North-to-South Purvanchal sequence, the Manipur Hills lie south of the Mizo (Lushai) Hills.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'निम्नलिखित कथनों पर विचार कीजिए:\n1. मणिपुर (लैमाटोल) पहाड़ियाँ पूर्वांचल की तृतीयक नवीन वलित पहाड़ियाँ हैं जो इंफाल घाटी और लोकटक झील को घेरती हैं।\n2. एरामाला और नागरी पहाड़ियाँ आंध्र प्रदेश में स्थित पूर्वी घाट की प्राचीन वलित/अवशिष्ट श्रेणियाँ हैं।\n3. उत्तर से दक्षिण पूर्वांचल क्रम में मणिपुर पहाड़ियाँ मिज़ो (लुशाई) पहाड़ियों के दक्षिण में स्थित हैं।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Manipur Hills are Purvanchal fold hills encircling Imphal Valley & Loktak Lake.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Erramala and Nagari Hills belong to the Eastern Ghats in Andhra Pradesh.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Manipur Hills lie south of Mizo (Lushai) Hills.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'मणिपुर पहाड़ियाँ इंफाल घाटी व लोकटक झील को घेरती हैं।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'एरामाला और नागरी पहाड़ियाँ आंध्र प्रदेश में पूर्वी घाट का भाग हैं।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'मणिपुर पहाड़ियाँ मिज़ो पहाड़ियों के दक्षिण में स्थित हैं।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['south of Mizo Hills', 'Purvanchal N-S sequence'],
    trap_keywords_hi: ['मिज़ो पहाड़ियों के दक्षिण में', 'पूर्वांचल उत्तर-दक्षिण क्रम'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 is reversed: the Purvanchal North-to-South sequence is Patkai Bum → Naga Hills → Manipur Hills → Mizo (Lushai) Hills, so Manipur Hills lie NORTH of Mizo Hills.',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 उल्टा है: पूर्वांचल का उत्तर से दक्षिण क्रम पटकाई बूम → नागा → मणिपुर → मिज़ो पहाड़ियाँ है।',
    step_by_step_logic: [
      'Manipur Hills (highest peak: Mt. Iso) ring Imphal Basin & Loktak Lake -> True.',
      'Erramala & Nagari Hills are Eastern Ghats hills in Rayalaseema, AP -> True.',
      'N→S: Patkai Bum → Naga → Manipur → Mizo -> Statement 3 is False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'मणिपुर पहाड़ियाँ मिज़ो के उत्तर में हैं -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'manipur-laimatol-hills-mt-iso',
      'erramala-nagari-hills-andhra',
    ],
  },

  // =========================================================================
  // 11–14: MAJOR, TRANSSHIPMENT, OVERSEAS PORTS & NATIONAL WATERWAYS
  // =========================================================================
  {
    slug: 'map-deep-q11-vizhinjam-mundra-galathea-ports',
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Indian Strategic & Transshipment Ports',
    concept_cluster: 'Vizhinjam, Mundra (Non-Major Trap) & Galathea Bay',
    selection_tier: 'MUST_DO',
    peer_accuracy: 44,
    signal_tags: ['MAJOR_VS_NONMAJOR_TRAP', 'TRANSSHIPMENT_PORTS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding strategic Indian ports:\n1. Vizhinjam Port in Kerala is India’s first dedicated deepwater container transshipment port, located about 10 nautical miles from the international East–West shipping lane.\n2. Mundra Port in Gujarat is one of the Union Government’s statutory Major Ports governed directly under the Major Port Authorities Act.\n3. Galathea Bay in Great Nicobar has been notified as a Major Port overlooking approaches to the Strait of Malacca and is also a critical nesting site for Giant Leatherback Turtles.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारत के रणनीतिक बंदरगाहों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. केरल का विझिनजाम बंदरगाह भारत का पहला समर्पित डीपवाटर कंटेनर ट्रांसशिपमेंट पोर्ट है, जो अंतर्राष्ट्रीय पूर्व-पश्चिम शिपिंग लेन से लगभग 10 नॉटिकल मील दूर है।\n2. गुजरात का मुंद्रा बंदरगाह केंद्र सरकार के प्रमुख बंदरगाह प्राधिकरण अधिनियम के अधीन एक वैधानिक प्रमुख बंदरगाह (Major Port) है।\n3. ग्रेट निकोबार की गैलाथिया खाड़ी को मलक्का जलडमरूमध्य के प्रवेश द्वार पर प्रमुख बंदरगाह अधिसूचित किया गया है और यह विशाल लेदरबैक कछुओं का प्रमुख प्रजनन स्थल भी है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Vizhinjam is India’s 1st dedicated deepwater transshipment port ~10 nm from international shipping lane.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Mundra Port is a Union statutory Major Port under the Major Port Authorities Act.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'Galathea Bay (Great Nicobar) is a notified Major Port near Malacca Strait and a Leatherback Turtle nesting site.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'विझिनजाम भारत का पहला समर्पित डीपवाटर ट्रांसशिपमेंट पोर्ट है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'मुंद्रा केंद्र सरकार का एक वैधानिक प्रमुख बंदरगाह (Major Port) है।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'गैलाथिया खाड़ी (ग्रेट निकोबार) अधिसूचित प्रमुख बंदरगाह व लेदरबैक कछुओं का प्रजनन स्थल है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'C',
    trap_keywords: ['Mundra Major Port trap', 'Gujarat Maritime Board'],
    trap_keywords_hi: ['मुंद्रा प्रमुख बंदरगाह ट्रैप', 'गैर-प्रमुख निजी पोर्ट'],
    explanation:
      'Statements 1 and 3 are correct. Statement 2 is a classic UPSC trap (also tested in 2023): Mundra is India’s largest PRIVATE / NON-MAJOR port regulated by the Gujarat Maritime Board, NOT a Union Major Port.',
    explanation_hi:
      'कथन 1 और 3 सही हैं। कथन 2 गलत है: मुंद्रा भारत का सबसे बड़ा निजी/गैर-प्रमुख (Non-Major) बंदरगाह है जो गुजरात मैरीटाइम बोर्ड के अधीन आता है, केंद्र का वैधानिक Major Port नहीं।',
    step_by_step_logic: [
      'Vizhinjam (18–20 m natural draft) cuts dependence on Colombo/Singapore -> Statement 1 True.',
      'Mundra is a Non-Major private port (Deendayal/Kandla is Gujarat’s Union Major Port) -> Statement 2 False.',
      'Galathea Bay notified Major Port (Sept 2024), 40 nm from Malacca shipping lane -> Statement 3 True -> Option C.',
    ],
    step_by_step_logic_hi: [
      'मुंद्रा गैर-प्रमुख निजी बंदरगाह है (गुजरात का प्रमुख बंदरगाह कांडला है) -> कथन 2 गलत -> विकल्प C।',
    ],
    location_slugs: [
      'vizhinjam-international-transshipment-port',
      'mundra-port-gujarat',
      'galathea-bay-transshipment-port-great-nicobar',
    ],
  },
  {
    slug: 'map-deep-q12-national-waterways-nw4-nw5',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Inland National Waterways of India',
    concept_cluster: 'NW-4 (Godavari–Krishna–Buckingham) & NW-5 (Brahmani–Mahanadi)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 56,
    signal_tags: ['WATERWAYS_RIVERS', 'PORT_CONNECTIVITY'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding India’s National Waterways:\n1. National Waterway 4 (NW-4) connects Kakinada to Puducherry via stretches of the Godavari and Krishna rivers integrated with the Buckingham Canal.\n2. National Waterway 5 (NW-5) links the Talcher coalfields and Kalinganagar industrial hub via the Brahmani–Mahanadi delta to Paradip and Dhamra ports.\n3. Both NW-4 and NW-5 are located along India’s West Coast.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारत के राष्ट्रीय जलमार्गों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. राष्ट्रीय जलमार्ग-4 (NW-4) गोदावरी व कृष्णा नदियों के खंडों तथा बकिंघम नहर के माध्यम से काकीनाडा को पुदुचेरी से जोड़ता है।\n2. राष्ट्रीय जलमार्ग-5 (NW-5) तलचर कोयला क्षेत्र को ब्राह्मणी-महानदी डेल्टा द्वारा पारादीप व धामरा बंदरगाहों से जोड़ता है।\n3. NW-4 और NW-5 दोनों भारत के पश्चिमी तट पर स्थित हैं।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'NW-4 links Kakinada to Puducherry via Godavari, Krishna & Buckingham Canal.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'NW-5 connects Talcher coal & Brahmani–Mahanadi delta to Paradip & Dhamra ports.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Both NW-4 and NW-5 lie along India’s West Coast.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'NW-4 गोदावरी, कृष्णा व बकिंघम नहर से काकीनाडा को पुदुचेरी से जोड़ता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'NW-5 ब्राह्मणी-महानदी डेल्टा से पारादीप व धामरा पोर्ट को जोड़ता है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'NW-4 और NW-5 दोनों पश्चिमी तट पर स्थित हैं।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['West Coast vs East Coast', 'NW-3 vs NW-4/NW-5'],
    trap_keywords_hi: ['पश्चिमी तट बनाम पूर्वी तट', 'NW-3 बनाम NW-4/NW-5'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 is false: NW-3 (West Coast Canal, Kerala) is on the West Coast, whereas both NW-4 (AP–TN–Puducherry) and NW-5 (Odisha–WB) are on India’s EAST Coast.',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 गलत है क्योंकि पश्चिमी तट पर NW-3 (केरल) है, जबकि NW-4 और NW-5 दोनों पूर्वी तट पर स्थित हैं।',
    step_by_step_logic: [
      'NW-4 = Kakinada–Puducherry (Godavari, Krishna, Buckingham Canal) -> True.',
      'NW-5 = Odisha–WB (Brahmani–Mahanadi delta, East Coast Canal) -> True.',
      'Both lie on the EAST Coast -> Statement 3 False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'NW-4 व NW-5 पूर्वी तट पर हैं (NW-3 पश्चिमी तट पर) -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'national-waterway-4-godavari-krishna',
      'national-waterway-5-brahmani-mahanadi',
    ],
  },
  {
    slug: 'map-deep-q13-overseas-strategic-ports-w-to-e',
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'CSE',
    exam_year: 2025,
    question_format: 'standard',
    topic: 'Strategic Ports in Indian Ocean & West Asia',
    concept_cluster: 'West-to-East Ordering: Haifa → Duqm → Chabahar → Gwadar → Sittwe',
    selection_tier: 'MUST_DO',
    peer_accuracy: 47,
    signal_tags: ['WEST_TO_EAST', 'STRATEGIC_PORTS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Arrange the following strategic maritime ports from West to East:\n1. Chabahar Port (Iran)\n2. Port of Duqm (Oman)\n3. Gwadar Port (Pakistan)\n4. Haifa Port (Israel)\n\nSelect the correct answer using the code given below:',
    question_text_hi:
      'निम्नलिखित रणनीतिक समुद्री बंदरगाहों को पश्चिम से पूर्व (West to East) के सही क्रम में व्यवस्थित कीजिए:\n1. चाबहार बंदरगाह (ईरान)\n2. दुक्म बंदरगाह (ओमान)\n3. ग्वादर बंदरगाह (पाकिस्तान)\n4. हाइफा बंदरगाह (इज़राइल)\n\nनीचे दिए गए कूट का प्रयोग कर सही उत्तर चुनिए:',
    statements: [],
    statements_hi: [],
    options: [
      { key: 'A', text: '4 - 1 - 2 - 3' },
      { key: 'B', text: '4 - 2 - 1 - 3' },
      { key: 'C', text: '2 - 4 - 1 - 3' },
      { key: 'D', text: '4 - 2 - 3 - 1' },
    ],
    options_hi: [
      { key: 'A', text: '4 - 1 - 2 - 3' },
      { key: 'B', text: '4 - 2 - 1 - 3' },
      { key: 'C', text: '2 - 4 - 1 - 3' },
      { key: 'D', text: '4 - 2 - 3 - 1' },
    ],
    correct_option: 'B',
    trap_keywords: ['Chabahar west of Gwadar', 'Duqm Oman longitude'],
    trap_keywords_hi: ['चाबहार ग्वादर के पश्चिम में', 'दुक्म (ओमान)'],
    explanation:
      'The exact West-to-East longitude order is Haifa, Israel (~35.0°E) → Duqm, Oman (~57.7°E) → Chabahar, Iran (~60.6°E) → Gwadar, Pakistan (~62.3°E) → Mundra (~69.7°E) → Sittwe (~92.9°E).',
    explanation_hi:
      'सही पश्चिम से पूर्व क्रम है: हाइफा (इज़राइल, ~35°E) → दुक्म (ओमान, ~57.7°E) → चाबहार (ईरान, ~60.6°E) → ग्वादर (पाकिस्तान, ~62.3°E)।',
    step_by_step_logic: [
      'Haifa is on the Eastern Mediterranean (~35°E) -> westernmost (4).',
      'Duqm sits on SE Oman’s Arabian Sea coast (~57.7°E) -> west of Makran coast (2).',
      'Chabahar (Iran) lies ~72 km WEST of Gwadar (Pakistan) -> 1 before 3 -> 4 - 2 - 1 - 3 (B).',
    ],
    step_by_step_logic_hi: [
      'हाइफा (भूमध्य सागर) सबसे पश्चिम में, फिर दुक्म (ओमान), फिर चाबहार (ग्वादर से 72 किमी पश्चिम), फिर ग्वादर -> विकल्प B।',
    ],
    location_slugs: [
      'haifa-port-israel-imec',
      'duqm-port-oman-strategic',
      'chabahar-shahid-beheshti-port-iran',
      'gwadar-port-pakistan-cpec',
      'sittwe-port-myanmar-kaladan',
    ],
  },
  {
    slug: 'map-deep-q14-chabahar-duqm-haifa-geopolitics',
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'CSE',
    exam_year: 2025,
    question_format: 'statement_assertion',
    topic: 'India’s Overseas Maritime Footprint',
    concept_cluster: 'Chabahar (Outside Hormuz), Duqm (Logistics) & Haifa (IMEC)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 55,
    signal_tags: ['MARITIME_SECURITY', 'STRAIT_OF_HORMUZ'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements about overseas ports linked to India’s connectivity and maritime strategy:\n1. Chabahar is Iran’s only deep-water oceanic port located outside the Strait of Hormuz, directly opening onto the Gulf of Oman.\n2. Port of Duqm in Oman sits on the Arabian Sea coast outside the Strait of Hormuz and provides India naval maintenance and logistics access.\n3. Haifa Port on the Mediterranean Sea serves as the key rail-to-sea hinge connecting IMEC’s West Asian rail network to European maritime routes.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारत की कनेक्टिविटी व समुद्री रणनीति से जुड़े विदेशी बंदरगाहों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. चाबहार होर्मुज जलडमरूमध्य के बाहर स्थित ईरान का एकमात्र महासागरीय डीप-वाटर बंदरगाह है जो सीधे ओमान की खाड़ी पर खुलता है।\n2. ओमान का दुक्म बंदरगाह होर्मुज जलडमरूमध्य के बाहर अरब सागर तट पर स्थित है जहाँ भारत को नौसैनिक रखरखाव व लॉजिस्टिक्स पहुँच प्राप्त है।\n3. भूमध्य सागर पर स्थित हाइफा बंदरगाह IMEC के पश्चिम एशियाई रेल नेटवर्क को यूरोपीय समुद्री मार्गों से जोड़ने वाला प्रमुख केंद्र है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Chabahar is Iran’s only oceanic port outside the Strait of Hormuz.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Port of Duqm (Oman) lies outside Hormuz and grants India naval logistics access.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Haifa Port serves as IMEC’s Mediterranean rail-to-sea gateway.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'चाबहार होर्मुज के बाहर ईरान का एकमात्र महासागरीय बंदरगाह है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'दुक्म (ओमान) होर्मुज के बाहर स्थित है और भारत को नौसैनिक लॉजिस्टिक्स सुविधा देता है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'हाइफा बंदरगाह IMEC का भूमध्यसागरीय रेल-टू-सी द्वार है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'D',
    trap_keywords: ['outside Strait of Hormuz', 'Shahid Beheshti IPGL'],
    trap_keywords_hi: ['होर्मुज जलडमरूमध्य के बाहर', 'शहीद बेहेश्ती'],
    explanation:
      'All three statements are accurate. Both Chabahar (Iran, operated by IPGL under a 10-year pact) and Duqm (Oman) sit strategically OUTSIDE the Strait of Hormuz chokepoint, while Haifa anchors IMEC on the Mediterranean.',
    explanation_hi:
      'तीनों कथन सही हैं। चाबहार (ईरान) व दुक्म (ओमान) दोनों होर्मुज जलडमरूमध्य चोकपॉइंट के बाहर स्थित हैं, जबकि हाइफा IMEC का भूमध्यसागरीय केंद्र है।',
    step_by_step_logic: [
      'Chabahar sits on the Gulf of Oman outside Hormuz (unlike Bandar Abbas inside) -> True.',
      'Duqm sits on SE Oman’s Arabian Sea coast -> True.',
      'Haifa Port connects Jordan–Saudi rail to Piraeus/Europe under IMEC -> True -> Option D.',
    ],
    step_by_step_logic_hi: ['तीनों कथन पूर्णतः सही हैं -> विकल्प D।'],
    location_slugs: [
      'chabahar-shahid-beheshti-port-iran',
      'duqm-port-oman-strategic',
      'haifa-port-israel-imec',
    ],
  },

  // =========================================================================
  // 15–18: STRATEGIC CORRIDORS (IMT, KALADAN, INSTC, IMEC, BBIN, DFC) & MINERALS
  // =========================================================================
  {
    slug: 'map-deep-q15-imt-trilateral-vs-kaladan-trap',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Act East Strategic Corridors',
    concept_cluster: 'IMT Trilateral (Manipur) vs Kaladan Multimodal (Mizoram — No Rail)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 41,
    signal_tags: ['ACT_EAST_CORRIDORS', 'STATE_AND_MODE_TRAP'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding India’s Act East connectivity projects with Myanmar:\n1. The India–Myanmar–Thailand (IMT) Trilateral Highway originates in India at Moreh (Manipur) and passes through Kalewa and Mandalay to reach Mae Sot in Thailand.\n2. The Kaladan Multimodal Transit Transport Project (KMTTP) links Kolkata Port to Mizoram (Zorinpui) via Sittwe Port and the Kaladan River, reducing dependence on the Siliguri Corridor.\n3. The Kaladan project includes a dedicated broad-gauge railway line connecting Sittwe Port directly to Imphal.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'म्यांमार के साथ भारत की एक्ट ईस्ट कनेक्टिविटी परियोजनाओं के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. भारत-म्यांमार-थाईलैंड (IMT) त्रिपक्षीय राजमार्ग भारत में मोरेह (मणिपुर) से शुरू होकर कालेवा व मांडले होते हुए थाईलैंड के माए सोट तक जाता है।\n2. कलादान मल्टीमॉडल ट्रांजिट प्रोजेक्ट (KMTTP) कोलकाता बंदरगाह को सितवे पोर्ट और कलादान नदी के रास्ते मिज़ोरम (ज़ोरिनपुई) से जोड़ता है, जिससे सिलीगुड़ी कॉरिडोर पर निर्भरता कम होती है।\n3. कलादान परियोजना में सितवे बंदरगाह को सीधे इंफाल से जोड़ने वाली एक समर्पित ब्रॉड-गेज रेल लाइन शामिल है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'IMT Trilateral Highway runs Moreh (Manipur) → Kalewa → Mandalay → Mae Sot (Thailand).',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Kaladan Multimodal links Kolkata → Sittwe → Paletwa → Zorinpui (Mizoram), bypassing Siliguri.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Kaladan includes a broad-gauge rail line from Sittwe to Imphal.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'IMT राजमार्ग मोरेह (मणिपुर) से मांडले होते हुए माए सोट (थाईलैंड) तक जाता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'कलादान प्रोजेक्ट कोलकाता को सितवे व कलादान नदी द्वारा मिज़ोरम (ज़ोरिनपुई) से जोड़ता है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'कलादान में सितवे से इंफाल तक ब्रॉड-गेज रेल लाइन शामिल है।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['broad-gauge railway line', 'Mizoram vs Manipur'],
    trap_keywords_hi: ['ब्रॉड-गेज रेल लाइन', 'मिज़ोरम बनाम मणिपुर'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 is a double UPSC trap: Kaladan uses strictly THREE modes — Sea (Kolkata→Sittwe), River (Sittwe→Paletwa), and Road (Paletwa→Zorinpui, MIZORAM) — with NO railway leg, and it enters Mizoram (not Imphal/Manipur).',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 गलत है: कलादान प्रोजेक्ट में केवल समुद्र + नदी + सड़क (कोई रेल खंड नहीं) है, और यह मिज़ोरम (ज़ोरिनपुई) में प्रवेश करता है, मणिपुर (इंफाल) में नहीं।',
    step_by_step_logic: [
      'IMT = Moreh (Manipur) → Tamu → Kalewa → Mandalay → Mae Sot -> True.',
      'Kaladan = Kolkata (Sea) → Sittwe (River) → Paletwa (Road) → Zorinpui, Mizoram -> True.',
      'No railway leg in Kaladan -> Statement 3 False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'कलादान में रेल खंड नहीं है और यह मिज़ोरम से जुड़ता है -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'imt-trilateral-highway-corridor',
      'kaladan-multimodal-transit-corridor',
      'sittwe-port-myanmar-kaladan',
    ],
  },
  {
    slug: 'map-deep-q16-instc-vs-imec-global-corridors',
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'CSE',
    exam_year: 2025,
    question_format: 'statement_assertion',
    topic: 'Global Multimodal Trade Corridors',
    concept_cluster: 'INSTC (Iran–Caspian–Russia) vs IMEC (UAE–Saudi–Jordan–Haifa)',
    selection_tier: 'MUST_DO',
    peer_accuracy: 52,
    signal_tags: ['GLOBAL_CORRIDORS', 'BYPASS_SUEZ_PAKISTAN'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements comparing INSTC and IMEC:\n1. The International North–South Transport Corridor (INSTC), initiated by India, Iran, and Russia, connects Mumbai/JNPT to Moscow via Iran and the Caspian Sea, bypassing the Suez Canal.\n2. The India–Middle East–Europe Economic Corridor (IMEC), announced at the New Delhi G20 Summit (2023), combines ship-to-rail freight with clean hydrogen, electricity, and optical fiber infrastructure.\n3. Both INSTC and IMEC transit overland through Pakistan’s Gwadar corridor.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'INSTC और IMEC की तुलना के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. भारत, ईरान और रूस द्वारा शुरू किया गया INSTC मुंबई/JNPT को ईरान व कैस्पियन सागर के रास्ते मॉस्को से जोड़ता है और स्वेज़ नहर को बाईपास करता है।\n2. नई दिल्ली G20 शिखर सम्मेलन (2023) में घोषित IMEC शिप-टू-रेल माल ढुलाई के साथ क्लीन हाइड्रोजन, बिजली और ऑप्टिकल फाइबर बुनियादी ढाँचे को जोड़ता है।\n3. INSTC और IMEC दोनों पाकिस्तान के ग्वादर कॉरिडोर से होकर गुजरते हैं।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'INSTC (India–Iran–Russia) connects Mumbai to Moscow via Iran & Caspian Sea, bypassing Suez.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'IMEC (G20 2023) integrates ship-to-rail transit with clean hydrogen, power & data cables.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Both INSTC and IMEC transit overland through Pakistan.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'INSTC मुंबई को ईरान व कैस्पियन सागर के रास्ते मॉस्को से जोड़ता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'IMEC में शिप-टू-रेल के साथ क्लीन हाइड्रोजन, बिजली व डेटा केबल शामिल हैं।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'दोनों कॉरिडोर पाकिस्तान के ग्वादर से होकर गुजरते हैं।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    trap_keywords: ['transit through Pakistan', 'CPEC vs INSTC/IMEC'],
    trap_keywords_hi: ['पाकिस्तान से होकर', 'CPEC बनाम INSTC/IMEC'],
    explanation:
      'Statements 1 and 2 are correct. Statement 3 is false: both INSTC (sea to Iran) and IMEC (sea to UAE) completely BYPASS Pakistan; Gwadar is the terminus of China’s CPEC.',
    explanation_hi:
      'कथन 1 और 2 सही हैं। कथन 3 गलत है क्योंकि INSTC और IMEC दोनों पाकिस्तान को बाईपास करते हैं; ग्वादर चीन के CPEC का टर्मिनल है।',
    step_by_step_logic: [
      'INSTC = 7,200 km multimodal India–Iran–Caspian–Russia corridor -> True.',
      'IMEC = India–UAE (sea) → Saudi–Jordan–Haifa (rail) → Europe (sea) + H2/data/power -> True.',
      'Neither passes through Pakistan -> Statement 3 False -> Option A.',
    ],
    step_by_step_logic_hi: [
      'INSTC और IMEC दोनों पाकिस्तान को बाईपास करते हैं -> कथन 3 गलत -> विकल्प A।',
    ],
    location_slugs: [
      'instc-north-south-transport-corridor',
      'imec-india-middle-east-europe-corridor',
      'gwadar-port-pakistan-cpec',
    ],
  },
  {
    slug: 'map-deep-q17-bbin-gq-ns-ew-dfcs',
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'India’s Highway, Sub-Regional & Freight Corridors',
    concept_cluster: 'BBIN (Bhutan Trap), NS–EW (Jhansi) & WDFC vs EDFC',
    selection_tier: 'MUST_DO',
    peer_accuracy: 49,
    signal_tags: ['BBIN_BHUTAN_TRAP', 'DFC_FUNDING_COMPARE'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding India’s land transport corridors:\n1. Under the BBIN Motor Vehicles Agreement (2015), Bhutan opted out of ratification (retaining observer status) citing environmental concerns.\n2. The North–South Corridor (NH-44) and the East–West Corridor (NH-27) intersect at Jhansi in Uttar Pradesh.\n3. The Western DFC (Dadri–JNPT) is primarily JICA-funded for double-stack container trains, whereas the Eastern DFC (Ludhiana–Sonnagar/Dankuni) is primarily World Bank-funded; both interconnect via Khurja–Dadri.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारत के स्थलीय परिवहन कॉरिडोर के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. BBIN मोटर वाहन समझौते (2015) के तहत भूटान ने पर्यावरणीय चिंताओं के चलते अनुमोदन से बाहर रहने (पर्यवेक्षक स्थिति) का विकल्प चुना।\n2. उत्तर-दक्षिण कॉरिडोर (NH-44) और पूर्व-पश्चिम कॉरिडोर (NH-27) उत्तर प्रदेश के झाँसी में एक-दूसरे को काटते हैं।\n3. वेस्टर्न DFC (दादरी-JNPT) मुख्यतः JICA-वित्तपोषित (डबल-स्टैक कंटेनर) है जबकि ईस्टर्न DFC (लुधियाना-सोननगर/दानकुनी) मुख्यतः विश्व बैंक वित्तपोषित है; दोनों खुर्जा-दादरी लिंक से जुड़ते हैं।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Bhutan opted out of BBIN MVA ratification (observer status) over environmental concerns.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'North–South (NH-44) and East–West (NH-27) corridors intersect at Jhansi (UP).',
        is_correct: true,
      },
      {
        id: '3',
        text: 'WDFC is JICA-funded (containers) and EDFC is World Bank-funded; both link via Khurja–Dadri.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'भूटान ने BBIN MVA के अनुमोदन से बाहर रहने का विकल्प चुना।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'उत्तर-दक्षिण (NH-44) व पूर्व-पश्चिम (NH-27) कॉरिडोर झाँसी में मिलते हैं।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'WDFC (JICA) व EDFC (विश्व बैंक) खुर्जा-दादरी लिंक से जुड़ते हैं।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'D',
    trap_keywords: ['Bhutan observer BBIN', 'Jhansi intersection', 'JICA vs World Bank'],
    trap_keywords_hi: ['भूटान पर्यवेक्षक BBIN', 'झाँसी मिलन बिंदु', 'JICA बनाम विश्व बैंक'],
    explanation:
      'All three statements are accurate high-yield UPSC facts. Bangladesh, India, and Nepal operationalized BBIN MVA while Bhutan remained an observer; Jhansi is the NS–EW crossing; WDFC links NCR to Mundra/Kandla/Vadhavan/JNPT while EDFC serves eastern coal & foodgrain corridors.',
    explanation_hi:
      'तीनों कथन पूर्णतः सही हैं। भूटान BBIN MVA में पर्यवेक्षक है; NH-44 व NH-27 झाँसी में मिलते हैं; WDFC (JICA) पश्चिमी बंदरगाहों को व EDFC (विश्व बैंक) कोयला-खाद्यान्न बेल्ट को जोड़ता है।',
    step_by_step_logic: [
      'BBIN MVA: India, Bangladesh, Nepal ratified; Bhutan opted out -> True.',
      'NS (Srinagar–Kanyakumari) × EW (Porbandar–Silchar) meet at Jhansi -> True.',
      'WDFC = JICA; EDFC = World Bank; linked at Khurja–Dadri -> True -> Option D.',
    ],
    step_by_step_logic_hi: ['तीनों कथन सही हैं -> विकल्प D।'],
    location_slugs: [
      'bbin-motor-vehicles-corridor',
      'golden-quadrilateral-nh-network',
      'north-south-corridor-nh44',
      'east-west-corridor-nh27',
      'western-dedicated-freight-corridor-wdfc',
      'eastern-dedicated-freight-corridor-edfc',
    ],
  },
  {
    slug: 'map-deep-q18-critical-minerals-monazite-chromite-lithium-coal',
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    exam_year: 2024,
    question_format: 'statement_assertion',
    topic: 'Critical Minerals & Coal Geology of India',
    concept_cluster: 'Monazite (IREL Trap), Sukinda Chromite, Korba Lithium & Tertiary Coal',
    selection_tier: 'MUST_DO',
    peer_accuracy: 43,
    signal_tags: ['EXTREME_WORD_TRAP', 'CRITICAL_MINERALS'],
    subject: 'Geography',
    module_name: 'Interactive Mapping',
    question_text:
      'Consider the following statements regarding India’s critical minerals and coal resources:\n1. In India, Monazite (source of Thorium and Rare Earths) occurs exclusively in Kerala’s coastal sands and can be freely processed and exported by private companies.\n2. Sukinda Valley in Odisha accounts for over 95% of India’s chromite reserves.\n3. Katghora in Korba (Chhattisgarh) became India’s first successfully auctioned Lithium block, while Makum (Assam) represents younger, high-sulphur Tertiary coal.\n\nWhich of the statements given above are correct?',
    question_text_hi:
      'भारत के क्रिटिकल मिनरल्स व कोयला संसाधनों के संदर्भ में निम्नलिखित कथनों पर विचार कीजिए:\n1. भारत में मोनाज़ाइट (थोरियम व दुर्लभ मृदा का स्रोत) विशेष रूप से केवल केरल की तटीय रेत में पाया जाता है और निजी कंपनियाँ इसे स्वतंत्र रूप से प्रोसेस व निर्यात कर सकती हैं।\n2. ओडिशा की सुकिंदा घाटी में भारत के 95% से अधिक क्रोमाइट भंडार हैं।\n3. कटघोरा (कोरबा, छत्तीसगढ़) भारत का पहला सफलतापूर्वक नीलाम लिथियम ब्लॉक बना, जबकि माकुम (असम) उच्च-सल्फर वाले तृतीयक (Tertiary) कोयले का क्षेत्र है।\n\nउपर्युक्त में से कौन-से कथन सही हैं?',
    statements: [
      {
        id: '1',
        text: 'Monazite occurs exclusively in Kerala and can be processed/exported by private companies.',
        is_correct: false,
      },
      {
        id: '2',
        text: 'Sukinda Valley (Odisha) holds over 95% of India’s chromite reserves.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Katghora (Korba) is India’s 1st auctioned Lithium block, and Makum (Assam) is high-sulphur Tertiary coal.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'मोनाज़ाइट केवल केरल में मिलता है व निजी कंपनियाँ इसे प्रोसेस कर सकती हैं।',
        is_correct: false,
      },
      {
        id: '2',
        text: 'सुकिंदा घाटी (ओडिशा) में भारत के >95% क्रोमाइट भंडार हैं।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'कटघोरा (कोरबा) पहला नीलाम लिथियम ब्लॉक व माकुम (असम) उच्च-सल्फर तृतीयक कोयला है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'B',
    trap_keywords: ['exclusively in Kerala', 'private companies process monazite'],
    trap_keywords_hi: ['केवल केरल में', 'निजी कंपनियाँ मोनाज़ाइट'],
    explanation:
      'Statements 2 and 3 are correct. Statement 1 fails two classic UPSC 2022 PYQ traps: Monazite occurs along Kerala, Tamil Nadu, Andhra Pradesh, Odisha, and West Bengal coasts (NOT exclusively Kerala), and ONLY government-owned IREL (India) Ltd under the Dept. of Atomic Energy can process/export it.',
    explanation_hi:
      'कथन 2 और 3 सही हैं। कथन 1 गलत है (UPSC 2022 PYQ): मोनाज़ाइट केरल के अलावा तमिलनाडु, आंध्र व ओडिशा तटों पर भी मिलता है और केवल सरकारी उपक्रम IREL ही इसका प्रसंस्करण/निर्यात कर सकता है।',
    step_by_step_logic: [
      'Monazite = multi-state coastal sands + IREL-only (no private processing) -> Statement 1 False.',
      'Sukinda Valley (Jajpur, Odisha) = >95% of India’s chromite -> Statement 2 True.',
      'Katghora (Korba) = 1st auctioned Li block; Makum (Assam) = high-sulphur, low-ash Tertiary coal -> Statement 3 True -> Option B.',
    ],
    step_by_step_logic_hi: [
      'कथन 1 में दोनों दावे गलत हैं (IREL एकाधिकार + अनेक तटीय राज्य) -> कथन 2 और 3 सही -> विकल्प B।',
    ],
    location_slugs: [
      'kerala-odisha-monazite-thorium-ree-belt',
      'sukinda-valley-chromite-odisha',
      'korba-mandya-lithium-blocks',
      'makum-margherita-tertiary-coalfield-assam',
      'koderma-gaya-hazaribagh-mica-belt',
    ],
  },
];

function main() {
  const data = JSON.parse(
    fs.readFileSync(TARGET_PACK, 'utf-8')
  ) as MappingSeedFile;

  const validSlugs = new Set(data.locations.map((l) => l.slug));

  for (const q of QUESTIONS) {
    for (const slug of q.location_slugs) {
      if (!validSlugs.has(slug)) {
        throw new Error(
          `Referential integrity error: slug "${slug}" in "${q.slug}" not found in ${path.basename(TARGET_PACK)}`
        );
      }
    }
  }

  data.questions = QUESTIONS;
  MappingSeedFileSchema.parse(data);

  fs.writeFileSync(TARGET_PACK, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
  console.log(
    `[OK] Wrote & Zod-validated ${QUESTIONS.length} UPSC Prelims questions into ${path.basename(TARGET_PACK)}.`
  );
}

main();
