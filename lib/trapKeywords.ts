import type { Language, Question } from '@/types/diagnostic';
import {
  formatQuestionForDisplay,
  type FormattedQuestionDisplay,
} from './questionFormatter';

/**
 * Hard blocklist of non-trap phrases that must NEVER be shown as trap keywords:
 * 1. Standard UPSC option labels / answer code strings ("Only one", "All three", "1 only", "केवल एक", etc.)
 * 2. Neutral constitutional / federal list / subject terms ("Union subject", "State subject", "Concurrent List", etc.)
 */
const BLOCKED_TRAP_PHRASES = new Set<string>([
  // Standard English option labels
  'only one',
  'only two',
  'only three',
  'only four',
  'only five',
  'only one pair',
  'only two pairs',
  'only three pairs',
  'only four pairs',
  'only one statement',
  'only two statements',
  'only three statements',
  'only one of the above',
  'only two of the above',
  'only three of the above',
  'all two',
  'all three',
  'all four',
  'all five',
  'all the two',
  'all the three',
  'all the four',
  'all the five',
  'all of the above',
  'all pairs',
  'all statements',
  'none',
  'none of the above',
  'none of the pairs',
  'none of the statements',
  'none of them',
  'both',
  'both 1 and 2',
  'both i and ii',
  'both statements',
  'both statement-i and statement-ii',
  'both statement i and statement ii',
  'neither',
  'neither 1 nor 2',
  'neither i nor ii',
  'neither statement-i nor statement-ii',
  'neither statement i nor statement ii',
  '1 only',
  '2 only',
  '3 only',
  '4 only',
  'i only',
  'ii only',
  'iii only',
  'iv only',
  '1 and 2 only',
  '2 and 3 only',
  '1 and 3 only',
  '1, 2 and 3',
  'i and ii only',
  'ii and iii only',
  'i and iii only',
  'i, ii and iii',
  'statement-i',
  'statement-ii',
  'statement-iii',
  'statement i',
  'statement ii',
  'statement iii',
  'explains',
  'does not explain',
  'correct explanation',
  'explain statement-i',
  'correct',
  'incorrect',
  'option a',
  'option b',
  'option c',
  'option d',

  // Standard Hindi option labels
  'केवल एक',
  'केवल दो',
  'केवल तीन',
  'केवल चार',
  'केवल पाँच',
  'केवल एक युग्म',
  'केवल दो युग्म',
  'केवल तीन युग्म',
  'केवल चार युग्म',
  'सभी तीन',
  'सभी चार',
  'सभी पाँच',
  'उपर्युक्त सभी',
  'कोई भी नहीं',
  'कोई नहीं',
  'उपर्युक्त में से कोई नहीं',
  'दोनों',
  '1 और 2 दोनों',
  'i और ii दोनों',
  'न तो 1, न ही 2',
  'न तो i, न ही ii',
  'केवल 1',
  'केवल 2',
  'केवल 3',
  'केवल i',
  'केवल ii',
  'केवल iii',
  'कथन-i',
  'कथन-ii',
  'कथन-iii',
  'व्याख्या करता है',
  'व्याख्या नहीं करता',
  'व्याख्या नहीं करता है',
  'सही व्याख्या',
  'कथन-i की व्याख्या करते हैं',

  // Neutral constitutional / subject / Seventh Schedule terms
  'union subject',
  'state subject',
  'concurrent subject',
  'residuary subject',
  'central subject',
  'provincial subject',
  'union list',
  'state list',
  'concurrent list',
  'central list',
  'seventh schedule',
  'संघ सूची',
  'राज्य सूची',
  'समवर्ती सूची',
  'संघ विषय',
  'राज्य विषय',
  'समवर्ती विषय',
  'अवशिष्ट विषय',
  'संघ का विषय',
  'राज्य का विषय',
]);

/**
 * Pattern guard for any option-label variant not explicitly enumerated above
 * (e.g., "1, 2 and 4 only", "Only 2 pairs", "II and III only", "केवल 1 और 2").
 */
