import fs from 'node:fs';
import path from 'node:path';
import { createSeedAdminClient } from './_env';

interface CanonicalEntry {
  id: string; // live Supabase UUID
  slug: string;
  name: string;
  priorityTier: string;
  themeSlug: string;
  themeName: string;
  subjectSlug: string;
  subjectName: string;
  shortNote: string;
  tokens: Set<string>;
}

interface UnmappedQuestion {
  id: string;
  slug: string;
  subject: string | null;
  module_name: string | null;
  topic: string | null;
  concept_cluster: string | null;
  question_text: string | null;
  source_type: string | null;
}

interface MatchProposal {
  question: UnmappedQuestion;
  target: CanonicalEntry;
  method: 'RULE' | 'LEXICAL' | 'LLM' | 'SUBJECT_FALLBACK';
  confidence: number;
  reason: string;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'under',
  'about', 'regarding', 'consider', 'following', 'statements', 'which', 'above',
  'correct', 'incorrect', 'given', 'code', 'below', 'india', 'indian', 'only',
  'map', 'mapping', 'interactive', 'pyq', 'mock', 'deep', 'question', 'pair',
  'pairs', 'matched', 'correctly', 'arrange', 'sequence', 'select', 'using',
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function normalizeSubjectFamily(raw: string | null | undefined): string {
  const s = (raw ?? '').toLowerCase();
  if (s.includes('polity') || s.includes('governance')) return 'polity';
  if (s.includes('econ')) return 'economy';
  if (s.includes('env') || s.includes('ecol')) return 'environment';
  if (s.includes('geo')) return 'geography';
  if (s.includes('hist') || s.includes('art') || s.includes('cultur')) return 'history';
  if (s.includes('sci') || s.includes('tech')) return 'science';
  if (s.includes('internat') || s.includes('current') || s.includes('ir')) return 'ir_ca';
  return 'other';
}

interface RuleDef {
  slug: string;
  subjectFamilies?: string[];
  pattern: RegExp;
  exclude?: RegExp;
  label: string;
}

// High-precision rules mapped strictly to verified canonical slugs (checked at runtime)
const PRIORITY_RULES: RuleDef[] = [
  // Environment & Ecology
  {
    slug: 'tiger-reserves',
    subjectFamilies: ['environment', 'geography'],
    pattern: /tiger\s*reserve|project\s*tiger|satkosia|pench\s*dark\s*sky|simlipal.*tiger|bandhavgarh|ranthambore|mudumalai|nagarjunasagar.*srisailam/i,
    label: 'Tiger Reserves explicit match',
  },
  {
    slug: 'elephant-reserves',
    subjectFamilies: ['environment'],
    pattern: /elephant\s*reserve|project\s*elephant|mayurbhanj.*elephant|lemru/i,
    label: 'Elephant Reserves explicit match',
  },
  {
    slug: 'wildlife-sanctuaries',
    subjectFamilies: ['environment'],
    pattern: /wildlife\s*sanctuar|bird\s*sanctuar|protected\s*area.*sanctuar/i,
    exclude: /tiger\s*reserve|biosphere|ramsar|wetland/i,
    label: 'Wildlife Sanctuaries explicit match',
  },
  {
    slug: 'forest-rights-act',
    subjectFamilies: ['environment', 'geography'],
    pattern: /forest\s*rights\s*act|\bfra\b.*2006|tribal\s*rights.*forest/i,
    label: 'Forest Rights Act match',
  },
  // Current Affairs / IR
  {
    slug: 'places-in-news-india',
    subjectFamilies: ['ir_ca', 'geography'],
    pattern: /places\s*in\s*news\s*\(india\)|india\s*places\s*in\s*news/i,
    label: 'Places in News (India)',
  },
  {
    slug: 'unclos-maritime-law',
    subjectFamilies: ['ir_ca', 'geography'],
    pattern: /\bunclos\b|exclusive\s*economic\s*zone|territorial\s*sea/i,
    label: "UNCLOS Maritime Law" }, { slug: "connectivity-corridors", subjectFamilies: ["ir_ca", "geography"], pattern: /\binstc\b|\bimec\b|\bkaladan\b|trilateral\s*highway|\bbbin\b|dedicated\s*freight\s*corridor|\bwdfc\b|\bedfc\b|strategic\s*corridor|chabahar.*duqm.*haifa/i, label: "Connectivity Corridors",
  },
  // Geography — Indian Physical & Human
  {
    slug: 'indian-lakes',
    subjectFamilies: ['geography', 'environment'],
    pattern: /indian\s*lakes|\bwular\b|\bkolleru\b|\bchilika\b|\bpulicat\b|\bloktak\b|\bsambhar\b|\bvembanad\b|\bpangong\b|\blonar\b/i,
    exclude: /great\s*lakes|african\s*lakes|victoria|tanganyika|baikal|caspian|purvanchal|laimatol/i,
    label: 'Indian Lakes match',
  },
  {
    slug: 'indian-glaciers',
    subjectFamilies: ['geography'],
    pattern: /himalayan\s*glacier|trans-himalayan\s*glacier|\bsiachen\b|\bgangotri\b|\byamunotri\b|\bzemu\b|\bmilam\b/i,
    label: 'Indian Glaciers match',
  },
  {
    slug: 'indian-coastlines',
    subjectFamilies: ['geography'],
    pattern: /coastal\s*plain|indian\s*coast|gulf\s*of\s*(kutch|khambhat|mannar)|gulfs\s*&\s*tidal|marine\s*geography\s*&\s*strait/i,
    exclude: /west\s*asia|indo-pacific|hormuz|malacca|bab-el-mandeb/i,
    label: 'Indian Coastlines & Gulfs',
  },
  {
    slug: 'national-waterways',
    subjectFamilies: ['geography'],
    pattern: /national\s*waterway|inland\s*waterway|\bnw-[1-5]\b/i,
    label: 'National Waterways match',
  },
  {
    slug: 'indian-tribes',
    subjectFamilies: ['geography'],
    pattern: /tribes\s*&\s*pvtg|tribes\s*&\s*pastoralism|tribal\s*rights\s*&\s*demographics|\bpvtg/i,
    label: 'Indian Tribes (PVTGs)',
  },
  {
    slug: 'mountain-passes',
    subjectFamilies: ['geography'],
    pattern: /mountain\s*pass|physiography\s*&\s*passes|strategic\s*border\s*tunnel|zoji\s*la|nathu\s*la|lipulekh|sela\s*tunnel|atal\s*tunnel|shinku\s*la|palghat|khardung/i,
    label: 'Mountain Passes & Strategic Tunnels',
  },
  {
    slug: 'eastern-ghats',
    subjectFamilies: ['geography'],
    pattern: /eastern\s*ghat|mahendragiri|jindhagada|arma\s*konda|nallamala|velikonda|palkonda|seshachalam|javadi|shevaroy|erramala/i,
    label: 'Eastern Ghats match',
  },
  {
    slug: 'peninsular-rivers',
    subjectFamilies: ['geography'],
    pattern: /peninsular\s*river|west-flowing\s*river|godavari|krishna.*river|kaveri|cauvery|mahanadi|narmada|tapi|tapti|mahi.*luni/i,
    exclude: /indus|ganga|brahmaputra|himalayan\s*river/i,
    label: 'Peninsular Rivers match',
  },
  {
    slug: 'peninsular-plateaus',
    subjectFamilies: ['geography'],
    pattern: /peninsular\s*plateau|deccan\s*plateau|chota\s*nagpur|malwa\s*plateau|satpura.*vindhya|rajpipla.*bhander/i,
    label: 'Peninsular Plateaus match',
  },
  {
    slug: 'tropical-cyclones',
    subjectFamilies: ['geography'],
    pattern: /tropical\s*cyclone|bay\s*of\s*bengal\s*cyclone|eye\s*wall/i,
    label: 'Tropical Cyclones match',
  },
  // History & Art/Culture
  {
    slug: 'bhakti-movement',
    subjectFamilies: ['history'],
    pattern: /bhakti|sufi\s*movement|15th.*16th.*reformer|alvar|nayanar|kabir|chaitanya|mirabai/i,
    label: 'Bhakti & Sufi Movement',
  },
  {
    slug: 'indian-philosophy',
    subjectFamilies: ['history'],
    pattern: /vedanta|samkhya|nyaya|vaisheshika|mimamsa|philosoph/i,
    label: 'Indian Philosophical Schools',
  },
  {
    slug: 'buddhist-stupas',
    subjectFamilies: ['history'],
    pattern: /\bstupa\b|sanchi|bharhut|amaravati.*stupa|nagarjunakonda/i,
    label: 'Buddhist Stupas',
  },
  {
    slug: 'indian-sculpture',
    subjectFamilies: ['history'],
    pattern: /gandhara|mathura\s*school|sculpture|chola\s*bronze/i,
    label: 'Indian Sculpture Schools',
  },
  {
    slug: 'post-mauryan-dynasties',
    subjectFamilies: ['history'],
    pattern: /sangam\s*age|korkai|puhar|muchiri|satavahana|kushana|shunga|indo-greek/i,
    label: 'Post-Mauryan & Sangam',
  },
  {
    slug: 'foreign-travellers',
    subjectFamilies: ['history'],
    pattern: /foreign\s*traveller|megasthenes|fa-hien|faxian|hieun\s*tsang|xuanzang|al-biruni|ibn\s*battuta|marco\s*polo/i,
    label: 'Foreign Travellers',
  },
];

async function loadCanonicalMicroThemes(
  supabase: ReturnType<typeof createSeedAdminClient>
): Promise<CanonicalEntry[]> {
  // 1. Read gs1-full-taxonomy.json defensively for rich names & short notes
  const taxPath = path.resolve(process.cwd(), 'data', 'seeds', 'gs1-full-taxonomy.json');
  const rawTax = JSON.parse(fs.readFileSync(taxPath, 'utf-8')) as {
    subjects?: Array<{
      slug: string;
      name: string;
      themes?: Array<{
        slug: string;
        name: string;
        micro_themes?: Array<{
          slug: string;
          name: string;
          priority_tier?: string;
          short_note?: string | null;
        }>;
      }>;
    }>;
  };

  const metaBySlug = new Map<
    string,
    {
      name: string;
      priorityTier: string;
      themeSlug: string;
      themeName: string;
      subjectSlug: string;
      subjectName: string;
      shortNote: string;
    }
  >();

  for (const subj of rawTax.subjects ?? []) {
    for (const theme of subj.themes ?? []) {
      for (const mt of theme.micro_themes ?? []) {
        metaBySlug.set(mt.slug, {
          name: mt.name,
          priorityTier: mt.priority_tier ?? 'medium',
          themeSlug: theme.slug,
          themeName: theme.name,
          subjectSlug: subj.slug,
          subjectName: subj.name,
          shortNote: mt.short_note ?? '',
        });
      }
    }
  }

  // 2. Fetch live UUIDs from Supabase
  const { data: dbRows, error } = await supabase
    .from('micro_themes')
    .select('id, slug, priority_tier')
    .limit(500);

  if (error) {
    throw new Error(`Failed loading micro_themes from Supabase: ${error.message}`);
  }

  const entries: CanonicalEntry[] = [];
  for (const row of dbRows ?? []) {
    const meta = metaBySlug.get(row.slug);
    if (!meta) continue; // canonical only
    const tokenText = `${row.slug.replace(/-/g, ' ')} ${meta.name} ${meta.themeName} ${meta.shortNote}`;
    entries.push({
      id: row.id,
      slug: row.slug,
      name: meta.name,
      priorityTier: row.priority_tier ?? meta.priorityTier,
      themeSlug: meta.themeSlug,
      themeName: meta.themeName,
      subjectSlug: meta.subjectSlug,
      subjectName: meta.subjectName,
      shortNote: meta.shortNote,
      tokens: new Set(tokenize(tokenText)),
    });
  }

  return entries;
}

function scoreLexicalMatch(
  q: UnmappedQuestion,
  candidates: CanonicalEntry[]
): { best: CanonicalEntry; score: number } {
  const qFam = normalizeSubjectFamily(q.subject);
  const titleText = `${q.slug.replace(/[-_]/g, ' ')} ${q.module_name ?? ''} ${q.topic ?? ''} ${q.concept_cluster ?? ''}`;
  const bodyText = (q.question_text ?? '').slice(0, 350);

  const titleTokens = tokenize(titleText);
  const bodyTokens = tokenize(bodyText);

  let best = candidates[0];
  let bestScore = -1;

  for (const c of candidates) {
    const cFam = normalizeSubjectFamily(c.subjectName);
    let score = 0;

    // Strong subject alignment bonus
    if (qFam === cFam) {
      score += 12;
    } else if (
      (qFam === 'ir_ca' && cFam === 'geography') ||
      (qFam === 'geography' && cFam === 'environment') ||
      (qFam === 'environment' && cFam === 'geography')
    ) {
      score += 3;
    } else {
      score -= 8;
    }

    const nameTokens = new Set(tokenize(`${c.name} ${c.slug.replace(/-/g, ' ')}`));
    const themeTokens = new Set(tokenize(c.themeName));

    for (const t of titleTokens) {
      if (nameTokens.has(t)) score += 7;
      else if (themeTokens.has(t)) score += 3.5;
      else if (c.tokens.has(t)) score += 2;
    }

    for (const t of bodyTokens) {
      if (nameTokens.has(t)) score += 2.2;
      else if (c.tokens.has(t)) score += 0.7;
    }

    // Slight tie-breaker for high-priority canonical buckets
    if (c.priorityTier === 'high') score += 0.4;

    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return { best, score: Math.round(bestScore * 10) / 10 };
}

async function classifyBatchWithGemini(
  items: UnmappedQuestion[],
  canonical: CanonicalEntry[]
) {
  const apiKey = process.env.GEMINI_API_KEY;
  const result = new Map<string, string>();
  if (!apiKey || items.length === 0) return result;

  const validSlugs = new Set(canonical.map((c) => c.slug));
  const slugCatalog = canonical
    .map((c) => `${c.slug} (${c.subjectName} > ${c.name})`)
    .join('\n');

  const CHUNK = 25;
  for (let i = 0; i < items.length; i += CHUNK) {
    const batch = items.slice(i, i + CHUNK);
    const promptPayload = batch.map((q) => ({
      slug: q.slug,
      subject: q.subject,
      module: q.module_name,
      topic: q.topic,
      cluster: q.concept_cluster,
      excerpt: (q.question_text ?? '').slice(0, 220),
    }));

    const prompt = `Classify each UPSC Prelims GS-1 question into EXACTLY ONE canonical micro_theme_slug from the allowed catalog below.
Return ONLY valid JSON: { "mappings": { "<question_slug>": "<canonical_micro_theme_slug>" } }.
STRICT RULE: Always pick the MOST SPECIFIC topical slug from the catalog; NEVER choose *-general-misc if any specific period, dynasty, landform, or corridor slug fits. Every value MUST be an exact slug from this catalog:
${slugCatalog}

Questions:
${JSON.stringify(promptPayload)}`;

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!res.ok) {
        console.warn(`[WARN] Gemini batch ${i} HTTP ${res.status} : ${(await res.text()).slice(0, 200)}`);
        continue;
      }

      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
      const parsed = JSON.parse(text) as { mappings?: Record<string, string> };
      for (const [qSlug, mtSlug] of Object.entries(parsed.mappings ?? {})) {
        if (validSlugs.has(mtSlug)) {
          result.set(qSlug, mtSlug);
        }
      }
    } catch (err) {
      console.warn(`[WARN] Gemini batch ${i} failed:`, (err as Error).message);
    }
  }

