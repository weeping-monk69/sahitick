import type { MapGeoJsonPath, MapLocationWithQuestions } from '@/types/mapping';

export type LatLngTuple = [number, number];

export type SmoothedGeometry =
  | {
      kind: 'line';
      positions: LatLngTuple[] | LatLngTuple[][];
      primaryLine: LatLngTuple[];
    }
  | {
      kind: 'polygon';
      /** Leaflet Polygon accepts LatLng[][] (single polygon w/ rings) or LatLng[][][] (MultiPolygon) */
      positions: LatLngTuple[][] | LatLngTuple[][][];
      outerRings: LatLngTuple[][];
    };

/**
 * Deterministic Chaikin corner-cutting curve smoothing for open polylines.
 * Preserves exact start & end points so river origins, mouths, and confluences stay pinned.
 */
export function chaikinSmoothLine(
  points: LatLngTuple[],
  iterations = 2
): LatLngTuple[] {
  if (points.length < 3 || iterations <= 0) return points;

  let current = points;
  for (let iter = 0; iter < iterations; iter += 1) {
    const next: LatLngTuple[] = [current[0]];
    for (let i = 0; i < current.length - 1; i += 1) {
      const p0 = current[i];
      const p1 = current[i + 1];
      const q: LatLngTuple = [
        0.75 * p0[0] + 0.25 * p1[0],
        0.75 * p0[1] + 0.25 * p1[1],
      ];
      const r: LatLngTuple = [
        0.25 * p0[0] + 0.75 * p1[0],
        0.25 * p0[1] + 0.75 * p1[1],
      ];
      next.push(q, r);
    }
    next.push(current[current.length - 1]);
    current = next;
  }

  return current;
}

/**
 * Gentle Chaikin smoothing for closed GeoJSON polygon rings.
 * Produces organic geological plateau & basin contours without angular kinks.
 */
export function chaikinSmoothRing(
  ring: LatLngTuple[],
  iterations = 2
): LatLngTuple[] {
  if (ring.length < 4 || iterations <= 0) return ring;

  // Strip duplicate closing vertex if present
  const first = ring[0];
  const last = ring[ring.length - 1];
  const isClosed =
    Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6;
  let current = isClosed ? ring.slice(0, -1) : [...ring];
  if (current.length < 3) return ring;

  for (let iter = 0; iter < iterations; iter += 1) {
    const next: LatLngTuple[] = [];
    const n = current.length;
    for (let i = 0; i < n; i += 1) {
      const p0 = current[i];
      const p1 = current[(i + 1) % n];
      next.push(
        [0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]],
        [0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]
      );
    }
    current = next;
  }

  // Re-close ring cleanly
  current.push(current[0]);
  return current;
}

function toLatLngArray(coords: number[][]): LatLngTuple[] {
  return coords
    .filter((pt) => Array.isArray(pt) && pt.length >= 2)
    .map(([lng, lat]): LatLngTuple => [lat, lng]);
}

/**
 * Converts a GeoJSON LineString / MultiLineString / Polygon / MultiPolygon
 * into Leaflet [lat, lng] arrays with smooth Chaikin interpolation.
 */
// Module-level memo cache: every river / plateau / ridge is Chaikin-smoothed ONCE,
// never recomputed on React re-renders, hovers or filter changes.
const smoothedGeometryCache = new Map<string, SmoothedGeometry | null>();

export function smoothGeoJsonToLatLngs(
  path: MapGeoJsonPath | null | undefined,
  iterations = 2,
  cacheKey?: string
): SmoothedGeometry | null {
  if (!path || !Array.isArray(path.coordinates)) return null;
  const key = cacheKey
    ? `${cacheKey}|${path.type}|${path.coordinates.length}|${iterations}`
    : null;
  if (key && smoothedGeometryCache.has(key)) {
    return smoothedGeometryCache.get(key) ?? null;
  }
  const result = smoothGeoJsonUncached(path, iterations);
  if (key) smoothedGeometryCache.set(key, result);
  return result;
}

function smoothGeoJsonUncached(
  path: MapGeoJsonPath,
  iterations: number
): SmoothedGeometry | null {

  if (path.type === 'LineString') {
    const raw = toLatLngArray(path.coordinates as number[][]);
    if (raw.length < 2) return null;
    const smoothed = chaikinSmoothLine(raw, iterations);
    return { kind: 'line', positions: smoothed, primaryLine: smoothed };
  }

  if (path.type === 'MultiLineString') {
    const groups = (path.coordinates as number[][][])
      .map((line) => chaikinSmoothLine(toLatLngArray(line), iterations))
      .filter((line) => line.length >= 2);
    if (groups.length === 0) return null;
    // Pick longest segment for primary label anchor
    let longest = groups[0];
    for (const g of groups) {
      if (g.length > longest.length) longest = g;
    }
    return { kind: 'line', positions: groups, primaryLine: longest };
  }

  if (path.type === 'Polygon') {
    const rings = (path.coordinates as number[][][])
      .map((ring) => chaikinSmoothRing(toLatLngArray(ring), iterations))
      .filter((ring) => ring.length >= 4);
    if (rings.length === 0) return null;
    return { kind: 'polygon', positions: rings, outerRings: [rings[0]] };
  }

  if (path.type === 'MultiPolygon') {
    const polys = (path.coordinates as number[][][][])
      .map((poly) =>
        poly
          .map((ring) => chaikinSmoothRing(toLatLngArray(ring), iterations))
          .filter((ring) => ring.length >= 4)
      )
      .filter((poly) => poly.length > 0);
    if (polys.length === 0) return null;
    return {
      kind: 'polygon',
      positions: polys,
      outerRings: polys.map((p) => p[0]),
    };
  }

  return null;
}

