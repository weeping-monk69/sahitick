export type MapTheoryCategory =
  | 'rivers'
  | 'landforms'
  | 'wetlands_coasts'
  | 'ecology'
  | 'world_geopolitics'
  | 'oceans_climate'
  | 'minerals_infra'
  | 'history_culture';

export type ConceptDiagramId =
  | 'antecedent-river'
  | 'rift-valley'
  | 'v-vs-u-valley'
  | 'drainage-patterns'
  | 'estuary-vs-delta'
  | 'oxbow-meander'
  | 'bhabar-terai'
  | 'orographic-rainshadow'
  | 'coral-atoll-lagoon'
  | 'consequent-superimposed'
  | 'mountain-pass'
  | 'lake-types';

export interface MapTheoryConcept {
  slug: string;
  category: MapTheoryCategory;
  diagramId?: ConceptDiagramId;
  term_en: string;
  term_hi: string;
  simple_analogy_en: string;
  simple_analogy_hi: string;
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
    diagramId: 'antecedent-river',
    term_en: 'Antecedent River',
    term_hi: 'पूर्ववर्ती नदी (Antecedent River)',
    simple_analogy_en:
      'Imagine pushing a block of wood upward into a running saw — the saw keeps cutting straight through. The Himalayas rose upward while Indus, Sutlej & Brahmaputra kept slicing straight down into deep gorges.',
    simple_analogy_hi:
      'मान लो चलती आरी के नीचे से लकड़ी ऊपर आ रही हो — आरी उसे सीधा चीरती रहती है। हिमालय ऊपर उठता गया और सिंधु, सतलज व ब्रह्मपुत्र उसे काटकर गहरे गॉर्ज बनाते गए।',
    short_def_en:
      'A river older than the mountains it crosses, keeping its original course by carving deep gorges as the land slowly lifts beneath it.',
    short_def_hi:
      'पर्वत श्रेणी के उठने से पहले से बहने वाली नदी, जो भूमि के ऊपर उठने के साथ गहरा गॉर्ज काटकर अपना पुराना रास्ता बनाए रखती है।',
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
    diagramId: 'consequent-superimposed',
    term_en: 'Superimposed River',
    term_hi: 'अध्यारोपित नदी (Superimposed River)',
    simple_analogy_en:
      'Like tracing a line with a sharp knife through soft cake frosting right onto the hard biscuit below — once the soft top rock washes away, the river stays stamped onto the buried hard rock.',
    simple_analogy_hi:
      'जैसे केक की मुलायम ऊपरी परत पर चाकू से खींची लकीर नीचे के सख्त बिस्किट पर भी छप जाती है — ऊपरी नरम चट्टान कटने के बाद भी नदी नीचे की कठोर चट्टान पर वही रास्ता काटती रहती है।',
    short_def_en:
      'A river that formed its path on a younger soft rock cover and kept cutting that exact path into older, harder buried rocks underneath.',
    short_def_hi:
      'वह नदी जिसने ऊपरी मुलायम चट्टानों पर अपना रास्ता बनाया और उनके हटने के बाद नीचे दबी प्राचीन कठोर चट्टानों पर भी वही मार्ग जारी रखा।',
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
    diagramId: 'oxbow-meander',
    term_en: 'Meander & Youth-Stage Meander',
    term_hi: 'विसर्प एवं युवावस्था विसर्प (Meander)',
    simple_analogy_en:
      'Pour water gently on a nearly flat marble floor — it does not rush straight, it wiggles like a snake. Slow rivers on flat plains swing sideways in S-loops called meanders.',
    simple_analogy_hi:
      'समतल फर्श पर धीरे पानी डालो तो वह सीधा न जाकर साँप की तरह लहराकर बहता है। कम ढाल वाले मैदान में नदी के ऐसे ही S-आकार के घुमाव विसर्प कहलाते हैं।',
    short_def_en:
      'Wide S-shaped river bends formed when slow water on flat plains erodes outer banks and drops sand on inner banks.',
    short_def_hi:
      'कम ढाल वाले मैदान में नदी द्वारा बाहरी किनारे को काटने और भीतरी किनारे पर रेत जमा करने से बने S-आकार के घुमावदार मोड़।',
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
    diagramId: 'oxbow-meander',
    term_en: 'Ox-bow Lake',
    term_hi: 'गोखुर झील (Ox-bow Lake)',
    simple_analogy_en:
      'Imagine a racing river taking a flood shortcut straight across a hairpin U-turn, stranding the old curved road behind as a crescent-shaped pond — shaped like a cow’s hoof (गोखुर).',
    simple_analogy_hi:
      'बाढ़ में तेज़ नदी घुमावदार मोड़ का लंबा चक्कर छोड़कर सीधा शॉर्टकट काट देती है — पीछे छूटा अर्धचंद्राकार तालाब गाय के खुर (गोखुर) जैसा दिखता है।',
    short_def_en:
      'A crescent-shaped lake left stranded when floodwater cuts straight through a tight meander neck and seals off the old loop with silt.',
    short_def_hi:
      'बाढ़ के समय नदी द्वारा तीखे विसर्प को सीधा काट देने पर अलग छूटे पुराने मोड़ से बनने वाली अर्धचंद्राकार झील।',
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
    diagramId: 'rift-valley',
    term_en: 'Rift Valley & West-Flowing Rivers',
    term_hi: 'भ्रंश घाटी एवं पश्चिम-प्रवाही नदियाँ (Rift Valley)',
    simple_analogy_en:
      'Hold 3 thick books pressed together and slowly pull the outer two apart — the middle book slips down to form a trench! Narmada flows straight through that dropped middle trench between Vindhya and Satpura.',
    simple_analogy_hi:
      'तीन मोटी किताबें सटाकर पकड़ो और बाहर वाली दो को थोड़ा खींचो — बीच वाली किताब नीचे खिसककर खाई बना देगी। नर्मदा विंध्य और सतपुड़ा के बीच ऐसी ही धँसी हुई घाटी में बहती है।',
    short_def_en:
      'A steep-walled linear trough formed when a block of crust drops between parallel faults; Narmada and Tapi drain west through such troughs into the Arabian Sea.',
    short_def_hi:
      'दो समानांतर भ्रंशों के बीच भूपर्पटी के नीचे धँसने से बनी संकरी घाटी; नर्मदा और तापी ऐसी ही भ्रंश घाटियों से पश्चिम की ओर अरब सागर में बहती हैं।',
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
    diagramId: 'estuary-vs-delta',
    term_en: 'Estuary vs Delta',
    term_hi: 'ज्वारनदमुख बनाम डेल्टा (Estuary vs Delta)',
    simple_analogy_en:
      'An Estuary is a high-pressure garden hose spraying straight into a pool (fast, clean funnel — Narmada). A Delta is muddy water trickling onto flat sand, dropping piles of mud and splitting into fingers (Ganga, Godavari).',
    simple_analogy_hi:
      'ज्वारनदमुख तेज़ पाइप की धार जैसा है जो बिना गाद छोड़े सीधा समुद्र में मिलता है (नर्मदा)। डेल्टा धीमे कीचड़ भरे पानी जैसा है जो मुहाने पर गाद के द्वीप बनाकर कई धाराओं में बँट जाता है (गंगा, गोदावरी)।',
    short_def_en:
      'An estuary is a clean, funnel-shaped tidal river mouth with little silt; a delta is a wide alluvial fan built where slow rivers drop silt and split into distributaries.',
    short_def_hi:
      'ज्वारनदमुख वह कीपाकार ज्वारीय मुहाना है जहाँ गाद नहीं जमती; डेल्टा वह त्रिभुजाकार जलोढ़ मैदान है जहाँ धीमी नदियाँ गाद जमाकर कई शाखाओं में बँटती हैं।',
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
    diagramId: 'oxbow-meander',
    term_en: 'Braided Channel & Riverine Islands',
    term_hi: 'गुंफित जलमार्ग एवं नदी द्वीप (Braided Channel)',
    simple_analogy_en:
      'Picture braided hair: when a silt-heavy river hits a wide flat valley, it drops mounds of sand in its own path and weaves around them in criss-crossing strands — creating islands like Majuli.',
    simple_analogy_hi:
      'गुँथी हुई चोटी की कल्पना करो — भारी गाद वाली नदी चौड़े मैदान में आते ही अपने रास्ते में रेत के टीले जमा कर देती है और उनके चारों ओर कई धाराओं में बँटकर माजुली जैसे नदी द्वीप बनाती है।',
    short_def_en:
      'Interwoven river channels split by shifting sandbars and islands when a sediment-heavy river enters a wide, gentle valley.',
    short_def_hi:
      'जब अत्यधिक गाद वाली नदी चौड़ी और कम ढाल वाली घाटी में आती है, तो रेत के टीलों व द्वीपों के बीच कई आपस में गुँथी धाराओं में बँट जाती है।',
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
    diagramId: 'drainage-patterns',
    term_en: 'Drainage Patterns (Dendritic, Radial, Trellis, Centripetal)',
    term_hi: 'अपवाह प्रतिरूप (वृक्षाकार, अरीय, जालीनुमा, अभिकेंद्रीय)',
    simple_analogy_en:
      'Think of 4 everyday shapes: Dendritic = tree branches (Ganga), Trellis = city grid streets meeting at 90°, Radial = bicycle spokes shooting outward from a hill (Amarkantak), Centripetal = water draining inward into a sinkhole (Loktak).',
    simple_analogy_hi:
      '4 सरल आकार याद रखो: वृक्षाकार = पेड़ की डालियाँ (गंगा), जालीनुमा = 90° पर मिलती गलियाँ, अरीय = पहिए की तीलियों सा बाहर निकलना (अमरकंटक), अभिकेंद्रीय = चारों ओर से कटोरे में पानी भरना (लोकतक)।',
    short_def_en:
      'The map shape of a river network controlled by slope and rock layers: Dendritic (tree-like), Trellis (90° joins), Radial (outward from dome), and Centripetal (inward into a basin).',
    short_def_hi:
      'ढाल और चट्टानों के अनुसार नदी-तंत्र की आकृति: वृक्षाकार (शाखावत), जालीनुमा (90° समकोण), अरीय (शिखर से चारों ओर) और अभिकेंद्रीय (बेसिन के केंद्र की ओर)।',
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
    diagramId: 'drainage-patterns',
    term_en: 'Inland / Endorheic Drainage',
    term_hi: 'अंतःस्थलीय अपवाह तंत्र (Inland Drainage)',
    simple_analogy_en:
      'Like rain filling a backyard bowl with no drainpipe — the water never reaches the street (ocean) and simply dries up or pools in a salty marsh like the Rann of Kutch.',
    simple_analogy_hi:
      'जैसे बिना नाली वाले कटोरे में भरा पानी बाहर सड़क (समुद्र) तक नहीं पहुँचता और वहीं सूख जाता है — लूनी जैसी नदियाँ समुद्र से पहले ही कच्छ के रण में समा जाती हैं।',
    short_def_en:
      'A closed river basin where streams evaporate or sink into desert marshes and salt lakes without ever reaching the ocean.',
    short_def_hi:
      'वह बंद अपवाह तंत्र जिसमें नदियाँ समुद्र तक पहुँचे बिना ही मरुस्थलीय दलदल या खारी झीलों में सूखकर विलीन हो जाती हैं।',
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
    diagramId: 'drainage-patterns',
    term_en: 'Water Divide',
    term_hi: 'जल-विभाजक (Water Divide)',
    simple_analogy_en:
      'Picture the top ridge of a sloped house roof: raindrops falling an inch to the left slide into the Arabian Sea, and drops an inch to the right slide into the Bay of Bengal.',
    simple_analogy_hi:
      'ढलवाँ छत की बीच वाली चोटी समझो — बाईं ओर गिरी बूँदें अरब सागर की तरफ और दाईं ओर गिरी बूँदें बंगाल की खाड़ी की तरफ बह जाती हैं।',
    short_def_en:
      'A ridge, upland, or mountain crest that splits rainfall between two neighboring river basins flowing toward opposite seas.',
    short_def_hi:
      'वह ऊँची भूमि या पर्वत कटक जो दो पड़ोसी नदी बेसिनों को अलग कर वर्षा जल को विपरीत दिशाओं में बाँट देता है।',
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
    diagramId: 'v-vs-u-valley',
    term_en: 'River Gorge & V-Shaped Valley',
    term_hi: 'महाखड्ड (गॉर्ज) एवं V-आकार की घाटी (Gorge)',
    simple_analogy_en:
      'A fast mountain river acts like a vertical power-cutter, drilling straight DOWN into rock to carve a narrow V-notch — unlike a heavy glacier that bulldozes a wide, flat U-trough.',
    simple_analogy_hi:
      'पहाड़ों की तेज़ नदी कटर की तरह सीधा नीचे काटकर तीखी V-आकार की संकरी खाई (गॉर्ज) बनाती है, जबकि भारी हिमनद दीवारें घिसकर चौड़ी U-घाटी बनाता है।',
    short_def_en:
      'A deep, narrow, steep-sided V-shaped valley sliced downward by a fast, youthful river on a steep gradient.',
    short_def_hi:
      'नदी की युवावस्था में तीव्र ढाल के कारण सीधे नीचे कटाव से बनी गहरी, संकरी और खड़ी दीवारों वाली V-आकार की घाटी।',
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
    diagramId: 'bhabar-terai',
    term_en: 'Alluvial Fan & Piedmont Plain',
    term_hi: 'जलोढ़ पंख एवं गिरिपाद मैदान (Alluvial Fan)',
    simple_analogy_en:
      'When a fast truck carrying gravel hits sudden brakes at the bottom of a hill, the pebbles spill out in a hand-fan cone — that pebble apron at the Himalayas’ foot is an alluvial fan.',
    simple_analogy_hi:
      'तेज़ रफ्तार पहाड़ी नदी जैसे ही अचानक समतल मैदान में आकर धीमी होती है, अपने सारे पत्थर-बजरी हाथ के पंखे के आकार में वहीं बिखेर देती है — यही जलोढ़ पंख है।',
    short_def_en:
      'A fan-shaped cone of boulders, gravel, and sand dropped abruptly where a fast mountain river exits a narrow gorge onto a flat foothill plain.',
    short_def_hi:
      'पर्वत की संकरी घाटी से निकलते ही वेग घटने से नदी द्वारा गिरिपाद में पंखे के आकार में जमा कंकड़-पत्थर व रेत का ढेर।',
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
    diagramId: 'drainage-patterns',
    term_en: 'Doab & Panch Prayag',
    term_hi: 'दोआब एवं पंच प्रयाग (Doab & Panch Prayag)',
    simple_analogy_en:
      '“Do-Ab” literally means “Two Waters” — the super-fertile wedge of land sandwiched between two joining rivers (like a slice of pizza between two streams). Panch Prayag are the 5 holy river-junctions feeding the Ganga.',
    simple_analogy_hi:
      '“दो-आब” का सीधा अर्थ है दो नदियों के बीच की उपजाऊ ज़मीन। पंच प्रयाग उत्तराखंड के वे पाँच संगम हैं जहाँ पाँच पहाड़ी नदियाँ एक-एक कर अलकनंदा में मिलकर गंगा बनाती हैं।',
    short_def_en:
      'A Doab is fertile alluvial land lying between two converging rivers; Panch Prayag are Uttarakhand’s five confluences where Himalayan rivers join Alaknanda before forming the Ganga.',
    short_def_hi:
      'दोआब दो मिलती नदियों के बीच की उपजाऊ भूमि है; पंच प्रयाग उत्तराखंड के पाँच संगम हैं जहाँ हिमालयी नदियाँ अलकनंदा में मिलकर गंगा बनाती हैं।',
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
    simple_analogy_en:
      'Imagine two neighbors digging tunnels on opposite sides of a ridge — the faster, steeper river digs backward right through the hill and “hijacks” its slower neighbor’s upper water!',
    simple_analogy_hi:
      'मान लो पहाड़ के दोनों ओर दो नदियाँ बह रही हैं — ज़्यादा तेज़ और ढाल वाली नदी पीछे की ओर पहाड़ काटकर पड़ोसी नदी का ऊपरी पानी अपनी तरफ मोड़कर “अपहरण” कर लेती है।',
    short_def_en:
      'A steeper, faster-eroding river cuts backward through a ridge and hijacks the upper flow of a neighboring river into its own channel.',
    short_def_hi:
      'जब तीव्र ढाल वाली नदी पीछे की ओर पहाड़ काटकर पड़ोसी नदी के ऊपरी जल को अपनी धारा में मोड़ लेती है।',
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
    simple_analogy_en:
      'Push a flexible ruler straight against two heavy corner posts — both ends snap sharply backward like hairpins! The Himalayas bend southward at Nanga Parbat (W) and Namcha Barwa (E) the exact same way.',
    simple_analogy_hi:
      'लचीली पट्टी को दो कठोर कोनों से टकराओ तो उसके दोनों सिरे हेयरपिन की तरह पीछे मुड़ जाते हैं — हिमालय भी नंगा पर्वत (पश्चिम) और नामचा बरवा (पूर्व) पर ऐसे ही दक्षिण की ओर तीखा मुड़ता है।',
    short_def_en:
      'Sharp southward hairpin turns at both ends of the Himalayas where the northward-moving Indian Plate struck rigid crustal corners.',
    short_def_hi:
      'भारतीय प्लेट के उत्तर की ओर टकराव से हिमालय के दोनों सिरों पर दक्षिण की ओर बने तीखे हेयरपिन मोड़।',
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
    diagramId: 'bhabar-terai',
    term_en: 'Bhabar, Terai, Bhangar & Khadar',
    term_hi: 'भाबर, तराई, बांगर एवं खादर (Northern Plains Zones)',
    simple_analogy_en:
      'Pour water onto a pile of big marbles (Bhabar) — it vanishes underneath! It pops back out on the flat sponge below (Terai), then flows past older high terraces (Bhangar) and fresh annual flood mud (Khadar).',
    simple_analogy_hi:
      'बड़े पत्थरों के ढेर (भाबर) पर पानी डालो तो वह नीचे गायब हो जाता है, फिर आगे समतल ज़मीन (तराई) पर वापस निकलकर दलदल बनाता है; इसके आगे पुरानी ऊँची मिट्टी (बांगर) और नई उपजाऊ मिट्टी (खादर) मिलती है।',
    short_def_en:
      'Four N→S Northern Plains belts: Bhabar (porous pebbles where streams vanish), Terai (marshy re-emergence), Bhangar (older upland alluvium with Kankar), and Khadar (fresh flood silt).',
    short_def_hi:
      'उत्तर भारत मैदान की चार पट्टियाँ (उत्तर→दक्षिण): भाबर (पथरीली पट्टी जहाँ नदियाँ लुप्त होती हैं), तराई (दलदली पुनः प्रकट क्षेत्र), बांगर (पुरानी जलोढ़) और खादर (नई उपजाऊ जलोढ़)।',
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
    diagramId: 'lake-types',
    term_en: 'Karewas',
    term_hi: 'करेवा (Karewas)',
    simple_analogy_en:
      'Millions of years ago, Kashmir Valley was one giant mountain lake. When it drained out, it left behind flat, creamy lake-bed terraces — nature’s custom flowerpots for Kashmiri Saffron (Zafran)!',
    simple_analogy_hi:
      'लाखों वर्ष पहले कश्मीर घाटी एक विशाल झील थी। उसका पानी निकलने के बाद पीछे बची समतल, उपजाऊ चिकनी मिट्टी की परतें ही करेवा हैं — जहाँ दुनिया का प्रसिद्ध कश्मीरी केसर उगता है।',
    short_def_en:
      'Thick, flat-topped ancient lake-bed (lacustrine) and glacial clay terraces in the Kashmir Valley between the Pir Panjal and Greater Himalayas.',
    short_def_hi:
      'पीर पंजाल और महान हिमालय के बीच कश्मीर घाटी में प्राचीन झील के सूखने से बने समतल, उपजाऊ चिकनी मिट्टी के टीले।',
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
    diagramId: 'bhabar-terai',
    term_en: 'Duns & Duars',
    term_hi: 'दून एवं द्वार (Duns & Duars)',
    simple_analogy_en:
      'West = Duns (flat valley bowls tucked between mountains, like Dehradun); East = Duars (“doors” to Bhutan — lush rainy foothill plains covered in tea gardens).',
    simple_analogy_hi:
      'पश्चिम में “दून” पहाड़ों के बीच की समतल घाटियाँ हैं (देहरादून); पूर्व में “द्वार” भूटान के प्रवेश द्वार जैसे नम मैदान हैं जो चाय बागानों के लिए मशहूर हैं।',
    short_def_en:
      'Duns are flat longitudinal valleys between Lesser Himalayas and Shiwaliks in the west (Dehradun); in Sikkim–Assam, Shiwaliks give way to rainy alluvial floodplains called Duars.',
    short_def_hi:
      'पश्चिमी हिमालय में लघु हिमालय व शिवालिक के बीच की समतल घाटियाँ दून हैं (देहरादून); पूर्वी हिमालय में शिवालिक के स्थान पर उपजाऊ द्वार मैदान मिलते हैं।',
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
    diagramId: 'rift-valley',
    term_en: 'Fold vs Block Mountains (Horst & Graben)',
    term_hi: 'वलित बनाम भ्रंशोत्थ पर्वत (Fold vs Block Mountains)',
    simple_analogy_en:
      'Push a tablecloth from both sides — it wrinkles UP into Fold Mountains (Himalayas). Pull brittle crust apart along cracks — blocks snap up (Horst = Satpura) and drop down (Graben = Narmada Rift).',
    simple_analogy_hi:
      'मेज़पोश को दोनों सिरों से दबाओ तो सिलवटें उठती हैं — यही वलित पर्वत (हिमालय) हैं। कठोर चट्टान में दरार पड़कर एक हिस्सा ऊपर रहे (हॉर्स्ट = सतपुड़ा) और बगल वाला नीचे धँसे (ग्राबेन) तो ब्लॉक पर्वत बनता है।',
    short_def_en:
      'Fold mountains buckle upward under plate compression (Himalayas); Block mountains (Horsts) stand raised between parallel faults next to dropped rift valleys (Grabens).',
    short_def_hi:
      'वलित पर्वत प्लेटों के संपीड़न से मुड़कर बनते हैं (हिमालय); ब्लॉक पर्वत (हॉर्स्ट) समानांतर भ्रंशों के बीच ऊपर उठे रहते हैं जबकि धँसा हिस्सा भ्रंश घाटी (ग्राबेन) बनाता है।',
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
    diagramId: 'orographic-rainshadow',
    term_en: 'Rain Shadow Zone (Orographic Rainfall)',
    term_hi: 'वृष्टि छाया क्षेत्र (Rain Shadow Zone)',
    simple_analogy_en:
      'A mountain squeezes a wet monsoon cloud like a sponge on its front face (Mumbai/Konkan gets drenched), leaving only wrung-out dry air to spill down the back side (Pune/Deccan stays dry).',
    simple_analogy_hi:
      'पर्वत गीले मानसूनी बादल को स्पंज की तरह अपने सामने वाले ढाल (कोंकण-मुंबई) पर निचोड़ देता है — पीछे की तरफ (पुणे-दक्कन) केवल सूखी हवा उतरती है, यही वृष्टि छाया है।',
    short_def_en:
      'A dry zone on the leeward (back) side of a mountain where descending air warms up after dumping its rain on the windward slope.',
    short_def_hi:
      'पर्वत के पीछे (पवन-विमुख) का शुष्क क्षेत्र, जहाँ सामने के ढाल पर भारी वर्षा के बाद नीचे उतरती हवा गर्म व सूखी हो जाती है।',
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
    diagramId: 'v-vs-u-valley',
    term_en: 'Bugyals & Marg',
    term_hi: 'बुग्याल एवं मर्ग (Alpine Summer Meadows)',
    simple_analogy_en:
      'When winter snow melts above the mountain tree-line, nature rolls out lush green carpets too high for tall trees — shepherds bring flocks up here every summer (Bugyals in Uttarakhand, Margs in Kashmir).',
    simple_analogy_hi:
      'पहाड़ों पर जहाँ पेड़ उगना बंद हो जाते हैं और गर्मियों में बर्फ पिघलती है, वहाँ मखमली हरी घास के मैदान निकल आते हैं — उत्तराखंड में इन्हें बुग्याल और कश्मीर में मर्ग कहते हैं।',
    short_def_en:
      'High-altitude Himalayan summer pastures sitting between the tree line and permanent snowline, used by nomadic herders.',
    short_def_hi:
      'हिमालय में वृक्ष-रेखा से ऊपर और स्थायी हिम-रेखा से नीचे स्थित उच्च ऊँचाई के मखमली चरागाह, जहाँ गर्मियों में पशुचारण होता है।',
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
    diagramId: 'mountain-pass',
    term_en: 'Mountain Pass (La / Ghat)',
    term_hi: 'पर्वतीय दर्रा (ला / घाट — Mountain Pass)',
    simple_analogy_en:
      'Think of a giant wall with a low doorway carved right between two towers — instead of climbing the icy peaks, traders, highways, and rivers slip through that low notch (“La” in Ladakh/Tibet, “Ghat” in Western Ghats).',
    simple_analogy_hi:
      'ऊँची दीवार के दो मीनारों के बीच बना प्राकृतिक दरवाज़ा समझो — ऊँचे शिखर चढ़ने के बजाय सड़कें, व्यापारी और नदियाँ इसी निचले रास्ते (हिमालय में “ला”, पश्चिमी घाट में “घाट”) से पार जाती हैं।',
    short_def_en:
      'A natural low saddle or gap between mountain peaks serving as a navigable route for trade, armies, and rivers.',
    short_def_hi:
      'दो पर्वत शिखरों के बीच पार करने का प्राकृतिक निचला मार्ग — जिसे हिमालय में “ला” और पश्चिमी घाट में “घाट” या “गैप” कहते हैं।',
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
    simple_analogy_en:
      'Imagine hot pancake batter oozing quietly out of long cracks in the pan, layer upon layer, cooling into giant dark stairs (“Trappa” = stairs) — weathering that dark basalt rock gave India its Black Cotton Soil!',
    simple_analogy_hi:
      'मान लो ज़मीन की लंबी दरारों से शांत लावा परत-दर-परत फैलकर सीढ़ियों (“ट्रैप”) जैसा जम गया — इसी काली बेसाल्ट चट्टान के टूटने से महाराष्ट्र-दक्कन की काली कपास मिट्टी बनी।',
    short_def_en:
      'Step-like flood basalt layers formed ~66 million years ago by quiet fissure lava eruptions as India drifted over the Reunion Hotspot.',
    short_def_hi:
      'लगभग 6.6 करोड़ वर्ष पूर्व रीयूनियन हॉटस्पॉट के ऊपर भारतीय प्लेट के गुजरने पर दरारी लावा उद्गार से बनी सीढ़ीनुमा बेसाल्ट परतें।',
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
    diagramId: 'lake-types',
    term_en: 'Tectonic Lake',
    term_hi: 'विवर्तनिक झील (Tectonic Lake)',
    simple_analogy_en:
      'When earth’s crust cracks and a chunk of ground sinks like an elevator floor, rivers fill that sunken basin to create a deep Tectonic Lake — Wular Lake is Kashmir’s giant sunken basin fed by Jhelum.',
    simple_analogy_hi:
      'भूकंपीय हलचल से जब ज़मीन का कोई हिस्सा धँसकर गहरी द्रोणी बना ले और उसमें नदी का पानी भर जाए, तो विवर्तनिक झील बनती है — जैसे कश्मीर की वुलर झील।',
    short_def_en:
      'A lake filling a natural basin formed when Earth’s crust warps, folds, or drops along tectonic faults.',
    short_def_hi:
      'विवर्तनिक हलचल (भ्रंशन या धँसाव) से बनी प्राकृतिक द्रोणी में पानी भरने से निर्मित झील।',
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
    diagramId: 'coral-atoll-lagoon',
    term_en: 'Lagoon / Kayal (Backwaters)',
    term_hi: 'लैगून / कयाल (पश्चजल — Lagoon / Kayal)',
    simple_analogy_en:
      'Ocean waves pile up a long sand wall (sandbar) just off the beach, trapping a calm pocket of salty-fresh water behind it — like Chilika in Odisha, Pulicat behind Sriharikota, and Kerala’s Kayals.',
    simple_analogy_hi:
      'समुद्री लहरें तट के पास रेत की दीवार (बालू रोधिका) खड़ी कर देती हैं जिसके पीछे शांत खारा पानी फँस जाता है — ओडिशा में चिल्का, आंध्र में पुलिकट और केरल में यही कयाल कहलाते हैं।',
    short_def_en:
      'A shallow coastal body of brackish water partly cut off from the open sea by a sandbar or barrier island; called Kayals along Kerala’s Malabar coast.',
    short_def_hi:
      'बालू रोधिका या तटीय द्वीप द्वारा खुले समुद्र से आंशिक रूप से अलग उथला खारा जलाशय; केरल के मालाबार तट पर इन्हें कयाल कहते हैं।',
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
    diagramId: 'lake-types',
    term_en: 'Crater / Meteoritic Impact Lake',
    term_hi: 'क्रेटर / उल्कापिंड प्रभाव झील (Meteoritic Impact Lake)',
    simple_analogy_en:
      'Drop a heavy marble into wet clay — it blasts a round bowl with a raised rim. A speeding space rock smashed into Maharashtra’s basalt rock ~50,000 years ago, creating Lonar Lake!',
    simple_analogy_hi:
      'गीली मिट्टी में ज़ोर से कंचा मारो तो गोल गड्ढा और उभरा किनारा बनता है — करीब 50,000 साल पहले एक उल्कापिंड महाराष्ट्र की बेसाल्ट चट्टान से टकराया और लोनार झील बन गई।',
    short_def_en:
      'A circular bowl-shaped lake filling a depression blasted either by a volcanic crater or a hyper-velocity meteoritic strike.',
    short_def_hi:
      'ज्वालामुखी मुख या तेज़ रफ्तार उल्कापिंड के टकराव से बने गोल गड्ढे में पानी भरने से बनी झील।',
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
    simple_analogy_en:
      'Imagine giant spongy grass-and-soil rafts thick enough for deer to walk and balance on — Loktak Lake’s floating Phumdis even make the Sangai deer look like it is “dancing” as the mat bounces!',
    simple_analogy_hi:
      'झील पर तैरते घास-मिट्टी के मोटे स्पंज जैसे गद्दे समझो जिन पर हिरण चल सकते हैं — इन लचकदार फुमदियों पर संतुलन बनाते हुए संगाई हिरण नाचता (“डांसिंग डियर”) प्रतीत होता है।',
    short_def_en:
      'Thick, spongy floating mats of tangled plants, soil, and organic matter drifting across Manipur’s Loktak Lake.',
    short_def_hi:
      'मणिपुर की लोकतक झील पर तैरने वाले वनस्पति, मिट्टी और कार्बनिक पदार्थों के घने स्पंज जैसे प्राकृतिक द्वीप।',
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
    simple_analogy_en:
      'Think of the Ramsar list as a hall of VIP wetlands, and the Montreux Record as its “ICU Ward” — flagging wetlands in urgent danger from pollution or human damage.',
    simple_analogy_hi:
      'रामसर सूची को प्रमुख आर्द्रभूमियों की लिस्ट मानो और मॉन्ट्रेक्स रिकॉर्ड को उसका “ICU वार्ड” — जहाँ प्रदूषण या मानवीय खतरे से जूझती आर्द्रभूमियों को विशेष निगरानी में रखा जाता है।',
    short_def_en:
      'A special Ramsar Convention register flagging international wetlands whose ecological health has degraded or is threatened by human activity.',
    short_def_hi:
      'रामसर कन्वेंशन के अंतर्गत उन प्रमुख आर्द्रभूमियों की विशेष सूची जिनका पारिस्थितिक संतुलन मानवीय हस्तक्षेप या प्रदूषण से खतरे में है।',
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
    diagramId: 'estuary-vs-delta',
    term_en: 'Submergent vs Emergent Coast',
    term_hi: 'निमग्न बनाम उन्मग्न तट (Submergent vs Emergent Coast)',
    simple_analogy_en:
      'Submergent = sunken shoreline with deep water right up to the dock (great for natural ships/ports like Mumbai). Emergent = gently rising shallow beach built by river silt (wide East Coast deltas where ports need dredging).',
    simple_analogy_hi:
      'निमग्न तट में ज़मीन धँसने से किनारे पर ही गहरा पानी मिलता है (मुंबई जैसे प्राकृतिक बंदरगाह); उन्मग्न तट उथला व चौड़ा होता है (पूर्वी तट के डेल्टा, जहाँ कृत्रिम बंदरगाह बनाने पड़ते हैं)।',
    short_def_en:
      'Submergent coasts form when land sinks (deep natural harbours, narrow plains); emergent coasts form by uplift or heavy silt deposit (wide flat plains and shallow deltas).',
    short_def_hi:
      'निमग्न तट भूमि धँसने से बनते हैं (गहरे प्राकृतिक बंदरगाह); उन्मग्न तट उत्थान व गाद जमाव से बनते हैं (चौड़े मैदान व उथले डेल्टा)।',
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
    diagramId: 'coral-atoll-lagoon',
    term_en: 'Coral Atoll vs Volcanic Island',
    term_hi: 'प्रवाल द्वीप (एटॉल) बनाम ज्वालामुखीय द्वीप',
    simple_analogy_en:
      'Imagine a necklace of tiny marine builders (corals) growing straight UP around a slowly sinking volcanic mountain — once the mountain disappears below water, only a ring of coral islands around a calm blue pool remains (Lakshadweep)!',
    simple_analogy_hi:
      'डूबते समुद्री पहाड़ के चारों ओर प्रवाल जीव ऊपर की ओर चूने की अंगूठी बनाते रहते हैं — पहाड़ डूबने के बाद बीच में शांत लैगून और चारों ओर लक्षद्वीप जैसे प्रवाल द्वीप बच जाते हैं।',
    short_def_en:
      'Coral atolls are low ring-shaped islands built by coral reefs around lagoons; volcanic islands rise directly from seafloor magma or subduction arcs.',
    short_def_hi:
      'प्रवाल एटॉल समुद्री पॉलिप जीवों के कैल्शियम कंकाल से लैगून के चारों ओर बने निम्न द्वीप हैं; ज्वालामुखीय द्वीप समुद्री ज्वालामुखी उद्गार से ऊपर उठते हैं।',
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
    simple_analogy_en:
      'Strait = narrow water bridge joining 2 seas (Palk Strait); Channel = wider sea highway between islands (10° Channel); Isthmus = narrow land bridge joining 2 continents (Panama).',
    simple_analogy_hi:
      'जलडमरूमध्य = दो सागरों को जोड़ने वाली संकरी जल-गली (पाक स्ट्रेट); चैनल = दो द्वीपों के बीच चौड़ा समुद्री मार्ग (10° चैनल); स्थलडमरूमध्य = दो भूभागों को जोड़ने वाला संकरा ज़मीनी पुल (पनामा)।',
    short_def_en:
      'A Strait is a narrow waterway linking two seas; a Channel is a wider sea passage between landmasses; an Isthmus is a narrow land strip connecting two large landmasses.',
    short_def_hi:
      'जलडमरूमध्य दो सागरों को जोड़ने वाला संकरा जलमार्ग है; चैनल अपेक्षाकृत चौड़ा समुद्री मार्ग है; स्थलडमरूमध्य दो बड़े भूभागों को जोड़ने वाली संकरी स्थलीय पट्टी है।',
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
    simple_analogy_en:
      'Think of a National Park as a strict “No Trespassing” fortress (no grazing, no private land rights) and a Wildlife Sanctuary as a protected neighborhood where some regulated local grazing may still be allowed.',
    simple_analogy_hi:
      'राष्ट्रीय उद्यान को सख्त “नो-एंट्री” किला समझो (चराई व निजी अधिकार पूरी तरह बंद), जबकि अभयारण्य में कुछ सीमित व नियंत्रित स्थानीय अधिकारों की अनुमति मिल सकती है।',
    short_def_en:
      'Both are created under the Wildlife (Protection) Act, 1972; National Parks bar grazing and private rights strictly, while Sanctuaries may allow limited regulated human rights.',
    short_def_hi:
      'दोनों वन्यजीव संरक्षण अधिनियम 1972 के तहत बनते हैं; राष्ट्रीय उद्यान में चराई व निजी अधिकार पूर्णतः बंद रहते हैं, जबकि अभयारण्य में सीमित विनियमित अनुमति संभव है।',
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
    simple_analogy_en:
      'Picture an archery target with 3 rings: Bullseye = Core (untouched nature), Middle ring = Buffer (science & quiet eco-tourism), Outer ring = Transition (villages farming sustainably alongside nature).',
    simple_analogy_hi:
      'तीरंदाज़ी के 3 गोलों की तरह समझो: सबसे भीतर कोर (अछूता जंगल), बीच में बफ़र (शोध व इको-पर्यटन), और सबसे बाहर संक्रमण क्षेत्र (प्रकृति के साथ सतत मानव बस्तियाँ व खेती)।',
    short_def_en:
      'Large UNESCO MAB conservation landscapes organized in three concentric zones: strict Core, research/eco-tourism Buffer, and sustainable-use Transition zone.',
    short_def_hi:
      'यूनेस्को MAB मॉडल के तहत तीन संकेंद्रित क्षेत्रों वाला संरक्षण क्षेत्र: पूर्णतः सुरक्षित कोर, शोध/पर्यटन हेतु बफ़र, और सतत उपयोग हेतु संक्रमण क्षेत्र।',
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
    diagramId: 'estuary-vs-delta',
    term_en: 'Mangroves & Pneumatophores',
    term_hi: 'मैंग्रोव एवं श्वसन मूल (Mangroves & Pneumatophores)',
    simple_analogy_en:
      'Waterlogged coastal mud has zero air — so mangrove trees poke hundreds of “snorkel tubes” (pneumatophores) straight up out of the mud to breathe oxygen, and even sprout baby plants right on the branch before dropping!',
    simple_analogy_hi:
      'तटीय कीचड़ में हवा नहीं होती, इसलिए मैंग्रोव पेड़ साँस लेने के लिए ज़मीन से ऊपर सैकड़ों “स्नॉर्कल पाइप” जैसी जड़ें (श्वसन मूल) निकाल लेते हैं ताकि ऑक्सीजन मिल सके।',
    short_def_en:
      'Salt-tolerant coastal forests thriving in tidal mud using upward breathing roots (pneumatophores), stilt roots, and branch-germinating (viviparous) seeds.',
    short_def_hi:
      'खारे ज्वारीय कीचड़ में उगने वाले लवण-सहिष्णु वन जो ऊपर निकली श्वसन जड़ों (न्यूमैटोफोर) और डाल पर ही अंकुरित होने वाले बीजों से जीवित रहते हैं।',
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
    diagramId: 'orographic-rainshadow',
    term_en: 'Shola Forests',
    term_hi: 'शोला वन (Shola Forests)',
    simple_analogy_en:
      'On windswept Nilgiri hilltops, cold winds keep open slopes grassy, so stunted evergreen forests huddle inside sheltered valley folds like green blankets — acting like giant water sponges for South Indian rivers.',
    simple_analogy_hi:
      'दक्षिणी पश्चिमी घाट की ऊँची पहाड़ियों पर तेज़ हवाओं से बचकर छोटे सदाबहार जंगल घास के मैदानों के बीच की घाटियों में सिमटे रहते हैं — ये स्पंज की तरह पानी रोककर नदियों को वर्षभर जल देते हैं।',
    short_def_en:
      'Stunted tropical montane evergreen forest pockets nestled inside sheltered valleys amid rolling high-altitude grasslands of the southern Western Ghats.',
    short_def_hi:
      'दक्षिणी पश्चिमी घाट की ऊँची पहाड़ियों में घास के मैदानों के बीच सुरक्षित घाटियों में पाए जाने वाले छोटे पर्वतीय सदाबहार वन।',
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
    diagramId: 'orographic-rainshadow',
    term_en: 'Tropical Evergreen vs Moist/Dry Deciduous',
    term_hi: 'उष्णकटिबंधीय सदाबहार बनाम पर्णपाती वन',
    simple_analogy_en:
      'Evergreen trees get rain almost all year so they never go bald at once (always green canopy); Deciduous (Monsoon) trees face a dry Indian summer so they drop all leaves together to save water — just like shutting windows in peak heat!',
    simple_analogy_hi:
      'सदाबहार वनों को सालभर पानी मिलता है इसलिए वे हमेशा हरे रहते हैं; पर्णपाती (मानसूनी) वन भीषण गर्मी में पानी बचाने के लिए एक साथ पत्तियाँ गिरा देते हैं — भारत के सबसे बड़े हिस्से में यही पर्णपाती वन हैं।',
    short_def_en:
      'Evergreen forests thrive in >200 cm rain staying green all year (Rosewood, Mahogany); Deciduous forests grow in 70–200 cm rain and shed leaves in dry summer (Teak, Sal, Sandalwood).',
    short_def_hi:
      'सदाबहार वन >200 सेमी वर्षा में वर्षभर हरे रहते हैं (शीशम, महोगनी); पर्णपाती (मानसूनी) वन 70–200 सेमी वर्षा में गर्मी में पत्तियाँ गिराते हैं (सागौन, साल, चंदन)।',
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
    simple_analogy_en:
      'A Biodiversity Hotspot isn’t just “rich in wildlife” — it’s a treasure vault ON FIRE: it must have ≥1,500 unique plants found nowhere else AND have already lost ≥70% of its natural home.',
    simple_analogy_hi:
      'बायोडायवर्सिटी हॉटस्पॉट का मतलब केवल घना जंगल नहीं, बल्कि “खतरे में पड़ा अनमोल खज़ाना” है — जहाँ ≥1,500 अनोखे स्थानिक पौधे हों और ≥70% मूल जंगल नष्ट हो चुका हो।',
    short_def_en:
      'Conservation priority zones (Norman Myers criteria) having ≥1,500 endemic vascular plant species AND ≥70% loss of original habitat.',
    short_def_hi:
      'नॉर्मन मायर्स मानदंड के अनुसार ऐसे क्षेत्र जहाँ ≥1,500 स्थानिक पादप प्रजातियाँ हों और ≥70% मूल प्राकृतिक आवास नष्ट हो चुका हो।',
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
    simple_analogy_en:
      'Think of global oceans as wide highways squeezed through one narrow toll booth — block Hormuz, Bab-el-Mandeb, or Malacca for a single week and global oil & container traffic jams overnight.',
    simple_analogy_hi:
      'विश्व के महासागरों को चौड़े हाईवे समझो जो एक संकरे टोल-बूथ से गुजरते हैं — होर्मुज, बाब-अल-मंदेब या मलक्का रुक जाएँ तो दुनिया की तेल व व्यापार सप्लाई ठप हो जाती है।',
    short_def_en:
      'Narrow sea passages carrying huge shares of world oil, gas, and cargo shipping, making them high-stakes geopolitical flashpoints.',
    short_def_hi:
      'संकरी समुद्री गलियारे जिनसे विश्व के तेल, गैस व व्यापार का बड़ा हिस्सा गुजरता है और जो अत्यंत सामरिक महत्व रखते हैं।',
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
    simple_analogy_en:
      'Picture your house front yard: up to 12 NM is your locked front garden (full sovereignty), 24 NM is your security-camera zone (customs/policing), and 200 NM (EEZ) is your fishing & oil-drilling license — others can still walk past!',
    simple_analogy_hi:
      'घर के आँगन जैसा समझो: 12 NM तक आपका निजी आँगन (पूर्ण संप्रभुता), 24 NM तक सुरक्षा जांच क्षेत्र, और 200 NM (EEZ) में केवल मछली-तेल निकालने का अधिकार — विदेशी जहाज़ वहाँ से गुजर सकते हैं।',
    short_def_en:
      'The 1982 sea-law treaty dividing ocean zones from a country’s coast: Territorial Sea (12 NM), Contiguous Zone (24 NM), Exclusive Economic Zone (200 NM), and High Seas.',
    short_def_hi:
      '1982 के समुद्री कानून के तहत तट से प्रादेशिक सागर (12 NM), संलग्न क्षेत्र (24 NM), अनन्य आर्थिक क्षेत्र (EEZ — 200 NM) तथा उच्च सागर का विभाजन।',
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
    diagramId: 'drainage-patterns',
    term_en: 'Endorheic / Landlocked Seas',
    term_hi: 'अंतर्देशीय / स्थलरुद्ध सागर (Caspian, Aral & Dead Sea)',
    simple_analogy_en:
      'Giant bathtubs with no drainplug — water flows IN from rivers, can only leave by evaporation, so salt piles up (Dead Sea) and diverting feeder rivers shrinks the sea fast (Aral Sea).',
    simple_analogy_hi:
      'बिना निकासी वाले विशाल टब समझो — नदियों से पानी आता है और केवल भाप बनकर उड़ता है, इसलिए नमक जमा होता जाता है (मृत सागर) और नदी मोड़ने पर सागर सिकुड़ने लगता है (अरल सागर)।',
    short_def_en:
      'Giant inland saline water bodies completely cut off from the world ocean, making them hypersensitive to river diversion and evaporation.',
    short_def_hi:
      'महासागर से कटे विशाल खारे अंतर्देशीय जलाशय जो नदी जल मोड़ने और वाष्पीकरण के प्रति अत्यंत संवेदनशील होते हैं।',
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
    simple_analogy_en:
      'UPSC loves testing “who actually gets beach access?” — remember 2 cheat codes: Black Sea = GURT-BR (6 states) and Red Sea = DESSEY (6 states), while Jordan & Iraq miss the Mediterranean!',
    simple_analogy_hi:
      'UPSC बार-बार पूछता है कि “किस देश का तट लगता है?” — बस 2 शॉर्टकट याद रखो: काला सागर = GURT-BR (6 देश) और लाल सागर = DESSEY (6 देश), जबकि जॉर्डन-इराक भूमध्य सागर को नहीं छूते।',
    short_def_en:
      'Three major Eurasian and West Asian enclosed seas whose bordering nation lists are classic UPSC Prelims elimination questions.',
    short_def_hi:
      'यूरेशिया और पश्चिम एशिया के तीन प्रमुख सागर जिनके तटवर्ती देशों की सूची UPSC प्रीलिम्स में बार-बार पूछी जाती है।',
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
    simple_analogy_en:
      'Picture tiny coral specks sitting right on top of the busiest shipping lane on Earth — owning one rocky reef lets a country claim a huge 200 NM fishing, oil, and military ring around it.',
    simple_analogy_hi:
      'दुनिया के सबसे व्यस्त समुद्री व्यापार मार्ग के बीच छोटे-छोटे प्रवाल द्वीप समझो — इन पर कब्ज़ा करने का मतलब चारों ओर 200 NM के तेल, मछली व सामरिक क्षेत्र पर दावा करना है।',
    short_def_en:
      'A busy Western Pacific marginal sea rich in fisheries and hydrocarbons, contested by China and SE Asian neighbours over tiny reefs and overlapping EEZs.',
    short_def_hi:
      'पश्चिमी प्रशांत का व्यस्त व्यापारिक व ऊर्जा-समृद्ध सागर, जहाँ छोटे द्वीपों और EEZ को लेकर चीन व दक्षिण-पूर्व एशियाई देशों में विवाद है।',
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
    simple_analogy_en:
      'Look at Africa’s map: the eastern tip juts out like a rhino’s horn (SEED = 4 countries guarding Red Sea trade), while the Sahel (“shore” in Arabic) is the dry grass “beach” bordering the vast sand ocean of the Sahara.',
    simple_analogy_hi:
      'अफ़्रीका का पूर्वी कोना गैंडे के सींग जैसा निकला है (SEED = 4 देश), और साहेल (“तट”) सहारा के विशाल रेत-सागर के ठीक दक्षिण की अर्ध-शुष्क घास पट्टी है।',
    short_def_en:
      'The Horn of Africa is the eastern peninsula guarding the Gulf of Aden (SEED), while the Sahel is the semi-arid transition belt immediately south of the Sahara.',
    short_def_hi:
      'हॉर्न ऑफ़ अफ़्रीका अदन की खाड़ी में निकला पूर्वी प्रायद्वीप है (SEED), जबकि साहेल सहारा मरुस्थल के ठीक दक्षिण की अर्ध-शुष्क संक्रमण पट्टी है।',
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
    simple_analogy_en:
      '“Levant” means “where the sun rises” (the Eastern shore of the Mediterranean as seen from Europe); bend a green crescent moon from there across Iraq’s twin rivers (Tigris–Euphrates) and you get the Fertile Crescent.',
    simple_analogy_hi:
      '“लेवेंट” का अर्थ है जहाँ सूरज उगता है — यानी भूमध्य सागर का पूर्वी किनारा (सीरिया–लेबनान–इज़राइल–फ़िलिस्तीन–जॉर्डन); यहाँ से दजला-फरात नदियों तक फैला हरा चाप ही उपजाऊ अर्धचंद्र है।',
    short_def_en:
      'Levant refers to the Eastern Mediterranean coastal lands; the Fertile Crescent curves from the Levant across the Tigris–Euphrates (Mesopotamia) to the Persian Gulf.',
    short_def_hi:
      'लेवेंट पूर्वी भूमध्यसागरीय तटवर्ती क्षेत्र है; उपजाऊ अर्धचंद्र लेवेंट से दजला-फरात (मेसोपोटामिया) होकर फारस की खाड़ी तक फैला है।',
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
    simple_analogy_en:
      'As polar ice melts, ships can take a “roof-of-the-world shortcut” over Russia or Canada instead of going all the way around Suez — saving nearly 40% travel distance between Europe and Asia!',
    simple_analogy_hi:
      'ध्रुवीय बर्फ पिघलने से जहाज़ों को स्वेज़ नहर का लंबा चक्कर लगाने के बजाय पृथ्वी के ऊपरी “छत वाले शॉर्टकट” (रूस या कनाडा के ऊपर से) होकर यूरोप–एशिया जाने का छोटा रास्ता मिल रहा है।',
    short_def_en:
      'Melting Arctic sea ice is opening two shorter polar shipping lanes — Russia’s Northern Sea Route and Canada’s Northwest Passage — alongside Arctic Council governance.',
    short_def_hi:
      'आर्कटिक बर्फ पिघलने से रूस का उत्तरी समुद्री मार्ग और कनाडा का उत्तर-पश्चिम मार्ग खुल रहा है, जहाँ आर्कटिक परिषद सहयोग कार्य करता है।',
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
    simple_analogy_en:
      'Exclave = a piece of your house sitting detached in another street (Kaliningrad for Russia); Enclave = a tiny garden completely fenced inside someone else’s yard; Buffer Zone = neutral empty lane separating rival armies.',
    simple_analogy_hi:
      'बहिःक्षेत्र (Exclave) = मुख्य देश से कटा बाहरी हिस्सा (रूस का कैलिनिनग्राद); अन्तःक्षेत्र (Enclave) = दूसरे देश से चारों ओर घिरा क्षेत्र; बफर ज़ोन = दो प्रतिद्वंद्वी देशों के बीच तटस्थ पट्टी।',
    short_def_en:
      'An Exclave is separated from its parent nation by foreign territory; an Enclave is fully surrounded by another country; a Buffer Zone separates rival powers.',
    short_def_hi:
      'बहिःक्षेत्र मुख्य देश से विदेशी भूमि द्वारा कटा हिस्सा है; अन्तःक्षेत्र किसी अन्य देश से चारों ओर घिरा होता है; बफर ज़ोन प्रतिद्वंद्वी सीमाओं के बीच तटस्थ पट्टी है।',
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
    simple_analogy_en:
      'Think of these as India’s “alternate express bypasses” — Chabahar & INSTC let India reach Central Asia & Russia bypassing Pakistan and Suez, while Kaladan reaches Mizoram bypassing the narrow Siliguri Chicken’s Neck!',
    simple_analogy_hi:
      'इन्हें भारत के “वैकल्पिक सामरिक बाईपास” समझो — चाबहार व INSTC पाकिस्तान-स्वेज़ से बचकर मध्य एशिया व रूस तक पहुँचाते हैं, और कालादान सिलीगुड़ी कॉरिडोर का विकल्प देकर मिज़ोरम जोड़ता है।',
    short_def_en:
      'Multi-modal ship-rail-road corridors linking India to Europe, Russia, Central Asia, and NE India while bypassing geopolitical bottlenecks.',
    short_def_hi:
      'भारत को यूरोप, रूस, मध्य एशिया और पूर्वोत्तर भारत से जोड़ने वाले बहु-आयामी समुद्र-रेल-सड़क गलियारे जो भू-राजनीतिक बाधाओं से बचाते हैं।',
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
    simple_analogy_en:
      'Ocean currents are Earth’s giant conveyor-belt rivers: Warm currents carry tropical heat toward icy coasts (keeping Europe’s ports ice-free!), while Cold currents act like giant AC units cooling west coasts and drying them into deserts.',
    simple_analogy_hi:
      'महासागरीय धाराएँ समुद्र के भीतर बहती विशाल “गर्म-ठंडी नदियाँ” हैं — गर्म धाराएँ ठंडे यूरोपीय तटों को जमने से बचाती हैं, जबकि ठंडी धाराएँ पश्चिमी तटों को ठंडा व शुष्क बनाती हैं।',
    short_def_en:
      'Giant loops (gyres) of moving ocean water driven by winds and Earth’s spin — rotating clockwise in the North and anti-clockwise in the South.',
    short_def_hi:
      'पवनों व पृथ्वी के घूर्णन से चलने वाली विशाल समुद्री धाराएँ जो उत्तरी गोलार्ध में दक्षिणावर्त और दक्षिणी गोलार्ध में वामावर्त चक्र (जायर) बनाती हैं।',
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
    simple_analogy_en:
      'Why is there a desert right next to the ocean (Atacama, Namib)? Because winds blow FROM dry land OUT to sea, air sinks from above, and an icy ocean current chills the coast so air can’t rise to form rainclouds!',
    simple_analogy_hi:
      'समुद्र किनारे होते हुए भी अटाकामा-नामीब मरुस्थल क्यों हैं? क्योंकि व्यापारिक हवाएँ सूखी ज़मीन से समुद्र की ओर बहती हैं और तट की ठंडी धारा हवा को ऊपर उठकर बादल नहीं बनाने देती।',
    short_def_en:
      'Major hot deserts (Sahara, Atacama, Namib, Mojave, Great Australian) cluster on western continental edges between 15°–30° latitudes due to sinking air, offshore winds, and cold currents.',
    short_def_hi:
      'सहारा, अटाकामा, नामीब जैसे प्रमुख उष्ण मरुस्थल 15°–30° अक्षांशों के बीच महाद्वीपों के पश्चिमी किनारों पर उच्च दाब, अपतटीय पवनों व ठंडी धाराओं से बनते हैं।',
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
    simple_analogy_en:
      'Where a warm current meets a cold current, water churns up seabed nutrients like stirring soup — triggering a massive plankton buffet that attracts millions of fish (plus thick fog for sailors!).',
    simple_analogy_hi:
      'जहाँ गर्म और ठंडी समुद्री धारा मिलती है, वहाँ समुद्र का पानी मथकर नीचे के पोषक तत्व ऊपर ले आता है — इससे प्लवक (मछलियों का भोजन) खूब बढ़ता है और विश्व के सबसे बड़े मत्स्य क्षेत्र बनते हैं।',
    short_def_en:
      'The world’s richest fishing zones form where warm and cold currents collide (Grand Banks, Hokkaido) or where cold nutrient-rich deep water rises upward (Peru upwelling).',
    short_def_hi:
      'विश्व के सबसे समृद्ध मत्स्यन क्षेत्र वहाँ बनते हैं जहाँ गर्म व ठंडी धाराएँ मिलती हैं या जहाँ ठंडे पोषक-युक्त गहरे जल का उत्प्रवाह (Upwelling) होता है।',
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
    simple_analogy_en:
      'Stir a teacup gently and tea leaves collect calmly in the middle — 4 giant Atlantic currents swirl around a calm, coast-less oval center packed with golden floating Sargassum seaweed!',
    simple_analogy_hi:
      'चाय के कप को गोल घुमाओ तो पत्तियाँ बीच के शांत हिस्से में इकट्ठी हो जाती हैं — उत्तरी अटलांटिक की 4 धाराओं के बीच घिरा ऐसा ही बिना तट वाला शांत सागर सारगैसो है।',
    short_def_en:
      'A calm, clear, salty sea inside the North Atlantic Gyre named for its floating Sargassum seaweed — the only sea on Earth without any land border.',
    short_def_hi:
      'उत्तरी अटलांटिक जायर के बीच स्थित शांत व खारा सागर, जिसका नाम तैरती सारगैसम शैवाल पर पड़ा है — पृथ्वी का एकमात्र बिना स्थलीय सीमा वाला सागर।',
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
    simple_analogy_en:
      'Picture the Pacific seafloor diving steeply underneath surrounding continents like a sliding conveyor belt into a furnace — that friction sparks 90% of Earth’s earthquakes and 75% of its volcanoes!',
    simple_analogy_hi:
      'प्रशांत महासागर की भारी प्लेट चारों ओर के महाद्वीपों के नीचे भट्टी में धँसती (सबडक्शन) जा रही है — इसी घर्षण व पिघलाव से दुनिया के 90% भूकंप और 75% ज्वालामुखी यहीं आते हैं।',
    short_def_en:
      'A 40,000 km horseshoe ring around the Pacific Ocean lined with deep trenches, volcanic island arcs, and earthquakes driven by plate subduction.',
    short_def_hi:
      'प्रशांत महासागर के चारों ओर फैला 40,000 किमी का क्षेत्र, जहाँ प्लेट धँसाव (सबडक्शन) से गहरे समुद्री गर्त, ज्वालामुखी द्वीप चाप और भूकंप बनते हैं।',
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
    diagramId: 'rift-valley',
    term_en: 'East African Rift Valley & Great Lakes',
    term_hi: 'पूर्वी अफ़्रीकी भ्रंश घाटी एवं महान झीलें (East African Rift)',
    simple_analogy_en:
      'Africa is slowly unzipping like a giant jacket from north to south — the torn trench fills with rainwater to create super-deep ribbon-shaped lakes (Tanganyika, Malawi), and will one day become a brand-new ocean!',
    simple_analogy_hi:
      'पूर्वी अफ़्रीका में महाद्वीप धीरे-धीरे ज़िप की तरह दो टुकड़ों में खिंचकर अलग हो रहा है — इस गहरी खाई में पानी भरकर तांगानिका व मलावी जैसी लंबी-गहरी झीलें बनी हैं।',
    short_def_en:
      'An active divergent crustal rift splitting East Africa into two plates, marked by deep linear lakes (Tanganyika, Malawi) and volcanoes.',
    short_def_hi:
      'पूर्वी अफ़्रीका में सोमाली व न्यूबियन प्लेटों के अलग होने से बनी सक्रिय भ्रंश घाटी, जिसके सहारे गहरी रेखीय झीलें व ज्वालामुखी स्थित हैं।',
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
    simple_analogy_en:
      'Flip India’s weather upside-down: instead of rainy summers, Mediterranean regions have sunny, bone-dry summers and rainy winters — perfect weather for grapes, olives, and oranges (“World’s Orchard Lands”).',
    simple_analogy_hi:
      'भारत के मौसम का ठीक उल्टा समझो — यहाँ गर्मियाँ पूरी तरह सूखी और धूप भरी रहती हैं तथा बारिश सर्दियों में होती है; इसी कारण यह क्षेत्र अंगूर, जैतून और खट्टे फलों का “विश्व का फलोद्यान” है।',
    short_def_en:
      'A west-coast climate (30°–45° latitudes) famous for hot dry summers and mild rainy winters driven by seasonal wind-belt shifts.',
    short_def_hi:
      '30°–45° अक्षांशों के पश्चिमी तटों की विशिष्ट जलवायु, जहाँ ग्रीष्म ऋतु शुष्क और शीत ऋतु में पछुआ पवनों से वर्षा होती है।',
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
    simple_analogy_en:
      'Too dry for forests, too wet for deserts — these endless treeless oceans of short grass sit on ultra-fertile black Chernozem soil, making them the planet’s giant wheat & ranching “breadbaskets”.',
    simple_analogy_hi:
      'जंगल के लिए कम बारिश और मरुस्थल से ज़्यादा नमी — यही विशाल वृक्ष-रहित घास के समुद्र काली चेर्नोज़ेम मिट्टी के कारण दुनिया की “रोटी की टोकरी” (गेहूँ भंडार) कहलाते हैं।',
    short_def_en:
      'Vast treeless mid-latitude grasslands (30°–55°) over rich black Chernozem soil, known by regional names across continents (Prairies, Pampas, Steppes, Veld, Downs).',
    short_def_hi:
      'महाद्वीपों के भीतर 30°–55° अक्षांशों के वृक्ष-विहीन घास मैदान जहाँ उपजाऊ काली चेर्नोज़ेम मिट्टी पर विशाल गेहूँ खेती व पशुपालन होता है।',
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
    simple_analogy_en:
      'Picture two giant ocean seesaws: when warm water sloshes east toward Peru (El Niño), it steals monsoon rain from India; when warm water pools near East Africa/India (Positive IOD), it acts like a booster pump saving Indian rains!',
    simple_analogy_hi:
      'समुद्र के दो बड़े झूले (सी-सॉ) समझो: प्रशांत का गर्म पानी पेरू की तरफ खिसके (एल नीनो) तो भारत का मानसून कमजोर पड़ता है; हिंद महासागर का पश्चिमी हिस्सा गर्म हो (पॉज़िटिव IOD) तो भारत में बारिश बढ़ती है।',
    short_def_en:
      'Ocean-temperature seesaws in the Pacific (El Niño / La Niña) and Indian Ocean (IOD) that drive global droughts, floods, and Indian Monsoon strength.',
    short_def_hi:
      'प्रशांत (एल नीनो / ला नीना) और हिंद महासागर (IOD) के समुद्री तापमान दोलन जो वैश्विक वर्षा व भारतीय मानसून को नियंत्रित करते हैं।',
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
    diagramId: 'orographic-rainshadow',
    term_en: 'ITCZ & Monsoon Mechanism',
    term_hi: 'ITCZ एवं भारतीय मानसून तंत्र (ITCZ & Monsoon Trough)',
    simple_analogy_en:
      'In peak summer, blazing hot North India and Tibet act like a giant vacuum cleaner (low-pressure ITCZ), sucking moisture-loaded winds across the Indian Ocean right up against the Western Ghats and Himalayas!',
    simple_analogy_hi:
      'गर्मियों में तपता उत्तर भारत व तिब्बत पठार विशाल “वैक्यूम क्लीनर” (निम्न दाब ITCZ) बन जाता है, जो हिंद महासागर से नमी भरी हवाओं को खींचकर भारत में मानसून की बारिश कराता है।',
    short_def_en:
      'The equatorial low-pressure wind-meeting belt (ITCZ) shifts north over the Gangetic Plain in summer (20°–25°N), pulling moist Indian Ocean air inward as the SW Monsoon.',
    short_def_hi:
      'व्यापारिक पवनों के मिलने की निम्न-दाब पेटी (ITCZ) ग्रीष्म ऋतु में गंगा मैदान (20°–25°N) तक खिसककर हिंद महासागर से दक्षिण-पश्चिम मानसून खींचती है।',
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
    simple_analogy_en:
      'Gondwana coal is “vintage 250-million-year-old” coal buried in river valleys (98% of India’s coal, low sulphur — Damodar/Mahanadi); Tertiary coal is “younger” coal (NE India/Assam, higher sulphur & moisture).',
    simple_analogy_hi:
      'गोंडवाना कोयला 25 करोड़ साल पुराना व भारत का 98% भंडार है (कम सल्फर — दामोदर/महानदी घाटी), जबकि टर्शियरी कोयला नया है (पूर्वोत्तर भारत — अधिक सल्फर व नमी)।',
    short_def_en:
      'India’s coal splits into older Gondwana bituminous basins (~98%, peninsular river valleys) and younger Tertiary/lignite beds (NE India, J&K, Neyveli).',
    short_def_hi:
      'भारत का कोयला प्राचीन गोंडवाना बेसिन (~98%, प्रायद्वीपीय नदी घाटियाँ) और नवीन टर्शियरी/लिग्नाइट (पूर्वोत्तर, J&K, नेवेली) में बँटा है।',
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
    simple_analogy_en:
      'Think of two separate treasure chests: Dharwar rocks (ancient baked crust) hold METALS (iron, gold, copper, manganese), while Chotanagpur packs coal + iron right next door — earning the nickname “Ruhr of India”.',
    simple_analogy_hi:
      'दो अलग खज़ाना पेटियाँ याद रखो: प्राचीन धारवाड़ चट्टानों में धातुएँ (लोहा, सोना, ताँबा) भरी हैं, जबकि छोटानागपुर पठार में कोयला व लोहा साथ मिलने से इसे “भारत का रूर” कहते हैं।',
    short_def_en:
      'Dharwar rocks are India’s oldest metamorphosed formations rich in metallic ores; Chotanagpur Plateau is India’s dense industrial heartland of coal, iron, mica, and copper.',
    short_def_hi:
      'धारवाड़ भारत की प्राचीनतम कायांतरित चट्टानें हैं जो धात्विक खनिजों से समृद्ध हैं; छोटानागपुर पठार कोयला, लोहा, अभ्रक व ताँबे का प्रमुख केंद्र है।',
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
    simple_analogy_en:
      'Black soil is a clay sponge — sticky when wet, cracking open when dry so it “ploughs itself” (cotton!). Laterite is “rain-washed brick” (Later = brick) — heavy monsoon rain flushes out silica/lime, leaving rusty red iron-aluminium soil.',
    simple_analogy_hi:
      'काली मिट्टी स्पंज जैसी है जो सूखने पर दरारें बनाकर “खुद जुताई” कर लेती है (कपास हेतु श्रेष्ठ)। लैटेराइट भारी बारिश में धुली ईंट जैसी लाल मिट्टी है जिसमें केवल लोहा-एल्युमीनियम बचता है।',
    short_def_en:
      'Black (Regur) soil forms from Deccan basalt with high moisture retention; Laterite soil forms by intense tropical rainfall leaching out silica and lime.',
    short_def_hi:
      'काली (रेगुर) मिट्टी दक्कन बेसाल्ट से बनती है और नमी सँभालती है; लैटेराइट मिट्टी भारी वर्षा में तीव्र निक्षालन (Leaching) से बनती है।',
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
    simple_analogy_en:
      'If oil was the fuel of the 20th century, Lithium, Cobalt & Rare Earths are the “new oil” inside every EV battery and phone chip — concentrated in just a few countries like South America’s ABC salt flats!',
    simple_analogy_hi:
      'जैसे बीसवीं सदी में कच्चा तेल था, वैसे ही आज EV बैटरी व चिप्स के लिए लिथियम, कोबाल्ट व रेयर अर्थ “नया तेल” हैं — जो दक्षिण अमेरिका के ABC लवण मैदानों जैसे सीमित क्षेत्रों में केंद्रित हैं।',
    short_def_en:
      'Strategic minerals (lithium, cobalt, rare earths) indispensable for clean-energy batteries, electronics, and defence with highly concentrated global supply chains.',
    short_def_hi:
      'EV बैटरी, सेमीकंडक्टर, स्वच्छ ऊर्जा व रक्षा के लिए अनिवार्य खनिज जिनकी वैश्विक आपूर्ति केवल कुछ ही देशों में केंद्रित है।',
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
    diagramId: 'estuary-vs-delta',
    term_en: 'Port Types in India (Tidal, Riverine, Natural, Landlocked)',
    term_hi: 'भारत के प्रमुख बंदरगाह प्रकार (ज्वारीय, नदीय, प्राकृतिक व स्थलरुद्ध)',
    simple_analogy_en:
      'Match each port to its water trick: Kandla rides high tides into Kutch (Tidal), Kolkata sits 200 km inland up the Hooghly (Riverine), and Visakhapatnam hides safely behind a hill called Dolphin’s Nose (Landlocked Natural).',
    simple_analogy_hi:
      'हर बंदरगाह की खास ट्रिक याद रखो: कांडला ज्वार के पानी से चलता है (ज्वारीय), कोलकाता हुगली नदी के भीतर है (नदीय), और विशाखापत्तनम डॉल्फ़िन नोज़ पहाड़ी के पीछे सुरक्षित है (स्थलरुद्ध प्राकृतिक)।',
    short_def_en:
      'India’s Major Ports reflect coastal geology — deep natural harbours on the submergent West Coast versus artificial, landlocked, and riverine ports on the East Coast.',
    short_def_hi:
      'भारत के प्रमुख बंदरगाह तटीय भू-आकृति के अनुसार बने हैं — निमग्न पश्चिमी तट पर प्राकृतिक बंदरगाह और उन्मग्न पूर्वी तट पर कृत्रिम व नदीय बंदरगाह।',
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
    simple_analogy_en:
      'Think of National Waterways as “NH-1 and NH-2 on rivers” — shipping heavy coal or cement by barge down Ganga (NW-1) or Brahmaputra (NW-2) burns a fraction of the fuel trucks use on highways!',
    simple_analogy_hi:
      'इन्हें नदियों पर बने “नेशनल हाईवे” समझो — गंगा (NW-1) या ब्रह्मपुत्र (NW-2) में मालवाहक नाव से कोयला-सीमेंट भेजना सड़क व रेल से कहीं सस्ता व स्वच्छ पड़ता है।',
    short_def_en:
      'Navigable inland river, canal, and backwater freight routes notified by Parliament (111 under the 2016 Act) and managed by IWAI.',
    short_def_hi:
      'संसद द्वारा घोषित अंतर्देशीय नौगम्य नदी-नहर मार्ग (2016 अधिनियम के तहत 111 जलमार्ग), जिनका संचालन IWAI करता है।',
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
    simple_analogy_en:
      'Nuclear reactors run scorching hot like giant pressure cookers — that’s why India builds all 7 right beside huge cooling water supplies (sea coasts like Tarapur/Kudankulam or big rivers like Ganga/Chambal/Tapi), far from major quake belts.',
    simple_analogy_hi:
      'परमाणु रिएक्टर को ठंडा रखने के लिए भारी मात्रा में पानी चाहिए — इसलिए भारत के सभी 7 परमाणु संयंत्र समुद्र तट (तारापुर, कुडनकुलम) या बड़ी नदियों (गंगा, चंबल, तापी) के किनारे कम भूकंपीय क्षेत्रों में बने हैं।',
    short_def_en:
      'India sites nuclear plants near abundant cooling water and low seismic risk, while its 3-stage programme aims to unlock vast coastal Thorium (monazite) reserves.',
    short_def_hi:
      'भारत के परमाणु संयंत्र पर्याप्त शीतलन जल व कम भूकंपीय क्षेत्रों में स्थित हैं; तीन-चरणीय कार्यक्रम तटीय थोरियम (मोनाज़ाइट) भंडार पर आधारित है।',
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
    simple_analogy_en:
      'Remember the 3 seasons by temperature: Kharif = Monsoon lovers (rice, cotton, bajra), Rabi = Winter jacket crops (wheat, mustard, gram), Zaid = Quick summer melons/cucumber. Millets are the “camels of crops” thriving with tiny water!',
    simple_analogy_hi:
      'मौसम से याद रखो: खरीफ = मानसून की फसलें (धान, कपास, बाजरा), रबी = सर्दी की फसलें (गेहूँ, सरसों, चना), जायद = गर्मी की खीरा-तरबूज। श्री अन्न (मोटे अनाज) “खेती के ऊँट” हैं जो बहुत कम पानी में उगते हैं।',
    short_def_en:
      'India’s crop year runs Kharif (monsoon Jun–Oct), Rabi (winter Oct–Mar), and Zaid (summer Mar–Jun); Millets (“Shree Anna”) are drought-hardy C4 nutri-cereals.',
    short_def_hi:
      'भारतीय फसल चक्र खरीफ (मानसून), रबी (शीत) और जायद (ग्रीष्म) में बँटा है; मोटे अनाज (श्री अन्न) कम पानी में उगने वाले पोषक अनाज हैं।',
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
    simple_analogy_en:
      'Picture bubble-wrap around a fragile glass vase (National Park): ESZ stops noisy mines and factories right outside the park fence, while still letting local villagers farm organically and live normally.',
    simple_analogy_hi:
      'काँच के नाज़ुक फूलदान (राष्ट्रीय उद्यान) के चारों ओर लिपटा “बबल-रैप” समझो — ESZ बाहर खनन व प्रदूषणकारी फैक्ट्रियों को रोकता है, पर स्थानीय जैविक खेती व जीवन चलने देता है।',
    short_def_en:
      'Protective “shock-absorber” transition zones around National Parks and Sanctuaries regulating heavy industry/mining while allowing sustainable local farming.',
    short_def_hi:
      'राष्ट्रीय उद्यानों व अभयारण्यों के चारों ओर बने “शॉक-एब्ज़ॉर्बर” क्षेत्र जहाँ खनन व भारी उद्योग नियंत्रित होते हैं, पर स्थानीय सतत खेती की अनुमति होती है।',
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
    diagramId: 'coral-atoll-lagoon',
    term_en: 'Coral Reefs in India & Bleaching',
    term_hi: 'भारत की प्रवाल भित्तियाँ एवं प्रवाल विरंजन (Coral Reefs & Bleaching)',
    simple_analogy_en:
      'Coral polyps and colourful algae (zooxanthellae) are roommates: the polyp gives shelter, the algae cooks food using sunlight. When the sea overheats, the stressed coral kicks its colourful chef out — turning ghost-white (Bleaching)!',
    simple_analogy_hi:
      'प्रवाल जीव और रंगीन शैवाल (ज़ूज़ैंथिली) रूममेट्स हैं — प्रवाल घर देता है और शैवाल धूप से खाना बनाता है। समुद्र ज़्यादा गर्म होते ही प्रवाल शैवाल को बाहर निकाल देता है और खुद सफेद पड़ जाता है (विरंजन)।',
    short_def_en:
      'Marine reef ecosystems built by coral polyps and symbiotic algae in warm, clear, shallow salt water; ocean heatwaves expel the algae, causing coral bleaching.',
    short_def_hi:
      'उथले, स्वच्छ व गर्म खारे जल में प्रवाल पॉलिप व ज़ूज़ैंथिली शैवाल के सहजीवन से बनी भित्तियाँ; समुद्री ताप बढ़ने से शैवाल अलग होकर प्रवाल विरंजन करते हैं।',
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
    simple_analogy_en:
      'Imagine Chandigarh designed 4,500 years ago — chessboard 90° streets, covered bathroom drains in every house, uniform bricks, plus desert-city Dholavira’s giant rainwater tanks and Lothal’s brick ship-dock!',
    simple_analogy_hi:
      '4,500 साल पहले का चंडीगढ़ सोचो — 90° पर कटती सड़कें, हर घर से जुड़ी ढकी नालियाँ, एक जैसी पकी ईंटें, धोलावीरा के विशाल जल-टैंक और लोथल का ईंटों वाला गोदीवाड़ा!',
    short_def_en:
      'Bronze Age cities built on 90° grid plans with uniform burnt bricks, covered drainage, and a raised Western Citadel paired with a Lower Town.',
    short_def_hi:
      'कांस्य युगीन नगरीय सभ्यता जिसकी पहचान समकोण सड़कें, मानक पकी ईंटें, ढकी नालियाँ तथा पश्चिमी दुर्ग व निचला नगर थी।',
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
    simple_analogy_en:
      'Ashoka’s rock and pillar edicts were ancient India’s “highway billboards” — placed along busy trade routes and written in whichever script locals actually read (Brahmi in India, Kharosthi in NW Pakistan, Greek/Aramaic in Afghanistan).',
    simple_analogy_hi:
      'अशोक के शिलालेख प्राचीन भारत के “हाईवे बिलबोर्ड” थे — व्यापारिक मार्गों पर ठीक उसी स्थानीय लिपि में खुदे जो वहाँ के लोग पढ़ सकें (भारत में ब्राह्मी, पश्चिमोत्तर में खरोष्ठी, कंधार में ग्रीक-अरामाइक)।',
    short_def_en:
      'Mauryan royal inscriptions carved on rocks and polished pillars along ancient highways to broadcast Emperor Ashoka’s Dhamma in local scripts.',
    short_def_hi:
      'सम्राट अशोक द्वारा प्राचीन व्यापारिक मार्गों के किनारे स्थानीय लिपियों में धम्म संदेश प्रसारित करने हेतु उत्कीर्ण शिलालेख व स्तंभलेख।',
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
    simple_analogy_en:
      'Picture an upside-down stone bowl (Anda) protecting sacred relics, crowned with a square fence (Harmika) and royal umbrellas (Chhatra), with a walking loop (Pradakshinapatha) and 4 story-carved gates (Toranas).',
    simple_analogy_hi:
      'पवित्र अवशेषों पर रखा उल्टा कटोरा (अंड) समझो, जिसके ऊपर चौकोर रेलिंग (हर्मिका) व शाही छत्र हैं और चारों ओर परिक्रमा पथ व नक्काशीदार तोरणद्वार बने हैं।',
    short_def_en:
      'Domed relic mounds (Anda) topped by Harmika, Yashti, and Chhatra, ringed by a walking path (Pradakshinapatha) and carved gateways (Toranas).',
    short_def_hi:
      'अवशेषों पर बना अर्धगोलाकार टीला (अंड), जिसके शीर्ष पर हर्मिका, यष्टि व छत्र और चारों ओर प्रदक्षिणापथ व तोरणद्वार होते हैं।',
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
    simple_analogy_en:
      'Zero bricks laid — sculptors chiselled entire prayer halls (Chaityas) and monk hostels (Viharas) straight out of solid cliffs! Remember: Ajanta = Buddhist paintings only, Ellora = All 3 faiths + top-down Kailasa, Barabar = Oldest (Ajivikas).',
    simple_analogy_hi:
      'बिना एक भी ईंट जोड़े पूरी पहाड़ी को तराशकर प्रार्थना गृह (चैत्य) व मठ (विहार) बनाए गए! याद रखो: अजंता = केवल बौद्ध, एलोरा = तीनों धर्म + कैलाश मंदिर, बराबर = प्राचीनतम (आजीविकों हेतु)।',
    short_def_en:
      'Cliff-carved monastic residences (Viharas) and prayer halls (Chaityas) spanning Mauryan granite polish (Barabar) to Deccan basalt murals and monoliths (Ajanta, Ellora).',
    short_def_hi:
      'पहाड़ों को काटकर बनाए गए मठ (विहार) व प्रार्थना गृह (चैत्य), जिनमें मौर्यकालीन बराबर गुफाओं से लेकर अजंता के भित्तिचित्र व एलोरा के एकाश्म मंदिर शामिल हैं।',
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
    simple_analogy_en:
      'Spot the roof shape in 3 seconds: North (Nagara) = beehive-curved tower on a raised platform with no boundary wall; South (Dravida) = stepped wedding-cake pyramid inside walled courtyards with giant entrance gates (Gopurams); Deccan (Vesara) = stylish blend of both!',
    simple_analogy_hi:
      '3 सेकंड में पहचानें: उत्तर (नागर) = ऊँचे चबूतरे पर घुमावदार शिखर (बिना चारदीवारी); दक्षिण (द्रविड़) = सीढ़ीनुमा पिरामिड विमान, चारदीवारी व विशाल गोपुरम; दक्कन (बेसर) = दोनों का सुंदर मिश्रण।',
    short_def_en:
      'India’s three classical temple styles: Nagara (North — curved Shikhara), Dravida (South — stepped pyramidal Vimana & towering Gopurams), and Vesara (Deccan hybrid).',
    short_def_hi:
      'मंदिर स्थापत्य की तीन प्रमुख शैलियाँ: नागर (उत्तर — वक्र शिखर), द्रविड़ (दक्षिण — सीढ़ीनुमा विमान व विशाल गोपुरम) और बेसर (दक्कन की मिश्रित शैली)।',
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
    simple_analogy_en:
      'Think of Muziris, Korkai & Puhar as ancient India’s “Dubai & Singapore” — Roman ships sailed in on monsoon winds loaded with gold coins to trade for Kerala’s “black gold” (pepper) and Pandya pearls!',
    simple_analogy_hi:
      'मुज़िरिस, कोरकई व पुहार को प्राचीन भारत के “दुबई और सिंगापुर” समझो — रोमन जहाज़ मानसूनी हवाओं से सोने के सिक्के लाकर केरल की काली मिर्च और पांड्य मोती ले जाते थे।',
    short_def_en:
      'Early-historic Indian Ocean ports recorded in Sangam poems and the Periplus, exporting pepper, pearls, muslin, and gems to Rome and SE Asia.',
    short_def_hi:
      'संगम साहित्य व पेरिप्लस में वर्णित प्राचीन भारतीय बंदरगाह जहाँ से रोम व दक्षिण-पूर्व एशिया को काली मिर्च, मोती व मलमल निर्यात होते थे।',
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
    simple_analogy_en:
      'UNESCO’s global “Hall of Fame” has 3 shelves: Human-made wonders (Cultural — Hampi/Dholavira), Nature’s wonders (Natural — Kaziranga), and the ultra-rare BOTH shelf where India has just ONE star: Khangchendzonga!',
    simple_analogy_hi:
      'यूनेस्को की “विश्व हॉल ऑफ़ फ़ेम” की 3 श्रेणियाँ हैं: मानव निर्मित (सांस्कृतिक — हम्पी/धोलावीरा), प्रकृति के अजूबे (प्राकृतिक — काजीरंगा), और दुर्लभ मिश्रित श्रेणी — जिसमें भारत का एकमात्र स्थल कंचनजंगा है!',
    short_def_en:
      'Sites of Outstanding Universal Value inscribed under the 1972 World Heritage Convention across Cultural, Natural, and Mixed categories.',
    short_def_hi:
      '1972 विश्व धरोहर कन्वेंशन के तहत सांस्कृतिक, प्राकृतिक और मिश्रित श्रेणियों में सूचीबद्ध अद्वितीय वैश्विक महत्व के स्थल।',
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
    simple_analogy_en:
      'Every flagship animal has a strict “home address” on India’s map — Rhino = wet Assam tall grass, Gharial = clean fast Chambal river, Dugong = shallow sea-grass, Hangul = Dachigam Kashmir; UPSC swaps addresses to trick you!',
    simple_analogy_hi:
      'भारत के हर प्रमुख वन्यजीव का अपना पक्का “पता” है — गैंडा (असम की घासभूमि), घड़ियाल (स्वच्छ चंबल नदी), डुगोंग (समुद्री घास), हंगुल (दाचीगाम); UPSC इन्हीं पतों को बदलकर फँसाता है।',
    short_def_en:
      'Pinpointing India’s flagship endemic and threatened fauna to their exact river basins, wetlands, and protected reserves — an annual UPSC Prelims favourite.',
    short_def_hi:
      'भारत की प्रमुख स्थानिक व संकटग्रस्त प्रजातियों को उनके सटीक नदी बेसिन, आर्द्रभूमि और संरक्षित उद्यानों से जोड़ना।',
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
    simple_analogy_en:
      'Neolithic (“New Stone”) = humanity’s first farm villages, clay pots & pit-houses (Burzahom, Mehrgarh); Megalithic (“Big Stone”) = South India’s Iron Age graves marked with giant boulder rings (Adichanallur, Brahmagiri).',
    simple_analogy_hi:
      'नवपाषाण (“नया पत्थर”) = पहली स्थायी खेती, मिट्टी के बर्तन व गर्तावास (बुर्जहोम, मेहरगढ़); महापाषाण (“बड़े पत्थर”) = दक्षिण भारत के लौह युगीन कब्रिस्तान जिनके चारों ओर विशाल शिलाखंड रखे जाते थे।',
    short_def_en:
      'Prehistoric archaeological sites marking early settled farming and pottery (Neolithic) versus South Indian Iron Age stone-circle burials (Megaliths).',
    short_def_hi:
      'प्रारंभिक स्थायी कृषि व मृदभांड (नवपाषाण) और दक्षिण भारत के लौह युगीन विशाल प्रस्तर शवाधानों (महापाषाण) से जुड़े पुरास्थल।',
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
    simple_analogy_en:
      'Picture a devotional wave travelling South → North: sparked in Tamil Nadu (Alvars/Nayanars), flowing through Karnataka (Basavanna) & Maharashtra (Pandharpur Varkaris) into Bengal, Assam (Sankardev) & North India’s Sufi Khanqahs (Ajmer, Delhi).',
    simple_analogy_hi:
      'भक्ति की लहर दक्षिण से उत्तर की ओर चली — तमिलनाडु (आलवार-नयनार) से शुरू होकर कर्नाटक (लिंगायत), महाराष्ट्र (पंढरपुर वारकरी), बंगाल-असम (शंकरदेव) और अजमेर-दिल्ली के सूफ़ी केंद्रों तक फैली।',
    short_def_en:
      'Regional devotional movements that spread local-language poetry, equality, and syncretic culture from Tamilakam across the Deccan to North and East India.',
    short_def_hi:
      'तमिलकम से दक्कन, उत्तर व पूर्वी भारत तक क्षेत्रीय भाषाओं, समतावाद और समन्वयवादी संस्कृति का प्रसार करने वाले प्रमुख भक्ति व सूफ़ी केंद्र।',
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