  return result;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const applyMode = args.has('--apply');
  const useLlm = args.has('--llm');

  const supabase = createSeedAdminClient();
  const canonical = await loadCanonicalMicroThemes(supabase);
  const bySlug = new Map<string, CanonicalEntry>();
  for (const c of canonical) bySlug.set(c.slug, c);

  console.log(`Loaded ${canonical.length} canonical micro-themes from Supabase + taxonomy JSON.`);

  // Fetch all unmapped GS-1 questions
  const { data: unmappedRows, error } = await supabase
    .from('questions')
    .select('id, slug, subject, module_name, topic, concept_cluster, question_text, source_type')
    .eq('paper_type', 'GS_1')
    .is('micro_theme_id', null)
    .limit(500);

  if (error) {
    throw new Error(`Failed querying unmapped questions: ${error.message}`);
  }

  const unmapped = (unmappedRows ?? []) as UnmappedQuestion[];
  console.log(`Found ${unmapped.length} unmapped GS-1 questions.`);

  if (unmapped.length === 0) {
    console.log('Nothing to backfill!');
    return;
  }

  const proposals: MatchProposal[] = [];
  const lowConfidenceForLlm: UnmappedQuestion[] = [];
  const proposalByQId = new Map<string, MatchProposal>();

  // Pass 1: High-Precision Rules + Lexical Scoring
  for (const q of unmapped) {
    const qFam = normalizeSubjectFamily(q.subject);
    const haystack = `${q.slug} ${q.module_name ?? ''} ${q.topic ?? ''} ${q.concept_cluster ?? ''} ${(q.question_text ?? '').slice(0, 320)}`;

    let matchedRule: { entry: CanonicalEntry; label: string } | null = null;
    for (const rule of PRIORITY_RULES) {
      const target = bySlug.get(rule.slug);
      if (!target) continue;
      if (rule.subjectFamilies && !rule.subjectFamilies.includes(qFam)) continue;
      if (rule.exclude && rule.exclude.test(haystack)) continue;
      if (rule.pattern.test(haystack)) {
        matchedRule = { entry: target, label: rule.label };
        break;
      }
    }

    if (matchedRule) {
      const p: MatchProposal = {
        question: q,
        target: matchedRule.entry,
        method: 'RULE',
        confidence: 95,
        reason: matchedRule.label,
      };
      proposals.push(p);
      proposalByQId.set(q.id, p);
    } else {
      const { best, score } = scoreLexicalMatch(q, canonical);
      const p: MatchProposal = {
        question: q,
        target: best,
        method: score >= 16 ? 'LEXICAL' : 'SUBJECT_FALLBACK',
        confidence: Math.min(90, Math.max(30, Math.round(score * 3))),
        reason: `Lexical score ${score}`,
      };
      proposals.push(p);
      proposalByQId.set(q.id, p);
      if (true) {
        lowConfidenceForLlm.push(q);
      }
    }
  }

