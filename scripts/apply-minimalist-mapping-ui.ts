import fs from 'node:fs';
import path from 'node:path';

function readNormalized(relPath: string): { absPath: string; content: string } {
  const absPath = path.resolve(process.cwd(), relPath);
  const content = fs.readFileSync(absPath, 'utf-8').replace(/\r\n/g, '\n');
  return { absPath, content };
}

function replaceExact(
  content: string,
  target: string,
  replacement: string,
  label: string
): string {
  if (!content.includes(target)) {
    throw new Error(`Anchor not found for [${label}]`);
  }
  return content.replace(target, replacement);
}

/**
 * 1) InteractiveMapCanvas.tsx — Minimalist label density & generous breathing room
 */
function patchMapCanvas() {
  const rel = 'components/mapping/InteractiveMapCanvas.tsx';
  let { absPath, content } = readNormalized(rel);

  if (content.includes('const isZoomedIn = zoom >= 6.4;')) {
    console.log(`[SKIP] ${rel} already minimalist.`);
    return;
  }

  content = replaceExact(
    content,
    `    const zoom = viewState.zoom;\n    const isZoomedIn = zoom >= 5.75;`,
    `    const zoom = viewState.zoom;\n    const isZoomedIn = zoom >= 6.4;`,
    'InteractiveMapCanvas zoom threshold'
  );

  content = replaceExact(
    content,
    `    // Lightweight screen-space bounding-box collision check (extra breathing room at world zoom 2–3)\n    const isLowWorldZoom = zoom <= 3.5;\n    const padX = isLowWorldZoom ? 10 : 4;\n    const padY = isLowWorldZoom ? 6 : 3;\n    const maxLabels = isLowWorldZoom ? 28 : 120;`,
    `    // Minimalist screen-space collision check: keep map uncluttered; hover/click always reveals label\n    const isLowWorldZoom = zoom <= 3.5;\n    const padX = isLowWorldZoom ? 18 : 14;\n    const padY = isLowWorldZoom ? 12 : 10;\n    const maxLabels = isLowWorldZoom ? 14 : zoom >= 6.5 ? 38 : 22;`,
    'InteractiveMapCanvas minimalist density'
  );

  fs.writeFileSync(absPath, content, 'utf-8');
  console.log(`[OK] Patched ${rel} (minimalist label density).`);
}

/**
 * 2) LocationDetailDrawer.tsx — Crisp Geological Class Pill + Dynamic Port/Corridor Labels
 */
