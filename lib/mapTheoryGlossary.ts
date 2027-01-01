export type MapTheoryCategory =
  | 'rivers'
  | 'landforms'
  | 'wetlands_coasts'
  | 'ecology'
  | 'world_geopolitics'
  | 'oceans_climate'
  | 'minerals_infra'
  | 'history_culture';

export interface MapTheoryConcept {
  slug: string;
  category: MapTheoryCategory;
  term_en: string;
  term_hi: string;
  short_def_en: string;
  short_def_hi: string;
  upsc_trap_en: string;
  upsc_trap_hi: string;
  indian_examples: string[];
  pyq_hint: string;
  match_keywords: string[];
}

export interface MapTheoryCategoryMeta {
  id: MapTheoryCategory;
  label_en: string;
  label_hi: string;
  short_en: string;
  short_hi: string;
  badgeClass: string;
}

export const MAP_THEORY_CATEGORY_ORDER: readonly MapTheoryCategory[] = [
  'rivers',
  'landforms',
  'wetlands_coasts',
  'ecology',
  'world_geopolitics',
  'oceans_climate',
  'minerals_infra',
  'history_culture',
];

export const MAP_THEORY_CATEGORY_META: Record<
  MapTheoryCategory,
  MapTheoryCategoryMeta
> = {
  rivers: {
    id: 'rivers',
    label_en: 'Rivers & Drainage',
    label_hi: 'नदियाँ एवं अपवाह तंत्र',
    short_en: 'Rivers',
    short_hi: 'नदियाँ',
    badgeClass:
      'border-sky-700/30 bg-sky-700/10 text-sky-900 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-200',
  },
  landforms: {
    id: 'landforms',
    label_en: 'Mountains & Plains',
    label_hi: 'पर्वत, दर्रे एवं मैदान',
    short_en: 'Landforms',
    short_hi: 'स्थलाकृतियाँ',
    badgeClass:
      'border-amber-700/30 bg-amber-700/10 text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200',
  },
  wetlands_coasts: {
    id: 'wetlands_coasts',
    label_en: 'Lakes & Coasts',
    label_hi: 'झीलें, आर्द्रभूमि एवं तट',
    short_en: 'Wetlands & Coasts',
    short_hi: 'झीलें व तट',
    badgeClass:
      'border-teal-700/30 bg-teal-700/10 text-teal-900 dark:border-teal-400/35 dark:bg-teal-400/15 dark:text-teal-200',
  },
  ecology: {
    id: 'ecology',
    label_en: 'Ecology & Parks',
    label_hi: 'पारिस्थितिकी एवं संरक्षित क्षेत्र',
    short_en: 'Ecology',
    short_hi: 'पारिस्थितिकी',
    badgeClass:
      'border-emerald-700/30 bg-emerald-700/10 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-200',
  },
  world_geopolitics: {
    id: 'world_geopolitics',
    label_en: 'World & IR',
    label_hi: 'विश्व व भू-राजनीति',
    short_en: 'World & IR',
    short_hi: 'विश्व व IR',
    badgeClass:
      'border-indigo-700/30 bg-indigo-700/10 text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-400/15 dark:text-indigo-200',
  },
  oceans_climate: {
    id: 'oceans_climate',
    label_en: 'Oceans & Climate',
    label_hi: 'महासागर व जलवायु',
    short_en: 'Oceans & Climate',
    short_hi: 'महासागर व जलवायु',
    badgeClass:
      'border-cyan-700/30 bg-cyan-700/10 text-cyan-900 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-200',
  },
  minerals_infra: {
    id: 'minerals_infra',
    label_en: 'Minerals & Infra',
    label_hi: 'खनिज व अवसंरचना',
    short_en: 'Minerals & Infra',
    short_hi: 'खनिज व इन्फ्रा',
    badgeClass:
      'border-orange-700/30 bg-orange-700/10 text-orange-900 dark:border-orange-400/35 dark:bg-orange-400/15 dark:text-orange-200',
  },
  history_culture: {
    id: 'history_culture',
    label_en: 'History & Culture',
    label_hi: 'इतिहास व संस्कृति',
    short_en: 'History & Culture',
    short_hi: 'इतिहास व संस्कृति',
    badgeClass:
      'border-rose-700/30 bg-rose-700/10 text-rose-900 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-200',
  },
};

