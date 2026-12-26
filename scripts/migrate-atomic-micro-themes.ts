import fs from 'node:fs';
import path from 'node:path';
import { createSeedAdminClient } from './_env';

interface MicroThemeRow {
  id: string;
  theme_id: string;
  slug: string;
  name: string;
  short_note: string | null;
}

interface QuestionRow {
  id: string;
  slug: string | null;
  theme_id: string | null;
  micro_theme_id: string | null;
  topic: string | null;
  concept_cluster: string | null;
  question_text: string | null;
  explanation: string | null;
}

const EXTRA_KEYWORDS: Record<string, string[]> = {
  // Polity
  'preamble': ['preamble', 'socialist', 'secular', 'sovereign', 'berubari'],
  'fundamental-rights': ['fundamental right', 'article 14', 'article 15', 'article 16', 'article 17', 'article 19', 'article 25', 'article 300a', 'right to property', 'citizens only'],
  'article-21': ['article 21', 'due process', 'procedure established', 'privacy', 'puttaswamy', 'maneka gandhi', 'personal liberty'],
  'constitutional-writs': ['writ', 'mandamus', 'certiorari', 'prohibition', 'quo warranto', 'habeas corpus', 'article 32', 'article 226'],
  'basic-structure-doctrine': ['basic structure', 'kesavananda', 'minerva mills', 'coelho', 'ninth schedule'],
  'constitutional-amendments': ['article 368', 'amendment', 'ratification', 'special majority', '42nd', '44th', 'first amendment'],
  'dpsp': ['dpsp', 'directive principle', 'article 39', 'article 40', 'article 44', 'uniform civil', 'gandhian'],
  'fundamental-duties': ['fundamental dut', '51a', 'swaran singh'],
  'citizenship': ['citizenship', 'oci', 'nri', 'article 5', 'article 11'],
  'money-bills': ['money bill', 'article 110', 'speaker certif'],
  'financial-bills': ['financial bill', 'finance bill', 'article 117'],
  'parliamentary-motions': ['no-confidence', 'censure', 'adjournment motion', 'cut motion', 'calling attention'],
  'lapsing-of-bills': ['lapse', 'lapsing', 'dissolution', 'prorogation'],
  'anti-defection-law': ['anti-defection', 'tenth schedule', '10th schedule', 'kihoto', 'defection', 'whip'],
  'speaker-of-lok-sabha': ['speaker', 'deputy speaker', 'pro tem', 'casting vote'],
  'chairman-of-rajya-sabha': ['chairman of rajya sabha', 'vice president', 'ex-officio chairman'],
  'parliamentary-committees': ['estimates committee', 'public accounts', 'pac', 'standing committee', 'public undertakings'],
  'parliamentary-privileges': ['privilege', 'article 105', 'article 194'],
  'president-of-india': ['president', 'electoral college', 'impeachment', 'article 72', 'veto'],
  'governor-of-state': ['governor', 'article 200', 'article 161', 'article 163'],
  'ordinance-making-power': ['ordinance', 'article 123', 'article 213'],
  'council-of-ministers': ['council of ministers', 'article 75', '91st amendment', '15%', 'collective responsibility'],
  'cabinet-system': ['cabinet', 'article 352', 'cabinet committee'],
  'emergency-provisions': ['emergency', 'article 352', 'article 356', 'article 360', 'president rule'],
  'supreme-court': ['supreme court', 'collegium', 'article 131', 'article 143', 'article 142', 'judge removal'],
  'high-courts': ['high court', 'article 227'],
  'tribunals': ['tribunal', '323a', '323b', 'cat'],
  'judicial-review': ['judicial review', 'judicial activism', 'pil', 'article 13'],
  'centre-state-relations': ['seventh schedule', 'concurrent list', 'state list', 'residuary', 'inter-state council', 'article 249', 'federal'],
  'fifth-schedule': ['fifth schedule', '5th schedule', 'scheduled area', 'pesa', 'tribes advisory'],
  'sixth-schedule': ['sixth schedule', '6th schedule', 'autonomous district', 'meghalaya', 'mizoram', 'tripura', 'assam'],
  'finance-commission': ['finance commission', 'article 280', 'devolution'],
  'election-commission': ['election commission', 'article 324', 'model code', 'evm', 'vvpat'],
  'cag-of-india': ['cag', 'comptroller', 'auditor general', 'article 148'],
  'upsc': ['upsc', 'union public service', 'article 315'],
  'state-psc': ['state public service', 'spsc', 'joint public service'],
  'statutory-bodies': ['nhrc', 'lokpal', 'cvc', 'niti aayog', 'statutory', 'cbi', 'cic'],
  'panchayati-raj': ['panchayat', '73rd', 'gram sabha', '11th schedule'],
  'urban-local-bodies': ['municipality', '74th', '12th schedule', 'urban local'],

  // Economy
  'rbi-functions': ['reserve bank', 'rbi act', 'lender of last resort', 'banker to government'],
  'monetary-policy-committee': ['mpc', 'monetary policy committee', 'inflation target'],
  'monetary-policy-tools': ['repo', 'reverse repo', 'crr', 'slr', 'omo', 'open market', 'msf', 'sdf', 'bank rate'],
  'money-supply': ['money multiplier', 'm0', 'm1', 'm3', 'broad money', 'reserve money', 'high powered'],
  'banking-structure': ['scheduled commercial', 'regional rural bank', 'rrb', 'payments bank', 'small finance bank', 'priority sector'],
  'nbfc': ['nbfc', 'non-banking'],
  'non-performing-assets': ['npa', 'non-performing', 'bad bank', 'narcl', 'pca'],
  'insolvency-bankruptcy-code': ['insolvency', 'ibc', 'nclt', 'ibbi', 'bankruptcy'],
  'basel-norms': ['basel', 'capital adequacy', 'crar', 'tier-1', 'lcr'],
  'digital-payments': ['upi', 'npci', 'rupay', 'aeps', 'imps', 'tokenisation'],
  'cbdc-e-rupee': ['cbdc', 'e-rupee', 'central bank digital'],
  'union-budget-accounts': ['capital receipt', 'revenue expenditure', 'capital expenditure', 'disinvestment', 'budget'],
  'fiscal-deficits': ['fiscal deficit', 'primary deficit', 'revenue deficit', 'monetization'],
  'frbm-act': ['frbm', 'escape clause', 'fiscal responsibility'],
  'direct-taxation': ['income tax', 'corporate tax', 'cess', 'surcharge', 'capital gains', 'direct tax'],
  'gst': ['gst', 'goods and services tax', 'gst council'],
  'inflation': ['inflation', 'cpi', 'wpi', 'stagflation', 'deflation', 'gdp deflator'],
  'gdp-national-income': ['gdp', 'gnp', 'national income', 'gva'],
  'economic-growth-indicators': ['icor', 'phillips curve', 'laffer', 'gini', 'lorenz'],
  'balance-of-payments': ['balance of payments', 'bop', 'current account', 'capital account', 'remittance', 'convertibility'],
  'forex-reserves': ['forex', 'foreign exchange reserve', 'fca', 'reserve tranche'],
  'exchange-rate': ['exchange rate', 'neer', 'reer', 'depreciation', 'devaluation'],
  'fdi': ['fdi', 'foreign direct investment', 'greenfield'],
  'fpi': ['fpi', 'fii', 'portfolio investment', 'p-note', 'hot money', 'ecb'],
  'imf': ['imf', 'international monetary', 'sdr'],
  'world-bank': ['world bank', 'ibrd', 'ida', 'ifc', 'miga', 'icsid'],
  'wto': ['wto', 'amber box', 'green box', 'peace clause', 'trips', 'anti-dumping'],
  'trade-agreements': ['fta', 'cepa', 'ceca', 'customs union', 'rules of origin'],
  'money-market': ['treasury bill', 't-bill', 'call money', 'commercial paper', 'certificate of deposit', 'money market'],
  'government-securities': ['g-sec', 'government securit', 'sdl', 'bond yield', 'retail direct'],
  'bonds-market': ['masala bond', 'sovereign gold', 'inflation-indexed', 'zero coupon', 'municipal bond'],
  'sebi-stock-market': ['sebi', 'ipo', 'reit', 'invit', 'stock market', 'venture capital'],
  'minimum-support-price': ['msp', 'minimum support price', 'cacp', 'frp'],
  'public-distribution-system': ['pds', 'nfsa', 'fci', 'buffer stock', 'ration'],
  'agricultural-subsidies': ['fertiliser subsidy', 'urea', 'nutrient-based', 'pm-kisan'],
  'agricultural-credit': ['nabard', 'kisan credit', 'kcc', 'ridf'],
  'agricultural-marketing': ['apmc', 'e-nam', 'fpo', 'mandi'],
  'ppp-models': ['ppp', 'ham', 'bot', 'epc', 'gati shakti', 'viability gap'],
  'msme-sector': ['msme', 'udyam', 'treds'],
  'core-industries-iip': ['core industr', 'iip', 'pli'],
  'poverty-measurement': ['poverty', 'tendulkar', 'rangarajan', 'mpi'],
  'employment-indicators': ['plfs', 'lfpr', 'unemployment', 'disguised'],

  // Environment
  'national-parks': ['national park'],
  'wildlife-sanctuaries': ['wildlife sanctuary', 'sanctuaries'],
  'tiger-reserves': ['tiger reserve', 'ntca', 'project tiger'],
  'elephant-reserves': ['elephant reserve', 'project elephant', 'mike'],
  'biosphere-reserves': ['biosphere', 'mab'],
  'ramsar-wetlands': ['ramsar', 'wetland', 'montreux', 'loktak', 'keoladeo', 'chilika'],
  'wildlife-protection-act': ['wildlife protection', 'wpa', 'schedule i', 'vermin', 'chief wildlife'],
  'forest-rights-act': ['forest rights', 'fra', 'gram sabha', 'minor forest produce'],
  'forest-conservation-act': ['forest conservation', 'godavarman', 'van sanrakshan'],
  'environmental-statutory-bodies': ['ngt', 'nbwl', 'cpcb', 'campa', 'biodiversity authority'],
  'endangered-fauna': ['iucn', 'gharial', 'bustard', 'sangai', 'dugong', 'dolphin', 'cheetah', 'critically endangered'],
  'endemic-flora': ['red sanders', 'yew', 'sandalwood', 'carnivorous plant', 'legume'],
  'invasive-alien-species': ['invasive', 'lantana', 'prosopis', 'senna', 'water hyacinth'],
  'coral-reefs': ['coral', 'zooxanthellae', 'bleaching'],
  'mangroves': ['mangrove', 'pneumatophore', 'mishti', 'sundarban'],
  'unfccc-cop': ['unfccc', 'cop', 'cbdr', 'loss and damage', 'kyoto'],
  'paris-agreement': ['paris agreement', 'ndc', 'panchamrit', 'net zero', 'stocktake'],
  'carbon-markets': ['carbon credit', 'carbon market', 'cbam', 'article 6', 'green credit'],
  'cbd-treaty': ['cbd', 'nagoya', 'cartagena', 'kunming'],
  'cites': ['cites', 'traffic'],
  'cms-bonn': ['cms', 'bonn convention', 'migratory'],
  'basel-convention': ['basel convention', 'transboundary hazardous'],
  'stockholm-convention': ['stockholm', 'pops', 'persistent organic', 'rotterdam'],
  'minamata-convention': ['minamata', 'mercury'],
  'montreal-protocol': ['ozone', 'montreal', 'kigali', 'hfc', 'cfc'],
  'air-pollution': ['aqi', 'pm2.5', 'bs-vi', 'grap', 'air pollution'],
  'water-pollution': ['bod', 'cod', 'arsenic', 'fluoride', 'nitrate', 'eutrophication'],
  'e-waste-rules': ['e-waste', 'epr', 'electronic waste'],
  'plastic-waste-rules': ['plastic waste', 'single-use plastic', 'microplastic'],
  'green-hydrogen': ['green hydrogen', 'electrolyser', 'blue hydrogen'],
  'biofuels': ['biofuel', 'ethanol', 'biodiesel', 'e20'],

  // Geography
  'himalayan-rivers': ['indus', 'ganga', 'brahmaputra', 'yamuna', 'jhelum', 'chenab', 'ravi', 'beas', 'sutlej', 'teesta', 'kosi', 'gandak', 'ghaghara', 'alaknanda', 'bhagirathi', 'mandakini'],
  'peninsular-rivers': ['godavari', 'krishna', 'kaveri', 'mahanadi', 'narmada', 'tapi', 'mahi', 'tungabhadra', 'pranhita', 'sabarmati'],
  'indian-lakes': ['lake', 'wular', 'chilika', 'pulicat', 'lonar', 'sambhar', 'pangong', 'kolleru', 'vembanad'],
  'himalayan-ranges': ['karakoram', 'ladakh range', 'zanskar', 'pir panjal', 'shivalik', 'karewa', 'dun'],
  'western-ghats': ['western ghats', 'sahyadri', 'anamudi', 'palghat'],
  'eastern-ghats': ['eastern ghats', 'mahendragiri', 'nallamala', 'shevaroy', 'javadi'],
  'mountain-passes': ['pass', 'zoji la', 'shipki la', 'nathu la', 'lipulekh', 'rohtang', 'banihal'],
  'indian-islands': ['andaman', 'nicobar', 'lakshadweep', 'ten degree', 'barren island'],
  'indian-monsoon': ['monsoon', 'el nino', 'la nina', 'iod', 'itcz', 'western disturbance'],
  'plate-tectonics': ['plate tectonic', 'subduction', 'mid-ocean ridge', 'ring of fire'],
  'earthquakes': ['earthquake', 'p-wave', 's-wave', 'shadow zone', 'epicentre'],
  'volcanoes': ['volcano', 'caldera', 'batholith', 'basaltic', 'lava'],
  'tropical-cyclones': ['tropical cyclone', 'eye of cyclone', 'bay of bengal'],
  'temperate-cyclones': ['temperate cyclone', 'extra-tropical', 'frontogenesis'],
  'ocean-currents': ['ocean current', 'gulf stream', 'kuroshio', 'humboldt', 'benguela', 'amoc'],
  'ocean-salinity': ['salinity', 'halocline', 'thermocline', 'baltic'],
  'world-straits': ['strait', 'hormuz', 'malacca', 'bab-el-mandeb', 'gibraltar', 'bosporus', 'suez', 'panama'],
  'world-seas': ['red sea', 'black sea', 'caspian', 'mediterranean', 'aral sea', 'south china sea'],
  'world-deserts': ['atacama', 'namib', 'kalahari', 'sahara', 'gobi', 'taklamakan', 'desert'],
  'indian-ports': ['port', 'kandla', 'visakhapatnam', 'vadhavan', 'jnpt', 'tuticorin'],
  'national-waterways': ['national waterway', 'nw-1', 'nw-2', 'iwai'],
  'indian-tribes': ['pvtg', 'sentinelese', 'jarawa', 'onge', 'shompen', 'toda', 'changpa', 'tribe'],

  // History
  'indus-valley-civilization': ['harappa', 'mohenjo', 'dholavira', 'lothal', 'kalibangan', 'rakhigarhi', 'indus valley'],
  'vedic-age': ['vedic', 'rigveda', 'upanishad', 'sabha', 'samiti'],
  'buddhism': ['buddh', 'bodhisattva', 'hinayana', 'mahayana', 'vajrayana', 'sthavira', 'paramita', 'tripitaka'],
  'jainism': ['jain', 'tirthankara', 'anekantavada', 'syadvada', 'digambara', 'shvetambara'],
  'mauryan-empire': ['maurya', 'ashoka', 'arthashastra', 'edict', 'kautilya'],
  'post-mauryan-dynasties': ['kushana', 'kanishka', 'satavahana', 'shaka', 'indo-greek', 'rudradaman'],
  'sangam-age': ['sangam', 'tinai', 'tolkappiyam', 'silappadikaram', 'puhar', 'muziris', 'korkai'],
  'gupta-empire': ['gupta', 'samudragupta', 'agrahara', 'vishti', 'fahien'],
  'delhi-sultanate': ['sultanate', 'iqta', 'khalji', 'tughlaq', 'iltutmish', 'balban', 'lodi'],
  'mughal-empire': ['mughal', 'akbar', 'mansabdar', 'jagirdar', 'zabti', 'babur', 'aurangzeb', 'shah jahan'],
  'vijayanagara-empire': ['vijayanagara', 'krishnadevaraya', 'hampi', 'amara-nayaka', 'talikota'],
  'bhakti-movement': ['bhakti', 'alvar', 'nayanar', 'kabir', 'nanak', 'ramanuj', 'chaitanya', 'virashaiva'],
  'sufi-traditions': ['sufi', 'chishti', 'suhrawardi', 'khanqah', 'silsila', 'nizamuddin'],
  'foreign-travellers': ['traveller', 'ibn battuta', 'al-biruni', 'bernier', 'hiuen tsang', 'fa-hien', 'paes', 'nicolo conti', 'abdur razzaq', 'megasthenes'],
  'historical-terms': ['kulyavapa', 'dronavapa', 'hundi', 'araghatta', 'fanam', 'parivrajaka', 'shramana', 'pattakila', 'mahattara'],
  'british-land-revenue': ['permanent settlement', 'ryotwari', 'mahalwari', 'drain of wealth'],
  'socio-religious-reforms': ['brahmo samaj', 'arya samaj', 'satyashodhak', 'vidyasagar', 'ram mohan roy', 'phule'],
  'revolt-of-1857': ['1857', 'mangal pandey', 'queen proclamation', 'peel commission'],
  'tribal-uprisings': ['santhal', 'munda', 'ulgulan', 'birsa', 'rampa', 'kol revolt'],
  'peasant-movements': ['indigo revolt', 'pabna', 'deccan riots', 'bardoli', 'tebhaga', 'kisan sabha'],
  'swadeshi-movement': ['swadeshi', 'partition of bengal', 'surat split', 'home rule', 'lucknow pact'],
  'gandhian-movements': ['champaran', 'non-cooperation', 'civil disobedience', 'dandi', 'poona pact', 'quit india'],
  'revolutionary-nationalism': ['ghadar', 'hsra', 'bhagat singh', 'anushilan', 'chittagong'],
  'indian-national-army': ['ina', 'azad hind', 'subhas', 'red fort trial'],
  'constitutional-acts-modern': ['act of 1909', 'act of 1919', 'act of 1935', 'charter act', 'regulating act', 'dyarchy', 'cripps', 'cabinet mission'],
  'temple-architecture': ['nagara', 'dravida', 'vesara', 'vimana', 'gopuram', 'shikhara', 'panchayatan', 'hoysala'],
  'rock-cut-caves': ['ajanta', 'ellora', 'barabar', 'elephanta', 'chaitya', 'vihara', 'cave'],
  'buddhist-stupas': ['stupa', 'sanchi', 'bharhut', 'harmika', 'torana'],
  'indian-sculpture': ['gandhara', 'mathura', 'amaravati', 'nataraja', 'chola bronze'],
  'indian-paintings': ['painting', 'miniature', 'mural', 'madhubani', 'warli', 'kalamkari'],
  'classical-dances': ['bharatanatyam', 'kathak', 'kathakali', 'kuchipudi', 'odissi', 'sattriya', 'manipuri'],
  'indian-classical-music': ['dhrupad', 'khayal', 'carnatic', 'hindustani', 'tyagaraja'],
  'indian-philosophy': ['samkhya', 'nyaya', 'vaisheshika', 'mimamsa', 'vedanta', 'charvaka', 'lokayata', 'advaita'],

  // Sci-Tech
  'isro-missions': ['chandrayaan', 'aditya-l1', 'gaganyaan', 'nisar', 'navic', 'spadex'],
  'satellite-orbits': ['leo', 'geo', 'sun-synchronous', 'lagrange', 'orbit'],
  'launch-vehicles': ['pslv', 'gslv', 'lvm3', 'sslv', 'cryogenic'],
  'indian-missiles': ['agni', 'prithvi', 'brahmos', 'hypersonic', 'scramjet', 'cruise missile'],
  'nuclear-energy': ['thorium', 'fast breeder', 'fusion', 'tokamak', 'iter', 'smr'],
  'crispr-gene-editing': ['crispr', 'cas9', 'gene edit', 'sdn-1', 'rnai'],
  'genomics': ['genome', 'mitochondrial', 'barcoding', 'edna'],
  'stem-cells': ['stem cell', 'pluripotent', 'ipsc'],
  'gm-crops': ['bt cotton', 'dmh-11', 'gm mustard', 'geac'],
  'vaccines': ['vaccine', 'mrna', 'viral vector', 'subunit'],
  'immunology-cart': ['car-t', 'monoclonal', 'antibody', 't-cell', 'b-cell'],
  'infectious-diseases': ['zoonotic', 'wolbachia', 'malaria', 'dengue', 'tuberculosis', 'virus'],
  'antimicrobial-resistance': ['amr', 'antimicrobial', 'antibiotic', 'colistin'],
  'artificial-intelligence': ['artificial intelligence', 'llm', 'deep learning', 'neural network', 'deepfake'],
  'quantum-computing': ['quantum', 'qubit', 'superposition', 'entanglement', 'qkd'],
  'semiconductors': ['semiconductor', 'silicon', 'chip', 'lithography', 'osat'],
  'blockchain-web3': ['blockchain', 'web 3', 'web3', 'nft', 'smart contract'],
  'telecom-5g-6g': ['5g', '6g', 'li-fi', 'nfc', 'rfid', 'vpn'],
  'nanotechnology': ['graphene', 'nanotube', 'quantum dot', 'nano'],
  'battery-technology': ['lithium-ion', 'sodium-ion', 'solid-state', 'fuel cell'],

  // IR & CA
  'united-nations': ['unsc', 'unga', 'icj', 'icc', 'unesco', 'who', 'unep', 'peacekeeping'],
  'unclos-maritime-law': ['unclos', 'eez', 'bbnj', 'continental shelf', 'high seas'],
  'export-control-regimes': ['mtcr', 'wassenaar', 'australia group', 'nsg', 'npt', 'ctbt'],
  'g20': ['g20', 'g-20', 'troika'],
  'brics': ['brics', 'new development bank', 'ndb'],
  'quad': ['quad', 'ipmda'],
  'sco': ['sco', 'shanghai cooperation', 'rats'],
  'nato': ['nato', 'article 5'],
  'asean': ['asean', 'rcep', 'east asia summit'],
  'bimstec': ['bimstec'],
  'connectivity-corridors': ['imec', 'instc', 'chabahar', 'kaladan', 'bbin', 'cpec'],
  'military-exercises': ['malabar', 'yudh abhyas', 'varuna', 'dharma guardian', 'surya kiran'],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function scoreCandidate(qText: string, candidate: MicroThemeRow): number {
  const lower = qText.toLowerCase();
  let score = 0;

  const phrases = EXTRA_KEYWORDS[candidate.slug] ?? [];
  for (const phrase of phrases) {
    if (lower.includes(phrase)) {
      score += phrase.includes(' ') ? 8 : 5;
    }
  }

  for (const tok of tokenize(candidate.name)) {
    if (['india', 'indian', 'system', 'general', 'miscellaneous', 'and', 'the', 'acts'].includes(tok)) continue;
    if (lower.includes(tok)) score += 3;
  }

  if (candidate.short_note) {
    for (const tok of tokenize(candidate.short_note)) {
      if (tok.length < 5) continue;
      if (lower.includes(tok)) score += 1;
    }
  }

  return score;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const gs1Path = path.resolve(process.cwd(), 'data', 'seeds', 'gs1-full-taxonomy.json');
  const gs1 = JSON.parse(fs.readFileSync(gs1Path, 'utf-8'));

  const validSlugs = new Set<string>();
  for (const s of gs1.subjects) {
    for (const t of s.themes) {
      for (const m of t.micro_themes) {
        validSlugs.add(m.slug);
      }
    }
  }

  const supabase = createSeedAdminClient();

  const { data: allMts, error: mtErr } = await supabase
    .from('micro_themes')
    .select('id, theme_id, slug, name, short_note');
  if (mtErr || !allMts) throw new Error(`Failed loading micro_themes: ${mtErr?.message}`);

  const newByTheme = new Map<string, MicroThemeRow[]>();
  const obsoleteMts: MicroThemeRow[] = [];

  for (const row of allMts as MicroThemeRow[]) {
    if (validSlugs.has(row.slug)) {
      const list = newByTheme.get(row.theme_id) ?? [];
      list.push(row);
      newByTheme.set(row.theme_id, list);
    } else {
      obsoleteMts.push(row);
    }
  }

  console.log(`[INFO] Valid atomic micro-themes in DB: ${allMts.length - obsoleteMts.length}`);
  console.log(`[INFO] Obsolete bundled micro-themes in DB: ${obsoleteMts.length}`);

  if (obsoleteMts.length === 0) {
    console.log('[CLEAN] No obsolete micro-themes found. Nothing to migrate.');
    return;
  }

  const obsoleteIds = obsoleteMts.map((m) => m.id);
  const questionsToMove: QuestionRow[] = [];
  const PAGE_SIZE = 1000;

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data: qs, error: qErr } = await supabase
      .from('questions')
      .select('id, slug, theme_id, micro_theme_id, topic, concept_cluster, question_text, explanation')
      .in('micro_theme_id', obsoleteIds)
      .range(from, from + PAGE_SIZE - 1);
    if (qErr) throw new Error(`Failed loading questions on obsolete micro-themes: ${qErr.message}`);
    const batch = (qs ?? []) as QuestionRow[];
    questionsToMove.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  console.log(`[INFO] Questions currently linked to obsolete bundled micro-themes: ${questionsToMove.length}`);

  const updates: { id: string; newMicroThemeId: string; targetSlug: string }[] = [];
  const distribution = new Map<string, number>();

  for (const q of questionsToMove) {
    const candidates = q.theme_id ? newByTheme.get(q.theme_id) ?? [] : [];
    if (candidates.length === 0) {
      console.warn(`[WARN] No atomic candidates for question ${q.id} (theme_id=${q.theme_id})`);
      continue;
    }

    const blob = [q.topic, q.concept_cluster, q.question_text, q.explanation]
      .filter(Boolean)
      .join(' ');

    let best = candidates[0];
    let bestScore = -1;
    for (const c of candidates) {
      const sc = scoreCandidate(blob, c);
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }

    updates.push({ id: q.id, newMicroThemeId: best.id, targetSlug: best.slug });
    distribution.set(best.slug, (distribution.get(best.slug) ?? 0) + 1);
  }

  console.log('\n=== TOP REMAP TARGETS (PREVIEW) ===');
  Array.from(distribution.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .forEach(([slug, count]) => console.log(`  ${slug}: ${count} question(s)`));

  if (!apply) {
    console.log('\n[DRY-RUN] No database changes made. Re-run with `--apply` to migrate questions and prune obsolete bundled micro-themes.');
    return;
  }

  let moved = 0;
  for (const u of updates) {
    const { error } = await supabase
      .from('questions')
      .update({ micro_theme_id: u.newMicroThemeId })
      .eq('id', u.id);
    if (error) throw new Error(`Failed updating question ${u.id}: ${error.message}`);
    moved++;
  }
  console.log(`[APPLIED] Migrated ${moved} question(s) to atomic micro-themes.`);

  let pruned = 0;
  for (const oldMt of obsoleteMts) {
    const { count, error: cErr } = await supabase
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('micro_theme_id', oldMt.id);
    if (cErr) throw new Error(`Count check failed for ${oldMt.slug}: ${cErr.message}`);
    if ((count ?? 0) === 0) {
      const { error: dErr } = await supabase.from('micro_themes').delete().eq('id', oldMt.id);
      if (dErr) throw new Error(`Delete failed for ${oldMt.slug}: ${dErr.message}`);
      pruned++;
    } else {
      console.warn(`[SKIPPED DELETE] ${oldMt.slug} still has ${count} linked question(s).`);
    }
  }
  console.log(`[APPLIED] Pruned ${pruned} obsolete bundled micro-theme(s).`);
}

main().catch((err) => {
  console.error('[MIGRATE ERROR]', err);
  process.exit(1);
});