function patchDetailDrawer() {
  const rel = 'components/mapping/LocationDetailDrawer.tsx';
  let { absPath, content } = readNormalized(rel);

  if (content.includes('function getGeologicalClassBadge(')) {
    console.log(`[SKIP] ${rel} already upgraded.`);
    return;
  }

  // Inject compact classification helpers near top of file (before default export)
  const helpers = `
function getGeologicalClassBadge(mountainType?: string): {
  label: string;
  tone: string;
} | null {
  if (!mountainType) return null;
  const s = mountainType.toLowerCase();
  if (s.includes('volcan') || s.includes('basalt') || s.includes('caldera')) {
    return {
      label: 'VOLCANIC',
      tone: 'border-rose-700/35 bg-rose-700/12 text-rose-900 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
    };
  }
  if (s.includes('block') || s.includes('horst') || s.includes('fault') || s.includes('escarpment')) {
    return {
      label: 'BLOCK / FAULT',
      tone: 'border-violet-700/35 bg-violet-700/12 text-violet-900 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200',
    };
  }
  if (s.includes('residual') || s.includes('relict') || s.includes('old fold') || s.includes('monadnock') || s.includes('precambrian')) {
    return {
      label: 'OLD FOLD · RESIDUAL',
      tone: 'border-amber-700/35 bg-amber-700/12 text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
    };
  }
  if (s.includes('fold') || s.includes('himalay') || s.includes('alpine') || s.includes('purvanchal')) {
    return {
      label: 'YOUNG FOLD',
      tone: 'border-emerald-700/35 bg-emerald-700/12 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    };
  }
  return null;
}

function getPortClassBadge(resourceType?: string): string | null {
  if (!resourceType) return null;
  const s = resourceType.toLowerCase();
  if (s.includes('riverine')) return 'RIVERINE PORT';
  if (s.includes('tidal')) return 'TIDAL PORT';
  if (s.includes('transshipment')) return 'DEEPWATER TRANSSHIPMENT';
  if (s.includes('artificial')) return 'ARTIFICIAL PORT';
  if (s.includes('natural')) return 'NATURAL HARBOUR';
  if (s.includes('private') || s.includes('non-major')) return 'PRIVATE / NON-MAJOR';
  return null;
}

export default function LocationDetailDrawer(`;

  content = replaceExact(
    content,
    `export default function LocationDetailDrawer(`,
    helpers,
    'LocationDetailDrawer helper injection'
  );

  // Upgrade Mountain Type Pill to show crisp Geological Class badge + full type
  content = replaceExact(
    content,
    `                        {meta.mountain_type && (\n                          <span className="rounded-md border border-amber-700/30 bg-amber-700/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200">\n                            {meta.mountain_type}\n                          </span>\n                        )}`,
    `                        {meta.mountain_type && (() => {\n                          const geoBadge = getGeologicalClassBadge(meta.mountain_type);\n                          return (\n                            <>\n                              {geoBadge && (\n                                <span className={\`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold tracking-wider \${geoBadge.tone}\`}>\n                                  {geoBadge.label}\n                                </span>\n                              )}\n                              <span className="rounded-md border border-amber-700/30 bg-amber-700/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200">\n                                {meta.mountain_type}\n                              </span>\n                            </>\n                          );\n                        })()}`,
    'LocationDetailDrawer mountain_type badge'
  );

  // Upgrade Human & Economic Dossier labels for Ports, Corridors & Waterways
  const oldHumanGrid = `                      {meta.tribe_status && (
                        <span
                          className={\`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase \${
                            meta.tribe_status.toUpperCase().includes('PVTG')
                              ? 'border-[#9A3412]/45 bg-[#9A3412]/15 text-[#9A3412] dark:border-orange-400/45 dark:bg-orange-500/20 dark:text-orange-300'
                              : 'border-amber-700/35 bg-amber-700/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300'
                          }\`}
                        >
                          {meta.tribe_status}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {meta.mineral_or_crop && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {isHi ? 'खनिज / संसाधन' : 'Mineral / Resource'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.mineral_or_crop}
                          </div>
                        </div>
                      )}

                      {meta.state_or_basin && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {isHi ? 'राज्य / बेसिन' : 'State / Basin'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.state_or_basin}
                          </div>
                        </div>
                      )}
                    </div>

                    {meta.river_or_coast && (
                      <div className="flex items-center gap-2 rounded-lg border border-sky-700/25 bg-sky-700/[0.06] px-2.5 py-2 text-[11px] dark:border-sky-400/25 dark:bg-sky-400/10">
                        <Waves className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                          {isHi ? 'नदी / तट:' : 'River / Coast:'}
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.river_or_coast}
                        </span>
                      </div>
                    )}

                    {meta.strategic_importance && (
                      <div className="rounded-lg border border-[#78350F]/20 bg-[#FBF8F1]/90 p-2.5 text-[11.5px] leading-relaxed text-[#5C564C] dark:border-[#D99B43]/25 dark:bg-[#141311]/90 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#78350F] dark:text-[#FBBF24]">
                          {isHi ? 'रणनीतिक महत्व: ' : 'Strategic Importance: '}
                        </span>
                        {meta.strategic_importance}
                      </div>
                    )}`;

  const newHumanGrid = `                      {meta.feature_type === 'port' &&
                        getPortClassBadge(meta.resource_type) && (
                          <span className="rounded-md border border-sky-700/35 bg-sky-700/12 px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200">
                            {getPortClassBadge(meta.resource_type)}
                          </span>
                        )}

                      {meta.tribe_status && (
                        <span
                          className={\`rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold uppercase \${
                            meta.tribe_status.toUpperCase().includes('PVTG')
                              ? 'border-[#9A3412]/45 bg-[#9A3412]/15 text-[#9A3412] dark:border-orange-400/45 dark:bg-orange-500/20 dark:text-orange-300'
                              : 'border-amber-700/35 bg-amber-700/10 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300'
                          }\`}
                        >
                          {meta.tribe_status}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {meta.mineral_or_crop && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {meta.feature_type === 'port'
                              ? isHi
                                ? 'कार्गो व पृष्ठप्रदेश'
                                : 'Cargo & Hinterland'
                              : meta.feature_type === 'corridor'
                                ? isHi
                                  ? 'व्यापार व उद्देश्य'
                                  : 'Trade & Purpose'
                                : meta.feature_type === 'waterway'
                                  ? isHi
                                    ? 'प्रमुख कार्गो'
                                    : 'Key Cargo'
                                  : isHi
                                    ? 'खनिज / संसाधन'
                                    : 'Mineral / Resource'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.mineral_or_crop}
                          </div>
                        </div>
                      )}

                      {meta.state_or_basin && (
                        <div className="rounded-lg border border-[#DED5C3]/90 bg-[#FBF8F1] p-2.5 dark:border-[#2E2A24] dark:bg-[#141311]">
                          <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#5C564C] dark:text-[#A39B8E]">
                            {meta.feature_type === 'corridor'
                              ? isHi
                                ? 'मार्ग व प्रमुख पड़ाव'
                                : 'Route & Key Stops'
                              : meta.feature_type === 'port'
                                ? isHi
                                  ? 'तट व स्थिति'
                                  : 'Coast & Position'
                                : isHi
                                  ? 'राज्य / बेसिन'
                                  : 'State / Basin'}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                            {meta.state_or_basin}
                          </div>
                        </div>
                      )}
                    </div>

                    {meta.river_or_coast && (
                      <div className="flex items-center gap-2 rounded-lg border border-sky-700/25 bg-sky-700/[0.06] px-2.5 py-2 text-[11px] dark:border-sky-400/25 dark:bg-sky-400/10">
                        <Waves className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                          {meta.feature_type === 'port'
                            ? isHi
                              ? 'तट / जल निकाय:'
                              : 'Coast / Waterbody:'
                            : isHi
                              ? 'नदी / तट:'
                              : 'River / Coast:'}
                        </span>
                        <span className="font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
                          {meta.river_or_coast}
                        </span>
                      </div>
                    )}

                    {meta.strategic_importance && (
                      <div className="rounded-lg border border-[#78350F]/20 bg-[#FBF8F1]/90 p-2.5 text-[11.5px] leading-relaxed text-[#5C564C] dark:border-[#D99B43]/25 dark:bg-[#141311]/90 dark:text-[#D5CEC2]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#78350F] dark:text-[#FBBF24]">
                          {meta.feature_type === 'port' || meta.feature_type === 'corridor'
                            ? isHi
                              ? 'कनेक्टिविटी व रणनीतिक महत्व: '
                              : 'Connectivity & Strategic Role: '
                            : isHi
                              ? 'रणनीतिक महत्व: '
                              : 'Strategic Importance: '}
                        </span>
                        {meta.strategic_importance}
                      </div>
                    )}`;

  content = replaceExact(
    content,
    oldHumanGrid,
    newHumanGrid,
    'LocationDetailDrawer human_economic card'
  );

  fs.writeFileSync(absPath, content, 'utf-8');
  console.log(`[OK] Patched ${rel} (geological & port/corridor dossier cards).`);
}

