import type { Language, Question, QuestionStatement } from '@/types/diagnostic';

export interface FormattedQuestionDisplay {
  /** Contextual intro / premise rendered ABOVE the statement cards. */
  openingStem: string;
  /** Closing interrogative / code instruction rendered BELOW the statement cards and ABOVE options. */
  closingPrompt: string | null;
  /** Cleaned English (or inline-extracted) statements preserving official `is_correct` flags. */
  statements: QuestionStatement[];
  /** Cleaned Hindi statements (when available). */
  statementsHi: QuestionStatement[] | null;
  /** Language-resolved cleaned statements for simple list renderers. */
  displayStatements: QuestionStatement[];
  /** Whether there are statements to display. */
  hasStatements: boolean;
  /** True when the resolved opening/closing stem uses Devanagari (Hindi). */
  isHindiStem: boolean;
  /** True when the resolved statements use Devanagari (Hindi). */
  isHindiStatements: boolean;
  /** True when UI language is EN (`lang === 'en'`) yet source stem/statements still contain Devanagari. */
  hasUnexpectedHindiInEn: boolean;
}

const DEVANAGARI_RE = /[\u0900-\u097F]/;

export function containsDevanagariText(
  value: string | null | undefined
): boolean {
  return typeof value === 'string' && DEVANAGARI_RE.test(value);
}

/**
 * Normalize whitespace and clean stray spaces before punctuation
 * (e.g., "statements ." -> "statements.", "2022–23 :" -> "2022–23:", "कीजिए ।" -> "कीजिए।").
 * Preserves intentional line breaks.
 */
export function cleanQuestionPunctuation(raw: string): string {
  if (!raw) return '';

  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .replace(/[ \t]+/g, ' ')
        .replace(/ ([.,;:?!।])/g, '$1')
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')')
        .trim()
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Clean a single statement string without mangling acronyms (pH, mRNA, e-NAM)
 * or intentional clause continuations (e.g., after "if an area ... Fifth Schedule:").
 */
export function cleanStatementText(
  raw: string,
  options?: { isClauseContinuation?: boolean }
): string {
  let text = cleanQuestionPunctuation(raw);
  if (!text) return '';

  const isContinuation = options?.isClauseContinuation ?? false;

  // Capitalize standalone statements that accidentally start with a lowercase word,
  // while leaving intentional clause continuations and lowercase-prefix technical terms intact.
  if (
    !isContinuation &&
    /^[a-z]/.test(text) &&
    !/^(?:pH\b|mRNA\b|tRNA\b|rRNA\b|dRNA\b|e-[A-Z]|i[A-Z])/.test(text)
  ) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  return text;
}

/**
 * Detect whether an opening stem ends with an incomplete/conditional clause
 * (such as "...if an area in a State is declared as a Scheduled Area under the Fifth Schedule:")
 * whose numbered statements grammatically continue the sentence.
 */
