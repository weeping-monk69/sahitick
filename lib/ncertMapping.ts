// SahiTick Fact-Verified Prelims-cum-Mains Selective NCERT Guide (Classes 6–12)
// Covers Old NCERTs + Pre-2023 + 2025–27 Rationalised Editions & all 242 canonical GS-1 micro-themes.
// Strict ES5-Safe TypeScript: zero `any`, zero raw Map/Set iterator loops, zero DB dependencies.

export type NcertNecessity =
  | 'MUST_READ'
  | 'SELECTIVE_BEGINNER'
  | 'SKIP_USE_STANDARD';

export type NcertBookPriority =
  | 'MUST_READ_CORE'
  | 'SELECTIVE_CHAPTERS'
  | 'MAINS_GOLDMINE'
  | 'BEGINNER_FOUNDATION';

export type ExamRelevance =
  | 'PRELIMS_AND_MAINS'
  | 'PRELIMS_HEAVY'
  | 'MAINS_CORE';

export type MainsPaperTag =
  | 'GS1_HISTORY_CULTURE'
  | 'GS1_SOCIETY'
  | 'GS1_GEOGRAPHY'
  | 'GS2_POLITY_GOV'
  | 'GS2_IR'
  | 'GS3_ECONOMY'
  | 'GS3_ENV_DM'
  | 'GS4_ETHICS_ESSAY';

export interface OldNcertAlternative {
  author: string;
  classNum: number;
  title_en: string;
  title_hi: string;
  read_focus_en: string;
  read_focus_hi: string;
  rule_en: string;
  rule_hi: string;
}

export interface NcertBook {
  id: string;
  classNum: 6 | 7 | 8 | 9 | 10 | 11 | 12;
  classBand: 'CLASS_11_12' | 'CLASS_6_10';
  subject: string;
  title_en: string;
  title_hi: string;
  edition_note_en?: string;
  edition_note_hi?: string;
  priority: NcertBookPriority;
  exam_relevance: ExamRelevance;
  mains_papers: MainsPaperTag[];
  who_needs_en: string;
  who_needs_hi: string;
  read_chapters: string[];
  dropped_but_important?: string[];
  skip_chapters: string[];
  mains_angle_en: string;
  mains_angle_hi: string;
  old_ncert_alt?: OldNcertAlternative;
}

export interface ThemeBookRef {
  bookId: string;
  classNum: number;
  bookTitle_en: string;
  bookTitle_hi: string;
  chapters: string;
  focus_en: string;
  focus_hi: string;
  isBeginnerOptional?: boolean;
  isPre2023Dropped?: boolean;
}

export interface ThemeNcertGuidance {
  necessity: NcertNecessity;
  exam_relevance: ExamRelevance;
  mains_papers: MainsPaperTag[];
  audience_en: string;
  audience_hi: string;
  books: ThemeBookRef[];
  old_history_alt?: {
    author: string;
    bookTitle_en: string;
    bookTitle_hi: string;
    focus_en: string;
    focus_hi: string;
  };
  why_en: string;
  why_hi: string;
  mains_linkage_en: string;
  mains_linkage_hi: string;
  standard_alt_en: string;
  standard_alt_hi: string;
}

// ============================================================================
// 1. FACT-VERIFIED NCERT BOOK CATALOG (22 BOOKS — 2025–2027 EDITIONS)
// ============================================================================