export const MAP_THEORY_CONCEPTS: readonly MapTheoryConcept[] = [
  // ============================================================================
  // 1. RIVERS & DRAINAGE (14 concepts)
  // ============================================================================
  {
    slug: 'antecedent-river',
    category: 'rivers',
    term_en: 'Antecedent River',
    term_hi: 'पूर्ववर्ती नदी (Antecedent River)',
    short_def_en:
      'A river that existed before the uplift of a mountain chain and maintained its original course by vertically cutting deep gorges as the land rose.',
    short_def_hi:
      'वह नदी जो पर्वत श्रेणी के उत्थान से पहले मौजूद थी और भूमि के ऊपर उठने के साथ गहरे गॉर्ज काटकर अपना मूल मार्ग बनाए रखती है।',
    upsc_trap_en:
      'Not all Himalayan rivers are Trans-Himalayan antecedent rivers—Ganga and Yamuna originate on the southern slopes of the Greater Himalayas, whereas Indus, Sutlej, Brahmaputra, Kosi, and Teesta cut across Himalayan ranges.',
    upsc_trap_hi:
      'सभी हिमालयी नदियाँ ट्रांस-हिमालयी पूर्ववर्ती नहीं हैं—गंगा व यमुना महान हिमालय के दक्षिणी ढाल से निकलती हैं, जबकि सिंधु, सतलुज, ब्रह्मपुत्र, कोसी व तीस्ता श्रेणियों को काटकर बहती हैं।',
    indian_examples: ['Indus', 'Sutlej', 'Brahmaputra', 'Kosi', 'Teesta'],
    pyq_hint: 'Frequently linked with Himalayan Rivers & Deep Gorges PYQs',
    match_keywords: [
      'antecedent',
      'trans-himalayan',
      'indus',
      'sutlej',
      'brahmaputra',
      'kosi',
      'teesta',
      'arun',
      'subansiri',
      'shipki la',
      'dihang',
      'yarlung tsangpo',
    ],
  },
  {
    slug: 'superimposed-river',
    category: 'rivers',
    term_en: 'Superimposed River',
    term_hi: 'अध्यारोपित नदी (Superimposed River)',
    short_def_en:
      'A river that established its course on a younger overlying rock cover and kept the same path even after eroding down into older, harder discordant rocks below.',
    short_def_hi:
      'वह नदी जिसने ऊपरी मुलायम चट्टानों पर अपना मार्ग बनाया और उनके अपरदन के बाद नीचे की प्राचीन कठोर चट्टानों पर भी वही मार्ग बनाए रखा।',
    upsc_trap_en:
      'Do not confuse Superimposed with Antecedent: antecedent rivers pre-date tectonic uplift (Himalayas), while superimposed rivers inherit a course after stripping an overlying rock stratum (Peninsular India).',
    upsc_trap_hi:
      'अध्यारोपित और पूर्ववर्ती में भ्रम न करें: पूर्ववर्ती नदियाँ विवर्तनिक उत्थान से पुरानी हैं (हिमालय), जबकि अध्यारोपित नदियाँ ऊपरी परत हटने के बाद कठोर चट्टान पर मार्ग बनाए रखती हैं (प्रायद्वीपीय भारत)।',
    indian_examples: ['Damodar', 'Subarnarekha', 'Chambal', 'Banas', 'Son'],
    pyq_hint: 'Tested in Peninsular vs Himalayan Drainage Comparison PYQs',
    match_keywords: [
      'superimposed',
      'discordant',
      'damodar',
      'subarnarekha',
      'chambal',
      'banas',
      'son river',
      'rewa',
      'chota nagpur',
    ],
  },
  {
    slug: 'meander-youth-stage',
    category: 'rivers',
    term_en: 'Meander & Youth-Stage Meander',
    term_hi: 'विसर्प एवं युवावस्था विसर्प (Meander)',
    short_def_en:
      'Sinuous S-shaped bends formed by lateral erosion and deposition on gentle floodplains during a river’s mature and old stages.',
    short_def_hi:
      'मैदानी क्षेत्र में कम ढाल पर पार्श्व अपरदन व निक्षेपण से नदी की प्रौढ़ावस्था में बनने वाले S-आकार के घुमावदार मोड़।',
    upsc_trap_en:
      'Classic NCERT Class 11 PYQ trap: Jhelum forms prominent meanders even in its youth stage inside the Kashmir Valley because it flows over the flat base of ancient Karewa lake deposits.',
    upsc_trap_hi:
      'क्लासिक NCERT PYQ ट्रैप: झेलम नदी कश्मीर घाटी में अपनी युवावस्था में ही विसर्प बनाती है, क्योंकि यह प्राचीन करेवा झील के समतल तल पर बहती है।',
    indian_examples: ['Jhelum', 'Kashmir Valley', 'Ganga', 'Gandak'],
    pyq_hint: 'Direct NCERT Class 11 (India: Physical Environment) Prelims favourite',
    match_keywords: [
      'meander',
      'meanders',
      'meandering',
      'youth stage',
      'jhelum',
      'srinagar',
      'kashmir valley',
      'verinag',
      'floodplain',
    ],
  },
  {
    slug: 'ox-bow-lake',
    category: 'rivers',
    term_en: 'Ox-bow Lake',
    term_hi: 'गोखुर झील (Ox-bow Lake)',
    short_def_en:
      'A crescent-shaped lake left behind when a river cuts straight across the narrow neck of a sharp meander loop during floods and silts off the old bend.',
    short_def_hi:
      'बाढ़ के दौरान नदी द्वारा तीखे विसर्प के संकरे हिस्से को सीधा काट देने पर अलग हुए पुराने मोड़ से बनने वाली अर्धचंद्राकार झील।',
    upsc_trap_en:
      'Kanwar (Kabar) Taal in Bihar is Asia’s largest freshwater ox-bow lake (fed by Burhi Gandak, a Ramsar site), whereas Wular Lake is primarily tectonic—not an ox-bow lake.',
    upsc_trap_hi:
      'बिहार की कांवर (कबर) ताल एशिया की सबसे बड़ी मीठे पानी की गोखुर झील (बूढ़ी गंडक) व रामसर स्थल है, जबकि वुलर मुख्यतः विवर्तनिक झील है—गोखुर नहीं।',
    indian_examples: ['Kanwar Lake', 'Gandak', 'Wular', 'Jhelum'],
    pyq_hint: 'Linked with Ramsar Wetlands & Fluvial Landforms PYQs',
    match_keywords: [
      'ox-bow',
      'oxbow',
      'kanwar',
      'kabar',
      'burhi gandak',
      'gandak',
      'cut-off meander',
      'vellar',
    ],
  },
  {
    slug: 'rift-valley-west-flowing',
    category: 'rivers',
    term_en: 'Rift Valley & West-Flowing Rivers',
    term_hi: 'भ्रंश घाटी एवं पश्चिम-प्रवाही नदियाँ (Rift Valley)',
    short_def_en:
      'A linear trough formed when a block of crust subsides between parallel faults; Narmada and Tapi flow westward through such structural troughs toward the Arabian Sea.',
    short_def_hi:
      'समानांतर भ्रंशों के बीच भूपर्पटी के धँसने से बनी संकरी घाटी; नर्मदा और तापी ऐसी ही भ्रंश घाटियों से पश्चिम की ओर अरब सागर में बहती हैं।',
    upsc_trap_en:
      'Watch the range order (N→S): Vindhya → Narmada Rift → Satpura (Horst) → Tapi Rift → Ajanta/Satmala. Also note Damodar flows EAST through a rift valley in Chota Nagpur.',
    upsc_trap_hi:
      'उत्तर से दक्षिण क्रम याद रखें: विंध्य → नर्मदा भ्रंश → सतपुड़ा (हॉर्स्ट) → तापी भ्रंश → अजंता। दामोदर भी भ्रंश घाटी में बहती है, पर पूर्व की ओर।',
    indian_examples: ['Narmada', 'Tapi', 'Damodar', 'Satpura', 'Vindhya'],
    pyq_hint: 'Repeatedly tested in UPSC 2013 & N→S Range-River Sequence PYQs',
    match_keywords: [
      'rift valley',
      'west-flowing',
      'west flowing',
      'narmada',
      'tapi',
      'tapti',
      'damodar',
      'mahi',
      'arabian sea',
      'satpura',
      'vindhya',
    ],
  },
  {
    slug: 'estuary-vs-delta',
    category: 'rivers',
    term_en: 'Estuary vs Delta',
    term_hi: 'ज्वारनदमुख बनाम डेल्टा (Estuary vs Delta)',
    short_def_en:
      'An estuary is a funnel-shaped tidal river mouth where fresh and sea water mix without silt build-up; a delta is a triangular alluvial fan built where slow rivers deposit heavy sediment.',
    short_def_hi:
      'ज्वारनदमुख वह कीपाकार ज्वारीय मुहाना है जहाँ अवसाद जमा नहीं होता; डेल्टा वह त्रिभुजाकार जलोढ़ मैदान है जो धीमी नदियों द्वारा भारी गाद जमा करने से बनता है।',
    upsc_trap_en:
      'Narmada and Tapi form estuaries (NOT deltas) because they traverse hard basalt/crystalline rift rocks with little silt, steeper gradients, and strong Arabian Sea tides.',
    upsc_trap_hi:
      'नर्मदा और तापी डेल्टा नहीं बल्कि ज्वारनदमुख बनाती हैं क्योंकि कठोर चट्टानों से कम गाद मिलती है, ढाल तीव्र है और अरब सागर में ज्वारीय प्रभाव अधिक है।',
    indian_examples: [
      'Narmada',
      'Tapi',
      'Sundarbans',
      'Godavari',
      'Mahanadi',
      'Krishna',
      'Kaveri',
    ],
    pyq_hint: 'High-frequency Prelims concept on East vs West Coast Rivers',
    match_keywords: [
      'estuary',
      'estuaries',
      'delta',
      'deltas',
      'sundarbans',
      'narmada',
      'tapi',
      'mahanadi',
      'godavari',
      'krishna',
      'kaveri',
      'zuari',
      'mandovi',
      'gulf of khambhat',
    ],
  },
  {
    slug: 'braided-channel-islands',
    category: 'rivers',
    term_en: 'Braided Channel & Riverine Islands',
    term_hi: 'गुंफित जलमार्ग एवं नदी द्वीप (Braided Channel)',
    short_def_en:
      'A network of interwoven river channels separated by temporary sandbars and islands formed when a heavily sediment-laden river enters a wide, gently sloping valley.',
    short_def_hi:
      'जब अत्यधिक गाद वाली नदी चौड़ी और मंद ढाल वाली घाटी में प्रवेश करती है, तो रेत के टीलों व द्वीपों के बीच कई परस्पर गुँथी धाराओं में बँट जाती है।',
    upsc_trap_en:
      'Brahmaputra is famously braided in the Assam Valley, forming Majuli (India’s largest inhabited river island & first island district)—not at its Tibetan Tsangpo gorge stage.',
    upsc_trap_hi:
      'ब्रह्मपुत्र असम घाटी में गुंफित होकर माजुली (भारत का सबसे बड़ा आबाद नदी द्वीप) बनाती है—तिब्बत की त्सांगपो गॉर्ज अवस्था में नहीं।',
    indian_examples: ['Brahmaputra', 'Majuli', 'Assam Valley', 'Kosi'],
    pyq_hint: 'Linked with Brahmaputra Valley, Majuli & River Geomorphology PYQs',
    match_keywords: [
      'braided',
      'riverine island',
      'river island',
      'majuli',
      'brahmaputra',
      'sandbar',
      'assam valley',
      'dibru-saikhowa',
      'kaziranga',
    ],
  },
  {
    slug: 'drainage-patterns',
    category: 'rivers',
    term_en: 'Drainage Patterns (Dendritic, Radial, Trellis, Centripetal)',
    term_hi: 'अपवाह प्रतिरूप (वृक्षाकार, अरीय, जालीनुमा, अभिकेंद्रीय)',
    short_def_en:
      'Geometric arrangement of a river and its tributaries shaped by rock hardness and slope: Dendritic (tree-like), Radial (outward from dome), Trellis (right-angle joins), and Centripetal (inward into a basin).',
    short_def_hi:
      'चट्टानों व ढाल के अनुसार नदी-तंत्र की आकृति: वृक्षाकार (शाखावत), अरीय (शिखर से चारों ओर), जालीनुमा (समकोण पर मिलन) और अभिकेंद्रीय (बेसिन के केंद्र की ओर)।',
    upsc_trap_en:
      'Amarkantak Plateau is the textbook Radial example (Narmada flows W, Son flows N/NE; Johilla/Mahanadi nearby), while Loktak Lake (Manipur) and Ladakh basins show Centripetal drainage.',
    upsc_trap_hi:
      'अमरकंटक पठार अरीय अपवाह का मानक उदाहरण है (नर्मदा पश्चिम, सोन उत्तर-पूर्व), जबकि मणिपुर की लोकतक झील अभिकेंद्रीय अपवाह दर्शाती है।',
    indian_examples: ['Amarkantak', 'Narmada', 'Son', 'Loktak Lake', 'Ganga'],
    pyq_hint: 'Direct NCERT Class 11 Drainage System terminology question',
    match_keywords: [
      'dendritic',
      'radial',
      'trellis',
      'centripetal',
      'drainage pattern',
      'amarkantak',
      'son river',
      'loktak',
      'maikal',
    ],
  },
  {
    slug: 'inland-endorheic-drainage',
    category: 'rivers',
    term_en: 'Inland / Endorheic Drainage',
    term_hi: 'अंतःस्थलीय अपवाह तंत्र (Inland Drainage)',
    short_def_en:
      'A closed drainage system in which rivers evaporate or terminate in desert marshes or salt lakes without ever reaching an ocean or open sea.',
    short_def_hi:
      'वह बंद अपवाह तंत्र जिसमें नदियाँ समुद्र तक पहुँचे बिना ही मरुस्थलीय दलदल, रेत या खारी झीलों में विलीन हो जाती हैं।',
    upsc_trap_en:
      'Luni is India’s largest ephemeral inland river draining into the marshy Rann of Kutch (NOT the Arabian Sea directly); Ghaggar and rivers into Sambhar Lake are also endorheic.',
    upsc_trap_hi:
      'लूनी भारत की सबसे बड़ी अंतःस्थलीय नदी है जो कच्छ के रण में विलीन हो जाती है (सीधे अरब सागर में नहीं); घग्गर व सांभर बेसिन भी इसी श्रेणी में आते हैं।',
    indian_examples: ['Luni', 'Rann of Kutch', 'Ghaggar', 'Sambhar Lake'],
    pyq_hint: 'Tested in UPSC Prelims 2010 & Arid Rajasthan Drainage PYQs',
    match_keywords: [
      'endorheic',
      'inland drainage',
      'luni',
      'rann of kutch',
      'ghaggar',
      'sambhar',
      'ephemeral',
      'pangong',
      'tso moriri',
    ],
  },
  {
    slug: 'water-divide',
    category: 'rivers',
    term_en: 'Water Divide',
    term_hi: 'जल-विभाजक (Water Divide)',
    short_def_en:
      'An elevated upland, ridge, or mountain crest that separates two adjacent river drainage basins so rainfall flows into opposite sea/river systems.',
    short_def_hi:
      'वह उच्च भूमि, कटक या पर्वत श्रेणी जो दो संलग्न नदी बेसिनों को अलग करती है जिससे वर्षा जल विपरीत दिशाओं में प्रवाहित होता है।',
    upsc_trap_en:
      'India’s primary water divide runs along Delhi Ridge–Ambala (splitting Indus & Ganga), Aravalli, Vindhya, Satpura, and Western Ghats—Ambala itself is a gentle upland, not a tall mountain.',
    upsc_trap_hi:
      'भारत का मुख्य जल-विभाजक दिल्ली कटक–अंबाला (सिंधु व गंगा को अलग करता), अरावली, विंध्य, सतपुड़ा और पश्चिमी घाट से गुजरता है—अंबाला पर्वत नहीं बल्कि उच्च मैदान है।',
    indian_examples: [
      'Western Ghats',
      'Aravalli',
      'Vindhya',
      'Satpura',
      'Baghelkhand',
    ],
    pyq_hint: 'NCERT Class 9 & 11 Water Divide map-based Prelims concept',
    match_keywords: [
      'water divide',
      'watershed',
      'ambala',
      'delhi ridge',
      'baghelkhand',
      'western ghats',
      'aravalli',
      'drainage basin',
    ],
  },
  {
    slug: 'river-gorge-v-valley',
    category: 'rivers',
    term_en: 'River Gorge & V-Shaped Valley',
    term_hi: 'महाखड्ड (गॉर्ज) एवं V-आकार की घाटी (Gorge)',
    short_def_en:
      'A deep, narrow, steep-walled valley carved by intense vertical downcutting during a river’s youthful high-gradient stage.',
    short_def_hi:
      'नदी की युवावस्था में तीव्र ढाल के कारण ऊर्ध्वाधर अपरदन से निर्मित गहरी, संकरी और खड़ी दीवारों वाली घाटी।',
    upsc_trap_en:
      'Gorges are NOT exclusive to the Himalayas: Peninsular rivers also cut iconic gorges—e.g., Narmada at Bhedaghat (Marble Rocks), Mahanadi at Satkosia Gorge, and Krishna at Srisailam.',
    upsc_trap_hi:
      'गॉर्ज केवल हिमालय तक सीमित नहीं हैं: प्रायद्वीपीय नदियाँ भी प्रसिद्ध गॉर्ज बनाती हैं—जैसे भेड़ाघाट (नर्मदा), सतकोसिया (महानदी) और श्रीशैलम (कृष्णा)।',
    indian_examples: [
      'Indus',
      'Brahmaputra',
      'Narmada',
      'Mahanadi',
      'Krishna',
    ],
    pyq_hint: 'Linked with Gandikota, Satkosia, Dihang & Indus Gorge PYQs',
    match_keywords: [
      'gorge',
      'canyon',
      'v-shaped',
      'dihang',
      'satkosia',
      'bhedaghat',
      'marble rocks',
      'gandikota',
      'nanga parbat',
      'srisailam',
    ],
  },
  {
    slug: 'alluvial-fan-piedmont',
    category: 'rivers',
    term_en: 'Alluvial Fan & Piedmont Plain',
    term_hi: 'जलोढ़ पंख एवं गिरिपाद मैदान (Alluvial Fan)',
    short_def_en:
      'A cone- or fan-shaped deposit of coarse gravel and sand dumped abruptly where a fast mountain stream exits a narrow gorge onto a flat foothill plain.',
    short_def_hi:
      'पर्वतीय संकरी घाटी से निकलकर समतल मैदान में प्रवेश करते ही वेग घटने से नदी द्वारा गिरिपाद में जमा कंकड़-पत्थर का पंखाकार निक्षेप।',
    upsc_trap_en:
      'Coalescing alluvial fans along the Shiwalik foothills create the porous Bhabar piedmont zone; Kosi’s massive megafan in Bihar explains its notorious frequent channel shifting.',
    upsc_trap_hi:
      'शिवालिक के गिरिपाद में आपस में मिले जलोढ़ पंख ही सरंध्र भाबर पेटी बनाते हैं; बिहार में कोसी का विशाल मेगाफैन उसके बार-बार मार्ग बदलने का प्रमुख कारण है।',
    indian_examples: ['Kosi', 'Shiwalik', 'Ganga', 'Teesta'],
    pyq_hint: 'Connected to Himalayan Foothills & Kosi Shifting Channels',
    match_keywords: [
      'alluvial fan',
      'megafan',
      'piedmont',
      'foothills',
      'shiwalik',
      'siwalik',
      'kosi',
    ],
  },
  {
    slug: 'doab-panch-prayag',
    category: 'rivers',
    term_en: 'Doab & Panch Prayag',
    term_hi: 'दोआब एवं पंच प्रयाग (Doab & Panch Prayag)',
    short_def_en:
      'A Doab is fertile alluvial land lying between two converging rivers; Panch Prayag are the five sacred Uttarakhand confluences where Himalayan rivers join the Alaknanda before forming the Ganga.',
    short_def_hi:
      'दोआब दो मिलती नदियों के बीच की उपजाऊ भूमि है; पंच प्रयाग उत्तराखंड के पाँच संगम हैं जहाँ हिमालयी नदियाँ अलकनंदा में मिलकर आगे गंगा बनाती हैं।',
    upsc_trap_en:
      'Memorize Panch Prayag N→S: Vishnuprayag (Dhauliganga) → Nandaprayag (Nandakini) → Karnaprayag (Pindar) → Rudraprayag (Mandakini) → Devprayag (Bhagirathi). Punjab Doabs S→N: Bist, Bari, Rachna, Chaj, Sindh Sagar.',
    upsc_trap_hi:
      'पंच प्रयाग क्रम (उत्तर→दक्षिण): विष्णुप्रयाग (धौलीगंगा) → नंदप्रयाग (नंदाकिनी) → कर्णप्रयाग (पिंडर) → रुद्रप्रयाग (मंदाकिनी) → देवप्रयाग (भागीरथी)।',
    indian_examples: ['Ganga', 'Beas', 'Sutlej', 'Ravi', 'Chenab', 'Jhelum'],
    pyq_hint: 'Classic UPSC Prelims sequence & pair-matching favourite',
    match_keywords: [
      'doab',
      'panch prayag',
      'devprayag',
      'rudraprayag',
      'karnaprayag',
      'vishnuprayag',
      'nandaprayag',
      'alaknanda',
      'bhagirathi',
      'mandakini',
      'bist',
      'bari',
      'rachna',
      'chaj',
    ],
  },
  {
    slug: 'river-capture-piracy',
    category: 'rivers',
    term_en: 'River Capture / Piracy',
    term_hi: 'नदी अपहरण (River Capture / Piracy)',
    short_def_en:
      'A geomorphic process where a steeper, more actively eroding stream cuts back headward across a water divide and diverts the headwaters of an adjacent river into its own channel.',
    short_def_hi:
      'वह भू-आकृतिक प्रक्रिया जिसमें तीव्र ढाल वाली नदी शीर्षवर्ती अपरदन द्वारा जल-विभाजक को काटकर पड़ोसी नदी के ऊपरी जल को अपनी धारा में मोड़ लेती है।',
    upsc_trap_en:
      'At the sharp “elbow of capture”, the beheaded downstream river becomes an underfit stream; geologists use river capture to explain the sudden bends of Himalayan rivers like Teesta, Yamuna–Saraswati shifts, and Lohit/Dihang.',
    upsc_trap_hi:
      'अपहरण के मोड़ (elbow of capture) के बाद कटी हुई निचली नदी क्षीण हो जाती है; हिमालयी अपवाह विकास और यारलुंग-ब्रह्मपुत्र/यमुना मार्ग परिवर्तन को इससे समझाया जाता है।',
    indian_examples: ['Brahmaputra', 'Teesta', 'Yamuna', 'Chambal'],
    pyq_hint: 'Linked with Drainage Evolution & Wind Gap concepts in Physical Geography',
    match_keywords: [
      'river capture',
      'river piracy',
      'headward erosion',
      'elbow of capture',
      'wind gap',
      'underfit',
    ],
  },

  // ============================================================================
  // 2. MOUNTAINS, PASSES & PLAINS (9 concepts)
  // ============================================================================
  {
    slug: 'syntaxial-bend',
    category: 'landforms',
    term_en: 'Syntaxial Bend',
    term_hi: 'अक्षसंघीय मोड़ (Syntaxial Bend)',
    short_def_en:
      'Sharp southward hairpin bends at both ends of the Himalayan arc caused by the north-moving Indian Plate colliding against rigid corner blocks.',
    short_def_hi:
      'भारतीय प्लेट के उत्तर की ओर टकराव से हिमालय चाप के दोनों सिरों पर दक्षिण की ओर बने तीखे हेयरपिन मोड़।',
    upsc_trap_en:
      'Western syntaxial bend occurs near Nanga Parbat (Indus turns south), and Eastern syntaxial bend occurs near Namcha Barwa (Yarlung Tsangpo makes a U-turn as Siang/Brahmaputra into Arunachal).',
    upsc_trap_hi:
      'पश्चिमी अक्षसंघीय मोड़ नंगा पर्वत के पास (सिंधु दक्षिण मुड़ती है) और पूर्वी मोड़ नामचा बरवा के पास (यारलुंग त्सांगपो अरुणाचल में सियांग/ब्रह्मपुत्र बनकर मुड़ती है) स्थित है।',
    indian_examples: ['Namcha Barwa', 'Himalayas', 'Brahmaputra', 'Indus'],
    pyq_hint: 'Direct UPSC Prelims 2011 & Himalayan Arc Tectonics PYQ',
    match_keywords: [
      'syntaxial',
      'hairpin bend',
      'namcha barwa',
      'nanga parbat',
      'u-turn',
      'purvanchal',
      'arakan yoma',
    ],
  },
  {
    slug: 'bhabar-terai-bhangar-khadar',
    category: 'landforms',
    term_en: 'Bhabar, Terai, Bhangar & Khadar',
    term_hi: 'भाबर, तराई, बांगर एवं खादर (Northern Plains Zones)',
    short_def_en:
      'Four parallel N→S belts of the Northern Plains: Bhabar (porous pebble belt where streams vanish), Terai (marshy re-emergence zone), Bhangar (older upland alluvium with Kankar), and Khadar (new fertile floodplain).',
    short_def_hi:
      'उत्तर भारत के मैदान की चार समानांतर पेटियाँ (उत्तर→दक्षिण): भाबर (पथरीली सरंध्र पट्टी जहाँ नदियाँ लुप्त होती हैं), तराई (दलदली पुनः प्रकट क्षेत्र), बांगर (कंकड़ युक्त पुरानी जलोढ़) और खादर (नई उपजाऊ जलोढ़)।',
    upsc_trap_en:
      'Streams disappear underground in Bhabar (NOT Terai) and re-emerge in Terai, making Terai lush and swampy (home to Dudhwa, Valmiki, Kaziranga-like grasslands). Khadar is renewed annually by floods, Bhangar is not.',
    upsc_trap_hi:
      'नदियाँ भाबर में भूमिगत होती हैं (तराई में नहीं) और तराई में पुनः प्रकट होकर दलदली क्षेत्र बनाती हैं। खादर हर वर्ष बाढ़ से नवीन होती है, बांगर नहीं।',
    indian_examples: ['Dudhwa', 'Corbett', 'Valmiki', 'Ganga'],
    pyq_hint: 'High-yield NCERT Northern Plains N→S ordering & soil properties PYQ',
    match_keywords: [
      'bhabar',
      'terai',
      'bhangar',
      'khadar',
      'kankar',
      'dudhwa',
      'valmiki',
      'pilibhit',
      'corbett',
      'alluvial plain',
    ],
  },
  {
    slug: 'karewas',
    category: 'landforms',
    term_en: 'Karewas',
    term_hi: 'करेवा (Karewas)',
    short_def_en:
      'Thick, flat-topped lacustrine (ancient lake-bed) and glacio-fluvial clay deposits found in the Kashmir Valley between the Pir Panjal and Greater Himalayas.',
    short_def_hi:
      'पीर पंजाल और महान हिमालय के बीच कश्मीर घाटी में पाए जाने वाले प्राचीन झील व हिमनदीय चिकनी मिट्टी के समतल निक्षेप।',
    upsc_trap_en:
      'Karewas are famous specifically for cultivating Zafran (GI-tagged Kashmiri Saffron), almonds, and walnuts—and they explain why Jhelum meanders in its youth stage.',
    upsc_trap_hi:
      'करेवा विशेष रूप से ज़ाफ़रान (कश्मीरी केसर), बादाम व अखरोट की खेती के लिए प्रसिद्ध हैं—और यही झेलम के युवावस्था विसर्प का कारण भी हैं।',
    indian_examples: ['Jhelum', 'Wular', 'Pir Panjal', 'Zoji La'],
    pyq_hint: 'Classic NCERT Class 11 Kashmir Himalayas Prelims fact',
    match_keywords: [
      'karewa',
      'karewas',
      'zafran',
      'saffron',
      'lacustrine',
      'kashmir valley',
      'pir panjal',
      'pampore',
    ],
  },
  {
    slug: 'duns-and-duars',
    category: 'landforms',
    term_en: 'Duns & Duars',
    term_hi: 'दून एवं द्वार (Duns & Duars)',
    short_def_en:
      'Duns are flat longitudinal valleys between the Lesser Himalayas and Shiwaliks in the west (e.g., Dehradun); in Sikkim–Darjeeling–Assam, Shiwaliks give way to fertile alluvial floodplains called Duars.',
    short_def_hi:
      'दून पश्चिमी हिमालय में लघु हिमालय व शिवालिक के बीच की अनुदैर्ध्य घाटियाँ हैं (जैसे देहरादून); पूर्वी हिमालय (सिक्किम-दार्जिलिंग-असम) में शिवालिक के स्थान पर उपजाऊ द्वार मैदान मिलते हैं।',
    upsc_trap_en:
      'Duars ("doors" to Bhutan) are prized for Tea plantations due to gentle slopes, heavy rainfall, and well-drained acidic soil—do not swap Western Duns with Eastern Duars.',
    upsc_trap_hi:
      'द्वार (भूटान के प्रवेश द्वार) पूर्वी हिमालय में चाय बागानों के लिए प्रसिद्ध हैं—पश्चिमी दून और पूर्वी द्वार को आपस में न बदलें।',
    indian_examples: ['Corbett', 'Himalayas', 'Buxa', 'Manas'],
    pyq_hint: 'Frequently tested in Regional Divisions of Himalayas PYQs',
    match_keywords: [
      'dun',
      'duns',
      'duar',
      'duars',
      'dehradun',
      'patli dun',
      'kotli dun',
      'darjeeling',
      'buxa',
      'tea garden',
    ],
  },
  {
    slug: 'fold-vs-block-mountains',
    category: 'landforms',
    term_en: 'Fold vs Block Mountains (Horst & Graben)',
    term_hi: 'वलित बनाम भ्रंशोत्थ पर्वत (Fold vs Block Mountains)',
    short_def_en:
      'Fold mountains form by compressional buckling of crustal plates (Himalayas); Block mountains (Horsts) rise between parallel faults while down-dropped blocks form rift valleys (Grabens).',
    short_def_hi:
      'वलित पर्वत प्लेटों के संपीड़न से मुड़ने पर बनते हैं (हिमालय); भ्रंशोत्थ पर्वत (हॉर्स्ट) समानांतर भ्रंशों के बीच ऊपर उठने से और धँसा भाग भ्रंश घाटी (ग्राबेन) बनाता है।',
    upsc_trap_en:
      'Satpura is India’s textbook Block Mountain (Horst) flanked by Narmada & Tapi Grabens; Aravalli is an Old Fold / Residual mountain (NOT young fold); Western Ghats are largely a faulted escarpment, not true fold mountains.',
    upsc_trap_hi:
      'सतपुड़ा भारत का मानक ब्लॉक पर्वत (हॉर्स्ट) है; अरावली प्राचीन वलित/अवशिष्ट पर्वत है (नवीन नहीं); पश्चिमी घाट मुख्यतः भ्रंश कगार हैं, वास्तविक वलित पर्वत नहीं।',
    indian_examples: [
      'Himalayas',
      'Satpura',
      'Vindhya',
      'Aravalli',
      'Western Ghats',
    ],
    pyq_hint: 'Core Geomorphology classification tested in Mountain Types PYQs',
    match_keywords: [
      'fold mountain',
      'young fold',
      'old fold',
      'block mountain',
      'horst',
      'graben',
      'escarpment',
      'residual',
      'satpura',
      'vindhya',
      'aravalli',
      'himalayas',
    ],
  },
  {
    slug: 'rain-shadow-zone',
    category: 'landforms',
    term_en: 'Rain Shadow Zone (Orographic Rainfall)',
    term_hi: 'वृष्टि छाया क्षेत्र (Rain Shadow Zone)',
    short_def_en:
      'A dry leeward region behind a mountain barrier where descending air warms adiabatically and loses moisture after heavy orographic rain on the windward slope.',
    short_def_hi:
      'पर्वत के पवन-विमुख ढाल पर स्थित शुष्क क्षेत्र, जहाँ पवन-अभिमुख ढाल पर भारी पर्वतीय वर्षा के बाद नीचे उतरती हवा गर्म व शुष्क हो जाती है।',
    upsc_trap_en:
      'Because the Western Ghats block the SW Monsoon, Mumbai/Konkan/Malabar get >250 cm rain while Pune, Marathwada, Vidarbha, and Rayalaseema sit in the rain shadow; Shillong lies in the Khasi rain shadow behind Cherrapunji/Mawsynram.',
    upsc_trap_hi:
      'पश्चिमी घाट के कारण कोंकण-मालाबार में भारी वर्षा होती है, जबकि पुणे, मराठवाड़ा व रायलसीमा वृष्टि छाया में हैं; शिलॉन्ग भी खासी पहाड़ियों के वृष्टि छाया क्षेत्र में है।',
    indian_examples: ['Western Ghats', 'Deccan Plateau', 'Nilgiri', 'Meghalaya'],
    pyq_hint: 'Tested in Indian Monsoon Rainfall Distribution PYQs',
    match_keywords: [
      'rain shadow',
      'orographic',
      'leeward',
      'windward',
      'western ghats',
      'sahyadri',
      'vidarbha',
      'marathwada',
      'mawsynram',
      'cherrapunji',
      'shillong',
      'deccan',
    ],
  },
  {
    slug: 'bugyals-and-marg',
    category: 'landforms',
    term_en: 'Bugyals & Marg',
    term_hi: 'बुग्याल एवं मर्ग (Alpine Summer Meadows)',
    short_def_en:
      'High-altitude alpine summer grasslands situated above the timberline and below the permanent snowline in the Himalayas, used for seasonal transhumance grazing.',
    short_def_hi:
      'हिमालय में वृक्ष-रेखा से ऊपर और हिम-रेखा से नीचे स्थित उच्च ऊँचाई के अल्पाइन चरागाह, जिनका उपयोग मौसमी पशुचारण के लिए होता है।',
    upsc_trap_en:
      'Match states accurately: Bugyals = Uttarakhand (e.g., Dayara, Bedni, Auli; Bhotiya pastoralists) and Marg = Jammu & Kashmir (e.g., Gulmarg, Sonamarg; Gujjars & Bakarwals).',
    upsc_trap_hi:
      'सही राज्य मिलान: बुग्याल = उत्तराखंड (दयारा, बेदनी; भोटिया जनजाति) और मर्ग = जम्मू-कश्मीर (गुलमर्ग, सोनमर्ग; गुज्जर-बकरवाल)।',
    indian_examples: ['Nanda Devi', 'Valley of Flowers', 'Zoji La'],
    pyq_hint: 'NCERT Class 11 Himachal & Uttarakhand Himalayas PYQ favourite',
    match_keywords: [
      'bugyal',
      'bugyals',
      'marg',
      'gulmarg',
      'sonamarg',
      'alpine meadow',
      'transhumance',
      'bhotiya',
      'gujjar',
      'bakarwals',
      'nanda devi',
      'valley of flowers',
    ],
  },
  {
    slug: 'mountain-pass-la-ghat',
    category: 'landforms',
    term_en: 'Mountain Pass (La / Ghat)',
    term_hi: 'पर्वतीय दर्रा (ला / घाट — Mountain Pass)',
    short_def_en:
      'A navigable low saddle or gap across a mountain barrier—called “La” in the Himalayas and “Ghat” or “Gap” in the Western Ghats—serving as historic trade and river-entry corridors.',
    short_def_hi:
      'पर्वत श्रेणी को पार करने का प्राकृतिक संकरा मार्ग—जिसे हिमालय में "ला" और पश्चिमी घाट में "घाट" या "गैप" कहा जाता है।',
    upsc_trap_en:
      'Key UPSC pairs: Zoji La (Greater Himalayas, Srinagar–Leh), Shipki La (Himachal, Sutlej entry), Nathu La & Jelep La (Sikkim–Chumbi), and Western Ghats N→S: Thal Ghat → Bhor Ghat → Pal Ghat (Nilgiri–Anaimalai) → Shencottah Gap.',
    upsc_trap_hi:
      'प्रमुख मिलान: जोजी ला (श्रीनगर–लेह), शिपकी ला (हिमाचल, सतलुज प्रवेश), नाथू ला (सिक्किम); पश्चिमी घाट उत्तर→दक्षिण: थालघाट → भोरघाट → पालघाट → शेनकोट्टा।',
    indian_examples: [
      'Zoji La',
      'Shipki La',
      'Nathu La',
      'Palghat',
      'Lipulekh',
      'Khardung La',
    ],
    pyq_hint: 'Asked almost every alternate year in Pass–State–Range Pair PYQs',
    match_keywords: [
      'mountain pass',
      'pass',
      'zoji la',
      'shipki la',
      'nathu la',
      'jelep la',
      'lipulekh',
      'khardung la',
      'sela pass',
      'bomdi la',
      'palghat',
      'palakkad',
      'thalghat',
      'bhorghat',
      'banihal',
      'bara lacha',
      'rohtang',
    ],
  },
  {
    slug: 'deccan-traps',
    category: 'landforms',
    term_en: 'Deccan Traps (Basaltic Lava Plateau)',
    term_hi: 'दक्कन ट्रैप (बेसाल्टिक लावा पठार — Deccan Traps)',
    short_def_en:
      'Step-like (“trappa” = stairs) thick layers of flood basalt formed ~66 million years ago by quiet fissure volcanic eruptions as the Indian Plate drifted over the Reunion Hotspot.',
    short_def_hi:
      'लगभग 6.6 करोड़ वर्ष पूर्व रीयूनियन हॉटस्पॉट के ऊपर भारतीय प्लेट के गुजरने पर दरारी ज्वालामुखी उद्गार से बनी सीढ़ीनुमा बेसाल्ट लावा की परतें।',
    upsc_trap_en:
      'Weathering of Deccan basalt produces self-ploughing Black Regur (cotton) soil rich in iron/lime/magnesia—and it was a fissure eruption (NOT an explosive conical volcano).',
    upsc_trap_hi:
      'दक्कन बेसाल्ट के अपक्षय से स्वतः जुताई वाली काली रेगुर (कपास) मिट्टी बनती है—यह दरारी उद्गार था, विस्फोटक शंक्वाकार ज्वालामुखी नहीं।',
    indian_examples: ['Deccan Plateau', 'Malwa Plateau', 'Lonar'],
    pyq_hint: 'Linked with UPSC 2021 Black Cotton Soil & Cretaceous Volcanism PYQs',
    match_keywords: [
      'deccan trap',
      'deccan traps',
      'basalt',
      'basaltic',
      'fissure eruption',
      'regur',
      'black soil',
      'reunion hotspot',
      'deccan plateau',
      'malwa plateau',
    ],
  },

  // ============================================================================
  // 3. LAKES, WETLANDS & COASTS (8 concepts)
  // ============================================================================
  {
    slug: 'tectonic-lake',
    category: 'wetlands_coasts',
    term_en: 'Tectonic Lake',
    term_hi: 'विवर्तनिक झील (Tectonic Lake)',
    short_def_en:
      'A lake occupying a natural depression created by crustal faulting, folding, or subsidence during tectonic earth movements.',
    short_def_hi:
      'विवर्तनिक भू-संचलनों (भ्रंशन, वलन या धँसाव) से बनी प्राकृतिक द्रोणी में जल भरने से निर्मित झील।',
    upsc_trap_en:
      'Wular Lake in Jammu & Kashmir (fed by Jhelum, a Ramsar site) is India’s largest freshwater lake and is Tectonic in origin—NOT glacial or ox-bow. Pangong Tso and Dal/Nainital basins also have tectonic origins.',
    upsc_trap_hi:
      'जम्मू-कश्मीर की वुलर झील (झेलम द्वारा पोषित) भारत की सबसे बड़ी मीठे पानी की विवर्तनिक झील है—हिमनदीय या गोखुर नहीं।',
    indian_examples: ['Wular', 'Jhelum', 'Pangong Tso'],
    pyq_hint: 'Directly tested in UPSC 2023 Jhelum–Wular Lake Prelims PYQ',
    match_keywords: [
      'tectonic lake',
      'wular',
      'pangong',
      'tso moriri',
      'nainital',
      'bhimtal',
    ],
  },
  {
    slug: 'lagoon-kayal-backwaters',
    category: 'wetlands_coasts',
    term_en: 'Lagoon / Kayal (Backwaters)',
    term_hi: 'लैगून / कयाल (पश्चजल — Lagoon / Kayal)',
    short_def_en:
      'A shallow coastal body of brackish or saline water partially separated from the open sea by a sandbar, spit, or barrier island; called Kayals along the Malabar (Kerala) coast.',
    short_def_hi:
      'बालू रोधिका (सैंडबार) या स्पिट द्वारा खुले समुद्र से आंशिक रूप से अलग उथला खारा तटीय जलाशय; केरल के मालाबार तट पर इन्हें कयाल कहा जाता है।',
    upsc_trap_en:
      'Chilika (Odisha, largest brackish lagoon), Pulicat (Andhra–TN border, separated by Sriharikota barrier island), and Vembanad/Ashtamudi (Kerala Kayals) are lagoons—Kolleru Lake is a FRESHWATER deltaic lake between Godavari & Krishna, NOT a lagoon.',
    upsc_trap_hi:
      'चिल्का, पुलिकट (श्रीहरिकोटा द्वीप द्वारा अलग) व वेम्बनाड लैगून हैं, जबकि कोलेरू झील गोदावरी-कृष्णा के बीच मीठे पानी की डेल्टाई झील है—लैगून नहीं।',
    indian_examples: ['Chilika', 'Pulicat', 'Vembanad', 'Ashtamudi', 'Kolleru'],
    pyq_hint: 'Tested in UPSC Prelims 2023 (Kolleru vs Pulicat vs Chilika) PYQs',
    match_keywords: [
      'lagoon',
      'kayal',
      'kayals',
      'backwater',
      'backwaters',
      'chilika',
      'pulicat',
      'sriharikota',
      'vembanad',
      'ashtamudi',
      'malabar',
      'brackish',
    ],
  },
  {
    slug: 'crater-meteoritic-lake',
    category: 'wetlands_coasts',
    term_en: 'Crater / Meteoritic Impact Lake',
    term_hi: 'क्रेटर / उल्कापिंड प्रभाव झील (Meteoritic Impact Lake)',
    short_def_en:
      'A circular basin lake formed inside a depression blasted out either by a volcanic crater or by a hyper-velocity meteoritic impact.',
    short_def_hi:
      'ज्वालामुखी मुख या उच्च-वेग उल्कापिंड के टकराव से बने वृत्ताकार गड्ढे में निर्मित झील।',
    upsc_trap_en:
      'Lonar Lake (Buldhana, Maharashtra—a Ramsar site) sits in Deccan basalt rock, but was formed by a hyper-velocity METEORITIC IMPACT (not a volcanic vent), making its water uniquely both saline and alkaline (soda lake).',
    upsc_trap_hi:
      'लोनार झील (महाराष्ट्र, रामसर स्थल) दक्कन बेसाल्ट में स्थित है, पर इसका निर्माण ज्वालामुखी से नहीं बल्कि उल्कापिंड के टकराव से हुआ; इसका जल खारा व क्षारीय है।',
    indian_examples: ['Lonar', 'Deccan Plateau'],
    pyq_hint: 'Tested in Ramsar Wetlands & Geo-Heritage Sites PYQs',
    match_keywords: [
      'crater lake',
      'meteoritic',
      'meteorite',
      'impact crater',
      'lonar',
      'buldhana',
      'soda lake',
      'alkaline lake',
    ],
  },
  {
    slug: 'phumdis-floating-biomass',
    category: 'wetlands_coasts',
    term_en: 'Phumdis (Floating Biomass)',
    term_hi: 'फुमदी (तैरता जैव-द्रव्यमान — Phumdis)',
    short_def_en:
      'Heterogeneous floating mats of vegetation, soil, and organic matter at various stages of decomposition found on Loktak Lake in Manipur.',
    short_def_hi:
      'मणिपुर की लोकतक झील पर तैरने वाले वनस्पति, मिट्टी और कार्बनिक पदार्थों के घने प्राकृतिक द्वीपनुमा समूह।',
    upsc_trap_en:
      'Keibul Lamjao National Park on Loktak Lake is the world’s ONLY floating National Park and the last natural habitat of the Endangered Sangai (Brow-antlered / Dancing Deer).',
    upsc_trap_hi:
      'लोकतक झील पर स्थित केबुल लामजाओ विश्व का एकमात्र तैरता राष्ट्रीय उद्यान है और संकटग्रस्त संगाई (डांसिंग हिरण) का अंतिम प्राकृतिक आवास है।',
    indian_examples: ['Loktak Lake', 'Keibul Lamjao'],
    pyq_hint: 'Repeatedly tested in UPSC Prelims Ecology & Ramsar PYQs',
    match_keywords: [
      'phumdi',
      'phumdis',
      'floating national park',
      'loktak',
      'keibul lamjao',
      'sangai',
      'brow-antlered',
      'manipur',
    ],
  },
  {
    slug: 'montreux-record',
    category: 'wetlands_coasts',
    term_en: 'Montreux Record',
    term_hi: 'मॉन्ट्रेक्स रिकॉर्ड (Montreux Record)',
    short_def_en:
      'A voluntary register maintained under the Ramsar Convention listing wetlands of international importance where ecological character has changed or is likely to change due to human interference or pollution.',
    short_def_hi:
      'रामसर कन्वेंशन के अंतर्गत उन अंतर्राष्ट्रीय महत्व की आर्द्रभूमियों की सूची जिनका पारिस्थितिक स्वरूप मानवीय हस्तक्षेप या प्रदूषण से बदल रहा है।',
    upsc_trap_en:
      'Currently ONLY TWO Indian wetlands are on the Montreux Record: Keoladeo National Park (Rajasthan) and Loktak Lake (Manipur). Chilika Lake was REMOVED in 2002 after successful siltation restoration.',
    upsc_trap_hi:
      'वर्तमान में भारत के केवल दो स्थल मॉन्ट्रेक्स रिकॉर्ड में हैं: केवलादेव राष्ट्रीय उद्यान (राजस्थान) और लोकतक झील (मणिपुर)। चिल्का झील को 2002 में हटा दिया गया था।',
    indian_examples: ['Keoladeo', 'Loktak Lake', 'Chilika'],
    pyq_hint: 'Direct UPSC Prelims 2014 & Ramsar Convention PYQ staple',
    match_keywords: [
      'montreux',
      'ramsar',
      'keoladeo',
      'bharatpur',
      'loktak',
      'chilika',
      'wetland',
    ],
  },
  {
    slug: 'submergent-vs-emergent-coast',
    category: 'wetlands_coasts',
    term_en: 'Submergent vs Emergent Coast',
    term_hi: 'निमग्न बनाम उन्मग्न तट (Submergent vs Emergent Coast)',
    short_def_en:
      'A submergent coast forms when land sinks or sea rises, creating narrow indented shelves and deep natural harbours; an emergent coast forms by uplift/deposition, yielding wide coastal plains and deltas.',
    short_def_hi:
      'निमग्न तट भूमि के धँसने से बनता है जिससे गहरे प्राकृतिक बंदरगाह बनते हैं; उन्मग्न तट उत्थान/निक्षेपण से बनता है जिससे चौड़े तटीय मैदान व डेल्टा बनते हैं।',
    upsc_trap_en:
      'India’s West Coast (Konkan & Kanara) is submergent (ideal for deep natural ports like Mumbai, Mormugao, Kochi), EXCEPT the Malabar coast which shows emergent features (Kayals). India’s East Coast (Coromandel/Northern Circars) is emergent with wide deltas and fewer natural harbours.',
    upsc_trap_hi:
      'पश्चिमी तट (कोंकण-कनारा) निमग्न है (मुंबई, मोर्मुगाओ जैसे प्राकृतिक बंदरगाह), पर मालाबार तट उन्मग्न (कयाल) है। पूर्वी तट उन्मग्न है जहाँ चौड़े डेल्टा व कम प्राकृतिक बंदरगाह हैं।',
    indian_examples: [
      'Mumbai',
      'Mormugao',
      'Kochi',
      'Visakhapatnam',
      'Coromandel',
    ],
    pyq_hint: 'Core NCERT Class 11 Coastal Plains & Major Ports Prelims concept',
    match_keywords: [
      'submergent',
      'emergent',
      'konkan',
      'coromandel',
      'malabar',
      'natural harbour',
      'natural harbor',
      'mormugao',
      'mumbai port',
      'jnpt',
      'kandla',
      'visakhapatnam',
      'paradip',
      'chennai port',
    ],
  },
  {
    slug: 'coral-atoll-vs-volcanic-island',
    category: 'wetlands_coasts',
    term_en: 'Coral Atoll vs Volcanic Island',
    term_hi: 'प्रवाल द्वीप (एटॉल) बनाम ज्वालामुखीय द्वीप',
    short_def_en:
      'Coral atolls are low-lying ring-shaped reefs built by calcium-secreting marine polyps around lagoons; volcanic islands emerge directly from seafloor volcanism or subduction arcs.',
    short_def_hi:
      'प्रवाल एटॉल समुद्री पॉलिप जीवों के कैल्शियम कंकाल से लैगून के चारों ओर बने निम्न द्वीप हैं; ज्वालामुखीय द्वीप समुद्री तल के ज्वालामुखी या सबडक्शन चाप से बनते हैं।',
    upsc_trap_en:
      'Lakshadweep consists of coral atolls (NOT volcanic), while Andaman & Nicobar are primarily elevated peaks of the submerged Arakan Yoma mountain chain—with Barren Island (India’s ONLY active volcano) and Narcondam (dormant volcano) on the eastern volcanic arc.',
    upsc_trap_hi:
      'लक्षद्वीप प्रवाल द्वीप हैं (ज्वालामुखीय नहीं), जबकि अंडमान-निकोबार अराकान योमा का निमग्न विस्तार हैं—बैरन द्वीप भारत का एकमात्र सक्रिय और नारकोंडम सुसुप्त ज्वालामुखी है।',
    indian_examples: [
      'Lakshadweep',
      'Barren Island',
      'Andaman',
      'Nicobar',
      'Gulf of Mannar',
    ],
    pyq_hint: 'Tested in UPSC Prelims 2018 (Barren Island) & Coral Reef PYQs',
    match_keywords: [
      'atoll',
      'coral',
      'lakshadweep',
      'barren island',
      'narcondam',
      'andaman',
      'nicobar',
      'arakan yoma',
      'volcanic island',
      'minicoy',
    ],
  },
  {
    slug: 'strait-channel-isthmus',
    category: 'wetlands_coasts',
    term_en: 'Strait vs Channel vs Isthmus',
    term_hi: 'जलडमरूमध्य, चैनल एवं स्थलडमरूमध्य (Strait, Channel & Isthmus)',
    short_def_en:
      'A Strait is a narrow natural waterway linking two seas; a Channel is a wider maritime passage between landmasses; an Isthmus is a narrow strip of land joining two larger landmasses.',
    short_def_hi:
      'जलडमरूमध्य दो सागरों को जोड़ने वाला संकरा जलमार्ग है; चैनल अपेक्षाकृत चौड़ा समुद्री मार्ग है; स्थलडमरूमध्य दो भूभागों को जोड़ने वाली संकरी स्थलीय पट्टी है।',
    upsc_trap_en:
      'Must-memorize Indian Channels: 10° Channel (Little Andaman & Car Nicobar), Duncan Passage (South Andaman & Little Andaman), 9° Channel (Minicoy & main Lakshadweep), 8° Channel (Minicoy & Maldives), Palk Strait (India & Sri Lanka).',
    upsc_trap_hi:
      'अवश्य याद रखें: 10° चैनल (लिटिल अंडमान–कार निकोबार), डंकन पास (साउथ–लिटिल अंडमान), 9° चैनल (मिनिकॉय–लक्षद्वीप), 8° चैनल (मिनिकॉय–मालदीव), पाक जलडमरूमध्य (भारत–श्रीलंका)।',
    indian_examples: [
      'Andaman',
      'Nicobar',
      'Lakshadweep',
      'Palk Strait',
      'Malacca',
    ],
    pyq_hint: 'Direct UPSC Prelims 2014 (10° Channel) & Maritime Chokepoints PYQs',
    match_keywords: [
      'strait',
      'channel',
      'isthmus',
      '10 degree',
      'ten degree',
      '9 degree',
      '8 degree',
      'duncan passage',
      'palk strait',
      'malacca',
      'hormuz',
      'bab-el-mandeb',
      'gibraltar',
      'bosporus',
      'minicoy',
    ],
  },

  // ============================================================================
  // 4. PROTECTED AREAS & GEO-ECOLOGY (6 concepts)
  // ============================================================================
  {
    slug: 'national-park-vs-wildlife-sanctuary',
    category: 'ecology',
    term_en: 'National Park vs Wildlife Sanctuary',
    term_hi: 'राष्ट्रीय उद्यान बनाम वन्यजीव अभयारण्य (NP vs WLS)',
    short_def_en:
      'Both are notified under the Wildlife (Protection) Act, 1972; National Parks enforce strict habitat protection barring grazing and private rights, whereas Wildlife Sanctuaries may permit regulated grazing or local rights.',
    short_def_hi:
      'दोनों वन्यजीव (संरक्षण) अधिनियम 1972 के तहत अधिसूचित हैं; राष्ट्रीय उद्यान में चराई व निजी अधिकार पूर्णतः वर्जित हैं, जबकि अभयारण्य में कुछ विनियमित अधिकार संभव हैं।',
    upsc_trap_en:
      'Neither a National Park nor a Wildlife Sanctuary can have its boundaries altered by a state government alone—alteration requires a recommendation of the National Board for Wildlife (NBWL). Also, a WLS can be upgraded to a NP, not vice versa.',
    upsc_trap_hi:
      'राष्ट्रीय उद्यान या अभयारण्य की सीमा में बदलाव केवल राष्ट्रीय वन्यजीव बोर्ड (NBWL) की अनुशंसा पर ही हो सकता है। अभयारण्य को राष्ट्रीय उद्यान में अपग्रेड किया जा सकता है, उल्टा नहीं।',
    indian_examples: ['Jim Corbett', 'Kaziranga', 'Gir', 'Ranthambore', 'Dachigam'],
    pyq_hint: 'Frequent Wildlife Protection Act 1972 Prelims comparison PYQ',
    match_keywords: [
      'national park',
      'wildlife sanctuary',
      'wildlife protection act',
      'nbwl',
      'grazing',
      'tiger reserve',
      'protected area',
    ],
  },
  {
    slug: 'biosphere-reserve-zones',
    category: 'ecology',
    term_en: 'Biosphere Reserve (Core, Buffer, Transition)',
    term_hi: 'बायोस्फीयर रिज़र्व (कोर, बफ़र एवं संक्रमण क्षेत्र)',
    short_def_en:
      'Large landscape conservation areas under UNESCO’s Man and the Biosphere (MAB) framework organized in three concentric zones: strictly protected Core, research/eco-tourism Buffer, and sustainable-use Transition zone.',
    short_def_hi:
      'यूनेस्को MAB कार्यक्रम के तहत तीन संकेंद्रित क्षेत्रों वाला संरक्षण मॉडल: पूर्णतः संरक्षित कोर, शोध/इको-पर्यटन हेतु बफ़र, और सतत मानव उपयोग हेतु संक्रमण क्षेत्र।',
    upsc_trap_en:
      'India has 18 Biosphere Reserves, of which 12 are in UNESCO’s World Network of Biosphere Reserves (WNBR)—not all 18! Nilgiri (1986) was India’s first; Panna was the 12th added to UNESCO WNBR.',
    upsc_trap_hi:
      'भारत में कुल 18 बायोस्फीयर रिज़र्व हैं, जिनमें से केवल 12 यूनेस्को WNBR में शामिल हैं (सभी 18 नहीं)। नीलगिरि (1986) पहला और पन्ना 12वाँ यूनेस्को स्थल है।',
    indian_examples: [
      'Nilgiri',
      'Nanda Devi',
      'Sundarbans',
      'Panna',
      'Nokrek',
      'Agasthyamalai',
    ],
    pyq_hint: 'Repeatedly tested in UPSC Prelims (Nilgiri, Agasthyamalai, Panna BRs)',
    match_keywords: [
      'biosphere reserve',
      'biosphere',
      'core zone',
      'buffer zone',
      'transition zone',
      'mab',
      'wnbr',
      'nilgiri',
      'agasthyamalai',
      'panna',
      'nokrek',
      'similipal',
      'pachmarhi',
      'khangchendzonga',
    ],
  },
  {
    slug: 'mangroves-pneumatophores',
    category: 'ecology',
    term_en: 'Mangroves & Pneumatophores',
    term_hi: 'मैंग्रोव एवं श्वसन मूल (Mangroves & Pneumatophores)',
    short_def_en:
      'Salt-tolerant (halophytic) intertidal coastal forests adapted to waterlogged anaerobic mud via upward-growing breathing roots (pneumatophores), stilt roots, and viviparous seed germination.',
    short_def_hi:
      'खारे ज्वारीय तटों पर उगने वाले लवण-सहिष्णु वन जो ऑक्सीजन-रहित कीचड़ में ऊपर की ओर निकली श्वसन जड़ों (न्यूमैटोफोर) व जरायुज अंकुरण से अनुकूलित होते हैं।',
    upsc_trap_en:
      'West Bengal (Sundarbans) has the largest mangrove cover in India, followed by Gujarat (Kutch); Bhitarkanika (Odisha, Brahmani–Baitarani delta) is India’s second-largest mangrove ecosystem and key Saltwater Crocodile & Olive Ridley site.',
    upsc_trap_hi:
      'भारत में सर्वाधिक मैंग्रोव क्षेत्र पश्चिम बंगाल (सुंदरबन) में है, उसके बाद गुजरात (कच्छ); भितरकनिका (ओडिशा) दूसरा सबसे बड़ा मैंग्रोव पारिस्थितिकी तंत्र है।',
    indian_examples: [
      'Sundarbans',
      'Bhitarkanika',
      'Pichavaram',
      'Coringa',
      'Gulf of Kutch',
    ],
    pyq_hint: 'High-yield Prelims Ecology & ISFR Mangrove Cover PYQ',
    match_keywords: [
      'mangrove',
      'mangroves',
      'pneumatophore',
      'pneumatophores',
      'halophyte',
      'viviparous',
      'sundarbans',
      'bhitarkanika',
      'pichavaram',
      'coringa',
      'point calimere',
    ],
  },
  {
    slug: 'shola-forests',
    category: 'ecology',
    term_en: 'Shola Forests',
    term_hi: 'शोला वन (Shola Forests)',
    short_def_en:
      'Stunted tropical montane evergreen forest patches tucked inside sheltered valleys amid rolling high-altitude grasslands of the southern Western Ghats.',
    short_def_hi:
      'दक्षिणी पश्चिमी घाट की ऊँची पहाड़ियों में विस्तृत घास के मैदानों की सुरक्षित घाटियों में पाए जाने वाले बौने उष्णकटिबंधीय पर्वतीय सदाबहार वन।',
    upsc_trap_en:
      'Shola–grassland mosaics are endemic to the Nilgiris, Anaimalai, and Palani hills (Eravikulam, Silent Valley, Mukurthi—home to Nilgiri Tahr) and act as crucial water sponges feeding peninsular rivers; NOT found in the Himalayas.',
    upsc_trap_hi:
      'शोला-घासभूमि पारिस्थितिकी केवल दक्षिणी पश्चिमी घाट (नीलगिरि, अन्नामलाई, पलानी—नीलगिरि ताहर का आवास) में पाई जाती है, हिमालय में नहीं।',
    indian_examples: ['Nilgiri', 'Silent Valley', 'Eravikulam', 'Anaimalai'],
    pyq_hint: 'Direct NCERT Class 11 Natural Vegetation & Western Ghats PYQ',
    match_keywords: [
      'shola',
      'sholas',
      'montane',
      'nilgiri tahr',
      'eravikulam',
      'silent valley',
      'mukurthi',
      'anaimalai',
      'palani',
      'nilgiri',
    ],
  },
  {
    slug: 'evergreen-vs-deciduous-forests',
    category: 'ecology',
    term_en: 'Tropical Evergreen vs Moist/Dry Deciduous',
    term_hi: 'उष्णकटिबंधीय सदाबहार बनाम पर्णपाती वन',
    short_def_en:
      'Tropical Evergreen forests thrive in >200 cm rain with multi-layered year-round canopies (Rosewood, Mahogany, Ebony); Deciduous (Monsoon) forests grow in 70–200 cm rain and shed leaves in dry summer (Teak, Sal, Sandalwood).',
    short_def_hi:
      'सदाबहार वन >200 सेमी वर्षा वाले क्षेत्रों में वर्षभर हरे रहते हैं (शीशम, महोगनी, आबनूस); पर्णपाती (मानसूनी) वन 70–200 सेमी वर्षा में ग्रीष्म ऋतु में पत्तियाँ गिराते हैं (सागौन, साल, चंदन)।',
    upsc_trap_en:
      'Tropical DECIDUOUS forests cover the LARGEST forest area in India (NOT Evergreen). Evergreen forests are restricted to Western Ghats windward slopes, NE India, and Andaman & Nicobar. Red Sanders is a dry deciduous endemic of Seshachalam (Eastern Ghats).',
    upsc_trap_hi:
      'भारत में सर्वाधिक वन क्षेत्र उष्णकटिबंधीय पर्णपाती वनों का है (सदाबहार का नहीं)। लाल चंदन पूर्वी घाट (शेषाचलम) के शुष्क पर्णपाती वनों की स्थानिक प्रजाति है।',
    indian_examples: [
      'Western Ghats',
      'Andaman',
      'Seshachalam',
      'Kanha',
      'Satpura',
    ],
    pyq_hint: 'Tested in UPSC Prelims 2023 (Deciduous Tree Species) & Vegetation PYQs',
    match_keywords: [
      'evergreen',
      'deciduous',
      'teak',
      'sal',
      'sandalwood',
      'red sanders',
      'mahogany',
      'rosewood',
      'ebony',
      'jackfruit',
      'seshachalam',
      'tropical wet',
      'monsoon forest',
    ],
  },
  {
    slug: 'biodiversity-hotspots-india',
    category: 'ecology',
    term_en: 'Biodiversity Hotspots in India',
    term_hi: 'भारत के जैव विविधता हॉटस्पॉट (Biodiversity Hotspots)',
    short_def_en:
      'Biogeographic regions designated by Conservation International (Norman Myers criteria) having ≥1,500 endemic vascular plant species AND ≥70% loss of original primary habitat.',
    short_def_hi:
      'नॉर्मन मायर्स मानदंड के अनुसार ऐसे क्षेत्र जहाँ कम से कम 1,500 स्थानिक संवहनी पादप प्रजातियाँ हों और मूल प्राकृतिक आवास का ≥70% नष्ट हो चुका हो।',
    upsc_trap_en:
      'India overlaps EXACTLY FOUR global Biodiversity Hotspots: (1) Himalaya, (2) Indo-Burma (NE India & Andaman), (3) Western Ghats & Sri Lanka, and (4) Sundaland (Nicobar Islands). The Eastern Ghats, Deccan, and Gangetic Plains are NOT global hotspots.',
    upsc_trap_hi:
      'भारत में ठीक 4 वैश्विक हॉटस्पॉट हैं: (1) हिमालय, (2) इंडो-बर्मा (पूर्वोत्तर व अंडमान), (3) पश्चिमी घाट व श्रीलंका, तथा (4) सुंडालैंड (निकोबार द्वीप)। पूर्वी घाट या गंगा मैदान हॉटस्पॉट नहीं हैं।',
    indian_examples: ['Western Ghats', 'Himalayas', 'Nicobar', 'Namdapha'],
    pyq_hint: 'Repeatedly asked in UPSC Prelims (Eastern Himalayas vs Eastern Ghats trap)',
    match_keywords: [
      'biodiversity hotspot',
      'hotspot',
      'endemic',
      'indo-burma',
      'sundaland',
      'western ghats',
      'nicobar',
      'namdapha',
      'silent valley',
      'norman myers',
    ],
  },

  // ============================================================================
  // 5. WORLD SEAS, CHOKEPOINTS & MARITIME LAW (10 concepts)
  // ============================================================================
  {
    slug: 'maritime-chokepoints-straits',
    category: 'world_geopolitics',
    term_en: 'Maritime Chokepoints & Strategic Straits',
    term_hi: 'समुद्री चोकपॉइंट एवं सामरिक जलडमरूमध्य (Maritime Chokepoints)',
    short_def_en:
      'Narrow natural or artificial sea corridors carrying disproportionate shares of global oil, LNG, and container shipping, making them critical geopolitical flashpoints.',
    short_def_hi:
      'संकरी प्राकृतिक या कृत्रिम समुद्री गलियारे जिनसे विश्व के तेल, गैस व व्यापार का बड़ा हिस्सा गुजरता है और जो भू-राजनीतिक रूप से अत्यंत संवेदनशील होते हैं।',
    upsc_trap_en:
      'Verify exact sea-links: Hormuz (Persian Gulf ↔ Gulf of Oman; Iran vs Oman/UAE), Bab-el-Mandeb (Red Sea ↔ Gulf of Aden; Yemen vs Djibouti/Eritrea), Malacca (Andaman Sea ↔ South China Sea; Malaysia vs Sumatra), Bosporus & Dardanelles (Black Sea ↔ Sea of Marmara ↔ Aegean/Mediterranean; Türkiye), Gibraltar (Atlantic ↔ Mediterranean; Spain vs Morocco).',
    upsc_trap_hi:
      'सटीक जुड़ाव याद रखें: होर्मुज (फारस की खाड़ी ↔ ओमान की खाड़ी), बाब-अल-मंदेब (लाल सागर ↔ अदन की खाड़ी), मलक्का (अंडमान सागर ↔ दक्षिण चीन सागर), बॉस्फोरस–डार्डानेल्स (काला सागर ↔ भूमध्य सागर), जिब्राल्टर (अटलांटिक ↔ भूमध्य)।',
    indian_examples: [
      'Strait of Hormuz',
      'Bab-el-Mandeb',
      'Strait of Malacca',
      'Bosporus',
      'Strait of Gibraltar',
    ],
    pyq_hint: 'High-frequency World Mapping & Energy Security PYQs (2015–2025)',
    match_keywords: [
      'chokepoint',
      'chokepoints',
      'hormuz',
      'bab-el-mandeb',
      'bab el-mandeb',
      'malacca',
      'bosporus',
      'bosphorus',
      'dardanelles',
      'gibraltar',
      'suez canal',
      'panama canal',
      'montreux convention',
      'maritime strait',
    ],
  },
  {
    slug: 'unclos-maritime-zones',
    category: 'world_geopolitics',
    term_en: 'UNCLOS Maritime Zones',
    term_hi: 'UNCLOS समुद्री क्षेत्र (Territorial Sea, Contiguous & EEZ)',
    short_def_en:
      'International law framework (1982) dividing coastal waters from the Baseline into Territorial Sea (12 NM), Contiguous Zone (24 NM), Exclusive Economic Zone (200 NM), and High Seas.',
    short_def_hi:
      '1982 के अंतर्राष्ट्रीय समुद्री कानून के तहत आधार रेखा से प्रादेशिक सागर (12 NM), संलग्न क्षेत्र (24 NM), अनन्य आर्थिक क्षेत्र (EEZ — 200 NM) तथा उच्च सागर का विभाजन।',
    upsc_trap_en:
      'Classic UPSC Prelims trap: A coastal state has FULL sovereignty only over its Territorial Sea (12 NM, subject to innocent passage), whereas in the EEZ (up to 200 NM) it holds ONLY sovereign rights over natural resources—NOT full territorial sovereignty; foreign ships and aircraft retain freedom of navigation/overflight.',
    upsc_trap_hi:
      'क्लासिक ट्रैप: पूर्ण संप्रभुता केवल 12 NM प्रादेशिक सागर तक है (जहाँ निर्दोष मार्ग का अधिकार लागू होता है); 200 NM के EEZ में केवल प्राकृतिक संसाधनों पर संप्रभु अधिकार होते हैं, पूर्ण क्षेत्रीय संप्रभुता नहीं।',
    indian_examples: [
      'Lakshadweep',
      'Andaman',
      'Nicobar',
      'South China Sea',
    ],
    pyq_hint: 'Tested in UPSC Prelims 2022 (UNCLOS Territorial Sea & EEZ)',
    match_keywords: [
      'unclos',
      'territorial sea',
      'contiguous zone',
      'exclusive economic zone',
      'eez',
      'innocent passage',
      'nautical miles',
      'continental shelf',
      'high seas',
      'isa',
      'international seabed authority',
    ],
  },
  {
    slug: 'endorheic-landlocked-seas',
    category: 'world_geopolitics',
    term_en: 'Endorheic / Landlocked Seas',
    term_hi: 'अंतर्देशीय / स्थलरुद्ध सागर (Caspian, Aral & Dead Sea)',
    short_def_en:
      'Large saline inland water bodies with no natural outlet to the world ocean, making them highly sensitive to river diversion, evaporation, and regional geopolitics.',
    short_def_hi:
      'विशाल खारे अंतर्देशीय जलाशय जिनका खुले महासागर से कोई प्राकृतिक संपर्क नहीं होता और जो नदी जल मोड़ने व वाष्पीकरण के प्रति अत्यंत संवेदनशील होते हैं।',
    upsc_trap_en:
      'Memorize Caspian Sea bordering states via TARIK: Turkmenistan, Azerbaijan, Russia, Iran, Kazakhstan (Uzbekistan does NOT touch Caspian—it borders the shrinking Aral Sea with Kazakhstan). Dead Sea is a hypersaline rift lake shared by Jordan, Israel & Palestine (West Bank), NOT Syria or Lebanon.',
    upsc_trap_hi:
      'कैस्पियन सागर के तटवर्ती देश (TARIK): तुर्कमेनिस्तान, अज़रबैजान, रूस, ईरान, कज़ाखस्तान (उज़्बेकिस्तान कैस्पियन से नहीं, बल्कि अरल सागर से लगता है)। मृत सागर जॉर्डन, इज़राइल व फ़िलिस्तीन के बीच है।',
    indian_examples: ['Caspian Sea', 'Aral Sea', 'Dead Sea'],
    pyq_hint: 'Repeatedly asked in UPSC Prelims (Caspian 2019, Aral Sea, Dead Sea)',
    match_keywords: [
      'caspian sea',
      'caspian',
      'aral sea',
      'dead sea',
      'tarik',
      'landlocked sea',
      'hypersaline',
      'amu darya',
      'syr darya',
      'volga',
    ],
  },
  {
    slug: 'mediterranean-black-red-sea-borders',
    category: 'world_geopolitics',
    term_en: 'Mediterranean, Black & Red Sea Borders',
    term_hi: 'भूमध्य, काला एवं लाल सागर सीमावर्ती देश',
    short_def_en:
      'High-yield Eurasian and West Asian littoral seas whose bordering nation sets are a recurring UPSC Prelims elimination test.',
    short_def_hi:
      'यूरेशिया और पश्चिम एशिया के प्रमुख सीमांत सागर जिनके तटवर्ती देशों की सूची UPSC प्रीलिम्स में बार-बार पूछी जाती है।',
    upsc_trap_en:
      'UPSC favourite traps: (1) Mediterranean does NOT border Jordan or Iraq (Syria, Lebanon, Israel, Egypt, Türkiye DO). (2) Black Sea = GURT-BR (Georgia, Ukraine, Russia, Türkiye, Bulgaria, Romania — Moldova & Armenia do NOT touch it). (3) Red Sea = DESSEY (Djibouti, Eritrea, Saudi Arabia, Sudan, Egypt, Yemen — Ethiopia & Somalia do NOT touch it).',
    upsc_trap_hi:
      'प्रमुख ट्रैप: (1) जॉर्डन व इराक भूमध्य सागर से नहीं लगते। (2) काला सागर = GURT-BR (मोल्दोवा व आर्मेनिया नहीं लगते)। (3) लाल सागर = DESSEY (इथियोपिया व सोमालिया लाल सागर से नहीं लगते)।',
    indian_examples: ['Black Sea', 'Red Sea', 'Mediterranean Sea', 'Suez'],
    pyq_hint: 'Directly tested in UPSC Prelims 2017, 2019 & 2023 Bordering-Country PYQs',
    match_keywords: [
      'mediterranean',
      'black sea',
      'red sea',
      'dessey',
      'gurt-br',
      'littoral',
      'sea of azov',
      'kerch strait',
      'gulf of aqaba',
    ],
  },
  {
    slug: 'south-china-sea-island-disputes',
    category: 'world_geopolitics',
    term_en: 'South China Sea & Island Disputes',
    term_hi: 'दक्षिण चीन सागर एवं द्वीप विवाद (Spratly & Paracel)',
    short_def_en:
      'A semi-enclosed marginal sea of the Western Pacific vital for Indo-Pacific shipping and hydrocarbon reserves, contested over archipelagic sovereignty and overlapping EEZs.',
    short_def_hi:
      'पश्चिमी प्रशांत का अर्ध-बंद सीमांत सागर जो हिंद-प्रशांत व्यापार व ऊर्जा भंडार हेतु महत्वपूर्ण है तथा द्वीपीय संप्रभुता व EEZ विवादों का केंद्र है।',
    upsc_trap_en:
      'Distinguish key features: Paracel Islands (China vs Vietnam), Spratly Islands (multi-claimant: China, Vietnam, Philippines, Malaysia, Brunei, Taiwan), Scarborough Shoal (China vs Philippines), Natuna Sea (Indonesia). The 2016 PCA UNCLOS Tribunal ruled China’s Nine-Dash Line has NO legal basis under UNCLOS.',
    upsc_trap_hi:
      'प्रमुख द्वीप पहचानें: पैरासेल (चीन–वियतनाम), स्प्रैटली (बहुपक्षीय विवाद), स्कारबोरो शोल (चीन–फिलीपींस), नटुना (इंडोनेशिया)। 2016 के UNCLOS अधिकरण ने नाइन-डैश लाइन को अवैध ठहराया।',
    indian_examples: ['South China Sea', 'Strait of Malacca'],
    pyq_hint: 'Linked with Indo-Pacific Places-in-News & Maritime Law PYQs',
    match_keywords: [
      'south china sea',
      'spratly',
      'paracel',
      'scarborough shoal',
      'natuna',
      'nine-dash line',
      'nine dash line',
      'senkaku',
      'second thomas shoal',
    ],
  },
  {
    slug: 'horn-of-africa-sahel-region',
    category: 'world_geopolitics',
    term_en: 'Horn of Africa & Sahel Region',
    term_hi: 'हॉर्न ऑफ़ अफ़्रीका एवं साहेल क्षेत्र (Horn of Africa & Sahel)',
    short_def_en:
      'Two strategic African belts: the Horn of Africa is the eastern peninsula jutting into the Arabian Sea/Gulf of Aden, while the Sahel is the semi-arid ecotone stretching across Africa just south of the Sahara.',
    short_def_hi:
      'अफ़्रीका के दो प्रमुख क्षेत्र: हॉर्न ऑफ़ अफ़्रीका अदन की खाड़ी में निकला पूर्वी प्रायद्वीप है, जबकि साहेल सहारा के ठीक दक्षिण में फैला अर्ध-शुष्क संक्रमण क्षेत्र है।',
    upsc_trap_en:
      'Horn of Africa core 4 = SEED (Somalia, Ethiopia, Eritrea, Djibouti — Ethiopia became landlocked after Eritrea’s independence; Sudan & Kenya are NOT part of the strict 4-nation Horn). Sahel belt spans Senegal/Mauritania to Sudan/Eritrea; Mali, Niger & Burkina Faso formed the AES bloc.',
    upsc_trap_hi:
      'हॉर्न ऑफ़ अफ़्रीका के 4 मुख्य देश (SEED): सोमालिया, इथियोपिया (स्थलरुद्ध), इरिट्रिया, जिबूती। साहेल पट्टी सहारा के दक्षिण में फैली है (माली, नाइजर, बुर्किना फासो — AES गुट)।',
    indian_examples: ['Sahel', 'Bab-el-Mandeb', 'Red Sea'],
    pyq_hint: 'Tested in UPSC Prelims 2023–2024 (Sahel, Somalia, Sudan, Ethiopia PYQs)',
    match_keywords: [
      'horn of africa',
      'sahel',
      'somalia',
      'ethiopia',
      'eritrea',
      'djibouti',
      'mali',
      'niger',
      'burkina faso',
      'tigray',
      'great green wall',
    ],
  },
  {
    slug: 'levant-fertile-crescent',
    category: 'world_geopolitics',
    term_en: 'Levant & Fertile Crescent',
    term_hi: 'लेवेंट एवं उपजाऊ अर्धचंद्र (Levant & Fertile Crescent)',
    short_def_en:
      'Levant denotes the historic Eastern Mediterranean shorelands (Syria, Lebanon, Jordan, Israel, Palestine); the Fertile Crescent arcs from the Levant across the Tigris–Euphrates (Mesopotamia) to the Persian Gulf.',
    short_def_hi:
      'लेवेंट पूर्वी भूमध्य तटवर्ती क्षेत्र (सीरिया, लेबनान, जॉर्डन, इज़राइल, फ़िलिस्तीन) को दर्शाता है, जबकि उपजाऊ अर्धचंद्र लेवेंट से दजला-फरात (मेसोपोटामिया) तक फैला है।',
    upsc_trap_en:
      'Direct UPSC 2022 Prelims PYQ: "Levant" strictly corresponds to the region along the EASTERN Mediterranean shores—NOT the entire North African coast or Persian Gulf. Tigris and Euphrates unite as Shatt al-Arab before emptying into the Persian Gulf.',
    upsc_trap_hi:
      'UPSC 2022 प्रत्यक्ष PYQ: "लेवेंट" पूर्वी भूमध्यसागरीय तटवर्ती क्षेत्र को संदर्भित करता है (उत्तरी अफ़्रीका या फारस की खाड़ी को नहीं)। दजला और फरात शत-अल-अरब बनकर फारस की खाड़ी में गिरती हैं।',
    indian_examples: ['Golan Heights', 'Dead Sea', 'Mediterranean Sea'],
    pyq_hint: 'Direct UPSC Prelims 2022 ("Levant") & West Asia Conflict Mapping PYQ',
    match_keywords: [
      'levant',
      'fertile crescent',
      'mesopotamia',
      'tigris',
      'euphrates',
      'shatt al-arab',
      'syria',
      'lebanon',
      'jordan',
      'israel',
      'palestine',
      'gaza',
      'west bank',
    ],
  },
  {
    slug: 'arctic-routes-svalbard',
    category: 'world_geopolitics',
    term_en: 'Arctic Routes & Svalbard',
    term_hi: 'आर्कटिक समुद्री मार्ग एवं स्वालबार्ड (Arctic Council & Himadri)',
    short_def_en:
      'Melting polar sea ice is opening two shorter trans-Arctic corridors—the Northern Sea Route (along Russia’s coast) and the Northwest Passage (through Canada’s archipelago)—governed alongside Arctic Council cooperation.',
    short_def_hi:
      'ध्रुवीय बर्फ पिघलने से खुलते दो छोटे समुद्री मार्ग—उत्तरी समुद्री मार्ग (रूस के तट के साथ) और उत्तर-पश्चिम मार्ग (कनाडा द्वीपसमूह)—तथा आर्कटिक परिषद सहयोग।',
    upsc_trap_en:
      'India is an OBSERVER (NOT a full member) of the 8-nation Arctic Council (Canada, Denmark/Greenland, Finland, Iceland, Norway, Russia, Sweden, USA). India’s permanent Arctic research station is HIMADRI at Ny-Ålesund, Svalbard (Norway)—whereas Maitri & Bharati are in Antarctica.',
    upsc_trap_hi:
      'भारत 8-देशीय आर्कटिक परिषद का पर्यवेक्षक (Observer) है, पूर्ण सदस्य नहीं। भारत का आर्कटिक अनुसंधान केंद्र "हिमाद्री" स्वालबार्ड (नॉर्वे) में है, जबकि मैत्री व भारती अंटार्कटिका में हैं।',
    indian_examples: ['Svalbard', 'Arctic'],
    pyq_hint: 'Tested in UPSC Prelims Polar Research Stations & Arctic Council PYQs',
    match_keywords: [
      'arctic',
      'svalbard',
      'himadri',
      'ny-alesund',
      'northern sea route',
      'northwest passage',
      'arctic council',
      'bering strait',
      'greenland',
      'indarc',
    ],
  },
  {
    slug: 'exclave-enclave-buffer-zones',
    category: 'world_geopolitics',
    term_en: 'Exclave, Enclave & Buffer Zones',
    term_hi: 'बहिःक्षेत्र, अन्तःक्षेत्र एवं बफर ज़ोन (Exclave, Enclave & Buffer)',
    short_def_en:
      'An Exclave is a territory physically separated from its parent country by foreign land; an Enclave is completely surrounded by another state; a Buffer Zone separates rival powers or contested borders.',
    short_def_hi:
      'बहिःक्षेत्र (Exclave) मुख्य देश से विदेशी भूमि द्वारा कटा हिस्सा है; अन्तःक्षेत्र (Enclave) किसी अन्य देश से चारों ओर घिरा क्षेत्र है; बफर ज़ोन प्रतिद्वंद्वी सीमाओं के बीच की तटस्थ पट्टी है।',
    upsc_trap_en:
      'High-yield Places-in-News examples: Kaliningrad (Russian exclave on Baltic Sea between Poland & Lithuania), Nakhchivan (Azerbaijani exclave), Nagorno-Karabakh (South Caucasus/Lachin Corridor), Golan Heights (SW Syria occupied by Israel), and UN-patrolled Blue Line (Lebanon–Israel).',
    upsc_trap_hi:
      'चर्चा में स्थान उदाहरण: कैलिनिनग्राद (पोलैंड–लिथुआनिया के बीच रूसी बहिःक्षेत्र), नागोर्नो-काराबाख (अज़रबैजान/लाचिन कॉरिडोर), गोलान हाइट्स (दक्षिण-पश्चिम सीरिया)।',
    indian_examples: ['Golan Heights', 'Nagorno-Karabakh', 'Kaliningrad'],
    pyq_hint: 'Recurring UPSC Prelims "Regions Often Mentioned in News" Pair PYQs',
    match_keywords: [
      'exclave',
      'enclave',
      'buffer zone',
      'kaliningrad',
      'nagorno-karabakh',
      'lachin corridor',
      'golan heights',
      'nakhchivan',
      'demilitarized',
      'blue line',
      'donbas',
      'crimea',
    ],
  },
  {
    slug: 'strategic-corridors-imec-instc',
    category: 'world_geopolitics',
    term_en: 'Strategic Corridors (IMEC, INSTC, Chabahar, Kaladan)',
    term_hi: 'सामरिक गलियारे (IMEC, INSTC, चाबहार एवं कालादान)',
    short_def_en:
      'Multi-modal rail-sea-road transit corridors connecting India directly to West Asia, Europe, Central Asia, Russia, and Southeast Asia while bypassing geopolitical bottlenecks.',
    short_def_hi:
      'भारत को पश्चिम एशिया, यूरोप, मध्य एशिया, रूस और दक्षिण-पूर्व एशिया से जोड़ने वाले बहु-आयामी रेल-समुद्र-सड़क पारगमन गलियारे।',
    upsc_trap_en:
      'Do not mix up corridor routes: IMEC (India → UAE → Saudi Arabia → Jordan → Haifa/Israel → Greece/Europe); INSTC (Mumbai → Bandar Abbas/Iran → Caspian Sea → Astrakhan/Russia — bypasses Suez); Chabahar Port (Iran’s only oceanic port on Gulf of Oman, links to Afghanistan/Central Asia); Kaladan (Kolkata → Sittwe Port Myanmar → Kaladan River → Paletwa → Mizoram).',
    upsc_trap_hi:
      'मार्गों में भ्रम न करें: IMEC (भारत–UAE–सऊदी–जॉर्डन–इज़राइल–यूरोप); INSTC (मुंबई–बंदर अब्बास–कैस्पियन–रूस); चाबहार (ईरान का एकमात्र महासागरीय बंदरगाह); कालादान (कोलकाता–सितवे बंदरगाह–मिज़ोरम)।',
    indian_examples: ['Mumbai', 'Chabahar', 'Caspian Sea', 'Sittwe'],
    pyq_hint: 'High-priority IR & Economic Connectivity Mapping PYQs (2023–2025)',
    match_keywords: [
      'imec',
      'instc',
      'chabahar',
      'kaladan',
      'sittwe',
      'bandar abbas',
      'haifa',
      'gwadar',
      'transit corridor',
      'economic corridor',
      'bharatmala',
      'sagarmala',
    ],
  },

  // ============================================================================
  // 6. OCEAN CURRENTS, TECTONICS, DESERTS & BIOMES (10 concepts)
  // ============================================================================
  {
    slug: 'warm-vs-cold-ocean-currents',
    category: 'oceans_climate',
    term_en: 'Warm vs Cold Ocean Currents & Gyres',
    term_hi: 'गर्म बनाम ठंडी महासागरीय धाराएँ एवं जायर (Ocean Currents)',
    short_def_en:
      'Large-scale surface ocean circulation driven by planetary winds, Coriolis force, and density gradients—forming clockwise gyres in the Northern Hemisphere and anti-clockwise gyres in the Southern Hemisphere.',
    short_def_hi:
      'ग्रहीय पवनों, कोरिओलिस बल व घनत्व अंतर से चलने वाली समुद्री धाराएँ जो उत्तरी गोलार्ध में दक्षिणावर्त और दक्षिणी गोलार्ध में वामावर्त जायर बनाती हैं।',
    upsc_trap_en:
      'Warm currents flow poleward along western basin margins (Gulf Stream, Kuroshio, Agulhas, Brazil, East Australian); Cold currents flow equatorward along eastern basin margins (Humboldt/Peru, Benguela, Canary, California, West Australian, plus Labrador & Oyashio). Trap: Indian Ocean northern currents REVERSE seasonally with the Monsoon!',
    upsc_trap_hi:
      'गर्म धाराएँ: गल्फ स्ट्रीम, कुरोशियो, अगुलहास, ब्राज़ील। ठंडी धाराएँ: हम्बोल्ट/पेरू, बेंगुएला, कैनरी, कैलिफ़ोर्निया, लैब्राडोर, ओयाशियो। ट्रैप: उत्तरी हिंद महासागर की धाराएँ मानसून के अनुसार दिशा बदलती हैं।',
    indian_examples: [
      'Gulf Stream',
      'Kuroshio',
      'Humboldt',
      'Benguela',
      'Agulhas',
    ],
    pyq_hint: 'Classic UPSC Prelims Geography (2012, 2013, 2015 Ocean Currents PYQs)',
    match_keywords: [
      'ocean current',
      'warm current',
      'cold current',
      'gyre',
      'gulf stream',
      'kuroshio',
      'oyashio',
      'labrador',
      'humboldt',
      'peru current',
      'benguela',
      'canary current',
      'agulhas',
      'california current',
      'west australian',
      'somali current',
    ],
  },
  {
    slug: 'western-margin-hot-deserts',
    category: 'oceans_climate',
    term_en: 'Western Margin Hot Deserts',
    term_hi: 'पश्चिमी तटीय उष्ण मरुस्थल (Subtropical Western Deserts)',
    short_def_en:
      'Major tropical hot deserts (Sahara, Atacama, Namib, Mojave, Great Australian) lie along western continental margins between 15°–30° latitudes due to three reinforcing atmospheric-oceanic mechanisms.',
    short_def_hi:
      'प्रमुख उष्ण मरुस्थल (सहारा, अटाकामा, नामीब, मोजावे, ग्रेट ऑस्ट्रेलियन) 15°–30° अक्षांशों के बीच महाद्वीपों के पश्चिमी किनारों पर स्थित हैं।',
    upsc_trap_en:
      'Remember the exact 3-factor UPSC triad: (1) Subtropical High-Pressure belt (subsiding dry air), (2) Offshore Trade Winds (blowing from land to sea, already dry), and (3) Cold Ocean Currents along west coasts (Canary, Humboldt, Benguela, California, West Australian) causing coastal stability/inversion—so fog forms instead of rain.',
    upsc_trap_hi:
      '3 प्रमुख कारण याद रखें: (1) उपोष्ण उच्च दाब पेटी (नीचे उतरती शुष्क हवा), (2) अपतटीय व्यापारिक पवनें, और (3) पश्चिमी तटों पर बहती ठंडी महासागरीय धाराएँ (कैनरी, हम्बोल्ट, बेंगुएला), जो वर्षा रोककर कोहरा बनाती हैं।',
    indian_examples: ['Atacama', 'Namib', 'Sahara', 'Thar'],
    pyq_hint: 'Direct NCERT / GC Leong Prelims & Mains Physical Geography staple',
    match_keywords: [
      'hot desert',
      'western margin',
      'atacama',
      'namib',
      'sahara',
      'mojave',
      'kalahari',
      'sonoran',
      'great australian',
      'offshore trade winds',
      'subtropical high',
      'patagonia',
      'gobi',
    ],
  },
  {
    slug: 'major-ocean-fishing-grounds',
    category: 'oceans_climate',
    term_en: 'Major Ocean Fishing Grounds & Upwelling',
    term_hi: 'प्रमुख मत्स्यन क्षेत्र एवं उत्प्रवाह (Fishing Grounds & Upwelling)',
    short_def_en:
      'The world’s richest marine fisheries develop where warm and cold currents converge (creating dense fog and nutrient mixing) or where offshore winds drive cold nutrient-rich deep water upward (upwelling).',
    short_def_hi:
      'विश्व के सर्वाधिक समृद्ध मत्स्यन क्षेत्र वहाँ बनते हैं जहाँ गर्म व ठंडी धाराएँ मिलती हैं (प्लवक वृद्धि व कोहरा) या जहाँ ठंडे पोषक-युक्त गहरे जल का उत्प्रवाह (Upwelling) होता है।',
    upsc_trap_en:
      'Exact UPSC pairs: Grand Banks / Newfoundland (Warm Gulf Stream + Cold Labrador), Hokkaido / NW Pacific (Warm Kuroshio + Cold Oyashio), Dogger Bank (North Sea shallow shelf), and Peruvian Anchovy Coast (cold Humboldt upwelling—collapses during El Niño!).',
    upsc_trap_hi:
      'सटीक मिलान: ग्रैंड बैंक्स (गल्फ स्ट्रीम + लैब्राडोर), होक्काइडो (कुरोशियो + ओयाशियो), डॉगर बैंक (उत्तरी सागर), पेरू तट (हम्बोल्ट उत्प्रवाह — एल नीनो में मत्स्यन घटता है)।',
    indian_examples: ['Grand Banks', 'Hokkaido', 'Humboldt', 'Dogger Bank'],
    pyq_hint: 'Tested in UPSC Prelims 2013 (Warm–Cold Current Mixing & Fisheries)',
    match_keywords: [
      'fishing ground',
      'upwelling',
      'grand banks',
      'newfoundland',
      'hokkaido',
      'dogger bank',
      'plankton',
      'anchovy',
      'fog',
      'continental shelf',
    ],
  },
  {
    slug: 'sargasso-sea',
    category: 'oceans_climate',
    term_en: 'Sargasso Sea',
    term_hi: 'सारगैसो सागर (Sargasso Sea)',
    short_def_en:
      'A calm, clear, high-salinity oval region inside the North Atlantic Subtropical Gyre named after free-floating golden Sargassum brown macroalgae.',
    short_def_hi:
      'उत्तरी अटलांटिक उपोष्ण जायर के केंद्र में स्थित शांत, स्वच्छ व उच्च लवणता वाला क्षेत्र, जिसका नाम तैरती हुई सारगैसम समुद्री शैवाल के नाम पर पड़ा है।',
    upsc_trap_en:
      'Sargasso Sea is the ONLY sea on Earth with NO land boundary—it is bounded purely by 4 ocean currents: Gulf Stream (W), North Atlantic Drift (N), Canary Current (E), and North Equatorial Current (S).',
    upsc_trap_hi:
      'सारगैसो सागर पृथ्वी का एकमात्र सागर है जिसकी कोई स्थलीय सीमा नहीं है—यह चारों ओर से केवल 4 समुद्री धाराओं (गल्फ स्ट्रीम, उत्तरी अटलांटिक ड्रिफ्ट, कैनरी, उत्तरी विषुवतीय) से घिरा है।',
    indian_examples: ['Sargasso Sea', 'Gulf Stream'],
    pyq_hint: 'Classic GC Leong & UPSC Prelims Oceanography favourite',
    match_keywords: [
      'sargasso',
      'sargassum',
      'no land boundary',
      'north atlantic gyre',
      'bermuda',
    ],
  },
  {
    slug: 'ring-of-fire-subduction',
    category: 'oceans_climate',
    term_en: 'Ring of Fire & Subduction Zones',
    term_hi: 'रिंग ऑफ़ फ़ायर एवं सबडक्शन ज़ोन (Circum-Pacific Belt)',
    short_def_en:
      'A 40,000 km horseshoe belt rimming the Pacific Ocean marked by deep oceanic trenches, volcanic island arcs, and frequent megathrust earthquakes caused by plate subduction.',
    short_def_hi:
      'प्रशांत महासागर के चारों ओर फैला 40,000 किमी का घोड़े की नाल जैसा क्षेत्र, जहाँ प्लेट सबडक्शन से गहरे समुद्री गर्त, ज्वालामुखी द्वीप चाप व भूकंप आते हैं।',
    upsc_trap_en:
      'Accounts for ~75% of the world’s active volcanoes and ~90% of earthquakes, driven by CONVERGENT (subduction) boundaries (Andes, Japan, Philippines, Aleutians, Mariana Trench)—NOT divergent mid-ocean ridges. Note: Atlantic Ocean has very few trenches compared to the Pacific.',
    upsc_trap_hi:
      'यहाँ विश्व के ~75% सक्रिय ज्वालामुखी और ~90% भूकंप आते हैं, जिनका कारण अभिसारी (सबडक्शन) प्लेट सीमाएँ हैं—अपसारी मध्य-महासागरीय कटक नहीं।',
    indian_examples: ['Andes', 'Mariana Trench', 'Barren Island'],
    pyq_hint: 'Core Plate Tectonics & Geomorphology Prelims PYQ theme',
    match_keywords: [
      'ring of fire',
      'circum-pacific',
      'subduction',
      'oceanic trench',
      'mariana trench',
      'island arc',
      'convergent boundary',
      'andes',
      'pacific plate',
      'volcanic arc',
    ],
  },
  {
    slug: 'east-african-rift-great-lakes',
    category: 'oceans_climate',
    term_en: 'East African Rift Valley & Great Lakes',
    term_hi: 'पूर्वी अफ़्रीकी भ्रंश घाटी एवं महान झीलें (East African Rift)',
    short_def_en:
      'An active divergent continental rift system splitting the Somali Plate from the Nubian Plate across East Africa, lined by long, narrow, ultra-deep tectonic lakes and volcanic peaks.',
    short_def_hi:
      'पूर्वी अफ़्रीका में सोमाली और न्यूबियन प्लेटों के अलग होने से बनी सक्रिय अपसारी भ्रंश घाटी, जिसके सहारे लंबी, संकरी व अत्यंत गहरी झीलें स्थित हैं।',
    upsc_trap_en:
      'Classic UPSC Prelims trap: Lake Tanganyika (world’s 2nd deepest) and Lake Malawi/Nyasa lie on the Western Rift floor, whereas LAKE VICTORIA (Africa’s largest lake, source of White Nile, crossed by the Equator) occupies a shallow saucer plateau BETWEEN the Western and Eastern rift arms—NOT inside a deep rift trough!',
    upsc_trap_hi:
      'प्रमुख ट्रैप: तांगानिका व मलावी गहरी भ्रंश झीलें हैं, जबकि विक्टोरिया झील (अफ़्रीका की सबसे बड़ी झील, भूमध्य रेखा से गुजरती, श्वेत नील का स्रोत) दोनों भ्रंश भुजाओं के बीच उथले पठारी बेसिन में है—गहरी भ्रंश घाटी में नहीं।',
    indian_examples: ['East African Rift', 'Lake Victoria', 'Lake Tanganyika'],
    pyq_hint: 'Tested in UPSC Prelims 2018–2023 (African Lakes & Equator Mapping)',
    match_keywords: [
      'east african rift',
      'great rift valley',
      'lake victoria',
      'lake tanganyika',
      'lake malawi',
      'lake turkana',
      'white nile',
      'kilimanjaro',
      'divergent boundary',
      'afar triangle',
    ],
  },
  {
    slug: 'mediterranean-climate-cs',
    category: 'oceans_climate',
    term_en: 'Mediterranean Climate (Cs)',
    term_hi: 'भूमध्यसागरीय जलवायु (Mediterranean Climate — Cs)',
    short_def_en:
      'A distinctive warm-temperate climate on western continental margins between 30°–45° latitudes characterized by hot, dry summers and mild, rainy winters.',
    short_def_hi:
      '30°–45° अक्षांशों के बीच महाद्वीपों के पश्चिमी किनारों की विशिष्ट जलवायु, जिसमें ग्रीष्म ऋतु गर्म व शुष्क और शीत ऋतु हल्की व वर्षा-युक्त होती है।',
    upsc_trap_en:
      'WINTER RAINFALL is the hallmark UPSC identifier (caused by equatorward shift of onshore Westerlies in winter, while offshore Trades/subtropical highs keep summers dry). Found in 5 regions: Mediterranean Basin, Central California, Central Chile, Cape Town (South Africa), and SW/South Australia—famous as the "World’s Orchard Lands" (citrus, olives, viticulture).',
    upsc_trap_hi:
      'शीतकालीन वर्षा (पछुआ पवनों के खिसकने से) इसकी प्रमुख पहचान है। यह 5 क्षेत्रों में मिलती है: भूमध्य बेसिन, मध्य कैलिफ़ोर्निया, मध्य चिली, केप टाउन व द-प ऑस्ट्रेलिया (खट्टे फल व अंगूर की खेती)।',
    indian_examples: ['Mediterranean Sea', 'California', 'Cape Town'],
    pyq_hint: 'Repeatedly tested in UPSC Prelims 2013 & World Climatic Regions PYQs',
    match_keywords: [
      'mediterranean climate',
      'winter rainfall',
      'dry summer',
      'viticulture',
      'chaparral',
      'maquis',
      'shifting westerlies',
      'citrus',
      'orchard lands',
    ],
  },
  {
    slug: 'temperate-grasslands-world',
    category: 'oceans_climate',
    term_en: 'Temperate Grasslands of the World',
    term_hi: 'विश्व के शीतोष्ण घास के मैदान (Temperate Grasslands)',
    short_def_en:
      'Treeless continental interior grasslands (30°–55° latitudes) underlain by humus-rich black Chernozem soils, serving as the world’s mechanized wheat and livestock breadbaskets.',
    short_def_hi:
      'महाद्वीपों के आंतरिक भागों में स्थित वृक्ष-विहीन शीतोष्ण घास के मैदान, जहाँ उपजाऊ काली चेर्नोज़ेम मिट्टी के कारण व्यापक गेहूँ खेती व पशुपालन होता है।',
    upsc_trap_en:
      'Memorize exact local names (NEVER confuse Temperate with Tropical Savanna/Llanos/Campos): Prairies (N. America), Pampas (Argentina/Uruguay), Steppes (Eurasia), Veld (South Africa), Downs (Australia), Pustaz (Hungary), Canterbury (New Zealand).',
    upsc_trap_hi:
      'सटीक मिलान (उष्णकटिबंधीय सवाना/लानोज़/कम्पोस से अलग): प्रेयरी (उ. अमेरिका), पम्पास (अर्जेंटीना), स्टेपी (यूरेशिया), वेल्ड (द. अफ़्रीका), डाउन्स (ऑस्ट्रेलिया), पुस्ताज़ (हंगरी), कैंटरबरी (न्यूज़ीलैंड)।',
    indian_examples: ['Steppes', 'Prairies', 'Pampas', 'Veld', 'Downs'],
    pyq_hint: 'Frequent UPSC & State PCS World Biomes Pair-Matching PYQ',
    match_keywords: [
      'temperate grassland',
      'prairies',
      'prairie',
      'pampas',
      'steppes',
      'steppe',
      'veld',
      'downs',
      'pustaz',
      'canterbury',
      'chernozem',
      'savanna',
      'llanos',
      'campos',
    ],
  },
  {
    slug: 'enso-el-nino-la-nina-iod',
    category: 'oceans_climate',
    term_en: 'ENSO (El Niño / La Niña) & Indian Ocean Dipole (IOD)',
    term_hi: 'ENSO (एल नीनो / ला नीना) एवं हिंद महासागर द्विध्रुव (IOD)',
    short_def_en:
      'Coupled ocean-atmosphere oscillations in the Pacific (ENSO) and Indian Ocean (IOD) that govern global rainfall anomalies and Indian Summer Monsoon performance.',
    short_def_hi:
      'प्रशांत (ENSO) और हिंद महासागर (IOD) में समुद्री तापमान व वायुदाब के दोलन जो वैश्विक वर्षा और भारतीय मानसून की तीव्रता को नियंत्रित करते हैं।',
    upsc_trap_en:
      'Direct UPSC 2017 PYQ trap: El Niño warms the Eastern Pacific (off Peru) weakening Walker Circulation & Indian Monsoon, whereas a POSITIVE IOD means warmer Western Indian Ocean (off East Africa) vs cooler Eastern Indian Ocean (off Sumatra)—which BOOSTS Indian Monsoon and can partially offset an El Niño drought!',
    upsc_trap_hi:
      'UPSC 2017 PYQ ट्रैप: एल नीनो पूर्वी प्रशांत को गर्म कर भारतीय मानसून कमजोर करता है, जबकि सकारात्मक IOD (पश्चिमी हिंद महासागर गर्म, पूर्वी ठंडा) भारतीय मानसून को मजबूत कर एल नीनो के असर को कम कर सकता है।',
    indian_examples: ['Indian Ocean', 'Humboldt', 'Western Ghats'],
    pyq_hint: 'Direct UPSC Prelims 2017 (IOD vs El Niño) & Monsoon Climatology PYQ',
    match_keywords: [
      'el nino',
      'el niño',
      'la nina',
      'la niña',
      'enso',
      'indian ocean dipole',
      'positive iod',
      'negative iod',
      'walker circulation',
      'southern oscillation',
    ],
  },
  {
    slug: 'itcz-monsoon-mechanism',
    category: 'oceans_climate',
    term_en: 'ITCZ & Monsoon Mechanism',
    term_hi: 'ITCZ एवं भारतीय मानसून तंत्र (ITCZ & Monsoon Trough)',
    short_def_en:
      'The Inter-Tropical Convergence Zone (ITCZ) is a low-pressure equatorial belt where NE and SE trade winds converge; its northward summer shift to 20°–25°N over the Gangetic Plain creates the Indian Monsoon Trough.',
    short_def_hi:
      'अंतर-उष्णकटिबंधीय अभिसरण क्षेत्र (ITCZ) निम्न दाब पेटी है जहाँ व्यापारिक पवनें मिलती हैं; ग्रीष्म ऋतु में गंगा मैदान (20°–25°N) तक इसके उत्तर खिसकने से मानसून द्रोणी बनती है।',
    upsc_trap_en:
      'SE trade winds from the Mascarene High (Southern Indian Ocean) cross the Equator and deflect RIGHT (Coriolis force) to become the SW Monsoon; intense Tibetan Plateau heating drives the Tropical Easterly Jet (TEJ) and Somali Jet (Findlater Jet), pulling moisture across India.',
    upsc_trap_hi:
      'दक्षिणी हिंद महासागर के मस्कारेन उच्च दाब से आने वाली व्यापारिक पवनें विषुवत रेखा पार कर कोरिओलिस बल से दाईं ओर मुड़कर दक्षिण-पश्चिम मानसून बनती हैं; तिब्बत पठार का तापन व सोमाली जेट इसे प्रबल बनाते हैं।',
    indian_examples: ['Ganga', 'Western Ghats', 'Tibetan Plateau'],
    pyq_hint: 'Core NCERT Class 11 Indian Climate & Jet Stream Prelims concept',
    match_keywords: [
      'itcz',
      'monsoon trough',
      'mascarene high',
      'somali jet',
      'tropical easterly jet',
      'southwest monsoon',
      'northeast monsoon',
      'coriolis',
      'tibetan plateau',
      'retreating monsoon',
    ],
  },

  // ============================================================================
  // 7. INDIAN SOILS, MINERAL BELTS, PORTS & STRATEGIC CORRIDORS (10 concepts)
  // ============================================================================
  {
    slug: 'gondwana-vs-tertiary-coal',
    category: 'minerals_infra',
    term_en: 'Gondwana vs Tertiary Coal in India',
    term_hi: 'गोंडवाना बनाम टर्शियरी कोयला (Gondwana vs Tertiary Coal)',
    short_def_en:
      'India’s coal occurs in two geological ages: older Gondwana bituminous seams (~250 Ma) in peninsular river valleys and younger Tertiary seams (~15–60 Ma) in NE India, J&K, and Tamil Nadu lignite beds.',
    short_def_hi:
      'भारत का कोयला दो भूगर्भिक कालों में मिलता है: प्रायद्वीपीय नदी घाटियों में प्राचीन गोंडवाना कोयला (~98%) और पूर्वोत्तर भारत, जम्मू-कश्मीर व तमिलनाडु में नवीन टर्शियरी/लिग्नाइट कोयला।',
    upsc_trap_en:
      'UPSC Prelims trap: ~98% of India’s coal reserves are Gondwana (Damodar: Jharia/Raniganj/Bokaro; Mahanadi: Talcher; Son: Singrauli; Godavari: Singareni)—rich in ash, LOW in sulphur, mostly non-coking (coking coal mainly in Jharia). Tertiary coal (Assam Makum, Meghalaya, Kalakot J&K) has HIGHER sulphur & moisture; Neyveli (TN) is India’s largest Lignite basin.',
    upsc_trap_hi:
      'लगभग 98% कोयला गोंडवाना (दामोदर–झरिया/रानीगंज, महानदी–तालचेर, गोदावरी–सिंगरेनी) है जिसमें सल्फर कम व राख अधिक होती है; टर्शियरी कोयला (असम/मेघालय) में सल्फर अधिक होता है और नेवेली (TN) लिग्नाइट का सबसे बड़ा क्षेत्र है।',
    indian_examples: [
      'Chota Nagpur',
      'Damodar',
      'Mahanadi',
      'Telangana Plateau',
    ],
    pyq_hint: 'Tested in UPSC Prelims 2013 & 2020 (Indian Coal Characteristics PYQs)',
    match_keywords: [
      'gondwana',
      'tertiary coal',
      'lignite',
      'bituminous',
      'anthracite',
      'coking coal',
      'jharia',
      'raniganj',
      'bokaro',
      'talcher',
      'singareni',
      'singrauli',
      'korba',
      'neyveli',
      'makum',
      'coal belt',
    ],
  },
  {
    slug: 'dharwar-chotanagpur-mineral-belt',
    category: 'minerals_infra',
    term_en: 'Dharwar & Chotanagpur Mineral Belt',
    term_hi: 'धारवाड़ एवं छोटानागपुर खनिज पेटी (India’s Mineral Heartland)',
    short_def_en:
      'Dharwar rocks are India’s oldest metamorphosed sedimentary formations hosting rich metallic ores, while the Chotanagpur Plateau ("Ruhr of India") concentrates coal, iron, mica, bauxite, and copper.',
    short_def_hi:
      'धारवाड़ चट्टानें भारत की प्राचीनतम कायांतरित अवसादी संरचनाएँ हैं जो धात्विक खनिजों से समृद्ध हैं; छोटानागपुर पठार ("भारत का रूर") कोयला, लौह अयस्क, अभ्रक व ताँबे का केंद्र है।',
    upsc_trap_en:
      'Match classic mineral hotspots: Iron Ore (Bailadila CG, Kudremukh/Bellary KA, Mayurbhanj/Keonjhar OD, Singhbhum/Noamundi JH); Copper (Malanjkhand MP, Khetri RJ, Ghatshila JH); Gold (Kolar & Hutti KA); Uranium (Jaduguda JH, Tummalapalle AP); Diamonds (Panna MP). Dharwar rocks are metallic-rich, NOT coal-rich (coal is in Gondwana basins).',
    upsc_trap_hi:
      'प्रमुख खनिज मिलान: लौह अयस्क (बैलाडीला, कुद्रेमुख, सिंहभूम, क्योंझर), ताँबा (मलजखंड, खेतड़ी), सोना (कोलार, हट्टी), यूरेनियम (जादूगोड़ा, तुमलापल्ले)। धारवाड़ धात्विक खनिजों से समृद्ध है, कोयले से नहीं।',
    indian_examples: [
      'Chota Nagpur',
      'Karnataka Plateau',
      'Bundelkhand',
      'Singhbhum',
    ],
    pyq_hint: 'High-yield UPSC Prelims Mineral–State Pair-Matching PYQs (2018–2024)',
    match_keywords: [
      'dharwar',
      'chotanagpur',
      'chota nagpur',
      'ruhr of india',
      'iron ore',
      'bailadila',
      'kudremukh',
      'singhbhum',
      'mayurbhanj',
      'kolar',
      'hutti',
      'khetri',
      'malanjkhand',
      'jaduguda',
      'tummalapalle',
      'bauxite',
      'mica',
      'koderma',
      'manganese',
    ],
  },
  {
    slug: 'black-vs-laterite-soil',
    category: 'minerals_infra',
    term_en: 'Black (Regur) vs Laterite Soil',
    term_hi: 'काली (रेगुर) बनाम लैटेराइट मिट्टी (Black vs Laterite Soil)',
    short_def_en:
      'Black (Regur) soil develops from weathering of volcanic Deccan basalt with high clay moisture retention; Laterite soil forms through intense tropical leaching under heavy rain and high temperature.',
    short_def_hi:
      'काली (रेगुर) मिट्टी दक्कन के बेसाल्ट लावा के अपक्षय से बनती है और नमी बनाए रखती है; लैटेराइट मिट्टी भारी वर्षा व उच्च तापमान में तीव्र निक्षालन (Leaching) से बनती है।',
    upsc_trap_en:
      'Direct UPSC 2013 & 2021 traps: Black soil is rich in lime, iron, magnesia & alumina, develops deep shrinkage cracks ("self-ploughing"), and is poor in phosphorus/nitrogen/organic matter. Laterite soil loses silica/lime by leaching, leaving IRON & ALUMINIUM oxides—poor for cereals without manure, ideal for cashew, tapioca, tea, coffee, and rubber.',
    upsc_trap_hi:
      'UPSC 2013 व 2021 ट्रैप: काली मिट्टी में "स्वतः जुताई" गुण होता है और नाइट्रोजन/फॉस्फोरस कम होता है। लैटेराइट मिट्टी में निक्षालन से सिलिका-चूना बह जाता है व लौह-एल्युमीनियम बचता है (काजू, चाय, कॉफी, रबर हेतु उपयुक्त)।',
    indian_examples: ['Deccan Plateau', 'Malwa Plateau', 'Western Ghats'],
    pyq_hint: 'Directly tested in UPSC Prelims 2013 (Laterite) & 2021 (Black Cotton Soil)',
    match_keywords: [
      'laterite',
      'leaching',
      'black cotton soil',
      'regur',
      'self-ploughing',
      'alluvial soil',
      'red soil',
      'cashew',
      'tapioca',
      'soil',
    ],
  },
  {
    slug: 'critical-minerals-lithium-triangle',
    category: 'minerals_infra',
    term_en: 'Critical Minerals & Lithium Triangle',
    term_hi: 'महत्वपूर्ण खनिज एवं लिथियम त्रिकोण (Critical Minerals & ABC)',
    short_def_en:
      'Strategic elements essential for EV batteries, semiconductors, wind turbines, and defence whose supply chains face high geopolitical concentration.',
    short_def_hi:
      'EV बैटरी, सेमीकंडक्टर, पवन ऊर्जा और रक्षा हेतु अनिवार्य खनिज जिनकी आपूर्ति श्रृंखला कुछ ही देशों में केंद्रित है।',
    upsc_trap_en:
      'Lithium Triangle = ABC (Argentina, Bolivia, Chile — high-altitude Andean salt flats/salars like Salar de Uyuni holding >50% global brine resources; NOTE: Australia is currently the top lithium MINER from hard-rock spodumene!). DRC supplies >70% of global Cobalt; China dominates Rare Earth Element processing; India identified lithium resources in Reasi (J&K) and Mandya (Karnataka).',
    upsc_trap_hi:
      'लिथियम त्रिकोण = ABC (अर्जेंटीना, बोलीविया, चिली के लवण मैदान), जबकि हार्ड-रॉक खनन में ऑस्ट्रेलिया शीर्ष पर है। कोबाल्ट का >70% कांगो (DRC) से आता है; भारत में रियासी (J&K) व मांड्या (कर्नाटक) में लिथियम मिला है।',
    indian_examples: ['Lithium Triangle', 'Andes', 'Karnataka Plateau'],
    pyq_hint: 'Tested in UPSC Prelims 2023 (Cobalt/DRC, Ilmenite) & Critical Minerals PYQs',
    match_keywords: [
      'critical mineral',
      'critical minerals',
      'lithium triangle',
      'lithium',
      'salar',
      'rare earth',
      'cobalt',
      'congo',
      'drc',
      'reasi',
      'mandya',
      'ilmenite',
      'rutile',
      'monazite',
    ],
  },
  {
    slug: 'port-types-india',
    category: 'minerals_infra',
    term_en: 'Port Types in India (Tidal, Riverine, Natural, Landlocked)',
    term_hi: 'भारत के प्रमुख बंदरगाह प्रकार (ज्वारीय, नदीय, प्राकृतिक व स्थलरुद्ध)',
    short_def_en:
      'India’s 12 Major Ports (plus Vadhavan) differ sharply by coastal geomorphology—submergent west-coast harbours versus emergent east-coast artificial and riverine terminals.',
    short_def_hi:
      'भारत के प्रमुख बंदरगाह तटीय भू-आकृति के अनुसार भिन्न होते हैं—निमग्न पश्चिमी तट के प्राकृतिक बंदरगाह बनाम उन्मग्न पूर्वी तट के कृत्रिम व नदीय बंदरगाह।',
    upsc_trap_en:
      'Must-know UPSC 2023 Prelims port facts: Deendayal/Kandla (Gujarat) = TIDAL port; Syama Prasad Mookerjee/Kolkata–Haldia = India’s ONLY major RIVERINE port (Hooghly); Visakhapatnam = deepest LANDLOCKED natural harbour shielded by Dolphin’s Nose hill; Kamarajar/Ennore = India’s first corporatized major port; Vizhinjam (Kerala) = natural deepwater transshipment port.',
    upsc_trap_hi:
      'UPSC 2023 प्रमुख तथ्य: कांडला/दीनदयाल = ज्वारीय; कोलकाता–हल्दिया = एकमात्र प्रमुख नदीय बंदरगाह; विशाखापत्तनम = सबसे गहरा स्थलरुद्ध प्राकृतिक बंदरगाह (डॉल्फ़िन नोज़ पहाड़ी); एन्नोर/कामराजार = प्रथम कॉर्पोरेट प्रमुख बंदरगाह।',
    indian_examples: [
      'Kandla',
      'Mumbai',
      'Mormugao',
      'Kochi',
      'Visakhapatnam',
      'Kolkata',
    ],
    pyq_hint: 'Direct UPSC Prelims 2023 (Kamarajar, Mundra, Visakhapatnam Ports PYQ)',
    match_keywords: [
      'tidal port',
      'riverine port',
      'landlocked port',
      'transshipment',
      'kandla',
      'deendayal',
      'mundra',
      'jnpt',
      'nhava sheva',
      'mormugao',
      'new mangalore',
      'kochi',
      'vizhinjam',
      'tuticorin',
      'voc port',
      'ennore',
      'kamarajar',
      'visakhapatnam',
      'paradip',
      'haldia',
      'vadhavan',
    ],
  },
  {
    slug: 'national-waterways-india',
    category: 'minerals_infra',
    term_en: 'National Waterways of India',
    term_hi: 'भारत के राष्ट्रीय जलमार्ग (National Waterways — IWAI)',
    short_def_en:
      'Inland navigable river, canal, and backwater corridors declared by Parliament (111 waterways under the National Waterways Act, 2016) and developed by the Inland Waterways Authority of India (IWAI).',
    short_def_hi:
      'संसद द्वारा घोषित अंतर्देशीय नौगम्य नदी-नहर मार्ग (राष्ट्रीय जलमार्ग अधिनियम 2016 के तहत 111 जलमार्ग), जिनका विकास भारतीय अंतर्देशीय जलमार्ग प्राधिकरण (IWAI) करता है।',
    upsc_trap_en:
      'Verify exact terminal pairs: NW-1 = Prayagraj–Haldia (1,620 km, longest, Ganga–Bhagirathi–Hooghly); NW-2 = Sadiya–Dhubri (891 km, Brahmaputra, Assam); NW-3 = Kollam–Kottapuram (West Coast Canal + Champakara & Udyogamandal canals, Kerala); NW-4 = Kakinada–Puducherry (Godavari–Krishna); NW-5 = Brahmani–Mahanadi delta (Odisha–WB).',
    upsc_trap_hi:
      'सटीक मार्ग: NW-1 = प्रयागराज–हल्दिया (गंगा, सबसे लंबा); NW-2 = सदिया–धुबरी (ब्रह्मपुत्र); NW-3 = कोल्लम–कोट्टापुरम (केरल पश्चिमी तट नहर); NW-4 = काकीनाडा–पुडुचेरी; NW-5 = ब्राह्मणी–महानदी।',
    indian_examples: ['Ganga', 'Brahmaputra', 'Kochi', 'Mahanadi', 'Godavari'],
    pyq_hint: 'Tested in UPSC Prelims 2014 & Inland Water Transport Infrastructure PYQs',
    match_keywords: [
      'national waterway',
      'nw-1',
      'nw-2',
      'nw-3',
      'nw-4',
      'nw-5',
      'iwai',
      'prayagraj',
      'haldia',
      'sadiya',
      'dhubri',
      'kottapuram',
      'inland waterway',
      'jal marg vikas',
    ],
  },
  {
    slug: 'nuclear-thermal-power-geography',
    category: 'minerals_infra',
    term_en: 'Nuclear & Thermal Power Geography',
    term_hi: 'परमाणु एवं ताप विद्युत भूगोल (Nuclear Reactors & Thorium)',
    short_def_en:
      'India’s nuclear power plants are sited near abundant cooling water (coasts, large rivers, or reservoirs) and low seismic zones, while India’s three-stage nuclear programme targets vast coastal Thorium reserves.',
    short_def_hi:
      'भारत के परमाणु ऊर्जा संयंत्र पर्याप्त शीतलन जल (तट, नदियाँ या जलाशय) व कम भूकंपीय क्षेत्रों में स्थित हैं; तीन-चरणीय परमाणु कार्यक्रम तटीय थोरियम भंडार पर केंद्रित है।',
    upsc_trap_en:
      'Match all 7 operational nuclear sites cleanly: Tarapur (MH — India’s first), Kudankulam & Kalpakkam (TN), Kaiga (KA — Kali river), Kakrapar (GJ — Tapi river), Narora (UP — Ganga), Rawatbhata (RJ — Chambal). Monazite beach sands (rich in Thorium & Rare Earths) are found mainly along Kerala, Tamil Nadu, Odisha & Andhra coasts—monazite is NOT uniformly abundant along every Indian coast.',
    upsc_trap_hi:
      '7 कार्यरत परमाणु केंद्र: तारापुर (MH), कुडनकुलम व कलपक्कम (TN), कैगा (KA), काकरापार (GJ), नरौरा (UP), रावतभाटा (RJ)। मोनाज़ाइट (थोरियम) रेत मुख्यतः केरल, TN, ओडिशा व आंध्र तटों पर मिलती है।',
    indian_examples: ['Tapi', 'Chambal', 'Ganga', 'Kochi', 'Mahanadi'],
    pyq_hint: 'Tested in UPSC Prelims 2022 (Monazite/Thorium) & Nuclear Sites PYQs',
    match_keywords: [
      'nuclear power',
      'thermal power',
      'tarapur',
      'kudankulam',
      'kalpakkam',
      'kaiga',
      'kakrapar',
      'narora',
      'rawatbhata',
      'thorium',
      'monazite',
      'fast breeder',
      'pfbr',
    ],
  },
  {
    slug: 'millets-cropping-seasons',
    category: 'minerals_infra',
    term_en: 'Millets (Shree Anna) & Cropping Seasons',
    term_hi: 'मोटे अनाज (श्री अन्न) एवं फसल ऋतुएँ (Kharif, Rabi, Zaid)',
    short_def_en:
      'India’s agricultural calendar divides into Kharif (SW monsoon Jun–Oct), Rabi (winter Oct–Mar), and Zaid (short summer Mar–Jun); Millets ("Shree Anna") are C4 drought-hardy nutri-cereals thriving on marginal rain-fed soils.',
    short_def_hi:
      'भारतीय कृषि चक्र तीन ऋतुओं में बँटा है: खरीफ (मानसून जून–अक्टूबर), रबी (शीत अक्टूबर–मार्च) और जायद (ग्रीष्म); मोटे अनाज (श्री अन्न) कम पानी व शुष्क भूमि में उगने वाले पोषक अनाज हैं।',
    upsc_trap_en:
      'Watch crop-season & water traps: Kharif = Rice, Cotton, Jute, Groundnut, Soybean, Jowar, Bajra, Ragi, Tur/Arhar. Rabi = Wheat, Barley, Gram/Chana, Mustard, Linseed. Jowar is grown in BOTH Kharif and Rabi in Peninsular India. India is the world’s largest producer of Millets (Rajasthan leads Bajra, Karnataka leads Ragi, Maharashtra/Karnataka lead Jowar).',
    upsc_trap_hi:
      'खरीफ: धान, कपास, जूट, मूँगफली, सोयाबीन, बाजरा, रागी, अरहर। रबी: गेहूँ, जौ, चना, सरसों। प्रायद्वीपीय भारत में ज्वार खरीफ व रबी दोनों में उगाई जाती है। भारत विश्व का सबसे बड़ा श्री अन्न (मोटे अनाज) उत्पादक है।',
    indian_examples: ['Deccan Plateau', 'Karnataka Plateau', 'Malwa Plateau'],
    pyq_hint: 'Tested in UPSC Prelims 2013, 2019 & 2020 (Kharif/Rabi & Millets PYQs)',
    match_keywords: [
      'millet',
      'millets',
      'shree anna',
      'kharif',
      'rabi',
      'zaid',
      'jowar',
      'bajra',
      'ragi',
      'sorghum',
      'cropping season',
      'rain-fed',
      'sugarcane',
      'cotton',
    ],
  },
  {
    slug: 'eco-sensitive-zones-esz',
    category: 'minerals_infra',
    term_en: 'Eco-Sensitive Zones (ESZ) & Wildlife Law Trap',
    term_hi: 'पर्यावरण-संवेदनशील क्षेत्र (ESZ) एवं विधिक ट्रैप',
    short_def_en:
      'Fragile transition corridors ("shock absorbers") notified around National Parks and Wildlife Sanctuaries to regulate industrial, mining, and construction impacts while permitting sustainable local livelihoods.',
    short_def_hi:
      'राष्ट्रीय उद्यानों व अभयारण्यों के चारों ओर अधिसूचित संक्रमण क्षेत्र ("शॉक एब्ज़ॉर्बर") जहाँ खनन व प्रदूषणकारी उद्योग वर्जित हैं, पर स्थानीय कृषि व सतत आजीविका की अनुमति होती है।',
    upsc_trap_en:
      'THE #1 UPSC Prelims legal trap (2014 PYQ): Eco-Sensitive Zones are notified by MoEFCC under the ENVIRONMENT (PROTECTION) ACT, 1986 — NOT under the Wildlife (Protection) Act, 1972! Also, ESZs do NOT ban all human activities—organic agriculture, rainwater harvesting, and traditional practices are explicitly permitted/promoted.',
    upsc_trap_hi:
      'UPSC 2014 का सबसे बड़ा ट्रैप: ESZ की अधिसूचना वन्यजीव संरक्षण अधिनियम 1972 नहीं, बल्कि पर्यावरण (संरक्षण) अधिनियम, 1986 के तहत की जाती है! साथ ही ESZ में जैविक कृषि व पारंपरिक गतिविधियाँ प्रतिबंधित नहीं होतीं।',
    indian_examples: ['Jim Corbett', 'Kaziranga', 'Silent Valley', 'Gir'],
    pyq_hint: 'Direct UPSC Prelims 2014 (ESZ Act & Permitted Activities PYQ)',
    match_keywords: [
      'eco-sensitive zone',
      'eco sensitive zone',
      'esz',
      'environment protection act',
      'shock absorber',
      'epa 1986',
      'buffer',
    ],
  },
  {
    slug: 'coral-reefs-india-bleaching',
    category: 'minerals_infra',
    term_en: 'Coral Reefs in India & Bleaching',
    term_hi: 'भारत की प्रवाल भित्तियाँ एवं प्रवाल विरंजन (Coral Reefs & Bleaching)',
    short_def_en:
      'Symbiotic marine ecosystems built by coral polyps and photosynthetic zooxanthellae algae in warm (20°–25°C), clear, shallow, saline waters; ocean heatwaves expel zooxanthellae, causing coral bleaching.',
    short_def_hi:
      'उथले, स्वच्छ, खारे व गर्म समुद्री जल में प्रवाल पॉलिप और ज़ूज़ैंथिली शैवाल के सहजीवन से निर्मित पारिस्थितिकी तंत्र; समुद्री ताप बढ़ने से शैवाल अलग होकर प्रवाल विरंजन करते हैं।',
    upsc_trap_en:
      'Direct UPSC 2014 & 2018 PYQ trap: India’s 4 major coral reef zones are (1) Gulf of Kutch, (2) Gulf of Mannar, (3) Lakshadweep (Atolls), and (4) Andaman & Nicobar (Fringing/Barrier)—plus patch reefs at Malvan/Netrani. There are NO coral reefs in the Sundarbans because heavy freshwater dilution and river silt suffocate polyps!',
    upsc_trap_hi:
      'UPSC 2014 व 2018 ट्रैप: भारत के 4 प्रमुख प्रवाल क्षेत्र—कच्छ की खाड़ी, मन्नार की खाड़ी, लक्षद्वीप (एटॉल) और अंडमान-निकोबार हैं। सुंदरबन में मीठे पानी व भारी गाद के कारण कोई प्रवाल भित्ति नहीं है!',
    indian_examples: [
      'Gulf of Mannar',
      'Gulf of Kutch',
      'Lakshadweep',
      'Andaman',
    ],
    pyq_hint: 'Direct UPSC Prelims 2014 (Sundarbans Trap) & 2018 Coral Reefs PYQ',
    match_keywords: [
      'coral reef',
      'coral reefs',
      'coral bleaching',
      'zooxanthellae',
      'fringing reef',
      'barrier reef',
      'gulf of mannar',
      'gulf of kutch',
      'malvan',
      'marine national park',
    ],
  },

  // ============================================================================
  // 8. IVC SITES, ASHOKAN EDICTS, CAVES & TEMPLE REGIONS (10 concepts)
  // ============================================================================
  {
    slug: 'ivc-town-planning-water',
    category: 'history_culture',
    term_en: 'Indus Valley Civilization (IVC) Town Planning & Water',
    term_hi: 'सिंधु घाटी सभ्यता नगर नियोजन एवं जल प्रबंधन (IVC Sites)',
    short_def_en:
      'Bronze Age urban settlements featuring orthogonal grid streets, standardized burnt bricks, covered street drainage, and a raised Western Citadel paired with a Lower Town.',
    short_def_hi:
      'कांस्य युगीन नगरीय सभ्यता जिसकी विशेषता समकोण ग्रिड सड़कें, मानकीकृत पकी ईंटें, ढकी नालियाँ तथा पश्चिमी दुर्ग व निचला नगर विभाजन था।',
    upsc_trap_en:
      'UPSC 2021 & classic IVC exceptions: Dholavira (Rann of Kutch, UNESCO) had a UNIQUE 3-part division (Citadel, Middle, Lower), stone architecture & giant water reservoirs; Lothal (Bhogava river) had a tidal brick dockyard; Chanhudaro had NO citadel; Kalibangan (Ghaggar) had ploughed fields & fire altars; Rakhigarhi (Haryana) is the largest IVC site in India.',
    upsc_trap_hi:
      'UPSC 2021 व प्रमुख अपवाद: धोलावीरा (यूनेस्को) में 3-स्तरीय नगर, पत्थर निर्माण व विशाल जलाशय थे; लोथल (भोगवा) में गोदीवाड़ा; चन्हूदड़ो में कोई दुर्ग नहीं था; कालीबंगा में जुते खेत; राखीगढ़ी भारत का सबसे बड़ा स्थल है।',
    indian_examples: [
      'Dholavira',
      'Lothal',
      'Kalibangan',
      'Rakhigarhi',
      'Rann of Kutch',
    ],
    pyq_hint: 'Direct UPSC Prelims 2021 (Dholavira Water Harvesting) & IVC Site PYQs',
    match_keywords: [
      'indus valley',
      'harappan',
      'harappa',
      'mohenjo-daro',
      'dholavira',
      'lothal',
      'kalibangan',
      'rakhigarhi',
      'chanhudaro',
      'banawali',
      'surkotada',
      'daimabad',
      'citadel',
      'dockyard',
    ],
  },
  {
    slug: 'ashokan-edicts-scripts',
    category: 'history_culture',
    term_en: 'Ashokan Edicts & Scripts Geography',
    term_hi: 'अशोक के अभिलेख एवं लिपियों का भूगोल (Ashokan Edicts)',
    short_def_en:
      'Mauryan royal inscriptions (Major/Minor Rock Edicts and Pillar Edicts) carved along ancient trade routes to propagate Dhamma in local scripts and languages.',
    short_def_hi:
      'मौर्य सम्राट अशोक द्वारा प्राचीन व्यापारिक मार्गों के किनारे स्थानीय भाषाओं व लिपियों में धम्म प्रसार हेतु उत्कीर्ण प्रमुख/लघु शिलालेख और स्तंभलेख।',
    upsc_trap_en:
      'Direct UPSC 2022 & 2020 traps: Most Indian edicts are in Prakrit using BRAHMI script (left-to-right), whereas NW Pakistan edicts (Shahbazgarhi & Mansehra) use KHAROSTHI (right-to-left), and Kandahar uses Greek & Aramaic. Only 4 minor edicts explicitly name "Ashoka" (instead of Devanampiya Piyadasi): Maski, Gujarra, Nittur & Udegolam. Dhauli & Jaugada (Odisha) replace Rock Edicts XI–XIII with Separate Kalinga Edicts.',
    upsc_trap_hi:
      'अधिकांश अभिलेख प्राकृत–ब्राह्मी में हैं; शाहबाज़गढ़ी व मानसेहरा खरोष्ठी (दाएँ से बाएँ) में और कंधार ग्रीक–अरामाइक में हैं। केवल 4 अभिलेखों (मास्की, गुर्जरा, निट्टूर, उडेगोलम) में "अशोक" नाम स्पष्ट मिलता है।',
    indian_examples: ['Dhauli', 'Sanchi', 'Sarnath', 'Girnar', 'Maski'],
    pyq_hint: 'Direct UPSC Prelims 2022 (Ashokan Rock Edict Locations) & 2019 PYQ',
    match_keywords: [
      'ashokan',
      'ashoka',
      'rock edict',
      'pillar edict',
      'brahmi',
      'kharosthi',
      'dhauli',
      'jaugada',
      'erragudi',
      'kalsi',
      'girnar',
      'sopara',
      'maski',
      'kanganahalli',
      'sarnath',
      'shahbazgarhi',
      'mansehra',
    ],
  },
  {
    slug: 'buddhist-stupa-architecture',
    category: 'history_culture',
    term_en: 'Buddhist Stupa Architecture & Key Sites',
    term_hi: 'बौद्ध स्तूप स्थापत्य एवं प्रमुख स्थल (Stupa Architecture)',
    short_def_en:
      'Hemispherical relic mounds (Anda) topped by a square balcony (Harmika), mast (Yashti), and parasols (Chhatra), encircled by a circumambulatory path (Pradakshinapatha) and carved gateways (Toranas).',
    short_def_hi:
      'बौद्ध अवशेषों पर निर्मित अर्धगोलाकार टीला (अंड), जिसके शीर्ष पर हर्मिका, यष्टि व छत्र और चारों ओर प्रदक्षिणापथ व तोरणद्वार होते हैं।',
    upsc_trap_en:
      'UPSC 2023 PYQ trap: Stupa burial mounds existed BEFORE Buddhism (Vedic/pre-Buddhist tradition), though Buddhism popularized them as relic/votive monuments. Key regional sites: Sanchi & Bharhut (MP — sandstone), Amaravati & Nagarjunakonda (AP — white marble/limestone, Satavahana/Ikshvaku), Dhamek Stupa at Sarnath (UP — Gupta brick/stone).',
    upsc_trap_hi:
      'UPSC 2023 ट्रैप: स्तूप की अवधारणा बौद्ध धर्म से पूर्व भी मौजूद थी। प्रमुख स्थल: साँची व भरहुत (MP), अमरावती व नागार्जुनकोंडा (AP — सफेद संगमरमर/चूना पत्थर), धमेख स्तूप सारनाथ (UP)।',
    indian_examples: ['Sanchi', 'Sarnath', 'Amaravati', 'Nagarjunakonda'],
    pyq_hint: 'Direct UPSC Prelims 2023 (Stupa Origin & Dhanyakataka/Amaravati PYQs)',
    match_keywords: [
      'stupa',
      'sanchi',
      'bharhut',
      'amaravati',
      'dhanyakataka',
      'nagarjunakonda',
      'sarnath',
      'dhamek',
      'bodh gaya',
      'nalanda',
      'harmika',
      'torana',
      'chaitya',
      'vihara',
    ],
  },
  {
    slug: 'rock-cut-caves-ajanta-ellora-barabar',
    category: 'history_culture',
    term_en: 'Rock-Cut Caves: Ajanta vs Ellora vs Barabar',
    term_hi: 'शैलकृत गुफाएँ: अजंता बनाम एलोरा बनाम बराबर गुफाएँ',
    short_def_en:
      'Monolithic cave sanctuaries excavated into vertical cliffs for monastic residence (Viharas) and worship (Chaityas), spanning Mauryan granite polish to Deccan basalt murals and monoliths.',
    short_def_hi:
      'खड़ी चट्टानों को काटकर बनाए गए मठ (विहार) व प्रार्थना गृह (चैत्य), जिनमें मौर्यकालीन ग्रेनाइट पॉलिश से लेकर दक्कन के बेसाल्ट भित्तिचित्र व एकाश्म मंदिर शामिल हैं।',
    upsc_trap_en:
      'Exact UPSC comparison traps: Ajanta (Waghora river gorge, Satavahana/Vakataka) is EXCLUSIVELY Buddhist with tempera/fresco paintings (Padmapani); Ellora has ALL THREE faiths (Buddhist, Hindu, Jain) and the monolithic Kailasa temple carved top-down by Rashtrakuta Krishna I; Barabar & Nagarjuni (Bihar) are India’s OLDEST surviving rock-cut caves, donated by Ashoka/Dasharatha to the AJIVIKA sect (NOT Buddhists!).',
    upsc_trap_hi:
      'प्रमुख अंतर: अजंता (वाघोरा नदी) केवल बौद्ध है; एलोरा में बौद्ध, हिंदू व जैन तीनों हैं (राष्ट्रकूट कृष्ण प्रथम का कैलाश मंदिर); बराबर–नागार्जुनी (बिहार) भारत की प्राचीनतम गुफाएँ हैं जो आजीविकों को दान दी गई थीं (बौद्धों को नहीं)।',
    indian_examples: ['Ajanta', 'Ellora', 'Barabar', 'Elephanta', 'Bhimbetka'],
    pyq_hint: 'Direct UPSC Prelims 2013, 2021 (Ajanta–Waghora) & Cave Architecture PYQs',
    match_keywords: [
      'rock-cut',
      'ajanta',
      'ellora',
      'barabar',
      'nagarjuni',
      'ajivika',
      'waghora',
      'kailasa',
      'elephanta',
      'karla',
      'bhaja',
      'udayagiri',
      'khandagiri',
      'bagh caves',
      'badami',
      'sittanavasal',
    ],
  },
  {
    slug: 'temple-architecture-nagara-dravida-vesara',
    category: 'history_culture',
    term_en: 'Temple Architecture: Nagara, Dravida & Vesara',
    term_hi: 'मंदिर स्थापत्य शैलियाँ: नागर, द्रविड़ एवं बेसर',
    short_def_en:
      'Three regional classical temple traditions: Nagara (North India curvilinear Shikhara), Dravida (South India stepped pyramidal Vimana with towering Gopurams), and Vesara (Deccan hybrid).',
    short_def_hi:
      'भारतीय मंदिर स्थापत्य की तीन प्रमुख शैलियाँ: नागर (उत्तर भारत — वक्ररेखीय शिखर), द्रविड़ (दक्षिण भारत — पिरामिडनुमा विमान व विशाल गोपुरम) और बेसर (दक्कन की मिश्रित शैली)।',
    upsc_trap_en:
      'Distinguish defining traits: Nagara temples stand on raised stone platforms (Jagati), follow Panchayatan layout, have Amalaka/Kalasha atop the Shikhara, and usually LACK boundary walls/water tanks (Khajuraho, Konark, Modhera). Dravida temples feature enclosed compound walls, monumental Gopurams, stepped Vimana, and sacred water tanks (Brihadisvara/Thanjavur, Mahabalipuram). Vesara flourished under Chalukyas (Pattadakal, Aihole) and Hoysalas (Belur, Halebidu — stellate plan, soapstone).',
    upsc_trap_hi:
      'नागर (खजुराहो, कोणार्क, मोढेरा) में सामान्यतः चारदीवारी/तालाब नहीं होते व शिखर पर आमलक होता है; द्रविड़ (बृहदीश्वर, महाबलीपुरम) में चारदीवारी, गोपुरम व तालाब होते हैं; बेसर (पट्टदकल, होयसल–बेलूर/हलेबिदु) दक्कन की संकर शैली है।',
    indian_examples: [
      'Khajuraho',
      'Konark',
      'Hampi',
      'Mahabalipuram',
      'Thanjavur',
    ],
    pyq_hint: 'Classic UPSC Prelims Art & Culture Regional Temple Architecture PYQ',
    match_keywords: [
      'nagara',
      'dravida',
      'vesara',
      'shikhara',
      'vimana',
      'gopuram',
      'panchayatan',
      'khajuraho',
      'konark',
      'modhera',
      'brihadisvara',
      'thanjavur',
      'mahabalipuram',
      'pattadakal',
      'aihole',
      'hoysala',
      'hampi',
      'chausath yogini',
      'somnath',
    ],
  },
  {
    slug: 'sangam-ports-maritime-trade',
    category: 'history_culture',
    term_en: 'Sangam Ports & Ancient Maritime Trade',
    term_hi: 'संगमकालीन बंदरगाह एवं प्राचीन समुद्री व्यापार (Muziris, Puhar, Korkai)',
    short_def_en:
      'Flourishing early-historic Indian Ocean emporia documented in Sangam literature and the Periplus of the Erythraean Sea, exporting black pepper, pearls, muslin, and gemstones to Rome and SE Asia.',
    short_def_hi:
      'संगम साहित्य और पेरिप्लस ऑफ़ द एरिथ्रियन सी में वर्णित प्राचीन भारतीय बंदरगाह, जहाँ से रोम व दक्षिण-पूर्व एशिया को काली मिर्च, मोती, मलमल व रत्न निर्यात होते थे।',
    upsc_trap_en:
      'Direct UPSC 2023 PYQ pair-matching: Match dynasty & coast accurately—Muziris/Muchiri (Chera, Malabar/Kerala coast), Korkai (Pandya, Tamil coast — famed for pearl fisheries), Puhar/Kaveripattinam (Chola, Kaveri delta), Arikamedu (Indo-Roman bead/amphorae centre near Puducherry), Tamralipti (East coast/Bengal), and Barygaza/Bharuch & Sopara (West coast/Gujarat–Maharashtra).',
    upsc_trap_hi:
      'UPSC 2023 सटीक मिलान: मुज़िरिस (चेर, मालाबार), कोरकई (पांड्य, मोती व्यापार), पुहार/कावेरीपट्टिनम (चोल), अरिकामेडु (पुडुचेरी के पास रोमन व्यापार केंद्र), ताम्रलिप्ति (बंगाल), भड़ौच/बरीगाज़ा (गुजरात)।',
    indian_examples: ['Kochi', 'Kaveri', 'Puducherry', 'Lothal'],
    pyq_hint: 'Direct UPSC Prelims 2023 (Korkai, Poompuhar, Muchiri Ports PYQ)',
    match_keywords: [
      'sangam',
      'muziris',
      'muchiri',
      'korkai',
      'puhar',
      'poompuhar',
      'kaveripattinam',
      'arikamedu',
      'tamralipti',
      'barygaza',
      'bharuch',
      'periplus',
      'motupalli',
      'ghantasala',
      'kadura',
      'chaul',
    ],
  },
  {
    slug: 'unesco-world-heritage-sites',
    category: 'history_culture',
    term_en: 'UNESCO World Heritage Sites (Cultural vs Natural vs Mixed)',
    term_hi: 'यूनेस्को विश्व धरोहर स्थल (सांस्कृतिक, प्राकृतिक एवं मिश्रित)',
    short_def_en:
      'Sites of Outstanding Universal Value inscribed under the 1972 World Heritage Convention across Cultural, Natural, and Mixed categories.',
    short_def_hi:
      '1972 विश्व धरोहर कन्वेंशन के अंतर्गत सांस्कृतिक, प्राकृतिक और मिश्रित श्रेणियों में सूचीबद्ध अद्वितीय वैश्विक महत्व के स्थल।',
    upsc_trap_en:
      'Key UPSC Prelims fact: Khangchendzonga National Park (Sikkim) is India’s ONLY MIXED (both Cultural + Natural) UNESCO World Heritage Site! Recent Indian cultural additions include Dholavira, Kakatiya Rudreshwara/Ramappa Temple (Telangana), Santiniketan (WB), Sacred Ensembles of the Hoysalas (Belur, Halebidu, Somanathapura — KA), and Moidams of the Ahom Dynasty (Charaideo, Assam).',
    upsc_trap_hi:
      'अति-महत्वपूर्ण तथ्य: कंचनजंगा राष्ट्रीय उद्यान (सिक्किम) भारत का एकमात्र मिश्रित (सांस्कृतिक + प्राकृतिक) यूनेस्को धरोहर स्थल है! नवीनतम स्थलों में रामाप्पा मंदिर, शांतिनिकेतन, होयसल मंदिर व अहोम मोइदाम (असम) शामिल हैं।',
    indian_examples: [
      'Khangchendzonga',
      'Dholavira',
      'Hampi',
      'Kaziranga',
      'Sundarbans',
    ],
    pyq_hint: 'High-yield Cultural & Natural Heritage Current Affairs + Static PYQ',
    match_keywords: [
      'unesco',
      'world heritage',
      'khangchendzonga',
      'kanchenjunga',
      'ramappa',
      'santiniketan',
      'moidams',
      'charaideo',
      'ahom',
      'hoysalas',
      'rani ki vav',
      'fatehpur sikri',
      'great living chola',
    ],
  },
  {
    slug: 'species-habitat-matching',
    category: 'history_culture',
    term_en: 'Species–Habitat Matching (UPSC Prelims Classic)',
    term_hi: 'प्रजाति–आवास मानचित्र मिलान (Flagship Species & Habitats)',
    short_def_en:
      'Mapping India’s flagship endemic and threatened fauna to their exact river basins, grasslands, wetlands, and protected reserves—a signature annual UPSC Prelims question type.',
    short_def_hi:
      'भारत की प्रमुख स्थानिक व संकटग्रस्त वन्यजीव प्रजातियों का उनके सटीक नदी बेसिन, घासभूमि, आर्द्रभूमि और संरक्षित क्षेत्रों से मानचित्र मिलान।',
    upsc_trap_en:
      'Master these 6 high-frequency pairs: Greater One-horned Rhino (Kaziranga, Pobitora, Manas — alluvial Terai/Brahmaputra floodplains), Sangai Deer (Keibul Lamjao/Loktak phumdis), Hangul/Kashmir Stag (Dachigam NP, J&K), Dugong/Sea Cow (seagrass beds of Gulf of Mannar, Palk Bay, A&N, Gulf of Kutch), Gharial (clean fast rivers — Chambal Sanctuary), and Great Indian Bustard (arid grasslands — Desert NP Rajasthan).',
    upsc_trap_hi:
      '6 अनिवार्य मिलान: एक सींग वाला गैंडा (काजीरंगा/पोबितोरा), संगाई (केबुल लामजाओ/लोकतक), हंगुल (दाचीगाम J&K), डुगोंग (मन्नार की खाड़ी/अंडमान समुद्री घास), घड़ियाल (चंबल), ग्रेट इंडियन बस्टर्ड (डेज़र्ट NP राजस्थान)।',
    indian_examples: [
      'Kaziranga',
      'Loktak Lake',
      'Dachigam',
      'Gulf of Mannar',
      'Chambal',
    ],
    pyq_hint: 'Asked nearly every year in UPSC Prelims (2015–2025 Species–PA PYQs)',
    match_keywords: [
      'one-horned rhino',
      'rhinoceros',
      'kaziranga',
      'pobitora',
      'hangul',
      'dachigam',
      'dugong',
      'seagrass',
      'gharial',
      'chambal',
      'great indian bustard',
      'desert national park',
      'asiatic lion',
      'gir',
      'lion-tailed macaque',
      'snow leopard',
      'hemis',
      'gangetic dolphin',
      'olive ridley',
      'gahirmatha',
    ],
  },
  {
    slug: 'megalithic-neolithic-sites',
    category: 'history_culture',
    term_en: 'Megalithic & Neolithic Sites of India',
    term_hi: 'नवपाषाण एवं महापाषाण स्थल (Neolithic & Megalithic India)',
    short_def_en:
      'Prehistoric archaeological horizons marking the transition to settled farming/pottery (Neolithic) and Iron Age stone-circle burials (South Indian Megaliths).',
    short_def_hi:
      'स्थायी कृषि व मृदभांड के उदय (नवपाषाण) और दक्षिण भारत में लौह युगीन विशाल प्रस्तर कब्रों (महापाषाण) से जुड़े प्रागैतिहासिक पुरास्थल।',
    upsc_trap_en:
      'Direct UPSC 2021 & classic site traps: Burzahom (Kashmir — Neolithic pit dwellings & dog buried with master, NOT rock-cut shrines!); Mehrgarh (Balochistan — earliest agriculture/cotton); Chirand (Bihar — abundant bone tools); Koldihwa (UP — early rice evidence); Inamgaon (Maharashtra — Chalcolithic Jorwe culture); Adichanallur, Brahmagiri & Maski (South Indian Iron Age Megalithic urn/cist burials).',
    upsc_trap_hi:
      'UPSC 2021 ट्रैप: बुर्जहोम (कश्मीर) में गर्तावास (pit dwellings) व मालिक के साथ कुत्ते का शवाधान मिला है—शैलकृत मंदिर नहीं! मेहरगढ़ (प्राचीनतम कृषि), चिरांद (हड्डी के औज़ार), इनामगाँव (ताम्रपाषाण जोरवे), आदिचनल्लूर/ब्रह्मगिरि (महापाषाण)।',
    indian_examples: ['Burzahom', 'Bhimbetka', 'Inamgaon', 'Maski'],
    pyq_hint: 'Direct UPSC Prelims 2021 (Burzahom Trap) & Prehistoric Sites PYQs',
    match_keywords: [
      'neolithic',
      'megalithic',
      'chalcolithic',
      'paleolithic',
      'mesolithic',
      'burzahom',
      'gufkral',
      'mehrgarh',
      'chirand',
      'koldihwa',
      'inamgaon',
      'jorwe',
      'adichanallur',
      'brahmagiri',
      'bhimbetka',
      'pit dwelling',
      'ash mound',
    ],
  },
  {
    slug: 'bhakti-sufi-centres-geography',
    category: 'history_culture',
    term_en: 'Major Bhakti & Sufi Centres Geography',
    term_hi: 'प्रमुख भक्ति एवं सूफ़ी केंद्रों का भूगोल (Bhakti & Sufi Centres)',
    short_def_en:
      'Regional devotional traditions that spread vernacular literature, egalitarian ethics, and syncretic culture from Tamilakam across the Deccan to North and East India.',
    short_def_hi:
      'दक्षिण भारत (तमिलकम) से दक्कन, उत्तर व पूर्वी भारत तक क्षेत्रीय भाषाओं, समतावाद और समन्वयवादी संस्कृति का प्रसार करने वाले प्रमुख भक्ति व सूफ़ी केंद्र।',
    upsc_trap_en:
      'Check exact regional & sectarian mapping: Alvars (Vaishnava) & Nayanars (Shaiva) originated in Tamil Nadu (6th–9th c.); Virashaivas/Lingayats (Basavanna, Anubhava Mantapa) in Karnataka; Varkari tradition (Vitthala, Dnyaneshwar, Tukaram) centered at Pandharpur (Maharashtra); Chaitanya Mahaprabhu (Gaudiya Vaishnavism) in Bengal/Nabadwip & Puri; Sankardev (Ekasarana/Satras) in Assam; Chishti Sufi Khanqahs at Ajmer (Moinuddin Chishti), Delhi (Nizamuddin Auliya), and Pakpattan (Baba Farid).',
    upsc_trap_hi:
      'सही क्षेत्रीय मिलान: आलवार (वैष्णव) व नयनार (शैव) = तमिलनाडु; लिंगायत (बसवन्ना) = कर्नाटक; वारकरी = पंढरपुर (महाराष्ट्र); चैतन्य = बंगाल/पुरी; शंकरदेव (सत्र) = असम; चिश्ती सूफ़ी = अजमेर, दिल्ली व पाकपट्टन।',
    indian_examples: ['Ajmer', 'Pandharpur', 'Puri', 'Majuli', 'Thanjavur'],
    pyq_hint: 'Recurring UPSC Prelims Medieval History Bhakti–Sufi Chronology & Geography PYQs',
    match_keywords: [
      'bhakti',
      'sufi',
      'alvar',
      'nayanar',
      'lingayat',
      'virashaiva',
      'basavanna',
      'varkari',
      'pandharpur',
      'chaitanya',
      'sankardev',
      'satra',
      'chishti',
      'ajmer',
      'nizamuddin',
      'khanqah',
      'dargah',
      'ramanujacharya',
    ],
  },
];

