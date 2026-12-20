import type { Question } from '@/types/diagnostic';

export type SignalCode =
  | 'EXTREME_SCOPE_TRAP'
  | 'FACT_DATA_SWAP_TRAP'
  | 'CONTRAST_FLAWED_REASON'
  | 'BALANCED_POSSIBILITY_CLUE'
  | 'OPTION_PAIR_STRUCTURE'
  | 'TECH_ECOLOGY_SCHEME_SCOPE'
  | 'ROOT_WORD_HINDI_CLUE'
  | 'PURE_ROTE_SMART_SKIP';

export type SignalKind = 'TRAP' | 'CLUE' | 'SKIP';

export interface SignalDefinition {
  code: SignalCode;
  kind: SignalKind;
  labelEn: string;
  labelHi: string;
  shortRuleEn: string;
  shortRuleHi: string;
}

export const GOLDEN_RULE = {
  en: 'Knowledge first → Logic second → Signal last',
  hi: 'पहले ज्ञान → फिर तर्क → अंत में सिग्नल',
} as const;

export const SIGNAL_DEFINITIONS: Record<SignalCode, SignalDefinition> = {
  EXTREME_SCOPE_TRAP: {
    code: 'EXTREME_SCOPE_TRAP',
    kind: 'TRAP',
    labelEn: 'Extreme & Scope Trap',
    labelHi: 'अतिवादी शब्द ट्रैप',
    shortRuleEn:
      'Absolute words (only, all, never, always, none, mandatory) or overly wide claims often invalidate a statement.',
    shortRuleHi:
      'केवल, सभी, कभी नहीं, अनिवार्य जैसे अतिवादी शब्द अक्सर कथन को गलत बनाते हैं।',
  },
  FACT_DATA_SWAP_TRAP: {
    code: 'FACT_DATA_SWAP_TRAP',
    kind: 'TRAP',
    labelEn: 'Fact, Data & Swap Trap',
    labelHi: 'डेटा और अदला-बदली ट्रैप',
    shortRuleEn:
      "Watch for swapped definitions, wrong ministry/agency names, exact figures, or 'Constitution defines/classifies' claims.",
    shortRuleHi:
      "गलत मंत्रालय/संस्था, सटीक आंकड़े, उलटी परिभाषाएँ या 'संविधान परिभाषित करता है' जैसे दावे अक्सर ट्रैप होते हैं।",
  },
  CONTRAST_FLAWED_REASON: {
    code: 'CONTRAST_FLAWED_REASON',
    kind: 'TRAP',
    labelEn: 'Contrast & Flawed Reason',
    labelHi: 'विरोधाभास और गलत तर्क',
    shortRuleEn:
      "Juxtapositions using 'while/whereas/but not' or forced 'because/due to' justifications frequently flip facts.",
    shortRuleHi:
      "'जबकि/परंतु नहीं' वाली तुलनाएँ या ज़बरदस्ती का कारण अक्सर तथ्यों को उलट देते हैं।",
  },
  BALANCED_POSSIBILITY_CLUE: {
    code: 'BALANCED_POSSIBILITY_CLUE',
    kind: 'CLUE',
    labelEn: 'Balanced & Possibility Clue',
    labelHi: 'संभावना और संतुलित भाषा',
    shortRuleEn:
      "Moderate qualifiers like 'can, may, some, many, one of the' signal open possibilities and are often valid.",
    shortRuleHi:
      "'सकता है, कुछ, कई, उनमें से एक' जैसे संतुलित शब्द संभावना दिखाते हैं और अक्सर सही होते हैं।",
  },
  OPTION_PAIR_STRUCTURE: {
    code: 'OPTION_PAIR_STRUCTURE',
    kind: 'CLUE',
    labelEn: 'Option & Pair Structure',
    labelHi: 'ऑप्शन और पेयर पैटर्न',
    shortRuleEn:
      'Closely paired/opposite options, 3/4/5-pair distributions, and Statement I–II structure narrow down choices.',
    shortRuleHi:
      'मिलते-जुलते या उलटे ऑप्शन, पेयर पैटर्न और कथन I–II की संरचना सही विकल्प तक पहुँचने में मदद करती है।',
  },
  TECH_ECOLOGY_SCHEME_SCOPE: {
    code: 'TECH_ECOLOGY_SCHEME_SCOPE',
    kind: 'CLUE',
    labelEn: 'Tech, Ecology & Scheme Scope',
    labelHi: 'टेक, पर्यावरण और योजना',
    shortRuleEn:
      'Emerging tech applications, pollution sources, and broad welfare scheme objectives usually allow inclusive options.',
    shortRuleHi:
      'नई तकनीक के उपयोग, प्रदूषण स्रोत और सरकारी योजनाओं के मूल उद्देश्य अक्सर व्यापक होते हैं।',
  },
  ROOT_WORD_HINDI_CLUE: {
    code: 'ROOT_WORD_HINDI_CLUE',
    kind: 'CLUE',
    labelEn: 'Root-Word & Hindi Clue',
    labelHi: 'शब्द-अर्थ और हिंदी क्लू',
    shortRuleEn:
      'Breaking technical/historical terms into root words or checking the Hindi translation reveals direct meaning.',
    shortRuleHi:
      'कठिन शब्दों को तोड़कर अर्थ निकालना या हिंदी अनुवाद पढ़ना सीधा हिंट देता है।',
  },
  PURE_ROTE_SMART_SKIP: {
    code: 'PURE_ROTE_SMART_SKIP',
    kind: 'SKIP',
    labelEn: 'Pure Rote — Smart Skip',
    labelHi: 'रट्टा सवाल (स्किप सिग्नल)',
    shortRuleEn:
      'Purely factual one-liners with zero logical clues carry high -0.66 risk—skip if unknown.',
    shortRuleHi:
      'बिना लॉजिक वाले शुद्ध रट्टा सवालों पर तुक्का लगाने से -0.66 का खतरा होता है—न पता हो तो छोड़ें।',
  },
};