export const NCERT_BOOKS: NcertBook[] = [
  // A. PRELIMS + MAINS CORE & SELECTIVE (CLASSES 11–12)
  {
    id: 'geo-11-physical',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'Geography',
    title_en: 'Fundamentals of Physical Geography',
    title_hi: 'भौतिक भूगोल के मूल सिद्धांत',
    edition_note_en:
      '2023–26 rationalised edition dropped Old Ch. 5 (Minerals and Rocks) and shortened world climate tables — supplement Minerals & Rocks from Pre-2023 PDF.',
    edition_note_hi:
      '2023–26 युक्तिकृत संस्करण में पुराना अध्याय 5 (खनिज एवं शैल) हटाया गया है — इसे पूर्व-2023 PDF से अवश्य पढ़ें।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_GEOGRAPHY'],
    who_needs_en: 'Every UPSC aspirant (non-negotiable core textbook).',
    who_needs_hi: 'प्रत्येक UPSC अभ्यर्थी के लिए अनिवार्य मूल पुस्तक।',
    read_chapters: [
      'The Origin and Evolution of the Earth',
      'Interior of the Earth',
      'Distribution of Oceans and Continents',
      'Geomorphic Processes',
      'Landforms and their Evolution',
      'Composition and Structure of Atmosphere',
      'Solar Radiation, Heat Balance and Temperature',
      'Atmospheric Circulation and Weather Systems',
      'Water in the Atmosphere',
      'World Climate and Climate Change',
      'Water (Oceans)',
      'Movements of Ocean Water',
      'Biodiversity and Conservation',
    ],
    dropped_but_important: ['Minerals and Rocks (Old Ch. 5 — Pre-2023)'],
    skip_chapters: ['Geography as a Discipline'],
    mains_angle_en:
      'Direct conceptual backbone for GS-1 physical phenomena: earthquakes, volcanism, cyclones, jet streams, ocean currents, and climate change.',
    mains_angle_hi:
      'GS-1 के भौतिक भूगोल प्रश्नों (भूकंप, ज्वालामुखी, चक्रवात, जेट स्ट्रीम, महासागरीय धाराएँ) का सीधा वैचारिक आधार।',
  },
  {
    id: 'geo-11-india',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'Geography',
    title_en: 'India: Physical Environment',
    title_hi: 'भारत: भौतिक पर्यावरण',
    edition_note_en:
      'CRITICAL ALERT: Old Ch. 6 "Soils" was deleted in 2023–26 rationalised prints — MUST read from Pre-2023 PDF or Class 10 Geography Ch. 1.',
    edition_note_hi:
      'अति-महत्वपूर्ण चेतावनी: पुराना अध्याय 6 "मृदा" 2023–26 संस्करण में हटा दिया गया है — इसे पूर्व-2023 PDF या कक्षा 10 भूगोल से अवश्य पढ़ें।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    who_needs_en: 'Every UPSC aspirant — single highest-ROI Geography book.',
    who_needs_hi: 'प्रत्येक UPSC अभ्यर्थी — भूगोल की सर्वाधिक उच्च-उपयोगी पुस्तक।',
    read_chapters: [
      'India — Location',
      'Structure and Physiography',
      'Drainage System',
      'Climate',
      'Natural Vegetation',
      'Natural Hazards and Disasters',
    ],
    dropped_but_important: [
      'Soils (Old Ch. 6 — deleted in 2023–26; MUST cover via Pre-2023 PDF or Class 10 Geography)',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Anchors GS-1 Indian physiography, monsoon anomalies, river systems, and GS-3 Disaster Management (landslides, floods, cyclones, earthquakes).',
    mains_angle_hi:
      'GS-1 भारतीय स्थलाकृति, मानसून, नदी तंत्र तथा GS-3 आपदा प्रबंधन (भूस्खलन, बाढ़, चक्रवात) की मजबूत नींव।',
  },
  {
    id: 'art-11-intro',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'History & Art/Culture',
    title_en: 'An Introduction to Indian Art (Part I)',
    title_hi: 'भारतीय कला का परिचय (भाग-I)',
    edition_note_en:
      'Fine Arts Class 11 NCERT — virtually every UPSC Prelims temple, stupa, sculpture, and mural question draws directly from its plates and glossary.',
    edition_note_hi:
      'कक्षा 11 ललित कला NCERT — मंदिर, स्तूप, मूर्तिकला व भित्तिचित्र पर लगभग हर प्रीलिम्स प्रश्न सीधे यहीं से आता है।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en: 'Every aspirant — mandatory primary source for Indian Art & Architecture.',
    who_needs_hi: 'प्रत्येक अभ्यर्थी — भारतीय कला एवं स्थापत्य का अनिवार्य प्राथमिक स्रोत।',
    read_chapters: [
      'Prehistoric Rock Paintings',
      'Arts of the Indus Valley',
      'Arts of the Mauryan Period',
      'Post-Mauryan Trends in Indian Art and Architecture',
      'Later Mural Traditions',
      'Temple Architecture and Sculpture',
      'Indian Bronze Sculpture',
      'Some Aspects of Indo-Islamic Architecture',
      'Glossary of Art Terms',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Provides exact architectural vocabulary (Nagara/Dravida/Vesara, rock-cut evolution, sculptural schools) for GS-1 Art & Culture answers.',
    mains_angle_hi:
      'GS-1 कला-संस्कृति उत्तरों हेतु सटीक स्थापत्य शब्दावली (नागर/द्रविड़/बेसर, शैलकृत गुफाएँ, मूर्तिकला)।',
  },
  {
    id: 'hist-12-themes-1',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'History & Art/Culture',
    title_en: 'Themes in Indian History — Part I',
    title_hi: 'भारतीय इतिहास के कुछ विषय — भाग-I',
    edition_note_en:
      'Pay special attention to side-boxes, inscriptions, and Sanskrit/Prakrit glossary terms — frequent direct Prelims lift-outs.',
    edition_note_hi:
      'साइड-बॉक्स, अभिलेख उद्धरण और शब्दावली पर विशेष ध्यान दें — सीधे प्रीलिम्स में पूछे जाते हैं।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en:
      'Every aspirant (choose New Themes Part I OR Old R.S. Sharma; skim Themes boxes even if reading R.S. Sharma).',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी (नई थीम्स भाग-I या पुरानी आर.एस. शर्मा में से एक चुनें; पुरानी पढ़ने पर भी थीम्स के बॉक्स देखें)।',
    read_chapters: [
      'Bricks, Beads and Bones: The Harappan Civilisation',
      'Kings, Farmers and Towns: Early States and Economies',
      'Kinship, Caste and Class: Early Societies',
      'Thinkers, Beliefs and Buildings: Cultural Developments',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Frames socio-economic and philosophical transformations across Harappan urbanism, Mauryan statecraft, and Buddhist/Jain traditions for GS-1.',
    mains_angle_hi:
      'GS-1 के लिए हड़प्पा नगरीकरण, मौर्य राज्य-व्यवस्था और बौद्ध-जैन सांस्कृतिक परिवर्तनों का विश्लेषणात्मक दृष्टिकोण।',
    old_ncert_alt: {
      author: 'R.S. Sharma',
      classNum: 11,
      title_en: 'Ancient India (Old Class 11 NCERT)',
      title_hi: 'प्राचीन भारत (पुरानी कक्षा 11 NCERT — आर.एस. शर्मा)',
      read_focus_en:
        'Stone Age, Harappan Culture, Rig/Later Vedic, Mahajanapadas, Buddhism & Jainism, Mauryas, Satavahanas, Sangam Age, Guptas, Harshavardhana, and Legacy in Science & Civilisation.',
      read_focus_hi:
        'पाषाण काल, हड़प्पा, वैदिक काल, महाजनपद, बौद्ध-जैन, मौर्य, सातवाहन, संगम काल, गुप्त, हर्षवर्धन एवं वैज्ञानिक विरासत।',
      rule_en:
        'Pick ONE primary track (R.S. Sharma OR Themes Part I); if using R.S. Sharma, skim Themes Part I source-boxes and terminology.',
      rule_hi:
        'एक मुख्य ट्रैक चुनें (आर.एस. शर्मा या थीम्स भाग-I); आर.एस. शर्मा पढ़ने पर थीम्स भाग-I के बॉक्स अवश्य देख लें।',
    },
  },
  {
    id: 'hist-12-themes-2',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'History & Art/Culture',
    title_en: 'Themes in Indian History — Part II',
    title_hi: 'भारतीय इतिहास के कुछ विषय — भाग-II',
    edition_note_en:
      'Old Theme 9 ("Kings and Chronicles: The Mughal Courts") was dropped in 2023–26 rationalisation — MUST cover via Pre-2023 PDF or Satish Chandra.',
    edition_note_hi:
      'पुराना अध्याय 9 ("शासक और विभिन्न इतिवृत्त: मुगल दरबार") 2023–26 में हटा दिया गया — इसे पूर्व-2023 PDF या सतीश चंद्र से अवश्य पढ़ें।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en:
      'Every aspirant — especially high-yield for Foreign Travellers, Bhakti-Sufi, Vijayanagara, and Agrarian Terms.',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी — विदेशी यात्री, भक्ति-सूफ़ी, विजयनगर और कृषि शब्दावली के लिए अत्यंत उपयोगी।',
    read_chapters: [
      'Through the Eyes of Travellers: Perceptions of Society',
      'Bhakti-Sufi Traditions: Changes in Religious Beliefs and Devotional Texts',
      'An Imperial Capital: Vijayanagara',
      'Peasants, Zamindars and the State: Agrarian Society and the Mughal Empire',
    ],
    dropped_but_important: [
      'Kings and Chronicles: The Mughal Courts (Old Theme 9 — cover via Pre-2023 PDF or Satish Chandra)',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Essential for GS-1 Bhakti-Sufi cultural synthesis, Vijayanagara polity/architecture, and medieval agrarian structure.',
    mains_angle_hi:
      'GS-1 के लिए भक्ति-सूफ़ी समन्वय, विजयनगर स्थापत्य-प्रशासन और मध्यकालीन कृषि व्यवस्था का प्रमुख आधार।',
    old_ncert_alt: {
      author: 'Satish Chandra',
      classNum: 11,
      title_en: 'Medieval India (Old Class 11 NCERT)',
      title_hi: 'मध्यकालीन भारत (पुरानी कक्षा 11 NCERT — सतीश चंद्र)',
      read_focus_en:
        'Imperial Cholas, Delhi Sultanate administration & terms, Vijayanagara & Bahmani, Bhakti-Sufi movements, Mughals (Mansabdari, Jagirdari, Zabti), Marathas, and Cultural synthesis.',
      read_focus_hi:
        'चोल साम्राज्य, दिल्ली सल्तनत प्रशासन/शब्दावली, विजयनगर-बहमनी, भक्ति-सूफ़ी, मुगल (मनसबदारी/जागीरदारी/जब्ती), मराठा व सांस्कृतिक विकास।',
      rule_en:
        'Pick ONE primary track (Satish Chandra OR Themes Part II); if using Themes Part II, supplement Delhi Sultanate administration briefly.',
      rule_hi:
        'एक मुख्य ट्रैक चुनें (सतीश चंद्र या थीम्स भाग-II); थीम्स भाग-II पढ़ने पर दिल्ली सल्तनत प्रशासन अलग से पूरक करें।',
    },
  },
  {
    id: 'hist-12-themes-3',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'History & Art/Culture',
    title_en: 'Themes in Indian History — Part III',
    title_hi: 'भारतीय इतिहास के कुछ विषय — भाग-III',
    edition_note_en:
      'Rationalised 2023–26 edition dropped "Colonial Cities" and "Understanding Partition" (useful for Mains GS-1 via Pre-2023 PDF). Pair with Spectrum for Prelims chronology.',
    edition_note_hi:
      'युक्तिकृत संस्करण में "औपनिवेशिक शहर" और "विभाजन को समझना" हटाए गए हैं (Mains GS-1 हेतु पूर्व-2023 PDF देखें)। प्रीलिम्स तथ्यों हेतु स्पेक्ट्रम साथ रखें।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en:
      'Selective read for primary-source boxes (Permanent Settlement, Santhals, 1857, Gandhi, Constituent Assembly debates); Spectrum stays primary for Prelims.',
    who_needs_hi:
      'प्राथमिक स्रोतों (स्थायी बंदोबस्त, संथाल, 1857, गांधी, संविधान सभा बहस) हेतु चयनात्मक अध्ययन; प्रीलिम्स के लिए स्पेक्ट्रम प्रमुख रखें।',
    read_chapters: [
      'Colonialism and the Countryside: Exploring Official Archives',
      'Rebels and the Raj: The Revolt of 1857 and its Representations',
      'Mahatma Gandhi and the Nationalist Movement: Civil Disobedience and Beyond',
      'Framing the Constitution: The Beginning of a New Era',
    ],
    dropped_but_important: [
      'Colonial Cities (Old Theme 12 — Mains GS-1 urban history)',
      'Understanding Partition (Old Theme 14 — Mains GS-1)',
    ],
    skip_chapters: [
      'Redundant post-1885 event chronology already covered more concisely in Spectrum',
    ],
    mains_angle_en:
      'Rich analytical quotes and archival debates for GS-1 Modern India and GS-2 Constituent Assembly philosophy.',
    mains_angle_hi:
      'GS-1 आधुनिक भारत और GS-2 संविधान सभा की बहसों के लिए समृद्ध विश्लेषणात्मक सामग्री।',
    old_ncert_alt: {
      author: 'Bipan Chandra',
      classNum: 12,
      title_en: 'Modern India (Old Class 12 NCERT)',
      title_hi: 'आधुनिक भारत (पुरानी कक्षा 12 NCERT — बिपन चंद्र)',
      read_focus_en:
        '18th-century decline, British economic impact/drain/land revenue, 1857 Revolt, Socio-Religious Reforms, and Nationalist Movement to 1947.',
      read_focus_hi:
        '18वीं सदी का पतन, ब्रिटिश आर्थिक प्रभाव/धन निष्कासन/भू-राजस्व, 1857 विद्रोह, सामाजिक-धार्मिक सुधार एवं 1947 तक राष्ट्रीय आंदोलन।',
      rule_en:
        'Best for Mains GS-1 analytical narrative; pair with Spectrum (Rajiv Ahir) for dense Prelims factual revision.',
      rule_hi:
        'Mains GS-1 की विश्लेषणात्मक समझ हेतु श्रेष्ठ; प्रीलिम्स तथ्यों के लिए स्पेक्ट्रम के साथ पढ़ें।',
    },
  },
  {
    id: 'pol-11-constitution',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'Indian Polity',
    title_en: 'Indian Constitution at Work',
    title_hi: 'भारत का संविधान: सिद्धांत और व्यवहार',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS2_POLITY_GOV'],
    who_needs_en:
      'Every aspirant — builds constitutional philosophy before diving into Laxmikanth’s factual provisions.',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी — लक्ष्मीकांत के तथ्यों से पहले संवैधानिक दर्शन की मजबूत समझ बनाता है।',
    read_chapters: [
      'Constitution: Why and How?',
      'Rights in the Indian Constitution',
      'Election and Representation',
      'Executive',
      'Legislature',
      'Judiciary',
      'Federalism',
      'Local Governments',
      'Constitution as a Living Document',
      'The Philosophy of the Constitution',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Directly powers GS-2 conceptual questions on constitutionalism, separation of powers, cooperative federalism, and judicial independence.',
    mains_angle_hi:
      'GS-2 में संविधानवाद, शक्ति पृथक्करण, सहकारी संघवाद और न्यायिक स्वतंत्रता पर वैचारिक उत्तरों का मुख्य आधार।',
  },
  {
    id: 'pol-11-theory',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'Indian Polity',
    title_en: 'Political Theory',
    title_hi: 'राजनीतिक सिद्धांत',
    edition_note_en:
      'Read selectively for exact NCERT definitions of Liberty, Equality, Justice, Rights, Citizenship, Nationalism, and Indian Secularism — tested directly in Prelims 2019–2024.',
    edition_note_hi:
      'स्वतंत्रता, समानता, न्याय, अधिकार, नागरिकता, राष्ट्रवाद और धर्मनिरपेक्षता की सटीक परिभाषाओं हेतु चयनात्मक अध्ययन (प्रीलिम्स 2019–2024 में सीधे पूछे गए)।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    who_needs_en:
      'Every aspirant — 7 concise chapters that eliminate tricky conceptual Prelims traps and enrich Essay/GS-4.',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी — 7 संक्षिप्त अध्याय जो प्रीलिम्स के वैचारिक ट्रैप हल करते हैं और निबंध/GS-4 को समृद्ध बनाते हैं।',
    read_chapters: [
      'Freedom',
      'Equality',
      'Social Justice',
      'Rights',
      'Citizenship',
      'Nationalism',
      'Secularism',
    ],
    skip_chapters: ['Peace', 'Development'],
    mains_angle_en:
      'Supplies crisp philosophical frameworks (positive vs negative liberty, principled distance in Indian secularism) for GS-2, GS-4 Ethics, and Essay.',
    mains_angle_hi:
      'GS-2, GS-4 नीतिशास्त्र व निबंध के लिए सटीक दार्शनिक अवधारणाएँ (सकारात्मक-नकारात्मक स्वतंत्रता, भारतीय धर्मनिरपेक्षता)।',
  },
  {
    id: 'econ-12-macro',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Indian Economy',
    title_en: 'Introductory Macroeconomics',
    title_hi: 'समष्टि अर्थशास्त्र: एक परिचय',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS3_ECONOMY'],
    who_needs_en:
      'Every aspirant — indispensable for GDP/GVA, Money Supply/Multiplier, Budget classification, and BoP/Exchange Rate.',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी — GDP/GVA, मुद्रा आपूर्ति/गुणक, बजट वर्गीकरण और BoP/विनिमय दर हेतु अनिवार्य।',
    read_chapters: [
      'National Income Accounting',
      'Money and Banking',
      'Government Budget and the Economy',
      'Open Economy Macroeconomics',
    ],
    skip_chapters: [
      'Algebraic Keynesian derivations in Determination of Income and Employment (grasp basic multiplier intuition only)',
    ],
    mains_angle_en:
      'Builds error-free macroeconomic reasoning for GS-3 fiscal consolidation, monetary transmission, and external sector stability.',
    mains_angle_hi:
      'GS-3 राजकोषीय समेकन, मौद्रिक संचरण और बाह्य क्षेत्र स्थिरता के लिए त्रुटि-रहित समष्टि आर्थिक तर्क।',
  },
  {
    id: 'econ-11-ied',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'Indian Economy',
    title_en: 'Indian Economic Development',
    title_hi: 'भारतीय अर्थव्यवस्था का विकास',
    edition_note_en:
      'Rationalised 8-chapter edition dropped "Poverty" and "Infrastructure" — supplement both via Economic Survey and NITI Aayog Multidimensional Poverty Index.',
    edition_note_hi:
      'युक्तिकृत 8-अध्याय संस्करण में "निर्धनता" और "आधारिक संरचना" हटाए गए हैं — इन्हें आर्थिक सर्वेक्षण व नीति आयोग MPI से पूरा करें।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS3_ECONOMY'],
    who_needs_en:
      'Beginners & Mains GS-3 writers seeking structural evolution of India’s economy from 1947 through 1991 LPG reforms.',
    who_needs_hi:
      'नए अभ्यर्थियों व Mains GS-3 हेतु 1947 से 1991 LPG सुधारों तक भारतीय अर्थव्यवस्था के संरचनात्मक विकास की समझ।',
    read_chapters: [
      'Indian Economy on the Eve of Independence',
      'Indian Economy 1950–1990',
      'Liberalisation, Privatisation and Globalisation: An Appraisal',
      'Human Capital Formation in India',
      'Rural Development',
      'Employment: Growth, Informalisation and Other Issues',
      'Environment and Sustainable Development',
    ],
    dropped_but_important: [
      'Poverty (Pre-2023 — supplement via NITI Aayog MPI & HCES)',
      'Infrastructure (Pre-2023 — supplement via Economic Survey & PM Gati Shakti)',
    ],
    skip_chapters: [
      'Comparative Development Experiences of India and Its Neighbours',
    ],
    mains_angle_en:
      'Supplies historical context and balanced critique of planning, LPG reforms, rural credit, informalisation, and sustainable growth for GS-3.',
    mains_angle_hi:
      'GS-3 के लिए योजनाकाल, 1991 सुधार, ग्रामीण ऋण, अनौपचारिक रोजगार और सतत विकास पर संतुलित दृष्टिकोण।',
  },
  {
    id: 'bio-12-ecology',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Environment & Ecology',
    title_en: 'Biology (Class 12 — Ecology Unit ONLY)',
    title_hi: 'जीव विज्ञान (कक्षा 12 — केवल पारिस्थितिकी इकाई)',
    edition_note_en:
      'CRITICAL ALERT: Old Ch. 16 ("Environmental Issues") was deleted in 2023–26 rationalised reprints — MUST cover pollution, eutrophication, and ozone from Pre-2023 PDF or PMF/Shankar.',
    edition_note_hi:
      'महत्वपूर्ण चेतावनी: पुराना अध्याय 16 ("पर्यावरण के मुद्दे") 2023–26 में हटा दिया गया — प्रदूषण, सुपोषण व ओजोन को पूर्व-2023 PDF या PMF/शंकर से अवश्य पढ़ें।',
    priority: 'MUST_READ_CORE',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS3_ENV_DM'],
    who_needs_en:
      'Every aspirant — ONLY the final Ecology unit (3 retained + 1 dropped chapter); skip the rest of the textbook.',
    who_needs_hi:
      'प्रत्येक अभ्यर्थी — केवल अंतिम पारिस्थितिकी इकाई (3 अध्याय + 1 हटाया गया अध्याय); शेष पुस्तक छोड़ें।',
    read_chapters: [
      'Organisms and Populations',
      'Ecosystem',
      'Biodiversity and Conservation',
    ],
    dropped_but_important: [
      'Environmental Issues (Old Ch. 16 — deleted in rationalised Biology; cover via Pre-2023 PDF or PMF/Shankar)',
    ],
    skip_chapters: [
      'Reproduction Unit',
      'Genetics and Evolution Unit',
      'Human Welfare & Lab-Level Biotechnology chapters (cover Biotech via Current Affairs)',
    ],
    mains_angle_en:
      'Provides exact scientific vocabulary (productivity, ecological pyramids, species-area relationship, in-situ/ex-situ, eutrophication) for GS-3 Environment.',
    mains_angle_hi:
      'GS-3 पर्यावरण हेतु सटीक वैज्ञानिक शब्दावली (उत्पादकता, पारिस्थितिक पिरामिड, इन-सीटू/एक्स-सीटू संरक्षण, सुपोषण)।',
  },
  {
    id: 'geo-12-india-people',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Geography',
    title_en: 'India: People and Economy',
    title_hi: 'भारत: लोग और अर्थव्यवस्था',
    edition_note_en:
      '2023–26 rationalisation dropped Old Ch. 8 ("Manufacturing Industries") & Old Ch. 2 ("Migration") — MUST read Manufacturing Industries from Pre-2023 PDF for Mains GS-1 Industrial Location.',
    edition_note_hi:
      '2023–26 में "निर्माण उद्योग" (पुराना अ. 8) और "प्रवास" (पुराना अ. 2) हटाए गए — Mains GS-1 उद्योग अवस्थिति हेतु पूर्व-2023 PDF से पढ़ें।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    who_needs_en:
      'Selective chapters for Indian resources, agriculture, mineral belts, ports/waterways, and Mains GS-1 industrial location.',
    who_needs_hi:
      'भारतीय संसाधन, कृषि, खनिज पेटियाँ, बंदरगाह-जलमार्ग और Mains GS-1 उद्योग अवस्थिति हेतु चयनात्मक अध्ययन।',
    read_chapters: [
      'Land Resources and Agriculture',
      'Water Resources',
      'Mineral and Energy Resources',
      'Planning and Sustainable Development in Indian Context',
      'Transport and Communication',
      'International Trade',
      'Geographical Perspective on Selected Issues and Problems',
    ],
    dropped_but_important: [
      'Manufacturing Industries (Old Ch. 8 — essential for Mains GS-1 Industrial Location)',
      'Migration: Types, Causes and Consequences (Old Ch. 2 — Mains GS-1 Society/Geo)',
    ],
    skip_chapters: ['Outdated 2011 Census density tables & purely descriptive settlement sections'],
    mains_angle_en:
      'Directly maps to GS-1 distribution of key natural resources & industrial location factors, plus GS-3 agriculture and logistics.',
    mains_angle_hi:
      'GS-1 प्राकृतिक संसाधन वितरण व उद्योग अवस्थिति कारक, तथा GS-3 कृषि व परिवहन अवसंरचना से सीधा जुड़ाव।',
  },

  // B. MAINS-SPECIFIC GOLDMINES (CLASSES 11–12 — MAINS_CORE)
  {
    id: 'soc-12-indian-society',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Society',
    title_en: 'Indian Society',
    title_hi: 'भारतीय समाज',
    priority: 'MAINS_GOLDMINE',
    exam_relevance: 'MAINS_CORE',
    mains_papers: ['GS1_SOCIETY', 'GS4_ETHICS_ESSAY'],
    who_needs_en:
      'Mains-focused aspirants — 0% Prelims direct weightage, but the single best concise textbook for GS-1 Indian Society.',
    who_needs_hi:
      'Mains अभ्यर्थियों हेतु — प्रीलिम्स में शून्य भार, पर GS-1 भारतीय समाज की सर्वोत्तम संक्षिप्त पुस्तक।',
    read_chapters: [
      'The Demographic Structure of the Indian Society',
      'Social Institutions: Continuity and Change',
      'The Market as a Social Institution',
      'Patterns of Social Inequality and Exclusion',
      'The Challenges of Cultural Diversity',
    ],
    skip_chapters: ['Suggestions for Project Work'],
    mains_angle_en:
      'Supplies sociological terminology (demographic dividend, caste-tribe transformation, communalism, regionalism, secularism) directly for GS-1 Society & Essay.',
    mains_angle_hi:
      'GS-1 समाज और निबंध हेतु सटीक समाजशास्त्रीय शब्दावली (जनसांख्यिकीय लाभांश, जाति-जनजाति परिवर्तन, क्षेत्रवाद, सांस्कृतिक विविधता)।',
  },
  {
    id: 'soc-12-social-change',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Society',
    title_en: 'Social Change and Development in India',
    title_hi: 'भारत में सामाजिक परिवर्तन एवं विकास',
    priority: 'MAINS_GOLDMINE',
    exam_relevance: 'MAINS_CORE',
    mains_papers: ['GS1_SOCIETY', 'GS2_POLITY_GOV'],
    who_needs_en:
      'Mains-focused aspirants preparing GS-1 Globalisation, Sanskritisation, Social Movements, and Rural-Urban change.',
    who_needs_hi:
      'GS-1 वैश्वीकरण, संस्कृतिकरण, सामाजिक आंदोलन और ग्रामीण-नगरीय परिवर्तन की तैयारी हेतु Mains अभ्यर्थी।',
    read_chapters: [
      'Structural Change',
      'Cultural Change',
      'Change and Development in Rural Society',
      'Change and Development in Industrial Society',
      'Globalisation and Social Change',
      'Social Movements',
    ],
    skip_chapters: ['Mass Media & Communications fluff', 'Project work sections'],
    mains_angle_en:
      'Direct GS-1 Mains fodder on urbanisation, globalisation’s impact on Indian society, women’s/ecological movements, and agrarian transformation.',
    mains_angle_hi:
      'GS-1 Mains के लिए शहरीकरण, वैश्वीकरण का प्रभाव, महिला/पर्यावरण आंदोलन और ग्रामीण रूपांतरण पर ठोस सामग्री।',
  },
  {
    id: 'pol-12-post-ind',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'Indian Polity',
    title_en: 'Politics in India Since Independence',
    title_hi: 'स्वतंत्र भारत में राजनीति',
    priority: 'MAINS_GOLDMINE',
    exam_relevance: 'MAINS_CORE',
    mains_papers: ['GS1_HISTORY_CULTURE', 'GS2_POLITY_GOV'],
    who_needs_en:
      'Mains-focused aspirants — covers the entire GS-1 Post-Independence Consolidation syllabus cleanly in one slim book.',
    who_needs_hi:
      'Mains अभ्यर्थी — एक ही पतली पुस्तक में GS-1 स्वतंत्रता-पश्चात एकीकरण का संपूर्ण पाठ्यक्रम।',
    read_chapters: [
      'Challenges of Nation Building',
      'Politics of Planned Development',
      'India’s External Relations',
      'The Crisis of Democratic Order',
      'Regional Aspirations',
      'Recent Developments in Indian Politics',
    ],
    skip_chapters: ['Routine party-by-party election seat tallies'],
    mains_angle_en:
      'Direct source for GS-1 princely-state integration, linguistic reorganisation, Green Revolution politics, NE/Punjab/J&K accords, and GS-2 coalition federalism.',
    mains_angle_hi:
      'GS-1 रियासतों के एकीकरण, भाषाई पुनर्गठन, क्षेत्रीय आकांक्षाओं तथा GS-2 गठबंधन राजनीति व विदेश नीति की मूल पुस्तक।',
  },
  {
    id: 'ir-12-world-politics',
    classNum: 12,
    classBand: 'CLASS_11_12',
    subject: 'IR',
    title_en: 'Contemporary World Politics',
    title_hi: 'समकालीन विश्व राजनीति',
    priority: 'MAINS_GOLDMINE',
    exam_relevance: 'MAINS_CORE',
    mains_papers: ['GS2_IR'],
    who_needs_en:
      'Mains GS-2 IR beginners seeking conceptual grounding in multipolarity, South Asia, UN reform, and non-traditional security.',
    who_needs_hi:
      'Mains GS-2 IR के लिए बहुध्रुवीयता, दक्षिण एशिया, UN सुधार और गैर-पारंपरिक सुरक्षा की वैचारिक पृष्ठभूमि।',
    read_chapters: [
      'The End of Bipolarity',
      'Contemporary Centres of Power',
      'Contemporary South Asia',
      'International Organisations',
      'Security in the Contemporary World',
      'Environment and Natural Resources',
      'Globalisation',
    ],
    skip_chapters: ['Dated early-2000s bilateral anecdotes superseded by Current Affairs'],
    mains_angle_en:
      'Builds crisp GS-2 IR framing for India–Neighbourhood, EU/ASEAN rise, UNSC reform, global commons, and security doctrines.',
    mains_angle_hi:
      'GS-2 IR में भारत–पड़ोसी, EU/ASEAN का उदय, UNSC सुधार और वैश्विक साझा संसाधनों की मजबूत पृष्ठभूमि।',
  },
  {
    id: 'hist-11-world',
    classNum: 11,
    classBand: 'CLASS_11_12',
    subject: 'History & Art/Culture',
    title_en: 'Themes in World History',
    title_hi: 'विश्व इतिहास के कुछ विषय',
    edition_note_en:
      'Strictly Mains GS-1 (0% Prelims weightage). Read ONLY modern-era themes or opt for Old NCERT Arjun Dev for concise 18th–20th century coverage.',
    edition_note_hi:
      'केवल Mains GS-1 हेतु (प्रीलिम्स में 0% भार)। केवल आधुनिक विश्व विषय पढ़ें या संक्षिप्त तैयारी हेतु पुरानी अर्जुन देव चुनें।',
    priority: 'MAINS_GOLDMINE',
    exam_relevance: 'MAINS_CORE',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en: 'Mains GS-1 World History only — skip completely during Prelims sprints.',
    who_needs_hi: 'केवल Mains GS-1 विश्व इतिहास हेतु — प्रीलिम्स तैयारी के समय पूरी तरह छोड़ दें।',
    read_chapters: [
      'Paths to Modernisation (Industrialisation & East Asia)',
      'Displacing Indigenous Peoples (Colonisation)',
      'Modern World Themes: Industrial Revolution, World Wars & Decolonisation (pair with Arjun Dev)',
    ],
    skip_chapters: [
      'Writing and City Life (Mesopotamia)',
      'An Empire Across Three Continents (Roman)',
      'Nomadic Empires (Mongols)',
      'The Three Orders (Medieval Europe)',
    ],
    mains_angle_en:
      'Covers GS-1 World History from the 18th century: Industrial Revolution, colonisation, World Wars, redrawing of national boundaries, and decolonisation.',
    mains_angle_hi:
      'GS-1 विश्व इतिहास (18वीं सदी से): औद्योगिक क्रांति, उपनिवेशवाद, विश्व युद्ध, सीमाओं का पुनर्निर्धारण और वि-उपनिवेशीकरण।',
    old_ncert_alt: {
      author: 'Arjun Dev',
      classNum: 12,
      title_en: 'Story of Civilization / Contemporary World History (Old NCERT)',
      title_hi: 'सभ्यता की कहानी / समकालीन विश्व इतिहास (पुरानी NCERT — अर्जुन देव)',
      read_focus_en:
        'Industrial Revolution, American & French Revolutions, Imperialism in Asia/Africa, World Wars I & II, Decolonisation, and Cold War.',
      read_focus_hi:
        'औद्योगिक क्रांति, अमेरिकी-फ्रांसीसी क्रांति, साम्राज्यवाद, प्रथम व द्वितीय विश्व युद्ध, वि-उपनिवेशीकरण एवं शीत युद्ध।',
      rule_en:
        'Preferred over New Class 11 Themes in World History for Mains GS-1 because it maps 1-to-1 to the post-1750 UPSC syllabus.',
      rule_hi:
        'Mains GS-1 के 1750-पश्चात पाठ्यक्रम के सीधे अनुरूप होने के कारण नई थीम्स पुस्तक की तुलना में अधिक उपयोगी।',
    },
  },

  // C. SELECTIVE CLASS 6–10 BOOKS (PYQ-BACKED SELECTIVE VS BEGINNER FOUNDATION)
  {
    id: 'hist-6-8-pasts',
    classNum: 6,
    classBand: 'CLASS_6_10',
    subject: 'History & Art/Culture',
    title_en: 'Our Pasts I, II & III (NCF: Exploring Society — India and Beyond)',
    title_hi: 'हमारे अतीत I, II व III (NCF: समाज का अध्ययन — भारत और उसके आगे)',
    edition_note_en:
      'NCF 2024–26 transition: NCERT replaced separate Cl. 6–8 History books with integrated "Exploring Society: India and Beyond". Read Our Pasts I & II (or equivalent Exploring Society units) selectively for direct Prelims glossary/box terms; skip Cl. 8 Modern if revising Spectrum.',
    edition_note_hi:
      'NCF 2024–26 बदलाव: कक्षा 6–8 की अलग पुस्तकों के स्थान पर एकीकृत "Exploring Society" लागू हुई है। प्रीलिम्स शब्दावली हेतु हमारे अतीत I व II (या समकक्ष इकाइयाँ) चयनात्मक पढ़ें; स्पेक्ट्रम पढ़ रहे हों तो कक्षा 8 छोड़ें।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    who_needs_en:
      'Beginners & Prelims box-term hunters (Harappa, Mahajanapadas, Ashoka, Sangam, Cholas, Mansabdari, Bhakti).',
    who_needs_hi:
      'नए अभ्यर्थियों व प्रीलिम्स शब्दावली-बॉक्स (हड़प्पा, महाजनपद, अशोक, संगम, चोल, मनसबदारी, भक्ति) के लिए।',
    read_chapters: [
      'In the Earliest Cities (Harappa)',
      'Kingdoms, Kings and an Early Republic (Mahajanapadas)',
      'New Questions and Ideas (Buddhism & Jainism)',
      'From a Kingdom to an Empire (Ashoka)',
      'Vital Villages, Thriving Towns (Sangam & Trade)',
      'New Empires and Kingdoms (Guptas, Pallavas, Chalukyas)',
      'Kings and Kingdoms (Cholas — Ur/Sabha)',
      'The Delhi Sultans & The Mughals (Iqta, Mansabdari, Zabt)',
      'Devotional Paths to the Divine (Bhakti & Sufi)',
    ],
    skip_chapters: [
      'Class 8 Our Pasts III Modern chapters if already studying Spectrum',
      'Repetitive school activity boxes',
    ],
    mains_angle_en:
      'Clarifies foundational chronology and administrative terms (Agrahara, Ur, Sabha, Iqta, Zabt) that underpin GS-1 Ancient/Medieval answers.',
    mains_angle_hi:
      'GS-1 प्राचीन-मध्यकालीन उत्तरों के लिए मूलभूत कालक्रम और प्रशासनिक शब्दावली (अग्रहार, उर, सभा, इक्ता, जब्त) स्पष्ट करती है।',
  },
  {
    id: 'geo-9-india',
    classNum: 9,
    classBand: 'CLASS_6_10',
    subject: 'Geography',
    title_en: 'Contemporary India — I (Class 9)',
    title_hi: 'समकालीन भारत — I (कक्षा 9)',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_GEOGRAPHY'],
    who_needs_en:
      'Beginners & Prelims quick-revision readers — ultra-crisp 5-chapter primer to Class 11 India Physical Geography.',
    who_needs_hi:
      'नए अभ्यर्थियों व त्वरित प्रीलिम्स पुनरीक्षण हेतु — कक्षा 11 भारतीय भूगोल का संक्षिप्त आधार।',
    read_chapters: [
      'India — Size and Location',
      'Physical Features of India',
      'Drainage',
      'Climate',
      'Natural Vegetation and Wildlife',
    ],
    skip_chapters: ['Population (dated 2011 Census statistics)'],
    mains_angle_en:
      'Reinforces India’s physiographic divisions, river divides, and monsoon basics before deepening with Class 11.',
    mains_angle_hi:
      'कक्षा 11 से पहले भारत के भौतिक विभागों, जल-विभाजक और मानसून की बुनियादी समझ सुदृढ़ करती है।',
  },
  {
    id: 'geo-10-india',
    classNum: 10,
    classBand: 'CLASS_6_10',
    subject: 'Geography',
    title_en: 'Contemporary India — II (Class 10)',
    title_hi: 'समकालीन भारत — II (कक्षा 10)',
    edition_note_en:
      'Now CRITICAL in 2025–27 because its "Resources and Development" (Soils) and "Manufacturing Industries" chapters directly replace the chapters deleted from Class 11 & 12 Geography!',
    edition_note_hi:
      '2025–27 में अत्यंत महत्वपूर्ण: इसके "संसाधन एवं विकास" (मृदा) और "विनिर्माण उद्योग" अध्याय कक्षा 11 व 12 से हटाए गए अध्यायों की सीधी भरपाई करते हैं।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_AND_MAINS',
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    who_needs_en:
      'All aspirants — essential backup for Soils, traditional rainwater harvesting PYQs, cropping, minerals, industries, and ports/waterways.',
    who_needs_hi:
      'सभी अभ्यर्थी — मृदा, पारंपरिक जल संचयन PYQs, फसल, खनिज, उद्योग और बंदरगाह/जलमार्ग हेतु अनिवार्य बैकअप।',
    read_chapters: [
      'Resources and Development',
      'Forest and Wildlife Resources',
      'Water Resources',
      'Agriculture',
      'Minerals and Energy Resources',
      'Manufacturing Industries',
      'Lifelines of National Economy',
    ],
    skip_chapters: [],
    mains_angle_en:
      'Feeds GS-1 Industrial Location (cotton, jute, iron-steel, IT) & resource distribution, plus GS-3 Agriculture and Infrastructure.',
    mains_angle_hi:
      'GS-1 उद्योग अवस्थिति (सूती, जूट, लौह-इस्पात) व संसाधन वितरण, तथा GS-3 कृषि व अवसंरचना के लिए उपयोगी।',
  },
  {
    id: 'sci-6-10-selective',
    classNum: 10,
    classBand: 'CLASS_6_10',
    subject: 'Science & Technology',
    title_en: 'Science (Classes 6–10 — Selective Chapters Only)',
    title_hi: 'विज्ञान (कक्षा 6–10 — केवल चयनात्मक अध्याय)',
    edition_note_en:
      'Skip 100% of Class 11–12 Physics & Chemistry NCERTs. Read ONLY the listed Class 8–10 chapters for everyday applied science Prelims traps.',
    edition_note_hi:
      'कक्षा 11–12 की भौतिकी व रसायन NCERT 100% छोड़ दें। केवल नीचे दिए कक्षा 8–10 के व्यावहारिक विज्ञान अध्याय ही पढ़ें।',
    priority: 'SELECTIVE_CHAPTERS',
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM'],
    who_needs_en:
      'Non-science background aspirants & anyone revising everyday Biology, Diseases, Light/Optics, Metals, and Carbon compounds.',
    who_needs_hi:
      'गैर-विज्ञान पृष्ठभूमि के अभ्यर्थी व व्यावहारिक जीव विज्ञान, रोग, प्रकाश, धातु और कार्बन यौगिकों के पुनरीक्षण हेतु।',
    read_chapters: [
      'Class 8: Microorganisms — Friend and Foe',
      'Class 8: Coal and Petroleum',
      'Class 8: Cell — Structure and Functions',
      'Class 9: Tissues',
      'Class 9: Why Do We Fall Ill (Pre-2023 PDF)',
      'Class 9: Natural Resources (Pre-2023 PDF)',
      'Class 10: Acids, Bases and Salts',
      'Class 10: Metals and Non-Metals',
      'Class 10: Carbon and its Compounds',
      'Class 10: Life Processes',
      'Class 10: Heredity',
      'Class 10: Light — Reflection and Refraction & Human Eye',
      'Class 10: Our Environment',
    ],
    dropped_but_important: [
      'Class 9: Why Do We Fall Ill & Natural Resources (deleted in 2023–26 rationalisation — use Pre-2023 PDF)',
    ],
    skip_chapters: [
      '100% of Class 11–12 Physics & Chemistry NCERTs',
      'Numerical problem sets in Electricity/Motion/Stoichiometry',
    ],
    mains_angle_en:
      'Provides scientific clarity for GS-3 Public Health, AMR, Nutrition, Materials, and Environment without drowning in JEE-level derivations.',
    mains_angle_hi:
      'GS-3 जनस्वास्थ्य, पोषण, सामग्री और पर्यावरण हेतु सरल वैज्ञानिक स्पष्टता — बिना अनावश्यक समीकरणों के।',
  },
  {
    id: 'pol-econ-9-10-base',
    classNum: 9,
    classBand: 'CLASS_6_10',
    subject: 'Indian Polity',
    title_en: 'Democratic Politics & Economics (Classes 9–10 — Beginner Base)',
    title_hi: 'लोकतांत्रिक राजनीति एवं अर्थशास्त्र (कक्षा 9–10 — प्रारंभिक आधार)',
    priority: 'BEGINNER_FOUNDATION',
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS2_POLITY_GOV', 'GS3_ECONOMY'],
    who_needs_en:
      'ONLY first-time non-humanities beginners. Skip completely if comfortable with Class 11–12 Polity & Economy NCERTs.',
    who_needs_hi:
      'केवल प्रथम-प्रयास गैर-मानविकी शुरुआती अभ्यर्थियों हेतु। कक्षा 11–12 राजव्यवस्था/अर्थशास्त्र में सहज हों तो पूरी तरह छोड़ें।',
    read_chapters: [
      'Class 9 Polity: Constitutional Design',
      'Class 10 Polity: Federalism',
      'Class 10 Economics: Sectors of the Indian Economy',
      'Class 10 Economics: Money and Credit',
      'Class 10 Economics: Globalisation and the Indian Economy',
    ],
    skip_chapters: [
      'Story of Village Palampur (excessively basic if already reading Cl. 11–12)',
      'Consumer Rights & descriptive school stories',
    ],
    mains_angle_en:
      'Gently introduces federalism, formal vs informal credit, and sector-wise GDP/employment mismatch before Class 11–12.',
    mains_angle_hi:
      'कक्षा 11–12 से पहले संघवाद, औपचारिक-अनौपचारिक ऋण और क्षेत्रीय रोजगार असंतुलन की सरल समझ।',
  },
];

export const NCERT_BOOK_BY_ID: Record<string, NcertBook> = (() => {
  const map: Record<string, NcertBook> = {};
  for (let i = 0; i < NCERT_BOOKS.length; i++) {
    const b = NCERT_BOOKS[i];
    map[b.id] = b;
  }
  return map;
})();

// ============================================================================
// 2. INTERNAL BUILDER HELPERS (DRY, ZERO DUPLICATION, STRICT ES5 TYPES)
// ============================================================================

function ref(
  bookId: string,
  chapters: string,
  focus_en: string,
  focus_hi: string,
  opts?: { isBeginnerOptional?: boolean; isPre2023Dropped?: boolean }
): ThemeBookRef {
  const book = NCERT_BOOK_BY_ID[bookId];
  return {
    bookId,
    classNum: book ? book.classNum : 11,
    bookTitle_en: book ? book.title_en : bookId,
    bookTitle_hi: book ? book.title_hi : bookId,
    chapters,
    focus_en,
    focus_hi,
    ...(opts?.isBeginnerOptional ? { isBeginnerOptional: true } : {}),
    ...(opts?.isPre2023Dropped ? { isPre2023Dropped: true } : {}),
  };
}

const OLD_ALT_RS_SHARMA = {
  author: 'R.S. Sharma',
  bookTitle_en: 'Ancient India (Old Class 11 NCERT)',
  bookTitle_hi: 'प्राचीन भारत (पुरानी कक्षा 11 NCERT — आर.एस. शर्मा)',
};

const OLD_ALT_SATISH_CHANDRA = {
  author: 'Satish Chandra',
  bookTitle_en: 'Medieval India (Old Class 11 NCERT)',
  bookTitle_hi: 'मध्यकालीन भारत (पुरानी कक्षा 11 NCERT — सतीश चंद्र)',
};

const OLD_ALT_BIPAN_CHANDRA = {
  author: 'Bipan Chandra',
  bookTitle_en: 'Modern India (Old Class 12 NCERT)',
  bookTitle_hi: 'आधुनिक भारत (पुरानी कक्षा 12 NCERT — बिपन चंद्र)',
};

function oldAlt(
  base: { author: string; bookTitle_en: string; bookTitle_hi: string },
  focus_en: string,
  focus_hi: string
): NonNullable<ThemeNcertGuidance['old_history_alt']> {
  return {
    author: base.author,
    bookTitle_en: base.bookTitle_en,
    bookTitle_hi: base.bookTitle_hi,
    focus_en,
    focus_hi,
  };
}

function skipTheme(params: {
  exam_relevance?: ExamRelevance;
  mains_papers: MainsPaperTag[];
  why_en: string;
  why_hi: string;
  mains_linkage_en: string;
  mains_linkage_hi: string;
  standard_alt_en: string;
  standard_alt_hi: string;
}): ThemeNcertGuidance {
  return {
    necessity: 'SKIP_USE_STANDARD',
    exam_relevance: params.exam_relevance ?? 'PRELIMS_AND_MAINS',
    mains_papers: params.mains_papers,
    audience_en: 'All aspirants — skip NCERT and study directly from the standard UPSC source.',
    audience_hi: 'सभी अभ्यर्थी — NCERT छोड़ें और सीधे मानक UPSC स्रोत से पढ़ें।',
    books: [],
    why_en: params.why_en,
    why_hi: params.why_hi,
    mains_linkage_en: params.mains_linkage_en,
    mains_linkage_hi: params.mains_linkage_hi,
    standard_alt_en: params.standard_alt_en,
    standard_alt_hi: params.standard_alt_hi,
  };
}

function mustTheme(params: {
  exam_relevance?: ExamRelevance;
  mains_papers: MainsPaperTag[];
  audience_en?: string;
  audience_hi?: string;
  books: ThemeBookRef[];
  old_history_alt?: ThemeNcertGuidance['old_history_alt'];
  why_en: string;
  why_hi: string;
  mains_linkage_en: string;
  mains_linkage_hi: string;
  standard_alt_en: string;
  standard_alt_hi: string;
}): ThemeNcertGuidance {
  return {
    necessity: 'MUST_READ',
    exam_relevance: params.exam_relevance ?? 'PRELIMS_AND_MAINS',
    mains_papers: params.mains_papers,
    audience_en: params.audience_en ?? 'All aspirants (Core NCERT high-yield topic).',
    audience_hi: params.audience_hi ?? 'सभी अभ्यर्थी (अनिवार्य मूल NCERT विषय)।',
    books: params.books,
    ...(params.old_history_alt ? { old_history_alt: params.old_history_alt } : {}),
    why_en: params.why_en,
    why_hi: params.why_hi,
    mains_linkage_en: params.mains_linkage_en,
    mains_linkage_hi: params.mains_linkage_hi,
    standard_alt_en: params.standard_alt_en,
    standard_alt_hi: params.standard_alt_hi,
  };
}

function selectiveTheme(params: {
  exam_relevance?: ExamRelevance;
  mains_papers: MainsPaperTag[];
  audience_en?: string;
  audience_hi?: string;
  books: ThemeBookRef[];
  old_history_alt?: ThemeNcertGuidance['old_history_alt'];
  why_en: string;
  why_hi: string;
  mains_linkage_en: string;
  mains_linkage_hi: string;
  standard_alt_en: string;
  standard_alt_hi: string;
}): ThemeNcertGuidance {
  return {
    necessity: 'SELECTIVE_BEGINNER',
    exam_relevance: params.exam_relevance ?? 'PRELIMS_AND_MAINS',
    mains_papers: params.mains_papers,
    audience_en:
      params.audience_en ??
      'Beginners & conceptual revision (pair with standard reference for Prelims depth).',
    audience_hi:
      params.audience_hi ??
      'नए अभ्यर्थी व वैचारिक समझ हेतु (प्रीलिम्स गहराई के लिए मानक पुस्तक साथ रखें)।',
    books: params.books,
    ...(params.old_history_alt ? { old_history_alt: params.old_history_alt } : {}),
    why_en: params.why_en,
    why_hi: params.why_hi,
    mains_linkage_en: params.mains_linkage_en,
    mains_linkage_hi: params.mains_linkage_hi,
    standard_alt_en: params.standard_alt_en,
    standard_alt_hi: params.standard_alt_hi,
  };
}

// ============================================================================
// 3. EXPLICIT MAP FOR ALL 242 CANONICAL GS-1 MICRO-THEMES (0 UNMAPPED)
// ============================================================================

const THEME_GUIDANCE_BY_SLUG: Record<string, ThemeNcertGuidance> = {
  // --------------------------------------------------------------------------
  // SUBJECT 1: INDIAN POLITY (40 themes — 6 MUST, 9 SELECTIVE, 25 SKIP)
  // --------------------------------------------------------------------------
  preamble: mustTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('pol-11-constitution', 'Constitution: Why and How?; The Philosophy of the Constitution', 'Constitutionalism, Constituent Assembly ideals, and Preamble values.', 'संविधानवाद, संविधान सभा के आदर्श और प्रस्तावना के मूल्य।'),
      ref('pol-11-theory', 'Freedom; Equality; Secularism', 'Exact NCERT conceptual definitions of Liberty, Equality, and Indian Secularism.', 'स्वतंत्रता, समानता और भारतीय धर्मनिरपेक्षता की सटीक परिभाषाएँ।'),
    ],
    why_en: 'UPSC Prelims directly tests philosophical wording of Liberty, Equality, Justice, and Constitutionalism from Class 11 NCERTs.',
    why_hi: 'प्रीलिम्स में स्वतंत्रता, समानता, न्याय और संविधानवाद पर सीधे कक्षा 11 NCERT से वैचारिक प्रश्न पूछे जाते हैं।',
    mains_linkage_en: 'GS-2 constitutional morality & Preamble values + Essay/GS-4 foundational ideals.',
    mains_linkage_hi: 'GS-2 संवैधानिक नैतिकता व प्रस्तावना मूल्य तथा निबंध/GS-4 के मूल आदर्श।',
    standard_alt_en: 'M. Laxmikanth (Preamble chapter) + Bare Constitution text.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (प्रस्तावना) + मूल संविधान पाठ।',
  }),
  'fundamental-rights': mustTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('pol-11-constitution', 'Rights in the Indian Constitution', 'Why FRs limit State power, reasonable restrictions, and citizens vs all persons.', 'मौलिक अधिकार राज्य की शक्ति पर सीमा कैसे लगाते हैं और युक्तियुक्त निर्बंधन।'),
      ref('pol-11-theory', 'Rights; Freedom; Equality; Social Justice', 'Negative vs positive liberty, affirmative action, and moral basis of rights.', 'नकारात्मक बनाम सकारात्मक स्वतंत्रता, सकारात्मक कार्यवाही और अधिकारों का आधार।'),
    ],
    why_en: 'Conceptual UPSC traps on "Rights vs Duties", "Liberty vs Absence of Restraint", and "Equality" come straight from Class 11 Political Theory.',
    why_hi: '"अधिकार बनाम कर्तव्य", "स्वतंत्रता" और "समानता" के वैचारिक प्रीलिम्स प्रश्न सीधे कक्षा 11 राजनीतिक सिद्धांत से आते हैं।',
    mains_linkage_en: 'GS-2 FR evolution, proportionality test, and affirmative action debates.',
    mains_linkage_hi: 'GS-2 मौलिक अधिकारों का विकास, आनुपातिकता परीक्षण व आरक्षण बहस।',
    standard_alt_en: 'M. Laxmikanth (Fundamental Rights) + recent Supreme Court Constitution Bench rulings.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (मौलिक अधिकार) + हालिया सर्वोच्च न्यायालय निर्णय।',
  }),
  'article-21': mustTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('pol-11-constitution', 'Rights in the Indian Constitution; Judiciary', 'Expansion of Right to Life and liberty through judicial interpretation.', 'न्यायिक व्याख्या द्वारा जीवन एवं दैहिक स्वतंत्रता के अधिकार का विस्तार।'),
      ref('pol-11-theory', 'Freedom; Rights', 'Harm principle, personal autonomy, and privacy rationale.', 'हानि सिद्धांत, व्यक्तिगत स्वायत्तता और निजता का आधार।'),
    ],
    why_en: 'Clarifies conceptual distinction between personal liberty, due process, and implied rights before memorising SC cases.',
    why_hi: 'सुप्रीम कोर्ट वादों को रटने से पहले दैहिक स्वतंत्रता, सम्यक प्रक्रिया और निहित अधिकारों की अवधारणा स्पष्ट होती है।',
    mains_linkage_en: 'GS-2 Privacy (Puttaswamy), climate right, digital rights, and due process.',
    mains_linkage_hi: 'GS-2 निजता (पुट्टास्वामी), जलवायु अधिकार, डिजिटल अधिकार और सम्यक विधि प्रक्रिया।',
    standard_alt_en: 'M. Laxmikanth + landmark SC rulings (Maneka Gandhi, Puttaswamy).',
    standard_alt_hi: 'एम. लक्ष्मीकांत + प्रमुख सुप्रीम कोर्ट निर्णय (मेनका गांधी, पुट्टास्वामी)।',
  }),
  dpsp: mustTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('pol-11-constitution', 'Rights in the Indian Constitution; The Philosophy of the Constitution', 'Relationship & balance between Fundamental Rights and Directive Principles.', 'मौलिक अधिकारों और नीति निदेशक तत्वों के बीच संबंध व संतुलन।'),
      ref('pol-11-theory', 'Social Justice; Equality', 'Welfare state rationale and socio-economic justice.', 'कल्याणकारी राज्य का आधार और सामाजिक-आर्थिक न्याय।'),
    ],
    why_en: 'UPSC frequently tests the philosophical purpose of DPSP (economic & social democracy, non-justiciable governance ideals) from Class 11 NCERT.',
    why_hi: 'UPSC अक्सर DPSP के उद्देश्य (सामाजिक-आर्थिक लोकतंत्र व कल्याणकारी राज्य) को कक्षा 11 NCERT से पूछता है।',
    mains_linkage_en: 'GS-2 welfare governance, UCC (Art. 44), and FR–DPSP harmony.',
    mains_linkage_hi: 'GS-2 कल्याणकारी शासन, समान नागरिक संहिता (अनु. 44) और FR–DPSP समन्वय।',
    standard_alt_en: 'M. Laxmikanth (DPSP chapter) + Bare Articles 36–51.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (DPSP) + मूल अनुच्छेद 36–51।',
  }),
  citizenship: mustTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS1_SOCIETY'],
    books: [
      ref('pol-11-theory', 'Citizenship; Nationalism; Secularism', 'Full & equal membership, global citizenship, and inclusive Indian secularism.', 'समान सदस्यता, नागरिक अधिकार और समावेशी भारतीय धर्मनिरपेक्षता।'),
    ],
    why_en: 'Class 11 Political Theory gives the exact conceptual framing tested alongside Citizenship Act 1955 provisions.',
    why_hi: 'कक्षा 11 राजनीतिक सिद्धांत नागरिकता की वैचारिक समझ देता है जिसे अधिनियम 1955 के साथ मिलाकर पूछा जाता है।',
    mains_linkage_en: 'GS-2 diaspora/OCI policy, refugee law, and GS-1 secularism & identity.',
    mains_linkage_hi: 'GS-2 प्रवासी/OCI नीति, शरणार्थी कानून तथा GS-1 धर्मनिरपेक्षता।',
    standard_alt_en: 'M. Laxmikanth (Citizenship) + Citizenship Act 1955 & CAA rules.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (नागरिकता) + नागरिकता अधिनियम 1955।',
  }),
  'centre-state-relations': mustTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Federalism', 'Why India chose asymmetrical federalism with a strong Centre, conflicts, and Inter-State disputes.', 'भारत ने सशक्त केंद्र वाला संघवाद क्यों चुना, केंद्र-राज्य तनाव व समाधान।'),
      ref('pol-econ-9-10-base', 'Class 10 Polity: Federalism', 'Coming-together vs holding-together federation basics.', 'साथ आकर बना बनाम साथ रखकर बना संघवाद।', { isBeginnerOptional: true }),
    ],
    why_en: 'Class 11 Federalism is a staple UPSC source for conceptual Prelims questions on India’s quasi-federal design.',
    why_hi: 'कक्षा 11 संघवाद अध्याय भारत के अर्ध-संघात्मक ढाँचे पर प्रीलिम्स के वैचारिक प्रश्नों का प्रमुख स्रोत है।',
    mains_linkage_en: 'GS-2 Cooperative vs Competitive Federalism, Art. 263, and Punchhi/Sarkaria reforms.',
    mains_linkage_hi: 'GS-2 सहकारी बनाम प्रतिस्पर्धी संघवाद और सरकारिया/पुंछी आयोग सुधार।',
    standard_alt_en: 'M. Laxmikanth (Centre-State & Inter-State Relations) + Current Affairs.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (केंद्र-राज्य संबंध) + समसामयिकी।',
  }),
  'fundamental-duties': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('pol-11-constitution', 'Rights in the Indian Constitution', 'Why Fundamental Duties do not make FRs conditional.', 'मौलिक कर्तव्य मौलिक अधिकारों को सशर्त नहीं बनाते।'),
    ],
    why_en: 'Short conceptual clarity in Class 11; exact list of 11 duties and Swaran Singh Committee details require Laxmikanth.',
    why_hi: 'कक्षा 11 में संक्षिप्त अवधारणा है; 11 कर्तव्यों की सटीक सूची व स्वर्ण सिंह समिति हेतु लक्ष्मीकांत आवश्यक है।',
    mains_linkage_en: 'GS-2 civic responsibility and GS-4 public ethics.',
    mains_linkage_hi: 'GS-2 नागरिक उत्तरदायित्व एवं GS-4 लोक नैतिकता।',
    standard_alt_en: 'M. Laxmikanth (Fundamental Duties) + Art. 51A text.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (मौलिक कर्तव्य) + अनुच्छेद 51A।',
  }),
  'president-of-india': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Executive', 'Parliamentary vs Presidential executive, discretionary situations, and nominal head logic.', 'संसदीय बनाम अध्यक्षीय कार्यपालिका और राष्ट्रपति की संवैधानिक स्थिति।'),
    ],
    why_en: 'Good conceptual intro for beginners; electoral college math, veto clauses, and Art. 72 specifics must come from Laxmikanth.',
    why_hi: 'शुरुआती वैचारिक समझ हेतु उपयोगी; निर्वाचक मंडल, वीटो और अनुच्छेद 72 विवरण हेतु लक्ष्मीकांत अनिवार्य है।',
    mains_linkage_en: 'GS-2 constitutional head role, hung-parliament discretion, and Art. 72 clemency.',
    mains_linkage_hi: 'GS-2 संवैधानिक प्रमुख की भूमिका, त्रिशंकु संसद विवेकाधिकार व क्षमादान।',
    standard_alt_en: 'M. Laxmikanth (President chapter).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (राष्ट्रपति अध्याय)।',
  }),
  'governor-of-state': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Executive; Federalism', 'Dual role of Governor as constitutional head and Centre’s link.', 'राज्यपाल की दोहरी भूमिका और संघीय तनाव के बिंदु।'),
    ],
    why_en: 'Explains federal friction clearly; Art. 200 bill reservation and SC rulings must be revised from Laxmikanth + CA.',
    why_hi: 'संघीय तनाव की स्पष्ट भूमिका; अनुच्छेद 200 व सुप्रीम कोर्ट निर्णयों हेतु लक्ष्मीकांत व समसामयिकी पढ़ें।',
    mains_linkage_en: 'GS-2 Governor–State friction, Art. 200 assent timelines, and Sarkaria norms.',
    mains_linkage_hi: 'GS-2 राज्यपाल–राज्य सरकार तनाव, अनुच्छेद 200 और सरकारिया मानदंड।',
    standard_alt_en: 'M. Laxmikanth (Governor) + recent SC verdicts on Art. 200.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (राज्यपाल) + अनुच्छेद 200 पर हालिया SC निर्णय।',
  }),
  'council-of-ministers': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Executive', 'Collective responsibility to Lok Sabha and Prime Minister’s linchpin role.', 'लोकसभा के प्रति सामूहिक उत्तरदायित्व और प्रधानमंत्री की केंद्रीय भूमिका।'),
    ],
    why_en: 'Class 11 clarifies collective vs individual responsibility; 91st Amendment caps and Art. 74/75 text are in Laxmikanth.',
    why_hi: 'सामूहिक बनाम व्यक्तिगत उत्तरदायित्व की स्पष्ट समझ; 91वाँ संशोधन व अनु. 74/75 हेतु लक्ष्मीकांत पढ़ें।',
    mains_linkage_en: 'GS-2 parliamentary accountability and executive–legislature balance.',
    mains_linkage_hi: 'GS-2 संसदीय उत्तरदायित्व एवं कार्यपालिका–विधायिका संतुलन।',
    standard_alt_en: 'M. Laxmikanth (PM & Council of Ministers).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (प्रधानमंत्री एवं मंत्रिपरिषद)।',
  }),
  'cabinet-system': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Executive', 'Parliamentary cabinet system basics and collective decision-making.', 'संसदीय मंत्रिमंडल प्रणाली का मूल सिद्धांत।'),
    ],
    why_en: 'Introduces parliamentary cabinet principle; Art. 352 insertion and Cabinet Committees are purely Laxmikanth.',
    why_hi: 'संसदीय मंत्रिमंडल का परिचय; अनुच्छेद 352 व मंत्रिमंडलीय समितियाँ केवल लक्ष्मीकांत में।',
    mains_linkage_en: 'GS-2 Cabinet Committees, PMO coordination, and governance efficiency.',
    mains_linkage_hi: 'GS-2 मंत्रिमंडलीय समितियाँ और शासन समन्वय।',
    standard_alt_en: 'M. Laxmikanth (Cabinet Committees & Parliamentary System).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (मंत्रिमंडलीय समितियाँ व संसदीय प्रणाली)।',
  }),
  'supreme-court': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Judiciary', 'Judicial independence, integrated single judiciary, and original/appellate jurisdiction basics.', 'न्यायिक स्वतंत्रता, एकीकृत न्यायपालिका और अधिकारिता का आधार।'),
    ],
    why_en: 'Strong conceptual primer; Collegium cases, Art. 131/142/143 specifics, and removal math need Laxmikanth.',
    why_hi: 'बुनियादी वैचारिक आधार; कॉलेजियम वाद, अनु. 131/142/143 व हटाने की प्रक्रिया हेतु लक्ष्मीकांत अनिवार्य।',
    mains_linkage_en: 'GS-2 Collegium transparency, pendency, and constitutional benches.',
    mains_linkage_hi: 'GS-2 कॉलेजियम पारदर्शिता, लंबित मामले और संविधान पीठ।',
    standard_alt_en: 'M. Laxmikanth (Supreme Court) + Current Affairs.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (सर्वोच्च न्यायालय) + समसामयिकी।',
  }),
  'high-courts': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Judiciary', 'Integrated pyramid from subordinate courts to High Courts and Supreme Court.', 'एकीकृत न्यायिक पदानुक्रम में उच्च न्यायालय की भूमिका।'),
    ],
    why_en: 'Quick structural overview; Art. 226 vs Art. 32 writ nuance and pension/salary charging traps require Laxmikanth.',
    why_hi: 'संरचनात्मक परिचय; अनु. 226 बनाम 32 तथा वेतन-पेंशन प्रभार हेतु लक्ष्मीकांत पढ़ें।',
    mains_linkage_en: 'GS-2 High Court vacancies, regional benches, and Art. 227 superintendence.',
    mains_linkage_hi: 'GS-2 उच्च न्यायालय रिक्तियाँ और क्षेत्रीय पीठ।',
    standard_alt_en: 'M. Laxmikanth (High Court & Subordinate Courts).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (उच्च न्यायालय)।',
  }),
  'panchayati-raj': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    books: [
      ref('pol-11-constitution', 'Local Governments', 'Why 73rd Amendment was needed, 3-tier structure, Gram Sabha, and 3Fs (Funds, Functions, Functionaries).', '73वें संशोधन की आवश्यकता, त्रि-स्तरीय ढाँचा, ग्राम सभा और 3Fs।'),
      ref('pol-econ-9-10-base', 'Class 10 Polity: Federalism', 'Decentralisation basics for first-time beginners.', 'विकेंद्रीकरण का प्रारंभिक परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Class 11 explains the spirit of decentralisation well; compulsory vs voluntary 73rd Amendment provisions & PESA need Laxmikanth.',
    why_hi: 'कक्षा 11 विकेंद्रीकरण की भावना समझाती है; अनिवार्य बनाम स्वैच्छिक प्रावधान व PESA हेतु लक्ष्मीकांत पढ़ें।',
    mains_linkage_en: 'GS-2 fiscal devolution to PRIs, State Finance Commissions, and grassroots democracy.',
    mains_linkage_hi: 'GS-2 पंचायतों को वित्तीय हस्तांतरण, राज्य वित्त आयोग और जमीनी लोकतंत्र।',
    standard_alt_en: 'M. Laxmikanth (Panchayati Raj) + 2nd ARC Local Governance summary.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (पंचायती राज) + द्वितीय ARC सारांश।',
  }),
  'urban-local-bodies': selectiveTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS1_SOCIETY'],
    books: [
      ref('pol-11-constitution', 'Local Governments', '74th Amendment rationale and urban governance challenges.', '74वें संशोधन का उद्देश्य और शहरी प्रशासन की चुनौतियाँ।'),
    ],
    why_en: 'Short conceptual intro in Class 11; 8 ULB types, 12th Schedule, and DPC/MPC composition come from Laxmikanth.',
    why_hi: 'संक्षिप्त परिचय कक्षा 11 में; 8 शहरी निकाय प्रकार व DPC/MPC संरचना हेतु लक्ष्मीकांत पढ़ें।',
    mains_linkage_en: 'GS-2 municipal finances, empowered mayors, and GS-1 urbanisation.',
    mains_linkage_hi: 'GS-2 नगरपालिका वित्त, सशक्त महापौर और GS-1 शहरीकरण।',
    standard_alt_en: 'M. Laxmikanth (Municipalities) + Economic Survey Urban chapters.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (नगरपालिकाएँ) + आर्थिक सर्वेक्षण।',
  }),
  'constitutional-writs': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'NCERT only names the 5 writs briefly; UPSC tests exact Mandamus/Certiorari/Prohibition/Quo Warranto boundaries against private bodies & tribunals.',
    why_hi: 'NCERT केवल 5 रिट के नाम बताती है; UPSC निजी निकायों व अधिकरणों पर लागू होने की सूक्ष्म शर्तें पूछता है।',
    mains_linkage_en: 'GS-2 judicial remedies and constitutional enforcement.',
    mains_linkage_hi: 'GS-2 न्यायिक उपचार एवं संवैधानिक प्रवर्तन।',
    standard_alt_en: 'M. Laxmikanth (Fundamental Rights — Art. 32 & 226 Writs).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (अनुच्छेद 32 व 226 रिट क्षेत्राधिकार)।',
  }),
  'basic-structure-doctrine': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'UPSC tests exact SC case chronology (Shankari Prasad → Golaknath → Kesavananda → Minerva Mills → I.R. Coelho) far beyond NCERT’s 1-page mention.',
    why_hi: 'UPSC सुप्रीम कोर्ट वादों (शंकरी प्रसाद से आई.आर. कोएल्हो तक) की सटीक कानूनी बारीकियाँ पूछता है।',
    mains_linkage_en: 'GS-2 parliamentary sovereignty vs constitutional supremacy.',
    mains_linkage_hi: 'GS-2 संसदीय संप्रभुता बनाम संवैधानिक सर्वोच्चता।',
    standard_alt_en: 'M. Laxmikanth (Basic Structure of the Constitution) + SC Case Compendium.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संविधान की मूल संरचना) + प्रमुख SC वाद।',
  }),
  'constitutional-amendments': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 368 majorities, state ratification list, 24th/42nd/44th/86th/97th/101st/106th Amendments are tested at granular statutory depth not in NCERT.',
    why_hi: 'अनुच्छेद 368 बहुमत, राज्य अनुसमर्थन और प्रमुख संशोधनों का सूक्ष्म विवरण NCERT में नहीं मिलता।',
    mains_linkage_en: 'GS-2 constitutional evolution and landmark recent amendments.',
    mains_linkage_hi: 'GS-2 संवैधानिक विकास एवं प्रमुख हालिया संशोधन।',
    standard_alt_en: 'M. Laxmikanth (Amendment of the Constitution + Appendix of Amendments).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संविधान संशोधन अध्याय एवं परिशिष्ट)।',
  }),
  'money-bills': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 110 sub-clauses, Speaker certification finality, 14-day RS limit, and Aadhaar Money Bill controversy are pure Laxmikanth/Bare Act territory.',
    why_hi: 'अनुच्छेद 110 उप-खंड, अध्यक्ष प्रमाणन और राज्यसभा की 14-दिन सीमा केवल लक्ष्मीकांत/मूल संविधान से तैयार होती है।',
    mains_linkage_en: 'GS-2 bicameralism and judicial review of Speaker certification.',
    mains_linkage_hi: 'GS-2 द्विसदनीय विधायिका व अध्यक्ष प्रमाणन की न्यायिक समीक्षा।',
    standard_alt_en: 'M. Laxmikanth (Parliament — Money Bills) + Bare Art. 110.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संसद — धन विधेयक) + अनुच्छेद 110।',
  }),
  'financial-bills': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'NCERT does not differentiate Financial Bill Category I [Art. 117(1)] vs Category II [Art. 117(3)] on joint sitting and RS amendment powers.',
    why_hi: 'NCERT वित्त विधेयक श्रेणी I व II के बीच संयुक्त बैठक व राज्यसभा शक्तियों का अंतर नहीं बताती।',
    mains_linkage_en: 'GS-2 legislative financial control and parliamentary procedure.',
    mains_linkage_hi: 'GS-2 विधायी वित्तीय नियंत्रण व संसदीय प्रक्रिया।',
    standard_alt_en: 'M. Laxmikanth (Parliament — Financial Bills comparison table).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (वित्त विधेयक तुलना तालिका)।',
  }),
  'parliamentary-motions': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Procedural distinctions among No-Confidence, Censure, Adjournment, Calling Attention, and Cut Motions are absent from NCERT.',
    why_hi: 'अविश्वास, निंदा, स्थगन और कटौती प्रस्तावों के सूक्ष्म प्रक्रियागत नियम NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2 executive accountability and parliamentary disruption reforms.',
    mains_linkage_hi: 'GS-2 कार्यपालिका की जवाबदेही व संसदीय कार्यवाही सुधार।',
    standard_alt_en: 'M. Laxmikanth (Parliament — Devices of Parliamentary Proceedings).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संसदीय कार्यवाही के साधन)।',
  }),
  'lapsing-of-bills': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Exact matrix of which bills lapse on Lok Sabha dissolution vs prorogation is a pure Laxmikanth/Art. 107–108 checklist.',
    why_hi: 'लोकसभा विघटन बनाम सत्रावसान पर विधेयकों के व्यपगत होने के नियम केवल लक्ष्मीकांत में हैं।',
    mains_linkage_en: 'GS-2 legislative continuity and Rajya Sabha’s revising role.',
    mains_linkage_hi: 'GS-2 विधायी निरंतरता व राज्यसभा की भूमिका।',
    standard_alt_en: 'M. Laxmikanth (Parliament — Lapsing of Bills matrix).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (विधेयकों का व्यपगत होना)।',
  }),
  'anti-defection-law': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: '10th Schedule rules (52nd/91st Amendments, 2/3rd merger, nominated 6-month rule, Kihoto Hollohan) are tested with legal precision outside NCERT.',
    why_hi: '10वीं अनुसूची के कानूनी नियम (52वाँ/91वाँ संशोधन, 2/3 विलय, किहोतो होलोहन) NCERT के दायरे से बाहर हैं।',
    mains_linkage_en: 'GS-2 Speaker impartiality, independent tribunal proposal, and party democracy.',
    mains_linkage_hi: 'GS-2 अध्यक्ष की निष्पक्षता और दल-बदल कानून सुधार।',
    standard_alt_en: 'M. Laxmikanth (Anti-Defection Law) + Current Affairs SC cases.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (दल-बदल कानून) + हालिया SC वाद।',
  }),
  'speaker-of-lok-sabha': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Effective majority removal, 14-day notice, casting vote, Speaker Pro Tem, and Money Bill powers are exclusively standard Polity manual facts.',
    why_hi: 'प्रभावी बहुमत से हटाना, निर्णायक मत और प्रोटेम स्पीकर के नियम मानक राजव्यवस्था पुस्तक में ही मिलते हैं।',
    mains_linkage_en: 'GS-2 neutrality of the Chair (UK convention vs Indian practice).',
    mains_linkage_hi: 'GS-2 लोकसभा अध्यक्ष की निष्पक्षता (ब्रिटिश परंपरा बनाम भारत)।',
    standard_alt_en: 'M. Laxmikanth (Parliament — Presiding Officers).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संसद के पीठासीन अधिकारी)।',
  }),
  'chairman-of-rajya-sabha': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Ex-officio Vice President status, removal starting exclusively in RS, and non-member distinction require Laxmikanth + Bare Constitution.',
    why_hi: 'पदेन उपराष्ट्रपति की स्थिति और राज्यसभा में हटाने की विशेष प्रक्रिया हेतु लक्ष्मीकांत आवश्यक है।',
    mains_linkage_en: 'GS-2 Rajya Sabha presiding office and bicameral checks.',
    mains_linkage_hi: 'GS-2 राज्यसभा सभापति की भूमिका एवं द्विसदनीय संतुलन।',
    standard_alt_en: 'M. Laxmikanth (Vice-President & Chairman of Rajya Sabha).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (उपराष्ट्रपति एवं राज्यसभा सभापति)।',
  }),
  'parliamentary-committees': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Exact member counts (PAC 22, Estimates 30 LS-only, CoPU 22, 24 DRSCs) and minister-exclusion rules are not covered in NCERT.',
    why_hi: 'PAC (22), प्राक्कलन (30 लोकसभा) और DRSC समितियों की संरचना NCERT में नहीं है।',
    mains_linkage_en: 'GS-2 strengthening committee scrutiny over bills and budgets.',
    mains_linkage_hi: 'GS-2 विधेयकों व बजट पर संसदीय समितियों की निगरानी सशक्त करना।',
    standard_alt_en: 'M. Laxmikanth (Parliamentary Committees chapter).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संसदीय समितियाँ)।',
  }),
  'parliamentary-privileges': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 105/194 civil-vs-criminal immunity traps and Sita Soren (2024) bribery verdict are strictly standard textbook + Current Affairs.',
    why_hi: 'अनुच्छेद 105/194 की दीवानी बनाम आपराधिक सीमा व सीता सोरेन (2024) निर्णय मानक स्रोत + समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 codification of privileges vs Fundamental Rights.',
    mains_linkage_hi: 'GS-2 विशेषाधिकारों का संहिताकरण बनाम मौलिक अधिकार।',
    standard_alt_en: 'M. Laxmikanth (Parliamentary Privileges) + SC Sita Soren judgment.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (संसदीय विशेषाधिकार) + सीता सोरेन निर्णय।',
  }),
  'ordinance-making-power': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 123/213 max 6-months-6-weeks validity, legislative co-extensiveness, and D.C. Wadhwa / Krishna Kumar re-promulgation bar are outside NCERT.',
    why_hi: 'अनुच्छेद 123/213 की 6 माह + 6 सप्ताह सीमा और पुनः प्रख्यापन निषेध NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2 ordinance raj vs separation of powers.',
    mains_linkage_hi: 'GS-2 अध्यादेश मार्ग का दुरुपयोग बनाम शक्ति पृथक्करण।',
    standard_alt_en: 'M. Laxmikanth (President & Governor — Ordinance Power).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (अध्यादेश शक्ति)।',
  }),
  'emergency-provisions': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Exact comparison of Art. 352, 356, and 360 (1-month vs 2-month approval, special vs simple majority, 44th Amendment FR safeguards) is pure Laxmikanth.',
    why_hi: 'अनुच्छेद 352, 356 व 360 की मंजूरी अवधि, बहुमत और 44वें संशोधन सुरक्षा हेतु सीधे लक्ष्मीकांत पढ़ें।',
    mains_linkage_en: 'GS-2 S.R. Bommai limits on President’s Rule and federal safeguards.',
    mains_linkage_hi: 'GS-2 एस.आर. बोम्मई निर्णय और संघीय सुरक्षा उपाय।',
    standard_alt_en: 'M. Laxmikanth (Emergency Provisions) + S.R. Bommai case.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (आपातकालीन प्रावधान) + बोम्मई वाद।',
  }),
  tribunals: skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: '42nd Amendment Art. 323A vs 323B, CAT/SAT rules, and L. Chandra Kumar judicial review are absent from NCERT.',
    why_hi: 'अनुच्छेद 323A बनाम 323B और एल. चंद्र कुमार निर्णय NCERT में नहीं मिलते।',
    mains_linkage_en: 'GS-2 tribunalisation of justice and independent appointments.',
    mains_linkage_hi: 'GS-2 न्याय का अधिकरणीकरण और स्वतंत्र नियुक्तियाँ।',
    standard_alt_en: 'M. Laxmikanth (Tribunals chapter) + Tribunals Reforms Act.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (अधिकरण अध्याय)।',
  }),
  'judicial-review': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 13/32/136/226 anchors, PIL jurisprudence, and Judicial Activism vs Overreach case-law require Laxmikanth + CA.',
    why_hi: 'अनुच्छेद 13/32/136/226 और न्यायिक सक्रियता बनाम अतिरेक के वाद मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-2 Judicial Activism vs Restraint and PIL reforms.',
    mains_linkage_hi: 'GS-2 न्यायिक सक्रियता बनाम संयम और PIL सुधार।',
    standard_alt_en: 'M. Laxmikanth (Judicial Review & Judicial Activism) + Current Affairs.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (न्यायिक समीक्षा) + समसामयिकी।',
  }),
  'fifth-schedule': skipTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS1_SOCIETY'],
    why_en: '10 Scheduled Area states, Tribes Advisory Council, Governor powers, and PESA 1996 are detailed statutory facts absent in NCERT.',
    why_hi: '10 अनुसूचित राज्य, जनजाति सलाहकार परिषद और पेसा 1996 के सूक्ष्म प्रावधान NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2 tribal self-governance, PESA implementation, and Fifth Schedule reforms.',
    mains_linkage_hi: 'GS-2 जनजातीय स्वशासन और पेसा क्रियान्वयन।',
    standard_alt_en: 'M. Laxmikanth (Scheduled & Tribal Areas) + PESA Act 1996 summary.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (अनुसूचित व जनजातीय क्षेत्र) + पेसा 1996।',
  }),
  'sixth-schedule': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Strict AMTM 4-state boundary, Autonomous District Councils, and Governor/President assent nuances require Laxmikanth.',
    why_hi: 'केवल 4 राज्य (AMTM) और स्वायत्त जिला परिषदों के प्रावधान लक्ष्मीकांत से सीधे पढ़ें।',
    mains_linkage_en: 'GS-2 North-East autonomy, Ladakh Sixth Schedule demand, and ADC finances.',
    mains_linkage_hi: 'GS-2 पूर्वोत्तर स्वायत्तता व लद्दाख की छठी अनुसूची माँग।',
    standard_alt_en: 'M. Laxmikanth (Scheduled & Tribal Areas — 6th Schedule).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (छठी अनुसूची)।',
  }),
  'finance-commission': skipTheme({
    mains_papers: ['GS2_POLITY_GOV', 'GS3_ECONOMY'],
    why_en: 'Art. 280 composition, non-binding advisory nature, and 15th/16th FC horizontal devolution weights are pure Laxmikanth + CA.',
    why_hi: 'अनुच्छेद 280 संरचना व 16वें वित्त आयोग के मानदंड NCERT में नहीं मिलते।',
    mains_linkage_en: 'GS-2/GS-3 fiscal federalism, vertical/horizontal devolution, and state cesses.',
    mains_linkage_hi: 'GS-2/GS-3 राजकोषीय संघवाद और कर हस्तांतरण मानदंड।',
    standard_alt_en: 'M. Laxmikanth (Finance Commission) + 16th FC Terms of Reference.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (वित्त आयोग) + 16वाँ वित्त आयोग संदर्भ शर्तें।',
  }),
  'election-commission': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 324, 2023 CEC/EC Appointment Act, CEC vs EC removal difference, and election coverage traps require Laxmikanth + CA.',
    why_hi: 'अनुच्छेद 324, 2023 नियुक्ति अधिनियम व हटाने के अंतर हेतु लक्ष्मीकांत व समसामयिकी पढ़ें।',
    mains_linkage_en: 'GS-2 electoral reforms, ECI independence, and One Nation One Election.',
    mains_linkage_hi: 'GS-2 चुनाव सुधार, ECI की स्वतंत्रता और एक देश एक चुनाव।',
    standard_alt_en: 'M. Laxmikanth (Election Commission) + 2023 Appointment Act.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (निर्वाचन आयोग) + 2023 अधिनियम।',
  }),
  'cag-of-india': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 148–151 tenure, removal parity, post-retirement bar, and ex-post audit distinction (vs UK CAG) are pure Laxmikanth.',
    why_hi: 'अनुच्छेद 148–151, कार्यकाल और सेवानिवृत्ति प्रतिबंध सीधे लक्ष्मीकांत से पढ़ें।',
    mains_linkage_en: 'GS-2 financial accountability and CAG–PAC partnership.',
    mains_linkage_hi: 'GS-2 वित्तीय जवाबदेही व CAG–PAC समन्वय।',
    standard_alt_en: 'M. Laxmikanth (CAG chapter).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (CAG अध्याय)।',
  }),
  upsc: skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Art. 315–323 tenure, President removal post-SC inquiry, and reappointment bars are purely constitutional-body facts in Laxmikanth.',
    why_hi: 'अनुच्छेद 315–323 व हटाने-पुनर्नियुक्ति नियम सीधे लक्ष्मीकांत में हैं।',
    mains_linkage_en: 'GS-2 civil services neutrality and recruitment reforms.',
    mains_linkage_hi: 'GS-2 सिविल सेवा तटस्थता व भर्ती सुधार।',
    standard_alt_en: 'M. Laxmikanth (UPSC chapter).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (UPSC अध्याय)।',
  }),
  'state-psc': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Classic trap (Governor appoints, ONLY President removes after SC inquiry) and JSPSC provisions are solely in Laxmikanth.',
    why_hi: 'राज्यपाल द्वारा नियुक्ति परंतु केवल राष्ट्रपति द्वारा हटाने का प्रावधान सीधे लक्ष्मीकांत से पढ़ें।',
    mains_linkage_en: 'GS-2 state civil service reforms and federal recruitment standards.',
    mains_linkage_hi: 'GS-2 राज्य लोक सेवा सुधार।',
    standard_alt_en: 'M. Laxmikanth (State PSC & JSPSC).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (राज्य लोक सेवा आयोग)।',
  }),
  'statutory-bodies': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Constitutional vs Statutory vs Executive classification (NHRC, Lokpal, CVC, CIC, CBI, NITI Aayog) is completely outside NCERT.',
    why_hi: 'NHRC, लोकपाल, CVC, CIC, CBI व नीति आयोग का वर्गीकरण NCERT में नहीं है।',
    mains_linkage_en: 'GS-2 statutory watchdogs, anti-corruption architecture, and autonomy.',
    mains_linkage_hi: 'GS-2 सांविधिक प्रहरी संस्थाएँ और भ्रष्टाचार-रोधी ढाँचा।',
    standard_alt_en: 'M. Laxmikanth (Non-Constitutional Bodies section).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (गैर-संवैधानिक निकाय खंड)।',
  }),
  'polity-general-misc': skipTheme({
    mains_papers: ['GS2_POLITY_GOV'],
    why_en: 'Attorney/Advocate General, 8th Schedule languages, and 97th Amendment cooperatives are compact reference chapters in Laxmikanth.',
    why_hi: 'महान्यायवादी, 8वीं अनुसूची भाषाएँ व सहकारी समितियाँ सीधे लक्ष्मीकांत से तैयार करें।',
    mains_linkage_en: 'GS-2 cooperative federalism, linguistic diversity, and legal officers.',
    mains_linkage_hi: 'GS-2 सहकारी समितियाँ व राजभाषा नीति।',
    standard_alt_en: 'M. Laxmikanth (Attorney General, Official Language, Cooperatives).',
    standard_alt_hi: 'एम. लक्ष्मीकांत (महान्यायवादी, राजभाषा, सहकारी समितियाँ)।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 2: INDIAN ECONOMY (44 themes — 7 MUST, 9 SELECTIVE, 28 SKIP)
  // --------------------------------------------------------------------------
  'money-supply': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Money and Banking', 'M0/M1/M3 definitions, High-Powered Money, Cash-Deposit ratio, and Money Multiplier intuition.', 'M0/M1/M3 की परिभाषा, उच्च-शक्ति मुद्रा और मुद्रा गुणक का तर्क।'),
    ],
    why_en: 'UPSC Prelims 2019–2024 repeatedly lifted Money Multiplier and M1/M3 liquidity questions straight from Class 12 Macroeconomics.',
    why_hi: 'प्रीलिम्स में मुद्रा गुणक और M1/M3 तरलता पर प्रश्न सीधे कक्षा 12 समष्टि अर्थशास्त्र से पूछे गए हैं।',
    mains_linkage_en: 'GS-3 liquidity management and inflation-growth dynamics.',
    mains_linkage_hi: 'GS-3 तरलता प्रबंधन व मुद्रास्फीति-वृद्धि संतुलन।',
    standard_alt_en: 'Vivek Singh / Nitin Singhania Economy + RBI Monetary Aggregates.',
    standard_alt_hi: 'विवेक सिंह / रमेश सिंह अर्थव्यवस्था + RBI डेटा।',
  }),
  'banking-structure': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Money and Banking', 'How commercial banks create credit, balance sheet assets vs liabilities (deposits = liability!).', 'वाणिज्यिक बैंक साख सृजन कैसे करते हैं और परिसंपत्ति बनाम देयता।'),
      ref('pol-econ-9-10-base', 'Class 10 Economics: Money and Credit', 'Formal vs informal credit and collateral basics.', 'औपचारिक बनाम अनौपचारिक ऋण की मूल समझ।', { isBeginnerOptional: true }),
    ],
    why_en: 'Deposits-as-liability and credit creation mechanics in Class 12 Macro solve recurring UPSC banking conceptual traps.',
    why_hi: 'जमा को बैंक की देयता मानने व साख सृजन की अवधारणा कक्षा 12 से स्पष्ट होती है।',
    mains_linkage_en: 'GS-3 bank consolidation, credit deepening, and Priority Sector Lending.',
    mains_linkage_hi: 'GS-3 बैंकिंग सुधार, साख विस्तार और प्राथमिकता क्षेत्र ऋण।',
    standard_alt_en: 'Vivek Singh Economy (Banking) + RBI circulars on SFBs/Payments Banks.',
    standard_alt_hi: 'विवेक सिंह अर्थव्यवस्था (बैंकिंग) + RBI परिपत्र।',
  }),
  'union-budget-accounts': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Government Budget and the Economy', 'Exact asset/liability test distinguishing Revenue vs Capital Receipts and Expenditures.', 'राजस्व बनाम पूंजीगत प्राप्तियों व व्यय का सटीक परिसंपत्ति/देयता परीक्षण।'),
    ],
    why_en: 'The NCERT Revenue-vs-Capital classification table is the gold standard for UPSC Prelims Budget questions.',
    why_hi: 'कक्षा 12 की राजस्व बनाम पूंजीगत वर्गीकरण तालिका प्रीलिम्स बजट प्रश्नों का सबसे सटीक आधार है।',
    mains_linkage_en: 'GS-3 quality of public expenditure and CapEx-led growth.',
    mains_linkage_hi: 'GS-3 सार्वजनिक व्यय की गुणवत्ता और पूंजीगत व्यय आधारित विकास।',
    standard_alt_en: 'Latest Union Budget At-a-Glance + Vivek Singh Fiscal Policy.',
    standard_alt_hi: 'नवीनतम केंद्रीय बजट सारांश + विवेक सिंह।',
  }),
  'fiscal-deficits': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Government Budget and the Economy', 'Formulas & economic meaning of Revenue, Fiscal, and Primary Deficits plus crowding-out.', 'राजस्व, राजकोषीय व प्राथमिक घाटे के सूत्र और क्राउडिंग-आउट प्रभाव।'),
    ],
    why_en: 'Directly teaches Fiscal vs Primary Deficit logic and deficit financing effects tested in Prelims & Mains.',
    why_hi: 'राजकोषीय बनाम प्राथमिक घाटा और घाटे के वित्तपोषण का प्रभाव सीधे कक्षा 12 से स्पष्ट होता है।',
    mains_linkage_en: 'GS-3 fiscal glide path, debt sustainability, and crowding-in private investment.',
    mains_linkage_hi: 'GS-3 राजकोषीय समेकन पथ व ऋण स्थिरता।',
    standard_alt_en: 'Union Budget FRBM statements + Economic Survey Fiscal chapter.',
    standard_alt_hi: 'बजट FRBM वक्तव्य + आर्थिक सर्वेक्षण।',
  }),
  'gdp-national-income': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'National Income Accounting', 'GDP vs GNP, Factor Cost/Basic/Market Prices, Nominal vs Real GDP, GVA, and strict exclusions.', 'GDP बनाम GNP, मूल/बाजार कीमत, वास्तविक बनाम नाममात्र GDP और बाहर रखी मदें।'),
    ],
    why_en: 'Every UPSC Prelims National Income calculation or exclusion trap (transfer payments, second-hand goods) originates here.',
    why_hi: 'प्रीलिम्स के राष्ट्रीय आय व बहिष्करण ट्रैप (हस्तांतरण भुगतान, पुरानी वस्तुएँ) सीधे यहीं से आते हैं।',
    mains_linkage_en: 'GS-3 GDP limitations, green GDP, and inclusive growth metrics.',
    mains_linkage_hi: 'GS-3 GDP की सीमाएँ, हरित GDP और समावेशी विकास।',
    standard_alt_en: 'Economic Survey + NSO GDP/GVA methodology notes.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + NSO पद्धति।',
  }),
  'balance-of-payments': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Open Economy Macroeconomics', 'Current Account vs Capital Account components, BoP identity, and autonomous vs accommodating items.', 'चालू खाता बनाम पूंजी खाता घटक और भुगतान संतुलन पहचान।'),
    ],
    why_en: 'Class 12 Macro cleanly separates Current Account (trade, invisibles, remittances) from Capital Account (FDI/FPI/loans).',
    why_hi: 'चालू खाता (व्यापार, प्रेषण) व पूंजी खाता (FDI/FPI/ऋण) का स्पष्ट अंतर कक्षा 12 से पक्का होता है।',
    mains_linkage_en: 'GS-3 CAD management, export diversification, and external vulnerability.',
    mains_linkage_hi: 'GS-3 चालू खाता घाटा प्रबंधन और निर्यात विविधीकरण।',
    standard_alt_en: 'Economic Survey External Sector + Vivek Singh Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण बाह्य क्षेत्र + विवेक सिंह।',
  }),
  'exchange-rate': mustTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Open Economy Macroeconomics', 'Fixed vs Floating vs Managed Float, Depreciation vs Devaluation, and Real Exchange Rate intuition.', 'स्थिर बनाम लचीली विनिमय दर, मूल्यह्रास बनाम अवमूल्यन और वास्तविक विनिमय दर।'),
    ],
    why_en: 'Solves UPSC’s perennial rupee depreciation vs export/import/inflation linkage questions with zero confusion.',
    why_hi: 'रुपये के मूल्यह्रास का निर्यात, आयात व मुद्रास्फीति पर प्रभाव बिना भ्रम के स्पष्ट होता है।',
    mains_linkage_en: 'GS-3 NEER/REER competitiveness, RBI forex intervention, and rupee internationalisation.',
    mains_linkage_hi: 'GS-3 NEER/REER प्रतिस्पर्धात्मकता और रुपये का अंतर्राष्ट्रीयकरण।',
    standard_alt_en: 'Vivek Singh External Sector + RBI Bulletin on NEER/REER.',
    standard_alt_hi: 'विवेक सिंह बाह्य क्षेत्र + RBI बुलेटिन।',
  }),
  inflation: selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'National Income Accounting', 'GDP Deflator vs CPI conceptual difference.', 'GDP डिफ्लेटर बनाम CPI का वैचारिक अंतर।'),
    ],
    why_en: 'NCERT introduces GDP deflator vs CPI; WPI vs CPI weights, Core inflation, and stagflation require standard Economy notes.',
    why_hi: 'NCERT डिफ्लेटर बनाम CPI समझाती है; WPI/CPI भारांश व कोर मुद्रास्फीति मानक पुस्तक से पढ़ें।',
    mains_linkage_en: 'GS-3 supply-side food inflation vs monetary tightening trade-offs.',
    mains_linkage_hi: 'GS-3 खाद्य मुद्रास्फीति व मौद्रिक नीति संतुलन।',
    standard_alt_en: 'Vivek Singh Economy (Inflation) + Economic Survey Prices chapter.',
    standard_alt_hi: 'विवेक सिंह (मुद्रास्फीति) + आर्थिक सर्वेक्षण।',
  }),
  'economic-growth-indicators': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Indian Economy 1950–1990; Human Capital Formation in India', 'Growth vs development, human capital, and structural transformation.', 'वृद्धि बनाम विकास, मानव पूंजी और संरचनात्मक परिवर्तन।'),
    ],
    why_en: 'Builds development economics intuition; ICOR, Phillips/Laffer/Kuznets curves, and Gini/Lorenz require standard Economy notes.',
    why_hi: 'विकास अर्थशास्त्र का आधार; ICOR, फिलिप्स/लाफर वक्र व गिनी गुणांक हेतु मानक स्रोत पढ़ें।',
    mains_linkage_en: 'GS-3 inclusive growth, demographic dividend, and inequality trends.',
    mains_linkage_hi: 'GS-3 समावेशी विकास, जनसांख्यिकीय लाभांश व असमानता।',
    standard_alt_en: 'Vivek Singh / Nitin Singhania Economy + Economic Survey.',
    standard_alt_hi: 'विवेक सिंह अर्थव्यवस्था + आर्थिक सर्वेक्षण।',
  }),
  'forex-reserves': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-12-macro', 'Open Economy Macroeconomics', 'How BoP surplus/deficit changes RBI’s official reserve transactions.', 'BoP अधिशेष/घाटे का RBI आरक्षित निधि पर प्रभाव।'),
    ],
    why_en: 'Explains official reserve mechanics; exact 4 components (FCA, Gold, SDR, RTP) are crisp standard notes.',
    why_hi: 'आधिकारिक आरक्षित लेनदेन की समझ; 4 घटकों (FCA, स्वर्ण, SDR, RTP) हेतु मानक नोट्स पढ़ें।',
    mains_linkage_en: 'GS-3 import cover, external shock resilience, and gold diversification.',
    mains_linkage_hi: 'GS-3 आयात कवर और बाह्य झटकों से सुरक्षा।',
    standard_alt_en: 'RBI Weekly Statistical Supplement + Vivek Singh Economy.',
    standard_alt_hi: 'RBI साप्ताहिक बुलेटिन + विवेक सिंह।',
  }),
  fdi: selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Liberalisation, Privatisation and Globalisation: An Appraisal', '1991 opening to foreign investment and deregulation context.', '1991 उदारीकरण और विदेशी निवेश खोलने की पृष्ठभूमि।'),
      ref('pol-econ-9-10-base', 'Class 10 Economics: Globalisation and the Indian Economy', 'MNC investment basics for beginners.', 'बहुराष्ट्रीय कंपनियों के निवेश का मूल परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Good 1991 policy context; 10% equity threshold, Automatic vs Govt routes, and DPIIT sector caps come from standard notes.',
    why_hi: '1991 नीति संदर्भ हेतु उपयोगी; 10% सीमा, स्वचालित मार्ग व DPIIT सीमाएँ मानक स्रोत से पढ़ें।',
    mains_linkage_en: 'GS-3 investment models, China+1 manufacturing FDI, and PLI synergy.',
    mains_linkage_hi: 'GS-3 निवेश मॉडल और विनिर्माण FDI।',
    standard_alt_en: 'Vivek Singh Economy + DPIIT Consolidated FDI Policy highlights.',
    standard_alt_hi: 'विवेक सिंह + DPIIT FDI नीति सारांश।',
  }),
  'agricultural-credit': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Rural Development', 'Evolution of institutional rural credit, NABARD role, SHGs, and microcredit.', 'संस्थागत ग्रामीण ऋण, नाबार्ड की भूमिका और स्वयं सहायता समूह।'),
      ref('pol-econ-9-10-base', 'Class 10 Economics: Money and Credit', 'Formal vs informal rural moneylender traps.', 'ग्रामीण अनौपचारिक ऋण जाल का परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Class 11 Rural Development frames institutional credit well; KCC, RIDF, and PSL sub-targets come from standard Economy + CA.',
    why_hi: 'संस्थागत ग्रामीण ऋण की अच्छी पृष्ठभूमि; KCC, RIDF व PSL लक्ष्य मानक स्रोत से पढ़ें।',
    mains_linkage_en: 'GS-3 doubling farm incomes, NABARD refinancing, and credit inclusion.',
    mains_linkage_hi: 'GS-3 कृषि ऋण समावेशन और नाबार्ड पुनर्वित्त।',
    standard_alt_en: 'Economic Survey Agriculture + Vivek Singh Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण कृषि + विवेक सिंह।',
  }),
  'agricultural-marketing': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Rural Development', 'Agricultural marketing bottlenecks, regulated markets, cooperatives, and diversification.', 'कृषि विपणन की समस्याएँ, विनियमित बाजार और विविधीकरण।'),
    ],
    why_en: 'Strong conceptual base for rural market failures; APMC reforms, e-NAM, FPOs, and e-NWR require Current Affairs.',
    why_hi: 'कृषि विपणन समस्याओं का अच्छा आधार; e-NAM, FPO व e-NWR हेतु समसामयिकी पढ़ें।',
    mains_linkage_en: 'GS-3 agricultural marketing reforms, supply chains, and post-harvest losses.',
    mains_linkage_hi: 'GS-3 कृषि विपणन सुधार और आपूर्ति श्रृंखला।',
    standard_alt_en: 'Economic Survey + MoA&FW e-NAM/FPO updates.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + e-NAM/FPO अद्यतन।',
  }),
  'poverty-measurement': selectiveTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_POLITY_GOV'],
    books: [
      ref('econ-11-ied', 'Poverty (Old Ch. 4 — Pre-2023 PDF)', 'Absolute vs relative poverty, calorie/consumption methodology, and historical committees.', 'निरपेक्ष बनाम सापेक्ष गरीबी और ऐतिहासिक समितियों की पद्धति।', { isPre2023Dropped: true }),
    ],
    why_en: 'Deleted in 2023–26 rationalised Class 11 IED — skim Pre-2023 chapter for basics, then focus on NITI Aayog MPI & HCES 2022–24.',
    why_hi: '2023–26 संस्करण में हटाया गया — मूल अवधारणा हेतु पूर्व-2023 अध्याय देखें, फिर नीति आयोग MPI व HCES पढ़ें।',
    mains_linkage_en: 'GS-2/GS-3 multidimensional poverty reduction and targeted social welfare.',
    mains_linkage_hi: 'GS-2/GS-3 बहुआयामी गरीबी उन्मूलन और लक्षित कल्याण।',
    standard_alt_en: 'NITI Aayog National MPI Report + HCES survey highlights.',
    standard_alt_hi: 'नीति आयोग राष्ट्रीय MPI रिपोर्ट + HCES सर्वेक्षण।',
  }),
  'employment-indicators': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Employment: Growth, Informalisation and Other Issues', 'Workforce participation, casualisation/informalisation, disguised & seasonal unemployment.', 'कार्यबल भागीदारी, अनौपचारीकरण और प्रच्छन्न/मौसमी बेरोजगारी।'),
      ref('pol-econ-9-10-base', 'Class 10 Economics: Sectors of the Indian Economy', 'Primary/Secondary/Tertiary employment mismatch.', 'प्राथमिक-द्वितीयक-तृतीयक क्षेत्रों में रोजगार असंतुलन।', { isBeginnerOptional: true }),
    ],
    why_en: 'Best textbook explanation of jobless growth & informalisation; supplement with latest PLFS LFPR/WPR metrics.',
    why_hi: 'रोजगार-विहीन वृद्धि व अनौपचारीकरण की श्रेष्ठ व्याख्या; नवीनतम PLFS आँकड़े जोड़ें।',
    mains_linkage_en: 'GS-3 female LFPR, formalisation, gig workers, and skill development.',
    mains_linkage_hi: 'GS-3 महिला LFPR, औपचारीकरण और कौशल विकास।',
    standard_alt_en: 'Economic Survey Employment + MoSPI PLFS Annual Report.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण रोजगार + MoSPI PLFS रिपोर्ट।',
  }),
  'economy-general-misc': selectiveTheme({
    mains_papers: ['GS3_ECONOMY'],
    books: [
      ref('econ-11-ied', 'Indian Economy on the Eve of Independence; Indian Economy 1950–1990; Environment and Sustainable Development', 'Planning era evolution and sustainable development basics.', 'योजनाकाल का विकास और सतत विकास की बुनियादी समझ।'),
    ],
    why_en: 'Provides macro historical context; Gig/Circular/Blue economy and NITI initiatives come from Economic Survey + CA.',
    why_hi: 'ऐतिहासिक आर्थिक संदर्भ; गिग/सर्कुलर/ब्लू इकोनॉमी हेतु आर्थिक सर्वेक्षण व समसामयिकी पढ़ें।',
    mains_linkage_en: 'GS-3 circular economy, green growth, and cooperative NITI planning.',
    mains_linkage_hi: 'GS-3 सर्कुलर अर्थव्यवस्था, हरित विकास और नीति आयोग।',
    standard_alt_en: 'Economic Survey + NITI Aayog briefs.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + नीति आयोग रिपोर्ट।',
  }),
  'rbi-functions': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'RBI Act 1934 statutory powers, ₹1 note/coin exception, Jalan Committee ECF surplus rules, and regulatory jurisdiction go far beyond NCERT.',
    why_hi: 'RBI अधिनियम 1934, ₹1 नोट अपवाद व अधिशेष हस्तांतरण नियम NCERT से परे हैं।',
    mains_linkage_en: 'GS-3 central bank autonomy and financial stability.',
    mains_linkage_hi: 'GS-3 केंद्रीय बैंक स्वायत्तता और वित्तीय स्थिरता।',
    standard_alt_en: 'Vivek Singh Economy (Banking & RBI) + RBI FAQs.',
    standard_alt_hi: 'विवेक सिंह अर्थव्यवस्था + RBI FAQ।',
  }),
  'monetary-policy-committee': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: '2016 RBI Act amendment (6-member MPC, CPI 4% ± 2% flexible inflation targeting, 3-quarter failure norm) is post-NCERT statutory material.',
    why_hi: '6-सदस्यीय MPC व CPI (4% ± 2%) लचीला मुद्रास्फीति लक्ष्य मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 inflation targeting vs growth trade-off.',
    mains_linkage_hi: 'GS-3 मुद्रास्फीति लक्ष्य बनाम आर्थिक वृद्धि संतुलन।',
    standard_alt_en: 'Vivek Singh Economy + RBI Monetary Policy Statements.',
    standard_alt_hi: 'विवेक सिंह + RBI मौद्रिक नीति वक्तव्य।',
  }),
  'monetary-policy-tools': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Operational LAF corridor (SDF, Repo, MSF), OMO, Twist, and CRR/SLR liquidity transmission traps require standard UPSC Economy.',
    why_hi: 'LAF कॉरिडोर (SDF, रेपो, MSF), OMO व CRR/SLR संचरण हेतु मानक अर्थशास्त्र पढ़ें।',
    mains_linkage_en: 'GS-3 monetary policy transmission and liquidity management.',
    mains_linkage_hi: 'GS-3 मौद्रिक नीति संचरण और तरलता प्रबंधन।',
    standard_alt_en: 'Vivek Singh Economy (Monetary Policy) + RBI LAF updates.',
    standard_alt_hi: 'विवेक सिंह (मौद्रिक नीति) + RBI अद्यतन।',
  }),
  nbfc: skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'NBFC regulatory traps (no demand deposits, no cheques, no DICGC insurance, Scale-Based Regulation) are absent from NCERT.',
    why_hi: 'NBFC प्रतिबंध (मांग जमा नहीं, चेक नहीं, DICGC नहीं) NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 shadow banking systemic risk and RBI scale-based oversight.',
    mains_linkage_hi: 'GS-3 शैडो बैंकिंग जोखिम और RBI विनियमन।',
    standard_alt_en: 'Vivek Singh Economy + RBI Scale-Based Regulation brief.',
    standard_alt_hi: 'विवेक सिंह + RBI विनियमन सारांश।',
  }),
  'non-performing-assets': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: '90-day NPA norm, SMA-0/1/2, NARCL (Bad Bank), PCA framework, and Twin Balance Sheet recovery are strictly standard Economy + CA.',
    why_hi: '90-दिन NPA मानदंड, NARCL (बैड बैंक) व PCA ढाँचा NCERT में नहीं है।',
    mains_linkage_en: 'GS-3 bank balance-sheet health and credit-cycle resilience.',
    mains_linkage_hi: 'GS-3 बैंकों की बैलेंस शीट सुदृढ़ता और साख चक्र।',
    standard_alt_en: 'Economic Survey Banking + Vivek Singh Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण बैंकिंग + विवेक सिंह।',
  }),
  'insolvency-bankruptcy-code': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'IBC 2016 (NCLT/DRT, CoC, IBBI, 180/330-day timelines, pre-packs) is a post-2016 statutory code not in NCERT.',
    why_hi: 'IBC 2016 (NCLT, CoC, IBBI) NCERT के बाद का प्रमुख कानून है।',
    mains_linkage_en: 'GS-3 ease of exit, haircut reduction, and corporate governance.',
    mains_linkage_hi: 'GS-3 दिवाला समाधान दक्षता व कॉर्पोरेट गवर्नेंस।',
    standard_alt_en: 'Economic Survey + Vivek Singh Economy (IBC).',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + विवेक सिंह (IBC)।',
  }),
  'basel-norms': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Basel III CRAR, Tier-1/AT-1 bonds, Leverage Ratio, LCR, and NSFR are global prudential banking norms absent from NCERT.',
    why_hi: 'बेसल III (CRAR, AT-1 बॉन्ड, LCR) NCERT में शामिल नहीं हैं।',
    mains_linkage_en: 'GS-3 banking capital buffers and global financial stability.',
    mains_linkage_hi: 'GS-3 बैंकिंग पूंजी बफर व वित्तीय स्थिरता।',
    standard_alt_en: 'Vivek Singh Economy (Basel III) + RBI Financial Stability Report.',
    standard_alt_hi: 'विवेक सिंह (बेसल III) + RBI FSR।',
  }),
  'digital-payments': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'NPCI stack (UPI, RuPay, AePS, IMPS, UPI Lite), MDR, and DPI export are pure Current Affairs + Economy.',
    why_hi: 'NPCI उत्पाद (UPI, RuPay, AePS) और डिजिटल पब्लिक इंफ्रास्ट्रक्चर समसामयिकी के विषय हैं।',
    mains_linkage_en: 'GS-3 Digital Public Infrastructure (DPI) and financial formalisation.',
    mains_linkage_hi: 'GS-3 डिजिटल पब्लिक इंफ्रास्ट्रक्चर और वित्तीय औपचारीकरण।',
    standard_alt_en: 'NPCI product briefs + Economic Survey + Current Affairs.',
    standard_alt_hi: 'NPCI सारांश + आर्थिक सर्वेक्षण + समसामयिकी।',
  }),
  'cbdc-e-rupee': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'RBI’s e-Rupee (Wholesale vs Retail CBDC, sovereign legal tender liability, zero interest) is recent fintech policy outside NCERT.',
    why_hi: 'RBI का e-Rupee (होलसेल/रिटेल CBDC) हालिया फिनटेक पहल है।',
    mains_linkage_en: 'GS-3 sovereign digital money vs private crypto/stablecoins.',
    mains_linkage_hi: 'GS-3 संप्रभु डिजिटल मुद्रा बनाम क्रिप्टो जोखिम।',
    standard_alt_en: 'RBI Concept Note on CBDC + Current Affairs.',
    standard_alt_hi: 'RBI CBDC अवधारणा पत्र + समसामयिकी।',
  }),
  'frbm-act': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'FRBM 2003, NK Singh Committee debt-GDP anchor, and 0.5% escape clause triggers are statutory fiscal rules absent in NCERT.',
    why_hi: 'FRBM अधिनियम, एन.के. सिंह समिति व 0.5% एस्केप क्लॉज मानक स्रोतों में हैं।',
    mains_linkage_en: 'GS-3 medium-term fiscal consolidation and public debt path.',
    mains_linkage_hi: 'GS-3 मध्यम-अवधि राजकोषीय समेकन और लोक ऋण।',
    standard_alt_en: 'Union Budget FRBM Statements + Vivek Singh Fiscal Policy.',
    standard_alt_hi: 'बजट FRBM दस्तावेज़ + विवेक सिंह।',
  }),
  'direct-taxation': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'MAT, Capital Gains, STT, Equalisation Levy, and Cess vs Surcharge non-sharing rules require standard Economy + Budget.',
    why_hi: 'MAT, पूंजीगत लाभ कर व सेस बनाम सरचार्ज नियम NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 tax-to-GDP ratio, progressive taxation, and Centre-State cess debates.',
    mains_linkage_hi: 'GS-3 कर-जीडीपी अनुपात व सेस/सरचार्ज बहस।',
    standard_alt_en: 'Vivek Singh Economy (Taxation) + Union Budget Finance Bill.',
    standard_alt_hi: 'विवेक सिंह (कराधान) + केंद्रीय बजट।',
  }),
  gst: skipTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_POLITY_GOV'],
    why_en: '101st Amendment, GST Council 1/3–2/3 voting, destination-based VAT, and excluded items are post-2017 statutory material.',
    why_hi: '101वाँ संशोधन, जीएसटी परिषद मतदान नियम व बाहर रखी वस्तुएँ सीधे मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-2/GS-3 GST cooperative federalism, rate rationalisation, and compliance.',
    mains_linkage_hi: 'GS-2/GS-3 जीएसटी सहकारी संघवाद व दर युक्तिकरण।',
    standard_alt_en: 'M. Laxmikanth (GST Council) + Vivek Singh Economy.',
    standard_alt_hi: 'लक्ष्मीकांत (जीएसटी परिषद) + विवेक सिंह।',
  }),
  fpi: skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Below-10% passive FPI, P-Notes, ECB norms, and hot-money volatility vs FDI are standard Economy/SEBI topics.',
    why_hi: 'FPI (<10%), पी-नोट्स और ECB नियम मानक अर्थशास्त्र व SEBI स्रोतों में हैं।',
    mains_linkage_en: 'GS-3 capital flow volatility and bond-index inclusion impacts.',
    mains_linkage_hi: 'GS-3 पूंजी प्रवाह अस्थिरता और वैश्विक बॉन्ड सूचकांक।',
    standard_alt_en: 'Vivek Singh Economy (External Sector) + Current Affairs.',
    standard_alt_hi: 'विवेक सिंह + समसामयिकी।',
  }),
  imf: skipTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_IR'],
    why_en: 'SDR 5-currency basket, quota voting, Reserve Tranche Position, and EFF/RAP lending are standard Economy/IR topics.',
    why_hi: 'SDR मुद्रा बास्केट, कोटा प्रणाली व रिजर्व ट्रांश NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2/GS-3 Bretton Woods quota reform and Global South debt distress.',
    mains_linkage_hi: 'GS-2/GS-3 IMF कोटा सुधार और वैश्विक ऋण संकट।',
    standard_alt_en: 'Vivek Singh Economy (International Institutions) + IMF briefs.',
    standard_alt_hi: 'विवेक सिंह (अंतर्राष्ट्रीय संस्थाएँ) + IMF सारांश।',
  }),
  'world-bank': skipTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_IR'],
    why_en: 'Exact 5-arm structure (IBRD, IDA, IFC, MIGA, ICSID — India not member of ICSID) is pure standard Economy/IR.',
    why_hi: 'विश्व बैंक के 5 अंग व ICSID अपवाद मानक अर्थशास्त्र/IR स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-2/GS-3 MDB reform and concessional climate finance.',
    mains_linkage_hi: 'GS-2/GS-3 बहुपक्षीय विकास बैंक सुधार।',
    standard_alt_en: 'Vivek Singh Economy + Current Affairs.',
    standard_alt_hi: 'विवेक सिंह + समसामयिकी।',
  }),
  wto: skipTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_IR'],
    why_en: 'AoA subsidy boxes (Green/Amber/Blue), Bali Peace Clause, TRIPS, Anti-Dumping vs CVD, and Appellate Body deadlock require standard notes.',
    why_hi: 'कृषि सब्सिडी बॉक्स, पीस क्लॉज, ट्रिप्स व एंटी-डंपिंग शुल्क सीधे मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 India’s food security public stockholding vs WTO rules.',
    mains_linkage_hi: 'GS-3 सार्वजनिक खाद्यान्न भंडारण बनाम WTO नियम।',
    standard_alt_en: 'Vivek Singh Economy (WTO) + Ministerial Conference CA.',
    standard_alt_hi: 'विवेक सिंह (WTO) + समसामयिकी।',
  }),
  'trade-agreements': skipTheme({
    mains_papers: ['GS3_ECONOMY', 'GS2_IR'],
    why_en: 'PTA/FTA/Customs Union/CEPA ladder, Rules of Origin, and Inverted Duty Structure are standard Trade Economy.',
    why_hi: 'PTA/FTA/CEPA क्रम, रूल्स ऑफ ओरिजिन व इनवर्टेड ड्यूटी मानक स्रोत से पढ़ें।',
    mains_linkage_en: 'GS-3 India’s new-generation FTAs (UAE, Australia, EFTA, UK/EU).',
    mains_linkage_hi: 'GS-3 भारत के नवीन FTA (UAE, ऑस्ट्रेलिया, EFTA)।',
    standard_alt_en: 'Vivek Singh Economy + Economic Survey Trade chapter.',
    standard_alt_hi: 'विवेक सिंह + आर्थिक सर्वेक्षण व्यापार।',
  }),
  'money-market': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'T-Bills (Centre-only, zero-coupon), CMBs, Call Money, Commercial Paper, and Certificates of Deposit are absent in NCERT.',
    why_hi: 'ट्रेजरी बिल, कॉल मनी, CP और CD मानक वित्तीय बाजार स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 short-term corporate/sovereign liquidity plumbing.',
    mains_linkage_hi: 'GS-3 अल्पकालिक मुद्रा बाजार तरलता।',
    standard_alt_en: 'Vivek Singh Economy (Financial Markets).',
    standard_alt_hi: 'विवेक सिंह (वित्तीय बाजार)।',
  }),
  'government-securities': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Dated G-Secs vs SDLs (States cannot issue T-Bills), inverse Bond Price–Yield relation, and RBI Retail Direct require standard Economy.',
    why_hi: 'G-Secs बनाम SDL और बॉन्ड मूल्य–यील्ड व्युत्क्रम संबंध NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 sovereign borrowing costs and domestic bond market deepening.',
    mains_linkage_hi: 'GS-3 सरकारी उधार लागत और बॉन्ड बाजार का विस्तार।',
    standard_alt_en: 'Vivek Singh Economy (G-Secs) + RBI Retail Direct brief.',
    standard_alt_hi: 'विवेक सिंह (G-Secs) + RBI सारांश।',
  }),
  'bonds-market': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Sovereign Gold Bonds, Masala Bonds, Inflation-Indexed, Green, and Municipal Bonds are purely standard Markets + CA.',
    why_hi: 'सॉवरेन गोल्ड बॉन्ड, मसाला बॉन्ड, ग्रीन बॉन्ड व म्युनिसिपल बॉन्ड मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 innovative financing for green & urban infrastructure.',
    mains_linkage_hi: 'GS-3 हरित व शहरी अवसंरचना हेतु नवाचारी बॉन्ड वित्तपोषण।',
    standard_alt_en: 'Vivek Singh Economy (Financial Markets) + Current Affairs.',
    standard_alt_hi: 'विवेक सिंह + समसामयिकी।',
  }),
  'sebi-stock-market': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'SEBI statutory framework, REITs/InvITs, short-selling, AIFs, and T+0 settlement are outside NCERT.',
    why_hi: 'SEBI शक्तियाँ, REITs/InvITs व शॉर्ट-सेलिंग मानक पूंजी बाजार स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 capital market deepening and retail investor protection.',
    mains_linkage_hi: 'GS-3 पूंजी बाजार विस्तार और खुदरा निवेशक सुरक्षा।',
    standard_alt_en: 'Vivek Singh Economy (Capital Markets) + SEBI CA updates.',
    standard_alt_hi: 'विवेक सिंह (पूंजी बाजार) + SEBI समसामयिकी।',
  }),
  'financial-inclusion': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'PMJDY, MUDRA tiers, PM-SVANidhi, Account Aggregator, and RBI FI-Index are current schemes/architecture.',
    why_hi: 'जन धन, मुद्रा, पीएम-स्वनिधि व अकाउंट एग्रीगेटर सरकारी योजनाएँ व समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 inclusive growth, women’s credit access, and JAM trinity.',
    mains_linkage_hi: 'GS-3 समावेशी विकास व JAM त्रिमूर्ति।',
    standard_alt_en: 'Economic Survey + Government Schemes compendium.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + सरकारी योजना संकलन।',
  }),
  'minimum-support-price': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'CACP vs CCEA roles, 22 crops + FRP sugarcane, and A2 / A2+FL / C2 cost formulas are pure UPSC Agriculture Economy.',
    why_hi: 'CACP/CCEA भूमिका, 22 फसलें + FRP और A2+FL बनाम C2 सूत्र NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 MSP legal guarantee debate, crop diversification, and fiscal cost.',
    mains_linkage_hi: 'GS-3 MSP कानूनी गारंटी बहस व फसल विविधीकरण।',
    standard_alt_en: 'Economic Survey Agriculture + Vivek Singh Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + विवेक सिंह।',
  }),
  'public-distribution-system': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'NFSA 2013 norms, FCI buffer/OMSS, ONORC portability, and Shanta Kumar reforms are policy/scheme topics outside NCERT.',
    why_hi: 'NFSA 2013, FCI बफर स्टॉक, OMSS व ONORC मानक स्रोतों व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 food security, targeted PDS reforms, and buffer stock management.',
    mains_linkage_hi: 'GS-3 खाद्य सुरक्षा व PDS सुधार।',
    standard_alt_en: 'Economic Survey + Shanta Kumar Committee summary.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + शांता कुमार समिति सारांश।',
  }),
  'agricultural-subsidies': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Nutrient-Based Subsidy (P&K) vs Urea MRP, Nano Urea, PM-KISAN, and WTO Amber Box limits are policy/CA heavy.',
    why_hi: 'NBS, यूरिया सब्सिडी, नैनो यूरिया व पीएम-किसान नीतिगत समसामयिकी विषय हैं।',
    mains_linkage_en: 'GS-3 direct vs indirect farm subsidies and balanced NPK soil health.',
    mains_linkage_hi: 'GS-3 प्रत्यक्ष बनाम अप्रत्यक्ष कृषि सब्सिडी और मृदा स्वास्थ्य।',
    standard_alt_en: 'Economic Survey + Vivek Singh Agriculture Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण + विवेक सिंह।',
  }),
  'ppp-models': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'BOT-Toll, BOT-Annuity, EPC, HAM (40:60), VGF, and PM Gati Shakti are modern infrastructure finance models absent in NCERT.',
    why_hi: 'BOT, EPC, HAM मॉडल व पीएम गति शक्ति आधुनिक अवसंरचना मॉडल हैं।',
    mains_linkage_en: 'GS-3 Investment Models, Kelkar PPP reforms, and National Monetisation Pipeline.',
    mains_linkage_hi: 'GS-3 निवेश मॉडल, केलकर समिति सुधार और अवसंरचना वित्तपोषण।',
    standard_alt_en: 'Economic Survey Infrastructure + Vivek Singh Economy.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण अवसंरचना + विवेक सिंह।',
  }),
  'msme-sector': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: 'Revised composite investment-turnover limits, Udyam, TReDS, and CGTMSE are current policy frameworks.',
    why_hi: 'संशोधित निवेश-टर्नओवर सीमा, उद्यम, TReDS व CGTMSE वर्तमान नीतिगत विषय हैं।',
    mains_linkage_en: 'GS-3 MSME formalisation, delayed payments, and export competitiveness.',
    mains_linkage_hi: 'GS-3 MSME औपचारीकरण, ऋण पहुँच और निर्यात।',
    standard_alt_en: 'Economic Survey Industry + Ministry of MSME CA updates.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण उद्योग + MSME समसामयिकी।',
  }),
  'core-industries-iip': skipTheme({
    mains_papers: ['GS3_ECONOMY'],
    why_en: '8 Core Industries (40.27% of IIP, Refinery Products highest, Fertilizers lowest) and PLI schemes are standard Economy + MoSPI facts.',
    why_hi: '8 कोर उद्योग भारांश क्रम व PLI योजनाएँ मानक अर्थशास्त्र व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 manufacturing share in GDP and PLI outcomes.',
    mains_linkage_hi: 'GS-3 विनिर्माण वृद्धि व PLI प्रभाव।',
    standard_alt_en: 'Vivek Singh Economy + DPIIT 8 Core Industries index.',
    standard_alt_hi: 'विवेक सिंह + DPIIT कोर उद्योग सूचकांक।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 3: ENVIRONMENT & ECOLOGY (39 themes — 8 MUST, 4 SELECTIVE, 27 SKIP)
  // --------------------------------------------------------------------------
  'food-webs-pyramids': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Ecosystem', 'Lindeman 10% energy law, always-upright energy pyramid, inverted aquatic biomass pyramid, detritus vs grazing chains.', '10% ऊर्जा नियम, सदैव सीधा ऊर्जा पिरामिड, जलीय उल्टा जैवभार पिरामिड और खाद्य शृंखलाएँ।'),
      ref('sci-6-10-selective', 'Class 10: Our Environment', 'Trophic levels and biological magnification basics.', 'पोषी स्तर और जैव-आवर्धन की बुनियादी समझ।', { isBeginnerOptional: true }),
    ],
    why_en: 'UPSC Prelims directly lifts upright vs inverted pyramid and detritus food-chain statements from Class 12 Biology Ch. 12.',
    why_hi: 'सीधा बनाम उल्टा पिरामिड और अपरद खाद्य शृंखला के कथन सीधे कक्षा 12 जीव विज्ञान से आते हैं।',
    mains_linkage_en: 'GS-3 trophic cascades and ecosystem resilience.',
    mains_linkage_hi: 'GS-3 पारिस्थितिक तंत्र स्थिरता व खाद्य जाल संतुलन।',
    standard_alt_en: 'PMF IAS / Shankar IAS Environment (Ecology Basics).',
    standard_alt_hi: 'PMF IAS / दृष्टि पर्यावरण (पारिस्थितिकी आधार)।',
  }),
  'ecosystem-concepts': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Organisms and Populations; Ecosystem', 'Ecological niche, biotic interactions (mutualism/commensalism/amensalism), GPP vs NPP, decomposition, and succession.', 'पारिस्थितिक निकेत, जैविक अंतःक्रियाएँ (सहोपकारिता/असहभोजिता), GPP/NPP और अनुक्रमण।'),
    ],
    why_en: 'Exact textbook definitions of biotic interactions, decomposition factors, and ecological niche are tested verbatim in Prelims.',
    why_hi: 'जैविक अंतःक्रियाओं, अपघटन कारकों और निकेत की सटीक परिभाषाएँ प्रीलिम्स में सीधे पूछी जाती हैं।',
    mains_linkage_en: 'GS-3 ecosystem services valuation and habitat restoration.',
    mains_linkage_hi: 'GS-3 पारिस्थितिकी तंत्र सेवाएँ एवं आवास पुनर्स्थापन।',
    standard_alt_en: 'PMF IAS / Shankar IAS Environment (Functions of Ecosystem).',
    standard_alt_hi: 'PMF IAS / शंकर पर्यावरण।',
  }),
  'biogeochemical-cycles': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Ecosystem', 'Gaseous (Carbon) vs Sedimentary (Phosphorus) nutrient cycling reservoirs and human disruption.', 'गैसीय (कार्बन) बनाम अवसादी (फॉस्फोरस) पोषक चक्र।'),
      ref('sci-6-10-selective', 'Class 9: Natural Resources (Pre-2023 PDF)', 'Nitrogen fixation, nitrification, denitrification, and carbon-oxygen balance.', 'नाइट्रोजन स्थिरीकरण, नाइट्रीकरण व कार्बन चक्र।', { isPre2023Dropped: true }),
    ],
    why_en: 'Carbon/Nitrogen/Phosphorus cycle differences and nitrogen-fixing plants are recurring NCERT-backed Prelims questions.',
    why_hi: 'कार्बन, नाइट्रोजन और फॉस्फोरस चक्र के अंतर NCERT-आधारित प्रीलिम्स प्रश्न हैं।',
    mains_linkage_en: 'GS-3 nitrogen pollution, soil carbon sequestration, and eutrophication.',
    mains_linkage_hi: 'GS-3 नाइट्रोजन प्रदूषण, मृदा कार्बन संचयन व सुपोषण।',
    standard_alt_en: 'PMF IAS Environment (Nutrient Cycling).',
    standard_alt_hi: 'PMF IAS पर्यावरण (पोषक चक्र)।',
  }),
  'coral-reefs': mustTheme({
    mains_papers: ['GS3_ENV_DM', 'GS1_GEOGRAPHY'],
    books: [
      ref('bio-12-ecology', 'Biodiversity and Conservation', 'Marine biodiversity hotspots, mutualistic symbiosis, and habitat loss.', 'समुद्री जैव विविधता, सहजीवन और आवास क्षरण।'),
      ref('geo-11-physical', 'Water (Oceans); Biodiversity and Conservation', 'Ocean temperature/salinity controls governing reef growth and bleaching.', 'प्रवाल वृद्धि व विरंजन को नियंत्रित करने वाले समुद्री तापमान-लवणता कारक।'),
    ],
    why_en: 'Combines physical oceanography thresholds (temp, salinity, clear shallow water) with ecology for Prelims & GS-1/GS-3.',
    why_hi: 'समुद्री तापमान-लवणता सीमाओं और पारिस्थितिकी का संगम प्रीलिम्स व GS-1/GS-3 दोनों में पूछा जाता है।',
    mains_linkage_en: 'GS-1/GS-3 marine heatwaves, coral bleaching, and India’s 4 reef ecosystems.',
    mains_linkage_hi: 'GS-1/GS-3 समुद्री ऊष्मा तरंगें और प्रवाल विरंजन।',
    standard_alt_en: 'PMF IAS Environment (Coral Reefs) + SahiTick Atlas.',
    standard_alt_hi: 'PMF IAS पर्यावरण (प्रवाल भित्तियाँ) + SahiTick एटलस।',
  }),
  mangroves: mustTheme({
    mains_papers: ['GS3_ENV_DM', 'GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Natural Vegetation', 'Littoral & swamp forests, Sundarbans, and coastal delta distribution.', 'तटीय व दलदली वन, सुंदरबन और डेल्टाई वितरण।'),
      ref('bio-12-ecology', 'Biodiversity and Conservation', 'Coastal ecosystem resilience and halophytic adaptation concepts.', 'तटीय पारिस्थितिकी तंत्र व लवणोद्भिद अनुकूलन।'),
    ],
    why_en: 'Class 11 India Physical Environment anchors India’s mangrove belts; pair with ISFR cover order & MISHTI scheme.',
    why_hi: 'कक्षा 11 भारतीय भूगोल मैंग्रोव क्षेत्रों की नींव रखता है; ISFR आवरण क्रम व MISHTI जोड़ें।',
    mains_linkage_en: 'GS-1/GS-3 coastal cyclone shields, blue carbon, and MISHTI initiative.',
    mains_linkage_hi: 'GS-1/GS-3 तटीय चक्रवात सुरक्षा, ब्लू कार्बन और मिष्टी पहल।',
    standard_alt_en: 'ISFR latest report + PMF IAS Environment (Mangroves).',
    standard_alt_hi: 'नवीनतम ISFR रिपोर्ट + PMF IAS पर्यावरण।',
  }),
  'air-pollution': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Environmental Issues (Old Ch. 16 — Pre-2023 PDF)', 'Electrostatic precipitators, scrubbers, catalytic converters, CNG, photochemical smog, and ozone depletion.', 'इलेक्ट्रोस्टैटिक प्रेसिपिटेटर, स्क्रबर, कैटेलिटिक कन्वर्टर, स्मॉग व ओजोन क्षरण।', { isPre2023Dropped: true }),
      ref('geo-12-india-people', 'Geographical Perspective on Selected Issues and Problems', 'Urban air pollution and industrial emissions overview.', 'शहरी वायु प्रदूषण और औद्योगिक उत्सर्जन।'),
    ],
    why_en: 'Old Ch. 16 (deleted in 2023–26 rationalised Biology) directly explains control devices & smog chemistry tested in Prelims.',
    why_hi: 'हटाया गया पुराना अध्याय 16 (पूर्व-2023 PDF) प्रदूषण नियंत्रण उपकरणों व स्मॉग की सटीक व्याख्या देता है।',
    mains_linkage_en: 'GS-3 NCAP, stubble burning, FGD, and urban airshed management.',
    mains_linkage_hi: 'GS-3 NCAP, पराली दहन और शहरी वायु प्रबंधन।',
    standard_alt_en: 'PMF IAS Environment (Air Pollution) + CPCB AQI/GRAP updates.',
    standard_alt_hi: 'PMF IAS पर्यावरण + CPCB AQI/GRAP अद्यतन।',
  }),
  'water-pollution': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Environmental Issues (Old Ch. 16 — Pre-2023 PDF)', 'BOD, Dissolved Oxygen sag curve, algal blooms, cultural eutrophication, and biomagnification (DDT/Mercury).', 'BOD, घुलित ऑक्सीजन वक्र, शैवाल प्रस्फुटन, सुपोषण और जैव-आवर्धन।', { isPre2023Dropped: true }),
      ref('geo-12-india-people', 'Water Resources; Geographical Perspective on Selected Issues', 'River basin pollution and groundwater stress in India.', 'भारत में नदी प्रदूषण और भूजल संकट।'),
    ],
    why_en: 'The BOD vs Dissolved Oxygen curve and biomagnification diagram in Pre-2023 Biology Ch. 16 are classic UPSC Prelims staples.',
    why_hi: 'पूर्व-2023 जीव विज्ञान अध्याय 16 का BOD बनाम DO वक्र व जैव-आवर्धन प्रीलिम्स के क्लासिक प्रश्न हैं।',
    mains_linkage_en: 'GS-3 Namami Gange, groundwater Arsenic/Fluoride contamination, and sewage treatment.',
    mains_linkage_hi: 'GS-3 नमामि गंगे, भूजल आर्सेनिक/फ्लोराइड संदूषण और अपशिष्ट जल शोधन।',
    standard_alt_en: 'PMF IAS Environment (Water Pollution) + CGWB reports.',
    standard_alt_hi: 'PMF IAS पर्यावरण (जल प्रदूषण) + CGWB रिपोर्ट।',
  }),
  'soil-pollution': mustTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Environmental Issues (Old Ch. 16 — Pre-2023 PDF)', 'Agro-chemicals, solid waste, e-waste basics, and organic soil restoration.', 'कृषि-रसायन, ठोस अपशिष्ट और जैविक मृदा पुनर्स्थापन।', { isPre2023Dropped: true }),
      ref('geo-12-india-people', 'Geographical Perspective on Selected Issues and Problems', 'Land degradation, salinisation, and waste disposal in India.', 'भूमि निम्नीकरण, लवणीकरण और अपशिष्ट प्रबंधन।'),
    ],
    why_en: 'Covers foundational agro-chemical & land degradation concepts; pair with Bioremediation and Fly Ash uses from standard Environment.',
    why_hi: 'कृषि-रसायन व भूमि निम्नीकरण का आधार; बायोरेमेडिएशन व फ्लाई ऐश हेतु मानक स्रोत जोड़ें।',
    mains_linkage_en: 'GS-3 desertification neutrality (UNCCD), bioremediation, and soil health.',
    mains_linkage_hi: 'GS-3 मरुस्थलीकरण रोकथाम, जैव-उपचार और मृदा स्वास्थ्य।',
    standard_alt_en: 'PMF IAS Environment (Bioremediation & Land Degradation).',
    standard_alt_hi: 'PMF IAS पर्यावरण (बायोरेमेडिएशन व मृदा प्रदूषण)।',
  }),
  'biosphere-reserves': selectiveTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Biodiversity and Conservation', 'In-situ vs Ex-situ conservation and Biodiversity Hotspot criteria.', 'इन-सीटू बनाम एक्स-सीटू संरक्षण और जैव विविधता हॉटस्पॉट।'),
      ref('geo-11-india', 'Natural Vegetation', 'India’s Biosphere Reserves overview and Nilgiri/Nanda Devi/Sundarbans profiles.', 'भारत के बायोस्फीयर रिज़र्व का परिचय।'),
    ],
    why_en: 'NCERT introduces In-situ concepts and major BRs; exact 18 BRs / 12 UNESCO WNBR mapping requires SahiTick Atlas + PMF IAS.',
    why_hi: 'इन-सीटू संरक्षण का आधार NCERT में है; 18 BR व 12 UNESCO स्थलों हेतु एटलस व PMF IAS पढ़ें।',
    mains_linkage_en: 'GS-3 landscape-scale conservation balancing people and wildlife.',
    mains_linkage_hi: 'GS-3 जन-समुदाय और वन्यजीव संरक्षण का संतुलित मॉडल।',
    standard_alt_en: 'PMF IAS Environment + SahiTick Interactive Atlas.',
    standard_alt_hi: 'PMF IAS पर्यावरण + SahiTick एटलस।',
  }),
  'invasive-alien-species': selectiveTheme({
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('bio-12-ecology', 'Biodiversity and Conservation', 'Evil Quartet — Alien Species Invasions (Nile Perch, Lantana, Parthenium, Eichhornia, Clarias gariepinus).', 'विदेशी प्रजातियों का आक्रमण (लैंटाना, पार्थेनियम, जलकुंभी, अफ्रीकी कैटफ़िश)।'),
    ],
    why_en: 'Class 12 Biology names the exact classic invasive examples UPSC loves; supplement Senna spectabilis & recent CA species.',
    why_hi: 'कक्षा 12 जीव विज्ञान में क्लासिक आक्रामक प्रजातियाँ दी हैं; हालिया समसामयिक प्रजातियाँ जोड़ें।',
    mains_linkage_en: 'GS-3 biodiversity loss and invasive management in Tiger Reserves.',
    mains_linkage_hi: 'GS-3 जैव विविधता हानि व बाघ अभयारण्यों में आक्रामक प्रजाति नियंत्रण।',
    standard_alt_en: 'PMF IAS Environment + Current Affairs Species in News.',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),
  'solar-wind-energy': selectiveTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    books: [
      ref('geo-12-india-people', 'Mineral and Energy Resources', 'Non-conventional energy potential across Indian regions (solar, wind, geothermal, tidal).', 'भारत में गैर-पारंपरिक ऊर्जा (सौर, पवन, भूतापीय, ज्वारीय) की क्षेत्रीय संभावनाएँ।'),
      ref('geo-10-india', 'Minerals and Energy Resources', 'Beginner overview of renewable energy belts.', 'नवीकरणीय ऊर्जा क्षेत्रों का संक्षिप्त परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Gives spatial potential across India; ISA, Offshore Wind, Pumped Hydro, and 500 GW 2030 targets come from CA.',
    why_hi: 'क्षेत्रीय संभावनाओं की समझ; ISA, अपतटीय पवन व 500 GW लक्ष्य समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 energy transition, grid storage, and Panchamrit targets.',
    mains_linkage_hi: 'GS-3 ऊर्जा संक्रमण, ग्रिड भंडारण और पंचामृत लक्ष्य।',
    standard_alt_en: 'MNRE annual highlights + Economic Survey Climate & Energy.',
    standard_alt_hi: 'MNRE अद्यतन + आर्थिक सर्वेक्षण।',
  }),
  'sustainable-agriculture': selectiveTheme({
    mains_papers: ['GS3_ECONOMY', 'GS3_ENV_DM'],
    books: [
      ref('econ-11-ied', 'Environment and Sustainable Development; Rural Development', 'Organic farming, integrated pest management, and sustainable livelihoods.', 'जैविक खेती, एकीकृत कीट प्रबंधन और सतत विकास।'),
      ref('geo-10-india', 'Agriculture', 'Cropping systems and resource conservation basics.', 'फसल प्रणाली व संसाधन संरक्षण का आधार।', { isBeginnerOptional: true }),
    ],
    why_en: 'Sets organic/sustainable rationale; Zero-Tillage, DSR, SRI, Fertigation, and Biochar come from PYQs + Current Affairs.',
    why_hi: 'जैविक खेती की पृष्ठभूमि; जीरो-टिलेज, DSR, SRI व बायोचार समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 climate-resilient agriculture, Natural Farming, and water-use efficiency.',
    mains_linkage_hi: 'GS-3 जलवायु-अनुकूल कृषि और प्राकृतिक खेती।',
    standard_alt_en: 'PMF IAS Environment + Economic Survey Agriculture.',
    standard_alt_hi: 'PMF IAS पर्यावरण + आर्थिक सर्वेक्षण कृषि।',
  }),
  'national-parks': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'WPA 1972 legal distinction, NBWL boundary rule, and 106+ NP map locations/rivers/species are outside NCERT.',
    why_hi: 'WPA 1972 कानूनी नियम और 106+ राष्ट्रीय उद्यानों की मानचित्र लोकेशन NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 protected area governance and human-wildlife coexistence.',
    mains_linkage_hi: 'GS-3 संरक्षित क्षेत्र प्रबंधन व मानव-वन्यजीव सह-अस्तित्व।',
    standard_alt_en: 'SahiTick Interactive Atlas (Environment) + PMF IAS Environment.',
    standard_alt_hi: 'SahiTick एटलस (पर्यावरण) + PMF IAS पर्यावरण।',
  }),
  'wildlife-sanctuaries': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'WLS vs NP legal comparison under WPA 1972 and specific sanctuaries in news require standard Environment + Atlas.',
    why_hi: 'अभयारण्य बनाम राष्ट्रीय उद्यान के विधिक अंतर व चर्चा में अभयारण्य मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 community rights and buffer-zone conservation.',
    mains_linkage_hi: 'GS-3 सामुदायिक अधिकार व बफ़र क्षेत्र संरक्षण।',
    standard_alt_en: 'SahiTick Atlas + PMF IAS Environment (Protected Area Network).',
    standard_alt_hi: 'SahiTick एटलस + PMF IAS पर्यावरण।',
  }),
  'tiger-reserves': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Statutory NTCA (2006 amendment), Critical Tiger Habitat, M-STrIPES, and 55+ Tiger Reserve locations are not in NCERT.',
    why_hi: 'NTCA, क्रिटिकल टाइगर हैबिटेट और 55+ टाइगर रिज़र्व मानचित्र हेतु मानक स्रोत व एटलस पढ़ें।',
    mains_linkage_en: 'GS-3 Project Tiger success, corridors, and carrying capacity.',
    mains_linkage_hi: 'GS-3 प्रोजेक्ट टाइगर, वन्यजीव गलियारे और संरक्षण।',
    standard_alt_en: 'SahiTick Atlas (Tiger Reserves layer) + NTCA / PMF IAS.',
    standard_alt_hi: 'SahiTick एटलस (टाइगर रिज़र्व) + PMF IAS।',
  }),
  'elephant-reserves': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Project Elephant, MIKE sites, 150 Elephant Corridors, and Asian Elephant biology traps are strictly standard Environment + CA.',
    why_hi: 'प्रोजेक्ट एलीफेंट, MIKE स्थल और हाथी गलियारे NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-3 human-elephant conflict mitigation and linear infrastructure.',
    mains_linkage_hi: 'GS-3 मानव-हाथी संघर्ष निवारण और गलियारा संरक्षण।',
    standard_alt_en: 'PMF IAS Environment + MoEFCC Elephant Corridor report.',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),
  'ramsar-wetlands': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Ramsar 1971 criteria, Montreux Record (Keoladeo & Loktak), Wetland Rules 2017, and 85+ Indian Ramsar sites require Atlas + CA.',
    why_hi: 'रामसर मानदंड, मॉन्ट्रेक्स रिकॉर्ड व नए भारतीय रामसर स्थल एटलस और समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 urban wetland conservation and Ramsar wise-use framework.',
    mains_linkage_hi: 'GS-3 आर्द्रभूमि संरक्षण व शहरी बाढ़ शमन।',
    standard_alt_en: 'SahiTick Atlas (Ramsar Wetlands) + PMF IAS + Current Affairs.',
    standard_alt_hi: 'SahiTick एटलस (रामसर स्थल) + PMF IAS + समसामयिकी।',
  }),
  'wildlife-protection-act': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'WPA 1972 + 2022 Amendment (4 rationalised schedules, CITES Schedule IV, vermin notification) is pure statutory law outside NCERT.',
    why_hi: 'WPA 1972 व 2022 संशोधन (4 अनुसूचियाँ, CITES) सीधे मानक पर्यावरण पुस्तक से पढ़ें।',
    mains_linkage_en: 'GS-3 wildlife law enforcement and invasive/vermin regulation.',
    mains_linkage_hi: 'GS-3 वन्यजीव कानून प्रवर्तन व संशोधन प्रभाव।',
    standard_alt_en: 'PMF IAS Environment (Environmental Legislation) + Bare Amendment brief.',
    standard_alt_hi: 'PMF IAS पर्यावरण (पर्यावरण कानून)।',
  }),
  'forest-rights-act': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_POLITY_GOV'],
    why_en: 'FRA 2006 (Gram Sabha authority, CFR/IFR, OTFD 75-year rule, Bamboo MFP) is statutory tribal/forest governance outside NCERT.',
    why_hi: 'वन अधिकार अधिनियम 2006 (ग्राम सभा भूमिका, OTFD 75-वर्ष नियम) NCERT में नहीं है।',
    mains_linkage_en: 'GS-2/GS-3 tribal forest governance and community conservation.',
    mains_linkage_hi: 'GS-2/GS-3 जनजातीय वन अधिकार व सामुदायिक संरक्षण।',
    standard_alt_en: 'PMF IAS Environment + Ministry of Tribal Affairs FRA brief.',
    standard_alt_hi: 'PMF IAS पर्यावरण + FRA सारांश।',
  }),
  'forest-conservation-act': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'FCA 1980, Van Sanrakshan Evam Samvardhan 2023 Amendment, 100 km border clause, and Godavarman verdict are pure statutory + CA.',
    why_hi: 'वन संरक्षण अधिनियम 1980, 2023 संशोधन व गोदावर्मन निर्णय मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 forest diversion, compensatory afforestation, and strategic infrastructure.',
    mains_linkage_hi: 'GS-3 वन भूमि रूपांतरण, प्रतिपूरक वनीकरण और विकास संतुलन।',
    standard_alt_en: 'PMF IAS Environment + 2023 FCA Amendment CA notes.',
    standard_alt_hi: 'PMF IAS पर्यावरण + 2023 संशोधन समसामयिकी।',
  }),
  'environmental-statutory-bodies': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_POLITY_GOV'],
    why_en: 'NGT (7 scheduled acts excluding WPA/IFA!), NBWL, CPCB, CAMPA, and NBA are statutory bodies not detailed in NCERT.',
    why_hi: 'NGT (WPA/IFA अपवाद!), NBWL, CPCB, CAMPA व NBA NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2/GS-3 environmental governance, NGT efficacy, and CAMPA funds.',
    mains_linkage_hi: 'GS-2/GS-3 पर्यावरण संस्थान, NGT भूमिका और CAMPA।',
    standard_alt_en: 'PMF IAS Environment (Organisations & Bodies).',
    standard_alt_hi: 'PMF IAS पर्यावरण (पर्यावरण निकाय)।',
  }),
  'endangered-fauna': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'IUCN Red List status, endemic habitats, and behavioural quirks of species in news are 100% Current Affairs + Environment notes.',
    why_hi: 'IUCN स्थिति, आवास व प्रजातियों के व्यवहार हेतु समसामयिकी व मानक पर्यावरण नोट्स पढ़ें।',
    mains_linkage_en: 'GS-3 flagship species recovery (Project Cheetah, GIB, Dolphin).',
    mains_linkage_hi: 'GS-3 संकटग्रस्त प्रजाति पुनर्वास कार्यक्रम।',
    standard_alt_en: 'PMF IAS Species Notes + SahiTick Atlas + Current Affairs.',
    standard_alt_hi: 'PMF IAS प्रजाति नोट्स + SahiTick एटलस + समसामयिकी।',
  }),
  'endemic-flora': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Specific plant traits (Red Sanders, Himalayan Yew, carnivorous/parasitic flora, Schedule III plants) are tested via Environment + CA.',
    why_hi: 'लाल चंदन, हिमालयी यू, कीटभक्षी पौधे व अनुसूची III वनस्पतियाँ मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 agrobiodiversity, medicinal plants, and biopiracy protection.',
    mains_linkage_hi: 'GS-3 औषधीय वनस्पति संरक्षण व जैव-विविधता।',
    standard_alt_en: 'PMF IAS Environment + BSI / Current Affairs.',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),
  'unfccc-cop': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_IR'],
    why_en: 'UNFCCC COP decisions (CBDR-RC, Loss & Damage Fund, NCQG climate finance) are dynamic treaty diplomacy outside NCERT.',
    why_hi: 'UNFCCC COP निर्णय, लॉस एंड डैमेज फंड व जलवायु वित्त समसामयिक संधि विषय हैं।',
    mains_linkage_en: 'GS-3 climate justice, finance gap, and Global South negotiations.',
    mains_linkage_hi: 'GS-3 जलवायु न्याय, जलवायु वित्त व COP वार्ताएँ।',
    standard_alt_en: 'PMF IAS Environment (Climate Conventions) + Latest COP CA.',
    standard_alt_hi: 'PMF IAS पर्यावरण + नवीनतम COP समसामयिकी।',
  }),
  'paris-agreement': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_IR'],
    why_en: 'NDCs, Global Stocktake, Article 6, and India’s Panchamrit (Net-Zero 2070) are post-2015 treaty commitments outside NCERT.',
    why_hi: 'NDC, ग्लोबल स्टॉकटेक और भारत का पंचामृत मानक स्रोतों व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 India’s Net-Zero 2070 roadmap and NDC tracking.',
    mains_linkage_hi: 'GS-3 भारत का नेट-जीरो 2070 रोडमैप।',
    standard_alt_en: 'PMF IAS Environment + Economic Survey Climate chapter.',
    standard_alt_hi: 'PMF IAS पर्यावरण + आर्थिक सर्वेक्षण।',
  }),
  'carbon-markets': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'Paris Art. 6.2/6.4, India’s CCTS, EU CBAM, Green Credit Programme, and CCUS are cutting-edge climate economics.',
    why_hi: 'पेरिस अनुच्छेद 6, CCTS, EU CBAM व ग्रीन क्रेडिट आधुनिक जलवायु-अर्थशास्त्र विषय हैं।',
    mains_linkage_en: 'GS-3 domestic carbon pricing and CBAM export competitiveness.',
    mains_linkage_hi: 'GS-3 घरेलू कार्बन बाजार और EU CBAM का प्रभाव।',
    standard_alt_en: 'PMF IAS Environment + Current Affairs (BEE/MoEFCC).',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),
  'cbd-treaty': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Cartagena Protocol, Nagoya Protocol (ABS), and Kunming-Montreal 30x30 framework are international treaty regimes not in NCERT.',
    why_hi: 'कार्टाजेना, नागोया प्रोटोकॉल व कुनमिंग-मॉन्ट्रियल 30x30 ढाँचा मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 Biodiversity Act 2023 alignment and 30x30 conservation.',
    mains_linkage_hi: 'GS-3 जैव विविधता अधिनियम व 30x30 लक्ष्य।',
    standard_alt_en: 'PMF IAS Environment (International Conventions).',
    standard_alt_hi: 'PMF IAS पर्यावरण (अंतर्राष्ट्रीय अभिसमय)।',
  }),
  cites: skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Legally binding Appendices I–III and CITES vs TRAFFIC (NGO) distinction are purely standard Environment notes.',
    why_hi: 'CITES परिशिष्ट I–III व TRAFFIC अंतर मानक पर्यावरण पुस्तक में हैं।',
    mains_linkage_en: 'GS-3 curbing illegal wildlife trafficking and WPA Schedule IV.',
    mains_linkage_hi: 'GS-3 अवैध वन्यजीव व्यापार नियंत्रण।',
    standard_alt_en: 'PMF IAS Environment (CITES & TRAFFIC).',
    standard_alt_hi: 'PMF IAS पर्यावरण (CITES व TRAFFIC)।',
  }),
  'cms-bonn': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Bonn Convention Appendix I/II, Central Asian Flyway, and migratory species listings are treaty/CA topics.',
    why_hi: 'बॉन अभिसमय (CMS) व मध्य एशियाई फ्लाईवे मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 transboundary migratory habitat conservation.',
    mains_linkage_hi: 'GS-3 प्रवासी प्रजातियों का सीमा-पार संरक्षण।',
    standard_alt_en: 'PMF IAS Environment + CMS COP CA updates.',
    standard_alt_hi: 'PMF IAS पर्यावरण + CMS समसामयिकी।',
  }),
  'basel-convention': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Transboundary hazardous/plastic/e-waste movement treaty rules are strictly standard Environment conventions.',
    why_hi: 'बेसल अभिसमय (खतरनाक/प्लास्टिक अपशिष्ट) मानक पर्यावरण स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 global waste trade equity and circular recycling.',
    mains_linkage_hi: 'GS-3 खतरनाक अपशिष्ट व्यापार नियंत्रण।',
    standard_alt_en: 'PMF IAS Environment (Hazardous Waste Conventions).',
    standard_alt_hi: 'PMF IAS पर्यावरण (अपशिष्ट संधियाँ)।',
  }),
  'stockholm-convention': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'POPs elimination lists (Dirty Dozen, PFAS, PCBs) and Rotterdam PIC pairing are standard Environment notes.',
    why_hi: 'स्टॉकहोम (POPs) व रॉटरडैम PIC संधियाँ मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 persistent chemical toxicity and agricultural alternatives.',
    mains_linkage_hi: 'GS-3 दीर्घस्थायी कार्बनिक प्रदूषक नियंत्रण।',
    standard_alt_en: 'PMF IAS Environment (Stockholm & Rotterdam Conventions).',
    standard_alt_hi: 'PMF IAS पर्यावरण (स्टॉकहोम व रॉटरडैम)।',
  }),
  'minamata-convention': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Legally binding global Mercury phase-down treaty specifics are absent from NCERT.',
    why_hi: 'पारा उत्सर्जन पर मिनामाता संधि सीधे मानक पर्यावरण स्रोत से पढ़ें।',
    mains_linkage_en: 'GS-3 heavy-metal health hazards and artisanal mining regulation.',
    mains_linkage_hi: 'GS-3 पारा विषाक्तता व औद्योगिक सुरक्षा।',
    standard_alt_en: 'PMF IAS Environment (Minamata Convention).',
    standard_alt_hi: 'PMF IAS पर्यावरण (मिनामाता अभिसमय)।',
  }),
  'montreal-protocol': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Vienna Convention, Montreal CFC/HCFC phase-out, and Kigali Amendment HFCs (high GWP, zero ODP) require standard Environment notes.',
    why_hi: 'वियना, मॉन्ट्रियल व किगाली संशोधन (HFCs) की बारीकियाँ मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 India Cooling Action Plan and HFC phase-down.',
    mains_linkage_hi: 'GS-3 भारत शीतलन कार्य योजना व HFC कटौती।',
    standard_alt_en: 'PMF IAS Environment (Ozone Depletion & Kigali Amendment).',
    standard_alt_hi: 'PMF IAS पर्यावरण (ओजोन व किगाली संशोधन)।',
  }),
  'e-waste-rules': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'EPR framework, E-Waste Management Rules 2022 (including Solar PV panels), and urban mining are recent regulatory rules.',
    why_hi: 'EPR व ई-कचरा नियम 2022 (सोलर पैनल सहित) नवीनतम नियामक विषय हैं।',
    mains_linkage_en: 'GS-3 circular e-waste recycling and informal sector safety.',
    mains_linkage_hi: 'GS-3 ई-कचरा पुनर्चक्रण व असंगठित क्षेत्र सुरक्षा।',
    standard_alt_en: 'PMF IAS Environment + CPCB E-Waste Rules 2022 brief.',
    standard_alt_hi: 'PMF IAS पर्यावरण + ई-कचरा नियम 2022।',
  }),
  'plastic-waste-rules': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'SUP ban, 120-micron norm, EPR plastic categories, and UN Global Plastics Treaty are pure regulatory CA.',
    why_hi: 'सिंगल-यूज़ प्लास्टिक प्रतिबंध व वैश्विक प्लास्टिक संधि समसामयिक विषय हैं।',
    mains_linkage_en: 'GS-3 marine microplastics and circular packaging.',
    mains_linkage_hi: 'GS-3 प्लास्टिक प्रदूषण नियंत्रण व विकल्प।',
    standard_alt_en: 'PMF IAS Environment + Current Affairs.',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),
  'eia-process': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'EIA Notification under EPA 1986, 4 stages (Screening/Scoping/Public Hearing/Appraisal), and Category A/B clearances are statutory rules.',
    why_hi: 'EPA 1986 के तहत EIA के 4 चरण व श्रेणी A/B स्वीकृति मानक स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-3 balancing rapid infrastructure with rigorous EIA scrutiny.',
    mains_linkage_hi: 'GS-3 अवसंरचना विकास बनाम कठोर EIA प्रक्रिया।',
    standard_alt_en: 'PMF IAS Environment (EIA chapter).',
    standard_alt_hi: 'PMF IAS पर्यावरण (EIA अध्याय)।',
  }),
  'green-hydrogen': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'Hydrogen color spectrum, electrolysis, and National Green Hydrogen Mission (SIGHT) are modern clean-energy CA.',
    why_hi: 'हाइड्रोजन रंग कोड व राष्ट्रीय ग्रीन हाइड्रोजन मिशन नवीनतम समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 decarbonising steel, fertilisers, and heavy mobility.',
    mains_linkage_hi: 'GS-3 इस्पात, उर्वरक व भारी परिवहन का विकार्बनीकरण।',
    standard_alt_en: 'MNRE National Green Hydrogen Mission brief + Current Affairs.',
    standard_alt_hi: 'राष्ट्रीय ग्रीन हाइड्रोजन मिशन सारांश + समसामयिकी।',
  }),
  biofuels: skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: '1G–4G biofuels, E20 blending target, SAF, and Global Biofuels Alliance are current energy policy topics.',
    why_hi: '1G–4G जैव ईंधन, E20 लक्ष्य व वैश्विक जैव ईंधन गठबंधन समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 food-vs-fuel trade-off and ethanol water footprint.',
    mains_linkage_hi: 'GS-3 खाद्य बनाम ईंधन संतुलन और इथेनॉल नीति।',
    standard_alt_en: 'National Biofuels Policy updates + Current Affairs.',
    standard_alt_hi: 'राष्ट्रीय जैव ईंधन नीति + समसामयिकी।',
  }),
  'environment-general-misc': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Eco-Sensitive Zones (EPA 1986 trap!), Blue Flag beaches, and global environmental indices require standard notes + CA.',
    why_hi: 'ESZ (EPA 1986), ब्लू फ्लैग तट व पर्यावरण सूचकांक मानक स्रोतों व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 coastal zone regulation and environmental governance.',
    mains_linkage_hi: 'GS-3 तटीय क्षेत्र विनियमन व पर्यावरण शासन।',
    standard_alt_en: 'PMF IAS Environment + Current Affairs.',
    standard_alt_hi: 'PMF IAS पर्यावरण + समसामयिकी।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 4: GEOGRAPHY (35 themes — 24 MUST, 9 SELECTIVE, 2 SKIP)
  // --------------------------------------------------------------------------
  'himalayan-rivers': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Drainage System', 'Indus, Ganga, Brahmaputra origins, antecedent gorges, Panch Prayag, and tributaries.', 'सिंधु, गंगा, ब्रह्मपुत्र के उद्गम, पूर्ववर्ती गॉर्ज, पंच प्रयाग व सहायक नदियाँ।'),
      ref('geo-9-india', 'Drainage', 'Quick primer on Himalayan drainage basins.', 'हिमालयी अपवाह तंत्र का संक्षिप्त आधार।', { isBeginnerOptional: true }),
    ],
    why_en: 'Direct NCERT text & maps drive UPSC’s annual Himalayan river, tributary, and youth-stage meander (Jhelum) PYQs.',
    why_hi: 'हिमालयी नदियों, सहायक नदियों व झेलम विसर्प पर वार्षिक प्रीलिम्स प्रश्न सीधे NCERT से आते हैं।',
    mains_linkage_en: 'GS-1 Himalayan water resources, glacial floods, and river interlinking.',
    mains_linkage_hi: 'GS-1 हिमालयी जल संसाधन, हिमनद बाढ़ और नदी जोड़ो परियोजना।',
    standard_alt_en: 'SahiTick Interactive Atlas (Rivers) + Oxford Student Atlas.',
    standard_alt_hi: 'SahiTick एटलस (नदियाँ) + ऑक्सफोर्ड एटलस।',
  }),
  'peninsular-rivers': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Drainage System', 'East-flowing deltas (Godavari, Krishna, Kaveri, Mahanadi) vs west-flowing rift estuaries (Narmada, Tapi).', 'पूर्व-प्रवाही डेल्टा नदियाँ बनाम पश्चिम-प्रवाही भ्रंश ज्वारनदमुख नदियाँ।'),
      ref('geo-9-india', 'Drainage', 'Peninsular water divide and drainage comparison.', 'प्रायद्वीपीय जल-विभाजक व तुलना।', { isBeginnerOptional: true }),
    ],
    why_en: 'Explains why Peninsular rivers flow eastward, why Narmada/Tapi form estuaries, and exact tributary systems.',
    why_hi: 'प्रायद्वीपीय नदियों के पूर्व-प्रवाह, नर्मदा-तापी ज्वारनदमुख व सहायक नदियों का मानक स्रोत।',
    mains_linkage_en: 'GS-1/GS-2 inter-state river water disputes (Kaveri, Krishna, Godavari).',
    mains_linkage_hi: 'GS-1/GS-2 अंतर-राज्यीय नदी जल विवाद।',
    standard_alt_en: 'SahiTick Interactive Atlas (Rivers) + Oxford Atlas.',
    standard_alt_hi: 'SahiTick एटलस (नदियाँ) + ऑक्सफोर्ड एटलस।',
  }),
  'indian-lakes': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-india', 'Structure and Physiography; Drainage System', 'Tectonic (Wular), Lagoon/Kayal (Chilika, Pulicat, Vembanad), and inland saline basins.', 'विवर्तनिक (वुलर), लैगून/कयाल (चिल्का, पुलिकट, वेम्बनाड) व अंतर्देशीय झीलें।'),
      ref('geo-9-india', 'Drainage', 'Freshwater vs saltwater Indian lakes classification.', 'मीठे बनाम खारे पानी की भारतीय झीलों का वर्गीकरण।', { isBeginnerOptional: true }),
    ],
    why_en: 'Directly clarifies genetic lake types (Tectonic vs Lagoon vs Deltaic Kolleru vs Ox-bow) tested in UPSC 2023.',
    why_hi: 'विवर्तनिक, लैगून, डेल्टाई व गोखुर झीलों के उत्पत्ति अंतर (UPSC 2023) स्पष्ट होते हैं।',
    mains_linkage_en: 'GS-1/GS-3 urban lake drying, siltation, and wetland conservation.',
    mains_linkage_hi: 'GS-1/GS-3 झील संरक्षण और गाद प्रबंधन।',
    standard_alt_en: 'SahiTick Atlas (Lakes & Wetlands) + Map Theory Guide.',
    standard_alt_hi: 'SahiTick एटलस (झीलें) + मैप सिद्धांत गाइड।',
  }),
  'himalayan-ranges': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'Regional divisions (Kashmir to Arunachal), Karewas, Duns, Duars, Bugyals, and syntaxial bends.', 'हिमालय के प्रादेशिक विभाग, करेवा, दून, द्वार, बुग्याल और अक्षसंघीय मोड़।'),
      ref('geo-9-india', 'Physical Features of India', 'Three parallel ranges (Himadri, Himachal, Shiwaliks) primer.', 'हिमाद्रि, हिमाचल व शिवालिक श्रेणियों का परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Every NCERT box term (Karewas/Zafran, Duns, Duars, Bugyals, Purvanchal hills) is a repeat Prelims goldmine.',
    why_hi: 'करेवा/ज़ाफ़रान, दून, द्वार, बुग्याल व पूर्वांचल पहाड़ियाँ सीधे प्रीलिम्स में पूछी जाती हैं।',
    mains_linkage_en: 'GS-1 Himalayan fragility, landslides, and GS-3 mountain ecology.',
    mains_linkage_hi: 'GS-1 हिमालयी संवेदनशीलता, भूस्खलन और GS-3 पर्वतीय पारिस्थितिकी।',
    standard_alt_en: 'SahiTick Atlas (Mountains & Passes) + Oxford Atlas.',
    standard_alt_hi: 'SahiTick एटलस (पर्वत व दर्रे) + ऑक्सफोर्ड एटलस।',
  }),
  'western-ghats': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-india', 'Structure and Physiography; Climate; Natural Vegetation', 'Continuous escarpment, N→S elevation rise, Anamudi, gaps, orographic rain & rain shadow.', 'सतत कगार, उत्तर→दक्षिण ऊँचाई, अनामुदी, दर्रे, पर्वतीय वर्षा व वृष्टि छाया।'),
      ref('geo-9-india', 'Physical Features of India', 'Western vs Eastern Ghats comparison.', 'पश्चिमी बनाम पूर्वी घाट तुलना।', { isBeginnerOptional: true }),
    ],
    why_en: 'Core source for Western Ghats physiography, windward/leeward monsoon mechanics, and Shola montane vegetation.',
    why_hi: 'पश्चिमी घाट की स्थलाकृति, पर्वतीय वर्षा और शोला वनस्पति का मूल स्रोत।',
    mains_linkage_en: 'GS-1/GS-3 Western Ghats ESA (Gadgil/Kasturirangan) & landslides.',
    mains_linkage_hi: 'GS-1/GS-3 पश्चिमी घाट ESA (गाडगिल/कस्तूरीरंगन) और भूस्खलन।',
    standard_alt_en: 'SahiTick Atlas + Gadgil/Kasturirangan CA summary.',
    standard_alt_hi: 'SahiTick एटलस + समसामयिकी।',
  }),
  'eastern-ghats': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'Discontinuous eroded hills (Javadi, Palconda, Nallamala, Mahendragiri) meeting Western Ghats at Nilgiris.', 'नदियों द्वारा विच्छेदित असतत पहाड़ियाँ (नल्लामाला, जवादी, महेंद्रगिरि) और नीलगिरि संगम।'),
      ref('geo-9-india', 'Physical Features of India', 'Eastern Ghats elevation & river dissection basics.', 'पूर्वी घाट का संक्षिप्त परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Directly tested in UPSC N→S hill-range ordering and Eastern vs Western Ghats comparison statements.',
    why_hi: 'उत्तर से दक्षिण पहाड़ियों के क्रम व पूर्वी-पश्चिमी घाट तुलना में सीधे पूछा जाता है।',
    mains_linkage_en: 'GS-1 bauxite mining vs Eastern Ghats forest/tribal ecology.',
    mains_linkage_hi: 'GS-1 पूर्वी घाट खनिज दोहन बनाम वन-जनजातीय संरक्षण।',
    standard_alt_en: 'SahiTick Atlas (Mountains & Hills).',
    standard_alt_hi: 'SahiTick एटलस (पर्वत व पहाड़ियाँ)।',
  }),
  'peninsular-plateaus': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'Deccan, Central Highlands, Chota Nagpur, and Meghalaya/Karbi-Anglong outlier across Malda Fault.', 'दक्कन, मध्य उच्चभूमि, छोटानागपुर और मालदा भ्रंश पार मेघालय पठार।'),
      ref('geo-9-india', 'Physical Features of India', 'Peninsular block stability and escarpments.', 'प्रायद्वीपीय खंड की संरचना।', { isBeginnerOptional: true }),
    ],
    why_en: 'NCERT uniquely highlights the Meghalaya–Karbi Anglong Peninsular extension across the Malda Fault — a recurring Prelims trap.',
    why_hi: 'मालदा भ्रंश द्वारा अलग मेघालय-कार्बी आंगलोंग पठार प्रायद्वीपीय खंड का भाग है — यह क्लासिक NCERT ट्रैप है।',
    mains_linkage_en: 'GS-1 mineral heartland geology and drought-prone Deccan rain shadow.',
    mains_linkage_hi: 'GS-1 खनिज भूविज्ञान और दक्कन वृष्टि छाया क्षेत्र।',
    standard_alt_en: 'SahiTick Atlas (Plateaus) + GC Leong.',
    standard_alt_hi: 'SahiTick एटलस (पठार) + जी.सी. लियोंग।',
  }),
  'indian-glaciers': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-india', 'Structure and Physiography; Drainage System', 'Karakoram & Himalayan glacier-river sources (Siachen, Gangotri, Milam, Zemu).', 'काराकोरम व हिमालयी हिमनद और नदी स्रोत (सियाचिन, गंगोत्री, जेमू)।'),
    ],
    why_en: 'Links glaciers to exact valleys/rivers (Siachen–Nubra, Zemu–Teesta) tested in UPSC 2020 & GLOF questions.',
    why_hi: 'हिमनदों को सटीक घाटियों व नदियों (सियाचिन–नुब्रा, जेमू–तीस्ता) से जोड़ता है।',
    mains_linkage_en: 'GS-1/GS-3 Himalayan glacier retreat and Glacial Lake Outburst Floods (GLOFs).',
    mains_linkage_hi: 'GS-1/GS-3 हिमनद पिघलाव और GLOF आपदाएँ।',
    standard_alt_en: 'SahiTick Atlas + NDMA GLOF guidelines.',
    standard_alt_hi: 'SahiTick एटलस + NDMA GLOF दिशानिर्देश।',
  }),
  'mountain-passes': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'Key Himalayan & Western Ghats passes (Zoji La, Shipki La, Nathu La, Palghat/Thalghat/Bhorghat).', 'प्रमुख हिमालयी व पश्चिमी घाट दर्रे (जोजिला, शिपकी ला, नाथू ला, पालघाट)।'),
    ],
    why_en: 'Builds range-pass linkage (e.g., Zoji La in Greater Himalayas, Banihal in Pir Panjal); pair with Atlas W→E sequence.',
    why_hi: 'दर्रों का सटीक पर्वत श्रेणी व राज्य मिलान स्पष्ट होता है; एटलस क्रम साथ पढ़ें।',
    mains_linkage_en: 'GS-1/GS-3 border connectivity tunnels (Zoji La, Sela, Atal Tunnel).',
    mains_linkage_hi: 'GS-1/GS-3 सीमावर्ती सुरंगें व सामरिक संपर्क।',
    standard_alt_en: 'SahiTick Interactive Atlas (Mountains & Passes).',
    standard_alt_hi: 'SahiTick एटलस (पर्वत व दर्रे)।',
  }),
  'indian-islands': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'A&N submerged Arakan Yoma arc + Barren Island volcano vs Lakshadweep coral atolls & degree channels.', 'अंडमान-निकोबार (अराकान योमा/बैरन ज्वालामुखी) बनाम लक्षद्वीप प्रवाल एटॉल व चैनल।'),
      ref('geo-9-india', 'Physical Features of India', 'Island groups primer.', 'द्वीप समूह का संक्षिप्त परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Direct NCERT text covers 10°/9°/8° channels, Barren Island, and Coral vs Volcanic island origin tested repeatedly in Prelims.',
    why_hi: '10°/9°/8° चैनल, बैरन द्वीप व प्रवाल बनाम ज्वालामुखीय उत्पत्ति सीधे NCERT से पूछे जाते हैं।',
    mains_linkage_en: 'GS-1/GS-2/GS-3 Great Nicobar strategic development vs island ecology.',
    mains_linkage_hi: 'GS-1/GS-2/GS-3 ग्रेट निकोबार सामरिक विकास बनाम द्वीप पारिस्थितिकी।',
    standard_alt_en: 'SahiTick Atlas + Current Affairs (Great Nicobar / Lakshadweep).',
    standard_alt_hi: 'SahiTick एटलस + समसामयिकी।',
  }),
  'indian-coastlines': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Structure and Physiography', 'Submergent Western Coast (natural harbours, Malabar Kayals) vs Emergent Eastern Coast (wide deltas).', 'निमग्न पश्चिमी तट (प्राकृतिक बंदरगाह, कयाल) बनाम उन्मग्न पूर्वी तट (चौड़े डेल्टा)।'),
    ],
    why_en: 'Explains the exact geomorphological reason why West Coast has deep natural ports while East Coast has wide deltas.',
    why_hi: 'पश्चिमी तट पर प्राकृतिक बंदरगाह व पूर्वी तट पर चौड़े डेल्टा होने का भू-आकृतिक कारण स्पष्ट होता है।',
    mains_linkage_en: 'GS-1/GS-3 coastal erosion, CRZ, and port-led Sagarmala development.',
    mains_linkage_hi: 'GS-1/GS-3 तटीय कटाव, CRZ और सागरमाला विकास।',
    standard_alt_en: 'SahiTick Atlas + Map Theory Guide.',
    standard_alt_hi: 'SahiTick एटलस + मैप सिद्धांत गाइड।',
  }),
  'indian-monsoon': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'Climate', 'ITCZ shift, Easterly Jet, El Niño, Western Disturbances, breaks in monsoon, and Koeppen India map.', 'ITCZ खिसकाव, पूर्वी जेट, एल नीनो, पश्चिमी विक्षोभ और मानसून विराम।'),
      ref('geo-9-india', 'Climate', 'Seasonal rhythm & regional rainfall contrast.', 'ऋतु चक्र और क्षेत्रीय वर्षा वितरण।', { isBeginnerOptional: true }),
    ],
    why_en: 'The definitive UPSC textbook chapter on Indian Monsoon mechanism, retreating NE monsoon (Tamil Nadu), and regional rain patterns.',
    why_hi: 'भारतीय मानसून तंत्र, लौटते उत्तर-पूर्वी मानसून और क्षेत्रीय वर्षा वितरण की मानक पुस्तक।',
    mains_linkage_en: 'GS-1 monsoon variability, cloudbursts, IOD/ENSO, and urban floods.',
    mains_linkage_hi: 'GS-1 मानसून अस्थिरता, बादल फटना, IOD/ENSO व शहरी बाढ़।',
    standard_alt_en: 'PMF IAS Physical Geography + IMD seasonal updates.',
    standard_alt_hi: 'PMF IAS भौतिक भूगोल + IMD अद्यतन।',
  }),
  'natural-vegetation-india': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-india', 'Natural Vegetation', 'Evergreen, Moist/Dry Deciduous (largest cover), Thorn, Montane/Shola, and signature species (Teak, Sal, Rosewood).', 'सदाबहार, पर्णपाती (सर्वाधिक क्षेत्र), कँटीले, पर्वतीय/शोला वन व प्रमुख वृक्ष।'),
      ref('geo-9-india', 'Natural Vegetation and Wildlife', 'Quick vegetation-rainfall belt primer.', 'वर्षा-आधारित वनस्पति पेटियों का आधार।', { isBeginnerOptional: true }),
    ],
    why_en: 'Direct source for UPSC 2023 deciduous tree species and rainfall-forest matching questions.',
    why_hi: 'UPSC 2023 के पर्णपाती वृक्षों व वर्षा-वनस्पति मिलान प्रश्नों का प्रत्यक्ष स्रोत।',
    mains_linkage_en: 'GS-1/GS-3 forest cover quality (ISFR), agroforestry, and Shola conservation.',
    mains_linkage_hi: 'GS-1/GS-3 वन आवरण गुणवत्ता (ISFR) और शोला वन संरक्षण।',
    standard_alt_en: 'ISFR Report + PMF IAS Environment.',
    standard_alt_hi: 'ISFR रिपोर्ट + PMF IAS पर्यावरण।',
  }),
  'plate-tectonics': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Distribution of Oceans and Continents', 'Continental Drift proofs, Seafloor Spreading, and Convergent/Divergent/Transform plate margins.', 'महाद्वीपीय विस्थापन प्रमाण, सागर नितल प्रसरण और प्लेट सीमाएँ।'),
    ],
    why_en: 'Foundational NCERT chapter explaining fold mountains, ocean trenches, mid-ocean ridges, and Indian Plate northward drift.',
    why_hi: 'वलित पर्वतों, समुद्री गर्तों, कटकों व भारतीय प्लेट के उत्तर संचलन का मूल अध्याय।',
    mains_linkage_en: 'GS-1 Ring of Fire, Himalayan uplift, and East African Rift.',
    mains_linkage_hi: 'GS-1 रिंग ऑफ़ फ़ायर, हिमालय उत्थान व पूर्वी अफ़्रीकी भ्रंश।',
    standard_alt_en: 'GC Leong (Earth’s Crust) + PMF IAS Geography.',
    standard_alt_hi: 'जी.सी. लियोंग + PMF IAS भूगोल।',
  }),
  earthquakes: mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-physical', 'Interior of the Earth', 'P-waves vs S-waves propagation, shadow zones proving liquid outer core, and Richter vs Mercalli.', 'P व S तरंगों के छाया क्षेत्र (तरल बाह्य क्रोड प्रमाण) और रिक्टर/मरकेली पैमाना।'),
      ref('geo-11-india', 'Natural Hazards and Disasters', 'India’s seismic zones and earthquake mitigation.', 'भारत के भूकंपीय क्षेत्र और आपदा शमन।'),
    ],
    why_en: 'UPSC Prelims 2023 directly tested P-wave vs S-wave shadow zones and seismic interior proofs from Class 11 NCERT.',
    why_hi: 'UPSC 2023 ने सीधे कक्षा 11 NCERT से P व S तरंग छाया क्षेत्र पूछा था।',
    mains_linkage_en: 'GS-1 seismic hazard mapping & GS-3 NDMA earthquake resilience.',
    mains_linkage_hi: 'GS-1 भूकंप जोखिम व GS-3 NDMA आपदा तैयारी।',
    standard_alt_en: 'PMF IAS Geography + NDMA guidelines.',
    standard_alt_hi: 'PMF IAS भूगोल + NDMA दिशानिर्देश।',
  }),
  volcanoes: mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Interior of the Earth; Distribution of Oceans and Continents', 'Shield vs Composite volcanoes, Calderas, Flood Basalt (Deccan Traps), and Batholith/Dyke/Sill.', 'शील्ड बनाम मिश्रित ज्वालामुखी, काल्डेरा, दक्कन ट्रैप व अंतर्वेधी स्थलाकृतियाँ।'),
    ],
    why_en: 'Explains basaltic fissure eruptions (Deccan Traps) vs explosive subduction arcs cleanly in concise diagrams.',
    why_hi: 'बेसाल्टिक दरारी उद्गार (दक्कन ट्रैप) व विस्फोटक ज्वालामुखी के अंतर सटीक चित्रों से स्पष्ट होते हैं।',
    mains_linkage_en: 'GS-1 Circum-Pacific volcanism, mantle plumes, and volcanic climate effects.',
    mains_linkage_hi: 'GS-1 परि-प्रशांत ज्वालामुखी व मैंटल प्लूम।',
    standard_alt_en: 'GC Leong (Volcanism) + PMF IAS Geography.',
    standard_alt_hi: 'जी.सी. लियोंग + PMF IAS भूगोल।',
  }),
  'geomorphic-landforms': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Geomorphic Processes; Landforms and their Evolution', 'Weathering, mass movements, and fluvial/glacial/karst/aeolian/coastal landforms.', 'अपक्षय, वृहत् क्षरण और नदी/हिमनद/कार्स्ट/पवन स्थलाकृतियाँ।'),
      ref('geo-11-physical', 'Minerals and Rocks (Old Ch. 5 — Pre-2023 PDF)', 'Igneous, Sedimentary, and Metamorphic rock cycle.', 'आग्नेय, अवसादी और कायांतरित शैल चक्र।', { isPre2023Dropped: true }),
    ],
    why_en: 'Covers exact erosional vs depositional landforms and the dropped Minerals & Rocks chapter tested in Prelims.',
    why_hi: 'अपरदनात्मक व निक्षेपात्मक स्थलाकृतियों तथा हटाए गए शैल-चक्र अध्याय हेतु अनिवार्य।',
    mains_linkage_en: 'GS-1 landslides, coastal geomorphology, and glacial landforms.',
    mains_linkage_hi: 'GS-1 भूस्खलन, तटीय व हिमनदीय भू-आकृति विज्ञान।',
    standard_alt_en: 'GC Leong (Part I Landforms) + Map Theory Guide.',
    standard_alt_hi: 'जी.सी. लियोंग (भाग-I) + मैप सिद्धांत गाइड।',
  }),
  'planetary-winds': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Composition and Structure of Atmosphere; Solar Radiation, Heat Balance and Temperature; Atmospheric Circulation and Weather Systems', 'Insolation, temperature inversion, pressure belts, Coriolis force, Hadley/Ferrel/Polar cells, and Geostrophic winds.', 'सूर्यातप, तापमान व्युत्क्रमण, वायुदाब पेटियाँ, कोरिओलिस बल और त्रि-कोशिकीय परिसंचरण।'),
    ],
    why_en: 'UPSC Prelims 2020–2024 repeatedly tests atmospheric heat budget, albedo, inversion, and Coriolis zero-at-Equator from these 3 chapters.',
    why_hi: 'ऊष्मा बजट, एल्बिडो, तापमान व्युत्क्रमण व कोरिओलिस बल पर प्रीलिम्स प्रश्न सीधे इन 3 अध्यायों से आते हैं।',
    mains_linkage_en: 'GS-1 planetary circulation shifts, urban heat islands, and heatwaves.',
    mains_linkage_hi: 'GS-1 ग्रहीय पवन बदलाव, शहरी ऊष्मा द्वीप और हीटवेव।',
    standard_alt_en: 'PMF IAS Climatology + GC Leong.',
    standard_alt_hi: 'PMF IAS जलवायु विज्ञान + जी.सी. लियोंग।',
  }),
  'jet-streams': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Atmospheric Circulation and Weather Systems', 'Upper-tropospheric geostrophic winds and Rossby dynamics.', 'ऊपरी क्षोभमंडलीय भू-विक्षेपी पवनें।'),
      ref('geo-11-india', 'Climate', 'Subtropical Westerly Jet (winter Western Disturbances) and Tropical Easterly Jet (SW Monsoon).', 'उपोष्ण पश्चिमी जेट (पश्चिमी विक्षोभ) और उष्णकटिबंधीय पूर्वी जेट (मानसून)।'),
    ],
    why_en: 'Clarifies how upper-air jets steer both Western Disturbances and Indian Monsoon onset/withdrawal.',
    why_hi: 'पश्चिमी विक्षोभ व भारतीय मानसून आगमन पर जेट स्ट्रीम की भूमिका स्पष्ट होती है।',
    mains_linkage_en: 'GS-1 Polar Vortex weakening, Arctic amplification, and extreme weather.',
    mains_linkage_hi: 'GS-1 पोलर वोर्टेक्स, आर्कटिक प्रवर्धन और चरम मौसम।',
    standard_alt_en: 'PMF IAS Climatology (Jet Streams).',
    standard_alt_hi: 'PMF IAS जलवायु विज्ञान (जेट स्ट्रीम)।',
  }),
  'tropical-cyclones': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    books: [
      ref('geo-11-physical', 'Atmospheric Circulation and Weather Systems; Water in the Atmosphere', '5 formation conditions (>27°C SST, Coriolis, low shear, pre-existing low, upper divergence) and Eye structure.', 'निर्माण की 5 दशाएँ (>27°C, कोरिओलिस बल, कम पवन अपरूपण) व चक्रवात की आँख।'),
      ref('geo-11-india', 'Natural Hazards and Disasters', 'Indian Ocean cyclone tracks and Bay of Bengal vulnerability.', 'बंगाल की खाड़ी बनाम अरब सागर चक्रवात जोखिम।'),
    ],
    why_en: 'UPSC Prelims 2020 explicitly tested the exact NCERT 5-condition checklist (including why cyclones never form at the Equator).',
    why_hi: 'UPSC 2020 ने सीधे NCERT की 5 दशाएँ (और विषुवत रेखा पर चक्रवात न बनने का कारण) पूछी थीं।',
    mains_linkage_en: 'GS-1/GS-3 rising Arabian Sea cyclones, rapid intensification, and coastal early warning.',
    mains_linkage_hi: 'GS-1/GS-3 अरब सागर में बढ़ते चक्रवात व तटीय आपदा प्रबंधन।',
    standard_alt_en: 'PMF IAS Climatology + IMD Cyclone FAQs.',
    standard_alt_hi: 'PMF IAS जलवायु विज्ञान + IMD FAQ।',
  }),
  'temperate-cyclones': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Atmospheric Circulation and Weather Systems; World Climate and Climate Change', 'Air masses, warm/cold/occluded fronts, extra-tropical vs tropical cyclone contrasts.', 'वायु राशियाँ, वाताग्र (उष्ण/शीत/अधिविष्ट) और शीतोष्ण बनाम उष्णकटिबंधीय चक्रवात।'),
    ],
    why_en: 'Direct NCERT comparison table (fronts, land+sea formation, W→E movement) is a classic Prelims elimination key.',
    why_hi: 'वाताग्र, स्थल+जल निर्माण और पश्चिम→पूर्व गति की तुलना सीधे NCERT से आती है।',
    mains_linkage_en: 'GS-1 Western Disturbances impact on North Indian Rabi wheat & Himalayan snow.',
    mains_linkage_hi: 'GS-1 पश्चिमी विक्षोभ का रबी फसल व हिमालयी हिमपात पर प्रभाव।',
    standard_alt_en: 'GC Leong + PMF IAS Climatology.',
    standard_alt_hi: 'जी.सी. लियोंग + PMF IAS।',
  }),
  'ocean-currents': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Movements of Ocean Water', 'Gyres, warm vs cold currents, upwelling, desert formation, and world fishing grounds.', 'जायर, गर्म बनाम ठंडी धाराएँ, उत्प्रवाह, मरुस्थल और मत्स्यन क्षेत्र।'),
    ],
    why_en: 'Directly tested in Prelims (warm-cold mixing fisheries, western margin deserts, Sargasso Sea, and AMOC).',
    why_hi: 'मत्स्यन क्षेत्र, पश्चिमी तटीय मरुस्थल और महासागरीय धाराओं के प्रभाव सीधे यहीं से आते हैं।',
    mains_linkage_en: 'GS-1 AMOC slowdown, marine heatwaves, and coastal climate regulation.',
    mains_linkage_hi: 'GS-1 AMOC मंदन और तटीय जलवायु नियंत्रण।',
    standard_alt_en: 'GC Leong + SahiTick World Atlas (Ocean Currents layer).',
    standard_alt_hi: 'जी.सी. लियोंग + SahiTick विश्व एटलस।',
  }),
  'ocean-salinity': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'Water (Oceans)', 'Ocean floor relief, horizontal/vertical temperature (Thermocline) and salinity (Halocline) distribution.', 'महासागरीय नितल उच्चावच, थर्मोक्लाइन और हैलोक्लाइन लवणता वितरण।'),
    ],
    why_en: 'Explains why subtropical oceans (not Equator) have peak salinity and why Red Sea exceeds Baltic Sea.',
    why_hi: 'उपोष्णकटिबंधीय उच्च लवणता और लाल सागर बनाम बाल्टिक सागर अंतर स्पष्ट होता है।',
    mains_linkage_en: 'GS-1 ocean acidification, thermal expansion, and sea-level rise.',
    mains_linkage_hi: 'GS-1 महासागरीय अम्लीकरण और समुद्र स्तर वृद्धि।',
    standard_alt_en: 'PMF IAS Oceanography.',
    standard_alt_hi: 'PMF IAS समुद्र विज्ञान।',
  }),
  'indian-soils': mustTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    books: [
      ref('geo-11-india', 'Soils (Old Ch. 6 — Pre-2023 PDF)', 'ICAR soil types: Alluvial (Bhangar/Khadar), Black Regur, Red/Yellow, Laterite leaching, Arid, Peaty.', 'जलोढ़, काली रेगुर, लाल-पीली, लैटेराइट निक्षालन, मरुस्थलीय व पीठ मृदा।', { isPre2023Dropped: true }),
      ref('geo-10-india', 'Resources and Development', 'Essential retained 2025–27 NCERT chapter covering Indian soil classification & erosion conservation.', '2025–27 में उपलब्ध अनिवार्य अध्याय — भारतीय मृदा वर्गीकरण व अपरदन संरक्षण।'),
    ],
    why_en: 'Soils was DROPPED from Class 11 India Physical Environment in 2023–26 — MUST cover via Pre-2023 PDF + Class 10 Geography Ch. 1!',
    why_hi: '2023–26 में कक्षा 11 से मृदा अध्याय हटा दिया गया — पूर्व-2023 PDF और कक्षा 10 अध्याय 1 से अवश्य पढ़ें!',
    mains_linkage_en: 'GS-1/GS-3 soil health degradation, gully erosion, and NPK imbalance.',
    mains_linkage_hi: 'GS-1/GS-3 मृदा निम्नीकरण, अवनालिका अपरदन व उर्वरक असंतुलन।',
    standard_alt_en: 'PMF IAS Indian Geography (Soils).',
    standard_alt_hi: 'PMF IAS भारतीय भूगोल (मृदा)।',
  }),
  'world-deserts': selectiveTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-physical', 'World Climate and Climate Change; Movements of Ocean Water', 'Subtropical high pressure + cold current mechanism behind western hot deserts.', 'उपोष्ण उच्च दाब व ठंडी धाराओं से पश्चिमी मरुस्थलों का निर्माण।'),
    ],
    why_en: 'NCERT explains the 3-factor desert origin; map locations of Atacama, Namib, Gobi, Taklamakan need GC Leong + Atlas.',
    why_hi: 'मरुस्थल उत्पत्ति का सिद्धांत NCERT में है; मानचित्र अवस्थिति जी.सी. लियोंग व एटलस से पढ़ें।',
    mains_linkage_en: 'GS-1 desertification expansion and Sahara/Sahel climate dynamics.',
    mains_linkage_hi: 'GS-1 मरुस्थलीकरण विस्तार और जलवायु प्रभाव।',
    standard_alt_en: 'GC Leong (Part II World Climate) + SahiTick World Atlas.',
    standard_alt_hi: 'जी.सी. लियोंग (भाग-II) + SahiTick विश्व एटलस।',
  }),
  'cropping-patterns': selectiveTheme({
    mains_papers: ['GS3_ECONOMY', 'GS1_GEOGRAPHY'],
    books: [
      ref('geo-12-india-people', 'Land Resources and Agriculture', 'Kharif/Rabi/Zaid seasons, rainfed vs irrigated farming, and Indian crop geography.', 'खरीफ/रबी/जायद, सिंचित बनाम वर्षा-आधारित कृषि और प्रमुख फसल क्षेत्र।'),
      ref('geo-10-india', 'Agriculture', 'Exact temp/rainfall/soil thresholds for Rice, Wheat, Cotton, Jute, Tea, Coffee, Millets.', 'धान, गेहूँ, कपास, जूट, चाय, कॉफ़ी व मोटे अनाज की जलवायु दशाएँ।'),
    ],
    why_en: 'Class 10 + 12 chapters give exact temperature/rainfall conditions tested in Prelims crop-matching PYQs.',
    why_hi: 'कक्षा 10 व 12 से प्रमुख फसलों की सटीक तापमान-वर्षा दशाएँ सीधे प्रीलिम्स में आती हैं।',
    mains_linkage_en: 'GS-3 Major Crops, Cropping Patterns, and millet diversification.',
    mains_linkage_hi: 'GS-3 प्रमुख फसलें, फसल प्रतिरूप और श्री अन्न विविधीकरण।',
    standard_alt_en: 'Economic Survey Agriculture + PMF IAS Indian Geography.',
    standard_alt_hi: 'आर्थिक सर्वेक्षण कृषि + PMF IAS भूगोल।',
  }),
  'irrigation-systems': selectiveTheme({
    mains_papers: ['GS3_ECONOMY', 'GS1_GEOGRAPHY'],
    books: [
      ref('geo-12-india-people', 'Water Resources', 'Groundwater over-exploitation, watershed management, and rainwater harvesting.', 'भूजल अति-दोहन, जलसंभर प्रबंधन और वर्षा जल संचयन।'),
      ref('geo-10-india', 'Water Resources', 'Traditional Indian water harvesting systems (Khadins, Johads, Kuhls, Bamboo drip — direct PYQs!).', 'पारंपरिक जल संचयन प्रणालियाँ (खड़ीन, जोहड़, कूहल, बांस ड्रिप — प्रत्यक्ष PYQs)।'),
    ],
    why_en: 'Class 10’s traditional rainwater harvesting terms and Class 12’s groundwater stress are high-yield Prelims + Mains reads.',
    why_hi: 'कक्षा 10 की पारंपरिक जल संचयन प्रणालियाँ व कक्षा 12 का भूजल विश्लेषण अत्यंत उपयोगी है।',
    mains_linkage_en: 'GS-3 Different Types of Irrigation, micro-irrigation, and Jal Shakti.',
    mains_linkage_hi: 'GS-3 सिंचाई प्रणाली, सूक्ष्म सिंचाई और जल प्रबंधन।',
    standard_alt_en: 'NITI Aayog CWMI + Economic Survey Water/Agriculture.',
    standard_alt_hi: 'नीति आयोग CWMI + आर्थिक सर्वेक्षण।',
  }),
  'critical-minerals': selectiveTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    books: [
      ref('geo-12-india-people', 'Mineral and Energy Resources', 'India’s 3 mineral belts (Chotanagpur, SW Dharwar, NW Aravalli) — iron, bauxite, copper, mica.', 'भारत की 3 खनिज पेटियाँ — लौह, बॉक्साइट, ताँबा व अभ्रक।'),
      ref('geo-10-india', 'Minerals and Energy Resources', 'Ore types (Magnetite/Hematite) and key mines primer.', 'अयस्क प्रकार व प्रमुख खदानों का परिचय।', { isBeginnerOptional: true }),
    ],
    why_en: 'Covers India’s static metallic belts; Lithium Triangle, Cobalt/DRC, REEs, and India’s 30 Critical Minerals come from CA.',
    why_hi: 'भारत की धात्विक खनिज पेटियाँ NCERT में हैं; लिथियम/कोबाल्ट/REE हेतु समसामयिकी पढ़ें।',
    mains_linkage_en: 'GS-1 distribution of key resources across the world & India + National Critical Mineral Mission.',
    mains_linkage_hi: 'GS-1 विश्व व भारत में संसाधन वितरण + राष्ट्रीय महत्वपूर्ण खनिज मिशन।',
    standard_alt_en: 'SahiTick Atlas (Minerals) + Ministry of Mines Critical Minerals list.',
    standard_alt_hi: 'SahiTick एटलस (खनिज) + खान मंत्रालय सूची।',
  }),
  'coal-petroleum-resources': selectiveTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    books: [
      ref('geo-12-india-people', 'Mineral and Energy Resources', 'Gondwana vs Tertiary coal valleys, Mumbai High/Assam/KG petroleum basins, nuclear sites.', 'गोंडवाना बनाम टर्शियरी कोयला घाटियाँ, पेट्रोलियम बेसिन व परमाणु केंद्र।'),
      ref('geo-12-india-people', 'Manufacturing Industries (Old Ch. 8 — Pre-2023 PDF)', 'Industrial location factors (iron-steel, petrochemicals, cotton) for Mains GS-1.', 'Mains GS-1 हेतु उद्योग अवस्थिति कारक।', { isPre2023Dropped: true }),
      ref('geo-10-india', 'Minerals and Energy Resources; Manufacturing Industries', 'Retained 2025–27 backup for coal types & industrial location.', 'कोयला प्रकार व उद्योग अवस्थिति हेतु 2025–27 बैकअप।'),
    ],
    why_en: 'Anchors Gondwana vs Tertiary coal and industrial location; CBM, Shale Gas, and Strategic Petroleum Reserves need CA.',
    why_hi: 'गोंडवाना/टर्शियरी कोयला व उद्योग अवस्थिति NCERT से पढ़ें; CBM/शेल गैस समसामयिकी से।',
    mains_linkage_en: 'GS-1 industrial location factors & GS-3 energy security.',
    mains_linkage_hi: 'GS-1 उद्योग अवस्थिति व GS-3 ऊर्जा सुरक्षा।',
    standard_alt_en: 'PMF IAS Geography + SahiTick Atlas.',
    standard_alt_hi: 'PMF IAS भूगोल + SahiTick एटलस।',
  }),
  'indian-ports': selectiveTheme({
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ECONOMY'],
    books: [
      ref('geo-12-india-people', 'International Trade', 'All 12 Major Indian Ports, hinterlands, and natural vs artificial/tidal/riverine traits.', 'भारत के 12 प्रमुख बंदरगाह, पृष्ठप्रदेश और प्रकार।'),
      ref('geo-10-india', 'Lifelines of National Economy', 'Concise coastal port sequence from Kandla to Kolkata.', 'कांडला से कोलकाता तक तटीय बंदरगाह क्रम।', { isBeginnerOptional: true }),
    ],
    why_en: 'Class 12 International Trade profiles every major port cleanly; add Vadhavan, Vizhinjam & Galathea Bay from CA.',
    why_hi: 'कक्षा 12 में प्रमुख बंदरगाहों का सटीक विवरण है; वधावन व विझिंजम समसामयिकी से जोड़ें।',
    mains_linkage_en: 'GS-3 Maritime India Vision 2030, Sagarmala, and transshipment hubs.',
    mains_linkage_hi: 'GS-3 सागरमाला, बंदरगाह आधुनिकीकरण और ट्रांसशिपमेंट हब।',
    standard_alt_en: 'SahiTick Atlas (Ports & Waterways) + Current Affairs.',
    standard_alt_hi: 'SahiTick एटलस (बंदरगाह व जलमार्ग) + समसामयिकी।',
  }),
  'national-waterways': selectiveTheme({
    mains_papers: ['GS3_ECONOMY', 'GS1_GEOGRAPHY'],
    books: [
      ref('geo-12-india-people', 'Transport and Communication', 'NW-1, NW-2, NW-3, NW-4, NW-5 stretches and inland navigation advantages.', 'NW-1 से NW-5 मार्ग और अंतर्देशीय जल परिवहन के लाभ।'),
      ref('geo-10-india', 'Lifelines of National Economy', 'Quick NW-1 to NW-3 terminal table.', 'NW-1 से NW-3 संक्षिप्त तालिका।', { isBeginnerOptional: true }),
    ],
    why_en: 'Exact NW-1/2/3/4/5 routes sit directly in Class 12 Transport; pair with IWAI Act 2016 (111 waterways) from CA.',
    why_hi: 'NW-1 से NW-5 के सटीक मार्ग कक्षा 12 में हैं; 111 जलमार्ग अधिनियम समसामयिकी से जोड़ें।',
    mains_linkage_en: 'GS-3 multimodal logistics cost reduction and PM Gati Shakti.',
    mains_linkage_hi: 'GS-3 लॉजिस्टिक्स लागत में कमी और पीएम गति शक्ति।',
    standard_alt_en: 'SahiTick Atlas (Ports & Waterways) + IWAI updates.',
    standard_alt_hi: 'SahiTick एटलस + IWAI अद्यतन।',
  }),
  'indian-tribes': selectiveTheme({
    mains_papers: ['GS1_SOCIETY', 'GS1_GEOGRAPHY'],
    books: [
      ref('geo-12-india-people', 'Planning and Sustainable Development in Indian Context', 'Bharmaur (Gaddi) ITDP case study and tribal development geography.', 'भरमौर (गद्दी) जनजातीय विकास केस स्टडी।'),
      ref('soc-12-indian-society', 'Social Institutions: Continuity and Change', 'Tribal classification, integration vs isolation debate, and socio-economic change (Mains).', 'जनजातीय वर्गीकरण व सामाजिक परिवर्तन (Mains)।', { isBeginnerOptional: true }),
    ],
    why_en: 'NCERT gives Mains sociological perspective; exact 75 PVTGs, Andaman tribes, and state-tribe Prelims pairs require Atlas + CA.',
    why_hi: 'NCERT Mains का सामाजिक दृष्टिकोण देती है; 75 PVTG व राज्य-जनजाति मिलान एटलस से पढ़ें।',
    mains_linkage_en: 'GS-1/GS-2 PM-JANMAN for PVTGs, tribal identity, and forest livelihoods.',
    mains_linkage_hi: 'GS-1/GS-2 पीएम-जनमन (PVTG), जनजातीय पहचान और आजीविका।',
    standard_alt_en: 'SahiTick Atlas (Tribes) + Ministry of Tribal Affairs PVTG list.',
    standard_alt_hi: 'SahiTick एटलस (जनजातियाँ) + जनजातीय मंत्रालय सूची।',
  }),
  'geography-general-misc': selectiveTheme({
    mains_papers: ['GS1_GEOGRAPHY'],
    books: [
      ref('geo-11-india', 'India — Location', 'Latitudinal/longitudinal extent, 82.5°E IST meridian (5 states), Tropic of Cancer (8 states), borders.', 'अक्षांश-देशांतर विस्तार, 82.5°E IST रेखा (5 राज्य), कर्क रेखा (8 राज्य) और सीमाएँ।'),
      ref('geo-9-india', 'India — Size and Location', 'Quick location & neighbours summary.', 'स्थिति व पड़ोसी देशों का संक्षिप्त सार।', { isBeginnerOptional: true }),
    ],
    why_en: 'Chapter 1 of Class 11 & 9 India Geography directly answers IST, Tropic of Cancer, and extreme-point Prelims questions.',
    why_hi: 'कक्षा 11 व 9 का अध्याय 1 सीधे IST, कर्क रेखा व भारत के अंतिम बिंदुओं के प्रश्न हल करता है।',
    mains_linkage_en: 'GS-1 India’s central Indian Ocean geostrategic location.',
    mains_linkage_hi: 'GS-1 हिंद महासागर में भारत की केंद्रीय भू-सामरिक स्थिति।',
    standard_alt_en: 'Oxford Student Atlas + SahiTick Atlas (Tropic & IST overlay).',
    standard_alt_hi: 'ऑक्सफोर्ड एटलस + SahiTick एटलस।',
  }),
  'world-straits': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_GEOGRAPHY', 'GS2_IR'],
    why_en: 'NCERT does not map global maritime chokepoints (Hormuz, Bab-el-Mandeb, Malacca, Bosporus, Gibraltar, Kerch, Suez/Panama).',
    why_hi: 'विश्व की सामरिक जलसंधियाँ (होर्मुज, बाब-अल-मंदेब, मलक्का, जिब्राल्टर) NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2 Indo-Pacific maritime security and global energy chokepoints.',
    mains_linkage_hi: 'GS-2 हिंद-प्रशांत समुद्री सुरक्षा व ऊर्जा चोकपॉइंट।',
    standard_alt_en: 'SahiTick World Atlas (Straits & Seas) + Oxford Atlas.',
    standard_alt_hi: 'SahiTick विश्व एटलस (जलसंधियाँ) + ऑक्सफोर्ड एटलस।',
  }),
  'world-seas': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_GEOGRAPHY', 'GS2_IR'],
    why_en: 'Bordering-country drills for Caspian, Black, Red, Mediterranean, Aral, and South China Seas are pure Atlas + Current Affairs.',
    why_hi: 'कैस्पियन, काला, लाल, भूमध्य व दक्षिण चीन सागर के सीमावर्ती देश सीधे एटलस से तैयार करें।',
    mains_linkage_en: 'GS-2 regional geopolitics around Eurasian and Indo-Pacific seas.',
    mains_linkage_hi: 'GS-2 यूरेशियाई व हिंद-प्रशांत सागरों की भू-राजनीति।',
    standard_alt_en: 'SahiTick World Atlas + Map Theory Guide (TARIK/DESSEY/GURT-BR).',
    standard_alt_hi: 'SahiTick विश्व एटलस + मैप सिद्धांत गाइड।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 5: HISTORY & ART/CULTURE (39 themes — 22 MUST, 12 SELECTIVE, 5 SKIP)
  // --------------------------------------------------------------------------
  'indus-valley-civilization': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Bricks, Beads and Bones: The Harappan Civilisation', 'Town planning, Dholavira reservoirs, Lothal, craft trade (Meluhha), seals, and decline theories.', 'नगर नियोजन, धोलावीरा जलाशय, लोथल, व्यापार (मेलुहा), मुहरें और पतन।'),
      ref('art-11-intro', 'Arts of the Indus Valley', 'Dancing Girl, Bearded Priest, Pashupati seal, lost-wax bronze casting, and pottery.', 'नर्तकी, दाढ़ी वाले पुजारी, पशुपति मुहर व लॉस्ट-वैक्स कांस्य तकनीक।'),
      ref('hist-6-8-pasts', 'In the Earliest Cities', 'Quick beginner glossary for Harappan sites.', 'हड़प्पा स्थलों का प्रारंभिक शब्दावली आधार।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Ch. Harappan Culture: Bronze Age Civilisation (towns, agriculture, trade, script, religion).', 'हड़प्पा संस्कृति: नगर नियोजन, कृषि, व्यापार, लिपि व धर्म।'),
    why_en: 'UPSC 2019–2024 IVC questions (Dholavira, absence of iron/horses, seals, beads) are lifted directly from Themes Part I + Fine Arts.',
    why_hi: 'धोलावीरा, मुहरों, मनकों व लोहे के अभाव पर प्रश्न सीधे थीम्स भाग-I व ललित कला से आते हैं।',
    mains_linkage_en: 'GS-1 Harappan urbanism, sanitation engineering, and cultural continuity.',
    mains_linkage_hi: 'GS-1 हड़प्पा नगरीकरण, जल निकासी अभियांत्रिकी व सांस्कृतिक निरंतरता।',
    standard_alt_en: 'R.S. Sharma Old NCERT + SahiTick Atlas (IVC Sites).',
    standard_alt_hi: 'आर.एस. शर्मा पुरानी NCERT + SahiTick एटलस।',
  }),
  'vedic-age': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Kinship, Caste and Class: Early Societies', 'Varna-Jati evolution, Dharmashastras, Stridhana, and social stratification.', 'वर्ण-जाति विकास, धर्मशास्त्र, स्त्रीधन और सामाजिक स्तरीकरण।'),
      ref('hist-6-8-pasts', 'What Books and Burials Tell Us; Kingdoms, Kings and an Early Republic', 'Rig Vedic assemblies (Sabha/Samiti), Megaliths, and Later Vedic janapadas.', 'ऋग्वैदिक सभा/समिति, महापाषाण और उत्तर-वैदिक जनपद।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Rig Vedic vs Later Vedic chapters (pastoralism, iron/PGW transition, Sabha/Samiti, Varna).', 'ऋग्वैदिक बनाम उत्तर-वैदिक काल (पशुचारण, लोहा/PGW, सभा-समिति व वर्ण)।'),
    why_en: 'R.S. Sharma Old NCERT + Class 6/12 NCERTs directly cover Rig vs Later Vedic polity, economy, and terminology tested in Prelims.',
    why_hi: 'ऋग्वैदिक बनाम उत्तर-वैदिक राजव्यवस्था, अर्थव्यवस्था व शब्दावली हेतु आर.एस. शर्मा + कक्षा 6/12 अनिवार्य हैं।',
    mains_linkage_en: 'GS-1 transition from pastoral lineages to territorial states & Varna society.',
    mains_linkage_hi: 'GS-1 पशुचारण से क्षेत्रीय राज्यों व वर्ण समाज में संक्रमण।',
    standard_alt_en: 'R.S. Sharma (Old Class 11 NCERT) + Tamil Nadu Class 11 History.',
    standard_alt_hi: 'आर.एस. शर्मा (पुरानी कक्षा 11 NCERT)।',
  }),
  buddhism: mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Thinkers, Beliefs and Buildings: Cultural Developments', 'Tripitaka, Sangha rules, Hinayana vs Mahayana, Bodhisattvas, and Sanchi/Amaravati patronage.', 'त्रिपिटक, संघ नियम, हीनयान बनाम महायान, बोधिसत्व और स्तूप संरक्षण।'),
      ref('hist-6-8-pasts', 'New Questions and Ideas', 'Four Noble Truths, Eightfold Path, and Upanishads primer.', 'चार आर्य सत्य, अष्टांगिक मार्ग और उपनिषद परिचय।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Jainism and Buddhism chapter (causes of rise, doctrines, Councils, royal patronage, decline).', 'बौद्ध व जैन धर्म अध्याय (उदय के कारण, सिद्धांत, संगीतियाँ व संरक्षण)।'),
    why_en: 'Buddhism is UPSC’s #1 repeat Ancient History theme — Themes Part I & R.S. Sharma anchor sects, texts, and Bodhisattva traps.',
    why_hi: 'बौद्ध धर्म प्राचीन इतिहास का सर्वाधिक पूछा जाने वाला विषय है — संप्रदाय, ग्रंथ व बोधिसत्व सीधे यहीं से तैयार होते हैं।',
    mains_linkage_en: 'GS-1 Buddhist ethics, art patronage, and soft-power spread across Asia.',
    mains_linkage_hi: 'GS-1 बौद्ध नैतिकता, कला संरक्षण व एशिया में सांस्कृतिक प्रसार।',
    standard_alt_en: 'R.S. Sharma + Nitin Singhania (Buddhism sects & councils table).',
    standard_alt_hi: 'आर.एस. शर्मा + नितिन सिंघानिया।',
  }),
  jainism: mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Thinkers, Beliefs and Buildings: Cultural Developments', 'Tirthankaras, universal soul (every object has life!), Ahimsa, and monastic vows.', 'तीर्थंकर, सर्वत्र जीव-आत्मा सिद्धांत, अहिंसा और जैन परंपरा।'),
      ref('hist-6-8-pasts', 'New Questions and Ideas', 'Mahavira’s core vows and Prakrit teachings.', 'महावीर के पंच महाव्रत और प्राकृत उपदेश।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Jainism and Buddhism chapter (Anekantavada, Digambara vs Shvetambara, Councils, literature).', 'जैन धर्म (अनेकांतवाद, दिगंबर-श्वेतांबर, संगीतियाँ व साहित्य)।'),
    why_en: 'UPSC Prelims 2023 directly tested the NCERT line that Jainism believes even stones, rocks, and water possess souls.',
    why_hi: 'UPSC 2023 ने सीधे NCERT की पंक्ति पूछी कि जैन धर्म पत्थर-जल में भी आत्मा मानता है।',
    mains_linkage_en: 'GS-1 Jain philosophical pluralism (Anekantavada), literature, and architecture.',
    mains_linkage_hi: 'GS-1 जैन दर्शन (अनेकांतवाद), साहित्य और स्थापत्य।',
    standard_alt_en: 'R.S. Sharma + Nitin Singhania (Jainism).',
    standard_alt_hi: 'आर.एस. शर्मा + नितिन सिंघानिया।',
  }),
  'mauryan-empire': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Kings, Farmers and Towns: Early States and Economies', 'James Prinsep decipherment, Ashokan Rock/Pillar Edicts, Dhamma Mahamattas, and Arthashastra.', 'जेम्स प्रिंसेप, अशोक के अभिलेख, धम्म महामात्त और अर्थशास्त्र।'),
      ref('art-11-intro', 'Arts of the Mauryan Period', 'Mauryan polished pillars, Sarnath Lion Capital, Didarganj Yakshi, and Barabar Caves (Ajivikas).', 'मौर्य पॉलिश स्तंभ, सारनाथ सिंह शीर्ष, दीदारगंज यक्षी व बराबर गुफाएँ।'),
      ref('hist-6-8-pasts', 'From a Kingdom to an Empire', 'Ashoka’s Kalinga & Dhamma edicts primer.', 'अशोक का कलिंग व धम्म परिचय।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Age of the Mauryas & Significance of Mauryan Rule (administration, Megasthenes, edicts).', 'मौर्य युग (प्रशासन, मेगस्थनीज, अभिलेख व धम्म नीति)।'),
    why_en: 'Directly tested in Prelims 2020–2023 (Ashokan edict locations, Maski/Kanganahalli, Barabar Ajivikas, Arthashastra clauses).',
    why_hi: 'अशोक अभिलेख स्थल, मास्की/कंगनहल्ली व बराबर गुफाएँ सीधे NCERT से पूछी जाती हैं।',
    mains_linkage_en: 'GS-1 Mauryan statecraft, Ashokan Dhamma welfare ethics, and monumental art.',
    mains_linkage_hi: 'GS-1 मौर्य राजत्व, अशोक का धम्म और स्मारकीय कला।',
    standard_alt_en: 'R.S. Sharma + SahiTick Atlas (Ashokan Edicts).',
    standard_alt_hi: 'आर.एस. शर्मा + SahiTick एटलस (अशोक अभिलेख)।',
  }),
  'post-mauryan-dynasties': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Kings, Farmers and Towns; Kinship, Caste and Class', 'Satavahanas (metronymics, land grants), Shakas (Rudradaman Junagadh), Kushanas (gold coins, Devaputra), Guilds (Shrenis).', 'सातवाहन (भूमि अनुदान), शक (जूनागढ़), कुषाण (स्वर्ण सिक्के) व श्रेणी गिल्ड।'),
      ref('art-11-intro', 'Post-Mauryan Trends in Indian Art and Architecture', 'Gandhara, Mathura, Amaravati sculpture & Chaitya-Vihara caves.', 'गांधार, मथुरा व अमरावती मूर्तिकला तथा चैत्य-विहार गुफाएँ।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Central Asian Contacts & Age of the Satavahanas (Indo-Greeks, Shakas, Kushanas, Silk Route).', 'मध्य एशियाई संपर्क (हिंद-यवन, शक, कुषाण, रेशम मार्ग) व सातवाहन युग।'),
    why_en: 'Themes Part I + R.S. Sharma directly cover guilds (Shrenis), land grants, coinage, and Gandhara/Mathura patronage.',
    why_hi: 'श्रेणी गिल्ड, भूमि अनुदान, सिक्के और गांधार/मथुरा कला संरक्षण सीधे यहीं से पूछे जाते हैं।',
    mains_linkage_en: 'GS-1 Indo-Roman trade, cultural syncretism, and Deccan state formation.',
    mains_linkage_hi: 'GS-1 भारत-रोम व्यापार, सांस्कृतिक समन्वय व दक्कन राज्य निर्माण।',
    standard_alt_en: 'R.S. Sharma Old NCERT + Fine Arts Class 11.',
    standard_alt_hi: 'आर.एस. शर्मा + कक्षा 11 ललित कला।',
  }),
  'sangam-age': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Kings, Farmers and Towns: Early States and Economies', 'Chiefdoms of Cheras, Cholas, and Pandyas (Tamilakam), Sangam poems, and Roman trade.', 'चेर, चोल व पांड्य सरदारियाँ (तमिलकम), संगम काव्य व रोमन व्यापार।'),
      ref('hist-6-8-pasts', 'Vital Villages, Thriving Towns; Traders, Kings and Pilgrims', 'Muvendar, Arikamedu, Muziris/Puhar ports, and Vellalar/Uzhavar/Kadaisiyar terms (direct PYQs!).', 'मुवेंदर, अरिकामेडु, वेल्लालर/उझवर/कडैसियार शब्दावली (प्रत्यक्ष PYQs)।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Dawn of History in the Deep South (Megaliths, Chera-Chola-Pandya, Sangam texts, ports).', 'सुदूर दक्षिण का इतिहास (महापाषाण, संगम साहित्य, बंदरगाह व समाज)।'),
    why_en: 'UPSC 2022–2023 Sangam questions (Vattakirutal, Korkai/Puhar/Muchiri, Tamilakam terms) draw heavily from NCERT + TN Class 11.',
    why_hi: 'संगमकालीन बंदरगाह व सामाजिक शब्दावली पर UPSC 2022–2023 प्रश्न NCERT व तमिलनाडु कक्षा 11 से आए हैं।',
    mains_linkage_en: 'GS-1 Sangam literature as a mirror of early South Indian society and maritime economy.',
    mains_linkage_hi: 'GS-1 संगम साहित्य और प्रारंभिक दक्षिण भारतीय समुद्री समाज।',
    standard_alt_en: 'Tamil Nadu Class 11 History (Sangam Age chapter) + R.S. Sharma.',
    standard_alt_hi: 'तमिलनाडु कक्षा 11 इतिहास (संगम काल) + आर.एस. शर्मा।',
  }),
  'gupta-empire': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'Kings, Farmers and Towns: Early States and Economies', 'Prayag Prashasti, Prabhavati Gupta Agrahara land grant, Samantas, and gold coinage.', 'प्रयाग प्रशस्ति, प्रभावती गुप्त अग्रहार अनुदान, सामंत और स्वर्ण मुद्रा।'),
      ref('art-11-intro', 'Post-Mauryan Trends; Temple Architecture and Sculpture', 'Sarnath Buddha, Udayagiri, Deogarh Dashavatara, and early Nagara shrines.', 'सारनाथ बुद्ध, उदयगिरि, देवगढ़ दशावतार और प्रारंभिक नागर मंदिर।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Rise & Growth of Gupta Empire + Life in the Gupta Age (Fa-Hien, Vishti, science, literature).', 'गुप्त साम्राज्य एवं गुप्तकालीन जीवन (फाह्यान, विष्टि, विज्ञान व साहित्य)।'),
    why_en: 'R.S. Sharma + Themes Part I directly anchor Gupta land-measurement terms (Kulyavapa/Dronavapa), Vishti, and classical arts.',
    why_hi: 'गुप्तकालीन भूमि अनुदान, विष्टि, फाह्यान और शास्त्रीय कला-विज्ञान सीधे आर.एस. शर्मा व थीम्स में हैं।',
    mains_linkage_en: 'GS-1 critical evaluation of the Gupta "Golden Age" in art, science, and society.',
    mains_linkage_hi: 'GS-1 गुप्तकालीन "स्वर्ण युग" का कला, विज्ञान व समाज के संदर्भ में मूल्यांकन।',
    standard_alt_en: 'R.S. Sharma Old NCERT + Tamil Nadu Class 11 History.',
    standard_alt_hi: 'आर.एस. शर्मा + तमिलनाडु कक्षा 11 इतिहास।',
  }),
  'post-gupta-dynasties': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-6-8-pasts', 'New Empires and Kingdoms; Kings and Kingdoms', 'Harshavardhana, Pallavas, Chalukyas, Tripartite Struggle, and Imperial Chola Ur/Sabha/Uttaramerur.', 'हर्षवर्धन, पल्लव, चालुक्य, त्रिपक्षीय संघर्ष और चोल उर/सभा/उत्तरमेरुर अभिलेख।'),
      ref('art-11-intro', 'Temple Architecture and Sculpture; Indian Bronze Sculpture', 'Mahabalipuram, Ellora Kailasa, Brihadisvara, and Chola Nataraja bronzes.', 'महाबलीपुरम, एलोरा कैलाश, बृहदीश्वर और चोल नटराज कांस्य।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Harsha & His Times + Formation of New States in Deccan & South + Satish Chandra Imperial Cholas.', 'हर्ष का काल, दक्कन-दक्षिण राज्य (पल्लव/चालुक्य) तथा सतीश चंद्र का चोल अध्याय।'),
    why_en: 'Covers UPSC 2020–2023 favourites: Uttaramerur Sabha elections, Pallava/Chalukya/Rashtrakuta chronology, and Chola bronzes.',
    why_hi: 'उत्तरमेरुर सभा प्रणाली, पल्लव-चालुक्य-राष्ट्रकूट व चोल कांस्य पर प्रीलिम्स प्रश्न सीधे यहीं से बनते हैं।',
    mains_linkage_en: 'GS-1 Chola local self-governance, maritime expansion, and Dravida/Vesara art zenith.',
    mains_linkage_hi: 'GS-1 चोल स्थानीय स्वशासन, समुद्री विस्तार व द्रविड़/बेसर स्थापत्य।',
    standard_alt_en: 'R.S. Sharma + Satish Chandra (Cholas) + Tamil Nadu Class 11.',
    standard_alt_hi: 'आर.एस. शर्मा + सतीश चंद्र (चोल) + तमिलनाडु कक्षा 11।',
  }),
  'delhi-sultanate': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'Through the Eyes of Travellers: Perceptions of Society', 'Ibn Battuta’s vivid account of Tughlaq Delhi, postal system (Uluq/Dawa), and urban trade.', 'इब्न बतूता द्वारा तुगलक दिल्ली, डाक व्यवस्था (उलूक/दावा) व व्यापार का विवरण।'),
      ref('art-11-intro', 'Some Aspects of Indo-Islamic Architecture', 'True arch, dome, pietra dura, Qutb complex, Tughlaq batter walls, and Lodi double domes.', 'मेहराब, गुंबद, कुतुब परिसर, तुगलक और लोदी स्थापत्य।'),
      ref('hist-6-8-pasts', 'The Delhi Sultans', 'Iqta, Muqti, Kharaj, and Alauddin Khalji market/revenue controls.', 'इक्ता, मुक्ति, खराज और अलाउद्दीन के बाजार सुधार।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Delhi Sultanate chapters (Iqta, Diwan-i-Arz/Insha/Kohi, Alauddin reforms, MBT, Firoz Shah).', 'दिल्ली सल्तनत अध्याय (इक्ता, प्रमुख विभाग, अलाउद्दीन, मुहम्मद तुगलक व फिरोज शाह)।'),
    why_en: 'UPSC Prelims 2019–2023 tests Sultanate departments, Iqta terms, Mongol invasions, and Indo-Islamic architecture from Satish Chandra + NCERT.',
    why_hi: 'सल्तनत विभागों, इक्ता प्रणाली, मंगोल आक्रमण व इंडो-इस्लामिक स्थापत्य हेतु सतीश चंद्र + NCERT अनिवार्य हैं।',
    mains_linkage_en: 'GS-1 Sultanate administrative centralisation, agrarian economy, and Indo-Islamic art.',
    mains_linkage_hi: 'GS-1 सल्तनत प्रशासन, कृषि अर्थव्यवस्था और इंडो-इस्लामिक स्थापत्य।',
    standard_alt_en: 'Satish Chandra (Old Class 11 NCERT — Medieval India).',
    standard_alt_hi: 'सतीश चंद्र (पुरानी कक्षा 11 NCERT — मध्यकालीन भारत)।',
  }),
  'mughal-empire': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'Peasants, Zamindars and the State: Agrarian Society and the Mughal Empire', 'Ain-i-Akbari, Khud-kashta/Pahi-kashta, Jins-i-Kamil, Jama/Hasil, Amil-guzar, and Mansabdari.', 'आइन-ए-अकबरी, खुदकाश्त/पाहीकाश्त, जिन्स-ए-कामिल, जमा/हासिल व मनसबदारी।'),
      ref('hist-12-themes-2', 'Kings and Chronicles: The Mughal Courts (Old Theme 9 — Pre-2023 PDF)', 'Akbarnama, Sulh-i-Kul, Ibadat Khana, Mir Bakshi, and imperial atelier paintings.', 'अकबरनामा, सुलह-ए-कुल, मीर बख्शी व मुगल दरबारी चित्रकला।', { isPre2023Dropped: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Mughal Consolidation, Akbar’s Mansabdari/Jagirdari/Dahsala, Cultural & Economic Life.', 'अकबर की मनसबदारी/जागीरदारी/दहसाला व्यवस्था, सुलह-ए-कुल और सांस्कृतिक जीवन।'),
    why_en: 'Old Theme 9 (Mughal Courts) was dropped in 2023–26 — pair Theme 8 with Pre-2023 Theme 9 PDF or Satish Chandra for direct Prelims terms.',
    why_hi: 'पुराना अध्याय 9 (मुगल दरबार) 2023–26 में हटाया गया — थीम 8 के साथ पूर्व-2023 PDF या सतीश चंद्र अवश्य पढ़ें।',
    mains_linkage_en: 'GS-1 Mughal agrarian-military apparatus, religious policy, and composite culture.',
    mains_linkage_hi: 'GS-1 मुगल कृषि-सैन्य प्रशासन, धार्मिक नीति और समन्वयवादी संस्कृति।',
    standard_alt_en: 'Satish Chandra (Old Class 11 NCERT — Medieval India).',
    standard_alt_hi: 'सतीश चंद्र (पुरानी कक्षा 11 NCERT)।',
  }),
  'vijayanagara-empire': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'An Imperial Capital: Vijayanagara', 'Krishnadevaraya, Amara-Nayaka system, Kamalapuram/Hiriya canals, Mahanavami Dibba, Virupaksha & Vitthala temples, foreign travellers.', 'कृष्णदेवराय, अमर-नायक प्रणाली, हिरिया नहर, महानवमी डिब्बा, विठ्ठल मंदिर व विदेशी यात्री।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Age of Vijayanagara and the Bahmanids (polity, Ashtadiggajas, Nayankara, Talikota 1565).', 'विजयनगर एवं बहमनी साम्राज्य (कृष्णदेवराय, अष्टदिग्गज, नायक व्यवस्था व तालीकोटा)।'),
    why_en: 'UPSC Prelims 2016–2023 lifted nearly every Vijayanagara question (Amara-Nayaka, Nuniz/Paes, waterworks, Kalyan Mandapas) verbatim from Theme 7!',
    why_hi: 'विजयनगर के लगभग हर प्रीलिम्स प्रश्न (अमर-नायक, नूनिज़/पेस, जल प्रणाली, कल्याण मंडप) सीधे अध्याय 7 से आए हैं।',
    mains_linkage_en: 'GS-1 Krishnadevaraya’s literary-architectural legacy and Vijayanagara urban hydraulic planning.',
    mains_linkage_hi: 'GS-1 कृष्णदेवराय की साहित्य-स्थापत्य विरासत और हम्पी जल नियोजन।',
    standard_alt_en: 'Satish Chandra Old NCERT + SahiTick Atlas (Hampi).',
    standard_alt_hi: 'सतीश चंद्र + SahiTick एटलस (हम्पी)।',
  }),
  'bhakti-movement': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'Bhakti-Sufi Traditions: Changes in Religious Beliefs and Devotional Texts', 'Alvars/Nayanars, Nalayira Divyaprabandham, Virashaivas (Basavanna), Nirguna vs Saguna, Kabir, Nanak, Mirabai, Sankardev.', 'आलवार/नयनार, वीरशैव (बसवन्ना), निर्गुण बनाम सगुण, कबीर, नानक, मीराबाई व शंकरदेव।'),
      ref('hist-6-8-pasts', 'Devotional Paths to the Divine', 'Concise saint-region-philosophy map.', 'संत, क्षेत्र व दर्शन का संक्षिप्त मानचित्र।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Cultural Development in India (1300–1500) — Bhakti saints, Vedanta Acharyas, social impact.', 'भक्ति आंदोलन — संत परंपरा, वेदांत आचार्य और सामाजिक प्रभाव।'),
    why_en: 'Theme 6 in Class 12 is a literal Prelims question bank for Alvars/Nayanars, Virashaiva vachanas, and Bhakti chronology.',
    why_hi: 'कक्षा 12 अध्याय 6 आलवार/नयनार, वीरशैव वचन और भक्ति कालक्रम के लिए प्रत्यक्ष प्रश्न बैंक है।',
    mains_linkage_en: 'GS-1 Bhakti literature’s role in vernacular languages, caste critique, and cultural unity.',
    mains_linkage_hi: 'GS-1 भक्ति साहित्य का क्षेत्रीय भाषाओं, जाति-सुधार और सांस्कृतिक एकता में योगदान।',
    standard_alt_en: 'Satish Chandra Old NCERT + Nitin Singhania (Bhakti-Sufi).',
    standard_alt_hi: 'सतीश चंद्र + नितिन सिंघानिया।',
  }),
  'sufi-traditions': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'Bhakti-Sufi Traditions: Changes in Religious Beliefs and Devotional Texts', 'Khanqah, Silsila, Chishti aloofness from state vs Suhrawardi, Ziyarat, Sama, Malfuzat/Maktubat.', 'खानकाह, सिलसिला, चिश्ती बनाम सुहरावर्दी, ज़ियारत, समा और मलफूज़ात।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Sufi Movement section (Chishti, Suhrawardi, Naqshbandi, Qadiri, syncretic dialogue with Nathpanthis).', 'सूफ़ी आंदोलन (चिश्ती, सुहरावर्दी, नक्शबंदी व नाथपंथियों से संवाद)।'),
    why_en: 'Chishti khanqah terms (Ziyarat, Sama, Murid, Khalifa) and state relations come straight from Themes Part II.',
    why_hi: 'चिश्ती शब्दावली (ज़ियारत, समा, मुरीद, खानकाह) और राज्य-संबंध सीधे थीम्स भाग-II में हैं।',
    mains_linkage_en: 'GS-1 Sufi syncretism, vernacular poetry (Hindavi/Punjabi), and communal harmony.',
    mains_linkage_hi: 'GS-1 सूफ़ी समन्वयवाद, क्षेत्रीय काव्य और सांप्रदायिक सौहार्द।',
    standard_alt_en: 'Satish Chandra Old NCERT + Nitin Singhania.',
    standard_alt_hi: 'सतीश चंद्र + नितिन सिंघानिया।',
  }),
  'foreign-travellers': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-2', 'Through the Eyes of Travellers; An Imperial Capital: Vijayanagara', 'Al-Biruni (Kitab-ul-Hind), Ibn Battuta (Rihla), Francois Bernier (Crown ownership of land thesis), Conti, Razzaq, Paes, Nuniz.', 'अल-बरूनी (किताब-उल-हिंद), इब्न बतूता (रिहला), बर्नियर, कोंटी, रज्ज़ाक, पेस व नूनिज़।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_SATISH_CHANDRA, 'Supplement Megasthenes/Fa-Hien/Hiuen Tsang (R.S. Sharma) + Medieval travellers (Satish Chandra).', 'मेगस्थनीज/फाह्यान/ह्वेनसांग (आर.एस. शर्मा) + मध्यकालीन यात्री (सतीश चंद्र)।'),
    why_en: 'Themes Part II dedicates an entire chapter to Al-Biruni, Ibn Battuta & Bernier — direct source for repeated Prelims PYQs.',
    why_hi: 'थीम्स भाग-II का पूरा अध्याय अल-बरूनी, इब्न बतूता व बर्नियर पर है — बार-बार प्रीलिम्स में पूछा जाता है।',
    mains_linkage_en: 'GS-1 reconstructing Indian social/economic history through foreign travellers’ accounts.',
    mains_linkage_hi: 'GS-1 विदेशी यात्रियों के वृत्तांतों से भारतीय समाज व अर्थव्यवस्था का पुनर्निर्माण।',
    standard_alt_en: 'Chronological Traveller–Patron–Book summary chart + R.S. Sharma.',
    standard_alt_hi: 'यात्री–शासक–ग्रंथ कालक्रम तालिका + आर.एस. शर्मा।',
  }),
  'historical-terms': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-1', 'All 4 Themes (Side-boxes & Glossaries)', 'Gahapati, Vellalar, Agrahara, Shreni, Parivrajaka, Shramana, Vishti, Kulyavapa.', 'गहपति, वेल्लालर, अग्रहार, श्रेणी, परिव्राजक, श्रमण, विष्टि व कुल्यवाप।'),
      ref('hist-12-themes-2', 'All Themes (Agrarian & Court Glossaries)', 'Khud-kashta, Pahi-kashta, Jama, Hasil, Amara-Nayaka, Hundi, Araghatta.', 'खुदकाश्त, पाहीकाश्त, जमा, हासिल, अमर-नायक, हुंडी व अरघट्ट।'),
      ref('hist-6-8-pasts', 'Our Pasts I & II Boxes', 'Direct Prelims box-words (Pattakila, Mahattara, Ur, Sabha, Vetti, Kadamai).', 'सीधे प्रीलिम्स बॉक्स शब्द (महत्तर, पट्टकिल, उर, सभा, वेट्टी)।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Glossary & administrative chapters of R.S. Sharma (Ancient) + Satish Chandra (Medieval).', 'आर.एस. शर्मा व सतीश चंद्र के प्रशासनिक एवं आर्थिक शब्दावली खंड।'),
    why_en: 'Almost every single "What did term X denote?" UPSC Prelims PYQ (2016–2024) comes straight out of NCERT margin boxes and Old NCERTs.',
    why_hi: '"शब्द X किससे संबंधित था?" वाले लगभग सभी प्रीलिम्स प्रश्न सीधे NCERT बॉक्स और पुरानी NCERT से आते हैं।',
    mains_linkage_en: 'GS-1 using precise primary historical terminology in Ancient/Medieval answers.',
    mains_linkage_hi: 'GS-1 उत्तरों में सटीक प्राथमिक ऐतिहासिक शब्दावली का प्रयोग।',
    standard_alt_en: 'PYQ Historical Glossary compilation + R.S. Sharma/Satish Chandra.',
    standard_alt_hi: 'PYQ ऐतिहासिक शब्दावली संकलन + आर.एस. शर्मा/सतीश चंद्र।',
  }),
  'temple-architecture': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('art-11-intro', 'Temple Architecture and Sculpture; Some Aspects of Indo-Islamic Architecture', 'Nagara (Rekha-Prasada/Phamsana/Valabhi, Panchayatan) vs Dravida (Vimana/Gopuram) vs Vesara, Chola, Hoysala, Indo-Islamic.', 'नागर, द्रविड़ (विमान/गोपुरम) व बेसर शैली, चोल, होयसल तथा इंडो-इस्लामिक स्थापत्य।'),
    ],
    why_en: 'Class 11 Fine Arts Ch. 6 is the #1 non-negotiable book for Indian temple architecture in both Prelims and GS-1 Mains.',
    why_hi: 'कक्षा 11 ललित कला का अध्याय 6 मंदिर स्थापत्य के लिए प्रीलिम्स व GS-1 दोनों में अनिवार्य है।',
    mains_linkage_en: 'GS-1 regional evolution of Nagara, Dravida, Vesara, and Hoysala temples.',
    mains_linkage_hi: 'GS-1 नागर, द्रविड़, बेसर और होयसल मंदिर शैलियों का क्षेत्रीय विकास।',
    standard_alt_en: 'Nitin Singhania (Indian Architecture) + CCRT website.',
    standard_alt_hi: 'नितिन सिंघानिया (भारतीय स्थापत्य) + CCRT।',
  }),
  'rock-cut-caves': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('art-11-intro', 'Arts of the Mauryan Period; Post-Mauryan Trends; Later Mural Traditions', 'Barabar (Ajivikas), Ajanta (Buddhist), Ellora (Buddhist-Hindu-Jain, Kailasa), Elephanta, Karla/Bhaja, Udayagiri-Khandagiri.', 'बराबर (आजीवक), अजंता (बौद्ध), एलोरा (तीनों धर्म), एलीफेंटा व कार्ला-भाजा गुफाएँ।'),
    ],
    why_en: 'Exact cave patronage, religious affiliation, and Waghora-river Ajanta details come verbatim from Class 11 Fine Arts.',
    why_hi: 'गुफाओं के संरक्षक, धार्मिक संबद्धता और अजंता-एलोरा विवरण सीधे कक्षा 11 ललित कला में हैं।',
    mains_linkage_en: 'GS-1 rock-cut architecture as India’s earliest surviving artistic and religious chronicle.',
    mains_linkage_hi: 'GS-1 शैलकृत स्थापत्य का ऐतिहासिक एवं धार्मिक महत्व।',
    standard_alt_en: 'Nitin Singhania (Rock-Cut Architecture) + SahiTick Atlas.',
    standard_alt_hi: 'नितिन सिंघानिया + SahiTick एटलस।',
  }),
  'buddhist-stupas': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('art-11-intro', 'Arts of the Mauryan Period; Post-Mauryan Trends in Indian Art and Architecture', 'Anda, Harmika, Yashti, Chhatra, Vedika, Toranas; Sanchi, Bharhut, Amaravati, Nagarjunakonda.', 'अंड, हर्मिका, यष्टि, वेदिका, तोरण; साँची, भरहुत, अमरावती व नागार्जुनकोंडा।'),
      ref('hist-12-themes-1', 'Thinkers, Beliefs and Buildings: Cultural Developments', 'Why Sanchi survived while Amaravati did not; pre-Buddhist stupa roots (UPSC 2023!).', 'साँची का संरक्षण और पूर्व-बौद्ध स्तूप परंपरा (UPSC 2023)।'),
    ],
    why_en: 'UPSC Prelims 2023 directly tested pre-Buddhist stupa origins and Dhanyakataka/Amaravati straight from these two chapters.',
    why_hi: 'UPSC 2023 ने पूर्व-बौद्ध स्तूप परंपरा और धान्यकटक/अमरावती सीधे इन दो अध्यायों से पूछे थे।',
    mains_linkage_en: 'GS-1 Buddhist stupa symbolism, narrative Jataka reliefs, and patronage networks.',
    mains_linkage_hi: 'GS-1 बौद्ध स्तूप प्रतीकवाद, जातक कथाएँ और संरक्षण नेटवर्क।',
    standard_alt_en: 'Nitin Singhania + SahiTick Atlas (Buddhist Sites).',
    standard_alt_hi: 'नितिन सिंघानिया + SahiTick एटलस।',
  }),
  'indian-sculpture': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('art-11-intro', 'Arts of the Indus Valley; Post-Mauryan Trends; Indian Bronze Sculpture', 'Gandhara vs Mathura vs Amaravati schools, Sarnath Gupta style, and Chola lost-wax bronzes (Nataraja).', 'गांधार, मथुरा व अमरावती मूर्तिकला, सारनाथ गुप्त शैली और चोल कांस्य नटराज।'),
    ],
    why_en: 'Class 11 Fine Arts photographs and material/iconography contrasts directly solve UPSC sculpture questions.',
    why_hi: 'कक्षा 11 ललित कला की सामग्री व प्रतिमा-विज्ञान तुलना सीधे मूर्तिकला के प्रश्न हल करती है।',
    mains_linkage_en: 'GS-1 Greco-Roman influence on Gandhara vs indigenous Mathura & Chola bronze perfection.',
    mains_linkage_hi: 'GS-1 गांधार पर यूनानी-रोमन प्रभाव बनाम मथुरा व चोल कांस्य कला।',
    standard_alt_en: 'Nitin Singhania (Indian Sculpture).',
    standard_alt_hi: 'नितिन सिंघानिया (भारतीय मूर्तिकला)।',
  }),
  'indian-paintings': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('art-11-intro', 'Prehistoric Rock Paintings; Later Mural Traditions', 'Bhimbetka, Ajanta, Bagh, Badami, Sittanavasal, Ellora, and Lepakshi mural traditions.', 'भीमबेटका, अजंता, बाघ, बादामी, सित्तनवासल व लेपाक्षी भित्तिचित्र।'),
    ],
    why_en: 'Fine Arts Class 11 anchors prehistoric & mural traditions cleanly; supplement Mughal/Rajput/Pahari miniatures & folk styles via Nitin Singhania.',
    why_hi: 'प्रागैतिहासिक व भित्तिचित्र कक्षा 11 ललित कला में श्रेष्ठ हैं; लघुचित्र व लोक कला नितिन सिंघानिया से जोड़ें।',
    mains_linkage_en: 'GS-1 continuity from Bhimbetka rock art through Ajanta murals to Pahari miniatures.',
    mains_linkage_hi: 'GS-1 भीमबेटका से अजंता व पहाड़ी लघुचित्रों तक भारतीय चित्रकला की निरंतरता।',
    standard_alt_en: 'Nitin Singhania (Indian Paintings — Miniatures & Folk) + CCRT.',
    standard_alt_hi: 'नितिन सिंघानिया (भारतीय चित्रकला) + CCRT।',
  }),
  'indian-philosophy': mustTheme({
    mains_papers: ['GS1_HISTORY_CULTURE', 'GS4_ETHICS_ESSAY'],
    books: [
      ref('hist-12-themes-1', 'Thinkers, Beliefs and Buildings: Cultural Developments', 'Ajivikas (Fatalism), Lokayata/Charvaka (Materialism), Upanishadic debates, and heterodox traditions.', 'आजीवक, लोकायत/चार्वाक, उपनिषद और नास्तिक दर्शन परंपराएँ।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_RS_SHARMA, 'Legacy in Science & Civilisation — Six Orthodox Schools (Shad-Darshana) & Charvaka.', 'षड्दर्शन (सांख्य, योग, न्याय, वैशेषिक, मीमांसा, वेदांत) व चार्वाक।'),
    why_en: 'R.S. Sharma + Themes Part I concisely contrast the 6 Orthodox schools and Ajivika/Charvaka materialism tested in Prelims.',
    why_hi: 'षड्दर्शन व आजीवक/चार्वाक भौतिकवाद का संक्षिप्त अंतर आर.एस. शर्मा व थीम्स भाग-I में स्पष्ट है।',
    mains_linkage_en: 'GS-1 philosophical heritage and GS-4 Indian ethical schools.',
    mains_linkage_hi: 'GS-1 भारतीय दार्शनिक विरासत एवं GS-4 भारतीय नीतिशास्त्र।',
    standard_alt_en: 'R.S. Sharma + Nitin Singhania (Schools of Philosophy).',
    standard_alt_hi: 'आर.एस. शर्मा + नितिन सिंघानिया।',
  }),
  'british-expansion': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Colonialism and the Countryside: Exploring Official Archives', 'Early Company rule consolidation in Bengal and Deccan.', 'बंगाल व दक्कन में ईस्ट इंडिया कंपनी शासन का विस्तार।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, '18th-Century India & British Expansion (Plassey, Buxar, Subsidiary Alliance, Doctrine of Lapse).', '18वीं सदी व ब्रिटिश विस्तार (प्लासी, बक्सर, सहायक संधि, व्यपगत सिद्धांत)।'),
    why_en: 'Use Spectrum as primary Prelims chronology; Bipan Chandra enriches Mains GS-1 analytical narrative.',
    why_hi: 'प्रीलिम्स कालक्रम हेतु स्पेक्ट्रम प्रमुख रखें; Mains GS-1 विश्लेषण हेतु बिपन चंद्र उपयोगी हैं।',
    mains_linkage_en: 'GS-1 causes of 18th-century fragmentation and Company conquest.',
    mains_linkage_hi: 'GS-1 18वीं सदी का विखंडन और कंपनी विजय के कारण।',
    standard_alt_en: 'Spectrum (A Brief History of Modern India — Rajiv Ahir).',
    standard_alt_hi: 'स्पेक्ट्रम (आधुनिक भारत का इतिहास — राजीव अहीर)।',
  }),
  'british-land-revenue': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Colonialism and the Countryside: Exploring Official Archives', 'Permanent Settlement (Sunset Law, Jotedars, Fifth Report), Ryotwari (Deccan), and Santhal Damin-i-Koh.', 'स्थायी बंदोबस्त (सूर्यास्त कानून, जोतदार, पाँचवीं रिपोर्ट) व रैयतवाड़ी।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Economic Impact of British Rule (Permanent/Ryotwari/Mahalwari, Deindustrialisation, Drain of Wealth).', 'ब्रिटिश शासन का आर्थिक प्रभाव (भू-राजस्व व्यवस्थाएँ, अनौद्योगीकरण, धन निष्कासन)।'),
    why_en: 'Class 12 Theme 10’s boxes (Jotedars, Fifth Report, Sunset Law) are direct Prelims favourites alongside Spectrum.',
    why_hi: 'कक्षा 12 अध्याय 10 के जोतदार, पाँचवीं रिपोर्ट व सूर्यास्त कानून सीधे प्रीलिम्स में आते हैं।',
    mains_linkage_en: 'GS-1 colonial agrarian distress, commercialisation, and drain of wealth.',
    mains_linkage_hi: 'GS-1 औपनिवेशिक कृषि संकट, वाणिज्यीकरण और धन निष्कासन।',
    standard_alt_en: 'Spectrum (Modern India) + Bipan Chandra.',
    standard_alt_hi: 'स्पेक्ट्रम + बिपन चंद्र।',
  }),
  'socio-religious-reforms': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE', 'GS1_SOCIETY'],
    books: [
      ref('hist-6-8-pasts', 'Class 8 Our Pasts III: Women, Caste and Reform', 'Beginner overview of Rammohun Roy, Vidyasagar, Phule, Periyar, and Ambedkar.', 'राममोहन राय, विद्यासागर, फुले, पेरियार व आंबेडकर का प्रारंभिक सार।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Social and Cultural Awakening in the First Half of 19th Century & Socio-Religious Reforms.', '19वीं सदी का सामाजिक-धार्मिक सुधार आंदोलन (ब्रह्म, आर्य, सत्यशोधक समाज)।'),
    why_en: 'Dense founder–journal–act lists are best mastered from Spectrum; Bipan Chandra provides crisp Mains synthesis.',
    why_hi: 'संस्थापक–पत्रिका–अधिनियम सूचियाँ स्पेक्ट्रम से पढ़ें; Mains विश्लेषण हेतु बिपन चंद्र देखें।',
    mains_linkage_en: 'GS-1 19th-century renaissance, women’s emancipation, and anti-caste movements.',
    mains_linkage_hi: 'GS-1 19वीं सदी का पुनर्जागरण, महिला उत्थान और जाति-विरोधी आंदोलन।',
    standard_alt_en: 'Spectrum (Socio-Religious Reform Movements — both chapters).',
    standard_alt_hi: 'स्पेक्ट्रम (सामाजिक-धार्मिक सुधार आंदोलन)।',
  }),
  'revolt-of-1857': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Rebels and the Raj: The Revolt of 1857 and its Representations', 'Awadh annexation, Azamgarh Proclamation, Shah Mal, Maulvi Ahmadullah, and British visual narratives.', 'अवध विलय, आजमगढ़ उद्घोषणा, शाह मल, मौलवी अहमदुल्लाह और विद्रोह का स्वरूप।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'The Revolt of 1857 (causes, storm centres, weaknesses, 1858 Act & army reorganisation).', '1857 का विद्रोह (कारण, केंद्र, सीमाएँ व 1858 परिवर्तन)।'),
    why_en: 'Theme 11 adds high-yield NCERT figures (Shah Mal, Gonoo, Azamgarh Proclamation); pair with Spectrum for leaders/aftermath.',
    why_hi: 'अध्याय 11 से शाह मल व आजमगढ़ उद्घोषणा जैसे तथ्य मिलते हैं; समग्र तैयारी स्पेक्ट्रम से करें।',
    mains_linkage_en: 'GS-1 nature of 1857 and post-1858 shift in British administrative/military policy.',
    mains_linkage_hi: 'GS-1 1857 का स्वरूप और 1858 के बाद ब्रिटिश नीतिगत बदलाव।',
    standard_alt_en: 'Spectrum (The Revolt of 1857) + Bipan Chandra.',
    standard_alt_hi: 'स्पेक्ट्रम (1857 का विद्रोह) + बिपन चंद्र।',
  }),
  'tribal-uprisings': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Colonialism and the Countryside: Exploring Official Archives', 'Paharias vs Santhals, Damin-i-Koh, and Santhal Hul (1855–56).', 'पहाड़िया बनाम संथाल, दामिन-ए-कोह और संथाल हूल (1855–56)।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Civil Rebellions & Tribal Uprisings (Santhal, Munda Ulgulan, Kol, Rampa).', 'नागरिक व जनजातीय विद्रोह (संथाल, मुंडा उलगुलान, कोल, रंपा)।'),
    why_en: 'Theme 10 covers Santhal Hul & Damin-i-Koh in depth; full chronological table of Kol/Bhil/Munda/Rampa comes from Spectrum.',
    why_hi: 'अध्याय 10 में संथाल हूल व दामिन-ए-कोह विस्तृत है; संपूर्ण जनजातीय विद्रोह तालिका स्पेक्ट्रम से पढ़ें।',
    mains_linkage_en: 'GS-1 forest-land alienation and indigenous anti-colonial resistance.',
    mains_linkage_hi: 'GS-1 वन-भूमि अधिकार हनन और जनजातीय प्रतिरोध।',
    standard_alt_en: 'Spectrum (People’s Resistance Against British Before & After 1857).',
    standard_alt_hi: 'स्पेक्ट्रम (जनजातीय व नागरिक विद्रोह)।',
  }),
  'peasant-movements': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Colonialism and the Countryside; Mahatma Gandhi and the Nationalist Movement', 'Deccan Riots (1875), Limitation Law, Champaran, Kheda, and Bardoli Satyagraha.', 'दक्कन दंगे (1875), चंपारण, खेड़ा और बारदोली सत्याग्रह।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Peasant Movements (Indigo, Pabna, Deccan Riots, Kisan Sabhas, Tebhaga, Telangana).', 'किसान आंदोलन (नील, पाबना, दक्कन, किसान सभा, तेभागा)।'),
    why_en: 'Theme 10 directly covers the Deccan Riots Commission; Spectrum consolidates all 19th–20th century peasant movements.',
    why_hi: 'दक्कन दंगा आयोग अध्याय 10 में है; सभी किसान आंदोलनों का संकलन स्पेक्ट्रम से पढ़ें।',
    mains_linkage_en: 'GS-1 shift from localized 19th-century peasant revolts to organized 20th-century Kisan Sabhas.',
    mains_linkage_hi: 'GS-1 19वीं से 20वीं सदी तक किसान आंदोलनों के स्वरूप में बदलाव।',
    standard_alt_en: 'Spectrum (Peasant Movements 1857–1947).',
    standard_alt_hi: 'स्पेक्ट्रम (किसान आंदोलन)।',
  }),
  'swadeshi-movement': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Mahatma Gandhi and the Nationalist Movement', 'Brief backdrop of 1905 Swadeshi & Lal-Bal-Pal before Gandhi’s return.', '1905 स्वदेशी व लाल-बाल-पाल की संक्षिप्त पृष्ठभूमि।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Nationalist Movement 1905–1918 (Partition of Bengal, Swadeshi, Surat Split, Home Rule, Lucknow Pact).', 'राष्ट्रीय आंदोलन 1905–1918 (बंगाल विभाजन, स्वदेशी, सूरत फूट, होमरूल, लखनऊ समझौता)।'),
    why_en: 'Spectrum is primary for Prelims (Samitis, National Council of Education, Surat Split, Home Rule); Bipan Chandra aids Mains analysis.',
    why_hi: 'प्रीलिम्स तथ्यों (समितियाँ, सूरत फूट, होमरूल) हेतु स्पेक्ट्रम प्रमुख है; Mains हेतु बिपन चंद्र देखें।',
    mains_linkage_en: 'GS-1 emergence of mass mobilisation, indigenous industry, and Moderate–Extremist debates.',
    mains_linkage_hi: 'GS-1 जन-आंदोलन का उदय, स्वदेशी उद्योग और नरमपंथी–गरमपंथी बहस।',
    standard_alt_en: 'Spectrum (Era of Militant Nationalism 1905–1918).',
    standard_alt_hi: 'स्पेक्ट्रम (उग्र राष्ट्रवाद का युग 1905–1918)।',
  }),
  'gandhian-movements': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Mahatma Gandhi and the Nationalist Movement: Civil Disobedience and Beyond', 'BHU speech, Champaran, Non-Cooperation, Salt March (Dandi), Round Table Conferences, Quit India.', 'BHU भाषण, चंपारण, असहयोग, दांडी मार्च, गोलमेज सम्मेलन और भारत छोड़ो।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Struggle for Swaraj I & II (1919–1947: NCM, CDM, Poona Pact, Individual Satyagraha, Quit India).', 'स्वराज संघर्ष (1919–1947: असहयोग, सविनय अवज्ञा, पूना पैक्ट, भारत छोड़ो)।'),
    why_en: 'Theme 13 offers rich Gandhian quotes & Salt March details; Spectrum remains essential for dense chronological Prelims questions.',
    why_hi: 'अध्याय 13 में गांधीवादी उद्धरण व दांडी मार्च विवरण श्रेष्ठ हैं; प्रीलिम्स कालक्रम हेतु स्पेक्ट्रम साथ रखें।',
    mains_linkage_en: 'GS-1 Gandhian mass strategy (Struggle–Truce–Struggle), constructive work, and inclusivity.',
    mains_linkage_hi: 'GS-1 गांधीवादी जन-रणनीति, रचनात्मक कार्यक्रम और समावेशिता।',
    standard_alt_en: 'Spectrum (Era of Mass Nationalism 1919–1947).',
    standard_alt_hi: 'स्पेक्ट्रम (जन-राष्ट्रवाद का युग 1919–1947)।',
  }),
  'revolutionary-nationalism': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Mahatma Gandhi and the Nationalist Movement', 'Contextual linkage with 1920s–30s youth radicalisation.', '1920–30 के दशक की क्रांतिकारी पृष्ठभूमि।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Revolutionary Terrorism, Ghadar, HSRA (Bhagat Singh), Chittagong Raid, and Left/Socialist rise.', 'गदर पार्टी, HSRA (भगत सिंह), चटगाँव कांड और समाजवादी धारा।'),
    why_en: 'Ghadar, Anushilan/Jugantar, HRA/HSRA, and Chittagong Armoury details are far more systematically covered in Spectrum + Bipan Chandra.',
    why_hi: 'गदर, अनुशीलन, HSRA और चटगाँव शस्त्रागार कांड हेतु स्पेक्ट्रम + बिपन चंद्र श्रेष्ठ हैं।',
    mains_linkage_en: 'GS-1 ideological evolution of revolutionaries from individual heroism to socialist mass politics.',
    mains_linkage_hi: 'GS-1 क्रांतिकारियों का व्यक्तिगत वीरता से समाजवादी जन-राजनीति की ओर विकास।',
    standard_alt_en: 'Spectrum (Revolutionary Activities Phase I & II).',
    standard_alt_hi: 'स्पेक्ट्रम (क्रांतिकारी गतिविधियाँ चरण I व II)।',
  }),
  'indian-national-army': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Mahatma Gandhi and the Nationalist Movement', '1940s nationalist upsurge & wartime context.', '1940 के दशक का राष्ट्रीय उभार संदर्भ।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Subhas Chandra Bose, Azad Hind Fauj (INA), Red Fort Trials, and RIN Mutiny 1946.', 'सुभाष चंद्र बोस, आज़ाद हिंद फौज, लाल किला मुकदमे और 1946 नौसेना विद्रोह।'),
    why_en: 'Exact INA facts (Mohan Singh, Rash Behari Bose, Rani Jhansi Regiment, Red Fort defence lawyers) come from Spectrum.',
    why_hi: 'INA के सटीक तथ्य (मोहन सिंह, रास बिहारी बोस, लाल किला बचाव पक्ष) स्पेक्ट्रम से पढ़ें।',
    mains_linkage_en: 'GS-1 impact of INA & post-war upsurges on eroding British loyalty in Indian armed forces.',
    mains_linkage_hi: 'GS-1 भारतीय सेना में ब्रिटिश निष्ठा तोड़ने में INA व मुकदमों की भूमिका।',
    standard_alt_en: 'Spectrum (Post-War National Scenario & INA).',
    standard_alt_hi: 'स्पेक्ट्रम (युद्धोत्तर परिदृश्य व INA)।',
  }),
  'constitutional-acts-modern': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE', 'GS2_POLITY_GOV'],
    books: [
      ref('hist-12-themes-3', 'Framing the Constitution: The Beginning of a New Era', 'Objectives Resolution, Constituent Assembly debates on federalism, separate electorates, and language.', 'उद्देश्य प्रस्ताव, संविधान सभा की बहसें (संघवाद, पृथक निर्वाचक मंडल, भाषा)।'),
      ref('pol-11-constitution', 'Constitution: Why and How?', 'Constituent Assembly legitimacy and institutional borrowing.', 'संविधान सभा की वैधता और संवैधानिक प्रावधान।'),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Constitutional developments from 1773 Regulating Act through 1919/1935 Acts to Cabinet Mission.', '1773 से 1919/1935 अधिनियमों व कैबिनेट मिशन तक संवैधानिक विकास।'),
    why_en: 'Theme 15 is gold for Constituent Assembly debates; clause-by-clause 1773–1947 Acts must come from Laxmikanth Ch. 1 + Spectrum.',
    why_hi: 'संविधान सभा बहसों हेतु अध्याय 15 श्रेष्ठ है; 1773–1947 अधिनियमों के प्रावधान लक्ष्मीकांत अ. 1 + स्पेक्ट्रम से पढ़ें।',
    mains_linkage_en: 'GS-1/GS-2 constitutional continuity from 1935 Act to the 1950 Constitution.',
    mains_linkage_hi: 'GS-1/GS-2 1935 अधिनियम से 1950 के संविधान तक निरंतरता।',
    standard_alt_en: 'M. Laxmikanth (Ch. 1 Historical Background) + Spectrum.',
    standard_alt_hi: 'एम. लक्ष्मीकांत (अध्याय 1 ऐतिहासिक पृष्ठभूमि) + स्पेक्ट्रम।',
  }),
  'governors-general-viceroys': selectiveTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    books: [
      ref('hist-12-themes-3', 'Colonialism and the Countryside; Rebels and the Raj', 'Cornwallis Permanent Settlement and Dalhousie annexations context.', 'कॉर्नवालिस स्थायी बंदोबस्त और डलहौजी विलय नीति संदर्भ।', { isBeginnerOptional: true }),
    ],
    old_history_alt: oldAlt(OLD_ALT_BIPAN_CHANDRA, 'Administrative & policy tracks of Bentinck, Dalhousie, Lytton, Ripon, Curzon, and Mountbatten.', 'बेंटिंक, डलहौजी, लिटन, रिपन, कर्जन व माउंटबेटन की नीतियाँ।'),
    why_en: 'UPSC Prelims attribution questions (Ilbert Bill, Vernacular Press Act, Local Self-Govt, Universities Act) are best revised via Spectrum’s Viceroy Appendix.',
    why_hi: 'वायसराय नीति मिलान (इल्बर्ट बिल, वर्नाक्यूलर प्रेस एक्ट) हेतु स्पेक्ट्रम परिशिष्ट सर्वोत्तम है।',
    mains_linkage_en: 'GS-1 Curzon’s imperial policies, Ripon’s local governance, and colonial administrative evolution.',
    mains_linkage_hi: 'GS-1 कर्जन की साम्राज्यवादी नीतियाँ और औपनिवेशिक प्रशासनिक विकास।',
    standard_alt_en: 'Spectrum (Appendix: Governors-General and Viceroys of India).',
    standard_alt_hi: 'स्पेक्ट्रम (गवर्नर-जनरल एवं वायसराय परिशिष्ट)।',
  }),
  'classical-dances': skipTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'The 8 Sangeet Natak Akademi classical dances (origin, mudras, costumes, exponents) are not covered systematically in NCERT.',
    why_hi: '8 शास्त्रीय नृत्यों की मुद्राएँ, विशेषताएँ व उद्गम NCERT में व्यवस्थित नहीं हैं।',
    mains_linkage_en: 'GS-1 intangible performing arts heritage and regional cultural traditions.',
    mains_linkage_hi: 'GS-1 शास्त्रीय नृत्य विरासत और क्षेत्रीय सांस्कृतिक परंपराएँ।',
    standard_alt_en: 'CCRT Performing Arts + Nitin Singhania (Indian Dance Forms).',
    standard_alt_hi: 'CCRT वेबसाइट + नितिन सिंघानिया (भारतीय नृत्य)।',
  }),
  'indian-classical-music': skipTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'Hindustani (Dhrupad/Khayal/Gharanas) vs Carnatic (Kriti, Musical Trinity) distinctions require CCRT/Nitin Singhania.',
    why_hi: 'हिंदुस्तानी (ध्रुपद/ख्याल) बनाम कर्नाटक संगीत (त्रिमूर्ति) हेतु CCRT/नितिन सिंघानिया पढ़ें।',
    mains_linkage_en: 'GS-1 Bhakti–Court patronage synthesis in Indian classical music.',
    mains_linkage_hi: 'GS-1 भारतीय शास्त्रीय संगीत में भक्ति व दरबारी संरक्षण का संगम।',
    standard_alt_en: 'CCRT Music section + Nitin Singhania (Indian Music).',
    standard_alt_hi: 'CCRT संगीत + नितिन सिंघानिया।',
  }),
  'unesco-heritage': skipTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'Recent Indian World Heritage inscriptions (Moidams, Hoysalas, Santiniketan, Dholavira, Ramappa) and Intangible Heritage are pure CA + CCRT.',
    why_hi: 'नवीनतम यूनेस्को स्थल (मोइदाम्स, होयसल, शांतिनिकेतन, रामाप्पा) समसामयिकी के विषय हैं।',
    mains_linkage_en: 'GS-1 heritage conservation, cultural tourism, and global soft power.',
    mains_linkage_hi: 'GS-1 धरोहर संरक्षण, सांस्कृतिक पर्यटन और सॉफ्ट पावर।',
    standard_alt_en: 'UNESCO India list + SahiTick Atlas + Current Affairs.',
    standard_alt_hi: 'यूनेस्को भारत सूची + SahiTick एटलस + समसामयिकी।',
  }),
  'classical-literature': skipTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'Comprehensive Author–Work matching (Kalidasa, Vishakhadatta, Bhasa, Shudraka, Ashvaghosha, Banabhatta) and Classical Language criteria need a dedicated reference table.',
    why_hi: 'प्रमुख प्राचीन लेखक–ग्रंथ मिलान व शास्त्रीय भाषा मानदंड हेतु मानक कला-संस्कृति संकलन पढ़ें।',
    mains_linkage_en: 'GS-1 Sanskrit, Prakrit, Pali, and Tamil literary heritage.',
    mains_linkage_hi: 'GS-1 संस्कृत, प्राकृत, पाली व तमिल साहित्यिक विरासत।',
    standard_alt_en: 'Nitin Singhania (Indian Literature & Languages) + Classical Languages CA.',
    standard_alt_hi: 'नितिन सिंघानिया (भारतीय साहित्य) + समसामयिकी।',
  }),
  'history-general-misc': skipTheme({
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'Modern newspapers/organisations tables, GI-tagged crafts, and miscellaneous cultural trivia come from Spectrum Appendices + CA.',
    why_hi: 'आधुनिक समाचार-पत्र, संगठन, GI टैग व विविध सांस्कृतिक तथ्य स्पेक्ट्रम परिशिष्ट व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-1 press role in freedom struggle and GI craft livelihoods.',
    mains_linkage_hi: 'GS-1 स्वतंत्रता संग्राम में प्रेस की भूमिका और GI शिल्प।',
    standard_alt_en: 'Spectrum Appendices + Current Affairs GI Tags.',
    standard_alt_hi: 'स्पेक्ट्रम परिशिष्ट + GI टैग समसामयिकी।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 6: SCIENCE & TECHNOLOGY (26 themes — 4 MUST, 0 SELECTIVE, 22 SKIP)
  // --------------------------------------------------------------------------
  'infectious-diseases': mustTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM', 'GS2_POLITY_GOV'],
    books: [
      ref('sci-6-10-selective', 'Class 8: Microorganisms — Friend and Foe; Class 9: Why Do We Fall Ill (Pre-2023 PDF)', 'Bacteria vs Virus vs Protozoa vs Fungi disease classification, vectors, and why antibiotics fail on viruses.', 'जीवाणु, विषाणु, प्रोटोजोआ व कवक जनित रोग, वाहक और विषाणु पर एंटीबायोटिक क्यों विफल होते हैं।', { isPre2023Dropped: true }),
    ],
    why_en: 'UPSC Prelims repeatedly tests basic pathogen–disease traps (e.g., Tuberculosis/Kala-azar/Dengue/Malaria) anchored in Class 8–9 Science.',
    why_hi: 'विषाणु/जीवाणु/प्रोटोजोआ जनित रोगों के क्लासिक प्रीलिम्स ट्रैप कक्षा 8–9 विज्ञान से सीधे हल होते हैं।',
    mains_linkage_en: 'GS-2/GS-3 public health disease burden, One Health, and zoonotic preparedness.',
    mains_linkage_hi: 'GS-2/GS-3 जनस्वास्थ्य रोग नियंत्रण और वन हेल्थ।',
    standard_alt_en: 'WHO/MoHFW disease briefs + Current Affairs (Neglected Tropical Diseases).',
    standard_alt_hi: 'WHO/स्वास्थ्य मंत्रालय सारांश + समसामयिकी।',
  }),
  'applied-physics': mustTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('sci-6-10-selective', 'Class 10: Light — Reflection and Refraction; The Human Eye and the Colourful World', 'Total Internal Reflection (optical fibre), scattering (blue sky/red sunset), refraction, lenses, and EM spectrum basics.', 'पूर्ण आंतरिक परावर्तन (ऑप्टिकल फाइबर), प्रकीर्णन, अपवर्तन और प्रकाशिकी।'),
    ],
    why_en: 'Skip Class 11–12 Physics completely — Class 10 Light & Optics cleanly covers everyday applied physics Prelims questions.',
    why_hi: 'कक्षा 11–12 भौतिकी पूरी तरह छोड़ें — कक्षा 10 प्रकाशिकी व्यावहारिक भौतिकी के प्रीलिम्स प्रश्न हल करती है।',
    mains_linkage_en: 'GS-3 fibre-optic connectivity, lasers, and everyday applied science.',
    mains_linkage_hi: 'GS-3 ऑप्टिकल फाइबर व अनुप्रयुक्त विज्ञान।',
    standard_alt_en: 'Current Affairs S&T (Superconductors, EM waves, LIGO/Sensors).',
    standard_alt_hi: 'विज्ञान-प्रौद्योगिकी समसामयिकी।',
  }),
  'applied-chemistry': mustTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('sci-6-10-selective', 'Class 10: Acids, Bases and Salts; Metals and Non-Metals; Carbon and its Compounds; Class 8: Coal and Petroleum', 'pH everyday salts, corrosion/alloys, saturated vs unsaturated fats/hydrocarbons, soaps/detergents, and fossil fuels.', 'अम्ल-क्षार-लवण, धातु-अधातु/मिश्रधातु, संतृप्त-असंतृप्त वसा, कार्बन यौगिक व कोयला-पेट्रोलियम।'),
    ],
    why_en: 'Skip Class 11–12 Chemistry completely — Class 10 Chemistry explains trans fats, soaps, alloys, and polymers without JEE overload.',
    why_hi: 'कक्षा 11–12 रसायन पूरी तरह छोड़ें — कक्षा 10 रसायन ट्रांस फैट, मिश्रधातु व कार्बन यौगिक सरलता से समझाती है।',
    mains_linkage_en: 'GS-3 food safety (trans fats, PFAS), bioplastics, and industrial chemicals.',
    mains_linkage_hi: 'GS-3 खाद्य सुरक्षा (ट्रांस फैट, PFAS) और बायोप्लास्टिक।',
    standard_alt_en: 'FSSAI / Current Affairs Applied Chemistry notes.',
    standard_alt_hi: 'FSSAI / अनुप्रयुक्त रसायन समसामयिकी।',
  }),
  'everyday-biology': mustTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM'],
    books: [
      ref('sci-6-10-selective', 'Class 8: Cell; Class 9: Tissues; Class 10: Life Processes; Heredity', 'Plant vs Animal cells (cell wall/plastids/vacuoles — direct PYQ!), Xylem/Phloem, respiration, nutrition, and Mendelian heredity.', 'पादप बनाम जंतु कोशिका (कोशिका भित्ति/प्लास्टिड — प्रत्यक्ष PYQ!), जाइलम/फ्लोएम, पोषण व आनुवंशिकता।'),
    ],
    why_en: 'UPSC Prelims 2020 directly tested Plant vs Animal cell organelles from Class 8/9 Science — concise and zero-fluff.',
    why_hi: 'UPSC 2020 ने पादप बनाम जंतु कोशिका अंगक सीधे कक्षा 8–9 विज्ञान से पूछे थे।',
    mains_linkage_en: 'GS-3 nutrition security, microbiome health, and agricultural physiology.',
    mains_linkage_hi: 'GS-3 पोषण सुरक्षा और व्यावहारिक जीव विज्ञान।',
    standard_alt_en: 'Current Affairs Health & Biology notes.',
    standard_alt_hi: 'स्वास्थ्य व जीव विज्ञान समसामयिकी।',
  }),
  'isro-missions': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Chandrayaan, Aditya-L1, Gaganyaan, NISAR, SpaDeX, and NavIC are 100% current ISRO space developments outside NCERT.',
    why_hi: 'चंद्रयान, आदित्य-L1, गगनयान, निसार व नाविक पूर्णतः समसामयिक इसरो मिशन हैं।',
    mains_linkage_en: 'GS-3 Awareness in Space, private space ecosystem (IN-SPACe), and societal applications.',
    mains_linkage_hi: 'GS-3 अंतरिक्ष उपलब्धियाँ और निजी अंतरिक्ष क्षेत्र (IN-SPACe)।',
    standard_alt_en: 'ISRO mission brochures + PT 365 / S&T Current Affairs.',
    standard_alt_hi: 'ISRO मिशन सारांश + विज्ञान-प्रौद्योगिकी समसामयिकी।',
  }),
  'satellite-orbits': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'LEO/MEO/GEO/SSO orbital mechanics and Lagrange Points (L1–L5) are concise S&T reference topics absent from school NCERTs.',
    why_hi: 'LEO/MEO/GEO/SSO कक्षाएँ व लैग्रेंज बिंदु मानक S&T नोट्स से सीधे पढ़ें।',
    mains_linkage_en: 'GS-3 space debris mitigation, LEO broadband, and Earth observation.',
    mains_linkage_hi: 'GS-3 अंतरिक्ष मलबा प्रबंधन व उपग्रह संचार।',
    standard_alt_en: 'Ravi Agrahari / Vision S&T notes + ISRO FAQs.',
    standard_alt_hi: 'मानक S&T नोट्स + ISRO FAQ।',
  }),
  'launch-vehicles': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'PSLV vs GSLV (Cryogenic) vs LVM3 vs SSLV vs RLV stages and payloads are exclusively ISRO/CA material.',
    why_hi: 'PSLV, GSLV (क्रायोजेनिक), LVM3, SSLV व RLV सीधे इसरो/समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 low-cost commercial launch leadership and reusable rockets.',
    mains_linkage_hi: 'GS-3 वाणिज्यिक प्रक्षेपण क्षमता व पुन: प्रयोज्य यान।',
    standard_alt_en: 'ISRO Launch Vehicle chart + Current Affairs.',
    standard_alt_hi: 'ISRO प्रक्षेपण यान तालिका + समसामयिकी।',
  }),
  astrophysics: skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Gravitational waves (LIGO-India), Black Holes, Dark Matter, Neutrinos, CMEs, and JWST exoplanets are pure S&T Current Affairs.',
    why_hi: 'गुरुत्वाकर्षण तरंगें (LIGO-इंडिया), ब्लैक होल, डार्क मैटर व न्यूट्रिनो समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 India’s mega-science participation (LIGO-India, SKA, TMT).',
    mains_linkage_hi: 'GS-3 मेगा-साइंस परियोजनाओं में भारत की भागीदारी।',
    standard_alt_en: 'S&T Current Affairs (The Hindu Science / PIB).',
    standard_alt_hi: 'विज्ञान-प्रौद्योगिकी समसामयिकी (PIB / समाचार)।',
  }),
  'indian-missiles': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'IGMDP, Agni/Prithvi/K-series ballistic vs BrahMos/Nirbhay cruise, Ramjet/Scramjet, and BMD shield are pure Defence CA.',
    why_hi: 'बैलिस्टिक बनाम क्रूज मिसाइल (अग्नि, ब्रह्मोस), रैमजेट/स्क्रैमजेट सीधे रक्षा समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 indigenisation of defence technology and strategic deterrence.',
    mains_linkage_hi: 'GS-3 रक्षा प्रौद्योगिकी स्वदेशीकरण व सामरिक प्रतिरोध।',
    standard_alt_en: 'DRDO updates + S&T Current Affairs.',
    standard_alt_hi: 'DRDO अद्यतन + रक्षा समसामयिकी।',
  }),
  'drones-submarines': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'SSBN Arihant vs Project-75 AIP submarines, stealth frigates, and swarm UAVs are pure Defence Current Affairs.',
    why_hi: 'अरिहंत परमाणु बनाम प्रोजेक्ट-75 AIP पनडुब्बियाँ व ड्रोन प्रणाली समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 naval modernisation, border security, and anti-drone defence.',
    mains_linkage_hi: 'GS-3 नौसैनिक आधुनिकीकरण व ड्रोन-रोधी सुरक्षा।',
    standard_alt_en: 'MoD / PIB Defence Current Affairs.',
    standard_alt_hi: 'रक्षा मंत्रालय / PIB समसामयिकी।',
  }),
  'nuclear-energy': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'India’s 3-Stage Nuclear Programme (PHWR → PFBR → Thorium U-233), ITER fusion, and SMRs are not in NCERT.',
    why_hi: 'भारत का 3-चरणीय परमाणु कार्यक्रम, ITER संलयन और SMR सीधे मानक S&T व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 clean baseload nuclear power, PFBR Kalpakkam, and SMR policy.',
    mains_linkage_hi: 'GS-3 स्वच्छ परमाणु ऊर्जा, PFBR और SMR नीति।',
    standard_alt_en: 'DAE briefs + S&T Current Affairs.',
    standard_alt_hi: 'परमाणु ऊर्जा विभाग सारांश + समसामयिकी।',
  }),
  'crispr-gene-editing': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'CRISPR-Cas9/Cas13, SDN-1/2 vs SDN-3 regulation, Base/Prime editing, and RNAi are cutting-edge Biotech CA.',
    why_hi: 'CRISPR-Cas9, SDN-1/2 बनाम SDN-3 व RNAi आधुनिक जैव-प्रौद्योगिकी समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 Biotechnology applications in sickle-cell therapy and climate-resilient crops.',
    mains_linkage_hi: 'GS-3 सिकल-सेल चिकित्सा व जलवायु-अनुकूल फसलों में जीन एडिटिंग।',
    standard_alt_en: 'S&T Current Affairs + DBT guidelines on SDN-1/SDN-2.',
    standard_alt_hi: 'विज्ञान समसामयिकी + DBT दिशानिर्देश।',
  }),
  genomics: skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Genome India Project, 3-parent Mitochondrial Replacement, DNA Barcoding, and eDNA are modern Biotech CA topics.',
    why_hi: 'जीनोम इंडिया प्रोजेक्ट, 3-पेरेंट बेबी, DNA बारकोडिंग व eDNA समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 precision medicine, genetic privacy, and biodiversity eDNA tracking.',
    mains_linkage_hi: 'GS-3 सटीक चिकित्सा और जीनोमिक डेटा सुरक्षा।',
    standard_alt_en: 'S&T Current Affairs + DBT Genome India briefs.',
    standard_alt_hi: 'विज्ञान समसामयिकी + जीनोम इंडिया सारांश।',
  }),
  'stem-cells': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Totipotent/Pluripotent/Multipotent classes, iPSCs, and regenerative cell therapy are standard Biotech CA.',
    why_hi: 'टोटीपोटेंट/प्लुरिपोटेंट स्टेम सेल व iPSC मानक बायोटेक नोट्स व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 regenerative medicine and bioethical regulation.',
    mains_linkage_hi: 'GS-3 पुनर्योजी चिकित्सा व जैव-नैतिक विनियमन।',
    standard_alt_en: 'S&T Current Affairs + ICMR Stem Cell guidelines.',
    standard_alt_hi: 'विज्ञान समसामयिकी + ICMR दिशानिर्देश।',
  }),
  'gm-crops': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'Bt Cotton, DMH-11 GM Mustard (barnase-barstar), GEAC under EPA 1986, and Gene Drives are policy/Biotech CA.',
    why_hi: 'बीटी कॉटन, DMH-11 जीएम सरसों व GEAC (EPA 1986) समसामयिकी के विषय हैं।',
    mains_linkage_en: 'GS-3 edible-oil self-sufficiency vs biosafety debate on GM crops.',
    mains_linkage_hi: 'GS-3 खाद्य तेल आत्मनिर्भरता बनाम जीएम जैव-सुरक्षा बहस।',
    standard_alt_en: 'S&T Current Affairs + GEAC / SC proceedings summary.',
    standard_alt_hi: 'विज्ञान समसामयिकी + GEAC सारांश।',
  }),
  vaccines: skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_POLITY_GOV'],
    why_en: 'mRNA, Viral Vector, Subunit, and Live Attenuated platforms plus indigenous vaccines (Cervavac, R21 malaria) are pure Biotech CA.',
    why_hi: 'mRNA, वायरल वेक्टर व सबयूनिट टीके आधुनिक स्वास्थ्य समसामयिकी हैं।',
    mains_linkage_en: 'GS-2/GS-3 pandemic preparedness and India as global vaccine hub.',
    mains_linkage_hi: 'GS-2/GS-3 महामारी तैयारी और भारत की वैश्विक टीका क्षमता।',
    standard_alt_en: 'S&T Current Affairs + WHO/MoHFW vaccine notes.',
    standard_alt_hi: 'विज्ञान समसामयिकी + स्वास्थ्य मंत्रालय सारांश।',
  }),
  'immunology-cart': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'B-cells vs T-cells, Monoclonal Antibodies, and indigenous NexCAR19 CAR-T cancer therapy are cutting-edge Biotech CA.',
    why_hi: 'B/T-कोशिकाएँ, मोनोक्लोनल एंटीबॉडी व स्वदेशी NexCAR19 CAR-T थेरेपी समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 affordable indigenous oncology innovation.',
    mains_linkage_hi: 'GS-3 किफायती स्वदेशी कैंसर इम्यूनोथेरेपी।',
    standard_alt_en: 'S&T Current Affairs (The Hindu Science / PIB).',
    standard_alt_hi: 'विज्ञान-प्रौद्योगिकी समसामयिकी।',
  }),
  'antimicrobial-resistance': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS2_POLITY_GOV'],
    why_en: 'Colistin poultry ban, Biofilms, Red Line campaign, and NAP-AMR One Health strategy are current public health topics.',
    why_hi: 'कोलिस्टिन प्रतिबंध, बायोफिल्म व वन हेल्थ AMR रणनीति समसामयिक विषय हैं।',
    mains_linkage_en: 'GS-2/GS-3 AMR silent pandemic and antibiotic stewardship.',
    mains_linkage_hi: 'GS-2/GS-3 AMR संकट और एंटीबायोटिक विनियमन।',
    standard_alt_en: 'WHO/ICMR AMR briefs + Current Affairs.',
    standard_alt_hi: 'WHO/ICMR AMR सारांश + समसामयिकी।',
  }),
  'artificial-intelligence': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'ML/Deep Learning/LLMs, Deepfakes, AI governance, and IndiaAI Mission are 100% emerging-tech Current Affairs.',
    why_hi: 'जनरेटिव AI/LLM, डीपफेक व इंडिया-AI मिशन पूर्णतः उभरती तकनीक समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 AI productivity, ethical governance, and deepfake security risks.',
    mains_linkage_hi: 'GS-3 AI विनियमन, उत्पादकता और डीपफेक सुरक्षा चुनौतियाँ।',
    standard_alt_en: 'MeitY IndiaAI Mission + S&T Current Affairs.',
    standard_alt_hi: 'इंडिया-AI मिशन + S&T समसामयिकी।',
  }),
  'quantum-computing': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Qubits, Superposition, Entanglement, QKD, Post-Quantum Cryptography, and National Quantum Mission are modern tech CA.',
    why_hi: 'क्यूबिट्स, सुपरपोजिशन, QKD व राष्ट्रीय क्वांटम मिशन आधुनिक समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 quantum-safe cybersecurity and National Quantum Mission.',
    mains_linkage_hi: 'GS-3 क्वांटम साइबर सुरक्षा व राष्ट्रीय क्वांटम मिशन।',
    standard_alt_en: 'DST National Quantum Mission brief + Current Affairs.',
    standard_alt_hi: 'राष्ट्रीय क्वांटम मिशन सारांश + समसामयिकी।',
  }),
  semiconductors: skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'Si vs GaN/SiC, Fabrication vs OSAT/ATMP, EUV lithography, and India Semiconductor Mission are recent industrial tech CA.',
    why_hi: 'फैब्रिकेशन बनाम OSAT/ATMP व इंडिया सेमीकंडक्टर मिशन आधुनिक समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 supply-chain resilience and electronics manufacturing.',
    mains_linkage_hi: 'GS-3 सेमीकंडक्टर आपूर्ति श्रृंखला आत्मनिर्भरता।',
    standard_alt_en: 'MeitY ISM updates + S&T Current Affairs.',
    standard_alt_hi: 'इंडिया सेमीकंडक्टर मिशन + समसामयिकी।',
  }),
  'blockchain-web3': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Distributed ledgers, Smart Contracts, NFTs, Web 3.0, and Zero-Knowledge Proofs are digital-tech Current Affairs.',
    why_hi: 'ब्लॉकचेन, स्मार्ट कॉन्ट्रैक्ट, NFT व वेब 3.0 डिजिटल तकनीक समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 transparent governance (land records, supply chains) and crypto regulation.',
    mains_linkage_hi: 'GS-3 भूमि अभिलेख व पारदर्शी शासन में ब्लॉकचेन।',
    standard_alt_en: 'MeitY National Blockchain Framework + Current Affairs.',
    standard_alt_hi: 'राष्ट्रीय ब्लॉकचेन फ्रेमवर्क + समसामयिकी।',
  }),
  'telecom-5g-6g': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: '5G mmWave vs Sub-6 GHz, Li-Fi vs Wi-Fi, NFC vs RFID, and LEO satellite internet are pure ICT Current Affairs.',
    why_hi: '5G बैंड, Li-Fi, NFC बनाम RFID व सैटेलाइट इंटरनेट ICT समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 digital divide reduction, Bharat 6G Vision, and spectrum policy.',
    mains_linkage_hi: 'GS-3 डिजिटल समावेशन व भारत 6G विज़न।',
    standard_alt_en: 'DoT / TRAI updates + S&T Current Affairs.',
    standard_alt_hi: 'दूरसंचार अद्यतन + S&T समसामयिकी।',
  }),
  nanotechnology: skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Graphene, Carbon Nanotubes, Quantum Dots, Metamaterials, and Nano-fertilisers are emerging material-science CA.',
    why_hi: 'ग्राफीन, कार्बन नैनोट्यूब, क्वांटम डॉट्स व नैनो उर्वरक समसामयिक विज्ञान हैं।',
    mains_linkage_en: 'GS-3 applications of nanotechnology in medicine, agriculture, and electronics.',
    mains_linkage_hi: 'GS-3 चिकित्सा, कृषि व इलेक्ट्रॉनिक्स में नैनो तकनीक।',
    standard_alt_en: 'S&T Current Affairs + Nano Mission briefs.',
    standard_alt_hi: 'S&T समसामयिकी + नैनो मिशन सारांश।',
  }),
  'battery-technology': skipTheme({
    mains_papers: ['GS3_ENV_DM', 'GS3_ECONOMY'],
    why_en: 'Li-ion vs Na-ion vs Solid-State vs Hydrogen Fuel Cells are clean-mobility Current Affairs outside NCERT.',
    why_hi: 'लिथियम-आयन, सोडियम-आयन, सॉलिड-स्टेट व फ्यूल सेल आधुनिक ऊर्जा समसामयिकी हैं।',
    mains_linkage_en: 'GS-3 EV transition, ACC PLI scheme, and battery recycling.',
    mains_linkage_hi: 'GS-3 ईवी संक्रमण, ACC PLI व बैटरी पुनर्चक्रण।',
    standard_alt_en: 'S&T Current Affairs + NITI Aayog EV/Battery briefs.',
    standard_alt_hi: 'S&T समसामयिकी + नीति आयोग सारांश।',
  }),
  'science-general-misc': skipTheme({
    mains_papers: ['GS3_ENV_DM'],
    why_en: 'Robotics, 3D printing, IPR/patents, and Nobel Prize science breakthroughs are 100% Current Affairs.',
    why_hi: 'रोबोटिक्स, 3D प्रिंटिंग, IPR व नोबेल पुरस्कार उपलब्धियाँ समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-3 indigenisation of technology and IPR regime.',
    mains_linkage_hi: 'GS-3 प्रौद्योगिकी स्वदेशीकरण व बौद्धिक संपदा अधिकार।',
    standard_alt_en: 'S&T Current Affairs (PT 365 / PIB).',
    standard_alt_hi: 'विज्ञान-प्रौद्योगिकी समसामयिकी।',
  }),

  // --------------------------------------------------------------------------
  // SUBJECT 7: INTERNATIONAL RELATIONS & CA (19 themes — 0 MUST, 0 SEL, 19 SKIP)
  // --------------------------------------------------------------------------
  'united-nations': skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'UNSC/UNGA mechanics, ICJ vs ICC (India not party to ICC), specialised agencies, and peacekeeping traps require Current Affairs + IR notes.',
    why_hi: 'UNSC, ICJ बनाम ICC व विशेष एजेंसियों के प्रीलिम्स तथ्य मानक IR नोट्स व समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 UNSC permanent seat reform (G4) & multilateralism (optional Mains primer: Cl. 12 Contemporary World Politics).',
    mains_linkage_hi: 'GS-2 UNSC सुधार व बहुपक्षवाद (Mains पृष्ठभूमि हेतु कक्षा 12 समकालीन विश्व राजनीति उपयोगी)।',
    standard_alt_en: 'MEA / IR Current Affairs compendium.',
    standard_alt_hi: 'IR समसामयिकी संकलन।',
  }),
  'unclos-maritime-law': skipTheme({
    mains_papers: ['GS2_IR', 'GS1_GEOGRAPHY'],
    why_en: '12 NM Territorial Sea, 24 NM Contiguous Zone, 200 NM EEZ, ISA deep seabed, and BBNJ High Seas Treaty are international law CA.',
    why_hi: '12 NM प्रादेशिक सागर, 200 NM EEZ, ISA व BBNJ संधि NCERT में नहीं हैं।',
    mains_linkage_en: 'GS-2 Indo-Pacific rules-based maritime order and South China Sea arbitration.',
    mains_linkage_hi: 'GS-2 नियम-आधारित समुद्री व्यवस्था व दक्षिण चीन सागर।',
    standard_alt_en: 'SahiTick Map Theory Guide (UNCLOS) + IR Current Affairs.',
    standard_alt_hi: 'SahiTick मैप सिद्धांत गाइड (UNCLOS) + IR समसामयिकी।',
  }),
  'export-control-regimes': skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'India’s membership in MTCR, Wassenaar, and Australia Group (NOT NSG) plus NPT/CTBT rules are pure IR/Security notes.',
    why_hi: 'MTCR, वासेनार, ऑस्ट्रेलिया ग्रुप (NSG अपवाद) व NPT/CTBT सीधे IR स्रोतों से पढ़ें।',
    mains_linkage_en: 'GS-2 India’s non-proliferation credentials and dual-use tech diplomacy.',
    mains_linkage_hi: 'GS-2 भारत की अप्रसार साख व दोहरे-उपयोग तकनीक कूटनीति।',
    standard_alt_en: 'IR Current Affairs + MEA Disarmament briefs.',
    standard_alt_hi: 'IR समसामयिकी + MEA सारांश।',
  }),
  g20: skipTheme({
    mains_papers: ['GS2_IR', 'GS3_ECONOMY'],
    why_en: 'Troika, African Union permanent membership, no secretariat, and DPI/MDB outcomes are current summit diplomacy.',
    why_hi: 'ट्रोइका, अफ्रीकी संघ की सदस्यता व G20 परिणाम पूर्णतः समसामयिक हैं।',
    mains_linkage_en: 'GS-2 Global South leadership and global economic governance.',
    mains_linkage_hi: 'GS-2 ग्लोबल साउथ नेतृत्व और वैश्विक आर्थिक शासन।',
    standard_alt_en: 'IR Current Affairs (G20 Declarations).',
    standard_alt_hi: 'IR समसामयिकी (G20 घोषणापत्र)।',
  }),
  brics: skipTheme({
    mains_papers: ['GS2_IR', 'GS3_ECONOMY'],
    why_en: 'BRICS+ expansion members, NDB Shanghai structure, and local-currency settlement are live geopolitical CA.',
    why_hi: 'BRICS+ विस्तार, NDB व स्थानीय मुद्रा व्यापार समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 multipolar order and balancing Western vs BRICS+ alignments.',
    mains_linkage_hi: 'GS-2 बहुध्रुवीय विश्व व्यवस्था और भारत का रणनीतिक संतुलन।',
    standard_alt_en: 'IR Current Affairs (BRICS+ Summit outcomes).',
    standard_alt_hi: 'IR समसामयिकी (BRICS+ शिखर सम्मेलन)।',
  }),
  quad: skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'Non-treaty Indo-Pacific partnership (India-US-Japan-Australia), IPMDA, and critical tech pillars are pure IR CA.',
    why_hi: 'क्वाड साझेदारी व IPMDA पूर्णतः समसामयिक भू-राजनीतिक विषय हैं।',
    mains_linkage_en: 'GS-2 Free and Open Indo-Pacific & regional public goods.',
    mains_linkage_hi: 'GS-2 स्वतंत्र एवं खुला हिंद-प्रशांत सहयोग।',
    standard_alt_en: 'IR Current Affairs + MEA Indo-Pacific briefs.',
    standard_alt_hi: 'IR समसामयिकी + MEA हिंद-प्रशांत सारांश।',
  }),
  sco: skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: '10-member SCO expansion (Iran, Belarus) and Tashkent-based RATS anti-terror arm are current IR facts.',
    why_hi: 'SCO के 10 सदस्य व ताशकंद स्थित RATS सीधे IR समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 Central Asia outreach, counter-terrorism, and Eurasian balancing.',
    mains_linkage_hi: 'GS-2 मध्य एशिया संपर्क और आतंकवाद-रोध सहयोग।',
    standard_alt_en: 'IR Current Affairs (SCO Summit).',
    standard_alt_hi: 'IR समसामयिकी (SCO सम्मेलन)।',
  }),
  nato: skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: '32-member expansion (Finland, Sweden), Article 5 collective defence, and MNNA status are contemporary security CA.',
    why_hi: 'नाटो विस्तार (32 सदस्य) व अनुच्छेद 5 सामूहिक रक्षा समसामयिक विषय हैं।',
    mains_linkage_en: 'GS-2 European security architecture and India’s strategic autonomy.',
    mains_linkage_hi: 'GS-2 यूरोपीय सुरक्षा व भारत की रणनीतिक स्वायत्तता।',
    standard_alt_en: 'IR Current Affairs.',
    standard_alt_hi: 'IR समसामयिकी।',
  }),
  asean: skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'ASEAN membership (India NOT member — Dialogue Partner / EAS), Act East, and RCEP opt-out are standard IR CA.',
    why_hi: 'आसियान सदस्यता (भारत सदस्य नहीं), एक्ट ईस्ट व RCEP मानक IR समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 Act East Policy & ASEAN centrality (Mains background: Cl. 12 Contemporary World Politics).',
    mains_linkage_hi: 'GS-2 एक्ट ईस्ट नीति व आसियान केंद्रीयता (Mains पृष्ठभूमि: कक्षा 12 समकालीन विश्व राजनीति)।',
    standard_alt_en: 'IR Current Affairs + MEA ASEAN briefs.',
    standard_alt_hi: 'IR समसामयिकी + MEA आसियान सारांश।',
  }),
  bimstec: skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: '7 Bay of Bengal members (excludes Pakistan & Maldives), Dhaka Secretariat, and BIMSTEC Charter are pure IR CA.',
    why_hi: 'बिम्सटेक के 7 देश (पाकिस्तान-मालदीव बाहर) व ढाका सचिवालय समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 BIMSTEC as bridge between Neighbourhood First and Act East.',
    mains_linkage_hi: 'GS-2 नेबरहुड फर्स्ट और एक्ट ईस्ट के बीच सेतु।',
    standard_alt_en: 'IR Current Affairs + MEA BIMSTEC briefs.',
    standard_alt_hi: 'IR समसामयिकी + MEA सारांश।',
  }),
  'india-neighbourhood': skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'Indus Waters Treaty, Teesta/Farakka, Kalapani, Bhutan hydro, and Sri Lanka/Maldives maritime ties are live bilateral IR.',
    why_hi: 'सिंधु जल संधि, तीस्ता/कालापानी व पड़ोसी देशों से द्विपक्षीय संबंध सीधे समसामयिकी से पढ़ें।',
    mains_linkage_en: 'GS-2 India & its Neighbourhood (Mains background: Cl. 12 Politics in India Since Independence + Contemporary World Politics).',
    mains_linkage_hi: 'GS-2 भारत एवं पड़ोसी संबंध (Mains पृष्ठभूमि: कक्षा 12 स्वतंत्र भारत में राजनीति व समकालीन विश्व राजनीति)।',
    standard_alt_en: 'MEA Annual Report + The Hindu/Indian Express IR editorials.',
    standard_alt_hi: 'MEA वार्षिक रिपोर्ट + संपादकीय विश्लेषण।',
  }),
  'connectivity-corridors': skipTheme({
    mains_papers: ['GS2_IR', 'GS3_ECONOMY'],
    why_en: 'IMEC, INSTC/Chabahar, Kaladan Multimodal, BBIN, and BRI/CPEC are strategic geo-economic CA.',
    why_hi: 'IMEC, INSTC/चाबहार, कालादान व BBIN पूर्णतः समसामयिक गलियारा परियोजनाएँ हैं।',
    mains_linkage_en: 'GS-2/GS-3 counter-BRI connectivity diplomacy and regional trade integration.',
    mains_linkage_hi: 'GS-2/GS-3 कनेक्टिविटी कूटनीति और क्षेत्रीय व्यापार एकीकरण।',
    standard_alt_en: 'SahiTick Map Theory Guide + IR Current Affairs.',
    standard_alt_hi: 'SahiTick मैप सिद्धांत गाइड + IR समसामयिकी।',
  }),
  'global-conflict-hotspots': skipTheme({
    mains_papers: ['GS2_IR', 'GS1_GEOGRAPHY'],
    why_en: 'West Asia/Levant/Red Sea, Sahel/Horn of Africa, Black Sea, and South China Sea flashpoints are pure Current Affairs + Atlas.',
    why_hi: 'पश्चिम एशिया, साहेल/हॉर्न ऑफ़ अफ़्रीका, काला सागर व दक्षिण चीन सागर सीधे समसामयिकी व एटलस से पढ़ें।',
    mains_linkage_en: 'GS-2 diaspora safety, energy security, and India’s diplomatic balancing.',
    mains_linkage_hi: 'GS-2 प्रवासी सुरक्षा, ऊर्जा सुरक्षा व कूटनीतिक संतुलन।',
    standard_alt_en: 'SahiTick Atlas (Places in News) + IR Current Affairs.',
    standard_alt_hi: 'SahiTick एटलस (चर्चा में स्थान) + IR समसामयिकी।',
  }),
  'military-exercises': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS2_IR'],
    why_en: 'Bilateral/multilateral exercise pairs (Malabar, Yudh Abhyas, Shakti/Varuna/Garuda, Dharma Guardian) are pure Defence CA.',
    why_hi: 'सैन्य अभ्यास मिलान (मालाबार, युद्ध अभ्यास, शक्ति/वरुण/गरुड़) पूर्णतः समसामयिकी हैं।',
    mains_linkage_en: 'GS-2 defence diplomacy and interoperability in the Indo-Pacific.',
    mains_linkage_hi: 'GS-2 रक्षा कूटनीति और हिंद-प्रशांत सहयोग।',
    standard_alt_en: 'PIB Defence Exercise list + Current Affairs.',
    standard_alt_hi: 'PIB सैन्य अभ्यास सूची + समसामयिकी।',
  }),
  'places-in-news-world': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_GEOGRAPHY', 'GS2_IR'],
    why_en: 'Annual UPSC pair-matching of regions/towns/ports in news (Caucasus, Levant, Sahel, Lithium Triangle) comes purely from CA + Atlas.',
    why_hi: 'चर्चा में रहे विश्व स्थलों का देशवार मिलान पूर्णतः समसामयिकी व एटलस से तैयार करें।',
    mains_linkage_en: 'GS-2 geopolitical literacy for international affairs answers.',
    mains_linkage_hi: 'GS-2 अंतर्राष्ट्रीय संबंध उत्तरों हेतु भू-राजनीतिक मानचित्र स्पष्टता।',
    standard_alt_en: 'SahiTick Atlas (In News — World) + 12-month CA map notes.',
    standard_alt_hi: 'SahiTick एटलस (चर्चा में विश्व स्थल) + समसामयिकी।',
  }),
  'places-in-news-india': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_GEOGRAPHY', 'GS3_ENV_DM'],
    why_en: 'New Ramsar sites, excavations, tunnels, dams, and mineral discoveries are live 12-month Indian Current Affairs.',
    why_hi: 'नए रामसर स्थल, उत्खनन, सुरंगें, बांध व खनिज खोज सीधे भारतीय समसामयिकी व एटलस से पढ़ें।',
    mains_linkage_en: 'GS-1/GS-3 citing concrete recent Indian infrastructure & conservation examples.',
    mains_linkage_hi: 'GS-1/GS-3 उत्तरों में नवीनतम भारतीय अवसंरचना व संरक्षण उदाहरण।',
    standard_alt_en: 'SahiTick Atlas (In News — India) + Current Affairs.',
    standard_alt_hi: 'SahiTick एटलस (चर्चा में भारतीय स्थल) + समसामयिकी।',
  }),
  'global-reports-indices': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS2_IR', 'GS3_ECONOMY'],
    why_en: 'Report–Publisher matching (IMF WEO, WB LPI/WDR, UNDP HDI, WEF Gender Gap, UNCTAD WIR, SIPRI) is strictly Current Affairs.',
    why_hi: 'वैश्विक रिपोर्ट व प्रकाशक मिलान (IMF, WB, UNDP, WEF, SIPRI) पूर्णतः समसामयिकी है।',
    mains_linkage_en: 'GS-2/GS-3 authoritative data citations for Mains introductions.',
    mains_linkage_hi: 'GS-2/GS-3 Mains परिचय हेतु प्रामाणिक वैश्विक आँकड़े।',
    standard_alt_en: 'Annual Reports & Indices CA sheet.',
    standard_alt_hi: 'वार्षिक रिपोर्ट एवं सूचकांक समसामयिकी।',
  }),
  'major-awards': skipTheme({
    exam_relevance: 'PRELIMS_HEAVY',
    mains_papers: ['GS1_HISTORY_CULTURE'],
    why_en: 'Bharat Ratna/Padma rules, Nobel categories, and international literary/math honours are pure Current Affairs.',
    why_hi: 'भारत रत्न/पद्म नियम, नोबेल व प्रमुख अंतर्राष्ट्रीय पुरस्कार पूर्णतः समसामयिकी हैं।',
    mains_linkage_en: 'GS-1/Essay citing scientific and cultural laureates.',
    mains_linkage_hi: 'GS-1/निबंध हेतु वैज्ञानिक व सांस्कृतिक उपलब्धियों के संदर्भ।',
    standard_alt_en: 'Annual Current Affairs compendium.',
    standard_alt_hi: 'वार्षिक समसामयिकी संकलन।',
  }),
  'ir-ca-general-misc': skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'Global governance compacts, diaspora schemes, and contemporary diplomatic events lie outside school NCERTs.',
    why_hi: 'वैश्विक शासन पहल, प्रवासी कार्यक्रम व समकालीन कूटनीति NCERT से बाहर हैं।',
    mains_linkage_en: 'GS-2 Indian diaspora, Global Digital Compact, and multilateral diplomacy.',
    mains_linkage_hi: 'GS-2 भारतीय प्रवासी व बहुपक्षीय कूटनीति।',
    standard_alt_en: 'MEA Annual Report + IR Current Affairs.',
    standard_alt_hi: 'MEA वार्षिक रिपोर्ट + IR समसामयिकी।',
  }),
};