/**
 * 3) MappingHubClient.tsx — Contextual Minimalist Type Filter Chips
 *    (Fold / Block / Residual / Volcanic for Mountains; Natural / Artificial / Tidal / Riverine for Ports)
 */
function patchMappingHubClient() {
  const rel = 'components/mapping/MappingHubClient.tsx';
  let { absPath, content } = readNormalized(rel);

  if (content.includes('mountainTypeFilter')) {
    console.log(`[SKIP] ${rel} already has minimalist type filter chips.`);
    return;
  }

  // A. Inject pure filter helpers before default export
  const filterHelpers = `
type MountainTypeFilter = 'all' | 'fold' | 'block' | 'residual' | 'volcanic';
type PortTypeFilter = 'all' | 'natural' | 'artificial' | 'tidal' | 'riverine';

function matchesMountainTypeFilter(
  loc: { sub_category: string; metadata?: Record<string, unknown> | null },
  filter: MountainTypeFilter
): boolean {
  if (filter === 'all') return true;
  if (
    loc.sub_category !== 'mountains_passes' &&
    loc.sub_category !== 'world_mountains_plateaus'
  ) {
    return true;
  }
  const mt = String(loc.metadata?.mountain_type ?? '').toLowerCase();
  if (!mt) return false;
  if (filter === 'volcanic') {
    return mt.includes('volcan') || mt.includes('basalt') || mt.includes('caldera');
  }
  if (filter === 'block') {
    return (
      mt.includes('block') ||
      mt.includes('horst') ||
      mt.includes('fault') ||
      mt.includes('escarpment')
    );
  }
  if (filter === 'residual') {
    return (
      mt.includes('residual') ||
      mt.includes('relict') ||
      mt.includes('old fold') ||
      mt.includes('monadnock') ||
      mt.includes('precambrian')
    );
  }
  if (filter === 'fold') {
    return (
      (mt.includes('fold') ||
        mt.includes('himalay') ||
        mt.includes('alpine') ||
        mt.includes('purvanchal')) &&
      !mt.includes('old fold') &&
      !mt.includes('relict')
    );
  }
  return true;
}

function matchesPortTypeFilter(
  loc: { sub_category: string; metadata?: Record<string, unknown> | null },
  filter: PortTypeFilter
): boolean {
  if (filter === 'all') return true;
  const featureType = String(loc.metadata?.feature_type ?? '').toLowerCase();
  if (featureType !== 'port') return true;
  const rt = String(loc.metadata?.resource_type ?? '').toLowerCase();
  if (filter === 'natural') return rt.includes('natural');
  if (filter === 'artificial') return rt.includes('artificial');
  if (filter === 'tidal') return rt.includes('tidal');
  if (filter === 'riverine') return rt.includes('riverine');
  return true;
}

export default function MappingHubClient(`;

  content = replaceExact(
    content,
    `export default function MappingHubClient(`,
    filterHelpers,
    'MappingHubClient helper injection'
  );

  // B. Add state hooks right below activeLayers
  content = replaceExact(
    content,
    `  const [activeLayers, setActiveLayers] = useState<Set<MapSubCategory>>(\n    () => new Set<MapSubCategory>(['rivers'])\n  );`,
    `  const [activeLayers, setActiveLayers] = useState<Set<MapSubCategory>>(\n    () => new Set<MapSubCategory>(['rivers'])\n  );\n  const [mountainTypeFilter, setMountainTypeFilter] = useState<MountainTypeFilter>('all');\n  const [portTypeFilter, setPortTypeFilter] = useState<PortTypeFilter>('all');`,
    'MappingHubClient filter state'
  );

  // C. Apply filters inside visibleLocations
  content = replaceExact(
    content,
    `      if (pyqOnly && loc.pyq_years.length === 0) return false;\n      if (mustMemorizeOnly && !isMustMemorizeLocation(loc)) return false;\n      if (searchQuery.trim() && !matchesAtlasSearch(loc, searchQuery)) {\n        return false;\n      }\n      return true;`,
    `      if (pyqOnly && loc.pyq_years.length === 0) return false;\n      if (mustMemorizeOnly && !isMustMemorizeLocation(loc)) return false;\n      if (!matchesMountainTypeFilter(loc, mountainTypeFilter)) return false;\n      if (!matchesPortTypeFilter(loc, portTypeFilter)) return false;\n      if (searchQuery.trim() && !matchesAtlasSearch(loc, searchQuery)) {\n        return false;\n      }\n      return true;`,
    'MappingHubClient visibleLocations predicate'
  );

  content = replaceExact(
    content,
    `    pyqOnly,\n    mustMemorizeOnly,\n    activeLayers,\n    searchQuery,\n  ]);`,
    `    pyqOnly,\n    mustMemorizeOnly,\n    mountainTypeFilter,\n    portTypeFilter,\n    activeLayers,\n    searchQuery,\n  ]);`,
    'MappingHubClient visibleLocations deps'
  );

  // D. Render slim contextual filter pills right beside the Active Layers summary chip in Explore mode
  const hudAnchor = `                /* Explore Mode: Single Slim Translucent Active Layers Summary Chip */\n                <div className="relative">`;
  const hudStart = content.indexOf(hudAnchor);
  if (hudStart === -1) {
    throw new Error('Anchor not found for [MappingHubClient Explore HUD]');
  }

  // Locate matching closing </div> of `<div className="relative">` via balanced div scan
  const relDivStart = content.indexOf('<div className="relative">', hudStart);
  let cursor = relDivStart;
  let depth = 0;
  let relDivEnd = -1;
  const tagRe = /<\/?div\b/g;
  tagRe.lastIndex = relDivStart;
  while (true) {
    const m = tagRe.exec(content);
    if (!m) break;
    if (m[0] === '<div') {
      depth++;
    } else {
      depth--;
      if (depth === 0) {
        relDivEnd = m.index + '</div>'.length;
        break;
      }
    }
    cursor = m.index + m[0].length;
  }
  if (relDivEnd === -1 || cursor === relDivStart) {
    throw new Error('Could not find balanced closing </div> for Active Layers chip');
  }

  const contextualChipsJsx = `
                  {/* Minimalist Contextual Type Filter Pills (Mountains & Ports) */}
                  {(activeLayers.has('mountains_passes') ||
                    activeLayers.has('world_mountains_plateaus')) && (
                    <div
                      role="group"
                      aria-label="Filter mountains by geological type"
                      className="inline-flex items-center gap-0.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 p-0.5 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92"
                    >
                      {(
                        [
                          { id: 'all', en: 'All', hi: 'सभी' },
                          { id: 'fold', en: 'Fold', hi: 'वलित' },
                          { id: 'block', en: 'Block', hi: 'ब्लॉक' },
                          { id: 'residual', en: 'Residual', hi: 'अवशिष्ट' },
                          { id: 'volcanic', en: 'Volcanic', hi: 'ज्वालामुखी' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMountainTypeFilter(opt.id)}
                          className={\`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition \${
                            mountainTypeFilter === opt.id
                              ? 'bg-[#14532D] text-[#FBF8F1] shadow-sm dark:bg-[#34A876] dark:text-[#141311]'
                              : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }\`}
                        >
                          {isHi ? opt.hi : opt.en}
                        </button>
                      ))}
                    </div>
                  )}

                  {(activeLayers.has('ports_waterways') ||
                    activeLayers.has('world_minerals_industry')) && (
                    <div
                      role="group"
                      aria-label="Filter ports by type"
                      className="inline-flex items-center gap-0.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 p-0.5 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92"
                    >
                      {(
                        [
                          { id: 'all', en: 'All Ports', hi: 'सभी पोर्ट' },
                          { id: 'natural', en: 'Natural', hi: 'प्राकृतिक' },
                          { id: 'artificial', en: 'Artificial', hi: 'कृत्रिम' },
                          { id: 'tidal', en: 'Tidal', hi: 'ज्वारीय' },
                          { id: 'riverine', en: 'Riverine', hi: 'नदीय' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPortTypeFilter(opt.id)}
                          className={\`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition \${
                            portTypeFilter === opt.id
                              ? 'bg-[#0369A1] text-[#FBF8F1] shadow-sm dark:bg-[#38BDF8] dark:text-[#141311]'
                              : 'text-[#5C564C] hover:text-[#1A1815] dark:text-[#A39B8E] dark:hover:text-[#F3EFE6]'
                          }\`}
                        >
                          {isHi ? opt.hi : opt.en}
                        </button>
                      ))}
                    </div>
                  )}`;

  const originalActiveLayersBlock = content.slice(relDivStart, relDivEnd);
  content =
    content.slice(0, relDivStart) +
    `<>\n                ${originalActiveLayersBlock}\n${contextualChipsJsx}\n                </>` +
    content.slice(relDivEnd);

  fs.writeFileSync(absPath, content, 'utf-8');
  console.log(`[OK] Patched ${rel} (contextual minimalist mountain & port filter chips).`);
}

function main() {
  patchMapCanvas();
  patchDetailDrawer();
  patchMappingHubClient();
  console.log('\n=== MINIMALIST MAPPING UI PATCH COMPLETE ===');
}

main();