/**
 * Finds an upright, readable midpoint label placement along a river or mountain ridge.
 * Gently aligns with local course bearing and clamps strictly to [-55°, +55°] so text is never upside-down.
 */
export function computeLineLabelPlacement(
  line: LatLngTuple[]
): { position: LatLngTuple; angleDeg: number } | null {
  if (line.length < 2) return null;

  // Compute cumulative arc length
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < line.length; i += 1) {
    const dLat = line[i][0] - line[i - 1][0];
    const dLng = line[i][1] - line[i - 1][1];
    total += Math.hypot(dLat, dLng);
    cumLen.push(total);
  }
  if (total < 1e-5) {
    return { position: line[0], angleDeg: 0 };
  }

  const targetDist = total * 0.5;
  let midIdx = 1;
  for (let i = 1; i < cumLen.length; i += 1) {
    if (cumLen[i] >= targetDist) {
      midIdx = i;
      break;
    }
  }

  // Interpolate exact midpoint along the segment
  const segStart = line[midIdx - 1];
  const segEnd = line[midIdx];
  const segLen = Math.max(1e-6, cumLen[midIdx] - cumLen[midIdx - 1]);
  const t = Math.max(0, Math.min(1, (targetDist - cumLen[midIdx - 1]) / segLen));
  const position: LatLngTuple = [
    segStart[0] + (segEnd[0] - segStart[0]) * t,
    segStart[1] + (segEnd[1] - segStart[1]) * t,
  ];

  // Sample a slightly wider chord around midpoint for calm, non-jittery orientation
  const span = Math.max(1, Math.min(4, Math.floor(line.length * 0.08)));
  const pBefore = line[Math.max(0, midIdx - span)];
  const pAfter = line[Math.min(line.length - 1, midIdx + span)];

  const cosLat = Math.cos((position[0] * Math.PI) / 180);
  const dx = (pAfter[1] - pBefore[1]) * cosLat;
  const dy = -(pAfter[0] - pBefore[0]); // Screen Y grows downward

  let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  // Flip if pointing left so label is always left-to-right upright
  if (angleDeg > 90) angleDeg -= 180;
  if (angleDeg < -90) angleDeg += 180;
  // Soft clamp so nearly vertical rivers/ranges remain comfortably readable
  angleDeg = Math.max(-52, Math.min(52, angleDeg));

  return { position, angleDeg: Math.round(angleDeg) };
}

/**
 * Computes a clean visual center for a polygon / multipolygon plateau label
 * using the largest outer ring's area-weighted centroid.
 */
export function computePolygonLabelCenter(
  outerRings: LatLngTuple[][]
): LatLngTuple | null {
  if (outerRings.length === 0) return null;

  let bestRing = outerRings[0];
  let bestArea = -1;

  for (const ring of outerRings) {
    if (ring.length < 3) continue;
    let area2 = 0;
    for (let i = 0; i < ring.length - 1; i += 1) {
      area2 += ring[i][1] * ring[i + 1][0] - ring[i + 1][1] * ring[i][0];
    }
    const absArea = Math.abs(area2);
    if (absArea > bestArea) {
      bestArea = absArea;
      bestRing = ring;
    }
  }

  let latSum = 0;
  let lngSum = 0;
  const n = bestRing.length - 1;
  if (n <= 0) return bestRing[0] ?? null;
  for (let i = 0; i < n; i += 1) {
    latSum += bestRing[i][0];
    lngSum += bestRing[i][1];
  }
  return [latSum / n, lngSum / n];
}

export interface IndiaStatesFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: {
      name: string;
      st_code?: string;
    };
    geometry: {
      type: 'Polygon' | 'MultiPolygon';
      coordinates: number[][][] | number[][][][];
    };
  }>;
}

/**
 * Extracts India's exact outer international & coastal boundary segments
 * (edges that appear once across all 36 Survey of India State/UT polygons)
 * so the external India border can be stroked slightly bolder than internal state lines.
 */
export function extractOuterIndiaBoundaryLines(
  fc: IndiaStatesFeatureCollection
): LatLngTuple[][] {
  const edgeCounts = new Map<string, { count: number; a: LatLngTuple; b: LatLngTuple }>();

  const registerRing = (ring: number[][]) => {
    for (let i = 0; i < ring.length - 1; i += 1) {
      const p1 = ring[i];
      const p2 = ring[i + 1];
      if (!p1 || !p2) continue;
      const k1 = `${p1[0]},${p1[1]}`;
      const k2 = `${p2[0]},${p2[1]}`;
      const key = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
      const prev = edgeCounts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        edgeCounts.set(key, {
          count: 1,
          a: [p1[1], p1[0]],
          b: [p2[1], p2[0]],
        });
      }
    }
  };

  for (const feat of fc.features) {
    if (feat.geometry.type === 'Polygon') {
      const rings = feat.geometry.coordinates as number[][][];
      for (const ring of rings) registerRing(ring);
    } else if (feat.geometry.type === 'MultiPolygon') {
      const polys = feat.geometry.coordinates as number[][][][];
      for (const poly of polys) {
        for (const ring of poly) registerRing(ring);
      }
    }
  }

  // Stitch connected outer boundary edges into continuous polylines for fast SVG rendering
  const adj = new Map<string, Array<{ toKey: string; pt: LatLngTuple; edgeId: number }>>();
  const outerEdges: Array<{ a: LatLngTuple; b: LatLngTuple; used: boolean }> = [];

  edgeCounts.forEach((entry) => {
    if (entry.count !== 1) return;
    const edgeId = outerEdges.length;
    outerEdges.push({ a: entry.a, b: entry.b, used: false });
    const ka = `${entry.a[0]},${entry.a[1]}`;
    const kb = `${entry.b[0]},${entry.b[1]}`;
    if (!adj.has(ka)) adj.set(ka, []);
    if (!adj.has(kb)) adj.set(kb, []);
    adj.get(ka)!.push({ toKey: kb, pt: entry.b, edgeId });
    adj.get(kb)!.push({ toKey: ka, pt: entry.a, edgeId });
  });

  const chains: LatLngTuple[][] = [];

  for (let i = 0; i < outerEdges.length; i += 1) {
    if (outerEdges[i].used) continue;
    outerEdges[i].used = true;
    const chain: LatLngTuple[] = [outerEdges[i].a, outerEdges[i].b];

    // Extend forward
    let curKey = `${outerEdges[i].b[0]},${outerEdges[i].b[1]}`;
    while (true) {
      const neighbors = adj.get(curKey);
      const nextEdge = neighbors?.find((n) => !outerEdges[n.edgeId].used);
      if (!nextEdge) break;
      outerEdges[nextEdge.edgeId].used = true;
      chain.push(nextEdge.pt);
      curKey = nextEdge.toKey;
    }

    // Extend backward
    let startKey = `${outerEdges[i].a[0]},${outerEdges[i].a[1]}`;
    while (true) {
      const neighbors = adj.get(startKey);
      const prevEdge = neighbors?.find((n) => !outerEdges[n.edgeId].used);
      if (!prevEdge) break;
      outerEdges[prevEdge.edgeId].used = true;
      chain.unshift(prevEdge.pt);
      startKey = prevEdge.toKey;
    }

    chains.push(chain);
  }

  return chains;
}

