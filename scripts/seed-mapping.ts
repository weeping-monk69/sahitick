import fs from 'node:fs';
import path from 'node:path';
import {
  MappingSeedFileSchema,
  type MappingSeedFile,
} from '../lib/seedSchemas';
import {
  derivePillarFromLegacy,
  deriveSubCategoryFromLegacy,
} from '../types/mapping';
import { createSeedAdminClient, parseCliArgs } from './_env';

const MODULAR_MAPPING_DIR = path.resolve(
  process.cwd(),
  'data',
  'seeds',
  'mapping'
);
const LEGACY_SEEDS_DIR = path.resolve(process.cwd(), 'data', 'seeds');

/**
 * Guardrail #1: Once `data/seeds/mapping/` contains `*-mapping.json` files,
 * load ONLY from `data/seeds/mapping/` so v2 legacy files are never merged
 * alongside v3 packs.
 */
function discoverMappingFiles(specificFile?: string): string[] {
  if (specificFile) {
    return [path.resolve(process.cwd(), specificFile)];
  }

  if (fs.existsSync(MODULAR_MAPPING_DIR)) {
    const modularFiles = fs
      .readdirSync(MODULAR_MAPPING_DIR)
      .filter((name) => name.endsWith('-mapping.json'))
      .sort()
      .map((name) => path.join(MODULAR_MAPPING_DIR, name));

    if (modularFiles.length > 0) {
      return modularFiles;
    }
  }

  if (!fs.existsSync(LEGACY_SEEDS_DIR)) return [];
  return fs
    .readdirSync(LEGACY_SEEDS_DIR)
    .filter((name) => name.endsWith('-mapping.json'))
    .sort()
    .map((name) => path.join(LEGACY_SEEDS_DIR, name));
}

