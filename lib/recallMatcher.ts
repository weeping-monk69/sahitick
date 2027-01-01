// Pure, deterministic Active Recall answer matcher & 4-option distractor engine
// Strict ES5-safe TypeScript (zero Map/Set iterator loops, zero `any`)

const MULTI_WORD_SUFFIXES: readonly string[] = [
  'biosphere reserve',
  'wildlife sanctuary',
  'national park',
  'tiger reserve',
  'bird sanctuary',
  'ramsar site',
  'river system',
  'river basin',
  'mountain pass',
];

const SINGLE_WORD_SUFFIXES: readonly string[] = [
  'wetland',
  'river',
  'lake',
  'pass',
  'la',
  'strait',
  'channel',
  'islands',
  'island',
  'hills',
  'range',
  'peak',
  'dam',
  'port',
  'harbour',
  'harbor',
  'np',
  'wls',
  'tr',
  'br',
];

const LEADING_DESCRIPTORS: readonly string[] = [
  'strait of ',
  'gulf of ',
  'bay of ',
  'sea of ',
  'lake ',
  'mount ',
  'mt ',
];

/**
 * Normalizes user or canonical location text for case-insensitive,
 * diacritic-stripped, punctuation-free matching (preserves Devanagari intact).
 */
export function normalizeRecallText(raw: string): string {
  if (!raw) return '';
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-–—'’.,()/:;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips common geographic descriptor suffixes (e.g., "national park", "river",
 * "lake", "pass", "tiger reserve") ONLY when doing so leaves >= 3 characters.
 */
export function stripLocationSuffixes(normalized: string): string {
  let current = normalized.trim();
  if (!current) return '';

  // Iteratively strip trailing multi-word and single-word suffixes while >= 3 chars remain
  let changed = true;
  while (changed) {
    changed = false;

    for (let i = 0; i < MULTI_WORD_SUFFIXES.length; i++) {
      const suffix = MULTI_WORD_SUFFIXES[i];
      const needle = ` ${suffix}`;
      if (current.endsWith(needle)) {
        const candidate = current.slice(0, current.length - needle.length).trim();
        if (candidate.length >= 3) {
          current = candidate;
          changed = true;
          break;
        }
      }
    }
    if (changed) continue;

    for (let i = 0; i < SINGLE_WORD_SUFFIXES.length; i++) {
      const suffix = SINGLE_WORD_SUFFIXES[i];
      const needle = ` ${suffix}`;
      if (current.endsWith(needle)) {
        const candidate = current.slice(0, current.length - needle.length).trim();
        if (candidate.length >= 3) {
          current = candidate;
          changed = true;
          break;
        }
      }
    }
  }

  return current;
}

function stripLeadingDescriptor(normalized: string): string {
  for (let i = 0; i < LEADING_DESCRIPTORS.length; i++) {
    const prefix = LEADING_DESCRIPTORS[i];
    if (normalized.startsWith(prefix)) {
      const rest = normalized.slice(prefix.length).trim();
      if (rest.length >= 3) return rest;
    }
  }
  return normalized;
}

/**
 * Computes standard Levenshtein edit distance between two normalized strings.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev: number[] = new Array<number>(n + 1);
  let curr: number[] = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      let best = del < ins ? del : ins;
      if (sub < best) best = sub;
      curr[j] = best;
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[n];
}

function addCandidateVariants(
  rawText: string,
  candidates: string[],
  seen: Set<string>
): void {
  const push = (val: string) => {
    const trimmed = val.trim();
    if (trimmed.length >= 2 && !seen.has(trimmed)) {
      seen.add(trimmed);
      candidates.push(trimmed);
    }
  };

  const fullNorm = normalizeRecallText(rawText);
  if (!fullNorm) return;

  push(fullNorm);

  const stripped = stripLocationSuffixes(fullNorm);
  push(stripped);

  const noLead = stripLeadingDescriptor(fullNorm);
  push(noLead);
  push(stripLocationSuffixes(noLead));
}

function buildTargetCandidates(target: {
  name: string;
  name_hi?: string | null;
  aliases?: string[] | null;
}): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  // 1. Full name + stripped forms
  addCandidateVariants(target.name, candidates, seen);

  // 2. Primary name with parenthetical annotations removed (e.g. "Deendayal Port (Kandla)" -> "deendayal")
  const withoutParens = target.name.replace(/\([^)]*\)/g, ' ').trim();
  if (withoutParens && withoutParens !== target.name) {
    addCandidateVariants(withoutParens, candidates, seen);
  }

  // 3. Extract parenthetical aliases (e.g. "Deendayal Port (Kandla)" -> "kandla")
  const parenRegex = /\(([^)]+)\)/g;
  let match: RegExpExecArray | null = parenRegex.exec(target.name);
  while (match !== null) {
    const inner = match[1];
    const parts = inner.split(/[,/;–—]/);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      if (part.length >= 3) {
        addCandidateVariants(part, candidates, seen);
      }
    }
    match = parenRegex.exec(target.name);
  }

  // 4. Split compound slash/en-dash dual names (e.g., "Nathu La / Jelep La" or "Ravi–Beas Rivers")
  if (/[–—/]/.test(withoutParens)) {
    const segments = withoutParens.split(/[–—/]/);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i].trim();
      if (seg.length >= 4) {
        addCandidateVariants(seg, candidates, seen);
      }
    }
  }

  // 5. Hindi name support
  if (target.name_hi) {
    addCandidateVariants(target.name_hi, candidates, seen);
    const hiNoParens = target.name_hi.replace(/\([^)]*\)/g, ' ').trim();
    if (hiNoParens && hiNoParens !== target.name_hi) {
      addCandidateVariants(hiNoParens, candidates, seen);
    }
  }

  // 6. Explicit aliases array if present
  if (Array.isArray(target.aliases)) {
    for (let i = 0; i < target.aliases.length; i++) {
      const alias = target.aliases[i];
      if (alias) {
        addCandidateVariants(alias, candidates, seen);
      }
    }
  }

  return candidates;
}

/**
 * Case-insensitive, suffix-smart, parenthetical-aware, typo-tolerant answer matcher.
 */
