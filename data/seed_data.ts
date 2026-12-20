import type { SignalCode } from '@/lib/signals';
import type {
  Profile,
  Question,
  Quiz,
  Coupon,
  WeeklyReport,
} from '@/types/diagnostic';

const sig = (...codes: SignalCode[]): SignalCode[] => codes;

// ============================================================================
// Deterministic UUIDs (PostgreSQL-ready for direct seeding & local fallback)
// ============================================================================

const Q_IDS = {
  // 6 Verbatim UPSC CSE Prelims GS-1 PYQs
  PYQ_POLITY_MINISTERS: '11111111-1111-4111-8111-000000000001',
  PYQ_POLITY_ANTIDEFECTION: '11111111-1111-4111-8111-000000000002',
  PYQ_ECONOMY_NEER_REER: '11111111-1111-4111-8111-000000000003',
  PYQ_ECONOMY_TBILLS_GSEC: '11111111-1111-4111-8111-000000000004',
  PYQ_ENV_ELEPHANTS: '11111111-1111-4111-8111-000000000005',
  PYQ_HISTORY_MITAKSHARA: '11111111-1111-4111-8111-000000000006',

  // 6 Around-PYQ Static Peripheral Questions (linked via parent_pyq_id)
  AROUND_POLITY_MINISTERS: '22222222-2222-4222-8222-000000000001',
  AROUND_POLITY_ANTIDEFECTION: '22222222-2222-4222-8222-000000000002',
  AROUND_ECONOMY_NEER_REER: '22222222-2222-4222-8222-000000000003',
  AROUND_ECONOMY_TBILLS_GSEC: '22222222-2222-4222-8222-000000000004',
  AROUND_ENV_ELEPHANTS: '22222222-2222-4222-8222-000000000005',
  AROUND_HISTORY_MITAKSHARA: '22222222-2222-4222-8222-000000000006',

  // 3 Weekly Current Affairs Backward-Linkage Questions
  CA_POLITY_FINANCE_COMM: '33333333-3333-4333-8333-000000000001',
  CA_ECONOMY_SDF_MPC: '33333333-3333-4333-8333-000000000002',
  CA_ENV_RAMSAR_MONTREUX: '33333333-3333-4333-8333-000000000003',
} as const;

export const QUIZ_IDS = {
  FREE_DIAGNOSTIC_MOCK: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001',
  PRO_FULL_MOCK_GS1: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002',
  VERBATIM_PYQ_SET: 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001',
  AROUND_PYQ_MINI_DRILL: 'cccccccc-cccc-4ccc-8ccc-000000000001',
  POLITY_MODULE_TEST: 'dddddddd-dddd-4ddd-8ddd-000000000001',
  WEEKLY_CA_DRILL: 'eeeeeeee-eeee-4eee-8eee-000000000001',
} as const;

const SEED_TIMESTAMP = '2026-01-15T06:00:00.000Z';

// ============================================================================
// 1. SEED QUESTIONS (15 High-Fidelity UPSC Prelims Questions)
// ============================================================================

