import type { MapGeoJsonPath } from '@/types/mapping';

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