export interface MapLocationConceptInput {
  name?: string;
  category?: string;
  subcategory?: string;
  sub_category?: string;
  subject_pillar?: string;
  summary?: string;
  facts?: string[];
  quick_facts?: string[];
  tags?: string[];
  state?: string;
  state_or_country?: string | null;
}

const REGEX_CACHE = new Map<string, RegExp>();

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(haystack: string, rawKeyword: string): boolean {
  const kw = rawKeyword.trim().toLowerCase();
  if (!kw || !haystack) return false;

  let re = REGEX_CACHE.get(kw);
  if (!re) {
    const escaped = escapeRegExp(kw);
    const isWordBounded = /^[a-z0-9]/.test(kw) && /[a-z0-9]$/.test(kw);
    // Strict \b boundaries for short acronyms/tokens (<= 4 chars) and clean alphanumeric tokens
    // prevent false positives like "la" inside "plateau", "sal" inside "saline", or "eez" inside longer words.
    re = isWordBounded
      ? new RegExp(`\\b${escaped}\\b`, 'i')
      : new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
    REGEX_CACHE.set(kw, re);
  }
  return re.test(haystack);
}

// Explicit theoretical terms that receive extra priority when scanning quiz text
const CORE_THEORY_TERMS_BY_SLUG: Record<string, string[]> = {
  'antecedent-river': ['antecedent', 'trans-himalayan'],
  'superimposed-river': ['superimposed', 'discordant'],
  'meander-youth-stage': ['meander', 'meanders', 'meandering', 'youth stage'],
  'ox-bow-lake': ['ox-bow', 'oxbow', 'kanwar', 'kabar'],
  'rift-valley-west-flowing': ['rift valley', 'west-flowing', 'west flowing'],
  'estuary-vs-delta': ['estuary', 'estuaries', 'delta', 'deltas'],
  'braided-channel-islands': ['braided', 'riverine island', 'river island', 'majuli'],
  'drainage-patterns': ['dendritic', 'radial', 'trellis', 'centripetal', 'drainage pattern'],
  'inland-endorheic-drainage': ['endorheic', 'inland drainage', 'ephemeral'],
  'water-divide': ['water divide', 'watershed'],
  'river-gorge-v-valley': ['gorge', 'canyon', 'v-shaped'],
  'alluvial-fan-piedmont': ['alluvial fan', 'megafan', 'piedmont'],
  'doab-panch-prayag': ['doab', 'panch prayag', 'devprayag', 'rudraprayag', 'karnaprayag'],
  'river-capture-piracy': ['river capture', 'river piracy', 'headward erosion'],
  'syntaxial-bend': ['syntaxial', 'hairpin bend', 'namcha barwa'],
  'bhabar-terai-bhangar-khadar': ['bhabar', 'terai', 'bhangar', 'khadar', 'kankar'],
  'karewas': ['karewa', 'karewas', 'zafran', 'saffron', 'lacustrine'],
  'duns-and-duars': ['dun', 'duns', 'duar', 'duars', 'dehradun'],
  'fold-vs-block-mountains': ['fold mountain', 'block mountain', 'horst', 'graben', 'escarpment'],
  'rain-shadow-zone': ['rain shadow', 'orographic', 'leeward', 'windward'],
  'bugyals-and-marg': ['bugyal', 'bugyals', 'gulmarg', 'sonamarg', 'alpine meadow', 'transhumance'],
  'mountain-pass-la-ghat': ['mountain pass', 'zoji la', 'shipki la', 'nathu la', 'palghat', 'thalghat', 'bhorghat'],
  'deccan-traps': ['deccan trap', 'deccan traps', 'basaltic', 'fissure eruption', 'regur'],
  'tectonic-lake': ['tectonic lake', 'wular'],
  'lagoon-kayal-backwaters': ['lagoon', 'kayal', 'kayals', 'backwater', 'backwaters'],
  'crater-meteoritic-lake': ['crater lake', 'meteoritic', 'meteorite', 'lonar'],
  'phumdis-floating-biomass': ['phumdi', 'phumdis', 'floating national park', 'keibul lamjao', 'sangai'],
  'montreux-record': ['montreux', 'ramsar'],
  'submergent-vs-emergent-coast': ['submergent', 'emergent', 'natural harbour', 'natural harbor'],
  'coral-atoll-vs-volcanic-island': ['atoll', 'coral', 'barren island', 'narcondam', 'volcanic island'],
  'strait-channel-isthmus': ['strait', 'isthmus', '10 degree', 'ten degree', '9 degree', '8 degree', 'duncan passage'],
  'national-park-vs-wildlife-sanctuary': ['national park', 'wildlife sanctuary', 'wildlife protection act', 'nbwl'],
  'biosphere-reserve-zones': ['biosphere reserve', 'biosphere', 'core zone', 'buffer zone', 'mab', 'wnbr'],
  'mangroves-pneumatophores': ['mangrove', 'mangroves', 'pneumatophore', 'pneumatophores', 'halophyte', 'viviparous'],
  'shola-forests': ['shola', 'sholas', 'nilgiri tahr'],
  'evergreen-vs-deciduous-forests': ['evergreen', 'deciduous', 'red sanders', 'monsoon forest'],
  'biodiversity-hotspots-india': ['biodiversity hotspot', 'hotspot', 'indo-burma', 'sundaland'],
  // World Geopolitics & Maritime Law
  'maritime-chokepoints-straits': ['chokepoint', 'chokepoints', 'hormuz', 'bab-el-mandeb', 'bab el-mandeb', 'malacca', 'bosporus', 'dardanelles', 'gibraltar'],
  'unclos-maritime-zones': ['unclos', 'territorial sea', 'contiguous zone', 'exclusive economic zone', 'eez', 'innocent passage'],
  'endorheic-landlocked-seas': ['caspian sea', 'aral sea', 'dead sea', 'tarik', 'hypersaline'],
  'mediterranean-black-red-sea-borders': ['mediterranean', 'black sea', 'red sea', 'dessey', 'gurt-br'],
  'south-china-sea-island-disputes': ['south china sea', 'spratly', 'paracel', 'scarborough shoal', 'nine-dash line', 'natuna'],
  'horn-of-africa-sahel-region': ['horn of africa', 'sahel', 'somalia', 'ethiopia', 'eritrea', 'djibouti'],
  'levant-fertile-crescent': ['levant', 'fertile crescent', 'mesopotamia', 'tigris', 'euphrates'],
  'arctic-routes-svalbard': ['arctic', 'svalbard', 'himadri', 'northern sea route', 'northwest passage', 'arctic council'],
  'exclave-enclave-buffer-zones': ['exclave', 'enclave', 'buffer zone', 'kaliningrad', 'nagorno-karabakh', 'golan heights', 'lachin corridor'],
  'strategic-corridors-imec-instc': ['imec', 'instc', 'chabahar', 'kaladan', 'sittwe', 'bandar abbas'],
  // Oceans & Climate
  'warm-vs-cold-ocean-currents': ['ocean current', 'warm current', 'cold current', 'gyre', 'gulf stream', 'kuroshio', 'oyashio', 'humboldt', 'benguela', 'agulhas'],
  'western-margin-hot-deserts': ['hot desert', 'western margin', 'atacama', 'namib', 'sahara', 'mojave', 'offshore trade winds'],
  'major-ocean-fishing-grounds': ['fishing ground', 'upwelling', 'grand banks', 'dogger bank', 'hokkaido', 'plankton'],
  'sargasso-sea': ['sargasso', 'sargassum', 'no land boundary'],
  'ring-of-fire-subduction': ['ring of fire', 'circum-pacific', 'subduction', 'mariana trench', 'island arc'],
  'east-african-rift-great-lakes': ['east african rift', 'great rift valley', 'lake victoria', 'lake tanganyika', 'lake malawi'],
  'mediterranean-climate-cs': ['mediterranean climate', 'winter rainfall', 'viticulture', 'chaparral', 'shifting westerlies'],
  'temperate-grasslands-world': ['temperate grassland', 'prairies', 'pampas', 'steppes', 'veld', 'downs', 'pustaz', 'chernozem'],
  'enso-el-nino-la-nina-iod': ['el nino', 'el niño', 'la nina', 'la niña', 'enso', 'indian ocean dipole', 'positive iod', 'walker circulation'],
  'itcz-monsoon-mechanism': ['itcz', 'monsoon trough', 'mascarene high', 'somali jet', 'tropical easterly jet'],
  // Minerals & Infra
  'gondwana-vs-tertiary-coal': ['gondwana', 'tertiary coal', 'lignite', 'coking coal', 'jharia', 'raniganj', 'neyveli', 'singareni'],
  'dharwar-chotanagpur-mineral-belt': ['dharwar', 'chotanagpur', 'chota nagpur', 'ruhr of india', 'bailadila', 'kudremukh', 'singhbhum', 'jaduguda'],
  'black-vs-laterite-soil': ['laterite', 'leaching', 'black cotton soil', 'self-ploughing', 'regur'],
  'critical-minerals-lithium-triangle': ['critical mineral', 'critical minerals', 'lithium triangle', 'lithium', 'rare earth', 'cobalt', 'reasi'],
  'port-types-india': ['tidal port', 'riverine port', 'landlocked port', 'transshipment', 'kandla', 'deendayal', 'vizhinjam', 'kamarajar'],
  'national-waterways-india': ['national waterway', 'nw-1', 'nw-2', 'nw-3', 'nw-4', 'nw-5', 'iwai', 'inland waterway'],
  'nuclear-thermal-power-geography': ['nuclear power', 'tarapur', 'kudankulam', 'kalpakkam', 'kaiga', 'kakrapar', 'narora', 'rawatbhata', 'thorium', 'monazite'],
  'millets-cropping-seasons': ['millet', 'millets', 'shree anna', 'kharif', 'rabi', 'zaid', 'jowar', 'bajra', 'ragi'],
  'eco-sensitive-zones-esz': ['eco-sensitive zone', 'eco sensitive zone', 'esz', 'environment protection act', 'shock absorber'],
  'coral-reefs-india-bleaching': ['coral reef', 'coral reefs', 'coral bleaching', 'zooxanthellae', 'gulf of mannar', 'gulf of kutch'],
  // History & Culture
  'ivc-town-planning-water': ['indus valley', 'harappan', 'dholavira', 'lothal', 'kalibangan', 'rakhigarhi', 'chanhudaro', 'dockyard'],
  'ashokan-edicts-scripts': ['ashokan', 'rock edict', 'pillar edict', 'brahmi', 'kharosthi', 'dhauli', 'jaugada', 'maski', 'erragudi'],
  'buddhist-stupa-architecture': ['stupa', 'sanchi', 'bharhut', 'amaravati', 'dhanyakataka', 'nagarjunakonda', 'harmika', 'torana'],
  'rock-cut-caves-ajanta-ellora-barabar': ['rock-cut', 'ajanta', 'ellora', 'barabar', 'nagarjuni', 'ajivika', 'waghora', 'kailasa'],
  'temple-architecture-nagara-dravida-vesara': ['nagara', 'dravida', 'vesara', 'shikhara', 'vimana', 'gopuram', 'khajuraho', 'brihadisvara', 'hoysala'],
  'sangam-ports-maritime-trade': ['sangam', 'muziris', 'muchiri', 'korkai', 'puhar', 'poompuhar', 'arikamedu', 'tamralipti', 'barygaza'],
  'unesco-world-heritage-sites': ['unesco', 'world heritage', 'khangchendzonga', 'ramappa', 'santiniketan', 'moidams'],
  'species-habitat-matching': ['one-horned rhino', 'hangul', 'dachigam', 'dugong', 'gharial', 'great indian bustard', 'kaziranga'],
  'megalithic-neolithic-sites': ['neolithic', 'megalithic', 'chalcolithic', 'burzahom', 'mehrgarh', 'chirand', 'inamgaon', 'adichanallur'],
  'bhakti-sufi-centres-geography': ['bhakti', 'sufi', 'alvar', 'nayanar', 'lingayat', 'varkari', 'pandharpur', 'chishti', 'sankardev'],
};