function isConditionalClauseOpening(openingStem: string): boolean {
  const trimmed = openingStem.trim();
  if (!trimmed) return false;

  // Ends with comma, em-dash, or incomplete English/Hindi continuation words
  if (/[,—–-]$/.test(trimmed)) return true;
  if (/\b(?:if|that|which|necessarily|when|where|as|by|to|of)$/i.test(trimmed)) {
    return true;
  }
  if (/(?:यदि|जो|कि|से|तो)$/.test(trimmed)) {
    return true;
  }
  if (
    /:$/.test(trimmed) &&
    /\b(?:if|when|whenever|where|unless|provided that|that|necessarily)\b/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (/[:]$/.test(trimmed) && /(?:यदि|जो)/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Check if a sentence starts with a contextual/opening premise that must NEVER
 * be treated as a closing-only interrogative.
 */
function startsWithOpeningPremise(sentence: string): boolean {
  const s = sentence.trim();
  // A closing question referencing "above statements/pairs" (e.g. "With reference to the above statements, which one of the following is correct?")
  // is a closing prompt, NOT an opening premise.
  if (
    /[?]$/.test(s) &&
    (/\b(?:given\s+above|above\s+statements?|above\s+pairs?|above\s+rows?)\b/i.test(
      s
    ) ||
      /(?:उपर्युक्त|ऊपर\s+दिए\s+गए)/.test(s))
  ) {
    return false;
  }
  return (
    /^(?:consider the following|with reference to|in the context of|regarding|with respect to|in relation to|given below are|study the following|read the following)/i.test(
      s
    ) ||
    /^(?:निम्नलिखित\s+(?:कथनों|युग्मों|जानकारी|पर|सूचियों|जोड़ियों|देशों|नदियों|स्थलों)|भारत के संविधान के संदर्भ में|.*के संदर्भ में,\s*निम्नलिखित)/.test(
      s
    )
  );
}

/**
 * Check whether a standalone sentence is a closing interrogative or code instruction
 * that belongs BELOW the statements (right above the A/B/C/D options).
 */
function isClosingPromptSentence(sentence: string): boolean {
  const s = sentence.trim();
  if (!s) return false;
  if (startsWithOpeningPremise(s)) return false;

  // English closing interrogatives & code instructions
  const englishClosingPatterns: RegExp[] = [
    /^which\s+(?:one\s+)?of\s+the\s+(?:statements?|pairs?|rows?|items?|above)\s+(?:given\s+above|above|is\/are|are|is)\b/i,
    /^which\s+of\s+the\s+above\b/i,
    /^which\s+one\s+of\s+the\s+following\s+(?:is|are|is\/are)\s+correct\s+(?:in\s+respect\s+of|with\s+respect\s+to|regarding)\s+the\s+above/i,
    /^which\s+of\s+the\s+following\s+(?:statements?\s+)?(?:is\/are|is|are)\s+(?:correct|incorrect|not\s+correct|true|false)\s*[?:.]*$/i,
    /^(?:in\s+|through\s+|for\s+|among\s+|from\s+)?how\s+many\s+of\s+(?:the\s+above|them|the\s+statements|the\s+pairs|the\s+rows|these)/i,
    /\bhow\s+many\s+of\s+(?:the\s+above|them|the\s+statements|the\s+pairs)\b.*\?$/i,
    /\b(?:given\s+above|above\s+statements?|above\s+pairs?|above\s+rows?|statements?\s+above)\b.*\?$/i,
    /\b(?:which\s+of\s+the\s+above)\b.*\?$/i,
    /^select\s+the\s+correct\s+answer\s+using\s+the\s+code/i,
    /^using\s+the\s+code\s+given\s+below/i,
    /^arrange\s+the\s+above\b/i,
    /^what\s+is\s+the\s+correct\s+(?:chronological\s+|north-to-south\s+|south-to-north\s+|east-to-west\s+|west-to-east\s+)?(?:sequence|order)\s+of\s+the\s+above/i,
    /^for\s+a\s+.*which\s+of\s+the\s+above\b/i,
    /^(?:with\s+reference\s+to|in\s+respect\s+of|in\s+the\s+context\s+of)\s+the\s+(?:statements?\s+given\s+above|above\s+statements?)\b.*\?$/i,
  ];

  if (englishClosingPatterns.some((re) => re.test(s))) {
    return true;
  }

  // Hindi closing interrogatives & code instructions
  const hindiClosingPatterns: RegExp[] = [
    /^(?:उपर्युक्त|उपयुक्त|ऊपर\s+दिए\s+गए|ऊपर\s+दी\s+गई)/,
    /^(?:नीचे\s+दिए\s+गए\s+कूट|कूट\s+का\s+प्रयोग)/,
    /^(?:इनमें\s+से\s+कितने|इनमें\s+से\s+कौन)/,
    /(?:उपर्युक्त|ऊपर\s+दिए\s+गए|इनमें\s+से\s+कितने).*[?।]?$/,
    /सही\s+उत्तर\s+चुनिए[।.]?$/,
    /^निम्नलिखित\s+में\s+से\s+कौन[- ]?सा(?:\/कौन[- ]?से|\/से)?\s+(?:कथन\s+)?सही\s+है/,
  ];

  if (hindiClosingPatterns.some((re) => re.test(s))) {
    return true;
  }

  return false;
}

/**
 * Split a stem into sentence segments without breaking common abbreviations
 * (e.g., Dr., Mr., Rs., Art., U.S., e.g., i.e., 3.5) or mid-premise colons.
 * Splits at colons ONLY when the right-hand side is a closing prompt.
 */
function splitStemIntoSegments(text: string): string[] {
  const segments: string[] = [];
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Common abbreviations that must not end a sentence
  const ABBREV_END_RE =
    /(?:\b(?:Dr|Mr|Mrs|Ms|Prof|St|Sr|Jr|No|Nos|Rs|Art|Arts|Sec|Ch|Vol|Fig|approx|etc|vs|viz|e\.g|i\.e|U\.S|U\.K|U\.N|U\.P|M\.P|A\.P|H\.P|J\.K|sq|km|cm|mm|kg|mg|Cr)\.|[A-Z]\.)$/i;

  for (const para of paragraphs) {
    // First, check if a colon directly precedes a closing prompt (e.g. "Consider the following statements: Which of the statements given above...")
    const colonMatch = para.match(/^(.*?:)\s+(.+)$/);
    if (colonMatch && isClosingPromptSentence(colonMatch[2])) {
      segments.push(colonMatch[1].trim());
      // Recursively split the right-hand side in case it has 2 closing sentences
      segments.push(...splitStemIntoSegments(colonMatch[2].trim()));
      continue;
    }

    // Split on sentence-ending punctuation (., ?, !, ।) followed by whitespace
    let current = '';
    for (let i = 0; i < para.length; i++) {
      const ch = para[i];
      current += ch;

      const isEndPunct = ch === '.' || ch === '?' || ch === '!' || ch === '।';
      if (!isEndPunct) continue;

      const next = para[i + 1];
      if (!next || !/\s/.test(next)) continue;

      // Avoid splitting on decimal numbers or common abbreviations
      if (ch === '.') {
        const trimmedCur = current.trim();
        if (ABBREV_END_RE.test(trimmedCur)) continue;
        // Avoid splitting after a lone digit/Roman numeral list marker if any
        if (/(?:^|\s)(?:\d{1,2}|[IVX]{1,4})\.$/.test(trimmedCur)) continue;
      }

      const candidate = current.trim();
      if (candidate) {
        segments.push(candidate);
      }
      current = '';
      // Skip following spaces
      while (i + 1 < para.length && /\s/.test(para[i + 1])) {
        i++;
      }
    }

    const tail = current.trim();
    if (tail) {
      // Check if tail itself has a colon before a closing prompt
      const tailColon = tail.match(/^(.*?:)\s+(.+)$/);
      if (tailColon && isClosingPromptSentence(tailColon[2])) {
        segments.push(tailColon[1].trim());
        segments.push(tailColon[2].trim());
      } else {
        // Also catch closing prompts glued directly after a comma or mid-clause word
        // (e.g., "...is a treaty that How many of the above statements are correct?",
        // "...Zonal Councils How many of the above are Constitutional Bodies?",
        // "...अधिसूचित कर देती है, तो उपर्युक्त में से कितने कथन सही हैं?")
        const gluedClosing = tail.match(
          /^([\s\S]+?)\s+((?:Which\s+(?:one\s+)?of\s+the\s+(?:statements?\s+|pairs?\s+|rows?\s+|items?\s+)?(?:given\s+)?above|Which\s+one\s+of\s+the\s+following\s+(?:is|are|is\/are)\s+correct\s+(?:in\s+respect\s+of|with\s+respect\s+to|regarding)\s+the\s+above|(?:In\s+|Among\s+|For\s+|From\s+)?How\s+many\s+of\s+(?:the\s+above|them|the\s+statements|the\s+pairs|the\s+rows|these)|Select\s+the\s+correct\s+answer\s+using\s+the\s+code|Arrange\s+the\s+above|What\s+is\s+the\s+correct\s+(?:chronological\s+|north-to-south\s+|south-to-north\s+|east-to-west\s+|west-to-east\s+)?(?:sequence|order)\s+of\s+the\s+above|उपर्युक्त\s+(?:कथनों|युग्मों|में\s+से)|ऊपर\s+दिए\s+गए|इनमें\s+से\s+(?:कितने|कौन)|नीचे\s+दिए\s+गए\s+कूट)[\s\S]*)$/i
        );
        if (gluedClosing && isClosingPromptSentence(gluedClosing[2])) {
          segments.push(gluedClosing[1].trim());
          segments.push(gluedClosing[2].trim());
        } else {
          segments.push(tail);
        }
      }
    }
  }

  return segments;
}

/**
 * Normalize an opening stem that immediately precedes statement cards:
 * converts a trailing period/danda on a standard intro phrase ("Consider the following statements.")
 * into a clean colon ("Consider the following statements:").
 */
function polishOpeningBeforeStatements(opening: string): string {
  const trimmed = opening.trim();
  if (!trimmed) return '';

  // Convert trailing "." or "।" to ":" for introductory stems introducing statements/pairs/items
  if (/[.।]$/.test(trimmed)) {
    const looksLikeIntro =
      /\b(?:consider the following|following statements?|following pairs?|following information|following countries|following items|following rivers|following regions|following hills|following sites|following organizations|following missions|following features|following characteristics)\b/i.test(
        trimmed
      ) ||
      /(?:विचार\s+कीजिए|निम्नलिखित\s+(?:कथनों|युग्मों|जानकारी|पर))/.test(
        trimmed
      );
    if (looksLikeIntro) {
      return trimmed.replace(/[.।]$/, ':');
    }
  }

  return trimmed;
}

/**
 * Infer a clean contextual intro when a stored question_text contains ONLY
 * a closing interrogative (e.g., "Which of the statements given above is/are correct?").
 */
function inferFallbackOpeningStem(closingPrompt: string, isHindi: boolean): string {
  const lower = closingPrompt.toLowerCase();

  if (isHindi) {
    if (closingPrompt.includes('युग्म') || closingPrompt.includes('जोड़')) {
      return 'निम्नलिखित युग्मों पर विचार कीजिए:';
    }
    if (closingPrompt.includes('पंक्ति') || closingPrompt.includes('जानकारी')) {
      return 'निम्नलिखित जानकारी पर विचार कीजिए:';
    }
    if (closingPrompt.includes('कथन')) {
      return 'निम्नलिखित कथनों पर विचार कीजिए:';
    }
    return 'निम्नलिखित पर विचार कीजिए:';
  }

  if (/\bpairs?\b/.test(lower)) {
    return 'Consider the following pairs:';
  }
  if (/\brows?\b/.test(lower) || /\binformation\b/.test(lower)) {
    return 'Consider the following information:';
  }
  if (/\bstatements?\b/.test(lower)) {
    return 'Consider the following statements:';
  }
  return 'Consider the following:';
}

/**
 * Split a stem into { openingStem, closingPrompt } when statements exist.
 * Never strips contextual/conditional premise sentences.
 */
function splitOpeningAndClosing(
  cleanedStem: string,
  isHindi: boolean
): { openingStem: string; closingPrompt: string | null } {
  if (!cleanedStem) {
    return {
      openingStem: isHindi
        ? 'निम्नलिखित कथनों पर विचार कीजिए:'
        : 'Consider the following statements:',
      closingPrompt: null,
    };
  }

  const segments = splitStemIntoSegments(cleanedStem);
  if (segments.length === 0) {
    return { openingStem: cleanedStem, closingPrompt: null };
  }

  // Peel closing interrogative / code-instruction sentences from the end
  let splitIdx = segments.length;
  while (splitIdx > 0 && isClosingPromptSentence(segments[splitIdx - 1])) {
    splitIdx--;
  }

  if (splitIdx === segments.length) {
    // No closing prompt embedded in stem — entire text is the opening stem
    return {
      openingStem: polishOpeningBeforeStatements(cleanedStem),
      closingPrompt: null,
    };
  }

  const closingSegments = segments.slice(splitIdx);
  const openingSegments = segments.slice(0, splitIdx);
  const closingPrompt = closingSegments.join(' ').trim();

  if (openingSegments.length === 0) {
    // Entire stored stem was only a closing interrogative ("Which of the statements given above...")
    return {
      openingStem: inferFallbackOpeningStem(closingPrompt, isHindi),
      closingPrompt,
    };
  }

  const openingStem = polishOpeningBeforeStatements(openingSegments.join(' '));
  return {
    openingStem,
    closingPrompt,
  };
}

/**
 * Fallback parser for legacy questions where `statements` is empty (`[]`),
 * yet `question_text` embeds inline statements such as:
 * - `Statement-I: ... Statement-II: ... Statement-III: ...` (EN)
 * - `Statement-1: ... Statement-2: ...` (EN)
 * - `कथन-I: ... कथन-II: ...` / `कथन-1: ... कथन-2: ...` (HI)
 * - `I. ... II. ... III. ...` (short or long Roman list items)
 * - `1. ... 2. ... 3. ...` (Arabic numbered list items)
 * Never drops the opening premise before Statement-I / I. / 1.
 */
function tryExtractInlineStatements(
  cleanedStem: string
): {
  stemWithoutStatements: string;
  extracted: QuestionStatement[];
} | null {
  if (!cleanedStem || cleanedStem.length < 25) return null;

  type MarkerKind =
    | 'STMT_ROMAN_EN'
    | 'STMT_ARABIC_EN'
    | 'STMT_ROMAN_HI'
    | 'STMT_ARABIC_HI'
    | 'ROMAN_DOT'
    | 'ARABIC_DOT';

  const candidates: {
    kind: MarkerKind;
    detectRe: RegExp;
    markerRe: RegExp;
    expectedOrder: string[];
    idPrefix: string;
  }[] = [
    {
      kind: 'STMT_ROMAN_EN',
      detectRe:
        /(?:^|[\n:]|\s)Statement[\s-]+(I)\s*[:–—-]\s*([\s\S]+?)(?=(?:[\n]|\s)Statement[\s-]+II\s*[:–—-])/i,
      markerRe:
        /(?:^|[\n:]|\s)(Statement[\s-]+(I|II|III|IV|V|VI)\s*[:–—-]\s*)/gi,
      expectedOrder: ['I', 'II', 'III', 'IV', 'V', 'VI'],
      idPrefix: 'S-',
    },
    {
      kind: 'STMT_ARABIC_EN',
      detectRe:
        /(?:^|[\n:]|\s)Statement[\s-]+(1)\s*[:–—-]\s*([\s\S]+?)(?=(?:[\n]|\s)Statement[\s-]+2\s*[:–—-])/i,
      markerRe: /(?:^|[\n:]|\s)(Statement[\s-]+([1-6])\s*[:–—-]\s*)/gi,
      expectedOrder: ['1', '2', '3', '4', '5', '6'],
      idPrefix: 'S-',
    },
    {
      kind: 'STMT_ROMAN_HI',
      detectRe:
        /(?:^|[\n:]|\s)कथन[\s-]+(I)\s*[:–—-]\s*([\s\S]+?)(?=(?:[\n]|\s)कथन[\s-]+II\s*[:–—-])/,
      markerRe:
        /(?:^|[\n:]|\s)(कथन[\s-]+(I|II|III|IV|V|VI)\s*[:–—-]\s*)/g,
      expectedOrder: ['I', 'II', 'III', 'IV', 'V', 'VI'],
      idPrefix: 'S-',
    },
    {
      kind: 'STMT_ARABIC_HI',
      detectRe:
        /(?:^|[\n:]|\s)कथन[\s-]+(1)\s*[:–—-]\s*([\s\S]+?)(?=(?:[\n]|\s)कथन[\s-]+2\s*[:–—-])/,
      markerRe: /(?:^|[\n:]|\s)(कथन[\s-]+([1-6])\s*[:–—-]\s*)/g,
      expectedOrder: ['1', '2', '3', '4', '5', '6'],
      idPrefix: 'S-',
    },
    {
      kind: 'ROMAN_DOT',
      detectRe:
        /(?:^|[\n:]|\s)(I)[.)]\s+([\s\S]+?)(?=(?:[\n]|\s)II[.)]\s+)/,
      markerRe: /(?:^|[\n:]|\s)((I|II|III|IV|V|VI)[.)]\s+)/g,
      expectedOrder: ['I', 'II', 'III', 'IV', 'V', 'VI'],
      idPrefix: '',
    },
    {
      kind: 'ARABIC_DOT',
      detectRe:
        /(?:^|[\n:]|\s)(1)[.)]\s+([\s\S]+?)(?=(?:[\n]|\s)2[.)]\s+)/,
      markerRe: /(?:^|[\n:]|\s)(([1-6])[.)]\s+)/g,
      expectedOrder: ['1', '2', '3', '4', '5', '6'],
      idPrefix: '',
    },
  ];

  const chosen = candidates.find((c) => c.detectRe.test(cleanedStem));
  if (!chosen) return null;

  const matches: { id: string; start: number; textStart: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = chosen.markerRe.exec(cleanedStem)) !== null) {
    const token = m[2].toUpperCase();
    const nextExpected = chosen.expectedOrder[matches.length];
    if (token === nextExpected) {
      const markerToken = m[1];
      const offsetWithinFull = m[0].indexOf(markerToken);
      const markerStart =
        offsetWithinFull >= 0 ? m.index + offsetWithinFull : m.index;
      matches.push({
        id: `${chosen.idPrefix}${token}`,
        start: markerStart,
        textStart: m.index + m[0].length,
      });
    }
  }

  // Require at least 2 sequential items to avoid false positives
  if (matches.length < 2) return null;

  const beforeFirst = cleanedStem.slice(0, matches[0].start).trim();
  const lastMatch = matches[matches.length - 1];
  const tailAfterLastMarker = cleanedStem.slice(lastMatch.textStart).trim();

  // Separate any trailing closing prompt from the last statement's body
  const tailSegments = splitStemIntoSegments(tailAfterLastMarker);
  let tailSplitIdx = tailSegments.length;
  while (
    tailSplitIdx > 0 &&
    isClosingPromptSentence(tailSegments[tailSplitIdx - 1])
  ) {
    tailSplitIdx--;
  }

  // Guard: Statement-I/II markers are always unambiguous UPSC statement blocks;
  // for plain Roman/Arabic list markers require either an opening intro OR a closing prompt.
  const isExplicitStatementLabel =
    chosen.kind === 'STMT_ROMAN_EN' ||
    chosen.kind === 'STMT_ARABIC_EN' ||
    chosen.kind === 'STMT_ROMAN_HI' ||
    chosen.kind === 'STMT_ARABIC_HI';

  const hasOpeningContext =
    beforeFirst.length > 0 &&
    (/(?:consider|following|reference|निम्नलिखित|विचार)/i.test(beforeFirst) ||
      /:$/.test(beforeFirst));
  const hasClosingAfter = tailSplitIdx < tailSegments.length;

  if (!isExplicitStatementLabel && !hasOpeningContext && !hasClosingAfter) {
    return null;
  }

  const lastStmtText =
    tailSplitIdx > 0 ? tailSegments.slice(0, tailSplitIdx).join(' ').trim() : '';
  const closingText =
    tailSplitIdx < tailSegments.length
      ? tailSegments.slice(tailSplitIdx).join(' ').trim()
      : '';

  if (!lastStmtText) return null;

  const extracted: QuestionStatement[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].textStart;
    const end = i + 1 < matches.length ? matches[i + 1].start : undefined;
    const rawBody =
      end !== undefined ? cleanedStem.slice(start, end).trim() : lastStmtText;
    if (!rawBody) return null;
    extracted.push({
      id: matches[i].id,
      text: rawBody,
    });
  }

  const combinedStem = [beforeFirst, closingText].filter(Boolean).join('\n');
  return {
    stemWithoutStatements: combinedStem,
    extracted,
  };
}