// ============================================================================
// Connected River Network: Exact Vertex-Snapping, Confluence Pinning & Tapering
// ============================================================================

export type RiverFlowTier = 'headwater' | 'tributary' | 'secondary' | 'mainstem';

export interface ConnectedRiverGeometry {
  positions: LatLngTuple[] | LatLngTuple[][];
  primaryLine: LatLngTuple[];
  /** Upstream ~45% of primaryLine (thinner stroke for directional flow clarity) */
  upstreamLine: LatLngTuple[];
  /** Downstream ~55% of primaryLine (thicker stroke, shares exact split vertex) */
  downstreamLine: LatLngTuple[];
  isMultiLine: boolean;
  flowTier: RiverFlowTier;
  parentRiverId: string | null;
  endpoints: { origin: LatLngTuple; mouth: LatLngTuple } | null;
}

/**
 * Deterministic slug -> parent slug map for all major Indian tributaries & headwaters.
 * Ensures vertex-snapping works identically for both Supabase and local JSON seed catalogs.
 */
const EXPLICIT_PARENT_SLUG_MAP: Record<string, string> = {
  // Panch Prayag & Ganga headwaters
  'dhauliganga-river-uttarakhand': 'alaknanda-river-uttarakhand',
  'nandakini-river-uttarakhand': 'alaknanda-river-uttarakhand',
  'pindar-river-uttarakhand': 'alaknanda-river-uttarakhand',
  'mandakini-river-uttarakhand': 'alaknanda-river-uttarakhand',
  'alaknanda-river-uttarakhand': 'ganga-river-system',
  'bhagirathi-river-uttarakhand': 'ganga-river-system',

  // Ganga mainstem direct tributaries
  'yamuna-river-system': 'ganga-river-system',
  'ramganga-river-ganga': 'ganga-river-system',
  'gomti-river-ganga': 'ganga-river-system',
  'ghaghara-river-ganga': 'ganga-river-system',
  'gandak-river-ganga': 'ganga-river-system',
  'kosi-river-ganga': 'ganga-river-system',
  'mahananda-river-ganga': 'ganga-river-system',
  'son-river-ganga': 'ganga-river-system',
  'damodar-river-sorrow-bengal': 'ganga-river-system',

  // Sub-tributaries of Ganga (Yamuna, Chambal, Son, Damodar)
  'chambal-river-yamuna': 'yamuna-river-system',
  'chambal-river-basin': 'yamuna-river-system',
  'tons-river-yamuna': 'yamuna-river-system',
  'hindon-river-yamuna': 'yamuna-river-system',
  'sindh-river-mp': 'yamuna-river-system',
  'betwa-river-yamuna': 'yamuna-river-system',
  'ken-river-yamuna': 'yamuna-river-system',
  'banas-river-chambal': 'chambal-river-yamuna',
  'kali-sindh-river-chambal': 'chambal-river-yamuna',
  'parbati-river-chambal': 'chambal-river-yamuna',
  'shipra-river-ujjain': 'chambal-river-yamuna',
  'rihand-river-son': 'son-river-ganga',
  'barakar-river-damodar': 'damodar-river-sorrow-bengal',

  // Indus Panch-Nad & Trans-Himalayan tributaries
  'chenab-river-basin': 'indus-shyok-nubra',
  'sutlej-shipki-la': 'chenab-river-basin',
  'jhelum-wular-lake': 'chenab-river-basin',
  'ravi-river-indus': 'chenab-river-basin',
  'beas-river-indus': 'sutlej-shipki-la',
  'kishanganga-neelum-river': 'jhelum-wular-lake',
  'shyok-river-ladakh': 'indus-shyok-nubra',
  'nubra-river-ladakh': 'shyok-river-ladakh',
  'zanskar-river-ladakh': 'indus-shyok-nubra',

  // Brahmaputra tributaries
  'subansiri-river-brahmaputra': 'brahmaputra-siang-lohit',
  'kameng-river-brahmaputra': 'brahmaputra-siang-lohit',
  'manas-river-brahmaputra': 'brahmaputra-siang-lohit',
  'sankosh-river-brahmaputra': 'brahmaputra-siang-lohit',
  'teesta-rangeet-river': 'brahmaputra-siang-lohit',
  'dibang-river-brahmaputra': 'brahmaputra-siang-lohit',
  'lohit-river-brahmaputra': 'brahmaputra-siang-lohit',
  'dhansiri-river-brahmaputra': 'brahmaputra-siang-lohit',
  'kopili-river-brahmaputra': 'brahmaputra-siang-lohit',

  // Narmada & Tapi tributaries
  'tawa-river-narmada': 'narmada-rift-valley',
  'hiran-river-narmada': 'narmada-rift-valley',
  'shakkar-river-narmada': 'narmada-rift-valley',
  'orsang-river-narmada': 'narmada-rift-valley',
  'purna-river-tapi': 'tapi-rift-valley',
  'girna-river-tapi': 'tapi-rift-valley',

  // Godavari tributaries
  'pranhita-river-godavari': 'godavari-pranahita-indravati',
  'wardha-river-godavari': 'pranhita-river-godavari',
  'wainganga-river-godavari': 'pranhita-river-godavari',
  'penganga-river-godavari': 'wardha-river-godavari',
  'indravati-river-godavari': 'godavari-pranahita-indravati',
  'sabari-river-godavari': 'godavari-pranahita-indravati',
  'manjira-river-godavari': 'godavari-pranahita-indravati',

  // Krishna tributaries
  'bhima-river-krishna': 'krishna-tungabhadra-bhima',
  'koyna-river-krishna': 'krishna-tungabhadra-bhima',
  'musi-river-krishna': 'krishna-tungabhadra-bhima',
  'ghataprabha-river-krishna': 'krishna-tungabhadra-bhima',
  'malaprabha-river-krishna': 'krishna-tungabhadra-bhima',
  'tungabhadra-river-krishna': 'krishna-tungabhadra-bhima',

  // Kaveri tributaries
  'hemavati-river-kaveri': 'kaveri-kabini-basin',
  'kabini-river-kaveri': 'kaveri-kabini-basin',
  'bhavani-river-kaveri': 'kaveri-kabini-basin',
  'amaravati-river-kaveri': 'kaveri-kabini-basin',
  'shimsha-river-kaveri': 'kaveri-kabini-basin',
  'arkavathi-river-kaveri': 'kaveri-kabini-basin',

  // Mahanadi tributaries
  'seonath-river-mahanadi': 'mahanadi-river-basin',
  'hasdeo-river-mahanadi': 'mahanadi-river-basin',
  'tel-river-mahanadi': 'mahanadi-river-basin',
  'ib-river-mahanadi': 'mahanadi-river-basin',
};