const OPTION_LABEL_PATTERNS: RegExp[] = [
  /^(?:only\s+)?(?:\d+|i{1,3}|iv|v|one|two|three|four|five)(?:\s*(?:,|and|&)\s*(?:\d+|i{1,3}|iv|v))*\s*(?:only|pairs?|statements?|of\s+the\s+above)?$/i,
  /^(?:both|neither)\s+(?:\d+|i{1,3}|statement[\s-]*[i1-3]+)(?:\s+(?:and|nor)\s+(?:\d+|i{1,3}|statement[\s-]*[i1-3]+))?$/i,
  /^all\s+(?:the\s+)?(?:two|three|four|five|\d+)(?:\s+(?:pairs?|statements?|of\s+the\s+above))?$/i,
  /^केवल\s+(?:एक|दो|तीन|चार|पाँच|\d+|i{1,3})(?:\s*(?:,|और)\s*(?:\d+|i{1,3}))*(?:\s*(?:युग्म|कथन))?$/i,
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeTrapCandidate(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isBlockedTrapKeyword(raw: string): boolean {
  const cleaned = normalizeTrapCandidate(raw);
  if (cleaned.length < 2) return true;
  const lower = cleaned.toLowerCase();
  if (BLOCKED_TRAP_PHRASES.has(lower)) return true;
  if (OPTION_LABEL_PATTERNS.some((re) => re.test(lower))) return true;
  return false;
}

/**
 * Build a boundary-safe regex for matching a single trap keyword inside stem/statement prose.
 * Prevents short Latin words like "all" or "only" from matching inside "called" or "commonly".
 */
export function buildTrapKeywordRegex(keyword: string, global = false): RegExp {
  const escaped = escapeRegExp(keyword);
  const startsAsciiWord = /^[A-Za-z0-9]/.test(keyword);
  const endsAsciiWord = /[A-Za-z0-9]$/.test(keyword);
  const prefix = startsAsciiWord ? '\\b' : '';
  const suffix = endsAsciiWord ? '\\b' : '';
  return new RegExp(`${prefix}${escaped}${suffix}`, global ? 'gi' : 'i');
}

/**
 * Returns true if the exact phrase appears inside the stem or statements text
 * (with ASCII word-boundary protection for Latin terms, and Devanagari letter checks for Hindi).
 */
export function appearsInStemOrStatements(
  keyword: string,
  haystack: string
): boolean {
  if (!keyword || !haystack) return false;
  const hasDevanagari = /[\u0900-\u097F]/.test(keyword);
  if (!hasDevanagari) {
    return buildTrapKeywordRegex(keyword, false).test(haystack);
  }

  // Devanagari match: ensure keyword isn't embedded mid-word
  const lowerHay = haystack.toLowerCase();
  const lowerKw = keyword.toLowerCase();
  let from = 0;
  while (from <= lowerHay.length - lowerKw.length) {
    const idx = lowerHay.indexOf(lowerKw, from);
    if (idx === -1) return false;
    const prevCh = idx > 0 ? lowerHay[idx - 1] : ' ';
    const nextCh =
      idx + lowerKw.length < lowerHay.length
        ? lowerHay[idx + lowerKw.length]
        : ' ';
    const isDevaChar = (c: string) => /[\u0900-\u097F]/.test(c);
    if (!isDevaChar(prevCh) && !isDevaChar(nextCh)) {
      return true;
    }
    from = idx + 1;
  }
  return false;
}

/**
 * Filter raw trap keywords strictly to phrases that:
 * 1. Are NOT on the option-label / neutral constitutional-term blocklist, AND
 * 2. Actually appear inside the rendered question stem or statements (NEVER options A/B/C/D).
 */
export function filterValidTrapKeywords(
  rawKeywords: string[] | null | undefined,
  stemAndStatementTexts: string[]
): string[] {
  if (!Array.isArray(rawKeywords) || rawKeywords.length === 0) return [];
  const haystack = stemAndStatementTexts
    .filter((t) => typeof t === 'string' && t.trim().length > 0)
    .join('\n');
  if (!haystack) return [];

  const valid: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawKeywords) {
    if (typeof raw !== 'string') continue;
    const cleaned = normalizeTrapCandidate(raw);
    if (isBlockedTrapKeyword(cleaned)) continue;

    const dedupeKey = cleaned.toLowerCase();
    if (seen.has(dedupeKey)) continue;

    if (appearsInStemOrStatements(cleaned, haystack)) {
      seen.add(dedupeKey);
      valid.push(cleaned);
    }
  }

  return valid;
}

/**
 * Resolve valid, verified trap keywords for a rendered Question in the active language.
 * Strictly scopes matching to `openingStem` + `displayStatements` (never options A/B/C/D).
 */
export function getDisplayTrapKeywords(
  question: Pick<
    Question,
    | 'question_text'
    | 'question_text_hi'
    | 'statements'
    | 'statements_hi'
    | 'trap_keywords'
    | 'trap_keywords_hi'
  >,
  lang: Language,
  preformatted?: FormattedQuestionDisplay | null
): string[] {
  const formatted = preformatted ?? formatQuestionForDisplay(question, lang);
  const isHi = lang === 'hi';
  const rawKeywords =
    isHi &&
    Array.isArray(question.trap_keywords_hi) &&
    question.trap_keywords_hi.length > 0
      ? question.trap_keywords_hi
      : question.trap_keywords;

  const stemAndStatementTexts = [
    formatted.openingStem,
    ...formatted.displayStatements.map((s) => s.text),
  ];

  return filterValidTrapKeywords(rawKeywords, stemAndStatementTexts);
}