const SUBCATEGORY_FALLBACK_CONCEPTS: Record<string, string[]> = {
  rivers: ['drainage-patterns', 'estuary-vs-delta'],
  mountains_passes: ['fold-vs-block-mountains', 'mountain-pass-la-ghat'],
  lakes_wetlands: ['tectonic-lake', 'lagoon-kayal-backwaters'],
  plateaus_plains_deserts: ['deccan-traps', 'black-vs-laterite-soil'],
  ramsar_wetlands: ['montreux-record', 'lagoon-kayal-backwaters'],
  national_parks: ['national-park-vs-wildlife-sanctuary', 'eco-sensitive-zones-esz'],
  wildlife_sanctuaries: ['national-park-vs-wildlife-sanctuary', 'eco-sensitive-zones-esz'],
  tiger_reserves: ['national-park-vs-wildlife-sanctuary', 'species-habitat-matching'],
  biosphere_reserves: ['biosphere-reserve-zones', 'biodiversity-hotspots-india'],
  minerals_belts: ['dharwar-chotanagpur-mineral-belt', 'gondwana-vs-tertiary-coal'],
  ports_waterways: ['port-types-india', 'national-waterways-india'],
  agriculture_soils: ['black-vs-laterite-soil', 'millets-cropping-seasons'],
  energy_industry: ['nuclear-thermal-power-geography', 'gondwana-vs-tertiary-coal'],
  ivc_prehistoric: ['ivc-town-planning-water', 'megalithic-neolithic-sites'],
  ancient_medieval_sites: ['ashokan-edicts-scripts', 'temple-architecture-nagara-dravida-vesara'],
  buddhist_jain_caves: ['rock-cut-caves-ajanta-ellora-barabar', 'buddhist-stupa-architecture'],
  temples_heritage: ['temple-architecture-nagara-dravida-vesara', 'unesco-world-heritage-sites'],
  straits_seas: ['maritime-chokepoints-straits', 'unclos-maritime-zones'],
  ocean_currents_winds: ['warm-vs-cold-ocean-currents', 'major-ocean-fishing-grounds'],
  world_mountains_plateaus: ['ring-of-fire-subduction', 'east-african-rift-great-lakes'],
  world_deserts_grasslands: ['western-margin-hot-deserts', 'temperate-grasslands-world'],
  world_minerals_industry: ['critical-minerals-lithium-triangle', 'strategic-corridors-imec-instc'],
  places_in_news_world: ['exclave-enclave-buffer-zones', 'strategic-corridors-imec-instc'],
  places_in_news_india: ['strategic-corridors-imec-instc', 'eco-sensitive-zones-esz'],
};