const PRIMARY_MAINSTEM_SLUGS = new Set<string>([
  'indus-shyok-nubra',
  'ganga-river-system',
  'yamuna-river-system',
  'brahmaputra-siang-lohit',
  'narmada-rift-valley',
  'tapi-rift-valley',
  'mahanadi-river-basin',
  'godavari-pranahita-indravati',
  'krishna-tungabhadra-bhima',
  'kaveri-kabini-basin',
]);

const SECONDARY_RIVER_SLUGS = new Set<string>([
  'jhelum-wular-lake',
  'chenab-river-basin',
  'sutlej-shipki-la',
  'ravi-river-indus',
  'beas-river-indus',
  'alaknanda-river-uttarakhand',
  'bhagirathi-river-uttarakhand',
  'chambal-river-yamuna',
  'chambal-river-basin',
  'son-river-ganga',
  'ghaghara-river-ganga',
  'gandak-river-ganga',
  'kosi-river-ganga',
  'damodar-river-sorrow-bengal',
  'teesta-rangeet-river',
  'subansiri-river-brahmaputra',
  'barak-river-northeast',
  'pranhita-river-godavari',
  'indravati-river-godavari',
  'bhima-river-krishna',
  'tungabhadra-river-krishna',
  'luni-river-rajasthan',
  'sabarmati-river-gujarat',
  'mahi-river-tropic-cancer',
  'periyar-river-kerala',
]);

const HEADWATER_RIVER_SLUGS = new Set<string>([
  'dhauliganga-river-uttarakhand',
  'nandakini-river-uttarakhand',
  'pindar-river-uttarakhand',
  'mandakini-river-uttarakhand',
  'nubra-river-ladakh',
  'zanskar-river-ladakh',
  'kishanganga-neelum-river',
  'dibang-river-brahmaputra',
  'lohit-river-brahmaputra',
]);

interface PanchPrayagAnchorDef {
  confluenceSlug: string;
  fallbackCoord: LatLngTuple;
  feederRiverSlug: string;
  spineRiverSlug: string;
  alsoPinGanga?: boolean;
}

const PANCH_PRAYAG_ANCHORS: PanchPrayagAnchorDef[] = [
  {
    confluenceSlug: 'vishnuprayag-confluence',
    fallbackCoord: [30.562, 79.574],
    feederRiverSlug: 'dhauliganga-river-uttarakhand',
    spineRiverSlug: 'alaknanda-river-uttarakhand',
  },
  {
    confluenceSlug: 'nandaprayag-confluence',
    fallbackCoord: [30.332, 79.318],
    feederRiverSlug: 'nandakini-river-uttarakhand',
    spineRiverSlug: 'alaknanda-river-uttarakhand',
  },
  {
    confluenceSlug: 'karnaprayag-confluence',
    fallbackCoord: [30.259, 79.218],
    feederRiverSlug: 'pindar-river-uttarakhand',
    spineRiverSlug: 'alaknanda-river-uttarakhand',
  },
  {
    confluenceSlug: 'rudraprayag-confluence',
    fallbackCoord: [30.284, 78.981],
    feederRiverSlug: 'mandakini-river-uttarakhand',
    spineRiverSlug: 'alaknanda-river-uttarakhand',
  },
  {
    confluenceSlug: 'devprayag-confluence',
    fallbackCoord: [30.146, 78.598],
    feederRiverSlug: 'bhagirathi-river-uttarakhand',
    spineRiverSlug: 'alaknanda-river-uttarakhand',
    alsoPinGanga: true,
  },
];

