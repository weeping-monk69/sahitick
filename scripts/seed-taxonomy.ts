import fs from 'node:fs';
import path from 'node:path';
import {
  TaxonomySeedFileSchema,
  type TaxonomySeedFile,
} from '../lib/seedSchemas';
import { createSeedAdminClient, parseCliArgs } from './_env';

const SEEDS_DIR = path.resolve(process.cwd(), 'data', 'seeds');

function discoverTaxonomyFiles(specificFile?: string): string[] {
  if (specificFile) {
    return [path.resolve(process.cwd(), specificFile)];
  }
  if (!fs.existsSync(SEEDS_DIR)) return [];
  return fs
    .readdirSync(SEEDS_DIR)
    .filter((name) => name.endsWith('-taxonomy.json'))
    .sort()
    .map((name) => path.join(SEEDS_DIR, name));
}

async function seedTaxonomyFile(
  filePath: string,
  dryRun: boolean
): Promise<void> {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const parsed: TaxonomySeedFile = TaxonomySeedFileSchema.parse(raw);

  const fileLabel = path.basename(filePath);
  const themeCount = parsed.subjects.reduce((acc, s) => acc + s.themes.length, 0);
  const microThemeCount = parsed.subjects.reduce(
    (acc, s) =>
      acc + s.themes.reduce((tAcc, t) => tAcc + t.micro_themes.length, 0),
    0
  );

  // Referential integrity validation before any DB write
  const validTriples = new Set<string>();
  const subjectNameBySlug = new Map<string, string>();
  const themeNameByKey = new Map<string, string>();
  for (const subject of parsed.subjects) {
    subjectNameBySlug.set(subject.slug, subject.name);
    for (const theme of subject.themes) {
      themeNameByKey.set(`${subject.slug}/${theme.slug}`, theme.name);
      for (const mt of theme.micro_themes) {
        validTriples.add(`${subject.slug}/${theme.slug}/${mt.slug}`);
      }
    }
  }

  for (const q of parsed.questions) {
    const key = `${q.subject_slug}/${q.theme_slug}/${q.micro_theme_slug}`;
    if (!validTriples.has(key)) {
      throw new Error(
        `[${fileLabel}] Question "${q.slug}" references unknown taxonomy path "${key}".`
      );
    }
  }

  console.log(
    `[VALID] ${fileLabel}: ${parsed.subjects.length} subject(s), ${themeCount} theme(s), ${microThemeCount} micro-theme(s), ${parsed.questions.length} question(s).`
  );

  if (dryRun) {
    return;
  }

  const supabase = createSeedAdminClient();

  const subjectIdBySlug = new Map<string, string>();
  const themeIdByKey = new Map<string, string>();
  const microThemeIdByKey = new Map<string, string>();

  // 1. Upsert Subjects (idempotent on slug)
  for (const subject of parsed.subjects) {
    const { data: subRow, error: subErr } = await supabase
      .from('subjects')
      .upsert(
        {
          slug: subject.slug,
          name: subject.name,
          name_hi: subject.name_hi ?? null,
          icon: subject.icon,
          sort_order: subject.sort_order,
          is_active: subject.is_active,
        },
        { onConflict: 'slug' }
      )
      .select('id, slug')
      .single();

    if (subErr || !subRow) {
      throw new Error(
        `Failed upserting subject "${subject.slug}": ${subErr?.message ?? 'unknown error'}`
      );
    }

    subjectIdBySlug.set(subject.slug, subRow.id as string);

    // 2. Upsert Themes (idempotent on subject_id, slug)
    for (const theme of subject.themes) {
      const { data: themeRow, error: themeErr } = await supabase
        .from('themes')
        .upsert(
          {
            subject_id: subRow.id,
            slug: theme.slug,
            name: theme.name,
            name_hi: theme.name_hi ?? null,
            sort_order: theme.sort_order,
          },
          { onConflict: 'subject_id,slug' }
        )
        .select('id, slug')
        .single();

      if (themeErr || !themeRow) {
        throw new Error(
          `Failed upserting theme "${theme.slug}": ${themeErr?.message ?? 'unknown error'}`
        );
      }

      const themeKey = `${subject.slug}/${theme.slug}`;
      themeIdByKey.set(themeKey, themeRow.id as string);

      // 3. Upsert Micro-Themes (idempotent on theme_id, slug)
      for (const mt of theme.micro_themes) {
        const { data: mtRow, error: mtErr } = await supabase
          .from('micro_themes')
          .upsert(
            {
              theme_id: themeRow.id,
              slug: mt.slug,
              name: mt.name,
              name_hi: mt.name_hi ?? null,
              priority_tier: mt.priority_tier,
              sort_order: mt.sort_order,
              short_note: mt.short_note ?? null,
              short_note_hi: mt.short_note_hi ?? null,
              is_free_sample: mt.is_free_sample,
            },
            { onConflict: 'theme_id,slug' }
          )
          .select('id, slug')
          .single();

        if (mtErr || !mtRow) {
          throw new Error(
            `Failed upserting micro-theme "${mt.slug}": ${mtErr?.message ?? 'unknown error'}`
          );
        }

        microThemeIdByKey.set(`${themeKey}/${mt.slug}`, mtRow.id as string);
      }
    }
  }

  // 4. Upsert Questions (idempotent via unique partial index on slug)
  let upsertedQuestions = 0;
  for (const q of parsed.questions) {
    const subjectId = subjectIdBySlug.get(q.subject_slug) ?? null;
    const themeId =
      themeIdByKey.get(`${q.subject_slug}/${q.theme_slug}`) ?? null;
    const microThemeId =
      microThemeIdByKey.get(
        `${q.subject_slug}/${q.theme_slug}/${q.micro_theme_slug}`
      ) ?? null;

    const payload = {
      slug: q.slug,
      paper_type: q.paper_type,
      source_type: q.source_type,
      exam_source: q.exam_source,
      year: q.exam_year ?? null,
      exam_year: q.exam_year ?? null,
      subject: subjectNameBySlug.get(q.subject_slug) ?? 'Polity',
      module_name:
        themeNameByKey.get(`${q.subject_slug}/${q.theme_slug}`) ?? 'General',
      topic: q.topic,
      concept_cluster: q.concept_cluster,
      subject_id: subjectId,
      theme_id: themeId,
      micro_theme_id: microThemeId,
      question_format: q.question_format,
      question_text: q.question_text,
      question_text_hi: q.question_text_hi ?? null,
      statements: q.statements,
      statements_hi: q.statements_hi ?? null,
      options: q.options,
      options_hi: q.options_hi ?? null,
      correct_option: q.correct_option,
      explanation: q.explanation,
      explanation_hi: q.explanation_hi ?? null,
      step_by_step_logic: q.step_by_step_logic,
      step_by_step_logic_hi: q.step_by_step_logic_hi ?? null,
      selection_tier: q.selection_tier,
      trap_keywords: q.trap_keywords,
      trap_keywords_hi: q.trap_keywords_hi ?? null,
      signal_tags: q.signal_tags,
      peer_accuracy: q.peer_accuracy,
    };

    const { data: existing } = await supabase
      .from('questions')
      .select('id')
      .eq('slug', q.slug)
      .maybeSingle();

    if (existing?.id) {
      const { error: updErr } = await supabase
        .from('questions')
        .update(payload)
        .eq('id', existing.id);
      if (updErr) {
        throw new Error(`Failed updating question "${q.slug}": ${updErr.message}`);
      }
    } else {
      const { error: insErr } = await supabase.from('questions').insert(payload);
      if (insErr) {
        throw new Error(`Failed inserting question "${q.slug}": ${insErr.message}`);
      }
    }
    upsertedQuestions += 1;
  }

  console.log(
    `[OK] Seeded ${fileLabel}: ${subjectIdBySlug.size} subjects, ${themeIdByKey.size} themes, ${microThemeIdByKey.size} micro-themes, ${upsertedQuestions} questions.`
  );
}

async function main() {
  const { dryRun, file } = parseCliArgs(process.argv.slice(2));
  const files = discoverTaxonomyFiles(file);

  if (files.length === 0) {
    console.warn('No *-taxonomy.json files found in data/seeds/.');
    return;
  }

  for (const fp of files) {
    await seedTaxonomyFile(fp, dryRun);
  }

  console.log(
    dryRun
      ? '[DRY-RUN COMPLETE] All taxonomy seed files passed Zod & referential integrity checks.'
      : '[COMPLETE] Taxonomy seeding finished cleanly.'
  );
}

main().catch((err) => {
  console.error('[SEED TAXONOMY ERROR]', err);
  process.exit(1);
});