const PILLAR_FALLBACK_CONCEPTS: Record<string, string[]> = {
  environment: ['national-park-vs-wildlife-sanctuary', 'eco-sensitive-zones-esz'],
  history_culture: ['unesco-world-heritage-sites', 'temple-architecture-nagara-dravida-vesara'],
  human_economic: ['dharwar-chotanagpur-mineral-belt', 'port-types-india'],
  current_affairs: ['strategic-corridors-imec-instc', 'exclave-enclave-buffer-zones'],
};

const CONCEPT_BY_SLUG: Record<string, MapTheoryConcept> = (() => {
  const map: Record<string, MapTheoryConcept> = {};
  for (const c of MAP_THEORY_CONCEPTS) {
    map[c.slug] = c;
  }
  return map;
})();

function resolveCategoryFallbackSlugs(
  subCat: string,
  pillar: string,
  catText: string
): string[] {
  const direct = SUBCATEGORY_FALLBACK_CONCEPTS[subCat];
  if (direct && direct.length > 0) return direct;

  // Heuristic category fallback for legacy/generic category strings
  if (catText.includes('tiger') || catText.includes('national park') || catText.includes('sanctuary')) {
    return ['national-park-vs-wildlife-sanctuary', 'eco-sensitive-zones-esz'];
  }
  if (catText.includes('biosphere')) {
    return ['biosphere-reserve-zones', 'biodiversity-hotspots-india'];
  }
  if (catText.includes('ramsar') || catText.includes('wetland')) {
    return ['montreux-record', 'lagoon-kayal-backwaters'];
  }
  if (catText.includes('port') || catText.includes('waterway')) {
    return ['port-types-india', 'national-waterways-india'];
  }
  if (catText.includes('strait') || catText.includes('sea')) {
    return ['maritime-chokepoints-straits', 'unclos-maritime-zones'];
  }
  if (catText.includes('current') || catText.includes('wind')) {
    return ['warm-vs-cold-ocean-currents', 'major-ocean-fishing-grounds'];
  }
  if (catText.includes('mineral') || catText.includes('coal')) {
    return ['dharwar-chotanagpur-mineral-belt', 'gondwana-vs-tertiary-coal'];
  }
  if (catText.includes('history') || catText.includes('heritage') || catText.includes('temple') || catText.includes('cave')) {
    return ['unesco-world-heritage-sites', 'temple-architecture-nagara-dravida-vesara'];
  }

  return PILLAR_FALLBACK_CONCEPTS[pillar] ?? [];
}