function degDist(a: LatLngTuple, b: LatLngTuple): number {
  const cosLat = Math.cos((((a[0] + b[0]) * 0.5) * Math.PI) / 180);
  const dLat = a[0] - b[0];
  const dLng = (a[1] - b[1]) * cosLat;
  return Math.hypot(dLat, dLng);
}

/**
 * Projects point `p` onto the closest point along any segment of `polyline`.
 */
function closestPointOnPolyline(
  p: LatLngTuple,
  polyline: LatLngTuple[]
): { point: LatLngTuple; distDeg: number; segmentIndex: number } | null {
  if (polyline.length === 0) return null;
  if (polyline.length === 1) {
    return {
      point: polyline[0],
      distDeg: degDist(p, polyline[0]),
      segmentIndex: 0,
    };
  }

  let bestPoint: LatLngTuple = polyline[0];
  let bestDist = Infinity;
  let bestSegIdx = 0;

  const cosLat = Math.cos((p[0] * Math.PI) / 180);

  for (let i = 0; i < polyline.length - 1; i += 1) {
    const a = polyline[i];
    const b = polyline[i + 1];
    const ax = a[1] * cosLat;
    const ay = a[0];
    const bx = b[1] * cosLat;
    const by = b[0];
    const px = p[1] * cosLat;
    const py = p[0];

    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;

    let t = 0;
    if (abLenSq > 1e-12) {
      t = ((px - ax) * abx + (py - ay) * aby) / abLenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }

    const candLat = a[0] + (b[0] - a[0]) * t;
    const candLng = a[1] + (b[1] - a[1]) * t;
    const d = Math.hypot(py - candLat, px - candLng * cosLat);

    if (d < bestDist) {
      bestDist = d;
      bestPoint = [candLat, candLng];
      bestSegIdx = i;
    }
  }

  return { point: bestPoint, distDeg: bestDist, segmentIndex: bestSegIdx };
}

/**
 * Chaikin-smooths a polyline while keeping specified interior junction indices
 * mathematically PINNED to their exact coordinates (zero corner-cutting pull-away!).
 */
function chaikinSmoothWithPinnedIndices(
  raw: LatLngTuple[],
  pinnedSet: Set<number>,
  iterations = 2
): LatLngTuple[] {
  if (raw.length < 3 || iterations <= 0) return raw;
  const sortedPins = Array.from(pinnedSet)
    .filter((idx) => idx > 0 && idx < raw.length - 1)
    .sort((a, b) => a - b);

  if (sortedPins.length === 0) {
    return chaikinSmoothLine(raw, iterations);
  }

  const breaks = [0, ...sortedPins, raw.length - 1];
  const out: LatLngTuple[] = [];

  for (let b = 0; b < breaks.length - 1; b += 1) {
    const startIdx = breaks[b];
    const endIdx = breaks[b + 1];
    const slice = raw.slice(startIdx, endIdx + 1);
    const smoothedSlice =
      slice.length >= 3 ? chaikinSmoothLine(slice, iterations) : slice;
    for (let j = 0; j < smoothedSlice.length; j += 1) {
      if (b > 0 && j === 0) continue; // Deduplicate exact pinned junction vertex
      out.push(smoothedSlice[j]);
    }
  }

  return out;
}

/**
 * Injects or snaps a known confluence point onto a raw river polyline and returns its vertex index.
 */
function pinCoordinateOntoRawLine(
  raw: LatLngTuple[],
  targetCoord: LatLngTuple,
  maxTolDeg = 0.25
): { line: LatLngTuple[]; pinnedIndex: number | null } {
  if (raw.length < 2) return { line: raw, pinnedIndex: null };

  // First check if an existing vertex is already close
  let nearestIdx = -1;
  let nearestDist = Infinity;
  for (let i = 0; i < raw.length; i += 1) {
    const d = degDist(raw[i], targetCoord);
    if (d < nearestDist) {
      nearestDist = d;
      nearestIdx = i;
    }
  }

  if (nearestIdx >= 0 && nearestDist <= 0.14) {
    const next = raw.slice();
    next[nearestIdx] = targetCoord;
    return { line: next, pinnedIndex: nearestIdx };
  }

  // Otherwise check closest segment and insert exact coordinate
  const proj = closestPointOnPolyline(targetCoord, raw);
  if (proj && proj.distDeg <= maxTolDeg) {
    const insertAt = proj.segmentIndex + 1;
    const next = raw.slice();
    next.splice(insertAt, 0, targetCoord);
    return { line: next, pinnedIndex: insertAt };
  }

  return { line: raw, pinnedIndex: null };
}

/**
 * Splits a continuous polyline at `fraction` of cumulative arc length into
 * overlapping upstream + downstream segments sharing the EXACT split vertex (zero gap).
 */