export const ALL_SIGNAL_CODES: SignalCode[] = Object.keys(
  SIGNAL_DEFINITIONS
) as SignalCode[];

function isValidSignalCode(value: string): value is SignalCode {
  return Object.prototype.hasOwnProperty.call(SIGNAL_DEFINITIONS, value);
}

export function getQuestionSignals(
  q: Pick<
    Question,
    | 'signal_tags'
    | 'question_text'
    | 'statements'
    | 'options'
    | 'trap_keywords'
    | 'subject'
    | 'selection_tier'
  >
): SignalCode[] {
  // Step 1: Explicit valid signal_tags (deduplicated, max 2)
  if (Array.isArray(q.signal_tags) && q.signal_tags.length > 0) {
    const explicit: SignalCode[] = [];
    for (const raw of q.signal_tags) {
      if (isValidSignalCode(raw) && !explicit.includes(raw)) {
        explicit.push(raw);
        if (explicit.length >= 2) break;
      }
    }
    if (explicit.length > 0) {
      return explicit;
    }
  }

  // Step 2: Deterministic heuristic fallback (max 2 in priority order)
  const fullText = [
    q.question_text,
    ...(q.statements?.map((s) => s.text) ?? []),
    ...(q.trap_keywords ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const optsText = (q.options?.map((o) => o.text) ?? [])
    .join(' ')
    .toLowerCase();

  const matched: SignalCode[] = [];
  const pushUnique = (code: SignalCode) => {
    if (matched.length < 2 && !matched.includes(code)) {
      matched.push(code);
    }
  };

  if (
    /\b(only|all|never|always|none|mandatory|exclusively|entirely|cannot|steadily|consistently|main focus|recently)\b/.test(
      fullText
    )
  ) {
    pushUnique('EXTREME_SCOPE_TRAP');
  }

  if (
    /(constitution of india (defines|classifies|prescribes|exempts)|ministry of|reserve bank of india|united nations|\b\d+(\.\d+)?%|\b(19|20)\d{2}\b|contemporar)/.test(
      fullText
    )
  ) {
    pushUnique('FACT_DATA_SWAP_TRAP');
  }

  if (/\b(whereas|while|but not|because|due to)\b/.test(fullText)) {
    pushUnique('CONTRAST_FLAWED_REASON');
  }

  if (
    /(how many of the above|pairs|statement-i|statement-ii|only one|only two)/.test(
      `${fullText} ${optsText}`
    )
  ) {
    pushUnique('OPTION_PAIR_STRUCTURE');
  }

  if (/\b(can|may|might|some|many|one of the)\b/.test(fullText)) {
    pushUnique('BALANCED_POSSIBILITY_CLUE');
  }

  if (
    /(science|tech|environment|ecology|pollution|hydrogen|blockchain|ai|scheme|yojana|mission)/.test(
      `${(q.subject || '').toLowerCase()} ${fullText}`
    )
  ) {
    pushUnique('TECH_ECOLOGY_SCHEME_SCOPE');
  }

  if (
    q.selection_tier === 'BOUNCER' &&
    (!q.statements || q.statements.length === 0)
  ) {
    pushUnique('PURE_ROTE_SMART_SKIP');
  }

  if (matched.length > 0) {
    return matched;
  }

  return q.selection_tier === 'BOUNCER'
    ? ['PURE_ROTE_SMART_SKIP']
    : ['BALANCED_POSSIBILITY_CLUE'];
}