/**
 * Deterministically returns up to 4 most relevant UPSC map-linked theory concepts
 * for a selected map pin, matching specific pin keywords (name, summary, facts,
 * tags, state) plus broader subcategory/pillar fallbacks so sparse pins still
 * surface 1-2 foundational UPSC concepts.
 */
export function getConceptsForMapLocation(
  location: MapLocationConceptInput
): MapTheoryConcept[] {
  const nameText = (location.name ?? '').toLowerCase();
  const subCat = (location.subcategory ?? location.sub_category ?? '').toLowerCase();
  const pillar = (location.subject_pillar ?? '').toLowerCase();
  const catText = [
    location.category ?? '',
    subCat.replace(/_/g, ' '),
    pillar.replace(/_/g, ' '),
  ]
    .join(' ')
    .toLowerCase();
  const factsList = location.facts ?? location.quick_facts ?? [];
  const bodyText = [
    location.summary ?? '',
    ...factsList,
    ...(location.tags ?? []),
    location.state ?? location.state_or_country ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const scored: Array<{ concept: MapTheoryConcept; score: number; index: number }> =
    [];

  for (let i = 0; i < MAP_THEORY_CONCEPTS.length; i++) {
    const concept = MAP_THEORY_CONCEPTS[i];
    let score = 0;

    // 1. Direct example / pin-name match (highest precision)
    for (const ex of concept.indian_examples) {
      if (nameText && matchesKeyword(nameText, ex)) {
        score += 7;
        break;
      }
    }

    // 2. Match keywords against name, body (summary + facts + tags + state), and category
    let nameKwHits = 0;
    let bodyKwHits = 0;
    let catKwHits = 0;

    for (const kw of concept.match_keywords) {
      if (nameText && matchesKeyword(nameText, kw)) {
        nameKwHits += 1;
      }
      if (bodyText && matchesKeyword(bodyText, kw)) {
        bodyKwHits += 1;
      }
      if (catText && matchesKeyword(catText, kw)) {
        catKwHits += 1;
      }
    }

    score += Math.min(nameKwHits, 2) * 6;
    score += Math.min(bodyKwHits, 3) * 3;
    score += Math.min(catKwHits, 1) * 2;

    if (score >= 3) {
      scored.push({ concept, score, index: i });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  const results: MapTheoryConcept[] = scored.slice(0, 4).map((item) => item.concept);

  // 3. Broader subcategory / pillar fallback so sparse pins (Tiger Reserves, Wetlands,
  // Ports, Straits, Historical Sites, etc.) still surface 1-2 foundational concepts
  if (results.length < 2) {
    const fallbackSlugs = resolveCategoryFallbackSlugs(subCat, pillar, catText);
    const existingSlugs = new Set<string>(results.map((c) => c.slug));
    for (const slug of fallbackSlugs) {
      if (results.length >= 2) break;
      if (existingSlugs.has(slug)) continue;
      const fallbackConcept = CONCEPT_BY_SLUG[slug];
      if (fallbackConcept) {
        results.push(fallbackConcept);
        existingSlugs.add(slug);
      }
    }
  }

  return results;
}

/**
 * Scans quiz question stem + explanation text for UPSC geography theory keywords
 * and deterministically returns up to `limit` (default 3) matching concepts.
 */
export function extractConceptsFromText(
  text: string,
  limit = 3
): MapTheoryConcept[] {
  const normalized = (text ?? '').trim().toLowerCase();
  if (!normalized || limit <= 0) return [];

  const scored: Array<{ concept: MapTheoryConcept; score: number; index: number }> =
    [];

  for (let i = 0; i < MAP_THEORY_CONCEPTS.length; i++) {
    const concept = MAP_THEORY_CONCEPTS[i];
    let score = 0;

    // High priority for explicit theoretical term matches
    const coreTerms = CORE_THEORY_TERMS_BY_SLUG[concept.slug] ?? [];
    for (const term of coreTerms) {
      if (matchesKeyword(normalized, term)) {
        score += 6;
      }
    }

    // Secondary score for broader match_keywords (rivers, landforms, examples)
    let kwHits = 0;
    for (const kw of concept.match_keywords) {
      if (matchesKeyword(normalized, kw)) {
        kwHits += 1;
      }
    }
    score += Math.min(kwHits, 3) * 2;

    if (score >= 4) {
      scored.push({ concept, score, index: i });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((item) => item.concept);
}
