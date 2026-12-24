import type { AtlasTab } from '@/components/mapping/AtlasSidebar';
import type {
  MapLocationWithQuestions,
  MapRegion,
  MapSubCategory,
} from '@/types/mapping';

export interface AtlasTourStop {
  /** Exact verified slug from our seeded catalog */
  slug: string;
  /** 1-line Concept Hook ("समझें / Understand") */
  conceptHook: string;
  conceptHookHi: string;
  /** Highlighted "रटना है / Must Memorize" Exam Trap Box */
  mustMemorizeTrap: string;
  mustMemorizeTrapHi?: string;
}

/** The 6 UPSC mapping pillars every Guided Tour & 14-Day Plan day is tagged with */
export type AtlasTourPillar =
  | 'india_geo'
  | 'human_economic'
  | 'environment'
  | 'history_culture'
  | 'world'
  | 'in_news';

export const TOUR_PILLAR_ORDER: AtlasTourPillar[] = [
  'india_geo',
  'human_economic',
  'environment',
  'history_culture',
  'world',
  'in_news',
];

export const TOUR_PILLAR_META: Record<
  AtlasTourPillar,
  {
    shortLabel: string;
    shortLabelHi: string;
    badgeLabel: string;
    badgeLabelHi: string;
    color: string;
    tab: AtlasTab;
  }
> = {
  india_geo: {
    shortLabel: 'India Geo',
    shortLabelHi: 'भारत भूगोल',
    badgeLabel: 'India Geo',
    badgeLabelHi: 'भारत भूगोल',
    color: '#14532D',
    tab: 'india_geo',
  },
  human_economic: {
    shortLabel: 'Human & Econ',
    shortLabelHi: 'मानव व आर्थिक',
    badgeLabel: 'Human & Econ',
    badgeLabelHi: 'मानव व आर्थिक',
    color: '#9A3412',
    tab: 'human_econ',
  },
  environment: {
    shortLabel: 'Environment',
    shortLabelHi: 'पर्यावरण',
    badgeLabel: 'Environment',
    badgeLabelHi: 'पर्यावरण',
    color: '#15803D',
    tab: 'environment',
  },
  history_culture: {
    shortLabel: 'History',
    shortLabelHi: 'इतिहास',
    badgeLabel: 'History',
    badgeLabelHi: 'इतिहास',
    color: '#B45309',
    tab: 'history',
  },
  world: {
    shortLabel: 'World',
    shortLabelHi: 'विश्व',
    badgeLabel: 'World Atlas',
    badgeLabelHi: 'विश्व एटलस',
    color: '#0369A1',
    tab: 'world',
  },
  in_news: {
    shortLabel: 'In News',
    shortLabelHi: 'चर्चा में',
    badgeLabel: 'In News',
    badgeLabelHi: 'चर्चा में',
    color: '#BE123C',
    tab: 'news',
  },
};

export interface AtlasStoryTour {
  id: string;
  /** UPSC mapping pillar this tour belongs to (drives subject filter pills) */
  pillar: AtlasTourPillar;
  title: string;
  titleHi: string;
  subtitle: string;
  group: 'india' | 'world';
  region: MapRegion;
  targetTab: AtlasTab;
  requiredLayers: MapSubCategory[];
  /** Free tours let visitors immediately experience the Guided Story Tour engine */
  isFree: boolean;
  estimatedMinutes: number;
  badge: string;
  stops: AtlasTourStop[];
}

export interface ResolvedAtlasTourStop {
  stop: AtlasTourStop;
  location: MapLocationWithQuestions;
}

type LegacyTour = Omit<AtlasStoryTour, 'pillar'>;

/**
 * Base story content (stop narratives). The public 18-tour catalogue below is
 * composed from this pool + `EXTRA_STOPS`, always bound to verified seeded slugs.
 */