async function seedMappingFile(
  filePath: string,
  dryRun: boolean,
  globalSlugPool: Set<string>
): Promise<void> {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const parsed: MappingSeedFile = MappingSeedFileSchema.parse(raw);

  const fileLabel = path.basename(filePath);
  const localSlugSet = new Set(parsed.locations.map((loc) => loc.slug));

  for (const q of parsed.questions) {
    for (const locSlug of q.location_slugs) {
      if (!localSlugSet.has(locSlug) && !globalSlugPool.has(locSlug)) {
        throw new Error(
          `[${fileLabel}] Question "${q.slug}" references unknown map_location slug "${locSlug}".`
        );
      }
    }
  }

  console.log(
    `[VALID] ${fileLabel} (${parsed.region}${parsed.pillar ? ` · ${parsed.pillar}` : ''}): ${parsed.locations.length} location(s), ${parsed.questions.length} linked question(s).`
  );

  if (dryRun) {
    return;
  }

  const supabase = createSeedAdminClient();
  const locationIdBySlug = new Map<string, string>();

  // 1. Upsert map_locations (idempotent on slug — upgrades existing v2 rows in place)
  for (const loc of parsed.locations) {
    const subjectPillar = derivePillarFromLegacy(
      loc.category,
      loc.subject_pillar
    );
    const subCategory = deriveSubCategoryFromLegacy(
      loc.category,
      loc.region,
      loc.sub_category
    );

    const needsCompatSubCat =
      subCategory === 'plateaus' ||
      subCategory === 'lakes' ||
      subCategory === 'islands_channels';

    const metadataPayload = needsCompatSubCat
      ? {
          ...(loc.metadata ?? {}),
          feature_type:
            loc.metadata?.feature_type ??
            (subCategory === 'plateaus'
              ? 'plateau'
              : subCategory === 'lakes'
                ? 'lake'
                : 'island_channel'),
          atlas_sub_category: subCategory,
        }
      : loc.metadata ?? {};

    const baseUpsertRow = {
      slug: loc.slug,
      name: loc.name,
      name_hi: loc.name_hi ?? null,
      region: loc.region,
      category: loc.category,
      subject_pillar: subjectPillar,
      sub_category: subCategory,
      state_or_country: loc.state_or_country ?? null,
      era_or_period: loc.era_or_period ?? null,
      metadata: metadataPayload,
      lat: loc.lat,
      lng: loc.lng,
      zoom_level: loc.zoom_level,
      geojson_path: loc.geojson_path ?? null,
      quick_facts: loc.quick_facts,
      quick_facts_hi: loc.quick_facts_hi ?? null,
      pyq_years: loc.pyq_years,
      is_free_sample: loc.is_free_sample,
    };

    let { data: locRow, error: locErr } = await supabase
      .from('map_locations')
      .upsert(baseUpsertRow, { onConflict: 'slug' })
      .select('id, slug')
      .single();

    // Backwards-compatible fallback if production DB check constraint has not yet applied v5 sub-category migration
    if (
      locErr &&
      needsCompatSubCat &&
      (locErr.code === '23514' ||
        locErr.message.includes('check constraint'))
    ) {
      const fallbackCat =
        subCategory === 'lakes' ? 'rivers' : 'mountains_passes';
      const retry = await supabase
        .from('map_locations')
        .upsert(
          {
            ...baseUpsertRow,
            category: fallbackCat,
            sub_category: fallbackCat,
          },
          { onConflict: 'slug' }
        )
        .select('id, slug')
        .single();
      locRow = retry.data;
      locErr = retry.error;
    }

    if (locErr || !locRow) {
      throw new Error(
        `Failed upserting map_location "${loc.slug}": ${locErr?.message ?? 'unknown error'}`
      );
    }

    locationIdBySlug.set(loc.slug, locRow.id as string);
  }

  // Resolve any cross-file location slugs already present in Supabase
  const missingCrossSlugs = new Set<string>();
  for (const q of parsed.questions) {
    for (const s of q.location_slugs) {
      if (!locationIdBySlug.has(s)) missingCrossSlugs.add(s);
    }
  }
  if (missingCrossSlugs.size > 0) {
    const { data: crossRows } = await supabase
      .from('map_locations')
      .select('id, slug')
      .in('slug', Array.from(missingCrossSlugs));
    if (Array.isArray(crossRows)) {
      for (const r of crossRows) {
        locationIdBySlug.set(r.slug as string, r.id as string);
      }
    }
  }

  // 2. Upsert linked questions + map_location_questions junction rows
  let upsertedQuestions = 0;
  let linkedPairs = 0;

  for (const q of parsed.questions) {
    const primaryLocationId =
      locationIdBySlug.get(q.location_slugs[0]) ?? null;

    const payload = {
      slug: q.slug,
      paper_type: q.paper_type,
      source_type: q.source_type,
      exam_source: q.exam_source,
      year: q.exam_year ?? null,
      exam_year: q.exam_year ?? null,
      subject: q.subject,
      module_name: q.module_name,
      topic: q.topic,
      concept_cluster: q.concept_cluster,
      question_format: q.question_format,
      map_location_id: primaryLocationId,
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

    let questionId: string;
    if (existing?.id) {
      const { error: updErr } = await supabase
        .from('questions')
        .update(payload)
        .eq('id', existing.id);
      if (updErr) {
        throw new Error(
          `Failed updating map question "${q.slug}": ${updErr.message}`
        );
      }
      questionId = existing.id as string;
    } else {
      const { data: insRow, error: insErr } = await supabase
        .from('questions')
        .insert(payload)
        .select('id')
        .single();
      if (insErr || !insRow) {
        throw new Error(
          `Failed inserting map question "${q.slug}": ${insErr?.message ?? 'unknown error'}`
        );
      }
      questionId = insRow.id as string;
    }

    upsertedQuestions += 1;

    const junctionRows = q.location_slugs
      .map((slug) => locationIdBySlug.get(slug))
      .filter((id): id is string => Boolean(id))
      .map((map_location_id) => ({
        map_location_id,
        question_id: questionId,
      }));

    if (junctionRows.length > 0) {
      const { error: jErr } = await supabase
        .from('map_location_questions')
        .upsert(junctionRows, { onConflict: 'map_location_id,question_id' });

      if (jErr) {
        throw new Error(
          `Failed linking map_location_questions for "${q.slug}": ${jErr.message}`
        );
      }
      linkedPairs += junctionRows.length;
    }
  }

  console.log(
    `[OK] Seeded ${fileLabel}: ${locationIdBySlug.size} locations, ${upsertedQuestions} questions, ${linkedPairs} map-question links.`
  );
}

async function main() {
  const { dryRun, file } = parseCliArgs(process.argv.slice(2));
  const files = discoverMappingFiles(file);

  if (files.length === 0) {
    console.warn(
      'No *-mapping.json files found in data/seeds/mapping/ or data/seeds/.'
    );
    return;
  }

  // Pre-collect all location slugs across discovered files for cross-pack validation
  const globalSlugPool = new Set<string>();
  for (const fp of files) {
    const raw = JSON.parse(fs.readFileSync(fp, 'utf-8'));
    if (Array.isArray(raw?.locations)) {
      for (const loc of raw.locations) {
        if (typeof loc?.slug === 'string') globalSlugPool.add(loc.slug);
      }
    }
  }

  console.log(
    `[DISCOVERY] Found ${files.length} mapping seed pack(s) in ${path.relative(process.cwd(), path.dirname(files[0]))}`
  );

  for (const fp of files) {
    await seedMappingFile(fp, dryRun, globalSlugPool);
  }

  console.log(
    dryRun
      ? '[DRY-RUN COMPLETE] All mapping seed packs passed Zod & referential integrity checks.'
      : '[COMPLETE] Atlas mapping seeding finished cleanly.'
  );
}

main().catch((err) => {
  console.error('[SEED MAPPING ERROR]', err);
  process.exit(1);
});