// ============================================================================
// 4. DETERMINISTIC RESOLVER & EXPORTED HELPER FUNCTIONS
// ============================================================================

function fallbackGuidanceBySubject(subjectRaw: string): ThemeNcertGuidance {
  const s = subjectRaw.toLowerCase();
  if (s.includes('geography')) {
    return mustTheme({
      mains_papers: ['GS1_GEOGRAPHY'],
      books: [
        ref('geo-11-physical', 'Relevant Physical Geography chapter', 'Core physical processes and definitions.', 'मूल भौतिक भूगोल प्रक्रियाएँ।'),
        ref('geo-11-india', 'Relevant India Physical Environment chapter', 'Indian spatial distribution and physiography.', 'भारतीय स्थलाकृति व वितरण।'),
      ],
      why_en: 'Class 11 Geography NCERTs form the non-negotiable foundation for all UPSC Geography topics.',
      why_hi: 'कक्षा 11 भूगोल NCERT सभी UPSC भूगोल विषयों का अनिवार्य आधार है।',
      mains_linkage_en: 'GS-1 physical & Indian geography conceptual foundation.',
      mains_linkage_hi: 'GS-1 भौतिक एवं भारतीय भूगोल का वैचारिक आधार।',
      standard_alt_en: 'GC Leong + SahiTick Interactive Atlas.',
      standard_alt_hi: 'जी.सी. लियोंग + SahiTick एटलस।',
    });
  }
  if (s.includes('history') || s.includes('culture')) {
    return selectiveTheme({
      mains_papers: ['GS1_HISTORY_CULTURE'],
      books: [
        ref('hist-12-themes-1', 'Themes in Indian History (Relevant Theme)', 'Primary sources, boxes, and socio-economic context.', 'प्राथमिक स्रोत, बॉक्स और सामाजिक-आर्थिक संदर्भ।'),
      ],
      why_en: 'NCERT Themes & Class 11 Fine Arts anchor terminology; supplement Modern India with Spectrum.',
      why_hi: 'NCERT थीम्स व ललित कला शब्दावली का आधार हैं; आधुनिक भारत हेतु स्पेक्ट्रम साथ रखें।',
      mains_linkage_en: 'GS-1 cultural continuity and historical analysis.',
      mains_linkage_hi: 'GS-1 सांस्कृतिक निरंतरता व ऐतिहासिक विश्लेषण।',
      standard_alt_en: 'R.S. Sharma / Satish Chandra / Spectrum.',
      standard_alt_hi: 'आर.एस. शर्मा / सतीश चंद्र / स्पेक्ट्रम।',
    });
  }
  if (s.includes('polity')) {
    return skipTheme({
      mains_papers: ['GS2_POLITY_GOV'],
      why_en: 'Beyond Class 11 conceptual chapters, detailed constitutional articles and bodies are covered in M. Laxmikanth.',
      why_hi: 'कक्षा 11 के वैचारिक अध्यायों के बाद विस्तृत अनुच्छेद व निकाय लक्ष्मीकांत से पढ़ें।',
      mains_linkage_en: 'GS-2 Indian Constitution and Governance.',
      mains_linkage_hi: 'GS-2 भारतीय संविधान एवं शासन।',
      standard_alt_en: 'M. Laxmikanth (Indian Polity) + Current Affairs.',
      standard_alt_hi: 'एम. लक्ष्मीकांत (भारतीय राजव्यवस्था) + समसामयिकी।',
    });
  }
  if (s.includes('economy')) {
    return skipTheme({
      mains_papers: ['GS3_ECONOMY'],
      why_en: 'Beyond Class 12 Macroeconomics core concepts, operational banking, markets, and policy belong to standard Economy + Economic Survey.',
      why_hi: 'कक्षा 12 समष्टि अर्थशास्त्र के बाद बैंकिंग, बाजार व नीतियाँ मानक अर्थशास्त्र व आर्थिक सर्वेक्षण से पढ़ें।',
      mains_linkage_en: 'GS-3 Indian Economy and Growth.',
      mains_linkage_hi: 'GS-3 भारतीय अर्थव्यवस्था एवं विकास।',
      standard_alt_en: 'Vivek Singh Economy + Latest Economic Survey & Budget.',
      standard_alt_hi: 'विवेक सिंह अर्थव्यवस्था + आर्थिक सर्वेक्षण व बजट।',
    });
  }
  if (s.includes('environment') || s.includes('ecology')) {
    return skipTheme({
      mains_papers: ['GS3_ENV_DM'],
      why_en: 'Beyond Class 12 Biology Ecology Unit, Indian acts, international treaties, and species in news require standard Environment + CA.',
      why_hi: 'कक्षा 12 पारिस्थितिकी इकाई के बाद कानून, संधियाँ व प्रजातियाँ मानक पर्यावरण पुस्तक व समसामयिकी से पढ़ें।',
      mains_linkage_en: 'GS-3 Conservation, Pollution & Climate Governance.',
      mains_linkage_hi: 'GS-3 पर्यावरण संरक्षण, प्रदूषण एवं जलवायु शासन।',
      standard_alt_en: 'PMF IAS / Shankar IAS Environment + Current Affairs.',
      standard_alt_hi: 'PMF IAS / शंकर पर्यावरण + समसामयिकी।',
    });
  }
  if (s.includes('science')) {
    return skipTheme({
      mains_papers: ['GS3_ENV_DM'],
      why_en: 'Emerging Science & Technology topics are 100% Current Affairs driven — skip Class 11–12 Physics/Chemistry NCERTs.',
      why_hi: 'उभरती विज्ञान-प्रौद्योगिकी पूर्णतः समसामयिकी आधारित है — कक्षा 11–12 भौतिकी/रसायन NCERT छोड़ें।',
      mains_linkage_en: 'GS-3 Science & Technology developments and indigenisation.',
      mains_linkage_hi: 'GS-3 विज्ञान-प्रौद्योगिकी विकास व स्वदेशीकरण।',
      standard_alt_en: 'PIB / S&T Current Affairs compendium.',
      standard_alt_hi: 'PIB / विज्ञान-प्रौद्योगिकी समसामयिकी।',
    });
  }
  return skipTheme({
    mains_papers: ['GS2_IR'],
    why_en: 'International Relations, global groupings, and current affairs are dynamic topics outside school NCERTs.',
    why_hi: 'अंतर्राष्ट्रीय संबंध, वैश्विक समूह व समसामयिकी NCERT के दायरे से बाहर हैं।',
    mains_linkage_en: 'GS-2 International Relations & Global Groupings.',
    mains_linkage_hi: 'GS-2 अंतर्राष्ट्रीय संबंध एवं वैश्विक समूह।',
    standard_alt_en: 'MEA briefs + IR Current Affairs.',
    standard_alt_hi: 'MEA सारांश + IR समसामयिकी।',
  });
}