const LEGACY_TOURS: LegacyTour[] = [
  // ==========================================================================
  // 1. INDUS & PANCH-NAD SYSTEM (FREE FLAGSHIP TOUR #1)
  // ==========================================================================
  {
    id: 'indus-panch-nad',
    title: 'Indus & Panch-Nad System',
    titleHi: 'सिंधु व पंचनद अपवाह तंत्र',
    subtitle: 'Indus → Shyok/Nubra → Zanskar → Jhelum/Kishanganga → Chenab → Ravi → Beas → Sutlej',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['rivers'],
    isFree: true,
    estimatedMinutes: 5,
    badge: 'FREE · PYQ Core',
    stops: [
      {
        slug: 'indus-shyok-nubra',
        conceptHook:
          'Originates near Bokhar Chu glacier (Mt. Kailash, Tibet) and slices NW strictly between Ladakh (N) and Zanskar (S) ranges.',
        conceptHookHi:
          'तिब्बत के बोखर चू ग्लेशियर से निकलकर ठीक लद्दाख (उत्तर) और जांस्कर (दक्षिण) श्रेणियों के बीच बहती है।',
        mustMemorizeTrap:
          'Indus Water Treaty (1960): Western Rivers (Indus, Jhelum, Chenab) → Pakistan (India gets run-of-the-river rights); Eastern Rivers (Ravi, Beas, Sutlej) → India.',
      },
      {
        slug: 'shyok-river-ladakh',
        conceptHook:
          'Rises from Rimo Glacier (a Siachen tongue) and flows between Karakoram & Ladakh as a key RIGHT-bank Indus tributary.',
        conceptHookHi:
          'सियाचिन के रिमो ग्लेशियर से निकलकर काराकोरम और लद्दाख के बीच सिंधु के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Known as the "River of Death"; receives both Galwan and Nubra before joining the Indus in Baltistan!',
      },
      {
        slug: 'nubra-river-ladakh',
        conceptHook:
          'Meltwater river originating directly from the Siachen Glacier snout, carving the Nubra Valley south-east to join the Shyok at Diskit.',
        conceptHookHi:
          'सियाचिन ग्लेशियर से निकलकर नुब्रा घाटी बनाती हुई डिस्किट के पास श्योक नदी में मिलती है।',
        mustMemorizeTrap:
          'UPSC 2020 PYQ Trap: Nubra joins SHYOK (not Indus directly!). Siachen Glacier lies NORTH of Nubra Valley!',
      },
      {
        slug: 'zanskar-river-ladakh',
        conceptHook:
          'First major Indian LEFT-bank tributary of the Indus, meeting it at Nimmu (Sangam) downstream of Leh.',
        conceptHookHi:
          'लेह के पास निम्मू (संगम) में सिंधु के बाएँ तट पर मिलने वाली पहली प्रमुख भारतीय सहायक नदी।',
        mustMemorizeTrap:
          'Order N→S: Karakoram → Shyok → Ladakh → Indus → Zanskar Range → Zanskar River cuts north across it!',
      },
      {
        slug: 'jhelum-wular-lake',
        conceptHook:
          'Rises from Verinag spring at the foot of Pir Panjal, meanders through Srinagar & Wular Lake, and forms the India–Pakistan LoC stretch.',
        conceptHookHi:
          'पीर पंजाल के वेरीनाग झरने से निकलकर श्रीनगर व वुलर झील से होते हुए मीएंडर बनाती है।',
        mustMemorizeTrap:
          'UPSC Trap: Jhelum is the ONLY Himalayan river that meanders in its youth stage (Kashmir Valley flat Karewa bed) and feeds Wular Lake directly!',
      },
      {
        slug: 'kishanganga-neelum-river',
        conceptHook:
          'Rises in the Krishansar Lake area (Gurez, J&K) and flows west into PoK (as Neelum) to join the Jhelum near Muzaffarabad.',
        conceptHookHi:
          'गुरेज़ (जम्मू-कश्मीर) से निकलकर पाकिस्तान में नीलम नाम से झेलम की प्रमुख सहायक नदी बनती है।',
        mustMemorizeTrap:
          'IWT 1960 Dispute: India’s Kishanganga Hydroelectric Project (run-of-the-river) diverts water into a Jhelum tributary (Bonar Nallah) near Bandipora!',
      },
      {
        slug: 'chenab-river-basin',
        conceptHook:
          'Formed by Chandra + Bhaga streams at Tandi (Lahaul, Himachal) near Bara Lacha La — largest Indus tributary by volume.',
        conceptHookHi:
          'बारा लाचा ला के पास चंद्रा और भागा धाराओं के संगम से बनने वाली सिंधु की आयतन में सबसे बड़ी सहायक।',
        mustMemorizeTrap:
          'UPSC 2021 PYQ: Of Jhelum, Chenab, Ravi & Sutlej, CHENAB is the master collector — Jhelum, Ravi & Sutlej merge into Chenab before joining Indus at Mithankot!',
      },
      {
        slug: 'ravi-river-indus',
        conceptHook:
          'Rises west of Rohtang Pass in Kullu Hills (Himachal), slices through Chamba Valley between Pir Panjal & Dhauladhar, and joins Chenab in Pakistan.',
        conceptHookHi:
          'रोहतांग दर्रे के पश्चिम से निकलकर पीर पंजाल व धौलाधार के बीच चंबा घाटी से बहती हुई चिनाब में मिलती है।',
        mustMemorizeTrap:
          'Smallest of the 5 Punjab rivers; allocated to INDIA under IWT 1960. Ranjit Sagar (Thein) Dam & Shahpurkandi Barrage sit on the Ravi!',
      },
      {
        slug: 'beas-river-indus',
        conceptHook:
          'Rises at Beas Kund near Rohtang Pass (Himachal), cuts through Kullu–Kangra valleys, and merges with Sutlej at Harike (Punjab).',
        conceptHookHi:
          'रोहतांग दर्रे के पास ब्यास कुंड से निकलकर पंजाब के हरिके में सतलुज से मिल जाती है।',
        mustMemorizeTrap:
          'MUST MEMORIZE: Beas is the ONLY major Indus tributary that originates AND ends 100% INSIDE India (never enters Pakistan!). Harike Wetland = Indira Gandhi Canal headworks.',
      },
      {
        slug: 'sutlej-shipki-la',
        conceptHook:
          'Antecedent river rising from Rakshastal (Tibet), entering Himachal Pradesh through Shipki La gorge and hosting Bhakra–Nangal Dam.',
        conceptHookHi:
          'तिब्बत के राक्षसताल से निकलकर शिपकी ला दर्रे से भारत में प्रवेश करने वाली पूर्ववर्ती नदी।',
        mustMemorizeTrap:
          'Mnemonic I-J-C-R-B-S (N→S): Only Indus & Sutlej are trans-Himalayan (originate in Tibet); Sutlej feeds the Indira Gandhi Canal via Harike Barrage!',
      },
    ],
  },

  // ==========================================================================
  // 2. GANGA–YAMUNA & CHAMBAL TRAP NETWORK
  // ==========================================================================
  {
    id: 'ganga-yamuna-chambal',
    title: 'Ganga–Yamuna & Chambal Trap Network',
    titleHi: 'गंगा–यमुना व चंबल अपवाह जाल',
    subtitle: 'Ganga Origin → Nepal Left-Bank (W→E) → Yamuna & Chambal Sub-Basin → Son/Damodar → Sundarbans',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['rivers', 'tiger_reserves'],
    isFree: false,
    estimatedMinutes: 8,
    badge: 'High-Yield',
    stops: [
      {
        slug: 'alaknanda-river-ganga',
        conceptHook:
          'Rises from Satopanth Glacier above Badrinath and serves as the main spine collecting all Panch Prayag streams before Devprayag.',
        conceptHookHi:
          'बद्रीनाथ के ऊपर सतोपंथ हिमनद से निकलकर देवप्रयाग से पहले सभी पंच प्रयाग धाराओं को समेटती है।',
        mustMemorizeTrap:
          'Panch Prayag (Upstream→Downstream & E→W): V-N-K-R-D (Vishnu → Nanda → Karna → Rudra → Dev)! Alaknanda carries MORE volume than Bhagirathi.',
      },
      {
        slug: 'dhauliganga-river-alaknanda',
        conceptHook:
          'Flows from Niti Pass valley (Chamoli) past Tapovan, receiving Rishi Ganga (Nanda Devi) before joining Alaknanda’s LEFT bank.',
        conceptHookHi:
          'नीति दर्रे से निकलकर ऋषि गंगा को समेटते हुए अलकनंदा के बाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Do NOT confuse Garhwal Dhauliganga (Alaknanda) with Kumaon Kali-Dhauliganga (Sharda/Kali River)!',
      },
      {
        slug: 'vishnuprayag-confluence',
        conceptHook:
          '1st and northernmost of the Panch Prayags (below Joshimath), where Dhauliganga meets the Alaknanda.',
        conceptHookHi:
          'जोशीमठ के नीचे पंच प्रयाग का प्रथम व सबसे उत्तरी संगम — अलकनंदा + धौलीगंगा।',
        mustMemorizeTrap:
          'Formula #1: Alaknanda + Dhauliganga (Left Bank) = VISHNUPRAYAG!',
      },
      {
        slug: 'nandakini-river-alaknanda',
        conceptHook:
          'Originates from Nanda Ghunti glacier (Nanda Devi massif) and flows west to join Alaknanda’s LEFT bank.',
        conceptHookHi:
          'नंदा घुंटी हिमनद से निकलकर पश्चिम की ओर बहती हुई अलकनंदा के बाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Name Trap: NANDAKINI joins Alaknanda’s LEFT bank at Nandaprayag; MANDAKINI joins its RIGHT bank at Rudraprayag!',
      },
      {
        slug: 'nandaprayag-confluence',
        conceptHook:
          '2nd confluence downstream along the Alaknanda in Chamoli district, where Nandakini merges in.',
        conceptHookHi:
          'चमोली जिले में पंच प्रयाग का दूसरा संगम — अलकनंदा + नंदाकिनी।',
        mustMemorizeTrap:
          'Formula #2: Alaknanda + Nandakini (Left Bank) = NANDAPRAYAG!',
      },
      {
        slug: 'pindar-river-alaknanda',
        conceptHook:
          'Rises from Pindari Glacier in Bageshwar (Kumaon) and cuts west-northwest across Garhwal to join Alaknanda’s LEFT bank.',
        conceptHookHi:
          'बागेश्वर के पिंडारी हिमनद (कुमाऊँ) से निकलकर अलकनंदा के बाएँ तट पर मिलने वाली नदी।',
        mustMemorizeTrap:
          'Pindar is the ONLY Panch Prayag tributary originating in Kumaon (Bageshwar); all others originate in Garhwal!',
      },
      {
        slug: 'karnaprayag-confluence',
        conceptHook:
          '3rd confluence of the Panch Prayags (Chamoli) and strategic terminus of the Rishikesh–Karnaprayag railway project.',
        conceptHookHi:
          'पंच प्रयाग का तीसरा संगम (अलकनंदा + पिंडर) और ऋषिकेश–कर्णप्रयाग रेल लाइन का अंतिम बिंदु।',
        mustMemorizeTrap:
          'Formula #3: Alaknanda + Pindar (Left Bank) = KARNAPRAYAG!',
      },
      {
        slug: 'mandakini-river-alaknanda',
        conceptHook:
          'Originates from Chorabari Glacier above Kedarnath Temple and flows south through Kedarnath Wildlife Sanctuary.',
        conceptHookHi:
          'केदारनाथ के ऊपर चोराबाड़ी हिमनद से निकलकर केदारनाथ वन्यजीव अभयारण्य से दक्षिण बहती है।',
        mustMemorizeTrap:
          'BIGGEST BANK TRAP: Mandakini is the ONLY Panch Prayag tributary joining Alaknanda on the RIGHT bank (first 3 all join on the LEFT bank!).',
      },
      {
        slug: 'rudraprayag-confluence',
        conceptHook:
          '4th confluence where Kedarnath’s Mandakini meets Badrinath’s Alaknanda along its westward bend.',
        conceptHookHi:
          'पंच प्रयाग का चौथा संगम जहाँ केदारनाथ की मंदाकिनी बद्रीनाथ की अलकनंदा से मिलती है।',
        mustMemorizeTrap:
          'Formula #4: Alaknanda + Mandakini (RIGHT Bank!) = RUDRAPRAYAG!',
      },
      {
        slug: 'bhagirathi-river-ganga',
        conceptHook:
          'Mythological source stream rising at Gaumukh (Gangotri Glacier), receiving Bhilangna at Tehri Dam (India’s tallest dam, 260.5 m).',
        conceptHookHi:
          'गोमुख (गंगोत्री हिमनद) से निकलती है और टिहरी में भिलंगना संगम पर भारत का सबसे ऊँचा टिहरी बाँध बनाती है।',
        mustMemorizeTrap:
          'Tehri Dam sits at the BHAGIRATHI + BHILANGNA confluence — NOT on Alaknanda or main Ganga!',
      },
      {
        slug: 'devprayag-confluence',
        conceptHook:
          '5th and final Panch Prayag in Tehri Garhwal where Bhagirathi and Alaknanda merge to officially become the GANGA.',
        conceptHookHi:
          'टिहरी गढ़वाल में पाँचवाँ व अंतिम प्रयाग — यहीं भागीरथी और अलकनंदा मिलकर औपचारिक रूप से गंगा बनती हैं।',
        mustMemorizeTrap:
          'Formula #5: Alaknanda + Bhagirathi = DEVPRAYAG → GANGA! Enters the plains downstream at Haridwar.',
      },
      {
        slug: 'ganga-river-system',
        conceptHook:
          'Born at Devprayag where Bhagirathi (Gangotri) meets Alaknanda (Satopanth), draining 26% of India’s landmass across 5 main-stem states.',
        conceptHookHi:
          'देवप्रयाग में भागीरथी और अलकनंदा के संगम से निर्मित, 5 मुख्य राज्यों में बहने वाली भारत की सबसे बड़ी नदी प्रणाली।',
        mustMemorizeTrap:
          'Panch Prayag (N→S): V-N-K-R-D (Vishnu, Nanda, Karna, Rudra, Dev). Main Stem 5 states: UK → UP → BR → JH (Sahibganj!) → WB.',
      },
      {
        slug: 'ramganga-river-ganga',
        conceptHook:
          'First major Left-Bank tributary of the Ganga, rising in Garhwal Hills (Dudhatoli) and flowing right through Jim Corbett National Park.',
        conceptHookHi:
          'गढ़वाल की पहाड़ियों से निकलकर जिम कॉर्बेट नेशनल पार्क से बहने वाली गंगा की पहली प्रमुख बाएँ तट की सहायक।',
        mustMemorizeTrap:
          'Left-Bank W→E sequence: R-G-G-G-K-M (Ramganga → Gomti → Ghaghara → Gandak → Kosi → Mahananda). Corbett TR sits on Ramganga!',
      },
      {
        slug: 'gomti-river-ganga',
        conceptHook:
          'Originates from Gomat Taal (Fulhaar Jheel) in Pilibhit (UP) and flows past Lucknow and Jaunpur to join Ganga’s Left Bank.',
        conceptHookHi:
          'पीलीभीत (उ.प्र.) के गोमत ताल (फुलहर झील) से निकलकर लखनऊ व जौनपुर होते हुए गंगा के बाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Classic UPSC Trap: Gomti is the ONLY major Left-Bank tributary of Ganga that is PLAINS/groundwater-fed — NOT glacier/Himalayan-fed!',
      },
      {
        slug: 'ghaghara-river-ganga',
        conceptHook:
          'Originates near Mapchachungo glacier (Tibet), flows through Nepal as Karnali, receives Sharda & Rapti, and joins Ganga near Chhapra.',
        conceptHookHi:
          'तिब्बत के मापचाचुंगो हिमनद से निकलकर नेपाल में करनाली कहलाती है और छपरा के पास गंगा में मिलती है।',
        mustMemorizeTrap:
          'Largest tributary of Ganga by WATER VOLUME (Yamuna is longest by length!). Major tributaries: Sharda (Kali), Sarayu, Rapti.',
      },
      {
        slug: 'gandak-river-ganga',
        conceptHook:
          'Formed by Kali Gandak & Trishulganga in Nepal Himalayas, enters India via Valmiki Tiger Reserve (Bihar), and joins Ganga near Patna.',
        conceptHookHi:
          'नेपाल हिमालय से निकलकर वाल्मीकि टाइगर रिज़र्व (बिहार) के रास्ते भारत में प्रवेश करती है और पटना के पास गंगा में मिलती है।',
        mustMemorizeTrap:
          'Park–River PYQ Link: Valmiki Tiger Reserve (Bihar’s only TR, bordering Chitwan NP of Nepal) sits on the Gandak (Narayani) River!',
      },
      {
        slug: 'kosi-river-ganga',
        conceptHook:
          'Antecedent trans-Himalayan river (Saptakoshi — main stream Arun rises north of Mt. Everest) notorious for shifting its course in North Bihar.',
        conceptHookHi:
          'माउंट एवरेस्ट के उत्तर से निकलने वाली पूर्ववर्ती नदी (सप्तकोशी), जो मार्ग बदलने के कारण बिहार का शोक कहलाती है।',
        mustMemorizeTrap:
          'Known as "Sorrow of Bihar" due to heavy silt load & westward channel shifting; formed by Arun, Sun Kosi & Tamor (Saptakoshi).',
      },
      {
        slug: 'mahananda-river-ganga',
        conceptHook:
          'Rises in the Darjeeling Hills (West Bengal) and flows south through Bihar & WB as the easternmost Left-Bank tributary of the Ganga.',
        conceptHookHi:
          'दार्जिलिंग की पहाड़ियों से निकलकर पश्चिम बंगाल व बिहार से बहती हुई गंगा की सबसे पूर्वी बाएँ तट की सहायक नदी।',
        mustMemorizeTrap:
          'UPSC W→E Trap: Mahananda is the LAST (easternmost) Left-Bank tributary of the Ganga before it enters Bangladesh!',
      },
      {
        slug: 'yamuna-river-system',
        conceptHook:
          'Longest tributary of the Ganga, rising from Yamunotri (Bandarpunch) and joining Ganga’s RIGHT bank at Prayagraj.',
        conceptHookHi:
          'बंदरपूँछ (यमुनोत्री) से निकलकर प्रयागराज में गंगा के दाएँ तट पर मिलने वाली सबसे लंबी सहायक।',
        mustMemorizeTrap:
          'Yamuna’s Peninsular Right-Bank Tributaries W→E: C-S-B-K (Chambal → Sindh → Betwa → Ken).',
      },
      {
        slug: 'tons-tamsa-river-yamuna',
        conceptHook:
          'Largest Himalayan tributary of the Yamuna, originating from Bandarpunch massif and joining Yamuna at Kalsi (Uttarakhand).',
        conceptHookHi:
          'बंदरपूँछ से निकलकर कालसी (उत्तराखंड) में यमुना से मिलने वाली यमुना की सबसे बड़ी हिमालयी सहायक।',
        mustMemorizeTrap:
          'Carries MORE water than the Yamuna itself at their confluence! Do NOT confuse with Tamas/Tons (MP), which joins Ganga directly near Prayagraj.',
      },
      {
        slug: 'chambal-river-system',
        conceptHook:
          'Rises from Janapav Hills (Vindhya, MP), carves iconic badland ravines across MP–RJ–UP, and hosts National Chambal Gharial Sanctuary.',
        conceptHookHi:
          'विंध्य के जानापाव से निकलकर बीहड़ स्थलाकृति और राष्ट्रीय घड़ियाल अभयारण्य का निर्माण करती है।',
        mustMemorizeTrap:
          'Chambal Dams N→S: Kota Barrage → Jawahar Sagar → Rana Pratap Sagar → Gandhi Sagar (only Gandhi Sagar is in MP; other 3 in Rajasthan!).',
      },
      {
        slug: 'banas-river-chambal',
        conceptHook:
          'Known as "Van Ki Asha", rises from Khamnor Hills (Aravalli) and flows wholly inside Rajasthan to join Chambal’s LEFT bank.',
        conceptHookHi:
          'अरावली से निकलकर पूर्णतः राजस्थान में बहते हुए चंबल के बाएँ तट पर मिलने वाली "वन की आशा"।',
        mustMemorizeTrap:
          'UPSC Trap: Banas joins CHAMBAL (not Yamuna directly!) on its LEFT bank at Rameshwaram Sangam near Ranthambore TR!',
      },
      {
        slug: 'shipra-river-ujjain',
        conceptHook:
          'Sacred Malwa river flowing north past Ujjain (Simhastha Kumbh) to join the Chambal on its RIGHT bank.',
        conceptHookHi:
          'मालवा पठार से उत्तर की ओर बहती हुई उज्जैन (कुंभ) से होकर चंबल के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Chambal Right-Bank W→E: Shipra → Kali Sindh → Parbati. Don’t confuse Shipra with Narmada (Narmada flows West, Shipra flows North!).',
      },
      {
        slug: 'kali-sindh-river-chambal',
        conceptHook:
          'Rises in the Vindhya Range (Dewas, MP), drains the Malwa Plateau northwards into Rajasthan, and joins Chambal’s RIGHT bank.',
        conceptHookHi:
          'देवास (विंध्य) से निकलकर मालवा पठार पार करते हुए राजस्थान में चंबल के दाएँ तट पर मिलने वाली नदी।',
        mustMemorizeTrap:
          'Name-Swap Trap: KALI SINDH joins CHAMBAL (Right Bank), whereas SINDH joins YAMUNA directly!',
      },
      {
        slug: 'parbati-river-chambal',
        conceptHook:
          'Rises in the Vindhya Range (Sehore, MP) and flows north along the MP–Rajasthan border to join Chambal’s RIGHT bank at Pali.',
        conceptHookHi:
          'सीहोर (विंध्य, म.प्र.) से निकलकर म.प्र.–राजस्थान सीमा के सहारे उत्तर बहकर चंबल के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Easternmost of Chambal’s 3 major Malwa Right-Bank tributaries (W→E: Shipra → Kali Sindh → Parbati).',
      },
      {
        slug: 'sindh-river-yamuna',
        conceptHook:
          'Rises on the Vidisha Plateau (Malwa, MP) and flows north between Chambal and Betwa to join Yamuna’s RIGHT bank in UP.',
        conceptHookHi:
          'विदिशा पठार (मालवा) से निकलकर चंबल और बेतवा के बीच उत्तर बहती हुई सीधे यमुना के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Sits strictly between Chambal & Betwa (W→E: Chambal → Sindh → Betwa → Ken). Joins YAMUNA directly (not Chambal)!',
      },
      {
        slug: 'betwa-river-yamuna',
        conceptHook:
          'Rises in Vindhya Range (Raisen, MP), flows past Sanchi & Orchha across Bundelkhand to join Yamuna at Hamirpur.',
        conceptHookHi:
          'विंध्य से निकलकर साँची व ओरछा होते हुए बुंदेलखंड पार कर हमीरपुर में यमुना से मिलती है।',
        mustMemorizeTrap:
          'Ken–Betwa Interlinking Project (India’s 1st river interlinking under NPP) transfers surplus Ken water (Panna TR) to Betwa via Daudhan Dam!',
      },
      {
        slug: 'ken-river-yamuna',
        conceptHook:
          'Flows north from Kaimur Hills right through the heart of Panna Tiger Reserve (MP) before joining Yamuna in Banda (UP).',
        conceptHookHi:
          'कैमूर पहाड़ियों से निकलकर पन्ना टाइगर रिज़र्व के मध्य से बहते हुए यमुना में मिलती है।',
        mustMemorizeTrap:
          'Park–River PYQ Trap: Ken River flows through Panna TR (famous for gharials at Ken Gharial Sanctuary) — NOT Betwa!',
      },
      {
        slug: 'son-river-system',
        conceptHook:
          'Rises from Amarkantak Plateau (radial drainage with Narmada), runs parallel to Kaimur escarpment, and joins Ganga directly near Patna.',
        conceptHookHi:
          'अमरकंटक से निकलकर कैमूर कगार के समानांतर बहते हुए पटना के पास सीधे गंगा में मिलती है।',
        mustMemorizeTrap:
          'Major Right-Bank tributary of GANGA (NOT Yamuna!). Key tributaries: Rihand (Govind Ballabh Pant Sagar) & North Koel.',
      },
      {
        slug: 'rihand-river-son',
        conceptHook:
          'Principal right-bank tributary of the Son River, rising in Chhattisgarh and impounded by Rihand Dam on the UP–MP border.',
        conceptHookHi:
          'छत्तीसगढ़ से निकलकर सोन नदी के दाएँ तट पर मिलने वाली प्रमुख सहायक, जिस पर रिहंद बाँध स्थित है।',
        mustMemorizeTrap:
          'Rihand Dam creates Govind Ballabh Pant Sagar — India’s LARGEST artificial reservoir by volume!',
      },
      {
        slug: 'damodar-river-rift',
        conceptHook:
          'Flows east through a fault-bounded rift valley dividing the Chota Nagpur Plateau (Jharia coal belt) into the Hooghly River.',
        conceptHookHi:
          'छोटा नागपुर पठार को विभाजित करती भ्रंश घाटी में बहकर हुगली नदी में मिलने वाली कोयला-पट्टी नदी।',
        mustMemorizeTrap:
          'Known as "Sorrow of Bengal" & India’s 1st multi-purpose valley project (DVC, 1948, modelled on Tennessee Valley Authority). Main tributary: Barakar!',
      },
      {
        slug: 'barakar-river-damodar',
        conceptHook:
          'Main northern tributary of the Damodar River, rising on the Hazaribagh Plateau (Jharkhand) and hosting Tilaiya & Maithon dams.',
        conceptHookHi:
          'हज़ारीबाग पठार से निकलने वाली दामोदर की मुख्य सहायक नदी, जिस पर तिलैया और मैथन बाँध बने हैं।',
        mustMemorizeTrap:
          'DVC Dam Trap: Tilaiya & Maithon dams are on BARAKAR River; Panchet Dam is on DAMODAR River!',
      },
      {
        slug: 'sundarbans-tiger-reserve',
        conceptHook:
          'World’s largest active deltaic mangrove forest at the Ganga–Brahmaputra–Meghna mouth (UNESCO WHS + Ramsar + Biosphere + TR).',
        conceptHookHi:
          'गंगा–ब्रह्मपुत्र–मेघना डेल्टा पर विश्व का सबसे बड़ा मैंग्रोव वन (UNESCO + रामसर + टाइगर रिज़र्व)।',
        mustMemorizeTrap:
          'ONLY mangrove habitat of Royal Bengal Tigers in the world; named after Heritiera fomes (Sundari tree) with pneumatophore breathing roots!',
      },
    ],
  },

   // ==========================================================================
  // 2B. BRAHMAPUTRA, TEESTA & BARAK SYSTEM (NORTH-EAST DRAINAGE)
  // ==========================================================================
  {
    id: 'brahmaputra-teesta-barak',
    title: 'Brahmaputra, Teesta & Barak System',
    titleHi: 'ब्रह्मपुत्र, तीस्ता व बराक अपवाह तंत्र',
    subtitle: 'Siang → Dibang & Lohit → Right-Bank (Subansiri → Teesta) → Left-Bank (Dhansiri/Kopili) → Barak',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['rivers'],
    isFree: false,
    estimatedMinutes: 5,
    badge: 'NE PYQ Core',
    stops: [
      {
        slug: 'brahmaputra-siang-lohit',
        conceptHook:
          'Rises from Chemayungdung Glacier (Tibet) as Yarlung Tsangpo, U-turns at Namcha Barwa as Siang/Dihang, and becomes Brahmaputra in Assam.',
        conceptHookHi:
          'तिब्बत के चेमायुंगडुंग हिमनद से यारलुंग त्सांगपो के रूप में निकलकर नामचा बरवा से भारत में सियांग/ब्रह्मपुत्र बनती है।',
        mustMemorizeTrap:
          'Names: Yarlung Tsangpo (Tibet) → Siang/Dihang (Arunachal) → Brahmaputra (Assam) → Jamuna (Bangladesh) → Meghna (after Padma + Barak)! Hosts Majuli island.',
      },
      {
        slug: 'dibang-river-brahmaputra',
        conceptHook:
          'Originates in Mishmi Hills (Arunachal Pradesh) and joins the Siang/Dihang on its LEFT bank near Sadiya.',
        conceptHookHi:
          'अरुणाचल की मिश्मी पहाड़ियों से निकलकर सदिया के पास सियांग के बाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'UPS 2016 PYQ! Three Arunachal tributaries: Dibang & Lohit join LEFT bank; Subansiri joins RIGHT bank! Hosts India’s largest hydropower project (Dibang Multipurpose).',
      },
      {
        slug: 'lohit-river-brahmaputra',
        conceptHook:
          'Easternmost major tributary entering from eastern Tibet (Zayul) through Mishmi Hills into Assam, crossed by Dhola–Sadiya Bridge.',
        conceptHookHi:
          'पूर्वी तिब्बत से मिश्मी पहाड़ियों के रास्ते असम में प्रवेश करने वाली नदी (ढोला–सदिया सेतु)।',
        mustMemorizeTrap:
          'Bhupen Hazarika Setu (Dhola–Sadiya Bridge, 9.15 km) spans the LOHIT River (NOT the main Brahmaputra!).',
      },
      {
        slug: 'subansiri-river-brahmaputra',
        conceptHook:
          'Antecedent trans-Himalayan river ("Gold River") rising in Tibet and joining Brahmaputra’s RIGHT bank in Assam.',
        conceptHookHi:
          'तिब्बत से निकलकर असम में ब्रह्मपुत्र के दाएँ तट पर मिलने वाली सबसे बड़ी सहायक ("स्वर्ण नदी")।',
        mustMemorizeTrap:
          'LARGEST tributary of the Brahmaputra! Right-Bank E→W order: Subansiri → Kameng → Manas → Sankosh → Teesta!',
      },
      {
        slug: 'kameng-river-brahmaputra',
        conceptHook:
          'Rises in Tawang district (Arunachal), flows past Pakke Tiger Reserve & Kaziranga’s northern bank (as Jia Bharali in Assam).',
        conceptHookHi:
          'तवांग (अरुणाचल) से निकलकर पक्के टाइगर रिज़र्व से होते हुए असम में जिया भराली कहलाती है।',
        mustMemorizeTrap:
          'Park–River Link: Flows along Pakke TR (Arunachal) and Nameri TR (Assam) before joining Brahmaputra’s RIGHT bank near Tezpur!',
      },
      {
        slug: 'manas-river-brahmaputra',
        conceptHook:
          'Trans-boundary Bhutan–Assam river flowing straight through Royal Manas NP (Bhutan) and Manas Tiger Reserve (UNESCO, Assam).',
        conceptHookHi:
          'भूटान से निकलकर मानस टाइगर रिज़र्व (असम, UNESCO) से बहते हुए ब्रह्मपुत्र के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Major RIGHT-bank tributary; Manas TR is a UNESCO Natural WHS + Biosphere Reserve + Tiger Reserve + Elephant Reserve!',
      },
      {
        slug: 'sankosh-river-brahmaputra',
        conceptHook:
          'Rises in northern Bhutan (Puna Tsang Chhu) and forms the inter-state boundary between Assam and West Bengal before joining Brahmaputra.',
        conceptHookHi:
          'भूटान से निकलकर असम और पश्चिम बंगाल की सीमा बनाती हुई ब्रह्मपुत्र के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Sits strictly between Manas (East) and Teesta (West) — key RIGHT-bank tributary!',
      },
      {
        slug: 'teesta-rangeet-river',
        conceptHook:
          'Lifeline of Sikkim rising from Tso Lhamo / Pahunri glacier (with Rangeet tributary), joining Jamuna (Brahmaputra) in Bangladesh.',
        conceptHookHi:
          'सिक्किम की जीवनरेखा जो रंगीत सहायक के साथ बहकर बांग्लादेश में जमुना (ब्रह्मपुत्र) से मिलती है।',
        mustMemorizeTrap:
          'UPSC 2017 PYQ TRAP: Teesta rises in SIKKIM (same state as Rangeet, NOT Brahmaputra’s Tibet source) and joins BRAHMAPUTRA in Bangladesh — does NOT flow straight into Bay of Bengal!',
      },
      {
        slug: 'dhansiri-river-brahmaputra',
        conceptHook:
          'Major LEFT-bank (south-bank) tributary rising from Laisang peak in Nagaland and flowing north past Intanki NP & Kaziranga.',
        conceptHookHi:
          'नागालैंड के लैसांग शिखर से निकलकर काजीरंगा के पास ब्रह्मपुत्र के बाएँ तट पर मिलने वाली प्रमुख नदी।',
        mustMemorizeTrap:
          'Left-Bank (South) Brahmaputra Tributaries: Dibang, Lohit, Burhi Dihing, Dhansiri, Kopili!',
      },
      {
        slug: 'kopili-river-brahmaputra',
        conceptHook:
          'Largest south-bank (LEFT-bank) tributary of Brahmaputra in Assam, rising in Meghalaya’s Jaintia Hills.',
        conceptHookHi:
          'मेघालय की जयंतिया पहाड़ियों से निकलकर असम में ब्रह्मपुत्र के दक्षिणी (बाएँ) तट पर मिलने वाली सबसे बड़ी सहायक।',
        mustMemorizeTrap:
          'Key Meghalaya–Assam river; often confused with Barak — Kopili joins BRAHMAPUTRA, whereas Barak forms MEGHNA!',
      },
      {
        slug: 'barak-river-meghna',
        conceptHook:
          'Rises in Manipur Hills, flows along Manipur–Mizoram–Assam (Silchar), and splits into Surma & Kushiyara in Bangladesh to form the Meghna.',
        conceptHookHi:
          'मणिपुर की पहाड़ियों से निकलकर असम (सिलचर) से होते हुए बांग्लादेश में सुरमा–कुशियारा के रूप में मेघना बनाती है।',
        mustMemorizeTrap:
          'UPSC Trap: Barak does NOT join Brahmaputra in India! It flows into Bangladesh as Surma + Kushiyara → Meghna, joining Padma–Jamuna near Chandpur (NW-16!).',
      },
    ],
  },

  // ==========================================================================
  // 3. PENINSULAR RIVERS: WEST VS EAST FLOW & KEY TRIBUTARIES
  // ==========================================================================
  {
    id: 'peninsular-rivers-west-east',
    title: 'Peninsular Rivers: West vs East Flow',
    titleHi: 'प्रायद्वीपीय नदियाँ: पश्चिम बनाम पूर्व प्रवाह',
    subtitle: 'Luni/Sabarmati/Mahi → Narmada/Tapi & West Coast → Odisha PYQ Rivers → Godavari → Krishna → Kaveri',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['rivers'],
    isFree: false,
    estimatedMinutes: 8,
    badge: 'PYQ Core',
    stops: [
      {
        slug: 'luni-river-rajasthan',
        conceptHook:
          'Largest ephemeral river of the Thar Desert, rising near Pushkar (Aravalli) and disappearing into the marshy Rann of Kutch.',
        conceptHookHi:
          'थार मरुस्थल की सबसे बड़ी मौसमी नदी जो पुष्कर से निकलकर कच्छ के रण में विलीन हो जाती है।',
        mustMemorizeTrap:
          'Inland drainage trap: Luni NEVER reaches the Arabian Sea! Water stays fresh till Balotra, then turns brackish downstream.',
      },
      {
        slug: 'sabarmati-river-gujarat',
        conceptHook:
          'Rises in Aravalli Hills (Udaipur, Rajasthan), flows south past Gandhinagar & Ahmedabad into the Gulf of Khambhat.',
        conceptHookHi:
          'अरावली (उदयपुर) से निकलकर गांधीनगर व अहमदाबाद होते हुए खंभात की खाड़ी में गिरने वाली नदी।',
        mustMemorizeTrap:
          'West-Flowing N→S order into Gulf of Khambhat: Sabarmati → Mahi → Narmada → Tapi! (Lothal IVC sat on its tributary Bhogava).',
      },
      {
        slug: 'mahi-river-tropic-cancer',
        conceptHook:
          'Rises in Vindhyas (MP), loops north into Rajasthan, and curves back SW into the Gulf of Khambhat (Gujarat).',
        conceptHookHi:
          'विंध्य से निकलकर राजस्थान में उत्तर की ओर मुड़ती हुई खंभात की खाड़ी में गिरती है।',
        mustMemorizeTrap:
          'MUST MEMORIZE: Mahi is the ONLY river in India (and world!) that crosses the Tropic of Cancer (23.5°N) TWICE!',
      },
      {
        slug: 'narmada-rift-valley',
        conceptHook:
          'Largest west-flowing peninsular river, slicing straight west through a structural rift valley between Vindhya (N) and Satpura (S).',
        conceptHookHi:
          'विंध्य (उत्तर) और सतपुड़ा (दक्षिण) के बीच भ्रंश घाटी में पश्चिम बहने वाली सबसे बड़ी प्रायद्वीपीय नदी।',
        mustMemorizeTrap:
          'Forms a 27 km ESTUARY (no delta!) at Bharuch. Dhuandhar Falls (Jabalpur Marble Rocks), Omkareshwar & Sardar Sarovar sit on it!',
      },
      {
        slug: 'tawa-river-narmada',
        conceptHook:
          'Longest tributary of the Narmada, rising in Mahadeo Hills (Satpura, MP) and forming the Tawa Reservoir (Ramsar) beside Satpura TR.',
        conceptHookHi:
          'सतपुड़ा के महादेव पहाड़ों से निकलने वाली नर्मदा की सबसे लंबी सहायक नदी (तवा जलाशय — रामसर)।',
        mustMemorizeTrap:
          'Tawa joins Narmada’s LEFT bank; Tawa Reservoir (Narmadapuram, MP) was added as a Ramsar Wetland in 2024!',
      },
      {
        slug: 'tapi-rift-valley',
        conceptHook:
          'Twin rift river rising at Multai (Betul, MP), flowing parallel to Narmada strictly between Satpura (N) and Ajanta/Satmala (S).',
        conceptHookHi:
          'मध्य प्रदेश के मुलताई से निकलकर सतपुड़ा और अजंता श्रेणियों के बीच भ्रंश घाटी में बहती है।',
        mustMemorizeTrap:
          'Ukai & Kakrapar projects sit on the Tapi; Surat lies at its estuary in the Gulf of Khambhat!',
      },
      {
        slug: 'purna-river-tapi',
        conceptHook:
          'Principal LEFT-bank tributary of the Tapi, rising in the Gavilgarh Hills (Satpura) and draining Vidarbha (Melghat TR) & Khandesh.',
        conceptHookHi:
          'गाबिलगढ़ पहाड़ियों से निकलकर मेलघाट टाइगर रिज़र्व से बहती हुई तापी के बाएँ तट पर मिलने वाली प्रमुख सहायक।',
        mustMemorizeTrap:
          'Name Trap: One Purna joins TAPI (left bank, MH), and a smaller Purna joins GODAVARI in Marathwada!',
      },
      {
        slug: 'mandovi-mahadayi-river',
        conceptHook:
          'Lifeline of Goa rising in Bhimgad (Western Ghats, Karnataka), plunging as Dudhsagar Falls before emptying past Panaji into Arabian Sea.',
        conceptHookHi:
          'कर्नाटक के भीमगढ़ से निकलकर दूधसागर जलप्रपात बनाती हुई गोवा की जीवनरेखा (पणजी)।',
        mustMemorizeTrap:
          'Mahadayi Water Dispute: Goa vs Karnataka vs Maharashtra (Kalasa–Banduri diversion project)! Cumbarjua Canal links Mandovi & Zuari.',
      },
      {
        slug: 'sharavathi-river-jog-falls',
        conceptHook:
          'Short, swift west-flowing Western Ghats river wholly inside Karnataka, famous for Jog (Gersoppa) Falls.',
        conceptHookHi:
          'पूर्णतः कर्नाटक में बहने वाली पश्चिमी घाट की नदी, जिस पर प्रसिद्ध जोग (गरसोप्पा) जलप्रपात स्थित है।',
        mustMemorizeTrap:
          'West Coast Rivers N→S: Mandovi → Zuari → Kali → Sharavathi → Netravati → Bharathapuzha → Periyar → Pamba!',
      },
      {
        slug: 'periyar-river-kerala',
        conceptHook:
          'Longest river of Kerala, rising in Sivagiri Hills (Western Ghats), flowing through Periyar TR & Idukki Arch Dam into Vembanad/Arabian Sea.',
        conceptHookHi:
          'केरल की सबसे लंबी नदी — पेरियार टाइगर रिज़र्व और इडुक्की आर्च डैम से होकर बहती है।',
        mustMemorizeTrap:
          'Mullaperiyar Dam (on Periyar, inside Kerala but operated by Tamil Nadu) diverts water EASTWARD to the Vaigai basin!',
      },
      {
        slug: 'subarnarekha-river-east',
        conceptHook:
          'Rises on the Ranchi Plateau (Chota Nagpur, Jharkhand), plunges over Hundru Falls, and flows independently across JH–WB–Odisha into Bay of Bengal.',
        conceptHookHi:
          'राँची पठार से निकलकर हुंडरू जलप्रपात बनाती हुई स्वतंत्र रूप से बंगाल की खाड़ी में गिरने वाली नदी।',
        mustMemorizeTrap:
          'UPSC 2021 PYQ! East-flowing rivers rising from Eastern Ghats vs Chota Nagpur: Subarnarekha & Brahmani rise from CHOTA NAGPUR (not Eastern Ghats); Nagavali & Vamsadhara rise from EASTERN GHATS!',
      },
      {
        slug: 'baitarani-river-odisha',
        conceptHook:
          'Rises in Gonasika Hills (Keonjhar, Odisha) and joins the Brahmani delta at Dhamra right beside Bhitarkanika mangroves.',
        conceptHookHi:
          'क्योंझर (ओडिशा) से निकलकर भितरकनिका मैंग्रोव के पास ब्राह्मणी डेल्टा से मिलती है।',
        mustMemorizeTrap:
          'Bhitarkanika National Park (saltwater crocodile + Ramsar) sits in the combined BRAHMANI–BAITARANI delta!',
      },
      {
        slug: 'brahmani-river-odisha',
        conceptHook:
          'Formed at Vedvyas (Rourkela) by the confluence of Sankh & South Koel (Chota Nagpur), flowing SE through Odisha into Bhitarkanika delta.',
        conceptHookHi:
          'राउरकेला में शंख व दक्षिणी कोयल के संगम से बनी नदी जो भितरकनिका डेल्टा बनाती है।',
        mustMemorizeTrap:
          'Odisha East-Flowing N→S order: Subarnarekha → Baitarani → Brahmani → Mahanadi → Rushikulya → Vamsadhara!',
      },
      {
        slug: 'mahanadi-river-basin',
        conceptHook:
          'Rises in Sihawa Hills (Chhattisgarh), flows across Odisha through Satkosia Gorge and Hirakud Dam into the Bay of Bengal.',
        conceptHookHi:
          'सिहावा पहाड़ियों (छत्तीसगढ़) से निकलकर हीराकुंड बांध व सतकोसिया गॉर्ज होते हुए बंगाल की खाड़ी में गिरती है।',
        mustMemorizeTrap:
          'Left-bank: Seonath, Hasdeo, Mand, Ib | Right-bank: Ong, Tel, Jonk. Chilika Lake lies just SOUTH of the Mahanadi delta!',
      },
      {
        slug: 'seonath-river-mahanadi',
        conceptHook:
          'Longest LEFT-bank tributary of the Mahanadi, draining the fertile Chhattisgarh Plain.',
        conceptHookHi:
          'छत्तीसगढ़ मैदान को सींचने वाली महानदी की सबसे लंबी बाएँ तट की सहायक नदी।',
        mustMemorizeTrap:
          'Key Mahanadi Left-Bank trio (W→E): Seonath → Hasdeo (Hasdeo Arand forest!) → Mand → Ib!',
      },
      {
        slug: 'tel-river-mahanadi',
        conceptHook:
          'Major RIGHT-bank tributary of the Mahanadi draining western Odisha (Kalahandi–Bolangir) to join Mahanadi at Sonepur.',
        conceptHookHi:
          'पश्चिमी ओडिशा से बहकर सोनपुर में महानदी के दाएँ तट पर मिलने वाली प्रमुख सहायक नदी।',
        mustMemorizeTrap:
          'UPSC Tributary Match: Tel & Ong join MAHANADI (Right Bank) — do not confuse with Godavari tributaries!',
      },
      {
        slug: 'rushikulya-river-odisha',
        conceptHook:
          'Rises in Daringbadi Hills (Eastern Ghats, Odisha) and flows directly into the Bay of Bengal in Ganjam district without forming a delta.',
        conceptHookHi:
          'ओडिशा के पूर्वी घाट (दारिंगबाड़ी) से निकलकर बिना डेल्टा बनाए सीधे बंगाल की खाड़ी में गिरती है।',
        mustMemorizeTrap:
          'Famous as one of the world’s largest mass-nesting (Arribada) beaches for Olive Ridley Sea Turtles alongside Gahirmatha!',
      },
      {
        slug: 'vamsadhara-river-east',
        conceptHook:
          'Rises in the Eastern Ghats (Kalahandi, Odisha) and flows SE along the Odisha–Andhra Pradesh border into the Bay of Bengal at Kalingapatnam.',
        conceptHookHi:
          'पूर्वी घाट (कालाहांडी, ओडिशा) से निकलकर ओडिशा–आंध्र सीमा से बंगाल की खाड़ी में गिरने वाली नदी।',
        mustMemorizeTrap:
          'UPSC 2021 PYQ! Vamsadhara & Nagavali originate in the EASTERN GHATS (between Mahanadi and Godavari)!',
      },
      {
        slug: 'godavari-pranahita-indravati',
        conceptHook:
          'India’s 2nd longest river ("Dakshin Ganga"), rising at Trimbakeshwar (Nashik) and draining across MH, Telangana, Chhattisgarh & AP.',
        conceptHookHi:
          'त्र्यंबकेश्वर (नासिक) से निकलने वाली भारत की दूसरी सबसे लंबी नदी ("दक्षिण गंगा")।',
        mustMemorizeTrap:
          'Godavari Left-Bank: Purna, Pranhita, Indravati, Sabari | Right-Bank: Pravara, Manjira, Manair. Polavaram Project sits on lower Godavari!',
      },
      {
        slug: 'pranhita-river-godavari',
        conceptHook:
          'Single LARGEST tributary of the Godavari (~34% of basin!), formed by the combined waters of Penganga, Wardha & Wainganga.',
        conceptHookHi:
          'पेनगंगा, वर्धा और वेनगंगा के संगम से बनी गोदावरी की सबसे बड़ी (बाएँ तट की) सहायक नदी।',
        mustMemorizeTrap:
          'Equation to Memorize: Penganga + Wardha + Wainganga = PRANHITA → joins Godavari at Kaleshwaram (Telangana–MH border)!',
      },
      {
        slug: 'indravati-river-godavari',
        conceptHook:
          'Rises in Kalahandi (Eastern Ghats, Odisha), flows west through Bastar (Chhattisgarh) over Chitrakote Falls & Indravati TR to join Godavari.',
        conceptHookHi:
          'कालाहांडी से निकलकर बस्तर में चित्रकोट जलप्रपात व इंद्रावती टाइगर रिज़र्व से बहती हुई गोदावरी में मिलती है।',
        mustMemorizeTrap:
          'Chitrakote Falls ("Niagara of India") is on the Indravati River! Joins Godavari’s LEFT bank at the CG–MH–Telangana tri-junction.',
      },
      {
        slug: 'manjira-river-godavari',
        conceptHook:
          'Only major RIGHT-bank tributary of the Godavari, rising in Balaghat Range (MH) and looping through Karnataka & Telangana (Nizam Sagar).',
        conceptHookHi:
          'बालाघाट श्रेणी से निकलकर कर्नाटक व तेलंगाना से बहने वाली गोदावरी की एकमात्र प्रमुख दाएँ तट की सहायक।',
        mustMemorizeTrap:
          'UPSC Bank Trap: Pranhita, Indravati & Sabari are LEFT-bank; MANJIRA is the ONLY major RIGHT-bank tributary of Godavari!',
      },
      {
        slug: 'krishna-tungabhadra-bhima',
        conceptHook:
          'Rises near Mahabaleshwar (Western Ghats), fed by Bhima & Musi (left) and Koyna, Ghataprabha, Malaprabha & Tungabhadra (right).',
        conceptHookHi:
          'महाबलेश्वर से निकलने वाली नदी जिसमें भीमा व मूसी (बाएँ) तथा तुंगभद्रा व कोयना (दाएँ) मिलती हैं।',
        mustMemorizeTrap:
          'Nagarjunasagar–Srisailam TR (India’s largest TR) straddles the Krishna gorge; Almatti & Srisailam dams sit on Krishna!',
      },
      {
        slug: 'bhima-river-krishna',
        conceptHook:
          'Longest tributary of the Krishna, rising at Bhimashankar (Western Ghats, MH) and flowing SE past Pandharpur into Karnataka.',
        conceptHookHi:
          'भीमाशंकर से निकलकर पंढरपुर होते हुए कृष्णा के बाएँ तट पर मिलने वाली कृष्णा की सबसे लंबी सहायक।',
        mustMemorizeTrap:
          'Bhima & Musi (Hyderabad!) are LEFT-bank tributaries of Krishna; Koyna, Ghataprabha, Malaprabha & Tungabhadra are RIGHT-bank!',
      },
      {
        slug: 'tungabhadra-river',
        conceptHook:
          'Largest tributary of Krishna by volume, formed by Tunga + Bhadra in Karnataka and flowing right past UNESCO Hampi (Vijayanagara).',
        conceptHookHi:
          'तुंगा व भद्रा के संगम से बनी कृष्णा की दाएँ तट की सबसे बड़ी सहायक जो हंपी (विजयनगर) से होकर बहती है।',
        mustMemorizeTrap:
          'History–Geo PYQ Link: Vijayanagara capital HAMPI sits on the southern bank of the TUNGABHADRA River!',
      },
      {
        slug: 'pennar-penna-river',
        conceptHook:
          'Rises in Nandi Hills (Karnataka) and cuts through Gandikota Gorge ("Grand Canyon of India") in Andhra Pradesh into the Bay of Bengal.',
        conceptHookHi:
          'नंदी पहाड़ियों (कर्नाटक) से निकलकर आंध्र के गंडिकोटा गॉर्ज ("भारत का ग्रैंड कैन्यन") से बंगाल की खाड़ी में गिरती है।',
        mustMemorizeTrap:
          'Peninsular East-Flowing N→S order: Mahanadi → Godavari → Krishna → PENNAR → Kaveri → Vaigai → Tamiraparani!',
      },
      {
        slug: 'kaveri-kabini-basin',
        conceptHook:
          'Rises in Brahmagiri Hills (Kodagu, Karnataka) and flows SE across Tamil Nadu’s fertile "Rice Bowl" delta into the Bay of Bengal.',
        conceptHookHi:
          'ब्रह्मगिरि पहाड़ियों (कर्नाटक) से निकलकर तमिलनाडु के उपजाऊ डेल्टा से बंगाल की खाड़ी में गिरती है।',
        mustMemorizeTrap:
          'PERENNIAL PENINSULAR TRAP: Upper basin gets SW Monsoon (summer) + lower basin gets NE Monsoon (winter)! Left: Harangi, Hemavati, Shimsha, Arkavati | Right: Kabini, Bhavani, Noyyal, Amaravati.',
      },
      {
        slug: 'kabini-river-kaveri',
        conceptHook:
          'Major RIGHT-bank tributary of Kaveri rising in Wayanad (Kerala) and flowing between Nagarhole & Bandipur Tiger Reserves (Karnataka).',
        conceptHookHi:
          'वायनाड (केरल) से निकलकर नागरहोल व बांदीपुर टाइगर रिज़र्व के बीच बहती हुई कावेरी के दाएँ तट पर मिलती है।',
        mustMemorizeTrap:
          'Park–River PYQ: Kabini Reservoir separates Nagarhole TR (North) and Bandipur TR (South) — famous for black panthers & elephant congregations!',
      },
      {
        slug: 'bhavani-river-kaveri',
        conceptHook:
          'Perennial RIGHT-bank tributary of Kaveri rising in Nilgiris, looping through Silent Valley (Kerala) & Sathyamangalam TR (TN).',
        conceptHookHi:
          'नीलगिरि से निकलकर साइलेंट वैली व सत्यमंगलम टाइगर रिज़र्व से बहती हुई कावेरी में मिलने वाली नदी।',
        mustMemorizeTrap:
          'Bhavani + Moyar drain the Nilgiri–Sathyamangalam corridor (Western–Eastern Ghats bridge)!',
      },
      {
        slug: 'vaigai-river-tn',
        conceptHook:
          'Rises in Varushanad Hills (Western Ghats, TN), flows past the historic temple city of Madurai, and empties into Palk Bay.',
        conceptHookHi:
          'तमिलनाडु की वरुषानाड पहाड़ियों से निकलकर मदुरै होते हुए पाक खाड़ी में गिरने वाली नदी।',
        mustMemorizeTrap:
          'History–Geo Link: Sangam-era Pandya capital MADURAI sits on the Vaigai River (augmented by Mullaperiyar water)!',
      },
      {
        slug: 'tamiraparani-river-tn',
        conceptHook:
          'Southernmost perennial river of Tamil Nadu, rising on Agasthyamalai (Pothigai Hills) and flowing through Tirunelveli into the Gulf of Mannar.',
        conceptHookHi:
          'अगस्त्यमलाई (पोथिगई पहाड़ियों) से निकलकर तिरुनेलवेली से मन्नार की खाड़ी में गिरने वाली सबसे दक्षिणी बारहमासी नदी।',
        mustMemorizeTrap:
          'ONLY perennial river originating AND ending wholly in Tamil Nadu! Ancient Pandya pearl port Korkai & Iron Age Adichanallur sit on it!',
      },
    ],
  },


  // ==========================================================================
  // 4. HIMALAYAN RANGES, PEAKS & PASSES (W→E)
  // ==========================================================================
  {
    id: 'himalayan-ranges-peaks-passes',
    title: 'Himalayan Ranges, Peaks & Passes (W→E)',
    titleHi: 'हिमालय की श्रेणियाँ, शिखर व दर्रे (प→पू)',
    subtitle: 'Karakoram/K2 → Zoji La → Pir Panjal → Nanda Devi → Nathu La → Sela → Namcha Barwa',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['mountains_passes'],
    isFree: false,
    estimatedMinutes: 3,
    badge: 'Spatial W→E',
    stops: [
      {
        slug: 'karakoram-range-trans-himalaya',
        conceptHook:
          'Northernmost Trans-Himalayan spine ("Krishnagiri"), hosting the world’s largest concentration of non-polar glaciers (Siachen, Baltoro, Biafo).',
        conceptHookHi:
          'सबसे उत्तरी ट्रांस-हिमालयी श्रेणी ("कृष्णगिरि"), जहाँ सियाचिन व बाल्टोरो जैसे विशाल ग्लेशियर हैं।',
        mustMemorizeTrap:
          'N→S Order Mnemonic: K-L-Z-P-D-S (Karakoram → Ladakh → Zanskar → Pir Panjal → Dhauladhar → Shivalik)!',
      },
      {
        slug: 'k2-godwin-austen-peak',
        conceptHook:
          'At 8,611 m in the Karakoram Range, K2 is the world’s 2nd highest peak and India’s highest territorial peak (in Gilgit-Baltistan, PoK).',
        conceptHookHi:
          '8,611 मी ऊँचा K2 विश्व का दूसरा सबसे ऊँचा और भारत का सर्वोच्च पर्वत शिखर है।',
        mustMemorizeTrap:
          '3-Peak UPSC Distinction: Highest in Indian territory = K2 (8,611 m) · Highest in Indian Himalayas = Kanchenjunga (8,586 m, Sikkim–Nepal) · Highest WHOLLY inside India = Nanda Devi (7,816 m)!',
      },
      {
        slug: 'zoji-la-pass',
        conceptHook:
          'Strategic Greater Himalayan pass (3,528 m) on NH-1 linking Srinagar Valley to Dras, Kargil & Leh — now getting Asia’s longest bi-directional tunnel.',
        conceptHookHi:
          'NH-1 पर श्रीनगर घाटी को द्रास, कारगिल और लेह से जोड़ने वाला रणनीतिक दर्रा।',
        mustMemorizeTrap:
          'Don’t confuse Zoji La (Srinagar–Leh, Greater Himalaya) with Banihal/Jawahar Tunnel (Jammu–Srinagar, Pir Panjal) or Khardung La (Leh–Nubra, Ladakh Range)!',
      },
      {
        slug: 'pir-panjal-range-lesser-himalaya',
        conceptHook:
          'Longest and most prominent range of the Lesser (Middle) Himalayas, cradling the Kashmir Valley to its north.',
        conceptHookHi:
          'मध्य हिमालय की सबसे लंबी श्रेणी जिसके उत्तर में कश्मीर घाटी स्थित है।',
        mustMemorizeTrap:
          'Atal Tunnel (Rohtang Pass) pierces the EASTERN Pir Panjal Range (Manali–Lahaul), while Banihal Pass pierces its western J&K stretch!',
      },
      {
        slug: 'nanda-devi-peak-uttarakhand',
        conceptHook:
          'Twin-peaked Kumaon–Garhwal massif (7,816 m) ringed by Nanda Devi National Park & Valley of Flowers (UNESCO WHS + Biosphere Reserve).',
        conceptHookHi:
          'कुमाऊँ–गढ़वाल का 7,816 मी ऊँचा शिखर — पूर्णतः भारत के भीतर स्थित सर्वोच्च शिखर।',
        mustMemorizeTrap:
          'UPSC Trap: Nanda Devi is the highest peak lying COMPLETELY within India (Kanchenjunga straddles Sikkim–Nepal border). Rishi Ganga drains its sanctuary!',
      },
      {
        slug: 'nathu-la-jelep-la',
        conceptHook:
          'Historic Silk Route passes on the Sikkim–Tibet Chumbi Valley border right beside the strategic Doklam tri-junction.',
        conceptHookHi:
          'सिक्किम को तिब्बत की चुंबी घाटी से जोड़ने वाले ऐतिहासिक रेशम मार्ग के दर्रे।',
        mustMemorizeTrap:
          'Passes W→E PYQ Order: Zoji La (J&K/Ladakh) → Shipki La (HP) → Lipulekh (UK) → Nathu La / Jelep La (Sikkim) → Bomdi La / Sela (Arunachal)!',
      },
      {
        slug: 'sela-pass-bomdi-la',
        conceptHook:
          'High-altitude Tawang axis in western Arunachal Pradesh where the newly inaugurated Sela Tunnel (13,000 ft) ensures all-weather connectivity.',
        conceptHookHi:
          'पश्चिमी अरुणाचल में तवांग को बारहमासी संपर्क देने वाली सेला सुरंग व बोमडी ला अक्ष।',
        mustMemorizeTrap:
          'Sela Tunnel is the world’s longest bi-lane tunnel above 13,000 feet, built by BRO under Project Vartak!',
      },
      {
        slug: 'namcha-barwa-syntaxial-bend',
        conceptHook:
          'Eastern syntaxial bend anchor (7,782 m) in Tibet–Arunachal where the Yarlung Tsangpo makes its dramatic hairpin U-turn into India as the Siang.',
        conceptHookHi:
          'पूर्वी हिमालय का अक्षसंघीय मोड़ जहाँ यारलुंग त्सांगपो भारत की ओर मुड़कर सियांग बनती है।',
        mustMemorizeTrap:
          'Himalayan Syntaxial Bends: West = Nanga Parbat (Indus gorge) · East = Namcha Barwa (Brahmaputra/Siang gorge)!',
      },
    ],
  },

  // ==========================================================================
  // 5. PENINSULAR HILLS & GHATS (N→S EXAM SEQUENCE)
  // ==========================================================================
  {
    id: 'peninsular-hills-ghats-ns',
    title: 'Peninsular Hills & Ghats (N→S Sequence)',
    titleHi: 'प्रायद्वीपीय पहाड़ियाँ व घाट (उत्तर→दक्षिण)',
    subtitle: 'Aravalli → Satpura → Satmala/Ajanta/Balaghat → Nilgiris/Anamudi → Eastern Ghats',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['mountains_passes'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'N→S Trap',
    stops: [
      {
        slug: 'aravalli-range-ridge',
        conceptHook:
          'India’s oldest Pre-Cambrian relict fold mountain running ~800 km SW→NE from Gujarat through Rajasthan to Delhi Ridge.',
        conceptHookHi:
          'भारत की प्राचीनतम प्री-कैम्ब्रियन अवशिष्ट पर्वत श्रेणी — गुजरात से दिल्ली रिज तक।',
        mustMemorizeTrap:
          'Highest peak: Guru Shikhar (1,722 m, Mount Abu, Rajasthan). Acts as the Great Indian Water Divide between Indus/Arabian Sea (Luni/Sabarmati) & Ganga (Banas)!',
      },
      {
        slug: 'satpura-range-block',
        conceptHook:
          'Classic horst block mountain running W→E as Rajpipla → Mahadeo → Maikal Hills strictly between Narmada (N) and Tapi (S).',
        conceptHookHi:
          'नर्मदा (उत्तर) और तापी (दक्षिण) के बीच स्थित राजपीपला–महादेव–मैकाल ब्लॉक पर्वत।',
        mustMemorizeTrap:
          'W→E Satpura segments: Rajpipla (GJ/MH) → Gavilgarh → Mahadeo (Dhupgarh 1,350 m, highest!) → Maikal (Amarkantak)!',
      },
      {
        slug: 'satmala-hills-maharashtra',
        conceptHook:
          'Northernmost Sahyadri eastern spur in Nashik (Maharashtra), forming the water divide between Tapi (N) and Godavari (S).',
        conceptHookHi:
          'नासिक (महाराष्ट्र) में सह्याद्रि की सबसे उत्तरी पूर्वी शाखा जो तापी व गोदावरी को अलग करती है।',
        mustMemorizeTrap:
          'Maharashtra Ranges N→S Mnemonic: S-A-B-H (Satmala → Ajanta → Balaghat → Harishchandra)!',
      },
      {
        slug: 'ajanta-range-maharashtra',
        conceptHook:
          'Basaltic range extending eastward from Satmala across northern Maharashtra, home to the UNESCO Ajanta Buddhist rock-cut caves (Waghora River).',
        conceptHookHi:
          'महाराष्ट्र के भीतर स्थित बेसाल्टिक पर्वत श्रेणी जहाँ वाघोरा नदी तट पर अजंता की गुफाएँ हैं।',
        mustMemorizeTrap:
          'UPSC Classic PYQ: Which mountain range is spread over ONLY ONE state in India? Answer: AJANTA Range (wholly in Maharashtra)!',
      },
      {
        slug: 'balaghat-range-maharashtra',
        conceptHook:
          'SE-trending basalt ridge forming the watershed between the Godavari Basin (North) and Bhima/Krishna Basin (South).',
        conceptHookHi:
          'गोदावरी बेसिन (उत्तर) और भीमा/कृष्णा बेसिन (दक्षिण) के बीच जल-विभाजक बनाने वाली श्रेणी।',
        mustMemorizeTrap:
          'Don’t confuse Balaghat Range (Maharashtra–Karnataka Deccan ridge) with Balaghat District (MP — famous for Malanjkhand copper & manganese)!',
      },
      {
        slug: 'nilgiri-hills-doda-betta',
        conceptHook:
          'The "Blue Mountains" tri-junction (TN–Kerala–Karnataka) where the Western Ghats and Eastern Ghats physically converge.',
        conceptHookHi:
          'पश्चिमी घाट और पूर्वी घाट का मिलन बिंदु ("नीलगिरि गाँठ") — भारत का पहला बायोस्फीयर रिज़र्व।',
        mustMemorizeTrap:
          'Nilgiri Biosphere Reserve (1986, India’s 1st!) links Bandipur, Nagarhole, Mudumalai, Wayanad, Silent Valley & Sathyamangalam. Peak: Doddabetta (2,637 m).',
      },
      {
        slug: 'anaimalai-hills-anamudi',
        conceptHook:
          'Located immediately SOUTH of Palghat Gap along the Kerala–Tamil Nadu border, crowned by Peninsular India’s highest peak.',
        conceptHookHi:
          'पालघाट दर्रे के ठीक दक्षिण में स्थित केरल–तमिलनाडु सीमा की पहाड़ियाँ।',
        mustMemorizeTrap:
          'Anamudi (2,695 m, Eravikulam NP, Kerala) is the HIGHEST peak of both Western Ghats & Peninsular India — beats Doddabetta by 58 m!',
      },
      {
        slug: 'nallamala-hills-andhra',
        conceptHook:
          'Quartzite Eastern Ghats block straddling Andhra Pradesh & Telangana along the Krishna River, sheltering Nagarjunasagar–Srisailam TR.',
        conceptHookHi:
          'आंध्र–तेलंगाना में कृष्णा नदी के किनारे फैली पूर्वी घाट की प्रमुख पहाड़ियाँ।',
        mustMemorizeTrap:
          'Eastern Ghats N→S PYQ Order: Nallamala → Velikonda/Palkonda → Seshachalam (Red Sanders!) → Javadi → Shevaroy!',
      },
      {
        slug: 'shevaroy-hills-yercaud-tn',
        conceptHook:
          'Southernmost major outlier of the Eastern Ghats in Salem district (Tamil Nadu), famous for Yercaud hill station & coffee estates.',
        conceptHookHi:
          'तमिलनाडु के सलेम जिले में पूर्वी घाट का दक्षिणी विस्तार (यरकॉड हिल स्टेशन)।',
        mustMemorizeTrap:
          'UPSC 2014/2022 Trap: Mahadeo & Satpura are Central India, while Javadi & Shevaroy lie in NORTHERN Tamil Nadu (Eastern Ghats) — NOT Western Ghats!',
      },
    ],
  },

  // ==========================================================================
  // 6. INDIA'S TOP TIGER RESERVES & PASSING RIVERS
  // ==========================================================================
  {
    id: 'tiger-reserves-passing-rivers',
    title: "India's Top Tiger Reserves & Passing Rivers",
    titleHi: 'प्रमुख टाइगर रिज़र्व व गुजरने वाली नदियाँ',
    subtitle: 'Corbett → Kaziranga → Kanha/Panna → Madhav (58th TR) → Sathyamangalam → Sundarbans',
    group: 'india',
    region: 'india',
    targetTab: 'environment',
    requiredLayers: ['tiger_reserves'],
    isFree: false,
    estimatedMinutes: 3,
    badge: 'Env + River Link',
    stops: [
      {
        slug: 'jim-corbett-tiger-reserve',
        conceptHook:
          'India’s oldest National Park (Hailey NP, 1936) & birthplace of Project Tiger (1973) in Uttarakhand’s Bhabar–Terai foothills.',
        conceptHookHi:
          'भारत का सबसे पुराना राष्ट्रीय उद्यान (1936) और प्रोजेक्ट टाइगर (1973) की जन्मभूमि।',
        mustMemorizeTrap:
          'River Match: RAMGANGA & Kosi flow through Corbett (NOT Ganga!). Highest tiger density among India’s large tiger reserves!',
      },
      {
        slug: 'kaziranga-national-park',
        conceptHook:
          'Brahmaputra floodplain tall elephant-grass ecosystem in Assam hosting ~2/3rds of the world’s Greater One-Horned Rhinoceros (VU).',
        conceptHookHi:
          'असम के ब्रह्मपुत्र बाढ़-मैदान में विश्व के दो-तिहाई एक-सींग वाले गैंडों का प्रमुख आवास।',
        mustMemorizeTrap:
          'Rivers Passing: Brahmaputra (North boundary) + Diphlu, Mora Diphlu & Mora Dhansiri! NH-715 separates Kaziranga from Karbi Anglong flood refuges.',
      },
      {
        slug: 'kanha-tiger-reserve-mp',
        conceptHook:
          'Maikal Hills sal & bamboo meadow reserve in MP that famously pulled the Hard-Ground Barasingha (Swamp Deer) back from extinction.',
        conceptHookHi:
          'मैकाल पहाड़ियों में स्थित मध्य प्रदेश का प्रमुख रिज़र्व — हार्ड-ग्राउंड बारहसिंघा का संरक्षक।',
        mustMemorizeTrap:
          '1st Tiger Reserve in India to introduce an official mascot ("Bhoorsingh the Barasingha"). Drained by Banjar & Halon (Narmada basin)!',
      },
      {
        slug: 'panna-tiger-reserve-mp',
        conceptHook:
          'Vindhyan plateau dry deciduous & teak reserve (UNESCO Biosphere) celebrated for one of the world’s most successful tiger reintroductions.',
        conceptHookHi:
          'विंध्य पठार पर स्थित UNESCO बायोस्फीयर रिज़र्व — सफल बाघ पुनर्वास का वैश्विक मॉडल।',
        mustMemorizeTrap:
          'CRITICAL PYQ TRAP: KEN River flows straight through Panna TR (submergence issue of Ken–Betwa interlinking!).',
      },
      {
        slug: 'madhav-tiger-reserve',
        conceptHook:
          'Shivpuri (MP) dry deciduous forest reserve notified in March 2025 as India’s 58th Tiger Reserve (9th in Madhya Pradesh!).',
        conceptHookHi:
          'मार्च 2025 में अधिसूचित भारत का 58वाँ (और मध्य प्रदेश का 9वाँ) टाइगर रिज़र्व।',
        mustMemorizeTrap:
          '2025–26 Current Affairs Order: 56th = Guru Ghasidas–Tamor Pingla (CG) · 57th = Ratapani (MP) · 58th = Madhav (MP)! Sakhya Sagar (Ramsar) sits inside Madhav!',
      },
      {
        slug: 'nagarjunasagar-srisailam-tr',
        conceptHook:
          'India’s LARGEST Tiger Reserve by area (~3,728 sq km across AP & Telangana), carved by the dramatic Krishna River gorge in Nallamala Hills.',
        conceptHookHi:
          'क्षेत्रफल के आधार पर भारत का सबसे बड़ा टाइगर रिज़र्व (आंध्र व तेलंगाना के नल्लामाला पहाड़ों में)।',
        mustMemorizeTrap:
          'Home to the Chenchu PVTG tribe; Krishna River flows for ~130 km through its gorge! (Telangana portion is now Amrabad TR).',
      },
      {
        slug: 'sathyamangalam-tiger-reserve',
        conceptHook:
          'Crucial wildlife corridor in Erode (Tamil Nadu) physically bridging the Western Ghats (Nilgiri) and Eastern Ghats (BRT Hills).',
        conceptHookHi:
          'तमिलनाडु में पश्चिमी घाट और पूर्वी घाट को जोड़ने वाला अत्यंत महत्वपूर्ण वन्यजीव गलियारा।',
        mustMemorizeTrap:
          'Won the global TX2 Award for doubling tiger numbers; drained by Bhavani & Moyar rivers (Kaveri basin)!',
      },
      {
        slug: 'sundarbans-tiger-reserve',
        conceptHook:
          'Tidal estuarine creeks of the Ganga–Brahmaputra delta where amphibious tigers swim across brackish channels.',
        conceptHookHi:
          'गंगा–ब्रह्मपुत्र डेल्टा के ज्वारीय मैंग्रोव जहाँ बाघ खारे पानी की धाराओं में तैरते हैं।',
        mustMemorizeTrap:
          'Quadruple Tag: National Park + Tiger Reserve + Biosphere Reserve + Ramsar Wetland + UNESCO Natural WHS (also hosts Irrawaddy Dolphin & Batagur Baska CR terrapin)!',
      },
    ],
  },

  // ==========================================================================
  // 7. IVC, ASHOKAN EDICTS & MAHAJANAPADAS TRAIL
  // ==========================================================================
  {
    id: 'ivc-ashokan-mahajanapadas',
    title: 'IVC, Ashokan Edicts & Mahajanapadas Trail',
    titleHi: 'सिंधु सभ्यता, अशोक शिलालेख व महाजनपद यात्रा',
    subtitle: 'Mehrgarh → Harappa/Dholavira/Lothal → Magadha/Assaka → Maski/Dhauli/Sanchi → Hampi',
    group: 'india',
    region: 'india',
    targetTab: 'history',
    requiredLayers: [
      'ivc_prehistoric',
      'mahajanapadas_capitals',
      'ashokan_buddhist_jain',
      'temples_unesco',
    ],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'History PYQs',
    stops: [
      {
        slug: 'mehrgarh-neolithic-balochistan',
        conceptHook:
          'Earliest Neolithic farming settlement in the Indian subcontinent (~7000 BCE) at the foot of Bolan Pass (Balochistan).',
        conceptHookHi:
          'बोलन दर्रे के पास भारतीय उपमहाद्वीप की प्राचीनतम नवपाषाण कृषि बस्ती (~7000 ईसा पूर्व)।',
        mustMemorizeTrap:
          'Earliest evidence of wheat, barley, COTTON cultivation & proto-dentistry (drilled molar teeth) in South Asia!',
      },
      {
        slug: 'harappa-ivc-ravi',
        conceptHook:
          'First discovered IVC site (Daya Ram Sahni, 1921) on the LEFT bank of the Ravi River — twin-mound Citadel + Lower Town.',
        conceptHookHi:
          'रावी नदी के बाएँ तट पर खोजा गया पहला हड़प्पा स्थल (दयाराम साहनी, 1921)।',
        mustMemorizeTrap:
          'River Match Trap: Harappa = RAVI · Mohenjodaro = INDUS · Kalibangan = GHAGGAR · Lothal = BHOGAVA (Sabarmati)!',
      },
      {
        slug: 'dholavira-ivc-gujarat',
        conceptHook:
          'UNESCO World Heritage Harappan metropolis on Khadir Bet island (Rann of Kutch) famous for rock-cut water reservoirs & 3-part town planning.',
        conceptHookHi:
          'कच्छ के रण (खदीर बेट) में यूनेस्को स्थल — अद्वितीय जल-संरक्षण व त्रिस्तरीय नगर नियोजन।',
        mustMemorizeTrap:
          'UPSC 2021 PYQ: Dholavira is the ONLY IVC site divided into 3 parts (Citadel + Middle Town + Lower Town) with a giant 10-sign Harappan signboard!',
      },
      {
        slug: 'lothal-ivc-gujarat',
        conceptHook:
          'Premier Harappan maritime trade & bead-making port near the Gulf of Khambhat with a baked-brick tidal dockyard.',
        conceptHookHi:
          'खंभात की खाड़ी के पास पक्की ईंटों की गोदी (डॉकयार्ड) व मनका कारखाने वाला हड़प्पा बंदरगाह।',
        mustMemorizeTrap:
          'Findings: Tidal dockyard, double burial, rice husk, Persian Gulf seal & National Maritime Heritage Complex being built here!',
      },
      {
        slug: 'magadha-rajagriha',
        conceptHook:
          'Most powerful of the 16 Mahajanapadas (south of Ganga in Bihar), fortified first by 5 hills (Rajagriha) then by rivers (Pataliputra Jaladurga).',
        conceptHookHi:
          '16 महाजनपदों में सबसे शक्तिशाली — पहले राजगृह (5 पहाड़ियाँ), फिर जलदुर्ग पाटलिपुत्र।',
        mustMemorizeTrap:
          'Pataliputra sat at the Ganga–Son–Punpun confluence; rich Chota Nagpur iron + forest elephants propelled Magadha’s imperial rise!',
      },
      {
        slug: 'assaka-asmaka-potana',
        conceptHook:
          'Capital Potana/Potali along the Godavari basin (Telangana–Maharashtra border) — the sole southern Mahajanapada.',
        conceptHookHi:
          'गोदावरी बेसिन (पोतना राजधानी) में स्थित एकमात्र दक्षिण भारतीय महाजनपद।',
        mustMemorizeTrap:
          'MUST MEMORIZE: Assaka (Asmaka) is the ONLY Mahajanapada located SOUTH of the Vindhyas (in Dakshinapatha)!',
      },
      {
        slug: 'maski-ashokan-edict-karnataka',
        conceptHook:
          'Minor Rock Edict in Raichur (Karnataka) that cracked the greatest epigraphic mystery of ancient India in 1915.',
        conceptHookHi:
          'रायचूर (कर्नाटक) का लघु शिलालेख जिसने 1915 में "देवानांप्रिय" की पहचान अशोक से सिद्ध की।',
        mustMemorizeTrap:
          '4 Edicts explicitly naming "Ashoka": Maski, Gujarra (MP), Nittur & Udegolam (Karnataka)! (Sannati/Kanaganahalli has "Ranyo Ashoka" portrait!).',
      },
      {
        slug: 'dhauli-ashokan-edict-odisha',
        conceptHook:
          'Kalinga Separate Rock Edicts on the banks of Daya River near Bhubaneswar, crowned by India’s earliest rock-cut elephant sculpture.',
        conceptHookHi:
          'भुवनेश्वर के पास दया नदी तट पर कलिंग शिलालेख और भारत की प्राचीनतम चट्टान-निर्मित हाथी मूर्ति।',
        mustMemorizeTrap:
          'At Dhauli & Jaugada, Major Rock Edicts XI, XII & XIII (Kalinga War remorse) were REPLACED by Separate Kalinga Edicts ("All men are my children")!',
      },
      {
        slug: 'sanchi-stupa-mp',
        conceptHook:
          'UNESCO Buddhist monastic complex near Vidisha (Betwa basin) initiated by Ashoka and enlarged with four ornate Satavahana Toranas.',
        conceptHookHi:
          'अशोक द्वारा निर्मित और सातवाहन तोरणों से सुसज्जित विश्व धरोहर बौद्ध स्तूप परिसर।',
        mustMemorizeTrap:
          'UPSC Trap: Buddha NEVER visited Sanchi! Relics of Sariputta & Mahamoggallana were enshrined in Stupa 3; Shungas added stone casing & vedika.',
      },
      {
        slug: 'hampi-vijayanagara-unesco',
        conceptHook:
          'Granite-boulder imperial capital of the Vijayanagara Empire on the southern bank of the Tungabhadra River (Virupaksha & Vittala Stone Chariot).',
        conceptHookHi:
          'तुंगभद्रा नदी के दक्षिणी तट पर विजयनगर साम्राज्य की भव्य राजधानी (विट्ठल रथ मंदिर)।',
        mustMemorizeTrap:
          'River Match: Tungabhadra flows right past Hampi! Famous for Rayagopurams, Kalyana Mandapas, musical pillars & Mahanavami Dibba.',
      },
    ],
  },

  // ==========================================================================
  // 8. INDIA HUMAN & RESOURCE SPINE
  // ==========================================================================
  {
    id: 'india-human-resource-spine',
    title: 'India Human & Resource Spine',
    titleHi: 'भारत खनिज, परमाणु ऊर्जा व बंदरगाह रीढ़',
    subtitle: 'Singhbhum/Bailadila → Jharia/Jaduguda → Nuclear Plants → Major Ports & NW-1',
    group: 'india',
    region: 'india',
    targetTab: 'human_econ',
    requiredLayers: ['minerals_belts', 'energy_nuclear_oil', 'ports_waterways'],
    isFree: false,
    estimatedMinutes: 3,
    badge: 'Econ Geo',
    stops: [
      {
        slug: 'singhbhum-noamundi-iron',
        conceptHook:
          'Dharwar-age hematite iron-ore belt spanning Jharkhand (Noamundi/Gua) and Odisha (Mayurbhanj/Badampahar) — backbone of TISCO Jamshedpur.',
        conceptHookHi:
          'झारखंड–ओडिशा की धारवाड़ हेमेटाइट लौह-अयस्क पेटी — भारत के इस्पात उद्योग का आधार।',
        mustMemorizeTrap:
          'Odisha is India’s #1 iron-ore producing state (Keonjhar, Sundargarh, Mayurbhanj)! Hematite (red, high-grade) dominates East India; Magnetite dominates Karnataka (Kudremukh).',
      },
      {
        slug: 'bailadila-iron-ore',
        conceptHook:
          'Ultra-high-grade hematite iron-ore hills ("Ox Hump") in Dantewada (Bastar, Chhattisgarh) exported via Visakhapatnam Port to Japan.',
        conceptHookHi:
          'छत्तीसगढ़ के बस्तर में उच्च कोटि का हेमेटाइट लौह अयस्क — विशाखापत्तनम बंदरगाह से जापान को निर्यात।',
        mustMemorizeTrap:
          'Classic Port–Mine Link: Bailadila (Indravati basin) → KK Railway Line → Visakhapatnam Port → Japan & South Korea!',
      },
      {
        slug: 'jharia-coalfield',
        conceptHook:
          'Jharkhand’s Damodar Valley Gondwana coalfield — India’s single largest storehouse of prime metallurgical COKING coal.',
        conceptHookHi:
          'दामोदर घाटी का गोंडवाना कोयला क्षेत्र — भारत में सर्वोत्तम कोकिंग कोयले का सबसे बड़ा भंडार।',
        mustMemorizeTrap:
          'Gondwana Coal (98% of India, Damodar/Son/Mahanadi/Godavari) is bituminous; Tertiary Coal (NE India, J&K) is younger with higher sulphur; Neyveli (TN) = Lignite!',
      },
      {
        slug: 'jaduguda-uranium-mine',
        conceptHook:
          'India’s 1st uranium mine (1967, UCIL) in the Singhbhum Shear Zone (East Singhbhum, Jharkhand).',
        conceptHookHi:
          'पूर्वी सिंहभूम (झारखंड) में भारत की पहली यूरेनियम खदान (1967)।',
        mustMemorizeTrap:
          'Uranium vs Thorium Trap: Largest URANIUM reserves = Tummalapalle (Andhra Pradesh); Jaduguda = oldest mine; Monazite sands (Kerala/Odisha) = THORIUM!',
      },
      {
        slug: 'tarapur-nuclear-plant',
        conceptHook:
          'India’s first commercial nuclear power station (1969) on the Arabian Sea coast in Palghar district (Maharashtra).',
        conceptHookHi:
          'महाराष्ट्र के पालघर तट पर भारत का पहला व्यावसायिक परमाणु ऊर्जा संयंत्र (1969)।',
        mustMemorizeTrap:
          '7 Nuclear Plants N→S: N-R-K-T-K-K-K (Narora UP → Rawatbhata RJ → Kakrapar GJ → Tarapur MH → Kaiga KA → Kalpakkam TN → Kudankulam TN)!',
      },
      {
        slug: 'kudankulam-nuclear-plant',
        conceptHook:
          'India’s highest-capacity nuclear power complex at the southern tip of Tamil Nadu (Tirunelveli) built with Russian VVER-1000 reactors.',
        conceptHookHi:
          'तमिलनाडु के दक्षिणी सिरे पर रूसी VVER रिएक्टरों वाला भारत का सबसे बड़ा परमाणु संयंत्र।',
        mustMemorizeTrap:
          'Kaiga (Karnataka) holds the world record for longest continuous PHWR run; Kalpakkam (TN) hosts India’s indigenous Prototype Fast Breeder Reactor (PFBR, Stage-2)!',
      },
      {
        slug: 'deendayal-kandla-port',
        conceptHook:
          'Premier tidal major port in the Gulf of Kutch (Gujarat), built post-Partition to replace Karachi for North-West India.',
        conceptHookHi:
          'कच्छ की खाड़ी (गुजरात) में स्थित ज्वारीय प्रमुख बंदरगाह — विभाजन के बाद कराची के विकल्प में निर्मित।',
        mustMemorizeTrap:
          'West Coast Ports N→S: Kandla → Mumbai → JNPT → Mormugao → New Mangalore → Kochi (+ Vadhavan upcoming 13th major port in MH!).',
      },
      {
        slug: 'visakhapatnam-port',
        conceptHook:
          'India’s deepest landlocked natural harbour on the East Coast, shielded from cyclones by the Dolphin’s Nose rocky promontory.',
        conceptHookHi:
          'डॉल्फ़िन्स नोज़ चट्टान से सुरक्षित पूर्वी तट का भारत का सबसे गहरा स्थलरुद्ध बंदरगाह।',
        mustMemorizeTrap:
          'East Coast Ports N→S: Kolkata/Haldia → Paradip → Visakhapatnam → Kamarajar (Ennore) → Chennai → VOC (Tuticorin)!',
      },
      {
        slug: 'national-waterway-1-ganga',
        conceptHook:
          'India’s longest National Waterway (1,620 km) along the Ganga–Bhagirathi–Hooghly corridor from Prayagraj (UP) to Haldia (WB).',
        conceptHookHi:
          'प्रयागराज से हल्दिया तक 1,620 किमी लंबा भारत का सबसे लंबा राष्ट्रीय जलमार्ग (गंगा–हुगली)।',
        mustMemorizeTrap:
          'Top 3 Waterways: NW-1 = Ganga (Prayagraj–Haldia) · NW-2 = Brahmaputra (Sadiya–Dhubri) · NW-3 = West Coast Canal (Kollam–Kottapuram, Kerala)!',
      },
    ],
  },

  // ==========================================================================
  // 9. WEST ASIA & RED SEA BORDERING TRAPS (FREE FLAGSHIP TOUR #2)
  // ==========================================================================
  {
    id: 'west-asia-red-sea-traps',
    title: 'West Asia & Red Sea Bordering Traps',
    titleHi: 'पश्चिम एशिया व लाल सागर सीमावर्ती ट्रैप',
    subtitle: 'Red Sea (DESSEY) → Gulf of Aqaba → Suez → Bab-el-Mandeb → Hormuz → Levant/Haifa',
    group: 'world',
    region: 'world',
    targetTab: 'world',
    requiredLayers: ['straits_seas', 'places_in_news_world'],
    isFree: true,
    estimatedMinutes: 3,
    badge: 'FREE · Top World PYQ',
    stops: [
      {
        slug: 'red-sea-suez-corridor',
        conceptHook:
          'Divergent tectonic rift sea separating Africa & Arabia — handles ~12% of global seaborne trade via the Suez–Bab-el-Mandeb artery.',
        conceptHookHi:
          'अफ़्रीका और अरब प्रायद्वीप को अलग करने वाला अपसारी भ्रंश सागर — वैश्विक व्यापार की जीवनरेखा।',
        mustMemorizeTrap:
          'Mnemonic DESSEY (6 States): Djibouti, Egypt, Saudi Arabia, Sudan, Eritrea, Yemen. ZERO perennial rivers flow into the Red Sea!',
      },
      {
        slug: 'gulf-of-aqaba-eilat-red-sea-ca',
        conceptHook:
          'Narrow northeastern finger of the Red Sea lying along the Dead Sea Transform Fault — Jordan’s sole maritime outlet.',
        conceptHookHi:
          'लाल सागर की उत्तर-पूर्वी संकरी भुजा — जॉर्डन का एकमात्र समुद्री मार्ग।',
        mustMemorizeTrap:
          '4 Bordering Countries (E-I-J-S): Egypt, Israel (Eilat), Jordan (Aqaba), Saudi Arabia. Connects to Red Sea via Strait of Tiran!',
      },
      {
        slug: 'suez-canal-egypt',
        conceptHook:
          '193 km sea-level lockless artificial waterway across Egypt’s Isthmus of Suez linking Port Said (Mediterranean) to Port Tewfik/Suez (Red Sea).',
        conceptHookHi:
          'मिस्र में पोर्ट सईद (भूमध्य सागर) को स्वेज (लाल सागर) से जोड़ने वाली बिना लॉक वाली नहर।',
        mustMemorizeTrap:
          'Lakes N→S along Suez Canal: Lake Manzala → Lake Timsah → Great Bitter Lake → Little Bitter Lake! (Zero locks unlike Panama Canal!).',
      },
      {
        slug: 'bab-el-mandeb-strait',
        conceptHook:
          '"Gate of Lamentation" (~26 km wide) between Yemen (Arabia) and Djibouti/Eritrea (Horn of Africa), linking Red Sea to Gulf of Aden.',
        conceptHookHi:
          'यमन और जिबूती/इरिट्रिया के बीच स्थित जलडमरूमध्य जो लाल सागर को अदन की खाड़ी से जोड़ता है।',
        mustMemorizeTrap:
          'Perim Island (Yemen) splits the strait into 2 channels; Houthi maritime disruptions forced ships to reroute around the Cape of Good Hope!',
      },
      {
        slug: 'strait-of-hormuz',
        conceptHook:
          'World’s single most critical oil & LNG chokepoint (~20% of global petroleum) linking Persian Gulf to Gulf of Oman.',
        conceptHookHi:
          'फ़ारस की खाड़ी को ओमान की खाड़ी से जोड़ने वाला विश्व का सबसे संवेदनशील ऊर्जा चोकपॉइंट।',
        mustMemorizeTrap:
          'Flanked by IRAN (North) and OMAN’s Musandam Exclave + UAE (South)! Qeshm & Abu Musa islands sit right inside the strait.',
      },
      {
        slug: 'persian-gulf',
        conceptHook:
          'Shallow epicontinental sea holding over half of the world’s proven crude oil reserves, fed at its head by Shatt al-Arab (Tigris + Euphrates).',
        conceptHookHi:
          'विश्व के आधे से अधिक कच्चे तेल भंडार वाला उथला सागर जिसमें शत्त-अल-अरब (दजला+फरात) गिरती है।',
        mustMemorizeTrap:
          '8 Littoral States: Iran, Iraq, Kuwait, Saudi Arabia, Bahrain, Qatar, UAE, Oman. Remember: Jordan, Syria & Yemen do NOT border it!',
      },
      {
        slug: 'port-of-haifa-israel-imec-ca',
        conceptHook:
          'Israel’s premier deepwater Mediterranean hub (operated by Adani Ports consortium) serving as the western maritime gateway of IMEC.',
        conceptHookHi:
          'भूमध्य सागर पर स्थित इज़राइल का प्रमुख बंदरगाह — भारत–मध्य पूर्व–यूरोप कॉरिडोर (IMEC) का केंद्र।',
        mustMemorizeTrap:
          'IMEC Route: India (Mundra/JNPT) → UAE (Fujairah/Jebel Ali) → Rail across Saudi & Jordan → Haifa (Israel) → Piraeus (Greece/Europe)!',
      },
    ],
  },

  // ==========================================================================
  // 10. AFRICA: RIFT VALLEY LAKES & TWO-CROSS RIVERS
  // ==========================================================================
  {
    id: 'africa-rift-lakes-rivers',
    title: 'Africa: Rift Valley Lakes & Two-Cross Rivers',
    titleHi: 'अफ़्रीका: रिफ्ट झीलें व दो-बार काटने वाली नदियाँ',
    subtitle: 'Nile/GERD → Turkana→Victoria→Tanganyika→Malawi (N→S) → Congo & Limpopo → Lake Chad',
    group: 'world',
    region: 'world',
    targetTab: 'world',
    requiredLayers: ['world_rivers_lakes', 'rivers', 'places_in_news_world'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Africa PYQs',
    stops: [
      {
        slug: 'nile-river-africa',
        conceptHook:
          'World’s longest river (~6,650 km), formed by White Nile (Lake Victoria) + Blue Nile (Lake Tana, Ethiopia) merging at Khartoum (Sudan).',
        conceptHookHi:
          'खार्तूम (सूडान) में व्हाइट नील (विक्टोरिया झील) व ब्लू नील (टाना झील) के संगम से बनने वाली विश्व की सबसे लंबी नदी।',
        mustMemorizeTrap:
          'Blue Nile contributes >80% of Nile’s floodwater & fertile silt; flows NORTH across Sahara into an arcuate delta in the Mediterranean Sea!',
      },
      {
        slug: 'gerd-blue-nile-ethiopia',
        conceptHook:
          'Africa’s largest hydroelectric dam (~5,150 MW) built by Ethiopia on the Blue Nile near the Sudan border — flashpoint with Egypt & Sudan.',
        conceptHookHi:
          'इथियोपिया द्वारा ब्लू नील पर निर्मित अफ़्रीका का सबसे बड़ा जलविद्युत बांध — मिस्र व सूडान के साथ विवाद।',
        mustMemorizeTrap:
          'UPSC Trap: GERD is on the BLUE Nile (in Benishangul-Gumuz, Ethiopia), NOT on the White Nile!',
      },
      {
        slug: 'lake-turkana-kenya',
        conceptHook:
          'World’s largest permanent desert & alkaline lake, sitting in Kenya’s Eastern (Gregory) Rift Valley fed by Ethiopia’s Omo River.',
        conceptHookHi:
          'केन्या की पूर्वी रिफ्ट घाटी में स्थित विश्व की सबसे बड़ी स्थायी मरुस्थलीय व क्षारीय झील।',
        mustMemorizeTrap:
          'East African Great Lakes N→S: T-V-T-M (Turkana → Victoria → Tanganyika → Malawi)!',
      },
      {
        slug: 'lake-victoria-africa',
        conceptHook:
          'Africa’s largest lake by surface area, straddling the Equator between Kenya, Uganda & Tanzania in a shallow downwarped saucer.',
        conceptHookHi:
          'विषुवत रेखा पर केन्या, युगांडा व तंज़ानिया के बीच स्थित अफ़्रीका की सबसे बड़ी झील।',
        mustMemorizeTrap:
          'Mnemonic KUT (Kenya, Uganda, Tanzania). Sits ON Equator (0°) & is NOT a Rift Valley lake!',
      },
      {
        slug: 'lake-tanganyika-rift',
        conceptHook:
          'World’s LONGEST freshwater lake (~673 km) and 2nd deepest (1,470 m, after Baikal), occupying the deep Western (Albertine) Rift trough.',
        conceptHookHi:
          'पश्चिमी रिफ्ट घाटी में स्थित विश्व की सबसे लंबी और दूसरी सबसे गहरी मीठे पानी की झील।',
        mustMemorizeTrap:
          '4 Bordering Countries: Tanzania, DRC, Burundi, Zambia! Drains into the Congo River basin (Atlantic), NOT the Nile!',
      },
      {
        slug: 'lake-malawi-nyasa-rift',
        conceptHook:
          'Southernmost Great Rift Valley lake ("Calendar Lake", 365 miles long) shared by Malawi, Tanzania & Mozambique.',
        conceptHookHi:
          'मलावी, तंज़ानिया और मोज़ाम्बिक द्वारा साझा दक्षिणी रिफ्ट घाटी झील।',
        mustMemorizeTrap:
          'Holds more endemic fish species (cichlids) than any other lake on Earth; drains south via Shire River into the Zambezi!',
      },
      {
        slug: 'congo-zaire-river',
        conceptHook:
          'World’s deepest river draining the equatorial rainforest of Central Africa (Katanga → Kinshasa/Brazzaville → Atlantic Ocean).',
        conceptHookHi:
          'मध्य अफ़्रीका के विषुवतीय वर्षावनों से बहने वाली विश्व की सबसे गहरी नदी।',
        mustMemorizeTrap:
          'TWO-CROSS RULE: Congo is the ONLY river in the world that crosses the EQUATOR (0°) TWICE! (Toggle "Lines" pill to verify!)',
      },
      {
        slug: 'limpopo-river-africa',
        conceptHook:
          'Southern African river curving north along the South Africa–Botswana–Zimbabwe border before emptying into the Indian Ocean in Mozambique.',
        conceptHookHi:
          'दक्षिण अफ़्रीका–बोत्सवाना–ज़िम्बाब्वे सीमा से बहकर मोज़ाम्बिक में हिंद महासागर में गिरने वाली नदी।',
        mustMemorizeTrap:
          'TWO-CROSS RULE: Limpopo crosses the TROPIC OF CAPRICORN (23.5°S) TWICE! (Complete triad: Congo=0°, Limpopo=23.5°S, Mahi=23.5°N).',
      },
      {
        slug: 'lake-chad-basin',
        conceptHook:
          'Shallow endorheic Sahelian lake fed mainly by the Chari–Logone rivers, a textbook climate-change shrinking hotspot.',
        conceptHookHi:
          'साहेल क्षेत्र की उथली अंतर्देशीय झील जो जलवायु परिवर्तन के कारण ~90% सिकुड़ चुकी है।',
        mustMemorizeTrap:
          'UPSC 2023 PYQ! Bordering 4 States (CNNC): Cameroon, Niger, Nigeria, Chad!',
      },
    ],
  },

  // ==========================================================================
  // 11. GLOBAL OCEAN CURRENTS, DESERTS & FISHING BANKS
  // ==========================================================================
  {
    id: 'global-currents-deserts-banks',
    title: 'Global Ocean Currents, Deserts & Fishing Banks',
    titleHi: 'महासागरीय धाराएँ, मरुस्थल व मत्स्य क्षेत्र',
    subtitle: 'Gulf Stream/Labrador → Canary/Sahara → Benguela/Namib → Humboldt/Atacama → Kuroshio/Oyashio',
    group: 'world',
    region: 'world',
    targetTab: 'world',
    requiredLayers: ['ocean_currents_winds', 'deserts_grasslands', 'world_physical'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Climatology',
    stops: [
      {
        slug: 'gulf-stream-current',
        conceptHook:
          'Fast, powerful WARM western boundary current flowing NE from Florida along the US East Coast into the North Atlantic Drift.',
        conceptHookHi:
          'फ्लोरिडा से उत्तर-पूर्व की ओर बहने वाली तीव्र उष्ण धारा जो पश्चिमी यूरोप को गर्म रखती है।',
        mustMemorizeTrap:
          'Keeps NW European ports (Norway/UK) ice-free in winter! Forms the western rim of the Sargasso Sea (the ONLY sea with ZERO land boundaries!).',
      },
      {
        slug: 'labrador-current',
        conceptHook:
          'COLD Arctic current streaming south along Newfoundland, carrying icebergs right into the path of the warm Gulf Stream.',
        conceptHookHi:
          'न्यूफाउंडलैंड के साथ दक्षिण की ओर बहने वाली शीत आर्कटिक धारा।',
        mustMemorizeTrap:
          'Gulf Stream (Warm) + Labrador (Cold) collision off Newfoundland creates GRAND BANKS — world-famous dense fog & rich cod fishing ground!',
      },
      {
        slug: 'canary-current',
        conceptHook:
          'COLD eastern boundary current sweeping south past Morocco & Western Sahara as the eastern limb of the North Atlantic gyre.',
        conceptHookHi:
          'मोरक्को व पश्चिमी सहारा के तट पर दक्षिण की ओर बहने वाली शीत धारा।',
        mustMemorizeTrap:
          'Cold-Current Desiccation Rule: Canary Current cools onshore air, suppressing rainfall and reinforcing the western SAHARA Desert!',
      },
      {
        slug: 'sahara-desert-africa',
        conceptHook:
          'World’s largest hot subtropical desert spanning 11 North African nations, created by Subtropical High subsidence + Canary Cold Current.',
        conceptHookHi:
          'उपोष्णकटिबंधीय उच्च दाब और कैनरी शीत धारा से निर्मित विश्व का सबसे बड़ा उष्ण मरुस्थल।',
        mustMemorizeTrap:
          'Hot dry Harmattan ("Doctor Wind") blows SW from the Sahara over West Africa; Sirocco blows North into the Mediterranean ("Blood Rain")!',
      },
      {
        slug: 'benguela-current',
        conceptHook:
          'COLD upwelling current flowing NORTH along SW Africa (South Africa, Namibia, Angola) as the eastern limb of the South Atlantic gyre.',
        conceptHookHi:
          'दक्षिण-पश्चिम अफ़्रीका के तट पर उत्तर की ओर बहने वाली शीत अपवेलिंग धारा।',
        mustMemorizeTrap:
          'Compare Africa’s two coasts: West coast = COLD Benguela (Namib Desert) · East coast = WARM Agulhas / Mozambique (humid)!',
      },
      {
        slug: 'namib-desert-africa',
        conceptHook:
          'World’s oldest coastal fog desert hugging Namibia’s Atlantic coast, kept hyper-arid by the cold Benguela Current offshore.',
        conceptHookHi:
          'शीत बेंगुएला धारा के प्रभाव से बना नामीबिया का विश्व का सबसे प्राचीन तटीय मरुस्थल।',
        mustMemorizeTrap:
          'Don’t confuse coastal NAMIB Desert (hyper-arid, Benguela Current) with inland KALAHARI (semi-arid basin, Okavango Delta, Botswana)!',
      },
      {
        slug: 'humboldt-peru-current',
        conceptHook:
          'COLD nutrient-rich upwelling current streaming north along Chile & Peru — powers the world’s largest anchoveta fishery.',
        conceptHookHi:
          'चिली व पेरू के तट पर उत्तर की ओर बहने वाली शीत अपवेलिंग धारा — विशाल मत्स्य भंडार।',
        mustMemorizeTrap:
          'EL NIÑO TRAP: During El Niño, warm equatorial Pacific water suppresses Humboldt upwelling → Peruvian fishery collapses & Indian Monsoon weakens!',
      },
      {
        slug: 'atacama-desert-chile',
        conceptHook:
          'World’s driest non-polar desert in northern Chile — double-locked by the Andes rain-shadow (East) and Cold Humboldt Current (West).',
        conceptHookHi:
          'एंडीज़ वृष्टि-छाया व शीत हम्बोल्ट धारा के कारण विश्व का सबसे शुष्क गैर-ध्रुवीय मरुस्थल।',
        mustMemorizeTrap:
          'Core of the Andean Lithium Triangle (Argentina–Bolivia–Chile) & world’s largest copper reserves (Chuquicamata)!',
      },
      {
        slug: 'kuroshio-current',
        conceptHook:
          'WARM "Black Stream" of the NW Pacific flowing north past Taiwan & southern Japan (Pacific equivalent of the Gulf Stream).',
        conceptHookHi:
          'ताइवान और जापान के तट पर उत्तर की ओर बहने वाली उष्ण "काली धारा"।',
        mustMemorizeTrap:
          'Meets the cold Oyashio Current off Hokkaido (Japan) → creates the NW Pacific’s richest fishing zone!',
      },
      {
        slug: 'oyashio-current',
        conceptHook:
          'COLD subarctic Kuril current flowing south from the Bering Sea along Kamchatka & Hokkaido.',
        conceptHookHi:
          'बेरिंग सागर से कमचटका व होक्काइडो के तट पर दक्षिण बहने वाली शीत उप-आर्कटिक धारा।',
        mustMemorizeTrap:
          '2 Global Mixing Hotspots: Gulf Stream + Labrador (Grand Banks) AND Kuroshio + Oyashio (Hokkaido/Japan)!',
      },
    ],
  },

  // ==========================================================================
  // 12. UPSC PRELIMS 2027: TOP PLACES IN NEWS (2025–26)
  // ==========================================================================
  {
    id: 'places-in-news-2025-26',
    title: 'Prelims 2027: Top Places in News (2025–26)',
    titleHi: 'प्रीलिम्स 2027: चर्चा में प्रमुख स्थान (2025–26)',
    subtitle: 'Sarnath 45th UNESCO → Maratha Forts 44th → Vizhinjam → GERD → Aqaba → Muscat → Point Nemo → Krakatau',
    group: 'world',
    region: 'india',
    targetTab: 'news',
    requiredLayers: ['places_in_news_india', 'places_in_news_world'],
    isFree: false,
    estimatedMinutes: 4,
    badge: '2025–26 CA',
    stops: [
      {
        slug: 'sarnath-45th-unesco-2026-ca',
        conceptHook:
          'Site of Buddha’s First Sermon (Dhammachakkappavattana) near Varanasi — India’s landmark 45th UNESCO World Heritage Site nomination/entry.',
        conceptHookHi:
          'वाराणसी के पास बुद्ध के प्रथम उपदेश का स्थल — भारत का 45वाँ UNESCO विश्व धरोहर संदर्भ।',
        mustMemorizeTrap:
          'Key Monuments: Dhamek Stupa (Gupta), Chaukhandi Stupa, Ashokan Lion Capital (National Emblem) & Ganga–Varuna confluence!',
      },
      {
        slug: 'maratha-military-landscapes-44th-unesco-ca',
        conceptHook:
          'Serial network of 12 forts of Chhatrapati Shivaji Maharaj (11 in Maharashtra + Gingee Fort in Tamil Nadu) inscribed as India’s 44th UNESCO WHS (2025)!',
        conceptHookHi:
          'शिवाजी महाराज के 12 किलों (11 महाराष्ट्र + 1 जिंजी, तमिलनाडु) का समूह — भारत का 44वाँ UNESCO स्थल (2025)!',
        mustMemorizeTrap:
          'GUARANTEED UPSC TRAP: Not all 12 forts are in Maharashtra — GINGEE FORT is in Tamil Nadu! Includes island forts Sindhudurg, Vijaydurg, Suvarnadurg & hill fort Raigad!',
      },
      {
        slug: 'vizhinjam-international-seaport-kerala-ca',
        conceptHook:
          'India’s first automated deepwater container transshipment port (20 m natural draft, near Thiruvananthapuram) just 10 nautical miles off the East–West shipping lane.',
        conceptHookHi:
          'तिरुवनंतपुरम के पास भारत का पहला डीपवाटर ट्रांसशिपमेंट बंदरगाह — अंतर्राष्ट्रीय समुद्री मार्ग के ठीक पास।',
        mustMemorizeTrap:
          'Reduces India’s dependence on Colombo, Singapore & Jebel Ali for mother-vessel transshipment (alongside upcoming Galathea Bay, Great Nicobar)!',
      },
      {
        slug: 'madhav-tiger-reserve-58th-news',
        conceptHook:
          'Notified in March 2025 in Shivpuri (MP) as India’s 58th Tiger Reserve — strengthens the Kuno–Ranthambore–Madhav central Indian corridor.',
        conceptHookHi:
          'मार्च 2025 में अधिसूचित भारत का 58वाँ टाइगर रिज़र्व (मध्य प्रदेश का 9वाँ TR)।',
        mustMemorizeTrap:
          'MP holds the highest number of Tiger Reserves (9) & tigers in India; Sakhya Sagar inside Madhav is a Ramsar Wetland!',
      },
      {
        slug: 'gerd-blue-nile-ethiopia',
        conceptHook:
          'Ethiopia’s mega hydro project on the Blue Nile reaching full operational milestones — reshaping Nile Basin water diplomacy with Egypt & Sudan.',
        conceptHookHi:
          'ब्लू नील पर इथियोपिया का विशाल बांध — मिस्र व सूडान के साथ जल-कूटनीति का प्रमुख मुद्दा।',
        mustMemorizeTrap:
          'Located on BLUE Nile (Lake Tana outflow), NOT White Nile; Sudan’s Khartoum is where Blue & White Nile merge!',
      },
      {
        slug: 'gulf-of-aqaba-eilat-red-sea-ca',
        conceptHook:
          'Strategic NE Red Sea arm in the news amid Red Sea shipping attacks, Eilat port disruptions & regional transit corridors.',
        conceptHookHi:
          'लाल सागर संकट और इलात बंदरगाह व्यवधान के कारण चर्चा में स्थित रणनीतिक खाड़ी।',
        mustMemorizeTrap:
          '4 Borders: Egypt, Israel, Jordan, Saudi Arabia. Strait of Tiran guards its mouth into the Red Sea!',
      },
      {
        slug: 'muscat-oman-india-cepa-2026-ca',
        conceptHook:
          'Oman’s capital anchoring the landmark India–Oman CEPA & Duqm Port strategic maritime logistics access near the Strait of Hormuz.',
        conceptHookHi:
          'भारत–ओमान CEPA और दुक़्म बंदरगाह रणनीतिक पहुँच का केंद्र।',
        mustMemorizeTrap:
          'Oman is India’s oldest GCC defence partner; Duqm Port overlooks the Arabian Sea (bypassing Hormuz chokepoint!).',
      },
      {
        slug: 'point-nemo-south-pacific-ca',
        conceptHook:
          'Earth’s Oceanic Pole of Inaccessibility (~2,688 km from nearest land in the South Pacific) — designated spacecraft graveyard for the ISS deorbit.',
        conceptHookHi:
          'दक्षिण प्रशांत में पृथ्वी का सबसे दूरस्थ महासागरीय बिंदु — अंतरिक्ष यानों का कब्रिस्तान (ISS डीऑर्बिट)।',
        mustMemorizeTrap:
          'Often closer to astronauts aboard the ISS (~400 km up) than to any human on land! Surrounded by the South Pacific Gyre (low marine biodiversity).',
      },
      {
        slug: 'anak-krakatau-sunda-strait-2026-ca',
        conceptHook:
          'Active volcanic caldera island ("Child of Krakatoa") inside Indonesia’s Sunda Strait between Java and Sumatra.',
        conceptHookHi:
          'जावा और सुमात्रा के बीच सुंडा जलडमरूमध्य में स्थित सक्रिय ज्वालामुखीय द्वीप।',
        mustMemorizeTrap:
          'Strait Match Trap: SUNDA Strait = Java & Sumatra (Anak Krakatau) · MALACCA Strait = Malay Peninsula & Sumatra · LOMBOK Strait = Bali & Lombok (Wallace Line)!',
      },
    ],
  },
];

// ============================================================================
// Additional verified stop narratives (all slugs exist in the 12 seeded packs)
// ============================================================================

function mk(
  slug: string,
  conceptHook: string,
  conceptHookHi: string,
  mustMemorizeTrap: string
): AtlasTourStop {
  return { slug, conceptHook, conceptHookHi, mustMemorizeTrap };
}

const EXTRA_STOPS: AtlasTourStop[] = [
  // ---- Human & Economic: Mineral belts ----
  mk(
    'kudremukh-iron-ore',
    'Western Ghats magnetite iron-ore belt in Chikkamagaluru (Karnataka), exported through New Mangalore Port.',
    'चिकमगलूरु (कर्नाटक) की पश्चिमी घाट की मैग्नेटाइट लौह-अयस्क पेटी — न्यू मंगलौर बंदरगाह से निर्यात।',
    'Magnetite (highest iron content) dominates Karnataka; hematite dominates Odisha–Jharkhand–Chhattisgarh!'
  ),
  mk(
    'singareni-coalfield',
    'Godavari-valley Gondwana coalfield in Telangana — South India’s principal coal source.',
    'तेलंगाना में गोदावरी घाटी का गोंडवाना कोयला क्षेत्र — दक्षिण भारत का प्रमुख कोयला स्रोत।',
    'Gondwana coal = Damodar, Son, Mahanadi & Godavari valleys. Do not confuse with Neyveli (lignite, Tamil Nadu).'
  ),
  mk(
    'neyveli-lignite-field',
    'Tertiary-age lignite (brown coal) reserve in Cuddalore district, Tamil Nadu, worked by NLC India.',
    'तमिलनाडु के कुड्डालोर जिले में टर्शियरी युग का लिग्नाइट (भूरा कोयला) भंडार।',
    'Largest lignite deposit in India; lignite is low-rank (younger, higher moisture) than bituminous Gondwana coal.'
  ),
  mk(
    'khetri-copper-belt',
    'Aravalli copper belt of Jhunjhunu (Rajasthan) — Khetri–Singhana is India’s classic copper mining zone.',
    'झुंझुनूं (राजस्थान) की अरावली ताम्र पेटी — खेतड़ी–सिंघाना।',
    'Copper: Rajasthan (Khetri), MP (Malanjkhand — largest open-cast copper mine) & Jharkhand (Singhbhum).'
  ),
  mk(
    'koraput-panchpatmali-bauxite',
    'Eastern Ghats bauxite plateau at Koraput (Odisha) feeding the NALCO alumina complex at Damanjodi.',
    'कोरापुट (ओडिशा) का पूर्वी घाट बॉक्साइट पठार — NALCO दामनजोड़ी संयंत्र को आपूर्ति।',
    'Odisha is India’s leading bauxite state; bauxite → alumina → aluminium. Panchpatmali is the headline deposit.'
  ),
  mk(
    'kolar-hutti-gold-fields',
    'Karnataka’s historic gold belt: Kolar Gold Fields (closed 2001) and the operating Hutti mine (Raichur).',
    'कर्नाटक की ऐतिहासिक स्वर्ण पेटी — कोलार (2001 में बंद) और हट्टी (रायचूर)।',
    'Karnataka is India’s dominant gold producer; Hutti is the only major primary gold mine still operating.'
  ),

  // ---- Human & Economic: Nuclear plants & oilfields ----
  mk(
    'narora-nuclear-plant',
    'Northernmost Indian nuclear station, on the Ganga bank at Narora (Bulandshahr, Uttar Pradesh).',
    'गंगा तट पर नरोरा (उत्तर प्रदेश) — सबसे उत्तरी परमाणु संयंत्र।',
    'Mnemonic N-R-K-T-K-K-K starts here: Narora (UP) is the first plant when listing N→S.'
  ),
  mk(
    'rawatbhata-nuclear-plant',
    'Rajasthan Atomic Power Station on the Rana Pratap Sagar reservoir of the Chambal (Chittorgarh).',
    'चंबल पर राणा प्रताप सागर के पास राजस्थान परमाणु ऊर्जा केंद्र (चित्तौड़गढ़)।',
    'India’s first CANDU-type PHWR (with Canadian help). River link: Chambal!'
  ),
  mk(
    'kakrapar-nuclear-plant',
    'Gujarat plant on the Tapi River near Surat, with Indian-designed PHWR units.',
    'सूरत के पास तापी नदी पर गुजरात का परमाणु संयंत्र।',
    'River match: Kakrapar = TAPI; Rawatbhata = CHAMBAL; Narora = GANGA; Kaiga = KALI.'
  ),
  mk(
    'kaiga-nuclear-plant',
    'Inland nuclear station on the Kali River in Uttara Kannada, Karnataka (Western Ghats).',
    'उत्तर कन्नड़ (कर्नाटक) में काली नदी पर पश्चिमी घाट का परमाणु संयंत्र।',
    'Only the western-coast plants Tarapur, Kakrapar and Kaiga lie west of the Deccan crest!'
  ),
  mk(
    'kalpakkam-nuclear-plant',
    'Madras Atomic Power Station on Tamil Nadu’s Bay of Bengal coast, home to IGCAR and the PFBR.',
    'तमिलनाडु के बंगाल की खाड़ी तट पर मद्रास परमाणु ऊर्जा केंद्र — IGCAR व PFBR।',
    'Stage-2 of India’s 3-stage programme (fast breeder) is anchored here; Stage-3 = thorium.'
  ),
  mk(
    'digboi-naharkatiya-oilfields',
    'Upper Assam oil belt — Digboi (1889) is among Asia’s oldest producing oilfields; Naharkatiya found in 1953.',
    'ऊपरी असम की तेल पेटी — डिगबोई (1889) एशिया के सबसे पुराने तेल क्षेत्रों में।',
    'Assam = India’s oldest oil-producing state; Digboi refinery is the oldest operating refinery.'
  ),
  mk(
    'bombay-high-offshore',
    'Offshore field in the Arabian Sea ~160 km off Mumbai — historically India’s largest crude producer.',
    'मुंबई से ~160 किमी दूर अरब सागर में स्थित अपतटीय तेल क्षेत्र।',
    'West coast = Bombay High; East coast deep-water gas = KG-D6 (Krishna–Godavari). Do not swap them!'
  ),
  mk(
    'kg-d6-basin',
    'Deep-water natural-gas block in the Krishna–Godavari basin off Andhra Pradesh in the Bay of Bengal.',
    'आंध्र प्रदेश तट पर कृष्णा–गोदावरी बेसिन का गहरे-जल गैस ब्लॉक।',
    'KG Basin = EAST coast (Bay of Bengal); Mumbai High/Cambay = WEST coast.'
  ),

  // ---- Human & Economic: Ports, waterways & PVTGs ----
  mk(
    'jnpt-nhava-sheva-port',
    'Navi Mumbai’s Jawaharlal Nehru Port — India’s largest container port.',
    'नवी मुंबई का जवाहरलाल नेहरू बंदरगाह — भारत का सबसे बड़ा कंटेनर बंदरगाह।',
    'West-coast order N→S: Kandla → Mumbai → JNPT → Mormugao → New Mangalore → Kochi.'
  ),
  mk(
    'mormugao-port',
    'Goa’s Mormugao Port at the Zuari estuary, a classic iron-ore exporting harbour.',
    'गोवा का मोर्मुगाओ बंदरगाह (ज़ुआरी मुहाना) — लौह-अयस्क निर्यात का प्रमुख केंद्र।',
    'Natural harbour on the Zuari; Goa’s only major port.'
  ),
  mk(
    'kochi-port',
    'Kerala’s natural harbour on the Vembanad lagoon with the Vallarpadam container transshipment terminal.',
    'वेम्बनाड झील पर केरल का प्राकृतिक बंदरगाह (वल्लारपदम कंटेनर टर्मिनल)।',
    'Lagoon-type port; Vizhinjam (Thiruvananthapuram) is the newer deep-water transshipment rival.'
  ),
  mk(
    'paradip-port',
    'Odisha’s deep-water east-coast port in the Mahanadi delta, handling coal and iron ore.',
    'महानदी डेल्टा में ओडिशा का गहरे जल वाला पूर्वी तट बंदरगाह।',
    'East coast N→S: Kolkata/Haldia → Paradip → Visakhapatnam → Ennore → Chennai → Tuticorin.'
  ),
  mk(
    'vadhavan-deepwater-port',
    'Planned mega deep-water port at Vadhavan (Palghar, Maharashtra) — slated to become the 13th major port.',
    'वधावन (पालघर, महाराष्ट्र) में प्रस्तावित महा-गहरे जल का बंदरगाह — 13वाँ प्रमुख बंदरगाह।',
    '12 operational major ports + Vadhavan = 13. Maharashtra then hosts three (Mumbai, JNPT, Vadhavan).'
  ),
  mk(
    'national-waterway-2-brahmaputra',
    'NW-2 runs on the Brahmaputra from Sadiya to Dhubri (Assam), ~891 km.',
    'ब्रह्मपुत्र पर सदिया से धुबरी तक राष्ट्रीय जलमार्ग-2 (~891 किमी)।',
    'NW-1 Ganga · NW-2 Brahmaputra · NW-3 West Coast Canal (Kollam–Kottapuram).'
  ),
  mk(
    'andaman-nicobar-pvtgs',
    'Island PVTG cluster: Great Andamanese, Jarawa, Onge, Sentinelese (Andaman) and Shompen (Great Nicobar).',
    'अंडमान–निकोबार के PVTG: ग्रेट अंडमानी, जारवा, ओंगे, सेंटिनलीज़ और शोम्पेन।',
    'Nicobarese are NOT a PVTG; Shompen live in Great Nicobar, the other four in the Andamans.'
  ),
  mk(
    'dongria-kondh-bonda-odisha',
    'Niyamgiri’s Dongria Kondh and Malkangiri’s Bonda — two of Odisha’s many PVTGs.',
    'नियमगिरि के डोंगरिया कोंध और मलकानगिरि के बोंडा — ओडिशा के PVTG।',
    'Odisha has the highest number of PVTGs among Indian states (13).'
  ),

  // ---- Environment: Ramsar & Biosphere ----
  mk(
    'nilgiri-biosphere-reserve',
    'India’s first Biosphere Reserve (1986) at the Western–Eastern Ghats junction across TN, Kerala and Karnataka.',
    'भारत का पहला बायोस्फीयर रिज़र्व (1986) — तमिलनाडु, केरल व कर्नाटक में फैला।',
    'First BR = Nilgiri (1986); Nanda Devi (1988) and Cold Desert are Himalayan BRs.'
  ),
  mk(
    'nanda-devi-biosphere-reserve',
    'Uttarakhand’s high-Himalayan Biosphere Reserve, containing Nanda Devi NP and Valley of Flowers.',
    'उत्तराखंड का हिमालयी बायोस्फीयर रिज़र्व — नंदा देवी NP व फूलों की घाटी।',
    'Nanda Devi + Valley of Flowers form a UNESCO Natural World Heritage Site.'
  ),
  mk(
    'cold-desert-biosphere-hp',
    'Himachal’s Spiti–Pin Valley–Chandratal trans-Himalayan cold desert, snow-leopard country.',
    'हिमाचल का स्पीति–पिन घाटी–चंद्रताल शीत मरुस्थल — हिम तेंदुए का आवास।',
    'Himalayan cold-desert BR: snow leopard & Siberian ibex; do not confuse with Thar (hot desert).'
  ),
  mk(
    'keoladeo-ghana-national-park',
    'Bharatpur (Rajasthan) man-made wetland and bird sanctuary — a Ramsar site and UNESCO World Heritage Site.',
    'भरतपुर (राजस्थान) का मानव-निर्मित आर्द्रभूमि — रामसर व UNESCO स्थल।',
    'Famous winter home of the Siberian Crane; Rajasthan’s only Ramsar-cum-WHS combination.'
  ),
  mk(
    'bhoj-wetland-bhopal',
    'Bhopal’s Upper and Lower Lakes — a Ramsar wetland in Madhya Pradesh.',
    'भोपाल की बड़ी व छोटी झील — मध्य प्रदेश की रामसर आर्द्रभूमि।',
    'Man-made medieval lakes created by the Parmar king Bhoj; both lakes together form the Ramsar site.'
  ),
  mk(
    'ashtamudi-wetland-kerala',
    'Palm-shaped estuarine backwater at Kollam (Kerala), a Ramsar site.',
    'कोल्लम (केरल) का ताड़-आकार का एस्चुअरी बैकवाटर — रामसर स्थल।',
    'Kerala Ramsar trio: Ashtamudi, Sasthamkotta & Vembanad–Kol.'
  ),
  mk(
    'deepor-beel-assam-ramsar',
    'Guwahati’s Brahmaputra-fed freshwater lake — a Ramsar site and Important Bird Area.',
    'गुवाहाटी की ब्रह्मपुत्र-पोषित मीठे पानी की झील — रामसर स्थल।',
    'A former river channel of the Brahmaputra; Assam’s sole Ramsar site in older lists.'
  ),
  mk(
    'surha-tal-up-100th-ramsar',
    'Surha Tal (Ballia, Uttar Pradesh) — tracked in the Atlas as the 100th Indian Ramsar site.',
    'बलिया (उत्तर प्रदेश) का सुरहा ताल — एटलस में 100वीं रामसर साइट के रूप में दर्ज।',
    'Milestone sites in the 2025–26 Ramsar expansion are favourite Prelims “Places in News”.'
  ),
  mk(
    'sauj-jheel-up-103rd-ramsar',
    'Sauj Jheel wetland (Mainpuri, Uttar Pradesh) — tracked in the Atlas as the 103rd Ramsar entry.',
    'मैनपुरी (उत्तर प्रदेश) की सौज झील — एटलस में 103वीं रामसर प्रविष्टि।',
    'Uttar Pradesh now leads India with a long list of Ramsar sites — revise the latest additions!'
  ),

  // ---- Environment: Elephant & Marine reserves ----
  mk(
    'singhbhum-elephant-reserve',
    'Jharkhand’s Singhbhum (Saranda) elephant reserve — India’s first notified elephant reserve under Project Elephant.',
    'झारखंड का सिंहभूम (सारंडा) हाथी रिज़र्व — प्रोजेक्ट एलीफैंट का पहला अधिसूचित रिज़र्व।',
    'Project Elephant launched 1992; Singhbhum was the first reserve notified (2001).'
  ),
  mk(
    'terai-elephant-reserve-up',
    'Uttar Pradesh’s Terai elephant reserve along the Indo-Nepal foothills (Dudhwa–Katarniaghat belt).',
    'भारत–नेपाल तराई में उत्तर प्रदेश का हाथी रिज़र्व।',
    'Terai-arc corridors link Corbett → Dudhwa → Valmiki for tigers and elephants.'
  ),
  mk(
    'agasthyamalai-elephant-reserve',
    'Southern Western Ghats elephant reserve spanning Kerala and Tamil Nadu around Agasthyamalai.',
    'केरल–तमिलनाडु की सीमा पर अगस्त्यमलाई का हाथी रिज़र्व।',
    'Agasthyamalai is also a UNESCO Biosphere Reserve (2016) — a frequent PYQ link.'
  ),
  mk(
    'lemru-elephant-reserve-cg',
    'Chhattisgarh’s Lemru elephant reserve (Korba) — at the centre of human–elephant conflict and coal-mining debates.',
    'छत्तीसगढ़ का लेमरू हाथी रिज़र्व (कोरबा) — मानव–हाथी संघर्ष व कोयला खनन विवाद।',
    'Overlaps the Hasdeo Arand coal-bearing forests — a recurring Environment + Economy question.'
  ),
  mk(
    'gahirmatha-marine-sanctuary',
    'Odisha’s Gahirmatha beach (Kendrapara) — world’s largest mass-nesting (arribada) site of Olive Ridley turtles.',
    'ओडिशा का गहिरमाथा तट — ऑलिव रिडले कछुओं के सामूहिक घोंसले का विश्व का सबसे बड़ा स्थल।',
    'Olive Ridley arribada sites: Gahirmatha, Rushikulya, Devi river mouth (all Odisha).'
  ),
  mk(
    'gulf-of-kutch-marine-np',
    'Gujarat’s Marine National Park in the Gulf of Kutch (Jamnagar) — India’s first marine national park.',
    'कच्छ की खाड़ी (जामनगर) में गुजरात का समुद्री राष्ट्रीय उद्यान — भारत का पहला।',
    'Coral reefs, mangroves and mudflats; India’s first MNP (1982).'
  ),
  mk(
    'mahatma-gandhi-marine-np-wandoor',
    'Wandoor (Andaman) marine national park — a coral-rich reef system in the Andaman Sea.',
    'अंडमान में वंडूर समुद्री राष्ट्रीय उद्यान — प्रवाल भित्तियाँ।',
    'Andaman’s marine NP vs Gujarat’s — remember which ocean each sits on.'
  ),
  mk(
    'gulf-of-mannar-marine-np',
    'Tamil Nadu’s Gulf of Mannar — Asia’s first marine biosphere reserve and home of the dugong (sea cow).',
    'तमिलनाडु की मन्नार की खाड़ी — एशिया का पहला समुद्री बायोस्फीयर रिज़र्व व डुगोंग का घर।',
    'Dugong = India’s only herbivorous marine mammal; Palk Bay Dugong Conservation Reserve (2022) is TN’s new addition.'
  ),

  // ---- History: IVC & prehistoric ----
  mk(
    'bhimbetka-rock-shelters-mp',
    'Raisen (MP) rock shelters with Palaeolithic–Mesolithic paintings — a UNESCO World Heritage Site.',
    'रायसेन (मध्य प्रदेश) के शैलाश्रय — पुरापाषाण–मध्यपाषाण चित्र, UNESCO स्थल।',
    'Largest cluster of prehistoric rock art in India; set in the Vindhyan sandstone foothills.'
  ),
  mk(
    'burzahom-neolithic-kashmir',
    'Neolithic site near Srinagar famed for pit-dwellings and dog burials with their masters.',
    'श्रीनगर के पास नवपाषाण स्थल — गर्त-आवास व मालिक के साथ कुत्तों की कब्र।',
    'Kashmir Neolithic = Burzahom (pit dwellings) & Gufkral; Mehrgarh = earliest farming in NW.'
  ),
  mk(
    'mohenjodaro-ivc-indus',
    'Sindh’s “Mound of the Dead” on the Indus — famous for the Great Bath and grid-planned streets.',
    'सिंध में सिंधु तट पर “मृतकों का टीला” — विशाल स्नानागार व ग्रिड नगर-योजना।',
    'River match: Mohenjodaro = INDUS; Harappa = RAVI; Kalibangan = GHAGGAR; Lothal = BHOGAVA.'
  ),
  mk(
    'rakhigarhi-ivc-haryana',
    'Hisar (Haryana) mega-site on the Ghaggar–Hakra palaeochannel — among the largest Harappan settlements.',
    'हिसार (हरियाणा) का विशाल हड़प्पा स्थल — घग्गर–हकरा पुराप्रवाह पर।',
    'Rakhigarhi is India’s largest IVC site; ancient-DNA studies made it a top “Places in News” staple.'
  ),
  mk(
    'kalibangan-ivc-rajasthan',
    'Hanumangarh (Rajasthan) site on the Ghaggar famed for a ploughed field and fire altars.',
    'हनुमानगढ़ (राजस्थान) का घग्गर तट स्थल — जुता हुआ खेत व अग्निवेदियाँ।',
    'Kalibangan = “black bangles”; earliest evidence of a ploughed field in the IVC.'
  ),

  // ---- History: Mahajanapadas & Ashokan edicts ----
  mk(
    'avanti-ujjain',
    'Malwa’s Mahajanapada with capitals at Ujjain (north) and Mahishmati (south) on the Shipra/Narmada.',
    'मालवा का महाजनपद — उज्जैन (उत्तर) व महिष्मती (दक्षिण) राजधानियाँ।',
    'Avanti was the rival Magadha finally annexed (Shishunaga); Ujjain is the Prime Meridian of ancient Indian astronomy.'
  ),
  mk(
    'gandhara-taxila',
    'North-West Mahajanapada centred on Taxila (Takshashila) — gateway to Central Asia.',
    'उत्तर-पश्चिम का महाजनपद — तक्षशिला; मध्य एशिया का प्रवेश-द्वार।',
    'Gandhara and Kamboja are the two north-western Mahajanapadas; Gandhara school of art blended Greek-Buddhist styles.'
  ),
  mk(
    'girnar-junagadh-rock-edict',
    'Junagadh (Gujarat) boulder holding Ashoka’s 14 Major Rock Edicts and Rudradaman’s Sanskrit inscription.',
    'जूनागढ़ (गुजरात) की चट्टान — अशोक के 14 वृहद शिलालेख व रुद्रदामन का संस्कृत लेख।',
    'Girnar also records the Sudarshana Lake repairs — oldest long Sanskrit inscription (c. 150 CE).'
  ),
  mk(
    'kalsi-ashokan-edict-uttarakhand',
    'Dehradun district rock at the Yamuna–Tons confluence carrying Ashoka’s Major Rock Edicts.',
    'देहरादून में यमुना–टोंस संगम के पास अशोक के शिलालेख।',
    'Northernmost Major Rock Edict site in the Indian plains–Himalaya foothill zone.'
  ),
  mk(
    'sarnath-buddhist-site-up',
    'Deer Park near Varanasi — site of Buddha’s First Sermon and the Ashokan Lion Capital.',
    'वाराणसी के पास मृगदाव — बुद्ध का प्रथम उपदेश व अशोक का सिंह-स्तंभ।',
    'Four Buddhist sites: Lumbini (birth), Bodh Gaya (enlightenment), Sarnath (first sermon), Kushinagar (nirvana).'
  ),

  // ---- History: Caves, temples & UNESCO ----
  mk(
    'barabar-caves-bihar',
    'Oldest surviving rock-cut caves of India (Mauryan, Jehanabad, Bihar) donated by Ashoka to the Ajivikas.',
    'भारत की सबसे पुरानी जीवित शैलकृत गुफाएँ (मौर्यकाल, बिहार) — आजीविकों को दान।',
    'Lomas Rishi cave has the earliest ogee-arch facade; Ajivikas (Makkhali Gosala) — not Buddhists/Jains.'
  ),
  mk(
    'ajanta-caves-maharashtra',
    'Waghora gorge caves near Aurangabad: Buddhist monasteries and paintings, 2nd c. BCE – 6th c. CE.',
    'वाघोरा घाटी की बौद्ध गुफाएँ — भित्तिचित्रों के लिए प्रसिद्ध।',
    'Ajanta = Buddhist only (Jataka paintings); Ellora = Buddhist + Hindu + Jain.'
  ),
  mk(
    'ellora-caves-maharashtra',
    'Charanandri hills caves with 34 Buddhist, Hindu & Jain monuments — Kailasa temple monolith (Rashtrakuta).',
    'चरणाद्री पहाड़ियों की 34 गुफाएँ — बौद्ध, हिंदू व जैन; कैलास मंदिर।',
    'Kailasa (Cave 16) was carved top-down from a single rock under Rashtrakuta Krishna I.'
  ),
  mk(
    'pattadakal-aihole-badami-chalukya',
    'Malaprabha valley (Karnataka) cradle of Chalukyan temple architecture; Pattadakal is a UNESCO site.',
    'मालप्रभा घाटी (कर्नाटक) — चालुक्य मंदिर वास्तुकला का उद्गम; पट्टदकल UNESCO स्थल।',
    'Pattadakal mixes Nagara (north) and Dravida (south) styles; Aihole = “cradle of Indian temple architecture”.'
  ),
  mk(
    'mahabalipuram-pallava-unesco',
    'Pallava coastal monuments on the Coromandel coast: Shore Temple and Pancha Rathas.',
    'कोरोमंडल तट पर पल्लव स्मारक — तट मंदिर व पंच रथ।',
    'Pallava (Narasimhavarman I “Mamalla”) — monolithic rathas and rock-cut cave temples.'
  ),
  mk(
    'brihadeeswarar-thanjavur-chola',
    'Rajaraja I’s Great Living Chola Temple (c. 1010 CE) in the Kaveri delta at Thanjavur.',
    'कावेरी डेल्टा में राजराज प्रथम का बृहदीश्वर मंदिर (लगभग 1010 ई.)।',
    'Great Living Chola Temples = Thanjavur, Gangaikonda Cholapuram & Darasuram (UNESCO).'
  ),
  mk(
    'konark-sun-temple-odisha',
    'Odisha’s 13th-century chariot-shaped Sun Temple built by the Eastern Ganga king Narasimhadeva I.',
    'ओडिशा का रथाकार सूर्य मंदिर — पूर्वी गंग शासक नरसिंहदेव प्रथम।',
    'Konark = “Black Pagoda” (Kalinga style, Odisha); Modhera Sun Temple is in Gujarat (Solanki).'
  ),
  mk(
    'khajuraho-temples-mp',
    'Chandela temple complex in Chhatarpur (MP) — Nagara style and famed sculpture.',
    'छतरपुर (म.प्र.) में चंदेल मंदिर समूह — नागर शैली।',
    'Built by the Chandelas (950–1050 CE); Kandariya Mahadeva is the grandest temple.'
  ),

  // ---- History: Bhakti–Sufi & revolts ----
  mk(
    'ajmer-sharif-chishti',
    'Rajasthan’s dargah of Khwaja Moinuddin Chishti — the pre-eminent Chishti Sufi shrine in India.',
    'राजस्थान में ख़्वाजा मोइनुद्दीन चिश्ती की दरगाह — चिश्ती सिलसिले का प्रमुख केंद्र।',
    'Chishti shrines: Ajmer (Moinuddin), Delhi (Nizamuddin Auliya) & Gulbarga (Gisudaraz).'
  ),
  mk(
    'pandharpur-varkari',
    'Maharashtra’s Vitthal temple town on the Bhima — destination of the Varkari pilgrimage.',
    'भीमा तट पर विट्ठल मंदिर नगर — वारकरी संप्रदाय की तीर्थयात्रा।',
    'Varkari saints: Dnyaneshwar, Namdev, Eknath and Tukaram; Vitthal = form of Vishnu.'
  ),
  mk(
    'majuli-satras-sankardeva',
    'Assam’s Majuli river island on the Brahmaputra — seat of Sankardeva’s neo-Vaishnavite satras.',
    'ब्रह्मपुत्र का माजुली द्वीप — शंकरदेव के नव-वैष्णव सत्र।',
    'Majuli is the world’s largest river island; Sankardeva’s Ekasarana dharma uses Borgeet and Sattriya dance.'
  ),
  mk(
    'santhal-hul-damin-i-koh',
    'Rajmahal hills (Jharkhand) — Santhal Hul of 1855–56 led by Sidhu and Kanhu.',
    'राजमहल पहाड़ियाँ (झारखंड) — 1855–56 का संथाल हूल (सिद्धू–कान्हू)।',
    'Led to the creation of the Santhal Parganas district; area known as Damin-i-Koh.'
  ),
  mk(
    'munda-ulgulan-ulihatu',
    'Ulihatu (Ranchi) — Birsa Munda’s birthplace; Ulgulan (“Great Tumult”) of 1899–1900.',
    'उलिहातू (रांची) — बिरसा मुंडा का जन्मस्थान; 1899–1900 का उलगुलान।',
    'Chotanagpur Tenancy Act 1908 followed the Munda movement; Birsa’s followers = Birsaites.'
  ),
  mk(
    'indigo-revolt-nadia-bengal',
    'Nadia (Bengal) epicentre of the 1859–60 Indigo Revolt against forced indigo cultivation.',
    'नदिया (बंगाल) — 1859–60 का नील विद्रोह।',
    'Led by Digambar & Bishnu Biswas; Dinabandhu Mitra wrote Nil Darpan; ≠ Champaran Satyagraha (Bihar, 1917).'
  ),
  mk(
    'moplah-malabar-rebellion-1921',
    'Malabar (Kerala) rebellion of 1921 linked to Khilafat and agrarian grievances.',
    'मालाबार (केरल) का 1921 का मोपला विद्रोह।',
    'Malabar = Moplah (1921); Awadh = Eka movement; Bengal = Tebhaga.'
  ),
  mk(
    'meerut-1857-outbreak',
    'Meerut cantonment — where the sepoys revolted on 10 May 1857 and marched to Delhi.',
    'मेरठ छावनी — 10 मई 1857 को सिपाहियों का विद्रोह।',
    'Revolt began at Meerut (10 May 1857) → Delhi (Bahadur Shah Zafar proclaimed leader).'
  ),
  mk(
    'jhansi-1857-laxmibai',
    'Jhansi (Bundelkhand) — Rani Lakshmibai’s stronghold, linked to the Doctrine of Lapse.',
    'झाँसी (बुंदेलखंड) — रानी लक्ष्मीबाई का गढ़।',
    'Jhansi, Kanpur (Nana Sahib), Lucknow (Begum Hazrat Mahal), Arrah (Kunwar Singh) = key 1857 centres.'
  ),

  // ---- World: peaks ----
  mk(
    'mount-kilimanjaro-tanzania',
    'Africa’s highest peak (5,895 m) — a dormant stratovolcano in Tanzania.',
    'अफ़्रीका की सबसे ऊँची चोटी (5,895 मी) — तंज़ानिया का सुप्त ज्वालामुखी।',
    'Kilimanjaro is volcanic, isolated and in Tanzania — Mount Kenya is the second-highest in Africa.'
  ),
  mk(
    'mount-everest-peak-himalaya',
    'World’s highest peak (8,849 m) on the Nepal–China (Tibet) border.',
    'विश्व की सबसे ऊँची चोटी (8,849 मी) — नेपाल–चीन सीमा।',
    'Highest mountain in the world above sea level; Mauna Kea is tallest base-to-peak.'
  ),
  mk(
    'mount-aconcagua-peak-andes',
    'Highest peak of the Americas and the Southern Hemisphere (6,961 m), in Argentina’s Andes.',
    'अमेरिका व दक्षिणी गोलार्ध की सबसे ऊँची चोटी (6,961 मी) — अर्जेंटीना।',
    'Highest peak outside Asia; Denali is the highest in North America.'
  ),

  // ---- In News: India ----
  mk(
    'galwan-valley-ladakh-lac-ca',
    'Galwan–Shyok confluence in eastern Ladakh — site of the June 2020 clash on the LAC.',
    'पूर्वी लद्दाख में गलवान–श्योक संगम — जून 2020 की झड़प का स्थल।',
    'Galwan flows from Aksai Chin to join the Shyok River, near the Darbuk–Shyok–DBO road.'
  ),
  mk(
    'depsang-plains-demchok-ladakh-ca',
    'High-altitude Depsang plains and Demchok (Indus) — friction points resolved by the 2024 patrolling arrangement.',
    'देपसांग मैदान व देमचोक (सिंधु) — 2024 के गश्त समझौते का क्षेत्र।',
    'Depsang lies near Daulat Beg Oldi (north of Karakoram Pass); Demchok is on the Indus.'
  ),
  mk(
    'doklam-plateau-trijunction-ca',
    'India–Bhutan–China tri-junction plateau near Sikkim’s Chumbi Valley (2017 standoff).',
    'भारत–भूटान–चीन त्रि-संगम पठार (2017 गतिरोध)।',
    'Doklam is Bhutan-claimed territory; Siliguri (Chicken’s Neck) corridor is the strategic worry.'
  ),
  mk(
    'great-nicobar-transshipment-port-news',
    'Galathea Bay (Great Nicobar) — planned transshipment port near the Malacca Strait approach.',
    'ग्रेट निकोबार की गैलाथिया खाड़ी — प्रस्तावित ट्रांसशिपमेंट बंदरगाह।',
    'Located close to the Six Degree Channel; Shompen and leatherback turtles raise ecological concerns.'
  ),
  mk(
    'katchatheevu-island-palk-strait-ca',
    'Uninhabited island in the Palk Strait between Rameswaram and Sri Lanka, ceded in 1974.',
    'पाक जलडमरूमध्य में रामेश्वरम व श्रीलंका के बीच निर्जन द्वीप (1974 समझौता)।',
    'Palk Strait separates TN from Sri Lanka; Palk Bay is to its north, Gulf of Mannar to the south.'
  ),

  // ---- In News: World ----
  mk(
    'krasheninnikov-volcano-kamchatka-ca',
    'Kamchatka volcano that erupted in 2025 after ~600 years of silence — a Pacific Ring of Fire flashpoint.',
    'कमचटका का ज्वालामुखी जो 2025 में लगभग 600 वर्षों बाद फटा।',
    'Kamchatka sits on the Pacific Ring of Fire; the Kuril–Kamchatka trench is the subduction zone.'
  ),
  mk(
    'flores-sea-indonesia-seismic-2026-ca',
    'Seismically active Flores Sea–Banda arc region of Indonesia on the Ring of Fire.',
    'इंडोनेशिया का फ्लोरेस सागर–बांदा चाप — रिंग ऑफ़ फ़ायर क्षेत्र।',
    'Indonesia has the most active volcanoes of any country; Lombok Strait marks the Wallace Line.'
  ),
];

const STOP_POOL = new Map<string, AtlasTourStop>();
for (const t of LEGACY_TOURS) {
  for (const st of t.stops) {
    if (!STOP_POOL.has(st.slug)) STOP_POOL.set(st.slug, st);
  }
}
for (const st of EXTRA_STOPS) {
  STOP_POOL.set(st.slug, st);
}

function stopsOf(slugs: string[]): AtlasTourStop[] {
  const out: AtlasTourStop[] = [];
  for (const slug of slugs) {
    const st = STOP_POOL.get(slug);
    if (st) out.push(st);
  }
  return out;
}

function fromLegacy(
  id: string,
  pillar: AtlasTourPillar,
  overrides: Partial<AtlasStoryTour> = {}
): AtlasStoryTour {
  const base = LEGACY_TOURS.find((t) => t.id === id);
  if (!base) {
    throw new Error(`Unknown legacy Atlas tour: ${id}`);
  }
  return { ...base, pillar, ...overrides };
}

/**
 * 18 Curated Multi-Subject UPSC Prelims Story Tours across all 6 pillars
 * (India Geo 4 · Human & Econ 3 · Environment 3 · History 4 · World 2 · In News 2).
 * Free teasers: Indus & Panch-Nad, Indus Valley & Prehistoric Sites, West Asia Traps.
 * Everything else is Pro (Super Admin / Pro profiles unlock all 18).
 */
export const ATLAS_STORY_TOURS: AtlasStoryTour[] = [
  // ---------------------------- INDIA GEO (4) ----------------------------
  fromLegacy('indus-panch-nad', 'india_geo'),
  fromLegacy('ganga-yamuna-chambal', 'india_geo'),
  fromLegacy('brahmaputra-teesta-barak', 'india_geo'),
  fromLegacy('peninsular-rivers-west-east', 'india_geo', {
    title: 'Peninsular Rivers & Rift Valleys',
    titleHi: 'प्रायद्वीपीय नदियाँ व भ्रंश घाटियाँ',
  }),
  {
    id: 'himalayas-peninsular-hills-ns',
    pillar: 'india_geo',
    title: 'Himalayas & Peninsular Hills (N→S)',
    titleHi: 'हिमालय व प्रायद्वीपीय पहाड़ियाँ (उत्तर→दक्षिण)',
    subtitle:
      'Karakoram/K2 → Zoji La → Nanda Devi → Nathu La → Aravalli → Satpura → Ajanta → Nilgiri → Anamudi',
    group: 'india',
    region: 'india',
    targetTab: 'india_geo',
    requiredLayers: ['mountains_passes'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Spatial N→S',
    stops: stopsOf([
      'karakoram-range-trans-himalaya',
      'k2-godwin-austen-peak',
      'zoji-la-pass',
      'nanda-devi-peak-uttarakhand',
      'nathu-la-jelep-la',
      'aravalli-range-ridge',
      'satpura-range-block',
      'ajanta-range-maharashtra',
      'nilgiri-hills-doda-betta',
      'anaimalai-hills-anamudi',
    ]),
  },

  // ------------------------- HUMAN & ECONOMIC (3) -------------------------
  {
    id: 'mineral-belts-industrial-spine',
    pillar: 'human_economic',
    title: 'India’s Mineral Belts & Industrial Spine',
    titleHi: 'भारत की खनिज पेटियाँ व औद्योगिक रीढ़',
    subtitle:
      'Singhbhum/Bailadila/Kudremukh iron → Jharia/Singareni coal → Neyveli lignite → Khetri copper → Koraput bauxite → Kolar gold',
    group: 'india',
    region: 'india',
    targetTab: 'human_econ',
    requiredLayers: ['minerals_belts'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Mineral Map',
    stops: stopsOf([
      'singhbhum-noamundi-iron',
      'bailadila-iron-ore',
      'kudremukh-iron-ore',
      'jharia-coalfield',
      'singareni-coalfield',
      'neyveli-lignite-field',
      'khetri-copper-belt',
      'koraput-panchpatmali-bauxite',
      'kolar-hutti-gold-fields',
      'jaduguda-uranium-mine',
    ]),
  },
  {
    id: 'nuclear-plants-oilfields',
    pillar: 'human_economic',
    title: 'All 7 Nuclear Plants & Oilfields',
    titleHi: 'सभी 7 परमाणु संयंत्र व तेल क्षेत्र',
    subtitle:
      'Narora → Rawatbhata → Kakrapar → Tarapur → Kaiga → Kalpakkam → Kudankulam · Digboi → Bombay High → KG-D6',
    group: 'india',
    region: 'india',
    targetTab: 'human_econ',
    requiredLayers: ['energy_nuclear_oil'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Energy N→S',
    stops: stopsOf([
      'narora-nuclear-plant',
      'rawatbhata-nuclear-plant',
      'kakrapar-nuclear-plant',
      'tarapur-nuclear-plant',
      'kaiga-nuclear-plant',
      'kalpakkam-nuclear-plant',
      'kudankulam-nuclear-plant',
      'digboi-naharkatiya-oilfields',
      'bombay-high-offshore',
      'kg-d6-basin',
    ]),
  },
  {
    id: 'ports-waterways-pvtgs',
    pillar: 'human_economic',
    title: '13 Major Ports, National Waterways & PVTGs',
    titleHi: '13 प्रमुख बंदरगाह, राष्ट्रीय जलमार्ग व PVTG',
    subtitle:
      'West: Kandla → Mumbai → JNPT → Mormugao → New Mangalore → Kochi · East: Kolkata → Paradip → Vizag → Ennore → Chennai → Tuticorin · Vadhavan (13th)',
    group: 'india',
    region: 'india',
    targetTab: 'human_econ',
    requiredLayers: ['ports_waterways', 'tribes_demographics'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Ports + PVTG',
    stops: stopsOf([
      'deendayal-kandla-port',
      'jnpt-nhava-sheva-port',
      'mormugao-port',
      'kochi-port',
      'visakhapatnam-port',
      'paradip-port',
      'vadhavan-deepwater-port',
      'national-waterway-1-ganga',
      'national-waterway-2-brahmaputra',
      'andaman-nicobar-pvtgs',
      'dongria-kondh-bonda-odisha',
    ]),
  },

  // ---------------------------- ENVIRONMENT (3) ----------------------------
  fromLegacy('tiger-reserves-passing-rivers', 'environment', {
    title: 'India’s 58 Tiger Reserves & Passing Rivers',
    titleHi: 'भारत के 58 टाइगर रिज़र्व व गुजरने वाली नदियाँ',
  }),
  {
    id: 'ramsar-biosphere-reserves',
    pillar: 'environment',
    title: '2025–26 Ramsar Wetlands (up to 103rd) & Biosphere Reserves',
    titleHi: '2025–26 रामसर आर्द्रभूमियाँ (103वीं तक) व बायोस्फीयर रिज़र्व',
    subtitle:
      'Nilgiri (1st BR) → Nanda Devi → Cold Desert → Keoladeo → Bhoj → Ashtamudi → Deepor Beel → Surha Tal → Sauj Jheel',
    group: 'india',
    region: 'india',
    targetTab: 'environment',
    requiredLayers: ['ramsar_biosphere'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Ramsar 2025–26',
    stops: stopsOf([
      'nilgiri-biosphere-reserve',
      'nanda-devi-biosphere-reserve',
      'cold-desert-biosphere-hp',
      'keoladeo-ghana-national-park',
      'bhoj-wetland-bhopal',
      'ashtamudi-wetland-kerala',
      'deepor-beel-assam-ramsar',
      'surha-tal-up-100th-ramsar',
      'sauj-jheel-up-103rd-ramsar',
    ]),
  },
  {
    id: 'elephant-marine-sanctuaries',
    pillar: 'environment',
    title: 'Elephant & Marine Sanctuaries (Olive Ridley & Dugong)',
    titleHi: 'हाथी व समुद्री अभयारण्य (ऑलिव रिडले व डुगोंग)',
    subtitle:
      'Singhbhum → Terai → Agasthyamalai → Lemru · Gahirmatha → Gulf of Kutch → Wandoor → Gulf of Mannar',
    group: 'india',
    region: 'india',
    targetTab: 'environment',
    requiredLayers: ['elephant_marine_reserves'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Species Link',
    stops: stopsOf([
      'singhbhum-elephant-reserve',
      'terai-elephant-reserve-up',
      'agasthyamalai-elephant-reserve',
      'lemru-elephant-reserve-cg',
      'gahirmatha-marine-sanctuary',
      'gulf-of-kutch-marine-np',
      'mahatma-gandhi-marine-np-wandoor',
      'gulf-of-mannar-marine-np',
    ]),
  },

  // -------------------------- HISTORY & CULTURE (4) --------------------------
  {
    id: 'ivc-prehistoric-sites',
    pillar: 'history_culture',
    title: 'Indus Valley & Prehistoric Sites',
    titleHi: 'सिंधु घाटी व प्रागैतिहासिक स्थल',
    subtitle:
      'Bhimbetka → Mehrgarh → Burzahom → Harappa → Mohenjodaro → Rakhigarhi → Kalibangan → Dholavira → Lothal',
    group: 'india',
    region: 'india',
    targetTab: 'history',
    requiredLayers: ['ivc_prehistoric'],
    isFree: true,
    estimatedMinutes: 4,
    badge: 'FREE · History PYQs',
    stops: stopsOf([
      'bhimbetka-rock-shelters-mp',
      'mehrgarh-neolithic-balochistan',
      'burzahom-neolithic-kashmir',
      'harappa-ivc-ravi',
      'mohenjodaro-ivc-indus',
      'rakhigarhi-ivc-haryana',
      'kalibangan-ivc-rajasthan',
      'dholavira-ivc-gujarat',
      'lothal-ivc-gujarat',
    ]),
  },
  {
    id: 'mahajanapadas-ashokan-edicts',
    pillar: 'history_culture',
    title: '16 Mahajanapadas & Ashokan Edicts',
    titleHi: '16 महाजनपद व अशोक के अभिलेख',
    subtitle:
      'Magadha → Avanti → Gandhara → Assaka → Maski → Girnar → Kalsi → Dhauli → Sarnath → Sanchi',
    group: 'india',
    region: 'india',
    targetTab: 'history',
    requiredLayers: ['mahajanapadas_capitals', 'ashokan_buddhist_jain'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'History PYQs',
    stops: stopsOf([
      'magadha-rajagriha',
      'avanti-ujjain',
      'gandhara-taxila',
      'assaka-asmaka-potana',
      'maski-ashokan-edict-karnataka',
      'girnar-junagadh-rock-edict',
      'kalsi-ashokan-edict-uttarakhand',
      'dhauli-ashokan-edict-odisha',
      'sarnath-buddhist-site-up',
      'sanchi-stupa-mp',
    ]),
  },
  {
    id: 'caves-temples-unesco-heritage',
    pillar: 'history_culture',
    title: 'Caves, Temples & UNESCO Heritage',
    titleHi: 'गुफाएँ, मंदिर व UNESCO धरोहर',
    subtitle:
      'Barabar → Ajanta → Ellora → Pattadakal → Mahabalipuram → Thanjavur → Konark → Khajuraho → Hampi',
    group: 'india',
    region: 'india',
    targetTab: 'history',
    requiredLayers: ['ashokan_buddhist_jain', 'temples_unesco'],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Art & Culture',
    stops: stopsOf([
      'barabar-caves-bihar',
      'ajanta-caves-maharashtra',
      'ellora-caves-maharashtra',
      'pattadakal-aihole-badami-chalukya',
      'mahabalipuram-pallava-unesco',
      'brihadeeswarar-thanjavur-chola',
      'konark-sun-temple-odisha',
      'khajuraho-temples-mp',
      'hampi-vijayanagara-unesco',
    ]),
  },
  {
    id: 'bhakti-sufi-revolts-1857',
    pillar: 'history_culture',
    title: 'Bhakti–Sufi & Tribal/Peasant/1857 Revolts',
    titleHi: 'भक्ति–सूफ़ी व जनजातीय/किसान/1857 विद्रोह',
    subtitle:
      'Ajmer → Pandharpur → Majuli → Santhal Hul → Munda Ulgulan → Indigo → Moplah → Meerut → Jhansi',
    group: 'india',
    region: 'india',
    targetTab: 'history',
    requiredLayers: [
      'bhakti_sufi_medieval',
      'tribal_peasant_revolts',
      'modern_history',
    ],
    isFree: false,
    estimatedMinutes: 4,
    badge: 'Medieval + Modern',
    stops: stopsOf([
      'ajmer-sharif-chishti',
      'pandharpur-varkari',
      'majuli-satras-sankardeva',
      'santhal-hul-damin-i-koh',
      'munda-ulgulan-ulihatu',
      'indigo-revolt-nadia-bengal',
      'moplah-malabar-rebellion-1921',
      'meerut-1857-outbreak',
      'jhansi-1857-laxmibai',
    ]),
  },

  // ------------------------------ WORLD ATLAS (2) ------------------------------
  fromLegacy('west-asia-red-sea-traps', 'world', {
    title: 'West Asia, Red Sea & Bordering Traps',
    titleHi: 'पश्चिम एशिया, लाल सागर व सीमावर्ती ट्रैप',
  }),
  {
    id: 'africa-rift-currents-world-peaks',
    pillar: 'world',
    title: 'Africa Rift Lakes, Ocean Currents & World Peaks',
    titleHi: 'अफ़्रीका रिफ्ट झीलें, महासागरीय धाराएँ व विश्व शिखर',
    subtitle:
      'Turkana → Victoria → Tanganyika → Malawi → Congo → Gulf Stream → Benguela → Humboldt → Kilimanjaro → Everest → Aconcagua',
    group: 'world',
    region: 'world',
    targetTab: 'world',
    requiredLayers: [
      'world_rivers_lakes',
      'ocean_currents_winds',
      'world_mountains_plateaus',
    ],
    isFree: false,
    estimatedMinutes: 5,
    badge: 'World PYQs',
    stops: stopsOf([
      'lake-turkana-kenya',
      'lake-victoria-africa',
      'lake-tanganyika-rift',
      'lake-malawi-nyasa-rift',
      'congo-zaire-river',
      'gulf-stream-current',
      'benguela-current',
      'humboldt-peru-current',
      'mount-kilimanjaro-tanzania',
      'mount-everest-peak-himalaya',
      'mount-aconcagua-peak-andes',
    ]),
  },

  // ------------------------------ IN NEWS 2025–26 (2) ------------------------------
  {
    id: 'india-places-in-news-2025-26',
    pillar: 'in_news',
    title: 'India Places in News 2025–26',
    titleHi: 'चर्चा में भारत के स्थान 2025–26',
    subtitle:
      'Sarnath 45th UNESCO → Maratha Forts 44th → Vizhinjam → Madhav TR → Galwan → Depsang → Doklam → Great Nicobar → Katchatheevu',
    group: 'india',
    region: 'india',
    targetTab: 'news',
    requiredLayers: ['places_in_news_india'],
    isFree: false,
    estimatedMinutes: 4,
    badge: '2025–26 CA',
    stops: stopsOf([
      'sarnath-45th-unesco-2026-ca',
      'maratha-military-landscapes-44th-unesco-ca',
      'vizhinjam-international-seaport-kerala-ca',
      'madhav-tiger-reserve-58th-news',
      'galwan-valley-ladakh-lac-ca',
      'depsang-plains-demchok-ladakh-ca',
      'doklam-plateau-trijunction-ca',
      'great-nicobar-transshipment-port-news',
      'katchatheevu-island-palk-strait-ca',
    ]),
  },
  {
    id: 'world-places-in-news-2025-26',
    pillar: 'in_news',
    title: 'World Places in News 2025–26',
    titleHi: 'चर्चा में विश्व के स्थान 2025–26',
    subtitle:
      'GERD → Gulf of Aqaba → Muscat CEPA → Point Nemo → Anak Krakatau → Krasheninnikov → Flores Sea (Ring of Fire)',
    group: 'world',
    region: 'world',
    targetTab: 'news',
    requiredLayers: ['places_in_news_world'],
    isFree: false,
    estimatedMinutes: 4,
    badge: '2025–26 CA',
    stops: stopsOf([
      'gerd-blue-nile-ethiopia',
      'gulf-of-aqaba-eilat-red-sea-ca',
      'muscat-oman-india-cepa-2026-ca',
      'point-nemo-south-pacific-ca',
      'anak-krakatau-sunda-strait-2026-ca',
      'krasheninnikov-volcano-kamchatka-ca',
      'flores-sea-indonesia-seismic-2026-ca',
    ]),
  },
];

export function resolveTourStops(
  tour: AtlasStoryTour,
  allLocations: MapLocationWithQuestions[]
): ResolvedAtlasTourStop[] {
  const bySlug = new Map<string, MapLocationWithQuestions>();
  for (const loc of allLocations) {
    bySlug.set(loc.slug, loc);
  }
  const resolved: ResolvedAtlasTourStop[] = [];
  for (const stop of tour.stops) {
    const loc = bySlug.get(stop.slug);
    if (loc) {
      resolved.push({ stop, location: loc });
    }
  }
  return resolved;
}
