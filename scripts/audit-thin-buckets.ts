import fs from 'node:fs';
import path from 'node:path';
import {
  TaxonomySeedFileSchema,
  type TaxonomySeedFile,
} from '../lib/seedSchemas';
import { createSeedAdminClient } from './_env';

type PriorityTier = 'high' | 'medium' | 'low';

interface CanonicalMicroTheme {
  subjectSlug: string;
  subjectName: string;
  subjectOrder: number;
  themeSlug: string;
  themeName: string;
  themeOrder: number;
  slug: string;
  name: string;
  priorityTier: PriorityTier;
  sortOrder: number;
}

interface DbSubjectRow {
  id: string;
  slug: string;
}

interface DbThemeRow {
  id: string;
  subject_id: string;
  slug: string;
}

interface DbMicroThemeRow {
  id: string;
  theme_id: string;
  slug: string;
  priority_tier: string | null;
}

interface DbQuestionRow {
  id: string;
  source_type: string | null;
  micro_theme_id: string | null;
}

interface BucketAuditRow {
  meta: CanonicalMicroTheme;
  inDatabase: boolean;
  dbMicroThemeId: string | null;
  totalQuestions: number;
  pyqQuestions: number;
  mockQuestions: number;
  flag: 'CRITICAL_GAP' | 'EMPTY_MEDIUM' | 'HEALTHY';
}

const TAXONOMY_FILE = path.resolve(
  process.cwd(),
  'data',
  'seeds',
  'gs1-full-taxonomy.json'
);
const REPORT_FILE = path.resolve(
  process.cwd(),
  'reports',
  'thin-buckets-audit.md'
);
const PAGE_SIZE = 1000;

function loadCanonicalMicroThemes(): CanonicalMicroTheme[] {
  if (!fs.existsSync(TAXONOMY_FILE)) {
    throw new Error(`Canonical taxonomy file not found: ${TAXONOMY_FILE}`);
  }
  const raw: unknown = JSON.parse(fs.readFileSync(TAXONOMY_FILE, 'utf-8'));
  const parsed: TaxonomySeedFile = TaxonomySeedFileSchema.parse(raw);

  const items: CanonicalMicroTheme[] = [];
  const seenSlugs = new Set<string>();

  for (const subject of parsed.subjects) {
    for (const theme of subject.themes) {
      for (const mt of theme.micro_themes) {
        if (seenSlugs.has(mt.slug)) {
          throw new Error(
            `Duplicate canonical micro-theme slug "${mt.slug}" detected in ${TAXONOMY_FILE}`
          );
        }
        seenSlugs.add(mt.slug);
        items.push({
          subjectSlug: subject.slug,
          subjectName: subject.name,
          subjectOrder: subject.sort_order,
          themeSlug: theme.slug,
          themeName: theme.name,
          themeOrder: theme.sort_order,
          slug: mt.slug,
          name: mt.name,
          priorityTier: mt.priority_tier,
          sortOrder: mt.sort_order,
        });
      }
    }
  }

  return items;
}

async function fetchAllGs1Questions(
  supabase: ReturnType<typeof createSeedAdminClient>
): Promise<DbQuestionRow[]> {
  const rows: DbQuestionRow[] = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('questions')
      .select('id, source_type, micro_theme_id')
      .eq('paper_type', 'GS_1')
      .range(from, to);

    if (error) {
      throw new Error(`Failed querying questions (range ${from}-${to}): ${error.message}`);
    }

    const batch = (data ?? []) as DbQuestionRow[];
    rows.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return rows;
}

function escapeMdCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function buildMarkdownReport(params: {
  generatedAt: string;
  rows: BucketAuditRow[];
  totalGs1Questions: number;
  mappedGs1Questions: number;
  unmappedGs1Questions: number;
  orphanDbMicroThemeQuestions: number;
}): string {
  const {
    generatedAt,
    rows,
    totalGs1Questions,
    mappedGs1Questions,
    unmappedGs1Questions,
    orphanDbMicroThemeQuestions,
  } = params;

  const criticalGaps = rows
    .filter((r) => r.flag === 'CRITICAL_GAP')
    .sort((a, b) => {
      if (a.totalQuestions !== b.totalQuestions) {
        return a.totalQuestions - b.totalQuestions;
      }
      if (a.meta.subjectOrder !== b.meta.subjectOrder) {
        return a.meta.subjectOrder - b.meta.subjectOrder;
      }
      return a.meta.sortOrder - b.meta.sortOrder;
    });

  const emptyMediums = rows
    .filter((r) => r.flag === 'EMPTY_MEDIUM')
    .sort((a, b) => {
      if (a.meta.subjectOrder !== b.meta.subjectOrder) {
        return a.meta.subjectOrder - b.meta.subjectOrder;
      }
      if (a.meta.themeOrder !== b.meta.themeOrder) {
        return a.meta.themeOrder - b.meta.themeOrder;
      }
      return a.meta.sortOrder - b.meta.sortOrder;
    });

  const missingFromDb = rows.filter((r) => !r.inDatabase);
  const coveredCount = rows.filter((r) => r.totalQuestions > 0).length;
  const highPriorityTotal = rows.filter((r) => r.meta.priorityTier === 'high').length;
  const mediumPriorityTotal = rows.filter((r) => r.meta.priorityTier === 'medium').length;
  const lowPriorityTotal = rows.filter((r) => r.meta.priorityTier === 'low').length;

  // Group subject rollups in canonical subject order
  const subjectMap = new Map<
    string,
    {
      subjectName: string;
      subjectOrder: number;
      totalTopics: number;
      highTopics: number;
      coveredTopics: number;
      questionCount: number;
      criticalGaps: number;
      emptyMediums: number;
    }
  >();

  for (const row of rows) {
    const existing = subjectMap.get(row.meta.subjectSlug) ?? {
      subjectName: row.meta.subjectName,
      subjectOrder: row.meta.subjectOrder,
      totalTopics: 0,
      highTopics: 0,
      coveredTopics: 0,
      questionCount: 0,
      criticalGaps: 0,
      emptyMediums: 0,
    };
    existing.totalTopics += 1;
    if (row.meta.priorityTier === 'high') existing.highTopics += 1;
    if (row.totalQuestions > 0) existing.coveredTopics += 1;
    existing.questionCount += row.totalQuestions;
    if (row.flag === 'CRITICAL_GAP') existing.criticalGaps += 1;
    if (row.flag === 'EMPTY_MEDIUM') existing.emptyMediums += 1;
    subjectMap.set(row.meta.subjectSlug, existing);
  }

  const subjectRollups = Array.from(subjectMap.values()).sort(
    (a, b) => a.subjectOrder - b.subjectOrder
  );

  const lines: string[] = [];
  lines.push('# SahiTick GS-1 Thin-Buckets Audit Report');
  lines.push('');
  lines.push(`- **Generated at:** ${generatedAt}`);
  lines.push(`- **Canonical Taxonomy Source:** \`data/seeds/gs1-full-taxonomy.json\` (${rows.length} atomic micro-themes)`);
  lines.push('');
  lines.push('## Executive Summary');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | ---: |');
  lines.push(`| Canonical Atomic Micro-Themes | ${rows.length} (High: ${highPriorityTotal}, Medium: ${mediumPriorityTotal}, Low: ${lowPriorityTotal}) |`);
  lines.push(`| Micro-Themes with >= 1 Question | ${coveredCount} / ${rows.length} (${((coveredCount / Math.max(1, rows.length)) * 100).toFixed(1)}%) |`);
  lines.push(`| Total GS-1 Questions in Supabase | ${totalGs1Questions} |`);
  lines.push(`| Mapped to Canonical Micro-Themes | ${mappedGs1Questions} |`);
  lines.push(`| Unmapped GS-1 Questions (\`micro_theme_id IS NULL\`) | ${unmappedGs1Questions} |`);
  lines.push(`| Orphaned Non-Canonical \`micro_theme_id\` Questions | ${orphanDbMicroThemeQuestions} |`);
  lines.push(`| **CRITICAL_GAP** (\`high\` priority with \`< 3\` Qs) | **${criticalGaps.length}** |`);
  lines.push(`| **EMPTY_MEDIUM** (\`medium\` priority with \`0\` Qs) | **${emptyMediums.length}** |`);
  lines.push(`| Canonical Slugs Missing from DB \`micro_themes\` | ${missingFromDb.length} |`);
  lines.push('');

  lines.push('## Subject-Wise Coverage Breakdown');
  lines.push('');
  lines.push('| Subject | Topics | High-Tier | Covered | GS-1 Qs | CRITICAL_GAP | EMPTY_MEDIUM |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const s of subjectRollups) {
    const pct = ((s.coveredTopics / Math.max(1, s.totalTopics)) * 100).toFixed(0);
    lines.push(
      `| ${escapeMdCell(s.subjectName)} | ${s.totalTopics} | ${s.highTopics} | ${s.coveredTopics}/${s.totalTopics} (${pct}%) | ${s.questionCount} | ${s.criticalGaps} | ${s.emptyMediums} |`
    );
  }
  lines.push('');

  lines.push(`## CRITICAL_GAP — High-Priority Micro-Themes with < 3 Questions (${criticalGaps.length})`);
  lines.push('');
  if (criticalGaps.length === 0) {
    lines.push('All `high` priority micro-themes have at least 3 questions mapped. No critical gaps detected.');
  } else {
    lines.push('| # | Subject | Theme | Micro-Theme | Canonical Slug | Total Qs | PYQs | Mocks | Needed (>=3) |');
    lines.push('| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: |');
    criticalGaps.forEach((row, idx) => {
      const needed = Math.max(0, 3 - row.totalQuestions);
      lines.push(
        `| ${idx + 1} | ${escapeMdCell(row.meta.subjectName)} | ${escapeMdCell(row.meta.themeName)} | ${escapeMdCell(row.meta.name)} | \`${row.meta.slug}\` | ${row.totalQuestions} | ${row.pyqQuestions} | ${row.mockQuestions} | +${needed} |`
      );
    });
  }
  lines.push('');

  lines.push(`## EMPTY_MEDIUM — Medium-Priority Micro-Themes with 0 Questions (${emptyMediums.length})`);
  lines.push('');
  if (emptyMediums.length === 0) {
    lines.push('All `medium` priority micro-themes have at least 1 question mapped.');
  } else {
    lines.push('| # | Subject | Theme | Micro-Theme | Canonical Slug |');
    lines.push('| ---: | --- | --- | --- | --- |');
    emptyMediums.forEach((row, idx) => {
      lines.push(
        `| ${idx + 1} | ${escapeMdCell(row.meta.subjectName)} | ${escapeMdCell(row.meta.themeName)} | ${escapeMdCell(row.meta.name)} | \`${row.meta.slug}\` |`
      );
    });
  }
  lines.push('');

  if (missingFromDb.length > 0) {
    lines.push(`## Canonical Slugs Not Seeded in Supabase \`micro_themes\` (${missingFromDb.length})`);
    lines.push('');
    lines.push('Run `npm run seed:taxonomy` to seed these canonical micro-themes before uploading questions:');
    lines.push('');
    for (const row of missingFromDb) {
      lines.push(
        `- \`${row.meta.slug}\` (${row.meta.subjectName} -> ${row.meta.themeName} -> ${row.meta.name})`
      );
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

async function main(): Promise<void> {
  const canonical = loadCanonicalMicroThemes();
  const supabase = createSeedAdminClient();

  const [subjectsRes, themesRes, microThemesRes, questions] = await Promise.all([
    supabase.from('subjects').select('id, slug'),
    supabase.from('themes').select('id, subject_id, slug'),
    supabase.from('micro_themes').select('id, theme_id, slug, priority_tier'),
    fetchAllGs1Questions(supabase),
  ]);

  if (subjectsRes.error) {
    throw new Error(`Failed querying subjects: ${subjectsRes.error.message}`);
  }
  if (themesRes.error) {
    throw new Error(`Failed querying themes: ${themesRes.error.message}`);
  }
  if (microThemesRes.error) {
    throw new Error(`Failed querying micro_themes: ${microThemesRes.error.message}`);
  }

  const dbSubjects = (subjectsRes.data ?? []) as DbSubjectRow[];
  const dbThemes = (themesRes.data ?? []) as DbThemeRow[];
  const dbMicroThemes = (microThemesRes.data ?? []) as DbMicroThemeRow[];

  const subjectSlugById = new Map<string, string>(
    dbSubjects.map((s) => [s.id, s.slug])
  );
  const themeById = new Map<string, DbThemeRow>(dbThemes.map((t) => [t.id, t]));

  const dbMicroThemeIdByTriple = new Map<string, string>();
  const dbMicroThemeIdBySlug = new Map<string, string>();
  const canonicalSlugByDbId = new Map<string, string>();
  const canonicalSlugSet = new Set(canonical.map((c) => c.slug));

  for (const mt of dbMicroThemes) {
    dbMicroThemeIdBySlug.set(mt.slug, mt.id);
    const theme = themeById.get(mt.theme_id);
    const subjectSlug = theme ? subjectSlugById.get(theme.subject_id) : undefined;
    if (theme && subjectSlug) {
      dbMicroThemeIdByTriple.set(`${subjectSlug}/${theme.slug}/${mt.slug}`, mt.id);
    }
    if (canonicalSlugSet.has(mt.slug)) {
      canonicalSlugByDbId.set(mt.id, mt.slug);
    }
  }

  const countsBySlug = new Map<string, { total: number; pyq: number; mock: number }>();
  let unmappedGs1Questions = 0;
  let orphanDbMicroThemeQuestions = 0;
  let mappedGs1Questions = 0;

  for (const q of questions) {
    if (!q.micro_theme_id) {
      unmappedGs1Questions += 1;
      continue;
    }
    const slug = canonicalSlugByDbId.get(q.micro_theme_id);
    if (!slug) {
      orphanDbMicroThemeQuestions += 1;
      continue;
    }
    mappedGs1Questions += 1;
    const prev = countsBySlug.get(slug) ?? { total: 0, pyq: 0, mock: 0 };
    prev.total += 1;
    if (q.source_type === 'PYQ_15YR') {
      prev.pyq += 1;
    } else {
      prev.mock += 1;
    }
    countsBySlug.set(slug, prev);
  }

  const auditRows: BucketAuditRow[] = canonical.map((meta) => {
    const tripleKey = `${meta.subjectSlug}/${meta.themeSlug}/${meta.slug}`;
    const dbMicroThemeId =
      dbMicroThemeIdByTriple.get(tripleKey) ??
      dbMicroThemeIdBySlug.get(meta.slug) ??
      null;
    const counts = countsBySlug.get(meta.slug) ?? { total: 0, pyq: 0, mock: 0 };

    let flag: BucketAuditRow['flag'] = 'HEALTHY';
    if (meta.priorityTier === 'high' && counts.total < 3) {
      flag = 'CRITICAL_GAP';
    } else if (meta.priorityTier === 'medium' && counts.total === 0) {
      flag = 'EMPTY_MEDIUM';
    }

    return {
      meta,
      inDatabase: dbMicroThemeId !== null,
      dbMicroThemeId,
      totalQuestions: counts.total,
      pyqQuestions: counts.pyq,
      mockQuestions: counts.mock,
      flag,
    };
  });

  const criticalGaps = auditRows.filter((r) => r.flag === 'CRITICAL_GAP');
  const emptyMediums = auditRows.filter((r) => r.flag === 'EMPTY_MEDIUM');
  const missingFromDb = auditRows.filter((r) => !r.inDatabase);
  const generatedAt = new Date().toISOString();

  fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
  const markdown = buildMarkdownReport({
    generatedAt,
    rows: auditRows,
    totalGs1Questions: questions.length,
    mappedGs1Questions,
    unmappedGs1Questions,
    orphanDbMicroThemeQuestions,
  });
  fs.writeFileSync(REPORT_FILE, markdown, 'utf-8');

  console.log('\n=== SahiTick GS-1 Thin-Buckets Audit ===');
  console.log(`Canonical micro-themes : ${auditRows.length}`);
  console.log(`Total GS-1 questions   : ${questions.length}`);
  console.log(`Mapped to canonical    : ${mappedGs1Questions}`);
  console.log(`Unmapped (NULL id)     : ${unmappedGs1Questions}`);
  if (orphanDbMicroThemeQuestions > 0) {
    console.log(`Orphan non-canonical   : ${orphanDbMicroThemeQuestions}`);
  }
  if (missingFromDb.length > 0) {
    console.log(`Missing from DB table  : ${missingFromDb.length} (run npm run seed:taxonomy)`);
  }
  console.log(`CRITICAL_GAP (high <3) : ${criticalGaps.length}`);
  console.log(`EMPTY_MEDIUM (med =0)  : ${emptyMediums.length}`);

  if (criticalGaps.length > 0) {
    console.log('\nTop CRITICAL_GAP buckets:');
    for (const row of criticalGaps.slice(0, 15)) {
      console.log(
        `  [CRITICAL_GAP] ${row.meta.slug} (${row.meta.subjectName}) — ${row.totalQuestions} Qs (need +${Math.max(0, 3 - row.totalQuestions)})`
      );
    }
    if (criticalGaps.length > 15) {
      console.log(`  ... and ${criticalGaps.length - 15} more in reports/thin-buckets-audit.md`);
    }
  }

  console.log(`\n[OK] Wrote full report to ${path.relative(process.cwd(), REPORT_FILE)}`);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[ERR] Thin-buckets audit failed: ${message}`);
  process.exit(1);
});