  // Pass 2: Optional Gemini 2.5 Flash tie-breaker for lower-confidence rows
  if (useLlm && lowConfidenceForLlm.length > 0) {
    console.log(`Running Gemini 2.5 Flash tie-breaker on ${lowConfidenceForLlm.length} lower-confidence rows...`);
    const llmMap = await classifyBatchWithGemini(lowConfidenceForLlm, canonical);
    for (const q of lowConfidenceForLlm) {
      const suggestedSlug = llmMap.get(q.slug);
      if (suggestedSlug && bySlug.has(suggestedSlug)) {
        const entry = bySlug.get(suggestedSlug)!;
        const existing = proposalByQId.get(q.id)!;
        existing.target = entry;
        existing.method = 'LLM';
        existing.confidence = 92;
        existing.reason = 'Gemini 2.5 Flash strict-slug classification';
      }
    }
  }

  // Compute simulated impact on existing counts
  const existingCounts = new Map<string, number>();
  let from = 0;
  while (true) {
    const { data: qPage, error: qErr } = await supabase
      .from('questions')
      .select('micro_theme_id')
      .eq('paper_type', 'GS_1')
      .not('micro_theme_id', 'is', null)
      .range(from, from + 999);
    if (qErr) throw new Error(qErr.message);
    for (const row of qPage ?? []) {
      if (row.micro_theme_id) {
        existingCounts.set(row.micro_theme_id, (existingCounts.get(row.micro_theme_id) ?? 0) + 1);
      }
    }
    if (!qPage || qPage.length < 1000) break;
    from += 1000;
  }