export function isRecallAnswerMatch(
  userInput: string,
  target: { name: string; name_hi?: string | null; aliases?: string[] | null }
): { matched: boolean; exact: boolean } {
  const normInput = normalizeRecallText(userInput);
  if (!normInput || normInput.length < 2) {
    return { matched: false, exact: false };
  }

  const strippedInput = stripLocationSuffixes(normInput);
  const noLeadInput = stripLocationSuffixes(stripLeadingDescriptor(normInput));
  const inputVariants: string[] = [normInput];
  if (strippedInput && strippedInput !== normInput) {
    inputVariants.push(strippedInput);
  }
  if (
    noLeadInput &&
    noLeadInput !== normInput &&
    noLeadInput !== strippedInput
  ) {
    inputVariants.push(noLeadInput);
  }

  const candidates = buildTargetCandidates(target);

  // 1. Exact / normalized match
  for (let i = 0; i < inputVariants.length; i++) {
    const inp = inputVariants[i];
    for (let j = 0; j < candidates.length; j++) {
      if (inp === candidates[j]) {
        return { matched: true, exact: true };
      }
    }
  }

  // 2. Typo-tolerant Levenshtein fuzzy match
  for (let i = 0; i < inputVariants.length; i++) {
    const inp = inputVariants[i];
    if (inp.length < 4) continue;

    for (let j = 0; j < candidates.length; j++) {
      const cand = candidates[j];
      const maxDist = cand.length >= 8 ? 2 : cand.length >= 5 ? 1 : 0;
      if (maxDist === 0) continue;

      if (Math.abs(inp.length - cand.length) > maxDist) continue;

      const dist = levenshtein(inp, cand);
      if (dist <= maxDist) {
        return { matched: true, exact: false };
      }
    }
  }

  return { matched: false, exact: false };
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministically generates `count` (default 4) MCQ options containing `target`
 * plus realistic distractors prioritized by:
 *   1. Same category/sub_category AND same region
 *   2. Same category/sub_category across India/World
 *   3. Any distinct remaining pin in `pool`
 * Shuffled deterministically with a seed derived from `target.id` so options
 * remain stable across React re-renders.
 */
export function generateRecallOptions<
  T extends {
    id: string;
    name: string;
    category?: string | null;
    sub_category?: string | null;
    state?: string | null;
    state_or_country?: string | null;
    region?: string | null;
  },
>(target: T, pool: T[], count = 4): T[] {
  const desiredDistractors = Math.max(0, count - 1);
  if (desiredDistractors === 0) return [target];

  const targetNormName = normalizeRecallText(target.name);
  const targetSubCat = (target.sub_category ?? '').toLowerCase();
  const targetCat = (target.category ?? '').toLowerCase();
  const targetRegion = (target.region ?? '').toLowerCase();

  const seenNames = new Set<string>([targetNormName]);
  const p1: T[] = []; // Same category/sub_category AND same region
  const p2: T[] = []; // Same category/sub_category (any region)
  const p3: T[] = []; // Same region (any category)
  const p4: T[] = []; // Any distinct remaining pin

  for (let i = 0; i < pool.length; i++) {
    const item = pool[i];
    if (!item || item.id === target.id) continue;

    const normName = normalizeRecallText(item.name);
    if (!normName || seenNames.has(normName)) continue;
    seenNames.add(normName);

    const itemSubCat = (item.sub_category ?? '').toLowerCase();
    const itemCat = (item.category ?? '').toLowerCase();
    const itemRegion = (item.region ?? '').toLowerCase();

    const sameCategory =
      (targetSubCat && itemSubCat && targetSubCat === itemSubCat) ||
      (targetCat && itemCat && targetCat === itemCat);
    const sameRegion =
      Boolean(targetRegion) && Boolean(itemRegion) && targetRegion === itemRegion;

    if (sameCategory && sameRegion) {
      p1.push(item);
    } else if (sameCategory) {
      p2.push(item);
    } else if (sameRegion) {
      p3.push(item);
    } else {
      p4.push(item);
    }
  }

  const sortBucket = (bucket: T[]): T[] =>
    [...bucket].sort((a, b) => {
      const ha = hashString(`${target.id}::${a.id}`);
      const hb = hashString(`${target.id}::${b.id}`);
      return ha - hb;
    });

  const orderedCandidates: T[] = [
    ...sortBucket(p1),
    ...sortBucket(p2),
    ...sortBucket(p3),
    ...sortBucket(p4),
  ];

  const selected: T[] = [target, ...orderedCandidates.slice(0, desiredDistractors)];

  // Deterministic Fisher-Yates shuffle seeded by target.id
  let seed = hashString(`shuffle::${target.id}`) || 1;
  const nextRand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = selected[i];
    selected[i] = selected[j];
    selected[j] = tmp;
  }

  return selected;
}