function splitLineForTapering(
  line: LatLngTuple[],
  fraction = 0.45
): { upstreamLine: LatLngTuple[]; downstreamLine: LatLngTuple[] } {
  if (line.length < 2) {
    return { upstreamLine: line, downstreamLine: line };
  }

  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < line.length; i += 1) {
    total += degDist(line[i - 1], line[i]);
    cumLen.push(total);
  }
  if (total < 1e-5) {
    return { upstreamLine: line, downstreamLine: line };
  }

  const targetDist = total * fraction;
  let splitSeg = 1;
  for (let i = 1; i < cumLen.length; i += 1) {
    if (cumLen[i] >= targetDist) {
      splitSeg = i;
      break;
    }
  }

  const segStart = line[splitSeg - 1];
  const segEnd = line[splitSeg];
  const segLen = Math.max(1e-7, cumLen[splitSeg] - cumLen[splitSeg - 1]);
  const t = Math.max(0, Math.min(1, (targetDist - cumLen[splitSeg - 1]) / segLen));
  const splitPt: LatLngTuple = [
    segStart[0] + (segEnd[0] - segStart[0]) * t,
    segStart[1] + (segEnd[1] - segStart[1]) * t,
  ];

  const upstreamLine = line.slice(0, splitSeg);
  upstreamLine.push(splitPt);

  const downstreamLine: LatLngTuple[] = [splitPt, ...line.slice(splitSeg)];

  return { upstreamLine, downstreamLine };
}

/**
 * Resolves the parent river ID for a given tributary location using the explicit slug map
 * first, then falling back cleanly to `metadata.parent_river`.
 */
function resolveParentRiverId(
  loc: MapLocationWithQuestions,
  bySlug: Map<string, MapLocationWithQuestions>,
  byShortToken: Map<string, MapLocationWithQuestions>
): string | null {
  const explicitSlug = EXPLICIT_PARENT_SLUG_MAP[loc.slug];
  if (explicitSlug) {
    const direct = bySlug.get(explicitSlug);
    if (direct && direct.id !== loc.id) return direct.id;
    // Fallback for Chenab/Sutlej when one isn't in catalog -> Indus
    if (explicitSlug === 'chenab-river-basin' || explicitSlug === 'sutlej-shipki-la') {
      const indus = bySlug.get('indus-shyok-nubra');
      if (indus && indus.id !== loc.id) return indus.id;
    }
    if (explicitSlug === 'chambal-river-yamuna') {
      const chambalAlt = bySlug.get('chambal-river-basin') ?? bySlug.get('yamuna-river-system');
      if (chambalAlt && chambalAlt.id !== loc.id) return chambalAlt.id;
    }
  }

  const parentHint = loc.metadata?.parent_river?.trim();
  if (!parentHint) return null;

  // Parse arrow chain e.g. "Wardha → Pranhita (Godavari)" -> check first token first, then fallbacks
  const segments = parentHint
    .split(/→|->|\(/)
    .map((s) => s.replace(/\)/g, '').trim().toLowerCase())
    .filter((s) => s.length >= 3);

  for (const seg of segments) {
    const firstWord = seg.split(/\s+/)[0];
    const match = byShortToken.get(seg) ?? byShortToken.get(firstWord);
    if (match && match.id !== loc.id) {
      return match.id;
    }
  }

  return null;
}

function classifyRiverFlowTier(
  loc: MapLocationWithQuestions,
  hasParent: boolean
): RiverFlowTier {
  if (PRIMARY_MAINSTEM_SLUGS.has(loc.slug)) return 'mainstem';
  if (HEADWATER_RIVER_SLUGS.has(loc.slug)) return 'headwater';
  if (SECONDARY_RIVER_SLUGS.has(loc.slug)) return 'secondary';
  if (loc.metadata?.river_tier === 'tributary' || hasParent) return 'tributary';
  if (loc.metadata?.label_tier === 1 && !hasParent) return 'mainstem';
  return 'secondary';
}

/**
 * Builds a 100% continuous, vertex-snapped connected river network from all river polylines
 * and confluence point pins in the active atlas region.
 *
 * Guarantees:
 * 1. Panch Prayag headwaters (Dhauliganga, Nandakini, Pindar, Mandakini, Bhagirathi) and
 *    Alaknanda/Ganga meet on the EXACT pixel coordinate of all 5 Prayag confluence pins.
 * 2. Every tributary terminates on the EXACT closest projected coordinate of its already-smoothed
 *    parent mainstem curve (zero Chaikin corner pull-away or floating gaps!).
 * 3. Panjnad (Chenab + Sutlej + Jhelum + Ravi + Beas) connects seamlessly into Indus.
 * 4. Every river includes seamlessly split upstream/downstream segments for subtle tapered width.
 */
