import fs from 'node:fs';
import path from 'node:path';
import {
  TaxonomySeedFileSchema,
  type TaxonomySeedFile,
} from '../lib/seedSchemas';
import { createSeedAdminClient } from './_env';

// ============================================================================
// Types
// ============================================================================

interface DbQuizRow {
  id: string;
  title: string;
  paper_type: 'GS_1' | 'CSAT';
  quiz_tier: string;
  question_ids: string[] | null;
  is_free_trial: boolean;
  user_id: string | null;
}

interface DbQuestionRow {
  id: string;
  slug: string | null;
  paper_type: 'GS_1' | 'CSAT';
  source_type: string;
  practice_source: string | null;
  exam_source: string | null;
  year: number | null;
  exam_year: number | null;
  question_number: number | null;
  subject: string | null;
  module_name: string | null;
  topic: string | null;
  concept_cluster: string | null;
  question_text: string | null;
  statements: Array<{ id?: string; text?: string }> | null;
  options: Array<{ key?: string; text?: string }> | null;
  explanation: string | null;
  trap_keywords: string[] | null;
  subject_id: string | null;
  theme_id: string | null;
  micro_theme_id: string | null;
  map_location_id: string | null;
}

interface TaxonomyPath {
  subjectSlug: string;
  themeSlug: string;
  microThemeSlug: string;
  isFallback: boolean;
  reason: string;
}

interface MicroThemeRule {
  themeSlug: string;
  microThemeSlug: string;
  strong: RegExp[]; // weight 5 on metadata, 3 on question_text, 2 on statements/explanation
  medium: RegExp[]; // weight 3 on metadata, 2 on question_text, 1 on statements/explanation
}

// ============================================================================
// CLI Args
// ============================================================================

function parseArgs(argv: string[]): {
  dryRun: boolean;
  showFallbacks: boolean;
  verboseThemes: boolean;
} {
  return {
    dryRun: argv.includes('--dry-run'),
    showFallbacks: argv.includes('--show-fallbacks') || argv.includes('--dry-run'),
    verboseThemes: !argv.includes('--brief'),
  };
}

// ============================================================================
// Taxonomy Rules (Deterministic, All 7 UPSC GS-1 Subjects)
// ============================================================================

const SUBJECT_FALLBACK_PATH: Record<
  string,
  { themeSlug: string; microThemeSlug: string }
> = {
  'indian-polity': {
    themeSlug: 'bodies-local-governance',
    microThemeSlug: 'polity-general-misc',
  },
  'indian-economy': {
    themeSlug: 'agriculture-infrastructure-economy',
    microThemeSlug: 'economy-general-misc',
  },
  'environment-ecology': {
    themeSlug: 'pollution-renewable-energy-esg',
    microThemeSlug: 'environment-general-misc',
  },
  geography: {
    themeSlug: 'economic-human-agriculture-geography',
    microThemeSlug: 'geography-general-misc',
  },
  'history-art-culture': {
    themeSlug: 'art-architecture-literature',
    microThemeSlug: 'history-general-misc',
  },
  'science-technology': {
    themeSlug: 'applied-basic-sciences',
    microThemeSlug: 'science-general-misc',
  },
  'international-relations-ca': {
    themeSlug: 'reports-places-in-news-ca',
    microThemeSlug: 'ir-ca-general-misc',
  },
};