  const projectedCounts = new Map<string, number>(Array.from(existingCounts.entries()));
  for (const p of proposals) {
    projectedCounts.set(p.target.id, (projectedCounts.get(p.target.id) ?? 0) + 1);
  }

  let beforeCrit = 0;
  let afterCrit = 0;
  let beforeEmptyMed = 0;
  let afterEmptyMed = 0;

  for (const c of canonical) {
    const b = existingCounts.get(c.id) ?? 0;
    const a = projectedCounts.get(c.id) ?? 0;
    if (c.priorityTier === 'high') {
      if (b < 3) beforeCrit++;
      if (a < 3) afterCrit++;
    } else if (c.priorityTier === 'medium') {
      if (b === 0) beforeEmptyMed++;
      if (a === 0) afterEmptyMed++;
    }
  }

  // Write preview markdown report
  const reportDir = path.resolve(process.cwd(), 'reports');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });

  const methodCounts = new Map<string, number>();
  for (const p of proposals) {
    methodCounts.set(p.method, (methodCounts.get(p.method) ?? 0) + 1);
  }

  const mdLines: string[] = [
    '# Backfill Preview — 193 Unmapped GS-1 Questions',
    '',
    `- **Mode:** ${applyMode ? 'APPLIED TO SUPABASE' : 'DRY-RUN PREVIEW'}`,
    `- **Total Proposed Updates:** ${proposals.length}`,
    `- **Methods:** ${Array.from(methodCounts.entries()).map(([k, v]) => `${k}=${v}`).join(' · ')}`,
    `- **CRITICAL_GAP (high <3):** ${beforeCrit} → **${afterCrit}** (closed ${beforeCrit - afterCrit})`,
    `- **EMPTY_MEDIUM (med =0):** ${beforeEmptyMed} → **${afterEmptyMed}** (closed ${beforeEmptyMed - afterEmptyMed})`,
    '',
    '| # | Question Slug | Subject | Topic | Proposed Canonical Slug | Method | Conf |',
    '| ---: | --- | --- | --- | --- | --- | ---: |',
  ];

  proposals.forEach((p, idx) => {
    const cleanTopic = (p.question.topic ?? '').replace(/\|/g, '/').slice(0, 48);
    mdLines.push(
      `| ${idx + 1} | \`${p.question.slug}\` | ${p.question.subject ?? ''} | ${cleanTopic} | \`${p.target.slug}\` | ${p.method} | ${p.confidence} |`
    );
  });

  const previewPath = path.join(reportDir, 'backfill-preview.md');
  fs.writeFileSync(previewPath, `${mdLines.join('\n')}\n`, 'utf-8');

  console.log('\n=== BACKFILL SUMMARY ===');
  console.log(`Methods                  : ${Array.from(methodCounts.entries()).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`CRITICAL_GAP (high <3)   : ${beforeCrit} -> ${afterCrit} (closed ${beforeCrit - afterCrit})`);
  console.log(`EMPTY_MEDIUM (med =0)    : ${beforeEmptyMed} -> ${afterEmptyMed} (closed ${beforeEmptyMed - afterEmptyMed})`);
  console.log(`Preview report written   : reports\\backfill-preview.md`);

  if (!applyMode) {
    console.log('\n[DRY-RUN] No database rows modified. Review reports\\backfill-preview.md, then run with --apply (and optionally --llm).');
    return;
  }

  // Apply updates safely (strictly where micro_theme_id IS NULL)
  console.log('\nApplying updates to Supabase...');
  let updated = 0;
  let failed = 0;

  for (const p of proposals) {
    const { error: uErr } = await supabase
      .from('questions')
      .update({ micro_theme_id: p.target.id })
      .eq('id', p.question.id)
      .is('micro_theme_id', null);

    if (uErr) {
      failed++;
      console.error(`[ERR] ${p.question.slug}: ${uErr.message}`);
    } else {
      updated++;
    }
  }

  console.log(`[COMPLETE] Updated ${updated} questions (${failed} failed). Now run: npx tsx scripts/audit-thin-buckets.ts`);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