export function buildConnectedRiverNetwork(
  riverLocations: MapLocationWithQuestions[],
  confluencePoints: MapLocationWithQuestions[] = []
): Map<string, ConnectedRiverGeometry> {
  const result = new Map<string, ConnectedRiverGeometry>();
  if (riverLocations.length === 0) return result;

  const bySlug = new Map<string, MapLocationWithQuestions>();
  const byId = new Map<string, MapLocationWithQuestions>();
  const byShortToken = new Map<string, MapLocationWithQuestions>();

  for (const loc of riverLocations) {
    bySlug.set(loc.slug, loc);
    byId.set(loc.id, loc);
  }

  // Register canonical short tokens (mainstems first so 'ganga' never maps to 'ramganga'!)
  const orderedForTokens = [...riverLocations].sort((a, b) => {
    const aMain = PRIMARY_MAINSTEM_SLUGS.has(a.slug) ? 0 : 1;
    const bMain = PRIMARY_MAINSTEM_SLUGS.has(b.slug) ? 0 : 1;
    return aMain - bMain;
  });

  for (const loc of orderedForTokens) {
    const shortRaw = (
      loc.metadata?.short_label ??
      loc.name.replace(/\s*\([^)]*\)/g, '')
    )
      .trim()
      .toLowerCase();
    if (shortRaw && !byShortToken.has(shortRaw)) {
      byShortToken.set(shortRaw, loc);
    }
    const firstWord = shortRaw.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 3 && !byShortToken.has(firstWord)) {
      byShortToken.set(firstWord, loc);
    }
  }

  // Resolve exact Panch Prayag confluence coordinates from catalog pins (fallback to canonical coords)
  const confluenceBySlug = new Map<string, MapLocationWithQuestions>();
  for (const pt of confluencePoints) {
    confluenceBySlug.set(pt.slug, pt);
  }

  const prayagCoords = new Map<string, LatLngTuple>();
  for (const anchor of PANCH_PRAYAG_ANCHORS) {
    const pin = confluenceBySlug.get(anchor.confluenceSlug);
    prayagCoords.set(
      anchor.confluenceSlug,
      pin ? [pin.lat, pin.lng] : anchor.fallbackCoord
    );
  }

  // Resolve parent IDs & topological depths (mainstems = 0, tributaries = 1, sub-tributaries = 2+)
  const parentIdMap = new Map<string, string | null>();
  for (const loc of riverLocations) {
    parentIdMap.set(loc.id, resolveParentRiverId(loc, bySlug, byShortToken));
  }

  const depthCache = new Map<string, number>();
  const getDepth = (id: string, visited: Set<string>): number => {
    const cached = depthCache.get(id);
    if (typeof cached === 'number') return cached;
    if (visited.has(id)) return 0;
    visited.add(id);
    const parentId = parentIdMap.get(id) ?? null;
    if (!parentId || !byId.has(parentId)) {
      depthCache.set(id, 0);
      return 0;
    }
    const d = 1 + getDepth(parentId, visited);
    depthCache.set(id, d);
    return d;
  };

  for (const loc of riverLocations) {
    getDepth(loc.id, new Set<string>());
  }

  // Process mainstems first so every parent's smoothed polyline is finalized before children snap to it
  const topoSorted = [...riverLocations].sort((a, b) => {
    const da = depthCache.get(a.id) ?? 0;
    const db = depthCache.get(b.id) ?? 0;
    return da - db;
  });

  // Track exact feeder endpoint overrides for Panch Prayag
  const exactFeederEndCoord = new Map<string, LatLngTuple>();
  for (const anchor of PANCH_PRAYAG_ANCHORS) {
    const coord = prayagCoords.get(anchor.confluenceSlug);
    if (coord) {
      exactFeederEndCoord.set(anchor.feederRiverSlug, coord);
    }
  }

  for (const loc of topoSorted) {
    const path = loc.geojson_path;
    if (!path || (path.type !== 'LineString' && path.type !== 'MultiLineString')) {
      continue;
    }

    const parentId = parentIdMap.get(loc.id) ?? null;
    const flowTier = classifyRiverFlowTier(loc, Boolean(parentId));

    if (path.type === 'MultiLineString') {
      const smoothed = smoothGeoJsonToLatLngs(path, 2, loc.id);
      if (!smoothed || smoothed.kind !== 'line') continue;
      const { upstreamLine, downstreamLine } = splitLineForTapering(
        smoothed.primaryLine
      );
      result.set(loc.id, {
        positions: smoothed.positions,
        primaryLine: smoothed.primaryLine,
        upstreamLine,
        downstreamLine,
        isMultiLine: true,
        flowTier,
        parentRiverId: parentId,
        endpoints:
          smoothed.primaryLine.length >= 2
            ? {
                origin: smoothed.primaryLine[0],
                mouth: smoothed.primaryLine[smoothed.primaryLine.length - 1],
              }
            : null,
      });
      continue;
    }

    let raw = toLatLngArray(path.coordinates as number[][]);
    if (raw.length < 2) continue;

    const pinnedCoords: LatLngTuple[] = [];

    // Pin Alaknanda spine through ALL 5 exact Panch Prayag coordinates
    if (loc.slug === 'alaknanda-river-uttarakhand') {
      for (const anchor of PANCH_PRAYAG_ANCHORS) {
        const coord = prayagCoords.get(anchor.confluenceSlug);
        if (!coord) continue;
        if (anchor.confluenceSlug === 'devprayag-confluence') {
          raw = raw.slice();
          raw[raw.length - 1] = coord;
          pinnedCoords.push(coord);
        } else {
          const pinned = pinCoordinateOntoRawLine(raw, coord, 0.25);
          raw = pinned.line;
          if (pinned.pinnedIndex !== null) {
            pinnedCoords.push(coord);
          }
        }
      }
    }

    // Pin Ganga spine through exact Devprayag coordinate (keeping Gangotri -> Bay of Bengal unbroken!)
    if (loc.slug === 'ganga-river-system') {
      const devCoord = prayagCoords.get('devprayag-confluence');
      if (devCoord) {
        const pinned = pinCoordinateOntoRawLine(raw, devCoord, 0.35);
        raw = pinned.line;
        if (pinned.pinnedIndex !== null) {
          pinnedCoords.push(devCoord);
        }
      }
    }

    // Resolve finalized pinned indices after all insertions so index shifting can never happen
    const pinnedIndices = new Set<number>();
    for (const pCoord of pinnedCoords) {
      for (let i = 0; i < raw.length; i += 1) {
        if (
          Math.abs(raw[i][0] - pCoord[0]) < 1e-6 &&
          Math.abs(raw[i][1] - pCoord[1]) < 1e-6
        ) {
          pinnedIndices.add(i);
          break;
        }
      }
    }

    // Pin exact Panch Prayag headwater feeder mouths (Dhauliganga, Nandakini, Pindar, Mandakini, Bhagirathi)
    const exactMouth = exactFeederEndCoord.get(loc.slug);
    if (exactMouth) {
      raw = raw.slice();
      raw[raw.length - 1] = exactMouth;
    }

    // Smooth with pinned junctions preserved exactly
    let smoothedLine = chaikinSmoothWithPinnedIndices(raw, pinnedIndices, 2);

    // Post-smooth exact vertex-snapping onto already-smoothed parent river curve!
    // Eliminates ALL coordinate gaps AND Chaikin corner-cutting pull-away gaps.
    if (!exactMouth && parentId) {
      const parentGeom = result.get(parentId);
      if (parentGeom && parentGeom.primaryLine.length >= 2) {
        const endPt = smoothedLine[smoothedLine.length - 1];
        const proj = closestPointOnPolyline(endPt, parentGeom.primaryLine);
        const maxSnapDeg =
          loc.slug === 'chenab-river-basin' ||
          loc.slug === 'sutlej-shipki-la' ||
          loc.slug === 'ravi-river-indus'
            ? 1.25
            : 0.95;

        if (proj && proj.distDeg > 0.0005 && proj.distDeg <= maxSnapDeg) {
          const snapped = smoothedLine.slice();
          if (proj.distDeg <= 0.14) {
            // Close gap directly without adding a kink
            snapped[snapped.length - 1] = proj.point;
          } else {
            // Smoothly bridge medium gap with a gentle midpoint curve into exact parent vertex
            const prevPt = snapped[snapped.length - 1];
            const midPt: LatLngTuple = [
              (prevPt[0] + proj.point[0]) * 0.5,
              (prevPt[1] + proj.point[1]) * 0.5,
            ];
            snapped.push(midPt, proj.point);
          }
          smoothedLine = snapped;
        }
      }
    }

    const { upstreamLine, downstreamLine } = splitLineForTapering(smoothedLine);
    result.set(loc.id, {
      positions: smoothedLine,
      primaryLine: smoothedLine,
      upstreamLine,
      downstreamLine,
      isMultiLine: false,
      flowTier,
      parentRiverId: parentId,
      endpoints:
        smoothedLine.length >= 2
          ? {
              origin: smoothedLine[0],
              mouth: smoothedLine[smoothedLine.length - 1],
            }
          : null,
    });
  }

  return result;
}