/**
 * Deterministically returns fact-verified NCERT guidance for any GS-1 micro-theme.
 * Matches all 242 canonical GS-1 slugs directly with 0 unmapped entries, plus a safe
 * subject-level fallback for any custom/ad-hoc theme input.
 */
export function getNcertGuidanceForTheme(input: {
  slug?: string;
  name?: string;
  subject?: string;
  parent_theme?: string;
}): ThemeNcertGuidance {
  const slugKey = (input.slug ?? '').trim().toLowerCase();
  if (slugKey && Object.prototype.hasOwnProperty.call(THEME_GUIDANCE_BY_SLUG, slugKey)) {
    return THEME_GUIDANCE_BY_SLUG[slugKey];
  }

  // Secondary exact-slugified match on `name` if caller omitted `slug`
  if (input.name) {
    const derivedSlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (
      derivedSlug &&
      Object.prototype.hasOwnProperty.call(THEME_GUIDANCE_BY_SLUG, derivedSlug)
    ) {
      return THEME_GUIDANCE_BY_SLUG[derivedSlug];
    }
  }

  return fallbackGuidanceBySubject(
    `${input.subject ?? ''} ${input.parent_theme ?? ''} ${input.name ?? ''}`
  );
}

/**
 * Returns all themes from `allThemes` whose NCERT guidance explicitly references `bookId`.
 */