const MICRO_THEME_RULES: Record<string, MicroThemeRule[]> = {
  'indian-polity': [
    {
      themeSlug: 'constitutional-foundations-fr',
      microThemeSlug: 'fundamental-rights-writs-art21',
      strong: [
        /\bfundamental\s+rights?\b/i,
        /\bpart\s+iii\b/i,
        /\bwrits?\b|\bmandamus\b|\bhabeas\s+corpus\b|\bquo\s+warranto\b|\bcertiorari\b|\bprohibition\b/i,
        /\bdue\s+process\b|\bprocedure\s+established\s+by\s+law\b|\bright\s+to\s+privacy\b|\bright\s+to\s+property\b/i,
        /\barticle\s+(?:1[2-9]|2[0-9]|3[0-5])\b/i,
        /\bpreventive\s+detention\b|\buntouchability\b|\bminorities?\b.*\barticle\s+30\b/i,
      ],
      medium: [
        /\bequality\s+before\s+law\b|\bpersonal\s+liberty\b|\bfreedom\s+of\s+speech\b|\breasonable\s+restrictions?\b/i,
        /\bhuman\s+rights?\b|\bconstitutional\s+right\b|\blegal\s+right\b|\barticle\s+300a\b/i,
        /\bcitizenship\b|\boci\b|\bnri\b|\bfundamental\s+freedom/i,
      ],
    },
    {
      themeSlug: 'constitutional-foundations-fr',
      microThemeSlug: 'preamble-basic-structure-amendments',
      strong: [
        /\bpreamble\b/i,
        /\bbasic\s+structure\b|\bkesavananda\b|\bkeshavananda\b|\bminerva\s+mills\b/i,
        /\bconstitutional\s+amendment\b|\barticle\s+368\b|\bamend(?:ment|ing)\s+the\s+constitution\b/i,
        /\bconstituent\s+assembly\b|\bconstitutionalism\b|\b1st\s+amendment\b|\bfirst\s+amendment\b|\b42nd\s+amendment\b|\b44th\s+amendment\b|\b10[0-6](?:th|st|nd|rd)\s+amendment\b/i,
      ],
      medium: [
        /\bsovereign\b.*\bsocialist\b|\bsecular\b.*\bpreamble\b|\brule\s+of\s+law\b/i,
        /\bconstituent\b|\bconstitution\s+of\s+india\b.*\bspecial\s+majority\b/i,
        /\blimited\s+government\b|\bconstitutional\s+government\b|\bwelfare\s+state\b/i,
      ],
    },
    {
      themeSlug: 'constitutional-foundations-fr',
      microThemeSlug: 'dpsp-fundamental-duties',
      strong: [
        /\bdpsp\b|\bdirective\s+principles?\b|\bpart\s+iv\b(?!a)/i,
        /\bfundamental\s+dut(?:y|ies)\b|\bpart\s+iv[\s-]*a\b|\barticle\s+51a\b|\bswaran\s+singh\b|\bverma\s+committee\b/i,
        /\barticle\s+(?:3[6-9]|4[0-9]|5[01])\b/i,
        /\buniform\s+civil\s+code\b|\bgandhian\s+principles?\b|\bequal\s+justice\s+and\s+free\s+legal\s+aid\b/i,
      ],
      medium: [
        /\bnon[\s-]*justiciable\b|\bsocial\s+and\s+economic\s+democracy\b/i,
        /\bseparation\s+of\s+judiciary\s+from\s+executive\b/i,
      ],
    },
    {
      themeSlug: 'parliament-legislative-procedures',
      microThemeSlug: 'money-bills-motions-procedures',
      strong: [
        /\bmoney\s+bill\b|\bfinance\s+bill\b|\barticle\s+110\b|\barticle\s+117\b|\bappropriation\s+bill\b/i,
        /\bno[\s-]*confidence\s+motion\b|\badjournment\s+motion\b|\bcensure\s+motion\b|\bcut\s+motion\b|\bcalling\s+attention\b/i,
        /\bjoint\s+sitting\b|\barticle\s+108\b|\bprorogation\b|\bdissolution\b|\blapsing\s+of\s+bills?\b|\bquorum\b/i,
        /\bconsolidated\s+fund\b|\bcontingency\s+fund\b|\bpublic\s+account\b|\bvote\s+on\s+account\b|\bparliamentary\s+budget\b/i,
      ],
      medium: [
        /\blok\s+sabha\b.*\brajya\s+sabha\b|\brajya\s+sabha\b.*\bequal\s+powers?\b|\blegislative\s+procedure\b/i,
        /\bprivate\s+member(?:'s)?\s+bill\b|\bquestion\s+hour\b|\bzero\s+hour\b|\bdelimitation\b/i,
        /\bunion\s+legislature\b|\bparliament\b.*\bsessions?\b|\bstate\s+legislature\b|\blegislative\s+council\b/i,
      ],
    },
    {
      themeSlug: 'parliament-legislative-procedures',
      microThemeSlug: 'anti-defection-speaker-powers',
      strong: [
        /\banti[\s-]*defection\b|\btenth\s+schedule\b|\b10th\s+schedule\b|\bkihoto\s+hollohan\b/i,
        /\bspeaker\s+of\s+(?:the\s+)?lok\s+sabha\b|\bdeputy\s+speaker\b|\bpro[\s-]*tem\s+speaker\b|\bchairman\s+of\s+rajya\s+sabha\b/i,
        /\bdisqualification\s+of\s+(?:members|mps?|mlas?)\b|\boffice\s+of\s+profit\b/i,
      ],
      medium: [
        /\bspeaker\b.*\b(?:removal|resolution|casting\s+vote|certif)/i,
        /\bwhip\b|\bmerger\b.*\btwo[\s-]*third/i,
      ],
    },
    {
      themeSlug: 'parliament-legislative-procedures',
      microThemeSlug: 'parliamentary-committees-privileges',
      strong: [
        /\bparliamentary\s+committees?\b|\bpublic\s+accounts\s+committee\b|\bestimates\s+committee\b|\bpublic\s+undertakings\b|\bdrsc\b/i,
        /\bparliamentary\s+privileges?\b|\barticle\s+105\b|\barticle\s+194\b|\bethics\s+committee\b|\bprivileges\s+committee\b/i,
        /\bdepartmentally[\s-]*related\s+standing\s+committee\b/i,
      ],
      medium: [
        /\bstanding\s+committee\b|\bad[\s-]*hoc\s+committee\b|\bselect\s+committee\b|\bbusiness\s+advisory\b/i,
        /\bprivileges?\b.*\bparliament\b/i,
      ],
    },
    {
      themeSlug: 'union-state-executive',
      microThemeSlug: 'president-governor-discretion',
      strong: [
        /\bpresident\s+of\s+india\b|\bpresidential\s+election\b|\bimpeachment\b|\belectoral\s+college\b|\bvice[\s-]*president\b/i,
        /\bgovernor\b|\barticle\s+163\b|\barticle\s+200\b|\barticle\s+201\b|\barticle\s+356\b|\bpresident'?s\s+rule\b/i,
        /\bordinance\b|\barticle\s+123\b|\barticle\s+213\b|\bpardoning\s+power\b|\barticle\s+72\b|\barticle\s+161\b|\bveto\s+power\b/i,
      ],
      medium: [
        /\bdiscretionary\s+powers?\b|\bemergency\s+provisions?\b|\bnational\s+emergency\b|\barticle\s+352\b|\bfinancial\s+emergency\b/i,
        /\bunion\s+executive\b|\bstate\s+executive\b|\bassent\s+to\s+bills?\b/i,
      ],
    },
    {
      themeSlug: 'union-state-executive',
      microThemeSlug: 'council-of-ministers-cabinet',
      strong: [
        /\bcouncil\s+of\s+ministers?\b|\bcollective\s+responsibility\b|\bcabinet\s+committees?\b|\bcabinet\s+secretariat\b/i,
        /\bprime\s+minister\b|\bchief\s+minister\b|\barticle\s+74\b|\barticle\s+75\b|\b91st\s+amendment\b/i,
        /\bparliamentary\s+(?:system|form\s+of\s+government)\b|\bministerial\s+responsibility\b/i,
      ],
      medium: [
        /\bcabinet\b|\bministers?\b.*\b(?:portfolio|oath|resign|lok\s+sabha)\b|\bcaretaker\s+government\b/i,
        /\bchief\s+secretary\b|\bcabinet\s+secretary\b|\bbureaucracy\b/i,
      ],
    },
    {
      themeSlug: 'judiciary-federalism-bodies',
      microThemeSlug: 'supreme-court-judicial-review',
      strong: [
        /\bsupreme\s+court\b|\bhigh\s+court\b|\bjudiciary\b|\bjudicial\s+review\b|\bjudicial\s+activism\b/i,
        /\bcollegium\b|\bjudges?\s+inquiry\s+act\b|\bcontempt\s+of\s+court\b|\bcurative\s+petition\b|\barticle\s+142\b|\barticle\s+143\b|\barticle\s+131\b|\barticle\s+136\b/i,
        /\btribunals?\b|\barticle\s+323a\b|\barticle\s+323b\b|\bnalsa\b|\blegal\s+services\s+authorit|\bgram\s+nyayalaya\b|\bsubordinate\s+courts?\b|\bloka?yukt/i,
      ],
      medium: [
        /\bchief\s+justice\b|\bad[\s-]*hoc\s+judges?\b|\bconstitutional\s+bench\b|\bbar\s+council\b|\badvocates?\s+act\b/i,
        /\boriginal\s+jurisdiction\b|\badvisory\s+jurisdiction\b|\bappellate\s+jurisdiction\b|\bpublic\s+interest\s+litigation\b/i,
      ],
    },
    {
      themeSlug: 'judiciary-federalism-bodies',
      microThemeSlug: 'centre-state-schedules-fc',
      strong: [
        /\bcentre[\s-]*state\b|\bcenter[\s-]*state\b|\bfederalism\b|\binter[\s-]*state\s+council\b|\bzonal\s+council\b|\barticle\s+263\b|\barticle\s+262\b/i,
        /\bfinance\s+commission\b|\barticle\s+280\b|\bgst\s+council\b|\bsarkaria\b|\bpunchhi\b/i,
        /\bfifth\s+schedule\b|\b5th\s+schedule\b|\bsixth\s+schedule\b|\b6th\s+schedule\b|\bseventh\s+schedule\b|\b7th\s+schedule\b|\beighth\s+schedule\b|\bninth\s+schedule\b|\b9th\s+schedule\b/i,
        /\bscheduled\s+areas?\b|\btribal\s+areas?\b|\bautonomous\s+district\s+council\b|\bunion\s+list\b|\bstate\s+list\b|\bconcurrent\s+list\b|\bresiduary\s+powers?\b/i,
      ],
      medium: [
        /\ball[\s-]*india\s+services?\b|\barticle\s+312\b|\barticle\s+249\b|\barticle\s+252\b|\barticle\s+253\b|\barticle\s+3\b|\breorganisation\s+of\s+states?\b/i,
        /\bschedules?\s+of\s+the\s+constitution\b|\bunion\s+territor/i,
      ],
    },
    {
      themeSlug: 'bodies-local-governance',
      microThemeSlug: 'constitutional-statutory-bodies',
      strong: [
        /\belection\s+commission\b|\barticle\s+324\b|\bcag\b|\bcomptroller\s+and\s+auditor\s+general\b|\barticle\s+148\b/i,
        /\bupsc\b|\bunion\s+public\s+service\s+commission\b|\bstate\s+public\s+service\b|\battorney\s+general\b|\bsolicitor\s+general\b|\badvocate\s+general\b/i,
        /\bnhrc\b|\bncsc\b|\bncst\b|\bncbc\b|\bcvc\b|\bcbi\b|\blokpal\b|\bniti\s+aayog\b|\bcentral\s+information\s+commission\b|\bdelimitation\s+commission\b/i,
        /\bconstitutional\s+bod(?:y|ies)\b|\bstatutory\s+bod(?:y|ies)\b|\bnon[\s-]*constitutional\s+bod(?:y|ies)\b|\bextra[\s-]*constitutional\b/i,
      ],
      medium: [
        /\barticle\s+76\b|\barticle\s+88\b|\barticle\s+315\b|\barticle\s+338\b|\bcentral\s+vigilance\b|\bcompetition\s+commission\b/i,
        /\brepresentation\s+of\s+(?:the\s+)?people\s+act\b|\brpa\s+195[01]\b|\bmodel\s+code\s+of\s+conduct\b|\belectoral\s+bond/i,
      ],
    },
    {
      themeSlug: 'bodies-local-governance',
      microThemeSlug: 'local-governance-pri-ulb',
      strong: [
        /\bpanchayati\s+raj\b|\bgram\s+sabha\b|\bgram\s+panchayat\b|\b73rd\s+amendment\b|\b74th\s+amendment\b/i,
        /\bmunicipalit(?:y|ies)\b|\burban\s+local\s+(?:bod|government)\b|\bpesa\b|\bpart\s+ix\b|\b11th\s+schedule\b|\b12th\s+schedule\b/i,
        /\bstate\s+election\s+commission\b|\bstate\s+finance\s+commission\b|\bdistrict\s+planning\s+committee\b|\bmetropolitan\s+planning\b/i,
      ],
      medium: [
        /\blocal\s+(?:self[\s-]*)?govern(?:ance|ment)\b|\bco[\s-]*operative\s+societ(?:y|ies)\b|\b97th\s+amendment\b|\bpart\s+ix[\s-]*b\b/i,
        /\bmayor\b|\bward\s+committee\b|\bcantonment\s+board\b/i,
      ],
    },
  ],

  'indian-economy': [
    {
      themeSlug: 'monetary-policy-banking',
      microThemeSlug: 'rbi-mpc-monetary-tools',
      strong: [
        /\bmonetary\s+policy\b|\bmpc\b|\brepo\s+rate\b|\breverse\s+repo\b|\bsdf\b|\bstanding\s+deposit\s+facility\b|\bmsf\b|\bmarginal\s+standing\b/i,
        /\bcrr\b|\bslr\b|\bopen\s+market\s+operations?\b|\bomo\b|\bmoney\s+multiplier\b|\bhigh[\s-]*powered\s+money\b|\bm0\b|\bm1\b|\bm3\b|\bmoney\s+supply\b/i,
        /\bliquidity\s+adjustment\s+facility\b|\blaf\b|\bbank\s+rate\b|\blender\s+of\s+last\s+resort\b|\bsterilisation\b|\bsterilization\b/i,
      ],
      medium: [
        /\brbi\b|\breserve\s+bank\s+of\s+india\b|\bcentral\s+bank\b|\bquantitative\s+easing\b|\bexpansionary\s+monetary\b|\binterest\s+rate\b/i,
        /\bcurrency\s+deposit\s+ratio\b|\breserve\s+deposit\s+ratio\b|\bfiat\s+money\b|\blegal\s+tender\b/i,
      ],
    },
    {
      themeSlug: 'monetary-policy-banking',
      microThemeSlug: 'banking-npa-basel-payments',
      strong: [
        /\bbasel\s+iii\b|\bcapital\s+adequacy\b|\bcar\b|\bccyb\b|\bcountercyclical\s+capital\b|\bprompt\s+corrective\s+action\b|\bpca\b/i,
        /\bnpa\b|\bnon[\s-]*performing\s+asset\b|\bibc\b|\binsolvency\s+and\s+bankruptcy\b|\bbad\s+bank\b|\bnarcl\b|\bsarfaesi\b/i,
        /\bcooperative\s+banks?\b|\burban\s+co[\s-]*operative\b|\bsmall\s+finance\s+bank\b|\bpayments?\s+bank\b|\bregional\s+rural\s+bank\b|\bnbfc\b|\bbank\s+board\s+bureau\b/i,
        /\bupi\b|\bnpci\b|\bcbdc\b|\bdigital\s+rupee\b|\bdigital\s+payments?\b|\brtgs\b|\bneft\b|\bsyndicated\s+lending\b|\baccount\s+aggregator\b|\bpriority\s+sector\s+lending\b|\bpsl\b|\bdicgc\b/i,
      ],
      medium: [
        /\bcommercial\s+banks?\b|\bscheduled\s+banks?\b|\bmicrofinance\b|\bcredit\s+creation\b|\binter[\s-]*creditor\b|\bmudra\b|\bsidbi\b|\bnabard\b/i,
        /\bdeposits?\b.*\bbanks?\b|\bbanking\s+regulation\b|\bfinancial\s+stability\b/i,
      ],
    },
    {
      themeSlug: 'fiscal-policy-inflation-growth',
      microThemeSlug: 'budget-frbm-taxation-gst',
      strong: [
        /\bfiscal\s+policy\b|\bfiscal\s+deficit\b|\brevenue\s+deficit\b|\bprimary\s+deficit\b|\bfrbm\b|\bfiscal\s+responsibility\b/i,
        /\bcapital\s+expenditure\b|\brevenue\s+expenditure\b|\bcapital\s+receipts?\b|\brevenue\s+receipts?\b|\bunion\s+budget\b|\bmonetization\s+of\s+deficit\b/i,
        /\bgst\b|\bgoods\s+and\s+services\s+tax\b|\btax[\s-]*to[\s-]*gdp\b|\bdirect\s+tax\b|\bindirect\s+tax\b|\bcorporate\s+tax\b|\bwindfall\s+tax\b|\bequalisation\s+levy\b|\bangel\s+tax\b|\btax\s+buoyancy\b|\blaffer\s+curve\b/i,
        /\bpublic\s+debt\b|\bdisinvestment\b|\bcrowding\s+out\b|\bconsolidated\s+fund\b|\bfinance\s+commission\b/i,
      ],
      medium: [
        /\btaxation\b|\bsurcharge\b|\bcess\b|\bsubsid(?:y|ies)\b.*\bfiscal\b|\bfiscal\s+stimulus\b|\bfiscal\s+consolidation\b|\bdebt[\s-]*to[\s-]*gdp\b/i,
      ],
    },
    {
      themeSlug: 'fiscal-policy-inflation-growth',
      microThemeSlug: 'inflation-gdp-macro-indicators',
      strong: [
        /\binflation\b|\bcpi\b|\bwpi\b|\bconsumer\s+price\s+index\b|\bwholesale\s+price\s+index\b|\bdeflation\b|\bstagflation\b|\bcore\s+inflation\b|\bphillips\s+curve\b/i,
        /\bgdp\b|\bgnp\b|\bgva\b|\bnational\s+income\b|\bgdp\s+deflator\b|\bpotential\s+gdp\b|\breal\s+gdp\b|\bnominal\s+gdp\b|\bper\s+capita\b/i,
        /\bicor\b|\bcapital[\s-]*output\s+ratio\b|\bcapital\s+formation\b|\bgross\s+fixed\s+capital\b|\brecession\b|\beconomic\s+growth\b|\bsectors?\s+of\s+the\s+indian\s+economy\b|\bprimary,\s*secondary,\s*tertiary\b|\bmarket\s+demand\b|\bdemand\s+analysis\b/i,
      ],
      medium: [
        /\bmacroeconom\w+\b|\bdemand[\s-]*pull\b|\bcost[\s-]*push\b|\bbase\s+effect\b|\bindex\s+of\s+industrial\s+production\b|\biip\b|\bpmi\b/i,
        /\bgini\s+coefficient\b|\blorenz\s+curve\b|\bmultidimensional\s+poverty\b|\bhuman\s+capital\b/i,
      ],
    },
    {
      themeSlug: 'external-sector-capital-markets',
      microThemeSlug: 'bop-forex-exchange-trade-imf',
      strong: [
        /\bbalance\s+of\s+payments?\b|\bbop\b|\bcurrent\s+account\b|\bcapital\s+account\b|\bconvertibility\b|\btrade\s+deficit\b/i,
        /\bexchange\s+rate\b|\bneer\b|\breer\b|\bdevaluation\b|\bdepreciation\b.*\brupee\b|\bforex\s+reserves?\b|\bforeign\s+exchange\b/i,
        /\bfdi\b|\bfpi\b|\bfii\b|\bforeign\s+direct\s+investment\b|\bforeign\s+portfolio\b|\bexternal\s+commercial\s+borrowing\b|\becb\b|\bremittances?\b|\bcarry\s+trade\b/i,
        /\bimf\b|\bspecial\s+drawing\s+rights?\b|\bsdr\b|\brapid\s+financing\s+instrument\b|\breserve\s+tranche\b|\bworld\s+bank\b|\bwto\b|\bamber\s+box\b|\bgreen\s+box\b|\bpeace\s+clause\b|\btrims\b|\btrips\b|\banti[\s-]*dumping\b/i,
      ],
      medium: [
        /\bexternal\s+sector\b|\bforeign\s+trade\b|\bexports?\b.*\bimports?\b|\bbilateral\s+trade\b|\binr\s+internationali\w+\b|\bvo?stro\b|\bnostro\b/i,
        /\bmultilateral\s+(?:bank|institution)\b|\baiib\b|\bndb\b|\badb\b|\bbis\b|\btrade\s+balance\b|\btariff\b|\bglobal\s+financial\s+initiatives?\b|\bwest\s+texas\s+intermediate\b|\bglobal\s+commodity\b/i,
      ],
    },
    {
      themeSlug: 'external-sector-capital-markets',
      microThemeSlug: 'capital-markets-sebi-inclusion',
      strong: [
        /\bcapital\s+markets?\b|\bmoney\s+market\b|\bsebi\b|\bg[\s-]*secs?\b|\bgovernment\s+securit(?:y|ies)\b|\btreasury\s+bills?\b|\bt[\s-]*bills?\b/i,
        /\bbond\s+yield\b|\binflation[\s-]*indexed\s+bonds?\b|\bsovereign\s+(?:gold|green)\s+bonds?\b|\bmasala\s+bonds?\b|\bcommercial\s+paper\b|\bcertificate\s+of\s+deposit\b|\bcall\s+money\b/i,
        /\binvits?\b|\breits?\b|\bventure\s+capital\b|\bangel\s+investor\b|\bmutual\s+funds?\b|\bderivatives?\b|\bparticipatory\s+notes?\b|\bcredit\s+rating\b|\bipo\b|\bshare\s+market\b|\bbeta\b.*\bstock\b/i,
        /\bfinancial\s+inclusion\b|\bjan\s+dhan\b|\bpfrda\b|\birdai\b|\batal\s+pension\b|\bchit\s+fund\b|\bcorporate\s+bond\b|\bbonds?\s+vs\s+stocks?\b|\binterest\s+coverage\s+ratio\b|\bcyber\s+insurance\b/i,
      ],
      medium: [
        /\bstock\s+exchange\b|\bsecurities\b|\bdebentures?\b|\bequity\b|\bdebt\s+instrument\b|\byield\s+curve\b|\bcollateralized\b/i,
      ],
    },
    {
      themeSlug: 'agriculture-infrastructure-economy',
      microThemeSlug: 'agriculture-msp-food-subsidies',
      strong: [
        /\bmsp\b|\bminimum\s+support\s+price\b|\bcacp\b|\bfrp\b|\bfair\s+and\s+remunerative\s+price\b|\bfci\b|\bfood\s+corporation\b/i,
        /\bpds\b|\bpublic\s+distribution\s+system\b|\bnfsa\b|\bbuffer\s+stock\b|\be[\s-]*nam\b|\bapmc\b|\bkisan\s+credit\s+card\b|\bpm[\s-]*kisan\b|\bpradhan\s+mantri\s+fasal\s+bima\b/i,
        /\bfertilizer\s+subsid\w+\b|\bneem[\s-]*coated\s+urea\b|\bnutrient\s+based\s+subsidy\b|\bshg\b|\bself[\s-]*help\s+group\b|\bcooperative\s+farming\b/i,
      ],
      medium: [
        /\bagricultur(?:e|al)\b|\bfarmers?\b|\bcrop\s+insurance\b|\bprocurement\b|\bfood\s+security\b|\brural\s+credit\b|\btea\s+board\b|\bcoffee\s+board\b|\bspices\s+board\b/i,
      ],
    },
    {
      themeSlug: 'agriculture-infrastructure-economy',
      microThemeSlug: 'infrastructure-industry-schemes',
      strong: [
        /\binfrastructure\b|\bcore\s+industries\b|\bmsme\b|\bpli\b|\bproduction\s+linked\s+incentive\b|\bppp\b|\bhybrid\s+annuity\b|\bbuild[\s-]*operate[\s-]*transfer\b/i,
        /\bgati\s+shakti\b|\bnational\s+infrastructure\s+pipeline\b|\bmonetisation\s+pipeline\b|\bsez\b|\bspecial\s+economic\s+zone\b|\bmake\s+in\s+india\b/i,
        /\blabour\s+(?:force|statistics)\b|\bunemployment\b|\bcasual\s+workers?\b|\bunorganised\s+workers?\b|\bplfs\b|\bgig\s+economy\b|\bmgnrega\b|\bmnrega\b|\bskill\s+india\b|\bstart[\s-]*up\s+india\b|\bpm\s+svanidhi\b|\bpm[\s-]*sym\b|\bshram\s+yogi\b|\bsurakshit\s+matritva\b|\btotal\s+fertility\s+rate\b/i,
        /\bcoal\s+sector\b|\bpower\s+sector\b|\belectricity\s+act\b|\blogistics\b|\bindustrial\s+policy\b|\bsteel\s+sector\b|\btextile\b/i,
      ],
      medium: [
        /\bgovernment\s+schemes?\b|\binclusive\s+growth\b|\bmanufacturing\b|\bservices\s+sector\b|\benergy\s+sector\b|\bcorporate\s+governance\b|\bcsr\b/i,
      ],
    },
  ],

  'environment-ecology': [
    {
      themeSlug: 'biodiversity-protected-areas',
      microThemeSlug: 'national-parks-reserves-wetlands',
      strong: [
        /\bnational\s+park\b|\bwildlife\s+sanctuar(?:y|ies)\b|\btiger\s+reserve\b|\bbiosphere\s+reserve\b|\bcommunity\s+reserve\b|\bconservation\s+reserve\b/i,
        /\bramsar\b|\bwetlands?\b|\bmontreux\s+record\b|\beco[\s-]*sensitive\s+zone\b|\besz\b|\bprotected\s+area\b|\bman\s+and\s+biosphere\b|\bmab\b/i,
        /\bdesert\s+national\s+park\b|\bkaziranga\b|\bcorbett\b|\bkanha\b|\bsundarbans\b|\bnilgiri\b|\bkeibul\s+lamjao\b|\bchilika\b|\bkolleru\b|\bkeoladeo\b|\bloktak\b|\bmanas\b|\bnamdapha\b|\bsimlipal\b/i,
      ],
      medium: [
        /\bsacred\s+groves?\b|\bimportant\s+bird\s+area\b|\bbiodiversity\s+heritage\s+site\b|\bex[\s-]*situ\b|\bin[\s-]*situ\b|\bhabitat\s+corridor\b/i,
      ],
    },
    {
      themeSlug: 'biodiversity-protected-areas',
      microThemeSlug: 'wildlife-acts-forest-governance',
      strong: [
        /\bwildlife\s+(?:\(protection\)\s+)?act\b|\bwpa\s+1972\b|\bforest\s+rights\s+act\b|\bfra\s+2006\b|\benvironment\s+(?:\(protection\)\s+)?act\b|\bepa\s+1986\b/i,
        /\bbiological\s+diversity\s+act\b|\bbiodiversity\s+act\b|\bforest\s+conservation\s+act\b|\bcampa\b|\bntca\b|\bngt\b|\bnational\s+green\s+tribunal\b|\bcentral\s+zoo\s+authority\b|\bwildlife\s+crime\s+control\b/i,
        /\bminor\s+forest\s+produce\b|\bcommunity\s+forest\s+resource\b|\bvermin\b|\bschedule\s+[iv]+\b.*\bwildlife\b|\bcoastal\s+regulation\s+zone\b|\bcrz\b|\bgenetic\s+engineering\s+appraisal\b|\bgeac\b/i,
      ],
      medium: [
        /\bforest\s+governance\b|\bindian\s+forest\s+act\b|\bstate\s+of\s+forest\s+report\b|\bisfr\b|\bcompensatory\s+afforestation\b|\bstatutory\s+bod(?:y|ies)\b.*\benvironment\b/i,
      ],
    },
    {
      themeSlug: 'species-ecosystems-ecology',
      microThemeSlug: 'species-in-news-flora-fauna',
      strong: [
        /\biucn\b|\bcritically\s+endangered\b|\bendangered\b|\bvulnerable\b|\bendemic\b|\binvasive\s+alien\b/i,
        /\belephant\b|\btiger\b|\bcheetah\b|\blion\b|\brhino\b|\bgangetic\s+dolphin\b|\bgharial\b|\bdugong\b|\bmusk\s+deer\b|\bsnow\s+leopard\b|\bhangul\b|\bsangai\b|\bhornbill\b|\bgreat\s+indian\s+bustard\b|\borangutan\b|\bpangolin\b|\bred\s+panda\b|\bcivet\b|\bsloth\b|\bcheetah\b|\bcicada\b|\bbutterfl(?:y|ies)\b/i,
        /\bflora\s+and\s+fauna\b|\bspecies\b.*\b(?:bird|mammal|reptile|amphibian|fish|insect|spider|fungi|tree|plant|orchid|fern|moss|lichen|frog|snake|turtle|bat|monkey|ape|squirrel|mongoose|otter|cat|wolf|fox|bear|deer|antelope)\b/i,
        /\bnocturnal\b|\bherbivorous\b|\bmarsupial\b|\bfilter\s+feeder\b|\bmigratory\s+bird\b|\bmedicinal\s+plant\b|\bguchchi\b|\bmoringa\b|\btamarind\b|\bred\s+sanders\b|\bmahua\b|\bprosopis\s+juliflora\b|\blantana\b|\bmushrooms?\b|\bwaggle\s+dance\b|\banimal\s+communication\b/i,
      ],
      medium: [
        /\bwildlife\b|\bfauna\b|\bflora\b|\bspecies\b|\banimal\s+behaviour\b|\bpollinator\b|\bwoodpecker\b|\bbee\b|\bwasp\b|\bant\b|\btermite\b/i,
      ],
    },
    {
      themeSlug: 'species-ecosystems-ecology',
      microThemeSlug: 'ecosystems-biogeochemical-cycles',
      strong: [
        /\bbiogeochemical\b|\bnitrogen\s+cycle\b|\bphosphorus\s+cycle\b|\bcarbon\s+cycle\b|\bsulphur\s+cycle\b|\bnitrogen\s+fixation\b/i,
        /\bdetritivores?\b|\bdecomposers?\b|\bfood\s+(?:chain|web)\b|\btrophic\s+level\b|\becological\s+(?:succession|niche|pyramid)\b|\bsymbiosis\b|\bcoevolution\b|\bmycorrhiza\b|\blichens?\b|\bmicrobial\s+habitats?\b/i,
        /\bcoral\s+reef\b|\bcoral\s+bleaching\b|\bmangroves?\b|\bpeatlands?\b|\bseagrass\b|\bkelp\b|\bphytoplankton\b|\bprimary\s+productivity\b|\bgrassland\b|\btropical\s+rainforest\b/i,
      ],
      medium: [
        /\becosystem\b|\bbiome\b|\becotone\b|\bkeystone\s+species\b|\bindicator\s+species\b|\bflagship\s+species\b|\bumbrella\s+species\b|\bbiodiversity\s+hotspot\b/i,
      ],
    },
    {
      themeSlug: 'climate-change-conventions',
      microThemeSlug: 'unfccc-cop-carbon-markets',
      strong: [
        /\bunfccc\b|\bparis\s+agreement\b|\bkyoto\s+protocol\b|\bcop[\s-]*(?:2[1-9]|30)\b|\bglasgow\b|\bsharm\s+el[\s-]*sheikh\b|\bbaku\b/i,
        /\bcarbon\s+(?:market|credit|trading|pricing|sequestration|capture|sink|footprint|border|neutral)\b|\bcbam\b|\bnet[\s-]*zero\b|\bblue\s+carbon\b|\bgreen\s+climate\s+fund\b|\bloss\s+and\s+damage\b/i,
        /\bipcc\b|\bunep\b|\bclimate\s+change\b|\bglobal\s+warming\b|\bgreenhouse\s+gas\b|\bghg\b|\bmethane\s+pledge\b|\bsolar\s+radiation\s+management\b|\bgeoengineering\b|\bcirrus\s+cloud\b/i,
      ],
      medium: [
        /\bclimate\s+(?:finance|action|mitigation|adaptation|treaty|convention)\b|\bindc\b|\bndc\b|\bclean\s+development\s+mechanism\b|\bredd\+?\b|\bsocial\s+cost\s+of\s+carbon\b|\bclimate\s+group\b|\bep100\b/i,
      ],
    },
    {
      themeSlug: 'climate-change-conventions',
      microThemeSlug: 'biodiversity-chemical-treaties',
      strong: [
        /\bcbd\b|\bconvention\s+on\s+biological\s+diversity\b|\bkunming[\s-]*montreal\b|\bglobal\s+biodiversity\s+framework\b|\bgbff?\b|\bnagoya\s+protocol\b|\bcartagena\s+protocol\b/i,
        /\bcites\b|\btraffic\b|\bbonn\s+convention\b|\bcms\b|\bmigratory\s+species\b|\bunccd\b|\bdesertification\b|\bnew\s+york\s+declaration\s+on\s+forests\b/i,
        /\bstockholm\s+convention\b|\bbasel\s+convention\b|\brotterdam\s+convention\b|\bminamata\s+convention\b|\bmontreal\s+protocol\b|\bvienna\s+convention\b|\bkigali\s+amendment\b|\bpop(?:s)?\b|\bpersistent\s+organic\s+pollutant/i,
        /\bbbnj\b|\bhigh\s+seas\s+treaty\b|\bpolar\s+code\b|\bantarctic\s+treaty\b|\bglobal\s+plastics\s+treaty\b|\bclimate\s+and\s+clean\s+air\s+coalition\b/i,
      ],
      medium: [
        /\binternational\s+environmental\s+convention\b|\bmultilateral\s+environmental\b|\bozone\s+deplet\w+\b|\bhfc\b|\bcfc\b|\biods\b|\biucn\s+red\s+list\b/i,
      ],
    },
    {
      themeSlug: 'pollution-renewable-energy-esg',
      microThemeSlug: 'air-water-waste-pollution-laws',
      strong: [
        /\bair\s+pollution\b|\bnaqi\b|\bair\s+quality\s+index\b|\bpm2\.5\b|\bpm10\b|\bsmog\b|\bacid\s+rain\b|\bfly\s+ash\b|\bcoal\s+ash\b|\bfurnace\s+oil\b|\bthermal\s+power\s+plants?\b|\bsulphur\s+dioxide\b|\bnitrogen\s+oxides?\b|\bground[\s-]*level\s+ozone\b|\bblack\s+carbon\b/i,
        /\bwater\s+pollution\b|\beutrophication\b|\bbod\b|\bcod\b|\bbiochemical\s+oxygen\b|\bgroundwater\s+(?:contaminat\w+|extraction)\b|\barsenic\b|\bfluoride\b|\bnitrate\b|\buranium\b.*\bwater\b|\bheavy\s+metal\b|\bmercury\b|\blead\b.*\btoxic\b/i,
        /\be[\s-]*waste\b|\bplastic\s+waste\b|\bmicroplastics?\b|\bpfas\b|\bbenzene\b|\bmagnetite\b|\bextended\s+producer\s+responsibility\b|\bepr\b|\bsolid\s+waste\b|\bbio[\s-]*medical\s+waste\b|\bflue\s+gas\s+desulphur\w+\b/i,
        /\beia\b|\benvironmental\s+impact\s+assessment\b|\bcpcb\b|\bcaqm\b|\bgrap\b|\bbiorem\w+\b|\boil\s+spill\b/i,
      ],
      medium: [
        /\bpollut(?:ion|ant)\b|\btoxic\w*\b|\bhazardous\s+waste\b|\bsmelter\b|\bthermal\s+power\s+plant\b.*\b(?:emission|ash|water)\b|\bsteel\s+slag\b/i,
      ],
    },
    {
      themeSlug: 'pollution-renewable-energy-esg',
      microThemeSlug: 'renewable-energy-biofuels-esg',
      strong: [
        /\bgreen\s+hydrogen\b|\bfuel\s+cell\b|\bbiofuel\b|\bethanol\s+blending\b|\bbiodiesel\b|\bsustainable\s+aviation\s+fuel\b|\bbiomass\b|\bbiogas\b|\bcompressed\s+biogas\b/i,
        /\brenewable\s+energy\b|\bsolar\s+(?:energy|power|alliance)\b|\bisa\b.*\bsolar\b|\bwind\s+energy\b|\bpumped\s+hydro\b|\bgeothermal\b|\bocean\s+thermal\b|\bclean\s+energy\b|\bdecarboni[sz]ation\b|\bgreen\s+credit\b/i,
        /\bbiochar\b|\bzero[\s-]*tillage\b|\bno[\s-]*till\b|\bpermaculture\b|\bfertigation\b|\bsystem\s+of\s+rice\s+intensification\b|\bsri\b|\bsustainable\s+agriculture\b|\bconservation\s+agriculture\b|\bvertical\s+farming\b|\bhydroponics\b|\bagroforestry\b/i,
      ],
      medium: [
        /\besg\b|\bgreenwashing\b|\bmiyawaki\b|\burban\s+forests?\b|\btree\s+city\b|\bcircular\s+economy\b|\benergy\s+efficiency\b|\bbee\s+star\b|\bperform\s+achieve\s+trade\b|\belectric\s+vehicle\b|\blithium[\s-]*ion\b.*\brecycl/i,
      ],
    },
  ],

  geography: [
    {
      themeSlug: 'indian-physical-geography',
      microThemeSlug: 'indian-drainage-rivers-lakes',
      strong: [
        /\briver\s+system\b|\bdrainage\s+system\b|\btributar(?:y|ies)\b|\bconfluence\b|\bantecedent\s+drainage\b|\bwatershed\b/i,
        /\bindus\b|\bjhelum\b|\bchenab\b|\bravi\b|\bbeas\b|\bsutlej\b|\bganga\b|\byamuna\b|\bbrahmaputra\b|\bteesta\b|\bgodavari\b|\bkrishna\b|\bkaveri\b|\bcauvery\b|\bnarmada\b|\btapi\b|\bmahanadi\b|\bperiyar\b|\bchambal\b|\bson\s+river\b|\bdamodar\b/i,
        /\bwular\b|\bkolleru\b|\bpulicat\b|\bchilika\b|\bsambhar\b|\bloktak\b|\bkanwar\s+lake\b|\bgandikota\b|\bdam\b.*\briver\b|\bwaterfalls?\b/i,
      ],
      medium: [
        /\brivers?\b.*\bindia\b|\bpeninsular\s+rivers?\b|\bhimalayan\s+rivers?\b|\bwest[\s-]*flowing\b|\beast[\s-]*flowing\b|\bdelta\b|\bestuary\b|\breservoir\b/i,
      ],
    },
    {
      themeSlug: 'indian-physical-geography',
      microThemeSlug: 'indian-physiography-mountains-passes',
      strong: [
        /\bhimalaya(?:s|n)?\b.*\b(?:range|peak|pass|glacier|fold|syntaxial)\b|\bnamcha\s+barwa\b|\bnanda\s+devi\b|\bkanchenjunga\b|\bkarakoram\b|\bladakh\s+range\b|\bzanskar\b|\bpir\s+panjal\b/i,
        /\bwestern\s+ghats?\b|\beastern\s+ghats?\b|\bnilgiri\b|\banaimalai\b|\bcardamom\s+hills?\b|\bsatpura\b|\bvindhya\b|\baravalli\b|\bpalghat\b|\bpalakkad\s+gap\b|\bshillong\s+plateau\b|\bdeccan\s+trap\b|\bchota\s+nagpur\b/i,
        /\bpasses?\b.*\b(?:himalaya|ladakh|sikkim|arunachal|himachal|zoji\s*la|nathu\s*la|shipki\s*la|bomdi\s*la|lipulekh|rohtang|banihal)\b|\bsiachen\b|\bnubra\b|\bglacier\b/i,
        /\bandaman\b|\bnicobar\b|\blakshadweep\b|\bten\s+degree\s+channel\b|\bduncan\s+passage\b|\bbarren\s+island\b|\bcoastal\s+plains?\b|\bkarewas?\b/i,
      ],
      medium: [
        /\bphysiograph\w+\b|\bmountain\s+ranges?\b|\bhills?\b.*\bindia\b|\bplateau\b|\bislands?\b.*\bindia\b|\bpeaks?\b/i,
      ],
    },
    {
      themeSlug: 'indian-physical-geography',
      microThemeSlug: 'indian-monsoon-climate-vegetation',
      strong: [
        /\bindian\s+monsoon\b|\bsouth[\s-]*west\s+monsoon\b|\bnorth[\s-]*east\s+monsoon\b|\bretreating\s+monsoon\b|\bmonsoon\s+trough\b/i,
        /\bwestern\s+disturbances?\b|\bindian\s+ocean\s+dipole\b|\biod\b|\bel\s+ni[nñ]o\b|\bla\s+ni[nñ]a\b|\bmadden[\s-]*julian\b|\bsomali\s+jet\b|\btropical\s+easterly\s+jet\b/i,
        /\bnatural\s+vegetation\b|\bforest\s+types?\s+in\s+india\b|\btropical\s+evergreen\b|\bdeciduous\s+forest\b|\bshola\s+forest\b|\bthorn\s+forest\b|\bmontane\s+forest\b|\bphytogeography\b|\bbiogeography\b/i,
      ],
      medium: [
        /\bmonsoon\b|\brainfall\b.*\bindia\b|\bjet\s+stream\b.*\bindia\b|\bclimate\s+of\s+india\b|\bheatwave\b|\bcloudburst\b/i,
      ],
    },
    {
      themeSlug: 'world-physical-climatology',
      microThemeSlug: 'geomorphology-plate-tectonics',
      strong: [
        /\bgeomorphology\b|\bplate\s+tectonics?\b|\bsea[\s-]*floor\s+spreading\b|\bcontinental\s+drift\b|\bpaleomagnetism\b|\bsubduction\b|\btrench\b|\bmid[\s-]*oceanic\s+ridge\b/i,
        /\bearthquake\b|\bseismic\s+waves?\b|\bp[\s-]*waves?\b|\bs[\s-]*waves?\b|\bshadow\s+zone\b|\binterior\s+of\s+the\s+earth\b|\bearth'?s\s+rotation\b|\bmohorovicic\b|\basthenosphere\b|\blithosphere\b|\bgeoid\s+low\b/i,
        /\bvolcan(?:o|ism|ic)\b|\bpyroclastic\b|\bcaldera\b|\bigneous\b|\bsedimentary\b|\bmetamorphic\b|\blandforms?\b|\bfluvial\b|\bglacial\b|\bkarst\b|\baeolian\b|\bweathering\b|\bmeander\b|\box[\s-]*bow\b/i,
      ],
      medium: [
        /\btectonic\b|\bfold\s+mountain\b|\bblock\s+mountain\b|\brift\s+valley\b|\bfaulting\b|\berosion\b|\btopography\b|\bisostasy\b|\bcontinental\s+shelf\b/i,
      ],
    },
    {
      themeSlug: 'world-physical-climatology',
      microThemeSlug: 'climatology-oceanography-currents',
      strong: [
        /\bclimatology\b|\batmospher(?:e|ic)\s+(?:circulation|layer|pressure)\b|\btroposphere\b|\bstratosphere\b|\bmesosphere\b|\bthermosphere\b|\bionosphere\b/i,
        /\bcoriolis\b|\bpressure\s+belts?\b|\bplanetary\s+winds?\b|\btrade\s+winds?\b|\bwesterlies\b|\bjet\s+streams?\b|\bitcz\b|\bhadley\s+cell\b|\bferrel\b|\bpolar\s+vortex\b/i,
        /\btemperature\s+inversion\b|\blapse\s+rate\b|\badia?batic\b|\binsolation\b|\balbedo\b|\bclouds?\b|\bcumulonimbus\b|\bcirrus\b|\bthunderstorm\b|\bcyclone\b|\banticyclone\b|\bfrontogenesis\b|\bwater\s+vapour\b/i,
        /\boceanography\b|\bocean\s+currents?\b|\bhydrological\s+cycle\b|\bwater\s+on\s+the\s+planet\s+earth\b|\bthermohaline\b|\bamoc\b|\bocean\s+salinity\b|\bthermocline\b|\bhalocline\b|\bupwelling\b|\btides?\b|\bocean\s+basin\b|\bmarine\s+relief\b|\bgyre\b|\bgulf\s+stream\b|\bkuroshio\b|\bhumboldt\b/i,
      ],
      medium: [
        /\bhumidity\b|\bdew\s+point\b|\bfog\b|\bprecipitation\b|\bmediterranean\s+climate\b|\bsavanna\b|\btundra\b|\bsteppe\b|\bequatorial\s+climate\b|\bkoppen\b/i,
      ],
    },
    {
      themeSlug: 'world-physical-climatology',
      microThemeSlug: 'world-mapping-straits-regions',
      strong: [
        /\bstrait\s+of\b|\bstraits?\b|\bchokepoint\b|\bhormuz\b|\bbab[\s-]*el[\s-]*mandeb\b|\bmalacca\b|\bbosphorus\b|\bgibraltar\b|\bbering\b|\bsuez\s+canal\b|\bpanama\s+canal\b/i,
        /\bblack\s+sea\b|\bcaspian\s+sea\b|\bmediterranean\s+sea\b|\bred\s+sea\b|\baral\s+sea\b|\bdead\s+sea\b|\bsouth\s+china\s+sea\b|\bpersian\s+gulf\b|\bnorth\s+sea\b|\bbaltic\s+sea\b|\badriatic\b|\baegean\b/i,
        /\bcongo\s+basin\b|\bamazon\b|\bnile\b|\bmekong\b|\bdanube\b|\bvolga\b|\bandes\b|\brocky\s+mountains\b|\balps\b|\batlas\s+mountains\b|\bsahara\b|\batacama\b|\bgobi\b|\bkalahari\b|\bworld\s+mapping\b/i,
      ],
      medium: [
        /\bworld\s+geography\b|\bbordering\s+countr(?:y|ies)\b|\blandlocked\b|\bequator\b|\btropic\s+of\s+(?:cancer|capricorn)\b|\bprime\s+meridian\b|\btime\s+zone\b|\bworld\s+physical\b/i,
      ],
    },
    {
      themeSlug: 'economic-human-agriculture-geography',
      microThemeSlug: 'soils-cropping-irrigation-india',
      strong: [
        /\blaterite\b|\bblack\s+soil\b|\bregur\b|\balluvial\s+soil\b|\bred\s+soil\b|\bsoil\s+(?:geography|erosion|salini|conservation|profile)\b|\bindian\s+soils?\b/i,
        /\bcropping\s+pattern\b|\bmajor\s+crops?\b|\bcrop\s+descriptions?\b|\bkharif\b|\brabi\b|\bzaid\b|\bsugarcane\b|\bcotton\b.*\bsoil\b|\bfrost[\s-]*free\b|\bpaddy\b|\bmillets?\b|\btea\b.*\b(?:cultivat|crop|rainfall)\b|\bcoffee\b.*\b(?:cultivat|crop)\b|\bpalm\s+oil\b|\bpulses?\b|\boilseeds?\b|\bsoybean\b/i,
        /\birrigation\b|\bgroundwater\b.*\b(?:aquifer|extract|irrigat)\b|\bwatershed\s+development\b|\bcommand\s+area\b|\bmicro[\s-]*irrigation\b|\bdrip\s+irrigation\b/i,
      ],
      medium: [
        /\bagriculture\b.*\b(?:crop|soil|climate|state|produc)\b|\bhorticulture\b|\bplantations?\b|\bshifting\s+cultivation\b|\bjhum\b/i,
      ],
    },
    {
      themeSlug: 'economic-human-agriculture-geography',
      microThemeSlug: 'minerals-energy-human-geography',
      strong: [
        /\bmineral\s+resources?\b|\bcritical\s+minerals?\b|\brare\s+earth\b|\blithium\b|\bcobalt\b|\bmonazite\b|\bthorium\b|\biron\s+ore\b|\bbauxite\b|\bcoal\s+(?:reserves|fields|mines|gondwana)\b|\bmica\b|\bmanganese\b|\bcopper\b|\bchromite\b|\bilmenite\b|\brutile\b/i,
        /\bmajor\s+ports?\b|\bkandla\b|\bmundr?a\b|\bparadip\b|\bvisakhapatnam\b|\bennore\b|\bnhava\s+sheva\b|\bnational\s+waterways?\b|\bindustrial\s+corridor\b|\bsteel\s+plant\b|\brefiner(?:y|ies)\b/i,
        /\bdemograph(?:y|ic)\b|\bcensus\b|\bpopulation\s+(?:density|growth|pyramid)\b|\burbanisation\b|\bmigration\b|\btribes?\s+of\s+india\b|\bpvtg\b/i,
      ],
      medium: [
        /\beconomic\s+geography\b|\bhuman\s+geography\b|\bminerals?\b|\benergy\s+resources?\b|\bshale\s+gas\b|\bcoal\s+bed\s+methane\b|\bpetroleum\b|\btransport\b/i,
      ],
    },
  ],

  'history-art-culture': [
    {
      themeSlug: 'ancient-india-early-history',
      microThemeSlug: 'ivc-vedic-buddhism-jainism',
      strong: [
        /\bindus\s+valley\b|\bharappa\w*\b|\bmohenjo[\s-]*daro\b|\bdholavira\b|\blothal\b|\bkalibangan\b|\brakhigarhi\b|\bbanawali\b|\bchalcolithic\b|\bmegalithic\b|\bvadnagar\b/i,
        /\bvedic\b|\brig\s*veda\b|\bupanishad\b|\bsamhita\b|\bbrahmanas?\b|\baranyaka\b|\bmahajanapada\b/i,
        /\bbuddhis[mt]\b|\bbuddha\b|\bbodhisattva\b|\bmahayana\b|\bhinayana\b|\btheravada\b|\bvajrayana\b|\bsangha\b|\btripitaka\b|\bstupa\b|\bchaitya\b|\bvihara\b|\bbuddhist\s+council\b|\bnalanda\b|\btaxila\b|\bsanchi\b|\bamaravati\b|\bnagarjunakonda\b/i,
        /\bjainis[mt]\b|\bmahavira\b|\btirthankara\b|\bsvetambara\b|\bdigambara\b|\bsyadvada\b|\banekantavada\b|\bajivika\b|\bcharvaka\b|\blokayata\b/i,
      ],
      medium: [
        /\bprehistoric\b|\bmesolithic\b|\bneolithic\b|\bpalaeolithic\b|\bshramana\b|\bparamita\b|\bdhamma\b|\bsouls?\b.*\b(?:jain|buddh)\b/i,
      ],
    },
    {
      themeSlug: 'ancient-india-early-history',
      microThemeSlug: 'mauryan-gupta-sangam-dynasties',
      strong: [
        /\bmaurya\w*\b|\bashoka\w*\b|\bedicts?\b|\bkautilya\b|\barthashastra\b|\bmegasthenes\b|\bindica\b|\bchandragupta\b/i,
        /\bgupta\s+(?:empire|age|period|dynasty|king|era|coin)\b|\bsamudragupta\b|\bvikramaditya\b|\bfa[\s-]*hien\b|\bfaxian\b|\bharsha\w*\b|\bhsuan\s+tsang\b|\bxuanzang\b|\bbanabhatta\b/i,
        /\bsangam\b|\bsatavahana\b|\bkushana?\b|\bkanishka\b|\bindo[\s-]*greek\b|\bshaka\b|\bpallava\b|\bchalukya\b|\brashtrakuta\b|\bpala\b|\bpratihara\b|\bchola\b|\bpandya\b|\bchera\b|\bkakatiya\b|\bhoysala\b|\bvakataka\b/i,
        /\bancient\s+(?:indian\s+)?(?:ports?|dynast|kingdom|polity|inscription|coinage|guild|shreni|vishti|agrahara|brahmadeya)\b/i,
      ],
      medium: [
        /\bancient\s+(?:india|history)\b|\binscriptions?\b|\bprashasti\b|\bcopper\s+plate\b|\bkorkai\b|\bpoompuhar\b|\bmuzir?is\b|\barikamedu\b|\btamralipti\b|\bbharuch\b/i,
      ],
    },
    {
      themeSlug: 'medieval-india-bhakti-sufi',
      microThemeSlug: 'delhi-sultanate-mughals-vijayanagara',
      strong: [
        /\bdelhi\s+sultanate\b|\bslave\s+dynasty\b|\bkhalji\b|\bkhilji\b|\btughlaq\b|\btughluq\b|\blodi\b|\biltutmish\b|\bbalban\b|\balauddin\b|\biqta\b|\bdiwan[\s-]*i[\s-]/i,
        /\bmughal\b|\bbabur\b|\bhumayun\b|\bakbar\b|\bjahangir\b|\bshah\s+jahan\b|\baurangzeb\b|\bsher\s+shah\b|\bmansabdar\w*\b|\bjagirdar\w*\b|\bzabt\b|\bdahsala\b|\bmadad[\s-]*i[\s-]*maash\b/i,
        /\bvijayanagara?\b|\bkrishnadevaraya\b|\bhampi\b|\bnayankara\b|\bamara[\s-]*nayaka\b|\bbahmani\b|\bdeccan\s+sultanate\b|\bgolconda\b|\bbijapur\b|\bahmadnagar\b/i,
        /\bmaratha\b|\bshivaji\b|\bpeshwa\b|\bashtapradhan\b|\bchauth\b|\bsardeshmukhi\b|\bahom\b|\bsikh\s+empire\b|\bmaharaja\s+ranjit\b|\bmongol\s+invasion\b|\bportuguese\b.*\b(?:goa|vijayanagara|deccan|calicut)\b/i,
      ],
      medium: [
        /\bmedieval\s+(?:india|history)\b|\bsultan\b|\bsubahdar\b|\bfaujdar\b|\bkotwal\b|\bqazi\b|\bpatwari\b|\bmir\s+bakshi\b|\bfanams?\b|\bhundi\b|\bkhalsa\b/i,
      ],
    },
    {
      themeSlug: 'medieval-india-bhakti-sufi',
      microThemeSlug: 'bhakti-sufi-medieval-society',
      strong: [
        /\bbhakti\b|\bsufi\b|\bsilsila\b|\bchishti\b|\bsuhrawardi\b|\bnaqshbandi\b|\bqadiri\b|\bkhanqah\b|\bmalfuzat\b/i,
        /\bramanuja\b|\bmadhva\b|\bnimbarka\b|\bvallabhacharya\b|\bkabir\b|\bguru\s+nanak\b|\bchaitanya\b|\bmirabai\b|\btukaram\b|\bnamdev\b|\bjnaneswar\b|\bshankaradeva\b|\bbasavanna\b|\bvirashaiva\b|\blingayat\b|\balvars?\b|\bnayanars?\b|\bandal\b/i,
        /\bforeign\s+travellers?\b|\bibn\s+battuta\b|\bal[\s-]*biruni\b|\bmarco\s+polo\b|\bnicolo\s+conti\b|\babdur\s+razzaq\b|\bdomingo\s+paes\b|\bfern[aã]o\s+nuniz\b|\bfrancois\s+bernier\b|\btavernier\b/i,
      ],
      medium: [
        /\bdevotional\s+movement\b|\bnirguna\b|\bsaguna\b|\badvaita\b|\bvishishtadvaita\b|\bdvaita\b|\bmedieval\s+society\b|\bmedieval\s+(?:terms|terminology)\b/i,
      ],
    },
    {
      themeSlug: 'modern-india-freedom-struggle',
      microThemeSlug: 'british-expansion-reforms-1857',
      strong: [
        /\bpermanent\s+settlement\b|\bryotwari\b|\bmahalwari\b|\bdrain\s+of\s+wealth\b|\bde[\s-]*industriali[sz]ation\b|\bindigo\s+(?:revolt|cultivation)\b|\bsubsidiary\s+alliance\b|\bdoctrine\s+of\s+lapse\b/i,
        /\beuropean\s+(?:companies|factories)\b|\beast\s+india\s+company\b|\bdutch\b|\bfrench\b.*\b(?:pondicherry|carnatic)\b|\bbattle\s+of\s+(?:plassey|buxar|wandiwash)\b|\banglo[\s-]*(?:mysore|maratha|sikh)\b/i,
        /\bsocio[\s-]*religious\s+reform\b|\bbrahmo\s+samaj\b|\barya\s+samaj\b|\bprarthana\s+samaj\b|\bsatyashodhak\b|\btheosophical\b|\bramakrishna\s+mission\b|\baligarh\s+movement\b|\braja\s+ram\s*mohan\s+roy\b|\bvidyasagar\b|\bjyotiba\s+phule\b|\bdayananda\b|\bvivekananda\b|\brakhmabai\b|\bage\s+of\s+consent\b|\bsati\b/i,
        /\b1857\b|\brevolt\s+of\s+1857\b|\bsanthal\b|\bmunda\b|\bbirsa\s+munda\b|\bulgulan\b|\bpabna\b|\bdeccan\s+riots?\b|\bmoplah\b|\bsanyasi\b|\bpaika\b|\btribal\s+uprising\b|\bpeasant\s+(?:movement|revolt|uprising)\b/i,
      ],
      medium: [
        /\b19th\s+century\b|\bsocial\s+reform\b|\bwidow\s+remarriage\b|\bfactory\s+act\b|\bvernacular\s+press\b|\bilbert\s+bill\b|\bfamine\s+commission\b/i,
      ],
    },
    {
      themeSlug: 'modern-india-freedom-struggle',
      microThemeSlug: 'gandhian-era-national-movement',
      strong: [
        /\bswadeshi\b|\bpartition\s+of\s+bengal\b|\bsurat\s+split\b|\bhome\s+rule\s+league\b|\blucknow\s+pact\b|\bcongress\s+session\b|\bindian\s+national\s+congress\b/i,
        /\bgandhi\w*\b|\bchamparan\b|\bkheda\b|\bahmedabad\s+mill\b|\browlatt\b|\bjallianwala\b|\bnon[\s-]*cooperation\b|\bkhilafat\b|\bchauri\s+chaura\b|\bswaraj\s+party\b/i,
        /\bcivil\s+disobedience\b|\bdandi\s+march\b|\bsalt\s+satyagraha\b|\bround\s+table\s+conference\b|\bgandhi[\s-]*irwin\b|\bcommunal\s+award\b|\bpoona\s+pact\b|\bambedkar\b|\bbardoli\b/i,
        /\bquit\s+india\b|\bindividual\s+satyagraha\b|\bina\b|\bazad\s+hind\b|\bsubhas\s+chandra\s+bose\b|\brin\s+mutiny\b|\brevolutionary\b|\bghadar\b|\bhsra\b|\bhra\b|\banushilan\b|\bjugantar\b|\bbhagat\s+singh\b|\bkakori\b|\bchittagong\b|\ball[\s-]*india\s+kisan\s+sabha\b|\btuh?\b|\btrade\s+union\b|\bcongress\s+socialist\b/i,
      ],
      medium: [
        /\bfreedom\s+struggle\b|\bnational\s+movement\b|\bpolitical\s+parties\s+and\s+leaders\b|\bmoderates?\b.*\bextremists?\b|\bmuslim\s+league\b|\bhin?du\s+mahasabha\b|\bprincely\s+states?\b|\bbutler\s+committee\b|\bnewspapers?\b.*\bmodern\b/i,
      ],
    },
    {
      themeSlug: 'modern-india-freedom-struggle',
      microThemeSlug: 'constitutional-acts-governors-general',
      strong: [
        /\bregulating\s+act\b|\bpitt'?s\s+india\s+act\b|\bcharter\s+act\b|\bgovernment\s+of\s+india\s+act\b|\bindian\s+councils?\s+act\b|\b1909\b|\b1919\b|\b1935\b|\b1947\b/i,
        /\bmorley[\s-]*minto\b|\bmontagu[\s-]*chelmsford\b|\bdyarchy\b|\bprovincial\s+autonomy\b|\bseparate\s+electorate\b|\bsimon\s+commission\b|\bnehru\s+report\b/i,
        /\baugust\s+offer\b|\bcripps\s+mission\b|\bcabinet\s+mission\b|\bwavell\s+plan\b|\bmountbatten\s+plan\b|\bindian\s+independence\s+act\b|\binterim\s+government\b/i,
        /\bwood'?s\s+despatch\b|\bhunter\s+commission\b|\bmacaulay\b|\bsaddler\b|\bwardha\s+scheme\b|\bgovernor[\s-]*general\b|\bviceroy\b|\bcurzon\b|\bdalhousie\b|\bwellesley\b|\bcornwallis\b|\bbentinck\b|\bripon\b|\blytton\b|\bcanning\b/i,
      ],
      medium: [
        /\bconstitutional\s+development\b|\bconstitutional\s+reforms?\b|\btransfer\s+of\s+power\b|\bfederal\s+court\b|\bchamber\s+of\s+princes\b|\beducation\s+in\s+british\s+india\b/i,
      ],
    },
    {
      themeSlug: 'art-architecture-literature',
      microThemeSlug: 'temples-caves-sculpture-unesco',
      strong: [
        /\btemple\s+architecture\b|\bnagara\b|\bdravida\b|\bvesara\b|\bpanchayatana\b|\bshikhara\b|\bgopuram\b|\bvimana\b|\bmandapa\b|\bgarbhagriha\b|\bchausath\s+yogini\b|\bsomnath\b|\bkonark\b|\bkhajuraho\b|\bmahabalipuram\b|\bbrihadeeswara\b|\bhoysaleswara\b/i,
        /\bcave\s+(?:architecture|painting)\b|\bajanta\b|\bellora\b|\belephanta\b|\bbarabar\b|\bkarla\b|\bbhaja\b|\bbagh\s+caves?\b|\bsittanavasal\b|\bbadami\b|\brock[\s-]*cut\b/i,
        /\bgandhara\b|\bmathura\s+school\b|\bamaravati\s+school\b|\bmural\b|\bminiature\s+painting\b|\bkishangarh\b|\bkangra\b|\bpahari\b|\bmadhubani\b|\bwarli\b|\bpattachitra\b|\bkalamkari\b/i,
        /\bunesco\b|\bworld\s+heritage\b|\bintangible\s+cultural\s+heritage\b|\bclassical\s+dance\b|\bbharatanatyam\b|\bkathak\b|\bodissi\b|\bmanipuri\b|\bkuchipudi\b|\bsattriya\b|\bmohiniyattam\b|\bcarnatic\b|\bhindustani\s+music\b|\bdhrupad\b|\bhandicraft\b|\bgi\s+tag\b/i,
      ],
      medium: [
        /\bart\s+and\s+culture\b|\bart\s*&\s*culture\b|\barchitecture\b|\bsculpture\b|\biconography\b|\bmudra\b|\bpaintings?\b|\bperforming\s+arts?\b|\btheatre\b|\bpuppetry\b|\bheritage\s+site\b/i,
      ],
    },
    {
      themeSlug: 'art-architecture-literature',
      microThemeSlug: 'ancient-medieval-literature-philosophy',
      strong: [
        /\bkalidasa\b|\bbhasa\b|\bvishakhadatta\b|\bshudraka\b|\bbhavabhuti\b|\bashvaghosha\b|\bpanini\b|\bpatanjali\b|\baryabhata\b|\bvarahamihira\b|\bcharaka\b|\bsushruta\b|\bkalhana\b|\brajatarangini\b|\bmanimekalai\b|\bsilappadikaram\b|\btolkappiyam\b|\btirukkural\b/i,
        /\bsamkhya\b|\byoga\s+philosophy\b|\bnyaya\b|\bvaisheshika\b|\bmimamsa\b|\bvedanta\b|\bshaddarshana\b|\bsix\s+schools\s+of\s+philosophy\b|\bphilosoph(?:y|ical)\b/i,
        /\bclassical\s+language\b|\bsanskrit\s+(?:drama|play|literature|text)\b|\bpali\b|\bprakrit\b|\bpersian\s+(?:translation|chronicle)\b|\byogavasistha\b|\bakbarnama\b|\bain[\s-]*i[\s-]*akbari\b|\btuzuk\b|\bbaburnama\b/i,
      ],
      medium: [
        /\bliterature\b|\bdramas?\b|\bplays?\b|\bpoets?\b|\bauthors?\b.*\b(?:ancient|medieval|sanskrit|tamil)\b|\bscript\b|\bbrahmi\b|\bkharoshthi\b|\bpuranas?\b|\bepics?\b|\bmahabharata\b|\bramayana\b/i,
      ],
    },
  ],

  'science-technology': [
    {
      themeSlug: 'space-defence-nuclear-tech',
      microThemeSlug: 'space-isro-orbits-astronomy',
      strong: [
        /\bisro\b|\bpslv\b|\bgslv\b|\blvm3\b|\bsslv\b|\bgaganyaan\b|\bchandrayaan\b|\baditya[\s-]*l1\b|\bmangalyaan\b|\bnavic\b|\birnss\b|\bgps\b|\bgnss\b/i,
        /\blow\s+earth\s+orbit\b|\bleo\b|\bgeostationary\b|\bgeosynchronous\b|\bsun[\s-]*synchronous\b|\blagrange\s+point\b|\bspace\s+debris\b|\bkessler\s+syndrome\b|\binternational\s+space\s+station\b|\bspace\s+station\b/i,
        /\bastrophysics\b|\bastronomy\b|\blight[\s-]*years?\b|\bexoplanet\b|\bblack\s+hole\b|\bgravitational\s+waves?\b|\bligo\b|\bpulsar\b|\bnebula\b|\bcepheid\b|\bdark\s+matter\b|\bdark\s+energy\b|\bjames\s+webb\b|\bspace\s+telescope\b|\bsolar\s+flare\b|\bcoronal\s+mass\b|\basteroid\b|\bcomet\b|\bcosmic\b/i,
      ],
      medium: [
        /\bspace\s+(?:tech|mission|exploration|probe|satellite|launch|orbit)\b|\bsatellite\b|\borbits?\b|\bplanetary\b|\blunar\b|\bmars\b|\bvenus\b|\bjupiter\b|\beuropa\b|\bcryogenic\b|\bpropulsion\b/i,
      ],
    },
    {
      themeSlug: 'space-defence-nuclear-tech',
      microThemeSlug: 'defence-missiles-drones-nuclear',
      strong: [
        /\bmissile\b|\bballistic\b|\bcruise\s+missile\b|\bbrahmos\b|\bagni\b|\bprithvi\b|\bakash\b|\bs[\s-]*400\b|\bthaad\b|\bhypersonic\b|\bscramjet\b|\bramjet\b|\bdirected\s+energy\s+weapon\b|\bfractional\s+orbital\b/i,
        /\bdrone\b|\buav\b|\bunmanned\s+aerial\b|\bsubmarine\b|\bins\s+\w+\b|\baircraft\s+carrier\b|\bstealth\b|\bradar\b|\bsonar\b|\bdrdo\b|\bfighter\s+aircraft\b|\btejas\b/i,
        /\bnuclear\s+(?:energy|power|reactor|fusion|fission|programme|fuel|weapon|submarine)\b|\bsmr\b|\bsmall\s+modular\s+reactor\b|\btokamak\b|\biter\b|\bthorium\b|\bfast\s+breeder\b|\bheavy\s+water\b|\benriched\s+uranium\b|\bradioactive\b|\bisotope\b/i,
      ],
      medium: [
        /\bdefen[cs]e\s+tech\w*\b|\bmilitary\s+(?:tech|hardware|aircraft)\b|\bweapon\b|\btorpedo\b|\bfrigate\b|\bdestroyer\b|\bcorvette\b/i,
      ],
    },
    {
      themeSlug: 'biotechnology-health-medicine',
      microThemeSlug: 'gene-editing-crispr-genomics',
      strong: [
        /\bcrispr\b|\bcas[\s-]*9\b|\bcas[\s-]*13\b|\bgene\s+editing\b|\bgenome\s+(?:editing|sequencing|india)\b|\bgenomics?\b|\bgenetic\s+engineering\b|\bsynthetic\s+biology\b/i,
        /\brnai\b|\brna\s+interference\b|\btranscriptome\b|\bmetagenomics\b|\baerial\s+metagenomics\b|\bdna\s+(?:barcoding|profiling)\b|\bmicro[\s-]*satellites?\b.*\bdna\b|\brecombinant\s+dna\b/i,
        /\bstem\s+cells?\b|\bpronuclear\s+transfer\b|\bmitochondrial\s+replacement\b|\bthree[\s-]*parent\b|\bgm\s+crops?\b|\bgenetically\s+modified\b|\bbt\s+cotton\b|\bdmh[\s-]*11\b|\bbollgard\b|\bherbicid\w*\s+tolerant\b/i,
      ],
      medium: [
        /\bbiotechnology\b.*\b(?:gene|dna|rna|crop|clone|cell)\b|\bcloning\b|\btransgenic\b|\bbioinformatics\b|\bepigenetics\b/i,
      ],
    },
    {
      themeSlug: 'biotechnology-health-medicine',
      microThemeSlug: 'vaccines-diseases-immunology',
      strong: [
        /\bmrna\b|\bvaccine\b|\bimmun(?:ity|ology|e\s+system)\b|\bt[\s-]*cells?\b|\bb[\s-]*cells?\b|\bcar[\s-]*t\b|\bmonoclonal\s+antibod\w+\b|\blipid\s+nanoparticle\b/i,
        /\bvirus\b|\bviral\b|\bvirology\b|\bbacteria\w*\b|\bfung(?:i|al)\b|\bpathogen\b|\bantimicrobial\s+resistance\b|\bamr\b|\bantibiotic\b|\bprobiotics?\b|\bbiofilms?\b|\bace2\b|\bwolbachia\b/i,
        /\bdisease\b|\btuberculosis\b|\bmalaria\b|\bdengue\b|\bhiv\b|\bhepatitis\b|\bpolio\b|\bdiabetes\b|\bcancer\b|\bcardiovascular\b|\btrans[\s-]*fat\b|\bpneumococcal\b|\bsickle\s+cell\b|\bmalnutrition\b|\bfortification\b/i,
      ],
      medium: [
        /\bhealth\b|\bmedicine\b|\btherapeutics?\b|\bclinical\s+trial\b|\bpharma\w*\b|\bhuman\s+physiology\b|\bblood\b|\borgan\b|\bdiagnostics?\b/i,
      ],
    },
    {
      themeSlug: 'it-ai-emerging-tech',
      microThemeSlug: 'ai-quantum-semiconductors-web3',
      strong: [
        /\bquantum\s+(?:computing|technology|mission|communication|entanglement|supremacy|key|dot)\b|\bqubit\b/i,
        /\bartificial\s+intelligence\b|\bmachine\s+learning\b|\bllm\b|\blarge\s+language\s+model\b|\bgenerative\s+ai\b|\bdeep\s+learning\b|\bneural\s+network\b|\bdeepfake\b|\bai\s+(?:safety|governance)\b/i,
        /\bsemiconductor\b|\blithography\b|\bmicrochip\b|\bsupercomput\w+\b|\bparam\s+\w+\b|\bhigh[\s-]*performance\s+computing\b/i,
        /\bblockchain\b|\bweb\s*3(?:\.0)?\b|\bnft\b|\bnon[\s-]*fungible\s+token\b|\bcrypto\w*\b|\bdistributed\s+ledger\b|\bzero[\s-]*knowledge\s+proof\b|\bopen[\s-]*source\b|\bdigital\s+public\s+infrastructure\b|\bcyber\s*security\b|\bransomware\b|\bmalware\b|\bpegasus\b|\bsaas\b/i,
      ],
      medium: [
        /\binformation\s+technology\b|\bcloud\s+computing\b|\bedge\s+computing\b|\bmetaverse\b|\baugmented\s+reality\b|\bvirtual\s+reality\b|\bdigital\s+india\b|\bvisible\s+light\s+communication\b/i,
      ],
    },
    {
      themeSlug: 'it-ai-emerging-tech',
      microThemeSlug: 'telecom-5g-nanotech-materials',
      strong: [
        /\b5g\b|\b6g\b|\bterahertz\b|\bmassive\s+mimo\b|\bli[\s-]*fi\b|\bwi[\s-]*fi\b|\brfid\b|\bnfc\b|\bnear\s+field\s+communication\b|\bbluetooth\b|\bshort[\s-]*range\s+device\b|\bspectrum\b|\boptical\s+fib(?:re|er)\b|\bstarlink\b/i,
        /\bnanotech\w*\b|\bnanomaterial\b|\bnanoparticle\b|\bcarbon\s+nanotube\b|\bgraphene\b|\bmetamaterial\b|\b3d\s+printing\b|\badditive\s+manufacturing\b/i,
        /\brobotics?\b|\biot\b|\binternet\s+of\s+things\b|\bwearable\s+tech\b|\bbattery\b|\bsolid[\s-]*state\s+battery\b|\blithium[\s-]*ion\b|\bsodium[\s-]*ion\b|\bsupercapacitor\b|\belectric\s+vehicle\b/i,
      ],
      medium: [
        /\badvanced\s+materials?\b|\btelecommunications?\b|\bcommunications?\b.*\bwireless\b|\bautomation\b|\bsensors?\b/i,
      ],
    },
    {
      themeSlug: 'applied-basic-sciences',
      microThemeSlug: 'everyday-physics-chemistry-biology',
      strong: [
        /\bplant\s+cell\b|\banimal\s+cell\b|\bcell\s+biology\b|\bmitochondria\b|\bribosome\b|\bchloroplast\b|\bphotosynthesis\b|\bmicrobiology\b|\benzymes?\b/i,
        /\bhydrogel\b|\bpolymer\b|\bcatalyst\b|\bbisphenol\b|\btriclosan\b|\bpolycarbonate\b|\bsodium\s+lamp\b|\bled\b|\bpressure\s+cooker\b|\bwater\s+chemistry\b|\bsurface\s+tension\b|\bcapillary\b/i,
        /\belectromagnetic\b|\binfrared\b|\bultraviolet\b|\bmicrowave\b|\bx[\s-]*ray\b|\blaser\b|\boptics\b|\bsuperconduct\w+\b|\bgravity\b|\bthermodynamics\b|\bmagnetic\s+field\b|\bparticle\s+physics\b|\bcern\b|\bhiggs\b|\bneutrino\b/i,
      ],
      medium: [
        /\bgeneral\s+(?:science|physics|chemistry|biology)\b|\bphysics\b|\bchemistry\b|\bbiology\b|\bacids?\b|\bbases?\b|\balloys?\b|\bchemical\s+compound\b/i,
      ],
    },
  ],

  'international-relations-ca': [
    {
      themeSlug: 'international-orgs-groupings',
      microThemeSlug: 'un-organs-multilateral-treaties',
      strong: [
        /\bunited\s+nations\b|\bunga\b|\bunsc\b|\bunicef\b|\bunhcr\b|\bunesco\b|\bwho\b|\bilo\b|\bfao\b|\biaea\b|\bicj\b|\bicc\b|\bunctad\b|\bunclos\b|\binternational\s+seabed\s+authority\b/i,
        /\bglobal\s+compact\s+for\s+.*migration\b|\bpolar\s+code\b|\binternational\s+grains\s+council\b|\bworld\s+toilet\s+organization\b|\bworld\s+health\b|\binternational\s+treat(?:y|ies)\b|\bmultilateral\b/i,
        /\bfatf\b|\binterpol\b|\boecd\b|\bopcw\b|\bnsg\b|\bmtcr\b|\bwassenaar\b|\baustralia\s+group\b|\bant?arctic\b|\bcern\b|\binternational\s+scientific\s+bodies\b|\bun\s+international\s+years\b/i,
      ],
      medium: [
        /\binternational\s+organi[sz]ations?\b|\bun\s+organ\b|\bun\s+observance\b|\bglobal\s+pact\b|\bdeclaration\b|\bconvention\b/i,
      ],
    },
    {
      themeSlug: 'international-orgs-groupings',
      microThemeSlug: 'g20-brics-sco-quad-groupings',
      strong: [
        /\bg[\s-]*20\b|\bg[\s-]*7\b|\bbrics\b|\bbimstec\b|\bsaarc\b|\basean\b|\bsco\b|\bshanghai\s+cooperation\b|\bquad\b|\baukus\b|\bnato\b|\bi2u2\b|\bapec\b|\beuropean\s+union\b|\bafrican\s+union\b|\bgcc\b|\bopec\b/i,
        /\borganization\s+of\s+turkic\s+states\b|\btrade\s+and\s+technology\s+council\b|\bindo[\s-]*pacific\b|\bipef\b|\brcep\b|\bmercosur\b|\bcommonwealth\b/i,
        /\bsummit\b|\bai\s+action\s+summit\b|\bcop\s*28\b|\bglobal\s+groupings?\b/i,
      ],
      medium: [
        /\bregional\s+grouping\b|\bmembership\b.*\b(?:countries|states|group)\b|\bblocs?\b/i,
      ],
    },
    {
      themeSlug: 'india-neighborhood-geopolitics',
      microThemeSlug: 'india-bilateral-corridors-neighbourhood',
      strong: [
        /\binstc\b|\bimec\b|\bchabahar\b|\bkaladan\b|\bbbin\b|\btransport\s+corridor\b|\bconnectivity\s+corridor\b|\bbelt\s+and\s+road\b|\bbri\b/i,
        /\bneighbourhood\b|\bneighborhood\b|\bindia[\s-]*(?:nepal|bhutan|bangladesh|sri\s+lanka|maldives|myanmar|pakistan|china|afghanistan|vietnam|asean|us|russia|japan|uae|eu)\b/i,
        /\bupi\s+international\b|\bbilateral\s+.*trade\b|\bfta\b|\bfree\s+trade\s+agreement\b|\bdiplomacy\b|\bvietnam\s+economy\b/i,
      ],
      medium: [
        /\bbilateral\b|\bforeign\s+policy\b|\bregional\s+trade\b|\bact\s+east\b|\bsagar\b/i,
      ],
    },
    {
      themeSlug: 'india-neighborhood-geopolitics',
      microThemeSlug: 'global-conflicts-security-exercises',
      strong: [
        /\bmilitary\s+exercise\b|\bnaval\s+exercise\b|\bmalabar\b|\byudh\s+abhyas\b|\bvaruna\b|\bgaruda\b|\bshakti\b|\bmitra\s+shakti\b|\bsurya\s+kiran\b|\bsimbex\b|\bindian\s+army\s+operations?\b|\boperation\s+\w+\b/i,
        /\barab\s+peace\s+initiative\b|\bisrael\b|\bpalestine\b|\bgaza\b|\bwest\s+asia\b|\babraham\s+accords?\b|\bsahel\b|\bafrican\s+(?:coup|political\s+instability)\b|\bukraine\b|\btaiwan\b/i,
        /\bdefen[cs]e\s+&\s+(?:security|exercises)\b|\bmilitary\s+hardware\b|\bconflict\s+zone\b|\bhumanitarian\s+cris(?:is|es)\b/i,
      ],
      medium: [
        /\bgeopolitics\b|\bregional\s+cris(?:is|es)\b|\bsecurity\s+operation\b|\bpeacekeeping\b|\bdefence\b/i,
      ],
    },
    {
      themeSlug: 'reports-places-in-news-ca',
      microThemeSlug: 'places-regions-in-news',
      strong: [
        /\bplaces?\s+in\s+news\b|\bregions?\s+in\s+news\b|\bterritorial\s+dispute\b|\brefugee\s+camp\b|\bdisputed\s+(?:region|territory|island)\b/i,
        /\bdonbas\b|\bcrimea\b|\bnagorno[\s-]*karabakh\b|\bkachin\b|\btigray\b|\bdarfur\b|\blevant\b|\bkurdistan\b|\bcatalonia\b|\banatolia\b|\bamhara\b|\bcabo\s+delgado\b|\bkherson\b|\bzaporizhzhia\b|\bsahel\b/i,
        /\beuropean\s+geography\s+&\s+borders\b|\bglobal\s+mineral\s+production\b|\bcobalt\b.*\bcongo\b/i,
      ],
      medium: [
        /\bconflict\s+regions?\b|\bregions?\s+often\s+mentioned\s+in\s+(?:the\s+)?news\b|\bareas?\s+known\s+for\b/i,
      ],
    },
    {
      themeSlug: 'reports-places-in-news-ca',
      microThemeSlug: 'reports-indices-awards-sports-ca',
      strong: [
        /\bsports?\b|\bolympic\b|\bchess\s+olympiad\b|\bkho\s+kho\b|\bworld\s+test\s+championship\b|\blaureus\b|\barjuna\s+award\b|\bkhel\s+ratna\b|\bdronacharya\b|\bbharat\s+ratna\b|\bpadma\b|\bnobel\s+prize\b/i,
        /\breports?\s+and\s+indices\b|\bglobal\s+.*index\b|\bhuman\s+development\s+index\b|\bease\s+of\s+doing\s+business\b|\bglobal\s+hunger\s+index\b|\bworld\s+economic\s+forum\b/i,
        /\bbooks?\s+and\s+authors?\b|\brecent\s+publications?\b|\bnational\s+handloom\s+day\b|\bimportant\s+days?\b|\bnational\s+events?\b|\binaugurations?\b|\bayushman\s+bharat\s+digital\b/i,
      ],
      medium: [
        /\bawards?\b|\bindex\b|\bindices\b|\breport\s+published\s+by\b|\bgovernment\s+schemes?\b/i,
      ],
    },
  ],
};

// ============================================================================
// Subject Resolution + Deterministic Classifier
// ============================================================================

function resolveSubjectSlug(q: DbQuestionRow): string {
  const rawSubj = (q.subject ?? '').trim();
  const mod = (q.module_name ?? '').trim();
  const topic = (q.topic ?? '').trim();
  const cluster = (q.concept_cluster ?? '').trim();
  const slug = (q.slug ?? '').trim();
  const meta = `${mod} ${topic} ${cluster} ${slug}`;

  // Narrow high-confidence overrides for edge-case / misfiled subject labels
  if (slug === 'mock-map-places-in-news-pairs-2024') {
    return 'international-relations-ca';
  }
  if (rawSubj === 'Current Affairs & IR') {
    if (/\bace2\b/i.test(meta)) return 'science-technology';
    if (/\bcop28\b/i.test(meta)) return 'environment-ecology';
    if (/\bnational\s+handloom\s+day\b.*\bswadeshi\b/i.test(meta)) return 'history-art-culture';
    return 'international-relations-ca';
  }
  if (rawSubj === 'Current Affairs & Environment') {
    return 'environment-ecology';
  }
  if (rawSubj === 'Current Affairs & Tech') {
    return 'science-technology';
  }
  if (rawSubj === 'Culture') {
    return 'history-art-culture';
  }
  if (rawSubj === 'Agriculture') {
    // Biochar & Zero-Tillage (2020 GS-1 PYQs) fit Sustainable Farming under Environment & Ecology
    return 'environment-ecology';
  }
  if (rawSubj === 'Polity' || rawSubj === 'Indian Polity') {
    if (/world\s+toilet\s+organization/i.test(meta)) {
      return 'international-relations-ca';
    }
    if (/budget\s+documents\s*&\s*fiscal\s+responsibility/i.test(meta)) {
      return 'indian-economy';
    }
    return 'indian-polity';
  }
  if (rawSubj === 'Economy') {
    if (/international\s+seabed\s+authority|g20\s+common\s+framework/i.test(meta)) {
      return 'international-relations-ca';
    }
    if (/iaea\s+safeguards/i.test(meta)) {
      return 'science-technology';
    }
    if (/carbon\s+markets/i.test(meta)) {
      return 'environment-ecology';
    }
    if (/atomic\s+minerals\s*&\s*rare\s+earths/i.test(meta)) {
      return 'geography';
    }
    return 'indian-economy';
  }
  if (rawSubj === 'Environment') {
    if (/un\s+international\s+years/i.test(meta)) {
      return 'international-relations-ca';
    }
    if (/critical\s+minerals\s+and\s+mining|crop\s+descriptions/i.test(meta)) {
      return 'geography';
    }
    return 'environment-ecology';
  }
  if (rawSubj === 'Geography') {
    if (/north\s+atlantic\s+treaty\s+organization|international\s+organizations\s*&\s*member\s+countries/i.test(`${meta} ${q.question_text ?? ''}`)) {
      return 'international-relations-ca';
    }
    if (/light[\s-]*years/i.test(meta)) {
      return 'science-technology';
    }
    return 'geography';
  }
  if (rawSubj === 'History') {
    return 'history-art-culture';
  }
  if (rawSubj === 'Science & Tech') {
    if (/international\s+scientific\s+bodies/i.test(meta)) {
      return 'international-relations-ca';
    }
    return 'science-technology';
  }

  // Fallback by keyword scan if subject is null/unknown
  const full = `${meta} ${q.question_text ?? ''}`;
  if (/constitution|parliament|supreme\s+court|governor|panchayat/i.test(full)) {
    return 'indian-polity';
  }
  if (/rbi|inflation|gdp|fiscal|balance\s+of\s+payments/i.test(full)) {
    return 'indian-economy';
  }
  if (/biodiversity|wetland|species|unfccc|pollution/i.test(full)) {
    return 'environment-ecology';
  }
  if (/river|monsoon|tectonic|strait|soil/i.test(full)) {
    return 'geography';
  }
  if (/harappa|mughal|gandhi|temple|vedic/i.test(full)) {
    return 'history-art-culture';
  }
  if (/isro|crispr|quantum|satellite|vaccine/i.test(full)) {
    return 'science-technology';
  }
  return 'international-relations-ca';
}

function classifyQuestion(q: DbQuestionRow): TaxonomyPath {
  const subjectSlug = resolveSubjectSlug(q);
  const rules = MICRO_THEME_RULES[subjectSlug] ?? [];

  const metaText = [q.topic, q.concept_cluster, q.module_name, q.slug]
    .filter(Boolean)
    .join(' | ');
  const stemText = q.question_text ?? '';
  const stmtText = Array.isArray(q.statements)
    ? q.statements.map((s) => s?.text ?? '').join(' ')
    : '';
  const tailText = [
    stmtText,
    Array.isArray(q.trap_keywords) ? q.trap_keywords.join(' ') : '',
    (q.explanation ?? '').slice(0, 350),
  ].join(' ');

  let bestRule: MicroThemeRule | null = null;
  let bestScore = 0;

  for (const rule of rules) {
    let score = 0;

    for (const rx of rule.strong) {
      if (rx.test(metaText)) score += 6;
      if (rx.test(stemText)) score += 4;
      if (rx.test(tailText)) score += 2;
    }

    for (const rx of rule.medium) {
      if (rx.test(metaText)) score += 3;
      if (rx.test(stemText)) score += 2;
      if (rx.test(tailText)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (bestRule && bestScore >= 2) {
    return {
      subjectSlug,
      themeSlug: bestRule.themeSlug,
      microThemeSlug: bestRule.microThemeSlug,
      isFallback: false,
      reason: `rule_score=${bestScore}`,
    };
  }

  const fb = SUBJECT_FALLBACK_PATH[subjectSlug];
  return {
    subjectSlug,
    themeSlug: fb.themeSlug,
    microThemeSlug: fb.microThemeSlug,
    isFallback: true,
    reason: 'fallback_misc',
  };
}

// ============================================================================
// Source Type & Exam Year Derivation from Parent Paper Metadata
// ============================================================================

function extractYearFromTitle(title: string): number | null {
  const m = title.match(/\b(19\d{2}|20\d{2})\b/);
  if (!m) return null;
  const yr = Number(m[1]);
  return yr >= 1990 && yr <= 2030 ? yr : null;
}

function deriveSourceAndYear(
  q: DbQuestionRow,
  parentQuizzes: DbQuizRow[]
): {
  effectiveSource: 'PYQ' | 'MOCK';
  targetSourceType: string;
  targetExamYear: number | null;
  paperLabel: string;
} {
  const pyqParent = parentQuizzes.find((qz) => qz.quiz_tier === 'PYQ_ARCHIVE');
  if (pyqParent || q.source_type === 'PYQ_15YR') {
    const derivedYear =
      (pyqParent ? extractYearFromTitle(pyqParent.title) : null) ??
      q.exam_year ??
      q.year ??
      null;
    return {
      effectiveSource: 'PYQ',
      targetSourceType: 'PYQ_15YR',
      targetExamYear: derivedYear,
      paperLabel: pyqParent
        ? pyqParent.title
        : q.paper_type === 'CSAT'
          ? 'Unlinked CSAT PYQ'
          : q.map_location_id
            ? 'Seeded Mapping PYQs'
            : 'Seeded Polity Taxonomy PYQs',
    };
  }

  const primaryParent = parentQuizzes[0];
  return {
    effectiveSource: 'MOCK',
    targetSourceType: q.source_type === 'WEEKLY_CA' ? 'WEEKLY_CA' : 'STATIC_AROUND_PYQ',
    targetExamYear: null, // Mocks NEVER carry an exam_year
    paperLabel: primaryParent
      ? primaryParent.title
      : q.map_location_id
        ? 'Seeded Mapping Mocks'
        : 'Seeded Polity Taxonomy Mocks',
  };
}

// ============================================================================
// Starter PYQ Overlap Deduplication (against Official 2020–2025 GS-1 Papers)
// ============================================================================

const DEDUPE_STOPWORDS = new Set([
  'which', 'following', 'statements', 'consider', 'above', 'correct', 'india',
  'reference', 'respect', 'constitution', 'given', 'select', 'answer', 'using',
  'code', 'below', 'their', 'about', 'under', 'these', 'there', 'where',
  'between', 'among', 'indian', 'only', 'both', 'neither', 'pairs', 'correctly',
  'matched', 'many',
]);

function questionFingerprintTokens(q: DbQuestionRow): Set<string> {
  const stmts = Array.isArray(q.statements)
    ? q.statements.map((s) => s?.text ?? '').join(' ')
    : '';
  const opts = Array.isArray(q.options)
    ? q.options.map((o) => o?.text ?? '').join(' ')
    : '';
  const norm = `${q.question_text ?? ''} ${stmts} ${opts}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return new Set(
    norm.split(' ').filter((w) => w.length > 3 && !DEDUPE_STOPWORDS.has(w))
  );
}

/**
 * Finds seeded starter PYQ rows (`slug IS NOT NULL`) that duplicate an official
 * UPSC GS-1 PYQ paper row (`slug IS NULL`). Those duplicate starter rows are
 * unlinked from `/explore` taxonomy (`subject_id/theme_id/micro_theme_id = NULL`)
 * while preserving their `map_location_id` & `map_location_questions` links.
 */
function findDuplicateStarterPyqs(
  allQuestions: DbQuestionRow[],
  curatedStarterMap: Map<
    string,
    { subjectSlug: string; themeSlug: string; microThemeSlug: string }
  >
): {
  duplicateStarterIds: Map<string, { slug: string; officialId: string }>;
  officialCuratedOverride: Map<
    string,
    { subjectSlug: string; themeSlug: string; microThemeSlug: string }
  >;
} {
  const officialByYear = new Map<
    number,
    Array<{ q: DbQuestionRow; toks: Set<string> }>
  >();

  for (const q of allQuestions) {
    if (q.paper_type !== 'GS_1' || q.source_type !== 'PYQ_15YR' || q.slug) {
      continue;
    }
    const yr = q.exam_year ?? q.year;
    if (!yr) continue;
    const arr = officialByYear.get(yr) ?? [];
    arr.push({ q, toks: questionFingerprintTokens(q) });
    officialByYear.set(yr, arr);
  }

  const duplicateStarterIds = new Map<
    string,
    { slug: string; officialId: string }
  >();
  const officialCuratedOverride = new Map<
    string,
    { subjectSlug: string; themeSlug: string; microThemeSlug: string }
  >();

  for (const sq of allQuestions) {
    if (sq.paper_type !== 'GS_1' || sq.source_type !== 'PYQ_15YR' || !sq.slug) {
      continue;
    }
    const yr = sq.exam_year ?? sq.year;
    if (!yr) continue;
    const cands = officialByYear.get(yr) ?? [];
    if (cands.length === 0) continue;

    const sToks = questionFingerprintTokens(sq);
    let best: { q: DbQuestionRow; jaccard: number; overlap: number } | null =
      null;

    for (const c of cands) {
      let inter = 0;
      for (const w of Array.from(sToks)) if (c.toks.has(w)) inter += 1;
      const minLen = Math.min(sToks.size, c.toks.size);
      const union = sToks.size + c.toks.size - inter;
      const overlap = minLen > 0 ? inter / minLen : 0;
      const jaccard = union > 0 ? inter / union : 0;
      if (!best || overlap > best.overlap) {
        best = { q: c.q, jaccard, overlap };
      }
    }

    if (best && best.overlap >= 0.45 && best.jaccard >= 0.25) {
      duplicateStarterIds.set(sq.id, {
        slug: sq.slug,
        officialId: best.q.id,
      });
      const curated = curatedStarterMap.get(sq.slug);
      if (curated) {
        officialCuratedOverride.set(best.q.id, curated);
      }
    }
  }

  return { duplicateStarterIds, officialCuratedOverride };
}

// ============================================================================
// Main Execution
// ============================================================================

async function main() {
  const { dryRun, showFallbacks, verboseThemes } = parseArgs(
    process.argv.slice(2)
  );

  // 1. Load canonical 7-subject taxonomy seed file
  const fullTaxPath = path.resolve(
    process.cwd(),
    'data',
    'seeds',
    'gs1-full-taxonomy.json'
  );
  const fullTax: TaxonomySeedFile = TaxonomySeedFileSchema.parse(
    JSON.parse(fs.readFileSync(fullTaxPath, 'utf-8'))
  );

  // Also load polity-taxonomy.json slugs so curated starter Polity questions keep their exact mapping
  const politySeedPath = path.resolve(
    process.cwd(),
    'data',
    'seeds',
    'polity-taxonomy.json'
  );
  const curatedStarterMap = new Map<
    string,
    { subjectSlug: string; themeSlug: string; microThemeSlug: string }
  >();
  if (fs.existsSync(politySeedPath)) {
    const polityTax: TaxonomySeedFile = TaxonomySeedFileSchema.parse(
      JSON.parse(fs.readFileSync(politySeedPath, 'utf-8'))
    );
    for (const q of polityTax.questions) {
      curatedStarterMap.set(q.slug, {
        subjectSlug: q.subject_slug,
        themeSlug: q.theme_slug,
        microThemeSlug: q.micro_theme_slug,
      });
    }
  }

  // Build metadata lookup from seed JSON
  const subjectNameBySlug = new Map<string, string>();
  const themeNameByKey = new Map<string, string>();
  const mtNameByKey = new Map<string, string>();
  for (const s of fullTax.subjects) {
    subjectNameBySlug.set(s.slug, s.name);
    for (const t of s.themes) {
      themeNameByKey.set(`${s.slug}/${t.slug}`, t.name);
      for (const mt of t.micro_themes) {
        mtNameByKey.set(`${s.slug}/${t.slug}/${mt.slug}`, mt.name);
      }
    }
  }

  const supabase = createSeedAdminClient();

  // 2. Load live DB taxonomy UUIDs
  const [{ data: dbSubs, error: sErr }, { data: dbThemes, error: tErr }, { data: dbMts, error: mErr }] =
    await Promise.all([
      supabase.from('subjects').select('id, slug, name, sort_order'),
      supabase.from('themes').select('id, subject_id, slug, name, sort_order'),
      supabase.from('micro_themes').select('id, theme_id, slug, name, sort_order, is_free_sample'),
    ]);

  if (sErr || tErr || mErr) {
    throw new Error(
      `Failed reading taxonomy tables: ${sErr?.message || tErr?.message || mErr?.message}`
    );
  }

  const subIdBySlug = new Map<string, string>();
  const subSlugById = new Map<string, string>();
  for (const s of dbSubs ?? []) {
    subIdBySlug.set(s.slug, s.id);
    subSlugById.set(s.id, s.slug);
  }

  const themeIdByKey = new Map<string, string>();
  const themeKeyById = new Map<string, string>();
  for (const t of dbThemes ?? []) {
    const sSlug = subSlugById.get(t.subject_id);
    if (!sSlug) continue;
    const key = `${sSlug}/${t.slug}`;
    themeIdByKey.set(key, t.id);
    themeKeyById.set(t.id, key);
  }

  const mtIdByKey = new Map<string, string>();
  for (const mt of dbMts ?? []) {
    const tKey = themeKeyById.get(mt.theme_id);
    if (!tKey) continue;
    mtIdByKey.set(`${tKey}/${mt.slug}`, mt.id);
  }

  // Verify every micro-theme in gs1-full-taxonomy.json exists in DB
  const missingTaxPaths: string[] = [];
  for (const key of Array.from(mtNameByKey.keys())) {
    if (!mtIdByKey.has(key)) missingTaxPaths.push(key);
  }
  if (missingTaxPaths.length > 0) {
    throw new Error(
      `Taxonomy not seeded in Supabase (${missingTaxPaths.length} micro-themes missing, e.g. ${missingTaxPaths[0]}). Run: npx tsx scripts/seed-taxonomy.ts --file data/seeds/gs1-full-taxonomy.json`
    );
  }

  // 3. Load all public quizzes & all questions from Supabase
  const { data: quizzes, error: qzErr } = await supabase
    .from('quizzes')
    .select('id, title, paper_type, quiz_tier, question_ids, is_free_trial, user_id')
    .is('user_id', null)
    .order('title', { ascending: true });
  if (qzErr) throw new Error(`Failed reading quizzes: ${qzErr.message}`);

  const questionToQuizzes = new Map<string, DbQuizRow[]>();
  for (const qz of (quizzes ?? []) as DbQuizRow[]) {
    for (const qid of qz.question_ids ?? []) {
      const list = questionToQuizzes.get(qid) ?? [];
      list.push(qz);
      questionToQuizzes.set(qid, list);
    }
  }

  const allQuestions: DbQuestionRow[] = [];
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('questions')
      .select(
        'id, slug, paper_type, source_type, practice_source, exam_source, year, exam_year, question_number, subject, module_name, topic, concept_cluster, question_text, statements, options, explanation, trap_keywords, subject_id, theme_id, micro_theme_id, map_location_id'
      )
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Failed reading questions: ${error.message}`);
    if (!data || data.length === 0) break;
    allQuestions.push(...(data as DbQuestionRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  // 4. Plan updates & compute full statistics
  interface PlannedUpdate {
    id: string;
    patch: {
      subject_id?: string | null;
      theme_id?: string | null;
      micro_theme_id?: string | null;
      exam_year?: number | null;
    };
  }

  const updates: PlannedUpdate[] = [];

  // Counters
  const paperCounts = new Map<string, { paperType: string; pyq: number; mock: number; years: Set<number> }>();
  const subjectStats = new Map<
    string,
    {
      pyq: number;
      mock: number;
      fallbackPyq: number;
      fallbackMock: number;
      years: Map<number, number>;
      themes: Map<
        string,
        {
          pyq: number;
          mock: number;
          microThemes: Map<string, { pyq: number; mock: number; years: Map<number, number> }>;
        }
      >;
    }
  >();

  // Initialize stats for all 7 subjects/themes/micro-themes so even 0-count nodes are visible
  for (const s of fullTax.subjects) {
    const tMap = new Map<
      string,
      {
        pyq: number;
        mock: number;
        microThemes: Map<string, { pyq: number; mock: number; years: Map<number, number> }>;
      }
    >();
    for (const t of s.themes) {
      const mtMap = new Map<string, { pyq: number; mock: number; years: Map<number, number> }>();
      for (const mt of t.micro_themes) {
        mtMap.set(mt.slug, { pyq: 0, mock: 0, years: new Map() });
      }
      tMap.set(t.slug, { pyq: 0, mock: 0, microThemes: mtMap });
    }
    subjectStats.set(s.slug, {
      pyq: 0,
      mock: 0,
      fallbackPyq: 0,
      fallbackMock: 0,
      years: new Map(),
      themes: tMap,
    });
  }

  const fallbackLogs: Array<{
    id: string;
    subjectSlug: string;
    source: 'PYQ' | 'MOCK';
    year: number | null;
    origSubject: string | null;
    topic: string | null;
    snippet: string;
  }> = [];

  // Detect overlapping starter PYQs that duplicate official 2020–2025 PYQ rows
  const { duplicateStarterIds, officialCuratedOverride } =
    findDuplicateStarterPyqs(allQuestions, curatedStarterMap);

  let gs1Total = 0;
  let gs1PyqTotal = 0;
  let gs1MockTotal = 0;
  let gs1DedupedStarters = 0;
  let csatTotal = 0;
  let csatPyqTotal = 0;
  let csatMockTotal = 0;
  let gs1UnmappedCount = 0;
  let examYearClearedOnMocks = 0;

  for (const q of allQuestions) {
    const parents = questionToQuizzes.get(q.id) ?? [];
    const { effectiveSource, targetExamYear, paperLabel } = deriveSourceAndYear(
      q,
      parents
    );

    const pEntry = paperCounts.get(paperLabel) ?? {
      paperType: q.paper_type,
      pyq: 0,
      mock: 0,
      years: new Set<number>(),
    };
    if (effectiveSource === 'PYQ') {
      pEntry.pyq += 1;
      if (targetExamYear) pEntry.years.add(targetExamYear);
    } else {
      pEntry.mock += 1;
    }
    paperCounts.set(paperLabel, pEntry);

    if (q.paper_type === 'CSAT') {
      csatTotal += 1;
      if (effectiveSource === 'PYQ') csatPyqTotal += 1;
      else csatMockTotal += 1;

      if (q.exam_year !== targetExamYear) {
        if (effectiveSource === 'MOCK' && q.exam_year !== null) {
          examYearClearedOnMocks += 1;
        }
        updates.push({ id: q.id, patch: { exam_year: targetExamYear } });
      }
      continue;
    }

    // If this is a seeded starter PYQ that duplicates an official 2020–2025 PYQ row,
    // unlink it from /explore taxonomy (preserving map_location_id & mapping links).
    if (duplicateStarterIds.has(q.id)) {
      gs1DedupedStarters += 1;
      if (
        q.subject_id !== null ||
        q.theme_id !== null ||
        q.micro_theme_id !== null
      ) {
        updates.push({
          id: q.id,
          patch: {
            subject_id: null,
            theme_id: null,
            micro_theme_id: null,
          },
        });
      }
      continue;
    }

    // GS_1 question -> classify into 7-subject taxonomy
    gs1Total += 1;
    if (effectiveSource === 'PYQ') gs1PyqTotal += 1;
    else gs1MockTotal += 1;

    let pathRes: TaxonomyPath;
    if (officialCuratedOverride.has(q.id)) {
      const curated = officialCuratedOverride.get(q.id)!;
      pathRes = {
        ...curated,
        isFallback: false,
        reason: 'curated_official_match',
      };
    } else if (q.slug && curatedStarterMap.has(q.slug)) {
      const curated = curatedStarterMap.get(q.slug)!;
      pathRes = {
        ...curated,
        isFallback: false,
        reason: 'curated_starter_seed',
      };
    } else {
      pathRes = classifyQuestion(q);
    }

    const subId = subIdBySlug.get(pathRes.subjectSlug);
    const themeKey = `${pathRes.subjectSlug}/${pathRes.themeSlug}`;
    const thId = themeIdByKey.get(themeKey);
    const mtKey = `${themeKey}/${pathRes.microThemeSlug}`;
    const mtId = mtIdByKey.get(mtKey);

    if (!subId || !thId || !mtId) {
      gs1UnmappedCount += 1;
      throw new Error(
        `Unable to resolve DB UUID for taxonomy path "${mtKey}" on question ${q.id}`
      );
    }

    // Accumulate stats
    const sStat = subjectStats.get(pathRes.subjectSlug)!;
    const tStat = sStat.themes.get(pathRes.themeSlug)!;
    const mtStat = tStat.microThemes.get(pathRes.microThemeSlug)!;

    if (effectiveSource === 'PYQ') {
      sStat.pyq += 1;
      tStat.pyq += 1;
      mtStat.pyq += 1;
      if (pathRes.isFallback) sStat.fallbackPyq += 1;
      if (targetExamYear) {
        sStat.years.set(targetExamYear, (sStat.years.get(targetExamYear) ?? 0) + 1);
        mtStat.years.set(targetExamYear, (mtStat.years.get(targetExamYear) ?? 0) + 1);
      }
    } else {
      sStat.mock += 1;
      tStat.mock += 1;
      mtStat.mock += 1;
      if (pathRes.isFallback) sStat.fallbackMock += 1;
    }

    if (pathRes.isFallback) {
      fallbackLogs.push({
        id: q.id,
        subjectSlug: pathRes.subjectSlug,
        source: effectiveSource,
        year: targetExamYear,
        origSubject: q.subject,
        topic: q.topic,
        snippet: (q.question_text ?? '').replace(/\s+/g, ' ').slice(0, 95),
      });
    }

    // Determine if DB row needs update (strictly idempotent diff check)
    const needsUpdate =
      q.subject_id !== subId ||
      q.theme_id !== thId ||
      q.micro_theme_id !== mtId ||
      q.exam_year !== targetExamYear;

    if (needsUpdate) {
      if (effectiveSource === 'MOCK' && q.exam_year !== null) {
        examYearClearedOnMocks += 1;
      }
      updates.push({
        id: q.id,
        patch: {
          subject_id: subId,
          theme_id: thId,
          micro_theme_id: mtId,
          exam_year: targetExamYear,
        },
      });
    }
  }

  // 5. Print comprehensive report
  console.log('\n========================================================================');
  console.log(
    `SAHITICK QUESTION-BANK BACKFILL REPORT (${dryRun ? 'DRY-RUN — NO DB WRITES' : 'LIVE MODE'})`
  );
  console.log('========================================================================');

  console.log('\n--- 1. EXISTING PAPER / SOURCE INVENTORY ---');
  const sortedPapers = Array.from(paperCounts.entries()).sort((a, b) =>
    a[1].paperType.localeCompare(b[1].paperType) || a[0].localeCompare(b[0])
  );
  for (const [label, info] of sortedPapers) {
    const yrs = Array.from(info.years).sort().join(',');
    console.log(
      `  [${info.paperType.padEnd(4)}] ${label.padEnd(68)} | PYQs: ${String(info.pyq).padStart(3)} | Mocks: ${String(info.mock).padStart(3)}${yrs ? ` | Years: ${yrs}` : ''}`
    );
  }
  console.log(
    `\n  TOTAL IN DB: ${allQuestions.length} questions` +
      ` | GS-1 Active in /explore: ${gs1Total} (${gs1PyqTotal} unique PYQs + ${gs1MockTotal} Mocks)` +
      ` | Deduped starter PYQs unlinked: ${gs1DedupedStarters}` +
      ` | CSAT: ${csatTotal} (${csatPyqTotal} PYQs + ${csatMockTotal} Mocks)`
  );
  console.log(
    `  GS-1 MAPPING COVERAGE: ${gs1Total - gs1UnmappedCount}/${gs1Total} (100.0% mapped, ${gs1UnmappedCount} unmapped)`
  );
  console.log(
    `  SPECIFIC RULE MATCH: ${gs1Total - fallbackLogs.length}/${gs1Total} (${(((gs1Total - fallbackLogs.length) / Math.max(1, gs1Total)) * 100).toFixed(1)}%) | General/Misc fallback: ${fallbackLogs.length}`
  );
  console.log(
    `  PENDING DB ROW UPDATES: ${updates.length} (including clearing exam_year=NULL on ${examYearClearedOnMocks} mock rows)`
  );

  console.log('\n--- 2. SUBJECT-WISE PYQ & MOCK DISTRIBUTION (ALL 7 GS-1 SUBJECTS) ---');
  for (const s of fullTax.subjects) {
    const st = subjectStats.get(s.slug)!;
    const yrSummary = Array.from(st.years.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([y, c]) => `${y}:${c}`)
      .join(' ');
    console.log(
      `  ${s.name.padEnd(42)} | PYQs: ${String(st.pyq).padStart(3)} | Mocks: ${String(st.mock).padStart(3)} | Total: ${String(st.pyq + st.mock).padStart(3)} | Misc: ${st.fallbackPyq + st.fallbackMock} | [${yrSummary}]`
    );
  }

  if (verboseThemes) {
    console.log('\n--- 3. THEME & MICRO-THEME BREAKDOWN ---');
    for (const s of fullTax.subjects) {
      const st = subjectStats.get(s.slug)!;
      console.log(`\n  [${s.name}] (PYQs: ${st.pyq}, Mocks: ${st.mock})`);
      for (const t of s.themes) {
        const ts = st.themes.get(t.slug)!;
        console.log(`    Theme: ${t.name} (PYQs: ${ts.pyq}, Mocks: ${ts.mock})`);
        for (const mt of t.micro_themes) {
          const ms = ts.microThemes.get(mt.slug)!;
          const freeTag = mt.is_free_sample ? ' [FREE]' : '';
          console.log(
            `      - ${mt.name}${freeTag}: PYQs=${ms.pyq}, Mocks=${ms.mock}`
          );
        }
      }
    }
  }

  if (showFallbacks && fallbackLogs.length > 0) {
    console.log(`\n--- 4. GENERAL / MISCELLANEOUS FALLBACK ITEMS (${fallbackLogs.length}) ---`);
    for (const fb of fallbackLogs) {
      console.log(
        `  [${fb.subjectSlug}] ${fb.source}${fb.year ? ` ${fb.year}` : ''} | orig="${fb.origSubject}" | topic="${fb.topic}" | "${fb.snippet}"`
      );
    }
  }

  if (dryRun) {
    console.log(
      '\n[DRY-RUN COMPLETE] Zero database rows were modified. Re-run without --dry-run to apply updates.'
    );
    return;
  }

  // 6. Live idempotent batched updates
  console.log(`\nApplying ${updates.length} idempotent updates to public.questions...`);
  const CONCURRENCY = 20;
  let applied = 0;
  for (let i = 0; i < updates.length; i += CONCURRENCY) {
    const chunk = updates.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (u) => {
        const { error } = await supabase
          .from('questions')
          .update(u.patch)
          .eq('id', u.id);
        if (error) {
          throw new Error(`Failed updating question ${u.id}: ${error.message}`);
        }
      })
    );
    applied += chunk.length;
    if (applied % 200 === 0 || applied === updates.length) {
      console.log(`  Updated ${applied}/${updates.length} rows...`);
    }
  }

  // 7. Verify via get_syllabus_trends RPC
  const { data: trendRows, error: rpcErr } = await supabase.rpc(
    'get_syllabus_trends'
  );
  if (rpcErr) {
    throw new Error(`RPC get_syllabus_trends verification failed: ${rpcErr.message}`);
  }

  let rpcPyqs = 0;
  let rpcMocks = 0;
  const rpcSubjects = new Set<string>();
  for (const row of (trendRows ?? []) as Array<{
    subject_slug: string;
    total_pyqs: number;
    total_mocks: number;
  }>) {
    rpcSubjects.add(row.subject_slug);
    rpcPyqs += Number(row.total_pyqs) || 0;
    rpcMocks += Number(row.total_mocks) || 0;
  }

  console.log(
    `\n[COMPLETE] Backfill verified via get_syllabus_trends(): ${rpcSubjects.size} subjects, ${(trendRows ?? []).length} micro-themes, ${rpcPyqs} PYQs, ${rpcMocks} Mocks (total ${rpcPyqs + rpcMocks}).`
  );
}

main().catch((err) => {
  console.error('[BACKFILL ERROR]', err);
  process.exit(1);
});
