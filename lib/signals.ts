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
      'Absolute words (only, all, never, always, none, mandatory, constitutionally binding) or overly wide claims often invalidate a statement.',
    shortRuleHi:
      'केवल, सभी, कभी नहीं, अनिवार्य जैसे अतिवादी शब्द अक्सर कथन को गलत बनाते हैं।',
  },
  FACT_DATA_SWAP_TRAP: {
    code: 'FACT_DATA_SWAP_TRAP',
    kind: 'TRAP',
    labelEn: 'Fact, Data & Swap Trap',
    labelHi: 'डेटा और अदला-बदली ट्रैप',
    shortRuleEn:
      "Watch for swapped lists/bodies, wrong ministry/agency names, exact figures, or 'Constitution defines/classifies' claims.",
    shortRuleHi:
      "गलत मंत्रालय/संस्था, सूची की अदला-बदली, सटीक आंकड़े या 'संविधान परिभाषित करता है' जैसे दावे अक्सर ट्रैप होते हैं।",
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

type SignalQuestionInput = Pick<
  Question,
  | 'signal_tags'
  | 'question_text'
  | 'statements'
  | 'options'
  | 'trap_keywords'
  | 'subject'
  | 'selection_tier'
> & {
  topic?: string | null;
  explanation?: string | null;
};

/**
 * Determine whether `TECH_ECOLOGY_SCHEME_SCOPE` is domain-compatible with a question.
 *
 * STRICT SUBJECT GUARDRAIL:
 * - Allowed ONLY for Science & Tech, Environment & Ecology, or genuine Government Schemes.
 * - NEVER allowed on Polity, History, Art & Culture, or pure Constitutional questions
 *   (e.g., Finance Commission / Article 280, Schedules, Parliament, Fundamental Rights, Judiciary).
 */
export function isTechEcologySchemeCompatible(q: SignalQuestionInput): boolean {
  const subject = (q.subject ?? '').toLowerCase();
  const topic = (q.topic ?? '').toLowerCase();
  const stemAndStmts = [
    q.question_text ?? '',
    ...(q.statements?.map((s) => s.text) ?? []),
  ]
    .join(' ')
    .toLowerCase();

  // Hard block on Polity, History, Art & Culture, and pure Constitutional subjects/topics
  const isPolityOrHistorySubject =
    /\b(?:polity|constitution|constitutional|governance|history|ancient|medieval|modern india|art\s*(?:&|and)\s*culture|heritage)\b/i.test(
      subject
    );
  if (isPolityOrHistorySubject) {
    return false;
  }

  const isPureConstitutionalContent =
    /\b(?:constitution of india|article\s+\d+|fifth schedule|sixth schedule|seventh schedule|eighth schedule|tenth schedule|finance commission|election commission|union list|state list|concurrent list|lok sabha|rajya sabha|money bill|anti-defection|fundamental rights?|directive principles?|supreme court|high court|president of india|governor|panchayati raj|inter-state council|zonal councils?)\b/i.test(
      `${topic} ${stemAndStmts}`
    );
  if (isPureConstitutionalContent) {
    return false;
  }

  // Positive domain match: Science & Tech, Environment & Ecology, or Government Schemes
  const isSciTechOrEnvSubject =
    /\b(?:science|tech|technology|environment|ecology|biodiversity|climate|schemes?|government schemes?)\b/i.test(
      subject
    );
  if (isSciTechOrEnvSubject) {
    return true;
  }

  // Allow Government Schemes specifically when subject is Economy / Social / Current Affairs
  // AND the question explicitly discusses a government welfare scheme / yojana / mission
  const isExplicitSchemeQuestion =
    /\b(?:yojana|abhiyan|pradhan mantri|pm[-\s][a-z]+|national\s+[a-z]+\s+mission|flagship\s+scheme|welfare\s+scheme|government\s+scheme|central\s+sector\s+scheme|centrally\s+sponsored\s+scheme)\b/i.test(
      `${topic} ${stemAndStmts}`
    );

  return isExplicitSchemeQuestion;
}

/**
 * Strict compatibility check enforced on BOTH explicit seed `signal_tags` and heuristics.
 */
export function isSignalCompatibleWithQuestion(
  code: SignalCode,
  q: SignalQuestionInput
): boolean {
  if (code === 'TECH_ECOLOGY_SCHEME_SCOPE') {
    return isTechEcologySchemeCompatible(q);
  }
  return true;
}

export function getQuestionSignals(q: SignalQuestionInput): SignalCode[] {
  // Step 1: Explicit valid & subject-compatible signal_tags (deduplicated, max 2)
  if (Array.isArray(q.signal_tags) && q.signal_tags.length > 0) {
    const explicit: SignalCode[] = [];
    for (const raw of q.signal_tags) {
      if (
        isValidSignalCode(raw) &&
        isSignalCompatibleWithQuestion(raw, q) &&
        !explicit.includes(raw)
      ) {
        explicit.push(raw);
        if (explicit.length >= 2) break;
      }
    }
    if (explicit.length > 0) {
      return explicit;
    }
  }

  // Step 2: High-confidence deterministic heuristic analysis (strictly scoped to stem + statements)
  const stemAndStmts = [
    q.question_text ?? '',
    ...(q.statements?.map((s) => s.text) ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const optsText = (q.options?.map((o) => o.text) ?? [])
    .join(' ')
    .toLowerCase();

  const matched: SignalCode[] = [];
  const pushUnique = (code: SignalCode) => {
    if (
      matched.length < 2 &&
      !matched.includes(code) &&
      isSignalCompatibleWithQuestion(code, q)
    ) {
      matched.push(code);
    }
  };

  // 1. Extreme / Absolute Qualifier Trap (strictly in stem/statements — NEVER from "only one" options)
  const stemWithoutBoilerplate = stemAndStmts
    .replace(/\bhow many of the (?:above|statements|pairs)[^?]*\??/gi, '')
    .replace(/\bwhich (?:one )?of the (?:following|statements|above)[^?]*\??/gi, '');

  if (
    /\b(?:only|solely|exclusively|always|never|none|mandatory|mandatorily|constitutionally binding|binding on|entirely|completely|totally|total administration|loses its executive power|without any exception|unconditionally|automatically|cannot be challenged|steadily|consistently|all\s+(?:states?|citizens?|members?|cases?|countries|species|rivers))\b/i.test(
      stemWithoutBoilerplate
    )
  ) {
    pushUnique('EXTREME_SCOPE_TRAP');
  }

  // 2. Fact, Data & Swap Trap (bodies, schedules, lists, ministries, exact stats/years, Constitution defines)
  if (
    /(?:constitution of india\s+(?:defines|classifies|prescribes|exempts|mentions|provides)|ministry of|department of|union list|state list|concurrent list|union subject|state subject|fifth schedule|sixth schedule|seventh schedule|article\s+\d+|finance commission|election commission|reserve bank of india|niti aayog|united nations|\b\d+(?:\.\d+)?%|\b(?:18|19|20)\d{2}\b|contemporar)/i.test(
      stemAndStmts
    )
  ) {
    pushUnique('FACT_DATA_SWAP_TRAP');
  }

  // 3. Contrast & Flawed Reason
  if (
    /\b(?:whereas|while|but not|rather than|because|due to|unlike)\b/i.test(
      stemAndStmts
    )
  ) {
    pushUnique('CONTRAST_FLAWED_REASON');
  }

  // 4. Tech, Ecology & Scheme Scope (STRICT subject guardrail + word-boundary safe — no "ai" inside "Chairman"/"maintain"!)
  if (
    isTechEcologySchemeCompatible(q) &&
    /\b(?:artificial intelligence|generative ai|ai|machine learning|blockchain|quantum|biotechnology|nanotechnology|satellite|isro|drone|green hydrogen|hydrogen|pollution|microplastic|climate change|biodiversity|ecosystem|wetland|wildlife|species|carbon capture|yojana|abhiyan|pradhan mantri|mission|scheme)\b/i.test(
      stemAndStmts
    )
  ) {
    pushUnique('TECH_ECOLOGY_SCHEME_SCOPE');
  }

  // 5. Option & Pair Structure (only for genuine Statement-I/II explanation or How-many-pairs formats)
  if (
    /(?:how many of the above\s+pairs|correctly matched|statement[\s-]*i\b.*statement[\s-]*ii\b|correct explanation of statement)/i.test(
      `${stemAndStmts} ${optsText}`
    )
  ) {
    pushUnique('OPTION_PAIR_STRUCTURE');
  }

  // 6. Balanced & Possibility Clue (only when explicit moderate possibility qualifiers appear in statements)
  if (
    q.statements &&
    q.statements.length > 0 &&
    /\b(?:can be used|may be|might be|some of the|one of the|has the potential to)\b/i.test(
      stemWithoutBoilerplate
    )
  ) {
    pushUnique('BALANCED_POSSIBILITY_CLUE');
  }

  // 7. Pure Rote — Smart Skip (only for statement-less BOUNCER one-liners)
  if (
    q.selection_tier === 'BOUNCER' &&
    (!q.statements || q.statements.length === 0)
  ) {
    pushUnique('PURE_ROTE_SMART_SKIP');
  }

  // If no high-confidence compatible signal genuinely applies, return [] so the UI omits the card cleanly
  return matched;
}