/**
 * Format a Question object for rendering across QuizPlayer, InlinePracticeRunner,
 * TestHub preview, MapQuizEngine, QuestionReviewSection, MistakeVault, and InlineAuditReport.
 *
 * Guarantees:
 * 1. Opening context/premise is NEVER stripped and always renders ABOVE the statements.
 * 2. Closing interrogatives ("Which of the statements given above is/are correct?",
 *    "How many of the above...", Hindi equivalents) render BELOW the statements.
 * 3. Stray whitespace before punctuation ("statements .", "कीजिए ।") is cleaned.
 * 4. Statement text is cleaned while respecting conditional clause continuations.
 */
type QuestionFormatInput = Pick<
  Question,
  'question_text' | 'question_text_hi' | 'statements' | 'statements_hi'
> & {
  question_text_en?: string | null;
  english_text?: string | null;
  stem_en?: string | null;
  statements_en?: QuestionStatement[] | null;
};

function resolveCleanEnglishStem(question: QuestionFormatInput): string {
  const primary = question.question_text ?? '';
  if (!DEVANAGARI_RE.test(primary)) {
    return primary;
  }

  const candidates: Array<string | null | undefined> = [
    question.question_text_en,
    question.english_text,
    question.stem_en,
    // Guard against swapped EN/HI columns where question_text_hi holds clean English
    question.question_text_hi,
  ];

  for (const candidate of candidates) {
    if (
      typeof candidate === 'string' &&
      candidate.trim().length > 0 &&
      !DEVANAGARI_RE.test(candidate)
    ) {
      return candidate;
    }
  }

  return primary;
}