export const SEED_QUESTIONS: Question[] = [
  // --------------------------------------------------------------------------
  // PART A: 6 VERBATIM UPSC CSE PRELIMS GS-1 PYQs (source_type: 'PYQ_15YR')
  // --------------------------------------------------------------------------
  {
    id: Q_IDS.PYQ_POLITY_MINISTERS,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2022,
    subject: 'Polity',
    module_name: 'Union Executive & Parliament',
    topic: 'Council of Ministers',
    concept_cluster: 'Executive Strength & Constitutional Classification',
    peripheral_angles: [
      '91st Constitutional Amendment Act (2003)',
      'Article 75(1A) vs Article 164(1A)',
      'Article 352 mention of Cabinet',
      'Delhi 10% ministerial cap under Article 239AA',
    ],
    csat_category: null,
    question_text:
      'Consider the following statements regarding the Constitution of India:',
    question_text_hi:
      'भारत के संविधान के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Constitution of India classifies the ministers into four ranks viz. Cabinet Minister, Minister of State with Independent Charge, Minister of State and Deputy Minister.',
        is_correct: false,
      },
      {
        id: '2',
        text: 'The total number of ministers in the Union Government, including the Prime Minister, shall not exceed 15 percent of the total number of members in the Lok Sabha.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'भारत का संविधान मंत्रियों को चार श्रेणियों, अर्थात् कैबिनेट मंत्री, स्वतंत्र प्रभार वाले राज्य मंत्री, राज्य मंत्री और उप मंत्री में वर्गीकृत करता है।',
        is_correct: false,
      },
      {
        id: '2',
        text: 'संघ सरकार में मंत्रियों की कुल संख्या, प्रधानमंत्री को मिलाकर, लोकसभा के कुल सदस्यों के 15 प्रतिशत से अधिक नहीं होनी चाहिए।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 only' },
      { key: 'B', text: '2 only' },
      { key: 'C', text: 'Both 1 and 2' },
      { key: 'D', text: 'Neither 1 nor 2' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1' },
      { key: 'B', text: 'केवल 2' },
      { key: 'C', text: '1 और 2 दोनों' },
      { key: 'D', text: 'न तो 1, न ही 2' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is incorrect: The Constitution of India does NOT classify ministers into four ranks. This classification is based on parliamentary convention and the Salaries and Allowances of Ministers Act, 1952 (the word "Cabinet" appears only once in Article 352, inserted by the 44th Amendment). Statement 2 is correct: Article 75(1A), inserted by the 91st Constitutional Amendment Act, 2003, mandates that the total number of ministers, including the Prime Minister, in the Council of Ministers shall not exceed 15% of the total strength of the House of the People (Lok Sabha).',
    explanation_hi:
      'कथन 1 गलत है: भारत का संविधान मंत्रियों को चार श्रेणियों में वर्गीकृत नहीं करता है। यह वर्गीकरण संसदीय परंपरा और मंत्रियों के वेतन और भत्ते अधिनियम, 1952 पर आधारित है ("मंत्रिमंडल/कैबिनेट" शब्द संविधान में केवल एक बार अनुच्छेद 352 में 44वें संशोधन द्वारा जोड़ा गया है)। कथन 2 सही है: 91वें संविधान संशोधन अधिनियम, 2003 द्वारा जोड़े गए अनुच्छेद 75(1A) के अनुसार, मंत्रिपरिषद में प्रधानमंत्री सहित मंत्रियों की कुल संख्या लोकसभा की कुल सदस्य संख्या के 15% से अधिक नहीं होगी।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'EXTREME_SCOPE_TRAP'),
    trap_keywords: ['Constitution of India classifies', 'four ranks'],
    trap_keywords_hi: ['संविधान मंत्रियों को चार श्रेणियों', 'वर्गीकृत करता है'],
    peer_accuracy: 68.4,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.PYQ_POLITY_ANTIDEFECTION,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2022,
    subject: 'Polity',
    module_name: 'Union Executive & Parliament',
    topic: 'Anti-Defection Law',
    concept_cluster: 'Tenth Schedule Disqualification & Presiding Officer Powers',
    peripheral_angles: [
      'Nominated vs Independent member rules',
      'Kihoto Hollohan (1992) judicial review',
      'Keisham Meghachandra Singh (2020) reasonable time',
      '91st Amendment omission of 1/3rd split rule',
    ],
    csat_category: null,
    question_text:
      'With reference to anti-defection law in India, consider the following statements:',
    question_text_hi:
      'भारत में दल-बदल विरोधी कानून के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The law specifies that a nominated legislator cannot join any political party within six months of being appointed to the House.',
        is_correct: false,
      },
      {
        id: '2',
        text: 'The law does not provide any time-frame within which the presiding officer has to decide a defection case.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'यह कानून विनिर्दिष्ट करता है कि कोई नामनिर्दिष्ट विधायक सदन में नियुक्त होने के छह माह के अंदर किसी राजनीतिक दल में शामिल नहीं हो सकता।',
        is_correct: false,
      },
      {
        id: '2',
        text: 'यह कानून कोई समयावधि नहीं देता जिसके अंदर पीठासीन अधिकारी को दल-बदल मामला विनिश्चित करना होता है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 only' },
      { key: 'B', text: '2 only' },
      { key: 'C', text: 'Both 1 and 2' },
      { key: 'D', text: 'Neither 1 nor 2' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1' },
      { key: 'B', text: 'केवल 2' },
      { key: 'C', text: '1 और 2 दोनों' },
      { key: 'D', text: 'न तो 1, न ही 2' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is incorrect (classic polarity reversal trap): Under Paragraph 2(3) of the Tenth Schedule, a nominated member IS allowed to join any political party within six months of taking their seat; they incur disqualification only if they join a political party AFTER the expiry of six months. Statement 2 is correct: The Tenth Schedule prescribes no statutory time-frame within which the Speaker or Chairman must decide disqualification petitions, which led the Supreme Court in Keisham Meghachandra Singh (2020) to recommend a three-month outer limit.',
    explanation_hi:
      'कथन 1 गलत है: दसवीं अनुसूची के पैरा 2(3) के अंतर्गत कोई नामनिर्दिष्ट सदस्य सदन में स्थान ग्रहण करने के छह माह के भीतर किसी भी राजनीतिक दल में शामिल हो सकता है; अयोग्यता तभी लागू होती है जब वह छह माह की समाप्ति के बाद किसी राजनीतिक दल में शामिल हो। कथन 2 सही है: दसवीं अनुसूची में पीठासीन अधिकारी (अध्यक्ष/सभापति) द्वारा निर्णय लेने के लिए कोई निश्चित समय-सीमा तय नहीं की गई है।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('EXTREME_SCOPE_TRAP', 'FACT_DATA_SWAP_TRAP'),
    trap_keywords: ['cannot join', 'within six months', 'does not provide any'],
    trap_keywords_hi: ['शामिल नहीं हो सकता', 'छह माह के अंदर'],
    peer_accuracy: 64.2,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.PYQ_ECONOMY_NEER_REER,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2022,
    subject: 'Economy',
    module_name: 'External Sector & Balance of Payments',
    topic: 'Exchange Rate Mechanics (NEER & REER)',
    concept_cluster: 'Effective Exchange Rates & Export Competitiveness',
    peripheral_angles: [
      'RBI 40-currency trade-weighted basket',
      'CPI-based inflation differential in REER',
      'Currency overvaluation vs export competitiveness',
      'Marshall-Lerner condition & J-curve effect',
    ],
    csat_category: null,
    question_text:
      'With reference to the Indian economy, consider the following statements:',
    question_text_hi:
      'भारतीय अर्थव्यवस्था के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'An increase in Nominal Effective Exchange Rate (NEER) indicates the appreciation of rupee.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'An increase in the Real Effective Exchange Rate (REER) indicates an improvement in trade competitiveness.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'An increasing trend in domestic inflation relative to inflation in other countries is likely to cause an increasing divergence between NEER and REER.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'अंकित प्रभावी विनिमय दर (NEER) में वृद्धि रुपये के मूल्यवर्धन (appreciation) को दर्शाती है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'वास्तविक प्रभावी विनिमय दर (REER) में वृद्धि व्यापार प्रतिस्पर्धात्मकता में सुधार को दर्शाती है।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'अन्य देशों में मुद्रास्फीति के सापेक्ष घरेलू मुद्रास्फीति में बढ़ती प्रवृत्ति NEER और REER के बीच बढ़ते हुए अपसरण (divergence) का कारण बन सकती है।',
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
    explanation:
      'Statement 1 is correct: NEER is the weighted average of bilateral nominal exchange rates of the home currency in terms of foreign currencies; an increase in NEER signifies nominal appreciation of the rupee. Statement 2 is incorrect: REER adjusts NEER for inflation differentials. An increase in REER implies real appreciation (Indian exports become relatively costlier), indicating a LOSS—not improvement—in trade competitiveness. Statement 3 is correct: Because REER = NEER × (Domestic Price Index / Foreign Price Index), higher relative domestic inflation pushes REER upward even if NEER stays flat, widening their divergence.',
    explanation_hi:
      'कथन 1 सही है: NEER विदेशी मुद्राओं के संदर्भ में घरेलू मुद्रा की द्विपक्षीय अंकित विनिमय दरों का भारित औसत है; इसमें वृद्धि रुपये की मज़बूती दर्शाती है। कथन 2 गलत है: REER में वृद्धि का अर्थ वास्तविक मूल्यवर्धन है, जिससे भारतीय निर्यात महँगे हो जाते हैं और व्यापार प्रतिस्पर्धात्मकता में कमी आती है, सुधार नहीं। कथन 3 सही है: चूँकि REER घरेलू और विदेशी मुद्रास्फीति के अंतर को शामिल करता है, अधिक घरेलू मुद्रास्फीति NEER और REER के बीच अंतर बढ़ाती है।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'BALANCED_POSSIBILITY_CLUE'),
    trap_keywords: ['improvement in trade competitiveness', 'increasing divergence'],
    trap_keywords_hi: ['व्यापार प्रतिस्पर्धात्मकता में सुधार', 'बढ़ते हुए अपसरण'],
    peer_accuracy: 46.8,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.PYQ_ECONOMY_TBILLS_GSEC,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2018,
    subject: 'Economy',
    module_name: 'Money Market & Public Debt',
    topic: 'Government Securities & Treasury Bills',
    concept_cluster: 'Sovereign Debt Instruments & RBI Debt Management',
    peripheral_angles: [
      'State Development Loans (SDLs) managed by RBI under Section 21A',
      'Zero-coupon discount issuance of T-Bills (91, 182, 364 days)',
      'Cash Management Bills (CMBs) below 91 days',
      'Ways and Means Advances (WMA) for temporary mismatches',
    ],
    csat_category: null,
    question_text: 'Consider the following statements:',
    question_text_hi: 'निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Reserve Bank of India manages and services Government of India Securities but not any State Government Securities.',
        is_correct: false,
      },
      {
        id: '2',
        text: 'Treasury bills are issued by the Government of India and there are no treasury bills issued by the State Governments.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'Treasury bills are issued at a discount from the par value.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'भारतीय रिज़र्व बैंक, भारत सरकार की प्रतिभूतियों का प्रबंधन और सेवा करता है, किंतु किसी राज्य सरकार की प्रतिभूतियों का नहीं।',
        is_correct: false,
      },
      {
        id: '2',
        text: 'ट्रेज़री बिल भारत सरकार द्वारा जारी किए जाते हैं और राज्य सरकारों द्वारा कोई ट्रेज़री बिल जारी नहीं किए जाते।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'ट्रेज़री बिल अपने सममूल्य (par value) से बट्टे (discount) पर जारी किए जाते हैं।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '3 only' },
      { key: 'C', text: '2 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 3' },
      { key: 'C', text: 'केवल 2 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'C',
    explanation:
      'Statement 1 is incorrect: Under the RBI Act, 1934 (Section 21A), the RBI acts as debt manager for BOTH the Central Government and State Governments (by agreement), managing State Development Loans (SDLs). Notice the extreme exclusion phrase "not any". Statement 2 is correct: Only the Central Government issues Treasury Bills (91-day, 182-day, 364-day); State Governments do not issue T-Bills. Statement 3 is correct: T-Bills are zero-coupon short-term instruments issued at a discount and redeemed at face (par) value on maturity.',
    explanation_hi:
      'कथन 1 गलत है: आरबीआई अधिनियम, 1934 (धारा 21A) के अंतर्गत भारतीय रिज़र्व बैंक केंद्र सरकार और राज्य सरकारों (समझौते के तहत राज्य विकास ऋण/SDL) दोनों की प्रतिभूतियों का प्रबंधन करता है। कथन 2 सही है: ट्रेज़री बिल (91, 182, 364 दिन) केवल केंद्र सरकार जारी करती है, राज्य सरकारें नहीं। कथन 3 सही है: ट्रेज़री बिल अंकित मूल्य से कम (बट्टे) पर जारी होते हैं और परिपक्वता पर पूरे अंकित मूल्य पर भुनाए जाते हैं।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('CONTRAST_FLAWED_REASON', 'EXTREME_SCOPE_TRAP'),
    trap_keywords: ['not any State Government Securities', 'no treasury bills'],
    trap_keywords_hi: ['किसी राज्य सरकार की प्रतिभूतियों का नहीं', 'कोई ट्रेज़री बिल जारी नहीं'],
    peer_accuracy: 61.5,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.PYQ_ENV_ELEPHANTS,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2020,
    subject: 'Environment',
    module_name: 'Biodiversity & Species Conservation',
    topic: 'Indian Elephant Ecology & Distribution',
    concept_cluster: 'Flagship Fauna Biology & Conservation Governance',
    peripheral_angles: [
      'Project Elephant (1992) Centrally Sponsored Scheme',
      'MIKE programme under CITES',
      'Karnataka highest wild elephant population',
      'Wildlife Protection Act Schedule I protection',
    ],
    csat_category: null,
    question_text:
      'With reference to Indian elephants, consider the following statements:',
    question_text_hi:
      'भारतीय हाथियों के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The leader of an elephant group is a female.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'The maximum gestation period can be 22 months.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'An elephant can normally go on calving till the age of 40 years only.',
        is_correct: false,
      },
      {
        id: '4',
        text: 'Among the States in India, the highest elephant population is in Kerala.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'हाथियों के समूह का नेतृत्व मादा करती है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'हाथी की अधिकतम गर्भावधि 22 माह तक हो सकती है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'सामान्यतः हाथी में केवल 40 वर्ष की आयु तक ही बच्चे पैदा करने की क्षमता होती है।',
        is_correct: false,
      },
      {
        id: '4',
        text: 'भारत के राज्यों में हाथियों की सर्वाधिक जीवसंख्या केरल में है।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 4 only' },
      { key: 'C', text: '3 only' },
      { key: 'D', text: '1, 3 and 4 only' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 4' },
      { key: 'C', text: 'केवल 3' },
      { key: 'D', text: 'केवल 1, 3 और 4' },
    ],
    correct_option: 'A',
    explanation:
      'Statement 1 is correct: Elephant herds are matriarchal, led by the oldest and largest female. Statement 2 is correct: Elephants have the longest gestation period among land mammals, lasting 18 to 22 months. Statement 3 is incorrect (extreme-word trap: "40 years only"): Female elephants remain fertile and can calve up to around 60–65 years of age. Statement 4 is incorrect: Karnataka holds the highest wild elephant population in India, followed by Assam and Kerala.',
    explanation_hi:
      'कथन 1 सही है: हाथियों का झुंड मातृसत्तात्मक होता है जिसका नेतृत्व सबसे बड़ी मादा करती है। कथन 2 सही है: स्थलीय स्तनधारियों में हाथी की गर्भावधि सबसे लंबी (18 से 22 माह) होती है। कथन 3 गलत है ("केवल 40 वर्ष" ध्यान दें): मादा हाथी लगभग 60–65 वर्ष की आयु तक बच्चे पैदा कर सकती है। कथन 4 गलत है: भारत में सर्वाधिक जंगली हाथी कर्नाटक में हैं, उसके बाद असम और केरल आते हैं।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('EXTREME_SCOPE_TRAP', 'BALANCED_POSSIBILITY_CLUE'),
    trap_keywords: ['40 years only', 'highest elephant population is in Kerala'],
    trap_keywords_hi: ['केवल 40 वर्ष', 'सर्वाधिक जीवसंख्या केरल में'],
    peer_accuracy: 49.3,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.PYQ_HISTORY_MITAKSHARA,
    paper_type: 'GS_1',
    source_type: 'PYQ_15YR',
    exam_source: 'CSE',
    parent_pyq_id: null,
    year: 2021,
    subject: 'History',
    module_name: 'Ancient & Early Medieval Society',
    topic: 'Schools of Hindu Law (Mitakshara & Dayabhaga)',
    concept_cluster: 'Dharmashastra Jurisprudence & Inheritance Systems',
    peripheral_angles: [
      'Vijnaneshwara commentary on Yajnavalkya Smriti',
      'Jimutavahana Dayabhaga in Bengal & Assam',
      'Coparcenary right by birth vs survivorship/death',
      'Stridhana rights in ancient Indian legal treatises',
    ],
    csat_category: null,
    question_text:
      'With reference to the history of ancient India, which of the following statements is/are correct?',
    question_text_hi:
      'प्राचीन भारत के इतिहास के संदर्भ में, निम्नलिखित कथनों में से कौन-सा/से सही है/हैं?',
    statements: [
      {
        id: '1',
        text: 'Mitakshara was the civil law for upper castes and Dayabhaga was the civil law for lower castes.',
        is_correct: false,
      },
      {
        id: '2',
        text: 'In the Mitakshara system, the sons can claim right to the property during the lifetime of the father, whereas in the Dayabhaga system, it is only after the death of the father that the sons can claim right to the property.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'The Mitakshara system deals with the matters related to the property held by male members only of a family, whereas the Dayabhaga system deals with the matters related to the property held by both male and female members of a family.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'मिताक्षरा ऊँची जाति की सिविल विधि थी और दायभाग निम्न जाति की सिविल विधि थी।',
        is_correct: false,
      },
      {
        id: '2',
        text: 'मिताक्षरा व्यवस्था में पुत्र अपने पिता के जीवनकाल में ही संपत्ति पर अधिकार का दावा कर सकते थे, जबकि दायभाग व्यवस्था में पिता की मृत्यु के उपरांत ही पुत्र संपत्ति पर अधिकार का दावा कर सकते थे।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'मिताक्षरा व्यवस्था किसी परिवार के केवल पुरुष सदस्यों के संपत्ति-संबंधी मामलों पर विचार करती है, जबकि दायभाग व्यवस्था किसी परिवार के पुरुष एवं महिला दोनों सदस्यों के संपत्ति-संबंधी मामलों पर विचार करती है।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2' },
      { key: 'B', text: '2 only' },
      { key: 'C', text: '1 and 3' },
      { key: 'D', text: '3 only' },
    ],
    options_hi: [
      { key: 'A', text: '1 और 2' },
      { key: 'B', text: 'केवल 2' },
      { key: 'C', text: '1 और 3' },
      { key: 'D', text: 'केवल 3' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is incorrect: The distinction between Mitakshara and Dayabhaga was REGIONAL, not caste-based—Dayabhaga prevailed in Bengal and Assam, while Mitakshara prevailed across the rest of India. Statement 2 is correct: Under Mitakshara, a son acquires a birthright (coparcenary interest) in ancestral property during his father\'s lifetime; under Dayabhaga, inheritance opens only upon the father\'s death. Statement 3 is incorrect ("male members only" trap): Both schools dealt with property rights including Stridhana (women\'s property), though Dayabhaga gave widows broader rights over a deceased husband\'s share.',
    explanation_hi:
      'कथन 1 गलत है: मिताक्षरा और दायभाग के बीच अंतर क्षेत्रीय था, जाति-आधारित नहीं—दायभाग बंगाल और असम में प्रचलित था, जबकि मिताक्षरा शेष भारत में। कथन 2 सही है: मिताक्षरा में पुत्र को जन्म से ही पैतृक संपत्ति में अधिकार मिलता था, जबकि दायभाग में पिता की मृत्यु के बाद। कथन 3 गलत है ("केवल पुरुष सदस्यों"): दोनों व्यवस्थाएँ स्त्रीधन सहित महिलाओं की संपत्ति से भी संबंधित थीं।',
    selection_tier: 'BOUNCER',
    signal_tags: sig('EXTREME_SCOPE_TRAP', 'CONTRAST_FLAWED_REASON'),
    trap_keywords: ['upper castes', 'lower castes', 'male members only'],
    trap_keywords_hi: ['ऊँची जाति', 'निम्न जाति', 'केवल पुरुष सदस्यों'],
    peer_accuracy: 31.7,
    created_at: SEED_TIMESTAMP,
  },

  // --------------------------------------------------------------------------
  // PART B: 6 STATIC AROUND-PYQ PERIPHERAL QUESTIONS (linked via parent_pyq_id)
  // --------------------------------------------------------------------------
  {
    id: Q_IDS.AROUND_POLITY_MINISTERS,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_POLITY_MINISTERS,
    year: null,
    subject: 'Polity',
    module_name: 'Union Executive & Parliament',
    topic: 'Council of Ministers (State & UT Caps)',
    concept_cluster: 'Executive Strength & Constitutional Classification',
    peripheral_angles: [
      'Article 164(1A) minimum 12 ministers floor',
      'Article 239AA 10% cap for NCT of Delhi',
      'Article 352 explicit textual reference to Cabinet',
    ],
    csat_category: null,
    question_text:
      'With reference to the Constitutional provisions governing the Council of Ministers in India, consider the following statements:',
    question_text_hi:
      'भारत में मंत्रिपरिषद से संबंधित संवैधानिक प्रावधानों के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'While the 91st Constitutional Amendment Act caps the size of a State Council of Ministers at 15 percent of the Legislative Assembly strength, it also mandates a minimum floor of 12 ministers including the Chief Minister.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'For the National Capital Territory of Delhi, the Constitution limits the size of the Council of Ministers to not more than 10 percent of the total number of members in the Legislative Assembly.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'The term "Cabinet" was originally defined in Article 74 of the Constitution of India and later expanded by the 42nd Constitutional Amendment Act.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'जहाँ 91वाँ संविधान संशोधन अधिनियम राज्य मंत्रिपरिषद की अधिकतम संख्या विधानसभा की कुल सदस्य संख्या के 15 प्रतिशत तक सीमित करता है, वहीं यह मुख्यमंत्री सहित न्यूनतम 12 मंत्रियों की सीमा भी अनिवार्य करता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'राष्ट्रीय राजधानी क्षेत्र दिल्ली के लिए, संविधान मंत्रिपरिषद की संख्या को विधानसभा के कुल सदस्यों के 10 प्रतिशत से अधिक न होने तक सीमित करता है।',
        is_correct: true,
      },
      {
        id: '3',
        text: '"मंत्रिमंडल (कैबिनेट)" शब्द को मूल रूप से भारत के संविधान के अनुच्छेद 74 में परिभाषित किया गया था और बाद में 42वें संविधान संशोधन अधिनियम द्वारा इसका विस्तार किया गया।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: 'Only one' },
      { key: 'B', text: 'Only two' },
      { key: 'C', text: 'All three' },
      { key: 'D', text: 'None' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक' },
      { key: 'B', text: 'केवल दो' },
      { key: 'C', text: 'सभी तीन' },
      { key: 'D', text: 'कोई भी नहीं' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is correct: Article 164(1A), added by the 91st Amendment Act (2003), sets a 15% ceiling AND a floor of not less than 12 ministers (including the CM) for States. Statement 2 is correct: Under Article 239AA(4), Delhi\'s Council of Ministers cannot exceed 10% of the 70-member Legislative Assembly (i.e., maximum 7 ministers including CM). Statement 3 is incorrect: The word "Cabinet" did NOT exist in the original Constitution; it was inserted exclusively in Article 352(3) by the 44th Constitutional Amendment Act, 1978. Hence, only two statements are correct.',
    explanation_hi:
      'कथन 1 सही है: 91वें संशोधन अधिनियम (2003) द्वारा जोड़े गए अनुच्छेद 164(1A) में राज्यों के लिए 15% की अधिकतम सीमा के साथ-साथ मुख्यमंत्री सहित न्यूनतम 12 मंत्रियों की सीमा निर्धारित की गई है। कथन 2 सही है: अनुच्छेद 239AA(4) के अंतर्गत दिल्ली की मंत्रिपरिषद 70-सदस्यीय विधानसभा के 10% (अधिकतम 7 मंत्री) से अधिक नहीं हो सकती। कथन 3 गलत है: "कैबिनेट" शब्द मूल संविधान में नहीं था; इसे केवल अनुच्छेद 352(3) में 44वें संविधान संशोधन अधिनियम, 1978 द्वारा जोड़ा गया था। अतः केवल दो कथन सही हैं।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'OPTION_PAIR_STRUCTURE'),
    trap_keywords: ['originally defined in Article 74', '42nd Constitutional Amendment'],
    trap_keywords_hi: ['अनुच्छेद 74 में परिभाषित', '42वें संविधान संशोधन'],
    peer_accuracy: 44.5,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.AROUND_POLITY_ANTIDEFECTION,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_POLITY_ANTIDEFECTION,
    year: null,
    subject: 'Polity',
    module_name: 'Union Executive & Parliament',
    topic: 'Tenth Schedule Exceptions & Judicial Review',
    concept_cluster: 'Tenth Schedule Disqualification & Presiding Officer Powers',
    peripheral_angles: [
      '91st Amendment removal of 1/3rd split defense',
      'Presiding officer exemption under Paragraph 5',
      'Kihoto Hollohan (1992) tribunal status of Speaker',
    ],
    csat_category: null,
    question_text:
      'Consider the following statements regarding the Tenth Schedule of the Constitution of India:',
    question_text_hi:
      'भारत के संविधान की दसवीं अनुसूची के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'A person elected as Speaker of the Lok Sabha does not incur disqualification if they voluntarily resign from their political party upon election and rejoin it after demitting office.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'The exemption from disqualification on the ground of a one-third "split" in a legislature party was omitted by the 91st Constitutional Amendment Act, 2003.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'As ruled in the Kihoto Hollohan case (1992), courts can intervene at an interlocutory stage even before the Presiding Officer pronounces a final decision on a disqualification petition.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'लोकसभा अध्यक्ष चुने जाने पर यदि कोई व्यक्ति स्वेच्छा से अपने राजनीतिक दल की सदस्यता छोड़ दे और पद छोड़ने के बाद पुनः उसमें शामिल हो जाए, तो उस पर दल-बदल के तहत अयोग्यता लागू नहीं होती।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'विधायी दल में एक-तिहाई "विभाजन (split)" के आधार पर अयोग्यता से मिलने वाली छूट को 91वें संविधान संशोधन अधिनियम, 2003 द्वारा समाप्त कर दिया गया।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'किहोतो होलोहन मामले (1992) के निर्णय के अनुसार, पीठासीन अधिकारी द्वारा अयोग्यता याचिका पर अंतिम निर्णय सुनाए जाने से पहले ही अंतरिम (interlocutory) चरण में न्यायालय हस्तक्षेप कर सकते हैं।',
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
    explanation:
      'Statement 1 is correct: Paragraph 5 of the Tenth Schedule specifically exempts the Speaker/Deputy Speaker of Lok Sabha/Assemblies and Deputy Chairman of Rajya Sabha/Chairman of Legislative Councils to uphold impartiality. Statement 2 is correct: Paragraph 3 (allowing 1/3rd split) was deleted by the 91st Amendment Act, 2003, leaving only the 2/3rd merger exception under Paragraph 4. Statement 3 is incorrect: In Kihoto Hollohan (1992), the Supreme Court held that judicial review applies ONLY AFTER the Presiding Officer makes a final decision, and quia timet / interlocutory judicial intervention is ordinarily barred.',
    explanation_hi:
      'कथन 1 सही है: दसवीं अनुसूची का पैरा 5 निष्पक्षता बनाए रखने के लिए लोकसभा/विधानसभा के अध्यक्ष-उपाध्यक्ष और राज्यसभा के उपसभापति/विधान परिषद के सभापति को विशेष छूट देता है। कथन 2 सही है: 91वें संशोधन अधिनियम, 2003 द्वारा पैरा 3 (एक-तिहाई विभाजन की छूट) को हटा दिया गया, अब केवल दो-तिहाई विलय (पैरा 4) को छूट है। कथन 3 गलत है: किहोतो होलोहन (1992) में सर्वोच्च न्यायालय ने कहा कि न्यायिक समीक्षा केवल पीठासीन अधिकारी के अंतिम निर्णय के बाद ही लागू होती है; उससे पहले अंतरिम हस्तक्षेप सामान्यतः वर्जित है।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'EXTREME_SCOPE_TRAP'),
    trap_keywords: ['interlocutory stage', 'even before'],
    trap_keywords_hi: ['अंतरिम (interlocutory) चरण', 'निर्णय सुनाए जाने से पहले ही'],
    peer_accuracy: 48.1,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.AROUND_ECONOMY_NEER_REER,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_ECONOMY_NEER_REER,
    year: null,
    subject: 'Economy',
    module_name: 'External Sector & Balance of Payments',
    topic: 'RBI FX Intervention & Exchange Rate Indices',
    concept_cluster: 'Effective Exchange Rates & Export Competitiveness',
    peripheral_angles: [
      'RBI 40-currency vs 6-currency baskets',
      'Sterilized FX intervention via OMO/MSS',
      'Currency depreciation impact on Current Account (Marshall-Lerner)',
    ],
    csat_category: null,
    question_text:
      'With reference to exchange rate management in India, consider the following statements:',
    question_text_hi:
      'भारत में विनिमय दर प्रबंधन के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Reserve Bank of India publishes NEER and REER indices based on both a narrow 6-currency basket and a broad 40-currency trade-weighted basket.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'When the RBI buys foreign exchange from the market to curb rupee appreciation and simultaneously sells Government Securities through Open Market Operations, it is conducting sterilized intervention.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'A depreciation of the domestic currency always leads to an immediate improvement in the trade balance regardless of the price elasticity of exports and imports.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'भारतीय रिज़र्व बैंक संकीर्ण 6-मुद्रा बास्केट और व्यापक 40-मुद्रा व्यापार-भारित बास्केट, दोनों के आधार पर NEER और REER सूचकांक प्रकाशित करता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'जब आरबीआई रुपये के मूल्यवर्धन को रोकने के लिए बाज़ार से विदेशी मुद्रा खरीदता है और साथ ही खुले बाज़ार परिचालन (OMO) के माध्यम से सरकारी प्रतिभूतियाँ बेचता है, तो इसे निष्फल हस्तक्षेप (sterilized intervention) कहा जाता है।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'घरेलू मुद्रा का मूल्यह्रास निर्यात और आयात की कीमत लोच की परवाह किए बिना हमेशा व्यापार संतुलन में तत्काल सुधार लाता है।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: 'Only one' },
      { key: 'B', text: 'Only two' },
      { key: 'C', text: 'All three' },
      { key: 'D', text: 'None' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक' },
      { key: 'B', text: 'केवल दो' },
      { key: 'C', text: 'सभी तीन' },
      { key: 'D', text: 'कोई भी नहीं' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is correct: In 2021, the RBI expanded its broad trade-weighted basket from 36 to 40 currencies (while retaining the 6-currency basket), using CPI for REER inflation adjustment. Statement 2 is correct: Buying FX injects rupee liquidity; simultaneously selling G-Secs drains excess liquidity so domestic money supply remains unchanged—classic sterilized intervention. Statement 3 is incorrect ("always" + "regardless" extreme trap): Per the Marshall-Lerner condition and J-curve effect, depreciation improves the trade balance only if the sum of export and import price elasticities exceeds 1, and in the short run inelastic import bills (like crude oil) often worsen the deficit first.',
    explanation_hi:
      'कथन 1 सही है: 2021 में आरबीआई ने अपने व्यापक व्यापार-भारित बास्केट को 36 से बढ़ाकर 40 मुद्राओं का कर दिया (6-मुद्रा बास्केट को बरकरार रखते हुए)। कथन 2 सही है: विदेशी मुद्रा खरीदने से बाज़ार में रुपये की तरलता बढ़ती है; साथ में सरकारी प्रतिभूतियाँ बेचकर अतिरिक्त तरलता सोख लेना निष्फल हस्तक्षेप (sterilized intervention) कहलाता है। कथन 3 गलत है ("हमेशा" और "परवाह किए बिना" अतिवादी ट्रैप): मार्शल-लर्नर शर्त और J-वक्र प्रभाव के अनुसार, मूल्यह्रास तभी व्यापार संतुलन सुधारता है जब निर्यात और आयात की कीमत लोच का योग 1 से अधिक हो।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('EXTREME_SCOPE_TRAP', 'OPTION_PAIR_STRUCTURE'),
    trap_keywords: ['always leads', 'immediate improvement', 'regardless of'],
    trap_keywords_hi: ['हमेशा', 'तत्काल सुधार', 'परवाह किए बिना'],
    peer_accuracy: 58.9,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.AROUND_ECONOMY_TBILLS_GSEC,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_ECONOMY_TBILLS_GSEC,
    year: null,
    subject: 'Economy',
    module_name: 'Money Market & Public Debt',
    topic: 'CMBs, WMA & Retail G-Sec Market',
    concept_cluster: 'Sovereign Debt Instruments & RBI Debt Management',
    peripheral_angles: [
      'Cash Management Bills (<91 days) SLR eligibility',
      'Ways and Means Advances (WMA) not a source of fiscal deficit funding',
      'RBI Retail Direct Gilt (RDG) scheme access',
    ],
    csat_category: null,
    question_text:
      'With reference to sovereign short-term liquidity and debt instruments in India, consider the following statements:',
    question_text_hi:
      'भारत में अल्पकालिक संप्रभु तरलता और ऋण साधनों के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'Cash Management Bills (CMBs) share the generic character of Treasury Bills but are issued for maturities of less than 91 days.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Ways and Means Advances (WMA) are extended by the Reserve Bank of India exclusively to the Central Government to bridge temporary mismatches in receipts and payments.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'Under the RBI Retail Direct Scheme, individual retail investors can directly purchase State Development Loans (SDLs) as well as Treasury Bills in primary auctions.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'नकद प्रबंधन बिल (CMBs) की सामान्य प्रकृति ट्रेज़री बिलों जैसी होती है, लेकिन इन्हें 91 दिनों से कम की परिपक्वता अवधि के लिए जारी किया जाता है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'अर्थोपाय अग्रिम (WMA) प्राप्तियों और भुगतानों में अस्थायी असंतुलन को पाटने के लिए भारतीय रिज़र्व बैंक द्वारा केवल केंद्र सरकार को प्रदान किए जाते हैं।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'आरबीआई रिटेल डायरेक्ट योजना के अंतर्गत, व्यक्तिगत खुदरा निवेशक प्राथमिक नीलामियों में सीधे राज्य विकास ऋण (SDLs) और ट्रेज़री बिल खरीद सकते हैं।',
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
    explanation:
      'Statement 1 is correct: Introduced in 2010, CMBs are non-standard, discounted instruments issued for maturities under 91 days to meet temporary Central Government cash flow mismatches, and they qualify for SLR. Statement 2 is incorrect ("exclusively" trap): Under Section 17(5) of the RBI Act, 1934, WMA facilities are provided to BOTH the Central Government and State Governments (including UTs with legislatures). Statement 3 is correct: The RBI Retail Direct Gilt (RDG) account enables retail investors to invest directly in G-Secs, T-Bills, SDLs, and Sovereign Gold Bonds with zero account fee.',
    explanation_hi:
      'कथन 1 सही है: 2010 में शुरू किए गए CMBs 91 दिनों से कम अवधि के बट्टे पर जारी साधन हैं जो SLR के लिए योग्य होते हैं। कथन 2 गलत है ("केवल" अतिवादी ट्रैप): आरबीआई अधिनियम, 1934 की धारा 17(5) के अंतर्गत WMA सुविधा केंद्र और राज्य सरकारों (विधानमंडल वाले केंद्र शासित प्रदेशों सहित) दोनों को दी जाती है। कथन 3 सही है: आरबीआई रिटेल डायरेक्ट गिल्ट खाते से खुदरा निवेशक सीधे G-Secs, ट्रेज़री बिल और SDLs में निवेश कर सकते हैं।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('EXTREME_SCOPE_TRAP', 'FACT_DATA_SWAP_TRAP'),
    trap_keywords: ['exclusively to the Central Government'],
    trap_keywords_hi: ['केवल केंद्र सरकार को'],
    peer_accuracy: 63.0,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.AROUND_ENV_ELEPHANTS,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_ENV_ELEPHANTS,
    year: null,
    subject: 'Environment',
    module_name: 'Biodiversity & Species Conservation',
    topic: 'Project Elephant & Global Elephant Governance',
    concept_cluster: 'Flagship Fauna Biology & Conservation Governance',
    peripheral_angles: [
      'MIKE programme under CITES (not IUCN)',
      'Asian Elephant IUCN Endangered status',
      'Elephant Reserves statutory vs administrative status under WPA 1972',
    ],
    csat_category: null,
    question_text:
      'Consider the following statements regarding Elephant Conservation frameworks in India:',
    question_text_hi:
      'भारत में हाथी संरक्षण ढाँचे के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Monitoring the Illegal Killing of Elephants (MIKE) programme is an international collaboration established under the Convention on International Trade in Endangered Species (CITES).',
        is_correct: true,
      },
      {
        id: '2',
        text: 'Like Tiger Reserves, "Elephant Reserves" are explicitly defined and notified as a distinct statutory protected area category under the Wildlife (Protection) Act, 1972.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'The Asian Elephant (Elephas maximus) is classified as "Endangered" on the IUCN Red List and listed under Schedule I of the Wildlife (Protection) Act, 1972.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'हाथियों की अवैध हत्या की निगरानी (MIKE) कार्यक्रम संकटग्रस्त प्रजातियों के अंतर्राष्ट्रीय व्यापार पर कन्वेंशन (CITES) के अंतर्गत स्थापित एक अंतर्राष्ट्रीय पहल है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'टाइगर रिज़र्व की तरह, "हाथी रिज़र्व" को भी वन्यजीव (संरक्षण) अधिनियम, 1972 के अंतर्गत एक अलग वैधानिक संरक्षित क्षेत्र श्रेणी के रूप में स्पष्ट रूप से परिभाषित और अधिसूचित किया गया है।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'एशियाई हाथी (Elephas maximus) को IUCN रेड लिस्ट में "संकटग्रस्त (Endangered)" के रूप में वर्गीकृत किया गया है और वन्यजीव (संरक्षण) अधिनियम, 1972 की अनुसूची I में सूचीबद्ध किया गया है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: 'Only one' },
      { key: 'B', text: 'Only two' },
      { key: 'C', text: 'All three' },
      { key: 'D', text: 'None' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक' },
      { key: 'B', text: 'केवल दो' },
      { key: 'C', text: 'सभी तीन' },
      { key: 'D', text: 'कोई भी नहीं' },
    ],
    correct_option: 'B',
    explanation:
      'Statement 1 is correct: MIKE was mandated by CITES CoP-10 (1997) to measure poaching trends across Africa and Asia (India has 10 MIKE sites). Statement 2 is incorrect (high-yield UPSC distinction!): Unlike Tiger Reserves (which gained statutory backing via the 2006 amendment establishing NTCA), "Elephant Reserves" are administrative divisions notified by State Governments under Project Elephant and do NOT have a separate statutory protected area category in the WPA, 1972. Statement 3 is correct: Asian Elephants are IUCN Endangered and Schedule I protected. Hence, only two statements are correct.',
    explanation_hi:
      'कथन 1 सही है: MIKE कार्यक्रम की स्थापना CITES CoP-10 (1997) के अंतर्गत अवैध शिकार की निगरानी के लिए की गई थी (भारत में 10 MIKE स्थल हैं)। कथन 2 गलत है: टाइगर रिज़र्व (जिन्हें 2006 के संशोधन से वैधानिक दर्जा मिला) के विपरीत, "हाथी रिज़र्व" प्रोजेक्ट एलिफेंट के अंतर्गत राज्य सरकारों द्वारा अधिसूचित प्रशासनिक क्षेत्र हैं और वन्यजीव (संरक्षण) अधिनियम, 1972 में इनकी अलग वैधानिक श्रेणी नहीं है। कथन 3 सही है: एशियाई हाथी IUCN रेड लिस्ट में Endangered और WPA की अनुसूची I में शामिल है। अतः केवल दो कथन सही हैं।',
    selection_tier: 'BOUNCER',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'OPTION_PAIR_STRUCTURE'),
    trap_keywords: ['explicitly defined', 'distinct statutory protected area'],
    trap_keywords_hi: ['स्पष्ट रूप से परिभाषित', 'अलग वैधानिक संरक्षित क्षेत्र श्रेणी'],
    peer_accuracy: 34.6,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.AROUND_HISTORY_MITAKSHARA,
    paper_type: 'GS_1',
    source_type: 'STATIC_AROUND_PYQ',
    exam_source: 'GENERATED',
    parent_pyq_id: Q_IDS.PYQ_HISTORY_MITAKSHARA,
    year: null,
    subject: 'History',
    module_name: 'Ancient & Early Medieval Society',
    topic: 'Dharmashastra Authors & Stridhana',
    concept_cluster: 'Dharmashastra Jurisprudence & Inheritance Systems',
    peripheral_angles: [
      'Vijnaneshwara commentary on Yajnavalkya Smriti',
      'Western Chalukya patronage (Vikramaditya VI)',
      'Jimutavahana Dayabhaga treatise',
    ],
    csat_category: null,
    question_text:
      'With reference to early medieval Indian legal treatises, consider the following statements:',
    question_text_hi:
      'प्रारंभिक मध्यकालीन भारतीय विधि ग्रंथों के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Mitakshara was composed by Vijnaneshwara as a commentary on the Yajnavalkya Smriti during the reign of Western Chalukya ruler Vikramaditya VI.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'The Dayabhaga treatise was authored by Jimutavahana and primarily governed inheritance law in Bengal and Assam.',
        is_correct: true,
      },
      {
        id: '3',
        text: 'In Dharmashastra literature, Stridhana referred exclusively to land revenue grants made by kings to Brahmana households.',
        is_correct: false,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'मिताक्षरा की रचना विज्ञानेश्वर ने पश्चिमी चालुक्य शासक विक्रमादित्य षष्ठ के शासनकाल में याज्ञवल्क्य स्मृति पर टीका के रूप में की थी।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'दायभाग ग्रंथ की रचना जीमूतवाहन ने की थी और यह मुख्य रूप से बंगाल और असम में उत्तराधिकार विधि को नियंत्रित करता था।',
        is_correct: true,
      },
      {
        id: '3',
        text: 'धर्मशास्त्र साहित्य में, स्त्रीधन का अर्थ केवल राजाओं द्वारा ब्राह्मण परिवारों को दिए जाने वाले भू-राजस्व अनुदान से था।',
        is_correct: false,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '2 and 3 only' },
      { key: 'C', text: '1 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 2 और 3' },
      { key: 'C', text: 'केवल 1' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'A',
    explanation:
      'Statement 1 is correct: Vijnaneshwara (late 11th–early 12th century) wrote Mitakshara as a commentary on Yajnavalkya Smriti at the court of Vikramaditya VI of the Western Chalukyas of Kalyani. Statement 2 is correct: Jimutavahana (12th century) composed Dayabhaga, which served as the authoritative inheritance digest in Bengal and Assam. Statement 3 is incorrect: Stridhana denoted gifts and wealth received by a woman at marriage or during her lifetime over which she held proprietary rights (whereas tax-free land grants to Brahmanas were called Brahmadeya or Agrahara).',
    explanation_hi:
      'कथन 1 सही है: विज्ञानेश्वर ने कल्याणी के पश्चिमी चालुक्य शासक विक्रमादित्य षष्ठ के दरबार में याज्ञवल्क्य स्मृति पर मिताक्षरा टीका लिखी। कथन 2 सही है: जीमूतवाहन द्वारा रचित दायभाग बंगाल और असम में उत्तराधिकार का प्रमुख ग्रंथ था। कथन 3 गलत है: "स्त्री + धन" (शब्द-अर्थ क्लू) विवाह या जीवनकाल में स्त्री को प्राप्त उपहार व संपत्ति को दर्शाता है, जबकि ब्राह्मणों को दिए गए कर-मुक्त भूमि अनुदान को ब्रह्मदेय या अग्रहार कहा जाता था।',
    selection_tier: 'BOUNCER',
    signal_tags: sig('ROOT_WORD_HINDI_CLUE', 'EXTREME_SCOPE_TRAP'),
    trap_keywords: ['exclusively to land revenue grants'],
    trap_keywords_hi: ['केवल राजाओं द्वारा ब्राह्मण परिवारों को दिए जाने वाले भू-राजस्व अनुदान'],
    peer_accuracy: 38.4,
    created_at: SEED_TIMESTAMP,
  },

  // --------------------------------------------------------------------------
  // PART C: 3 WEEKLY CURRENT AFFAIRS QUESTIONS (Backward Static Linkage)
  // --------------------------------------------------------------------------
  {
    id: Q_IDS.CA_POLITY_FINANCE_COMM,
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'GENERATED',
    parent_pyq_id: null,
    year: 2026,
    subject: 'Polity',
    module_name: 'Constitutional Bodies & Fiscal Federalism',
    topic: '16th Finance Commission & Divisible Pool (Art 270/280)',
    concept_cluster: 'Centre-State Financial Relations & Tax Devolution',
    peripheral_angles: [
      'Article 270 exclusion of cesses and surcharges',
      'Article 275 statutory grants-in-aid',
      'Advisory nature of Finance Commission recommendations',
    ],
    csat_category: null,
    question_text:
      'In the context of recent 16th Finance Commission consultations with State Governments on fiscal federalism, consider the following statements:',
    question_text_hi:
      'राजकोषीय संघवाद पर राज्य सरकारों के साथ 16वें वित्त आयोग की हालिया चर्चाओं के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'Under Article 270 of the Constitution of India, proceeds from cesses and surcharges levied by the Union for specific purposes are excluded from the divisible pool shared with States.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'The recommendations made by the Finance Commission regarding vertical and horizontal devolution are constitutionally binding on the Union Government.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'The Finance Commission is also mandated to recommend measures to augment the Consolidated Fund of a State to supplement the resources of Panchayats and Municipalities.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'भारत के संविधान के अनुच्छेद 270 के अंतर्गत, विशिष्ट उद्देश्यों के लिए संघ द्वारा लगाए गए उपकर (cess) और अधिभार (surcharge) से प्राप्त आय को राज्यों के साथ साझा किए जाने वाले विभाज्य पूल से बाहर रखा गया है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'ऊर्ध्वाधर और क्षैतिज कर हस्तांतरण के संबंध में वित्त आयोग द्वारा की गई सिफारिशें केंद्र सरकार पर संवैधानिक रूप से बाध्यकारी होती हैं।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'वित्त आयोग को पंचायतों और नगरपालिकाओं के संसाधनों की पूर्ति के लिए राज्य की संचित निधि को बढ़ाने के उपायों की सिफारिश करने का भी दायित्व सौंपा गया है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: '1 and 2 only' },
      { key: 'B', text: '1 and 3 only' },
      { key: 'C', text: '2 and 3 only' },
      { key: 'D', text: '1, 2 and 3' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल 1 और 2' },
      { key: 'B', text: 'केवल 1 और 3' },
      { key: 'C', text: 'केवल 2 और 3' },
      { key: 'D', text: '1, 2 और 3' },
    ],
    correct_option: 'B',
    explanation:
      'Backward static linkage from 16th Finance Commission news: Statement 1 is correct—Article 270(1) expressly excludes surcharges under Article 271 and specific-purpose cesses from the divisible tax pool, a frequent flashpoint raised by States before the 16th FC. Statement 2 is incorrect—Finance Commission recommendations under Article 280 are advisory in nature, not constitutionally binding. Statement 3 is correct—Articles 280(3)(bb) and 280(3)(c), inserted via the 73rd and 74th Amendments, require the FC to recommend measures for Panchayats and Municipalities based on State Finance Commission reports.',
    explanation_hi:
      'कथन 1 सही है: अनुच्छेद 270(1) स्पष्ट रूप से अनुच्छेद 271 के अधिभार और विशिष्ट-उद्देश्य उपकरों को विभाज्य कर पूल से बाहर रखता है। कथन 2 गलत है: अनुच्छेद 280 के अंतर्गत वित्त आयोग की सिफारिशें सलाहकारी प्रकृति की होती हैं, केंद्र सरकार पर संवैधानिक रूप से बाध्यकारी नहीं। कथन 3 सही है: 73वें और 74वें संशोधन द्वारा जोड़े गए अनुच्छेद 280(3)(bb) और (c) के तहत वित्त आयोग पंचायतों व नगरपालिकाओं के संसाधन बढ़ाने के उपाय सुझाता है।',
    selection_tier: 'MUST_DO',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'EXTREME_SCOPE_TRAP'),
    trap_keywords: ['constitutionally binding'],
    trap_keywords_hi: ['संवैधानिक रूप से बाध्यकारी'],
    peer_accuracy: 66.1,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.CA_ECONOMY_SDF_MPC,
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'GENERATED',
    parent_pyq_id: null,
    year: 2026,
    subject: 'Economy',
    module_name: 'Monetary Policy & Banking Architecture',
    topic: 'Standing Deposit Facility (SDF) & MPC Statutory Framework',
    concept_cluster: 'LAF Corridor Mechanics & Inflation Targeting',
    peripheral_angles: [
      'SDF as floor of LAF corridor without G-Sec collateral',
      'Section 45ZB of RBI Act, 1934',
      'Casting vote of RBI Governor in MPC',
    ],
    csat_category: null,
    question_text:
      'In the backdrop of recent Monetary Policy Committee (MPC) liquidity operations, consider the following statements:',
    question_text_hi:
      'मौद्रिक नीति समिति (MPC) के हालिया तरलता परिचालनों की पृष्ठभूमि में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'Unlike the fixed-rate Reverse Repo window, the Standing Deposit Facility (SDF) allows the Reserve Bank of India to absorb surplus liquidity without offering Government Securities as collateral.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'The Standing Deposit Facility (SDF) currently serves as the upper ceiling of the Liquidity Adjustment Facility (LAF) corridor, above the Marginal Standing Facility (MSF) rate.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'The Monetary Policy Committee is a statutory body constituted under the Reserve Bank of India Act, 1934, wherein the RBI Governor holds a second or casting vote in the event of a tie.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'स्थिर-दर रिवर्स रेपो खिड़की के विपरीत, स्थायी जमा सुविधा (SDF) भारतीय रिज़र्व बैंक को संपार्श्विक (collateral) के रूप में सरकारी प्रतिभूतियाँ दिए बिना अधिशेष तरलता सोखने की अनुमति देती है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'स्थायी जमा सुविधा (SDF) वर्तमान में सीमांत स्थायी सुविधा (MSF) दर से ऊपर, तरलता समायोजन सुविधा (LAF) कॉरिडोर की ऊपरी सीमा (ceiling) के रूप में कार्य करती है।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'मौद्रिक नीति समिति (MPC) भारतीय रिज़र्व बैंक अधिनियम, 1934 के अंतर्गत गठित एक वैधानिक निकाय है, जिसमें मत बराबर होने की स्थिति में आरबीआई गवर्नर के पास निर्णायक मत (casting vote) होता है।',
        is_correct: true,
      },
    ],
    options: [
      { key: 'A', text: 'Only one' },
      { key: 'B', text: 'Only two' },
      { key: 'C', text: 'All three' },
      { key: 'D', text: 'None' },
    ],
    options_hi: [
      { key: 'A', text: 'केवल एक' },
      { key: 'B', text: 'केवल दो' },
      { key: 'C', text: 'सभी तीन' },
      { key: 'D', text: 'कोई भी नहीं' },
    ],
    correct_option: 'B',
    explanation:
      'Backward static linkage from RBI MPC reviews: Statement 1 is correct—SDF (enabled by the 2018 amendment to Section 17 of the RBI Act and operationalized in April 2022) removes the binding collateral constraint of Reverse Repo. Statement 2 is incorrect (floor vs ceiling reversal trap)—SDF forms the FLOOR of the LAF corridor (25 bps below Repo), while MSF and Bank Rate form the CEILING (25 bps above Repo). Statement 3 is correct—MPC was given statutory backing via Section 45ZB of the RBI Act, 1934, and the Governor chairs it with a casting vote in case of equality of votes.',
    explanation_hi:
      'कथन 1 सही है: SDF (अप्रैल 2022 में लागू) रिवर्स रेपो की संपार्श्विक (collateral) बाध्यता को समाप्त करता है। कथन 2 गलत है (ऊपरी व निचली सीमा की अदला-बदली ट्रैप): SDF, LAF कॉरिडोर की निचली सीमा (floor, रेपो से 25 bps नीचे) बनाता है, जबकि MSF और बैंक दर ऊपरी सीमा (ceiling) बनाते हैं। कथन 3 सही है: आरबीआई अधिनियम, 1934 की धारा 45ZB के तहत MPC एक वैधानिक निकाय है और टाई होने पर गवर्नर को निर्णायक मत मिलता है।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'OPTION_PAIR_STRUCTURE'),
    trap_keywords: ['upper ceiling', 'above the Marginal Standing Facility'],
    trap_keywords_hi: ['ऊपरी सीमा (ceiling)', 'सीमांत स्थायी सुविधा (MSF) दर से ऊपर'],
    peer_accuracy: 52.4,
    created_at: SEED_TIMESTAMP,
  },
  {
    id: Q_IDS.CA_ENV_RAMSAR_MONTREUX,
    paper_type: 'GS_1',
    source_type: 'WEEKLY_CA',
    exam_source: 'GENERATED',
    parent_pyq_id: null,
    year: 2026,
    subject: 'Environment',
    module_name: 'Environmental Conventions & Wetlands',
    topic: 'Ramsar Convention, Montreux Record & Wetland Rules',
    concept_cluster: 'Wetland Ecology & Multilateral Environmental Treaties',
    peripheral_angles: [
      'Montreux Record sites in India (Keoladeo & Loktak)',
      'Chilika Lake removed in 2002 after siltation restoration',
      'Wetlands Rules 2017 exclusion of river channels & paddy fields',
    ],
    csat_category: null,
    question_text:
      'With India expanding its network of Ramsar Wetlands of International Importance, consider the following statements:',
    question_text_hi:
      'भारत द्वारा अंतर्राष्ट्रीय महत्व की रामसर आर्द्रभूमियों के नेटवर्क के विस्तार के संदर्भ में, निम्नलिखित कथनों पर विचार कीजिए:',
    statements: [
      {
        id: '1',
        text: 'The Montreux Record is a register of wetland sites on the List of Wetlands of International Importance where changes in ecological character have occurred, are occurring, or are likely to occur.',
        is_correct: true,
      },
      {
        id: '2',
        text: 'At present, Chilika Lake (Odisha), Keoladeo National Park (Rajasthan), and Loktak Lake (Manipur) are all active Indian sites on the Montreux Record.',
        is_correct: false,
      },
      {
        id: '3',
        text: 'Under the Wetlands (Conservation and Management) Rules, 2017, river channels and paddy fields are excluded from the legal definition of wetlands for notification.',
        is_correct: true,
      },
    ],
    statements_hi: [
      {
        id: '1',
        text: 'मॉन्ट्रेक्स रिकॉर्ड अंतर्राष्ट्रीय महत्व की आर्द्रभूमियों की सूची में शामिल उन आर्द्रभूमि स्थलों का एक रजिस्टर है जहाँ पारिस्थितिक चरित्र में परिवर्तन हो चुके हैं, हो रहे हैं, या होने की संभावना है।',
        is_correct: true,
      },
      {
        id: '2',
        text: 'वर्तमान में, चिल्का झील (ओडिशा), केवलादेव राष्ट्रीय उद्यान (राजस्थान) और लोकटक झील (मणिपुर) सभी मॉन्ट्रेक्स रिकॉर्ड में सक्रिय भारतीय स्थल हैं।',
        is_correct: false,
      },
      {
        id: '3',
        text: 'आर्द्रभूमि (संरक्षण और प्रबंधन) नियम, 2017 के अंतर्गत, नदी चैनलों और धान के खेतों को अधिसूचना के लिए आर्द्रभूमि की कानूनी परिभाषा से बाहर रखा गया है।',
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
    explanation:
      'Backward static linkage from recent Ramsar site additions: Statement 1 is correct—that is the exact Ramsar Convention definition of the Montreux Record. Statement 2 is incorrect (classic outdated-fact trap)—Chilika Lake was placed on the Montreux Record in 1993 due to siltation, but was REMOVED in 2002 following successful restoration (earning the Ramsar Wetland Conservation Award); only Keoladeo National Park and Loktak Lake remain on it. Statement 3 is correct—the 2017 Rules explicitly exclude river channels, paddy fields, human-made water bodies for drinking water/aquaculture, and salt production pans.',
    explanation_hi:
      'कथन 1 सही है: यह रामसर कन्वेंशन के अंतर्गत मॉन्ट्रेक्स रिकॉर्ड की सटीक परिभाषा है। कथन 2 गलत है: चिल्का झील को गाद जमा होने के कारण 1993 में मॉन्ट्रेक्स रिकॉर्ड में रखा गया था, लेकिन सफल पुनरुद्धार के बाद 2002 में हटा दिया गया; वर्तमान में केवल केवलादेव राष्ट्रीय उद्यान और लोकटक झील इसमें शामिल हैं। कथन 3 सही है: 2017 के नियम स्पष्ट रूप से नदी चैनलों और धान के खेतों को आर्द्रभूमि की कानूनी परिभाषा से बाहर रखते हैं।',
    selection_tier: 'FIFTY_FIFTY',
    signal_tags: sig('FACT_DATA_SWAP_TRAP', 'TECH_ECOLOGY_SCHEME_SCOPE'),
    trap_keywords: ['Chilika Lake', 'all active Indian sites'],
    trap_keywords_hi: ['चिल्का झील', 'सभी मॉन्ट्रेक्स रिकॉर्ड में सक्रिय भारतीय स्थल'],
    peer_accuracy: 47.9,
    created_at: SEED_TIMESTAMP,
  },
];

// ============================================================================
// 2. PRE-ASSEMBLED SAMPLE QUIZZES ACROSS ALL TIERS
// ============================================================================

export const SEED_QUIZZES: Quiz[] = [
  {
    id: QUIZ_IDS.FREE_DIAGNOSTIC_MOCK,
    title: 'Baseline Behavioral Diagnostic Mock #01 (GS-1)',
    title_hi: 'बेसलाइन बिहेवियरल डायग्नोस्टिक मॉक #01 (GS-1)',
    description:
      'Our flagship free diagnostic benchmark. Mixes Must-Do anchors, 50-50 elimination traps, and Bouncers across Polity, Economy, Environment, and History to audit your exact score leakage.',
    description_hi:
      'हमारा प्रमुख नि:शुल्क डायग्नोस्टिक टेस्ट। राजव्यवस्था, अर्थव्यवस्था, पर्यावरण और इतिहास में Must-Do, 50-50 एलिमिनेशन ट्रैप और बाउंसर प्रश्नों के साथ आपके स्कोर लीकेज का सटीक ऑडिट करता है।',
    quiz_tier: 'FULL_MOCK',
    paper_type: 'GS_1',
    subject_filter: 'All GS-1 Subjects',
    module_filter: 'Full Prelims Diagnostic Mix',
    duration_seconds: 1200, // 20 mins for compact 10-question diagnostic sample
    is_free_trial: true,
    question_ids: [
      Q_IDS.PYQ_POLITY_MINISTERS,
      Q_IDS.PYQ_POLITY_ANTIDEFECTION,
      Q_IDS.PYQ_ECONOMY_NEER_REER,
      Q_IDS.PYQ_ECONOMY_TBILLS_GSEC,
      Q_IDS.PYQ_ENV_ELEPHANTS,
      Q_IDS.PYQ_HISTORY_MITAKSHARA,
      Q_IDS.AROUND_POLITY_MINISTERS,
      Q_IDS.AROUND_ECONOMY_NEER_REER,
      Q_IDS.CA_POLITY_FINANCE_COMM,
      Q_IDS.CA_ECONOMY_SDF_MPC,
    ],
    created_at: SEED_TIMESTAMP,
  },
  {
    id: QUIZ_IDS.PRO_FULL_MOCK_GS1,
    title: 'All-India Elimination & Risk-Discipline Mock #02 (GS-1)',
    title_hi: 'ऑल-इंडिया एलिमिनेशन और रिस्क-डिसिप्लिन मॉक #02 (GS-1)',
    description:
      'High-friction 2026 UPSC pattern simulation engineered with "How many pairs" & Statement-I/II traps to stress-test your 50-50 ROI and Bouncer skip discipline under clock pressure.',
    description_hi:
      '2026 UPSC पैटर्न पर आधारित उच्च-स्तरीय सिमुलेशन—समय के दबाव में "कितने युग्म" और कथन I–II ट्रैप पर आपके 50-50 ROI और बाउंसर स्किप अनुशासन की परीक्षा।',
    quiz_tier: 'FULL_MOCK',
    paper_type: 'GS_1',
    subject_filter: 'All GS-1 Subjects',
    module_filter: 'High-Trap Full Simulation',
    duration_seconds: 1800,
    is_free_trial: false,
    question_ids: [
      Q_IDS.AROUND_POLITY_MINISTERS,
      Q_IDS.AROUND_POLITY_ANTIDEFECTION,
      Q_IDS.AROUND_ECONOMY_NEER_REER,
      Q_IDS.AROUND_ECONOMY_TBILLS_GSEC,
      Q_IDS.AROUND_ENV_ELEPHANTS,
      Q_IDS.AROUND_HISTORY_MITAKSHARA,
      Q_IDS.CA_POLITY_FINANCE_COMM,
      Q_IDS.CA_ECONOMY_SDF_MPC,
      Q_IDS.CA_ENV_RAMSAR_MONTREUX,
    ],
    created_at: SEED_TIMESTAMP,
  },
  {
    id: QUIZ_IDS.VERBATIM_PYQ_SET,
    title: '15-Year Verbatim UPSC CSE PYQ Audit Set (2018–2022)',
    title_hi: '15-वर्षीय वास्तविक UPSC CSE PYQ ऑडिट सेट (2018–2022)',
    description:
      'Authentic verbatim UPSC CSE GS-1 questions calibrated with official UPSC keys, peer accuracy benchmarks, and examiner trap-keyword tags.',
    description_hi:
      'आधिकारिक UPSC उत्तर कुंजी, पीयर एक्यूरेसी बेंचमार्क और एग्जामिनर ट्रैप-कीवर्ड टैग्स के साथ वास्तविक UPSC CSE GS-1 विगत वर्षों के प्रश्न।',
    quiz_tier: 'PYQ_ARCHIVE',
    paper_type: 'GS_1',
    subject_filter: 'Polity, Economy, Environment, History',
    module_filter: 'Official CSE Verbatim Archive',
    duration_seconds: 720,
    is_free_trial: false,
    question_ids: [
      Q_IDS.PYQ_POLITY_MINISTERS,
      Q_IDS.PYQ_POLITY_ANTIDEFECTION,
      Q_IDS.PYQ_ECONOMY_NEER_REER,
      Q_IDS.PYQ_ECONOMY_TBILLS_GSEC,
      Q_IDS.PYQ_ENV_ELEPHANTS,
      Q_IDS.PYQ_HISTORY_MITAKSHARA,
    ],
    created_at: SEED_TIMESTAMP,
  },
  {
    id: QUIZ_IDS.AROUND_PYQ_MINI_DRILL,
    title: 'Around-PYQ Peripheral Concept Mini Drill #01',
    title_hi: 'अराउंड-PYQ परिधीय अवधारणा मिनी ड्रिल #01',
    description:
      '6 freshly framed multi-statement questions anchored directly to past UPSC CSE themes—testing the exact adjacent clauses UPSC rotates into next year’s paper.',
    description_hi:
      'विगत UPSC CSE विषयों से जुड़े 6 नए बहु-कथन प्रश्न—जो ठीक उन्हीं संबद्ध प्रावधानों का परीक्षण करते हैं जिन्हें UPSC अगले वर्ष के पेपर में पूछता है।',
    quiz_tier: 'MINI_DRILL',
    paper_type: 'GS_1',
    subject_filter: 'Multi-Subject PYQ Satellites',
    module_filter: 'Peripheral Concept Clusters',
    duration_seconds: 600,
    is_free_trial: true,
    question_ids: [
      Q_IDS.AROUND_POLITY_MINISTERS,
      Q_IDS.AROUND_POLITY_ANTIDEFECTION,
      Q_IDS.AROUND_ECONOMY_NEER_REER,
      Q_IDS.AROUND_ECONOMY_TBILLS_GSEC,
      Q_IDS.AROUND_ENV_ELEPHANTS,
      Q_IDS.AROUND_HISTORY_MITAKSHARA,
    ],
    created_at: SEED_TIMESTAMP,
  },
  {
    id: QUIZ_IDS.POLITY_MODULE_TEST,
    title: 'Polity Module Test: Executive, Parliament & Fiscal Federalism',
    title_hi: 'राजव्यवस्था मॉड्यूल टेस्ट: कार्यपालिका, संसद और राजकोषीय संघवाद',
    description:
      'Deep-dive module stress test combining verbatim PYQs, 91st Amendment & Tenth Schedule satellite traps, and 16th Finance Commission static-linkage questions.',
    description_hi:
      'वास्तविक PYQs, 91वें संशोधन व दसवीं अनुसूची के ट्रैप और 16वें वित्त आयोग से जुड़े स्टैटिक प्रश्नों का गहन मॉड्यूल टेस्ट।',
    quiz_tier: 'MODULE_TEST',
    paper_type: 'GS_1',
    subject_filter: 'Polity',
    module_filter: 'Union Executive, Parliament & Federalism',
    duration_seconds: 600,
    is_free_trial: false,
    question_ids: [
      Q_IDS.PYQ_POLITY_MINISTERS,
      Q_IDS.PYQ_POLITY_ANTIDEFECTION,
      Q_IDS.AROUND_POLITY_MINISTERS,
      Q_IDS.AROUND_POLITY_ANTIDEFECTION,
      Q_IDS.CA_POLITY_FINANCE_COMM,
    ],
    created_at: SEED_TIMESTAMP,
  },
  {
    id: QUIZ_IDS.WEEKLY_CA_DRILL,
    title: 'Weekly Current Affairs — Backward Static Linkage Drill',
    title_hi: 'साप्ताहिक करंट अफेयर्स — स्टैटिक लिंकेज ड्रिल',
    description:
      'No bloated magazine trivia. Tests core static Polity, Economy, and Environment clauses triggered by this week’s news (16th FC, RBI SDF/MPC, Ramsar Montreux Record).',
    description_hi:
      'बिना अनावश्यक तथ्यों के—इस सप्ताह की खबरों (16वाँ वित्त आयोग, RBI SDF/MPC, रामसर मॉन्ट्रेक्स रिकॉर्ड) से जुड़े मूल स्टैटिक राजव्यवस्था, अर्थव्यवस्था और पर्यावरण प्रश्नों का अभ्यास।',
    quiz_tier: 'WEEKLY_CA',
    paper_type: 'GS_1',
    subject_filter: 'Current Affairs + Static Core',
    module_filter: 'Weekly Backward Linkage',
    duration_seconds: 360,
    is_free_trial: false,
    question_ids: [
      Q_IDS.CA_POLITY_FINANCE_COMM,
      Q_IDS.CA_ECONOMY_SDF_MPC,
      Q_IDS.CA_ENV_RAMSAR_MONTREUX,
    ],
    created_at: SEED_TIMESTAMP,
  },
];

// ============================================================================
// 3. DEMO LOCAL PROFILE, COUPONS & SAMPLE WEEKLY REPORT
// ============================================================================

export const DEMO_LOCAL_PROFILE: Profile = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'aspirant.demo@sahitick.in',
  full_name: 'Demo Aspirant (Local Preview)',
  plan_tier: 'FREE',
  is_pro: false,
  free_full_mocks_used: 0,
  free_mini_drills_used: 0,
  email_opt_in: true,
  created_at: SEED_TIMESTAMP,
};

export const SEED_COUPONS: Coupon[] = [
  {
    code: 'EARLY100',
    discount_percent: 20,
    max_uses: 100,
    used_count: 34,
    active: true,
  },
  {
    code: 'PRELIMS100',
    discount_percent: 20,
    max_uses: 500,
    used_count: 142,
    active: true,
  },
  {
    code: 'EARLYBIRD',
    discount_percent: 15,
    max_uses: 1000,
    used_count: 389,
    active: true,
  },
];

export const SAMPLE_WEEKLY_REPORT: WeeklyReport = {
  id: '99999999-9999-4999-8999-000000000001',
  user_id: DEMO_LOCAL_PROFILE.id,
  week_start: '2026-12-07',
  week_end: '2026-12-13',
  summary_metrics: {
    attempts_completed: 4,
    questions_analyzed: 86,
    avg_net_score: 84.6,
    avg_potential_score: 101.2,
    fifty_fifty_net_roi_marks: 11.33,
    bouncer_trap_rate_pct: 42.0,
    right_to_wrong_switches: 6,
    dominant_mistake_category: 'SECOND_GUESSING_TRAP',
    weakest_concept_clusters: [
      'Effective Exchange Rates & Export Competitiveness',
      'Tenth Schedule Disqualification & Presiding Officer Powers',
    ],
  },
  root_cause_diagnosis:
    'Your 50-50 elimination ROI is strong (+11.33 net marks), meaning your first-instinct elimination works. However, you leaked 16.6 marks across 6 right-to-wrong option switches after spending >75s per question and attempting 42% of Bouncers. Rule for next week: lock first instinct on 50-50s and hard-skip zero-anchor Bouncers.',
  recommended_quiz_id: QUIZ_IDS.AROUND_PYQ_MINI_DRILL,
  email_sent_at: '2026-12-13T04:30:00.000Z',
};