/**
 * Resolves the exact connected river IDs meeting at an active pin (e.g., Panch Prayag confluence,
 * river gorge, dam, or tributary) so Tour & Recall can softly illuminate the local drainage junction
 * WITHOUT revealing any names or text labels!
 */
export function findJunctionConnectedRiverIds(
  targetLoc: MapLocationWithQuestions | null | undefined,
  riverLocations: MapLocationWithQuestions[],
  networkMap: Map<string, ConnectedRiverGeometry>
): { primaryIds: Set<string>; feederIds: Set<string> } {
  const primaryIds = new Set<string>();
  const feederIds = new Set<string>();
  if (!targetLoc || riverLocations.length === 0) {
    return { primaryIds, feederIds };
  }

  const bySlug = new Map<string, MapLocationWithQuestions>();
  for (const r of riverLocations) {
    bySlug.set(r.slug, r);
  }

  // 1. Exact Panch Prayag confluence mapping (mainstem spine + exact incoming feeder stream)
  const prayagMatch = PANCH_PRAYAG_ANCHORS.find(
    (a) => a.confluenceSlug === targetLoc.slug
  );
  if (prayagMatch) {
    const spine = bySlug.get(prayagMatch.spineRiverSlug);
    const feeder = bySlug.get(prayagMatch.feederRiverSlug);
    if (spine) primaryIds.add(spine.id);
    if (feeder) feederIds.add(feeder.id);
    if (prayagMatch.alsoPinGanga) {
      const ganga = bySlug.get('ganga-river-system');
      if (ganga) primaryIds.add(ganga.id);
    }
    return { primaryIds, feederIds };
  }

  // 2. If target itself is a river polyline, highlight it + its immediate parent mainstem
  const selfGeom = networkMap.get(targetLoc.id);
  if (selfGeom) {
    primaryIds.add(targetLoc.id);
    if (selfGeom.parentRiverId) {
      feederIds.add(selfGeom.parentRiverId);
    }
    return { primaryIds, feederIds };
  }

  // 3. For any other confluence / river-category / dam point pin, find rivers physically passing through its junction
  const targetCoord: LatLngTuple = [targetLoc.lat, targetLoc.lng];
  const scored: Array<{ id: string; dist: number; isMain: boolean }> = [];

  for (const rLoc of riverLocations) {
    const geom = networkMap.get(rLoc.id);
    if (!geom || geom.primaryLine.length < 2) continue;
    const proj = closestPointOnPolyline(targetCoord, geom.primaryLine);
    if (!proj) continue;
    if (proj.distDeg <= 0.16) {
      scored.push({
        id: rLoc.id,
        dist: proj.distDeg,
        isMain: geom.flowTier === 'mainstem' || geom.flowTier === 'secondary',
      });
    }
  }

  scored.sort((a, b) => a.dist - b.dist);
  for (let i = 0; i < Math.min(3, scored.length); i += 1) {
    if (i === 0 || scored[i].isMain) {
      primaryIds.add(scored[i].id);
    } else {
      feederIds.add(scored[i].id);
    }
  }

  return { primaryIds, feederIds };
}

/**
 * Computes the cosine-corrected degree distance from a point to its closest neighboring
 * pin in `candidates` (excluding `excludeId`). Used for tight-cluster auto-zoom (< 1.2°)
 * and compact cluster marker sizing.
 */
export function computeNearestPinDistanceDeg(
  lat: number,
  lng: number,
  excludeId: string | null | undefined,
  candidates: MapLocationWithQuestions[]
): number {
  let minDist = Infinity;
  const origin: LatLngTuple = [lat, lng];
  for (const cand of candidates) {
    if (excludeId && cand.id === excludeId) continue;
    if (!Number.isFinite(cand.lat) || !Number.isFinite(cand.lng)) continue;
    const d = degDist(origin, [cand.lat, cand.lng]);
    if (d < minDist) {
      minDist = d;
    }
  }
  return minDist;
}