function resolveCleanEnglishStatements(
  question: QuestionFormatInput
): QuestionStatement[] {
  const primary = Array.isArray(question.statements) ? question.statements : [];
  const primaryHasHindi = primary.some((s) => DEVANAGARI_RE.test(s.text));
  if (!primaryHasHindi) {
    return primary;
  }

  if (
    Array.isArray(question.statements_en) &&
    question.statements_en.length === primary.length &&
    !question.statements_en.some((s) => DEVANAGARI_RE.test(s.text))
  ) {
    return question.statements_en;
  }

  if (
    Array.isArray(question.statements_hi) &&
    question.statements_hi.length === primary.length &&
    !question.statements_hi.some((s) => DEVANAGARI_RE.test(s.text))
  ) {
    return question.statements_hi.map((hiStmt, idx) => ({
      ...primary[idx],
      ...hiStmt,
      is_correct:
        typeof hiStmt.is_correct === 'boolean'
          ? hiStmt.is_correct
          : primary[idx]?.is_correct,
    }));
  }

  return primary;
}

export function formatQuestionForDisplay(
  question: QuestionFormatInput,
  lang: Language
): FormattedQuestionDisplay {
  const wantHi = lang === 'hi';
  const hasHiStem =
    wantHi &&
    typeof question.question_text_hi === 'string' &&
    question.question_text_hi.trim().length > 0;
  const resolvedEnStem = resolveCleanEnglishStem(question);
  const rawStem = hasHiStem ? question.question_text_hi! : resolvedEnStem;

  const cleanedStem = cleanQuestionPunctuation(rawStem);
  const isHindiStem = DEVANAGARI_RE.test(cleanedStem);

  const rawEnStatements = resolveCleanEnglishStatements(question);
  const rawHiStatements =
    Array.isArray(question.statements_hi) && question.statements_hi.length > 0
      ? question.statements_hi
      : null;

  let workingStem = cleanedStem;
  let enStatements = rawEnStatements;
  let hiStatements = rawHiStatements;

  // If `statements` is already populated but `question_text` duplicates the exact
  // inline numbered/Roman list, strip only the duplicated list while preserving
  // the opening premise and closing prompt.
  if (enStatements.length > 0) {
    const dupInline = tryExtractInlineStatements(cleanedStem);
    if (dupInline && dupInline.extracted.length === enStatements.length) {
      workingStem = dupInline.stemWithoutStatements;
    }
  }

  // Fallback: if stored statements array is empty, safely extract inline numbered/Roman items
  if (enStatements.length === 0) {
    const inlineParsed = tryExtractInlineStatements(cleanedStem);
    if (inlineParsed) {
      workingStem = inlineParsed.stemWithoutStatements;
      if (isHindiStem) {
        hiStatements = inlineParsed.extracted;
        // Also parse EN if different so StatementTracker has aligned IDs
        const enParsed = tryExtractInlineStatements(
          cleanQuestionPunctuation(question.question_text)
        );
        enStatements = enParsed ? enParsed.extracted : inlineParsed.extracted;
      } else {
        enStatements = inlineParsed.extracted;
        if (
          typeof question.question_text_hi === 'string' &&
          question.question_text_hi.trim().length > 0
        ) {
          const hiParsed = tryExtractInlineStatements(
            cleanQuestionPunctuation(question.question_text_hi)
          );
          if (hiParsed) {
            hiStatements = hiParsed.extracted;
          }
        }
      }
    }
  }

  const hasStatements = enStatements.length > 0;

  if (!hasStatements) {
    return {
      openingStem: workingStem,
      closingPrompt: null,
      statements: [],
      statementsHi: null,
      displayStatements: [],
      hasStatements: false,
      isHindiStem,
      isHindiStatements: false,
      hasUnexpectedHindiInEn: !wantHi && DEVANAGARI_RE.test(workingStem),
    };
  }

  const { openingStem, closingPrompt } = splitOpeningAndClosing(
    workingStem,
    isHindiStem
  );
  const clauseContinuation = isConditionalClauseOpening(openingStem);

  const cleanedEnStatements: QuestionStatement[] = enStatements.map((s) => ({
    ...s,
    id: String(s.id).trim(),
    text: cleanStatementText(s.text, {
      isClauseContinuation: clauseContinuation,
    }),
  }));

  const cleanedHiStatements: QuestionStatement[] | null = hiStatements
    ? hiStatements.map((s) => ({
        ...s,
        id: String(s.id).trim(),
        text: cleanStatementText(s.text, {
          isClauseContinuation: clauseContinuation,
        }),
      }))
    : null;

  const useHiStatements =
    wantHi &&
    cleanedHiStatements !== null &&
    cleanedHiStatements.length > 0;

  const displayStatements: QuestionStatement[] = cleanedEnStatements.map(
    (stmt, idx) => {
      if (!useHiStatements || !cleanedHiStatements) return stmt;
      const hiMatch =
        cleanedHiStatements.find((h) => h.id === stmt.id) ??
        cleanedHiStatements[idx];
      if (hiMatch && hiMatch.text.length > 0) {
        return {
          ...stmt,
          text: hiMatch.text,
        };
      }
      return stmt;
    }
  );

  const isHindiStatements = displayStatements.some((s) =>
    DEVANAGARI_RE.test(s.text)
  );
  const hasUnexpectedHindiInEn =
    !wantHi &&
    (DEVANAGARI_RE.test(openingStem) ||
      (closingPrompt !== null && DEVANAGARI_RE.test(closingPrompt)) ||
      isHindiStatements);

  return {
    openingStem,
    closingPrompt,
    statements: cleanedEnStatements,
    statementsHi: cleanedHiStatements,
    displayStatements,
    hasStatements: true,
    isHindiStem,
    isHindiStatements,
    hasUnexpectedHindiInEn,
  };
}