export function getThemesCoveredByNcertBook<
  T extends {
    slug: string;
    name: string;
    subject: string;
    parent_theme?: string;
    question_count?: number;
    pyq_count?: number;
  },
>(bookId: string, allThemes: T[]): T[] {
  const matched: T[] = [];
  for (let i = 0; i < allThemes.length; i++) {
    const theme = allThemes[i];
    const guidance = getNcertGuidanceForTheme(theme);
    let hasBook = false;
    for (let j = 0; j < guidance.books.length; j++) {
      if (guidance.books[j].bookId === bookId) {
        hasBook = true;
        break;
      }
    }
    if (hasBook) {
      matched.push(theme);
    }
  }
  return matched;
}

/**
 * Returns the Mains-only NCERT goldmine books (Class 11–12 Society, Post-Independence,
 * Contemporary World Politics, and World History).
 */
export function getMainsOnlyNcertBooks(): NcertBook[] {
  return NCERT_BOOKS.filter((book) => book.exam_relevance === 'MAINS_CORE');
}

/**
 * Computes live summary distribution counts across any list of GS-1 themes.
 */
export function getNcertSummaryStats(
  allThemes: Array<{
    slug: string;
    name: string;
    subject: string;
    parent_theme?: string;
  }>
): {
  mustRead: number;
  selectiveBeginner: number;
  skipStandard: number;
  mainsGoldmineBooks: number;
  totalThemes: number;
} {
  let mustRead = 0;
  let selectiveBeginner = 0;
  let skipStandard = 0;

  for (let i = 0; i < allThemes.length; i++) {
    const g = getNcertGuidanceForTheme(allThemes[i]);
    if (g.necessity === 'MUST_READ') {
      mustRead += 1;
    } else if (g.necessity === 'SELECTIVE_BEGINNER') {
      selectiveBeginner += 1;
    } else {
      skipStandard += 1;
    }
  }

  return {
    mustRead,
    selectiveBeginner,
    skipStandard,
    mainsGoldmineBooks: getMainsOnlyNcertBooks().length,
    totalThemes: allThemes.length,
  };
}
