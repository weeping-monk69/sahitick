'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Pane,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { Globe, LocateFixed, Minus, Plus } from 'lucide-react';
import { pickLang, useLanguage } from '@/components/i18n/LanguageProvider';
import {
  getSemanticFeaturePalette,
  isCoastLineFeature,
  isMountainRidgeFeature,
  isOceanCurrentFeature,
  isPassFeature,
  isPeakOnlyFeature,
  isPeakOrGlacierFeature,
  isPolygonFeature,
  isRiverFeature,
  isTributaryRiverFeature,
  isWaterwayFeature,
  SEMANTIC_COLORS,
} from '@/lib/atlasPalette';
import {
  buildConnectedRiverNetwork,
  computeLineLabelPlacement,
  computeNearestPinDistanceDeg,
  computePolygonLabelCenter,
  extractOuterIndiaBoundaryLines,
  findJunctionConnectedRiverIds,
  smoothGeoJsonToLatLngs,
  type ConnectedRiverGeometry,
  type IndiaStatesFeatureCollection,
  type LatLngTuple,
  type RiverFlowTier,
} from '@/lib/geoSmoothing';
import {
  computeSpatialOrderRanks,
  getLocationTooltipHook,
  REGION_VIEWPORTS,
} from '@/lib/mappingData';
import {
  WORLD_CONTINENT_META,
  type MapLocationWithQuestions,
  type MapRegion,
  type MapSubCategory,
  type SpatialOrderMode,
  type WorldContinent,
} from '@/types/mapping';

export type BasemapStyle = 'parchment' | 'relief' | 'topo' | 'satellite';

export const BASEMAP_CONFIG = {
  parchment: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Studio Parchment &copy; SahiTick Atlas &middot; Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    maxNativeZoom: 12,
    maxZoom: 12,
  },
  relief: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; US National Park Service',
    maxNativeZoom: 8,
    maxZoom: 12,
  },
  topo: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    fallbackUrl: 'https://tile.openstreetmap.org/{z}/{y}/{x}.png',
    attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
    fallbackAttribution: '&copy; OpenStreetMap contributors',
    maxNativeZoom: 17,
    maxZoom: 17,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxNativeZoom: 17,
    maxZoom: 17,
  },
} as const;

const INDIA_ENTRY_START_CENTER: LatLngTuple = [22.5, 81.0];
const INDIA_ENTRY_START_ZOOM = 3.6;
const INDIA_ENTRY_END_CENTER: LatLngTuple = [22.4, 80.5];
const INDIA_ENTRY_END_ZOOM = 4.85;

export interface MapFocusTarget {
  lat: number;
  lng: number;
  zoom: number;
  location?: MapLocationWithQuestions | null;
  duration?: number;
  seq?: number;
}

export interface OrderDrillCandidateMarker {
  loc: MapLocationWithQuestions;
  letter: 'A' | 'B' | 'C' | 'D';
  userRank?: number;
  trueRank?: number;
  status: 'neutral' | 'picked' | 'correct' | 'wrong';
}

export interface OrderDrillMapOverlay {
  axis: 'ns' | 'we';
  candidates: OrderDrillCandidateMarker[];
  submitted: boolean;
  trueSequence: MapLocationWithQuestions[];
}

export interface InteractiveMapCanvasProps {
  region: MapRegion;
  worldContinent?: WorldContinent;
  filterKey?: string;
  locations: MapLocationWithQuestions[];
  /** Full connected river polylines for active region — always rendered cleanly underneath Explore, Tour & Recall */
  baseRiverNetwork?: MapLocationWithQuestions[];
  /** Confluence point pins (e.g., Panch Prayag) used to mathematically anchor river junctions */
  confluencePoints?: MapLocationWithQuestions[];
  selectedLocationId: string | null;
  focusTarget?: MapFocusTarget | null;
  mapStyle?: BasemapStyle;
  /** Toggle inline map labels on rivers, mountain ranges, plateaus & passes */
  showInlineLabels?: boolean;
  /** Toggle official Survey of India state & UT borders overlay */
  showStateBorders?: boolean;
  /** Toggle Earth Reference Lines (Tropic of Cancer 23.5°N, IST 82.5°E, Equator 0°, Capricorn 23.5°S) */
  showReferenceLines?: boolean;
  hideLabelsForQuiz?: boolean;
  /** Highlight a single feature in bright SahiTick Amber-Gold glow during Flashcard Recall */
  recallTargetId?: string | null;
  /** Reveal ONLY this feature's inline label after user clicks Reveal Answer in Recall mode */
  recallRevealedId?: string | null;
  /** Highlight active Guided Story Tour stop in warm gold without suppressing labels/tooltips */
  activeTourStopId?: string | null;
  /** Linked rivers to illuminate & gently pulse live on the map even when the Rivers layer is off */
  highlightedLinkedRivers?: MapLocationWithQuestions[];
  /** Toggle Crimson State X-Ray highlighting on India's official state polygons */
  stateXRayEnabled?: boolean;
  /** Exact verbatim GeoJSON state names to highlight in soft crimson/red */
  highlightedStates?: string[];
  /** Optional single state name pulsed vivid crimson when hovering a state pill */
  pulsedStateName?: string | null;
  /** Linked mountain ranges/hills/plateaus to illuminate in warm amber-terracotta even when layers are off */
  highlightedMountains?: MapLocationWithQuestions[];
  /** Interactive N→S / W→E Sequencing Drill overlay (neutral A–D pins + animated 1→2→3→4 proof trajectory) */
  orderDrillOverlay?: OrderDrillMapOverlay | null;
  /** Add extra bottom padding when floating Recall or Story Tour bar sits over the map */
  hasBottomRecallBar?: boolean;
  /** Add extra right padding when Inspector card is open */
  hasRightInspector?: boolean;
  quizHighlight?: {
    correctLocationId?: string | null;
    wrongLocationId?: string | null;
  };
  lockedLocationIds?: Set<string>;
  spatialOrder?: SpatialOrderMode;
  onSelectLocation: (loc: MapLocationWithQuestions) => void;
}

interface IndiaStatesOverlayData {
  states: Array<{
    name: string;
    isMulti: boolean;
    positions: LatLngTuple[][] | LatLngTuple[][][];
    labelCenter: LatLngTuple | null;
  }>;
  outerLines: LatLngTuple[][];
}

// Module-level cache for official Survey of India states GeoJSON (fetched once)
let cachedIndiaStates: IndiaStatesOverlayData | null = null;
let indiaStatesPromise: Promise<IndiaStatesOverlayData | null> | null = null;

async function loadIndiaStatesOverlay(): Promise<IndiaStatesOverlayData | null> {
  if (cachedIndiaStates) return cachedIndiaStates;
  if (indiaStatesPromise) return indiaStatesPromise;

  indiaStatesPromise = fetch('/geojson/india-states.geojson')
    .then((res) => {
      if (!res.ok) throw new Error('Failed loading india-states.geojson');
      return res.json() as Promise<IndiaStatesFeatureCollection>;
    })
    .then((fc) => {
      const states = fc.features.map((feat) => {
        if (feat.geometry.type === 'Polygon') {
          const rings = (feat.geometry.coordinates as number[][][]).map((ring) =>
            ring.map(([lng, lat]): LatLngTuple => [lat, lng])
          );
          return {
            name: feat.properties.name,
            isMulti: false,
            positions: rings,
            labelCenter: computePolygonLabelCenter([rings[0]]),
          };
        }
        const polys = (feat.geometry.coordinates as number[][][][]).map((poly) =>
          poly.map((ring) => ring.map(([lng, lat]): LatLngTuple => [lat, lng]))
        );
        const outerRings = polys.map((p) => p[0]).filter(Boolean);
        return {
          name: feat.properties.name,
          isMulti: true,
          positions: polys,
          labelCenter: computePolygonLabelCenter(outerRings),
        };
      });

      const outerLines = extractOuterIndiaBoundaryLines(fc);
      cachedIndiaStates = { states, outerLines };
      return cachedIndiaStates;
    })
    .catch(() => null);

  return indiaStatesPromise;
}

function getInitialZoom(region: MapRegion): number {
  const vp = REGION_VIEWPORTS[region];
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return vp.mobileZoom;
  }
  return vp.zoom;
}

function getPathEndpoints(
  path: MapLocationWithQuestions['geojson_path']
): { origin: LatLngTuple; mouth: LatLngTuple } | null {
  if (!path || path.type !== 'LineString' || !Array.isArray(path.coordinates)) {
    return null;
  }
  const coords = path.coordinates as number[][];
  if (coords.length < 2) return null;
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (!first || !last || first.length < 2 || last.length < 2) return null;
  return {
    origin: [first[1], first[0]],
    mouth: [last[1], last[0]],
  };
}

function collectGeoJsonPoints(
  path: MapLocationWithQuestions['geojson_path'] | null | undefined,
  out: LatLngTuple[]
): void {
  if (!path || !Array.isArray(path.coordinates)) return;
  if (path.type === 'LineString') {
    for (const pt of path.coordinates as number[][]) {
      if (Array.isArray(pt) && pt.length >= 2) out.push([pt[1], pt[0]]);
    }
  } else if (path.type === 'MultiLineString' || path.type === 'Polygon') {
    for (const group of path.coordinates as number[][][]) {
      for (const pt of group) {
        if (Array.isArray(pt) && pt.length >= 2) out.push([pt[1], pt[0]]);
      }
    }
  } else if (path.type === 'MultiPolygon') {
    for (const poly of path.coordinates as number[][][][]) {
      for (const ring of poly) {
        for (const pt of ring) {
          if (Array.isArray(pt) && pt.length >= 2) out.push([pt[1], pt[0]]);
        }
      }
    }
  }
}

function computeSingleLocationBounds(
  loc: MapLocationWithQuestions
): L.LatLngBounds | null {
  if (!loc.geojson_path) return null;
  const points: LatLngTuple[] = [];
  collectGeoJsonPoints(loc.geojson_path, points);
  if (points.length < 2) return null;
  const b = L.latLngBounds(points);
  return b.isValid() ? b : null;
}

function computeLocationsBounds(
  locations: MapLocationWithQuestions[]
): L.LatLngBounds | null {
  if (locations.length === 0) return null;
  const points: LatLngTuple[] = [];

  for (const loc of locations) {
    if (Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
      points.push([loc.lat, loc.lng]);
    }
    collectGeoJsonPoints(loc.geojson_path, points);
  }

  if (points.length === 0) return null;
  const bounds = L.latLngBounds(points);
  return bounds.isValid() ? bounds : null;
}

function deriveShortLabel(loc: MapLocationWithQuestions, isHi: boolean): string {
  if (isHi && loc.metadata?.short_label_hi) return loc.metadata.short_label_hi;
  if (!isHi && loc.metadata?.short_label) return loc.metadata.short_label;
  const raw = pickLang(isHi ? 'hi' : 'en', loc.name, loc.name_hi);
  // Strip parenthetical clarifications for clean inline map typography
  const cleaned = raw.replace(/\s*\([^)]*\)/g, '').replace(/\s+River\s+System$/i, '').replace(/\s+River$/i, '').trim();
  return cleaned.length > 22 ? `${cleaned.slice(0, 20)}…` : cleaned;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ============================================================================
// Custom SVG Pin Icon Factory (Point Features + Spatial Rank Badges)
// ============================================================================

function getPinSvgGlyph(
  subCategory: MapSubCategory,
  isPass: boolean,
  isPeakOrGlacier: boolean
): string {
  if (isPass) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 5 6-5 6"/><path d="m20 6-5 6 5 6"/></svg>`;
  }
  if (isPeakOrGlacier) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 17H3L12 3z"/><path d="M8.5 11.5 12 13l3.5-1.5"/></svg>`;
  }

  switch (subCategory) {
    case 'rivers':
    case 'world_rivers_lakes':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>`;
    case 'mountains_passes':
    case 'world_mountains_plateaus':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`;
    case 'plateaus':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18 7 8h10l4 10H3z"/></svg>`;
    case 'lakes':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    case 'dams_reservoirs':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M5 6v12"/><path d="M19 6v12"/><path d="M9 6v7"/><path d="M15 6v7"/><path d="M2 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/></svg>`;
    case 'coasts_gulfs_glaciers':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M5 7 9 3l4 4"/></svg>`;
    case 'islands_channels':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="4"/><path d="M3 19c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/></svg>`;
    case 'minerals_belts':
    case 'world_minerals_industry':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 18.5 9.5"/><path d="M13 7 4 16l4 4 9-9"/><path d="M10 4c3 0 6 1.2 8.5 3.5C20.8 10 22 13 22 16"/></svg>`;
    case 'energy_nuclear_oil':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    case 'ports_waterways':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><line x1="12" y1="21" x2="12" y2="7.5"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`;
    case 'tribes_demographics':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M3 14c1.5-1 3-1 4.5 0"/><path d="M16.5 14c1.5-1 3-1 4.5 0"/></svg>`;
    case 'soils_vegetation':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10"/><path d="M12 10C12 6 8 4 5 5c0 4 2.5 6 7 5z"/><path d="M12 12c0-4 4-6 7-5 0 4-2.5 6-7 5z"/><path d="M4 20h16"/></svg>`;
    case 'industrial_corridors':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M4 20V9l5 3V9l5 3V6h6v14"/></svg>`;
    case 'straits_seas':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><line x1="12" y1="22" x2="12" y2="7.5"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`;
    case 'world_physical':
    case 'deserts_grasslands':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>`;
    case 'ocean_currents_winds':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8c3-3 6 3 9 0s6 3 9 0"/><path d="M3 16c3-3 6 3 9 0s6 3 9 0"/><polyline points="17 5 21 8 17 11"/></svg>`;
    case 'tiger_reserves':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="7.5" cy="7.5" r="2.1"/><circle cx="12" cy="5.5" r="2.1"/><circle cx="16.5" cy="7.5" r="2.1"/><circle cx="19" cy="11.5" r="1.9"/><path d="M12 11c-3.2 0-5.8 2.4-5.8 5.2 0 1.8 1.4 3.3 3.3 3.3 1.1 0 1.8-.4 2.5-.4s1.4.4 2.5.4c1.9 0 3.3-1.5 3.3-3.3C17.8 13.4 15.2 11 12 11z"/></svg>`;
    case 'national_parks':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-5 7h3l-4 7h12l-4-7h3l-5-7z"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
    case 'elephant_marine_reserves':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M8.5 12c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0"/></svg>`;
    case 'ramsar_biosphere':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/></svg>`;
    case 'ivc_prehistoric':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8"/><path d="M9 3v3l-3 4.5a6 6 0 0 0 1.5 8.5h9a6 6 0 0 0 1.5-8.5L15 6V3"/><path d="M7 13h10"/></svg>`;
    case 'ashokan_buddhist_jain':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><line x1="12" y1="4" x2="12" y2="9.8"/><line x1="12" y1="14.2" x2="12" y2="20"/><line x1="4" y1="12" x2="9.8" y2="12"/><line x1="14.2" y1="12" x2="20" y2="12"/></svg>`;
    case 'mahajanapadas_capitals':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 18 2-10 5 4 2-6 2 6 5-4 2 10H3z"/></svg>`;
    case 'temples_unesco':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3"/><path d="M9 8h6l-3-3-3 3z"/><path d="M7 12h10l-2-4H9l-2 4z"/><path d="M5 20h14v-8H5v8z"/><path d="M10 20v-4h4v4"/></svg>`;
    case 'bhakti_sufi_medieval':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 2.2 3 4 3 5.5a3 3 0 1 1-6 0C9 7 10 5.2 12 3z"/><path d="M5 14h14c0 3.8-3.1 6-7 6s-7-2.2-7-6z"/><line x1="8" y1="20" x2="16" y2="20"/></svg>`;
    case 'ancient_ports':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M12 4l7 8h-7"/><path d="M4 17c1.5 2.5 4.5 3.5 8 3.5s6.5-1 8-3.5H4z"/></svg>`;
    case 'modern_history':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4.5L16 13H5"/></svg>`;
    case 'tribal_peasant_revolts':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c2.5 2.5 4 5 4 7.5a4 4 0 1 1-8 0c0-1.3.5-2.6 1.5-4 .2 1.2 1 2 1.5 2 .5-2 .5-3.8 1-5.5z"/><path d="M9.5 14h5l-1.5 7h-2l-1.5-7z"/></svg>`;
    case 'places_in_news_india':
    case 'places_in_news_world':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 17.7a8 8 0 0 1 0-11.4"/><path d="M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>`;
  }
}

function createAtlasPinIcon(params: {
  subCategory: MapSubCategory;
  color: string;
  isPass: boolean;
  isPeakOrGlacier: boolean;
  isPeakOnly?: boolean;
  isPyqHotspot: boolean;
  isSelected: boolean;
  isRecallTarget: boolean;
  isLocked: boolean;
  isCurrentAffairs: boolean;
  rankNumber?: number;
  quizState: 'correct' | 'wrong' | null;
  compactCluster?: boolean;
  isTapMapNeutral?: boolean;
}): L.DivIcon {
  const {
    subCategory,
    color,
    isPass,
    isPeakOrGlacier,
    isPeakOnly = false,
    isPyqHotspot,
    isSelected,
    isRecallTarget,
    isLocked,
    isCurrentAffairs,
    rankNumber,
    quizState,
    compactCluster = false,
    isTapMapNeutral = false,
  } = params;

  const pinBg = isRecallTarget
    ? SEMANTIC_COLORS.recallGold
    : quizState === 'correct'
      ? '#15803D'
      : quizState === 'wrong'
        ? '#DC2626'
        : isLocked
          ? '#57534E'
          : color;

  // Compact open-center reticle for tight clusters (e.g. Panch Prayag) so the two meeting rivers stay 100% visible!
  if (isRecallTarget && compactCluster) {
    const reticleSize = 24;
    const html = `
      <div class="atlas-pin-wrap" style="position:relative;width:${reticleSize}px;height:${reticleSize}px;display:flex;align-items:center;justify-content:center;">
        <span class="atlas-recall-pulse-tight"></span>
        <span class="atlas-recall-pulse-tight atlas-recall-pulse-delayed"></span>
        <div class="atlas-pin-body" style="position:relative;width:${reticleSize}px;height:${reticleSize}px;border-radius:9999px;background:rgba(245,158,11,0.18);border:3px solid #D97706;box-shadow:0 0 0 2px rgba(251,248,241,0.92), 0 3px 10px rgba(180,83,9,0.45);display:flex;align-items:center;justify-content:center;">
          <span style="width:6px;height:6px;border-radius:9999px;background:#B45309;border:1px solid #FBF8F1;"></span>
        </div>
      </div>
    `;
    return L.divIcon({
      className: 'sahitick-map-pin',
      html,
      iconSize: [reticleSize, reticleSize],
      iconAnchor: [reticleSize / 2, reticleSize / 2],
    });
  }

  // Compact non-overlapping pins for Tap-on-Map neutral dots & non-active pins inside tight clusters
  if (
    !isRecallTarget &&
    !isSelected &&
    !quizState &&
    (compactCluster || isTapMapNeutral)
  ) {
    const dotSize = isTapMapNeutral ? 18 : 16;
    const borderRadius = isPass ? '5px' : '9999px';
    const html = `
      <div class="atlas-pin-wrap" style="position:relative;width:${dotSize}px;height:${dotSize}px;display:flex;align-items:center;justify-content:center;">
        <div class="atlas-pin-body" style="position:relative;width:${dotSize}px;height:${dotSize}px;border-radius:${borderRadius};background:${pinBg};border:2px solid #FBF8F1;box-shadow:0 2px 6px rgba(26,24,21,0.36);display:flex;align-items:center;justify-content:center;">
          <span style="width:4px;height:4px;border-radius:9999px;background:#FBF8F1;opacity:0.9;"></span>
        </div>
      </div>
    `;
    return L.divIcon({
      className: 'sahitick-map-pin',
      html,
      iconSize: [dotSize, dotSize],
      iconAnchor: [dotSize / 2, dotSize / 2],
    });
  }

  const baseSize = isRecallTarget ? 29 : isSelected || quizState ? 29 : 25;
  const svg = getPinSvgGlyph(subCategory, isPass, isPeakOrGlacier);

  const pulseRing = isRecallTarget
    ? `<span class="atlas-recall-pulse-tight"></span>
       <span class="atlas-recall-pulse-tight atlas-recall-pulse-delayed"></span>`
    : isCurrentAffairs && !isLocked && !quizState
      ? `<span class="atlas-ca-pulse" style="border-color:${pinBg};"></span>
         <span class="atlas-ca-pulse atlas-ca-pulse-delayed" style="border-color:${pinBg};"></span>`
      : '';

  const selectedHalo =
    isSelected || quizState || isRecallTarget
      ? `<span style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${pinBg};opacity:0.65;pointer-events:none;"></span>`
      : '';

  const pyqDot =
    isPyqHotspot && !quizState && !isRecallTarget && !compactCluster
      ? `<span title="UPSC PYQ" style="position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:9999px;background:#D97706;border:1.5px solid #FBF8F1;box-shadow:0 1px 4px rgba(180,83,9,0.7);"></span>`
      : '';

  const rankBadge =
    typeof rankNumber === 'number'
      ? `<span style="position:absolute;top:-8px;left:-8px;min-width:19px;height:19px;padding:0 4px;border-radius:9999px;background:#14532D;color:#FBF8F1;border:1.5px solid #FBF8F1;font-family:ui-monospace,SFMono-Regular,monospace;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(20,83,45,0.45);line-height:1;">${rankNumber}</span>`
      : '';

  const borderRadius = isPass ? '8px' : '9999px';

  const pinBodyHtml = isPeakOnly
    ? `<div class="atlas-pin-body" style="position:relative;width:${baseSize + 2}px;height:${baseSize + 2}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(26,24,21,0.38));">
        <svg width="${baseSize + 2}" height="${baseSize + 2}" viewBox="0 0 28 28" fill="none">
          <polygon points="14,2.5 26,24 2,24" fill="${pinBg}" stroke="${
            isSelected || isRecallTarget ? '#FBF8F1' : 'rgba(251,248,241,0.95)'
          }" stroke-width="2.1" stroke-linejoin="round"/>
          <polygon points="14,6.5 18.2,14 15.8,12.8 14,14.4 12.2,12.8 9.8,14" fill="#FBF8F1" fill-opacity="0.92"/>
        </svg>
      </div>`
    : `<div class="atlas-pin-body" style="position:relative;width:${baseSize}px;height:${baseSize}px;border-radius:${borderRadius};background:${pinBg};color:#FBF8F1;border:2px solid ${
        isSelected || isRecallTarget ? '#FBF8F1' : 'rgba(251,248,241,0.92)'
      };box-shadow:0 3px 10px rgba(26,24,21,0.34), inset 0 1px 1px rgba(255,255,255,0.28);display:flex;align-items:center;justify-content:center;">
        ${svg}
      </div>`;

  const html = `
    <div class="atlas-pin-wrap" style="position:relative;width:${baseSize}px;height:${baseSize}px;display:flex;align-items:center;justify-content:center;">
      ${pulseRing}
      ${selectedHalo}
      ${pinBodyHtml}
      ${pyqDot}
      ${rankBadge}
    </div>
  `;

  return L.divIcon({
    className: 'sahitick-map-pin',
    html,
    iconSize: [baseSize, baseSize],
    iconAnchor: [baseSize / 2, baseSize / 2],
  });
}

function createCompactRankIcon(rankNumber: number, color: string): L.DivIcon {
  return L.divIcon({
    className: 'sahitick-map-pin',
    html: `<div style="min-width:22px;height:22px;padding:0 5px;border-radius:9999px;background:#14532D;color:#FBF8F1;border:2px solid #FBF8F1;box-shadow:0 2px 8px rgba(20,83,45,0.45), 0 0 0 1.5px ${color};font-family:ui-monospace,SFMono-Regular,monospace;font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center;line-height:1;">${rankNumber}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

// ============================================================================
// Zoom-Aware, Collision-Checked, Recall-Safe Inline Map Labels
// ============================================================================

interface InlineLabelCandidate {
  id: string;
  loc: MapLocationWithQuestions;
  position: LatLngTuple;
  angleDeg: number;
  text: string;
  kind: 'river' | 'ridge' | 'plateau' | 'point';
  color: string;
  tier: 1 | 2;
  minZoom?: number;
  isPyq: boolean;
}

function AtlasInlineLabels({
  candidates,
  enabled,
  isRecallActive,
  recallRevealedId,
  hoveredFeatureId,
  selectedLocationId,
  mapStyle,
}: {
  candidates: InlineLabelCandidate[];
  enabled: boolean;
  isRecallActive: boolean;
  recallRevealedId: string | null;
  hoveredFeatureId: string | null;
  selectedLocationId: string | null;
  mapStyle: BasemapStyle;
}) {
  const map = useMap();
  const [viewState, setViewState] = useState<{ zoom: number; rev: number }>(() => ({
    zoom: map.getZoom(),
    rev: 0,
  }));

  // rAF-throttled: collision checks run once per frame AFTER zoom/move ends (never mid-drag)
  const rafRef = useRef<number | null>(null);
  const scheduleViewUpdate = useCallback(() => {
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      setViewState((prev) => ({ zoom: map.getZoom(), rev: prev.rev + 1 }));
    });
  }, [map]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    },
    []
  );

  useMapEvents({
    zoomend: scheduleViewUpdate,
    moveend: scheduleViewUpdate,
  });

  // CRITICAL RECALL GUARDRAIL:
  // During Flashcard Recall or PYQ Quiz, hide ALL inline labels except the single revealed answer!
  const visibleLabels = useMemo(() => {
    if (isRecallActive) {
      if (!recallRevealedId) return [];
      return candidates.filter((c) => c.id === recallRevealedId);
    }

    if (!enabled) return [];

    const zoom = viewState.zoom;
    const isZoomedIn = zoom >= 6.4;

    // Prioritize: hovered/selected > tier 1 > plateau/river/ridge > tier 2
    const prioritized = [...candidates]
      .filter((c) => {
        if (c.id === hoveredFeatureId || c.id === selectedLocationId) return true;
        if (typeof c.minZoom === 'number') return zoom >= c.minZoom;
        if (c.tier === 1) return true;
        return isZoomedIn;
      })
      .sort((a, b) => {
        const aFocus = a.id === hoveredFeatureId || a.id === selectedLocationId ? 1 : 0;
        const bFocus = b.id === hoveredFeatureId || b.id === selectedLocationId ? 1 : 0;
        if (aFocus !== bFocus) return bFocus - aFocus;
        if (a.tier !== b.tier) return a.tier - b.tier;
        const kindWeight = { plateau: 0, river: 1, ridge: 2, point: 3 };
        return kindWeight[a.kind] - kindWeight[b.kind];
      });

    // Minimalist screen-space collision check: keep map uncluttered; hover/click always reveals label
    const isLowWorldZoom = zoom <= 3.5;
    const padX = isLowWorldZoom ? 18 : 14;
    const padY = isLowWorldZoom ? 12 : 10;
    const maxLabels = isLowWorldZoom ? 14 : zoom >= 6.5 ? 38 : 22;
    const occupied: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const accepted: InlineLabelCandidate[] = [];

    for (const item of prioritized) {
      const isFocused =
        item.id === hoveredFeatureId || item.id === selectedLocationId;
      if (!isFocused && accepted.length >= maxLabels) continue;

      const pt = map.latLngToContainerPoint(item.position);
      const charPx = item.kind === 'plateau' ? 6.6 : 6.2;
      const w = Math.max(46, item.text.length * charPx + 10);
      const h = item.kind === 'point' ? 18 : 16;
      const rad = (Math.abs(item.angleDeg) * Math.PI) / 180;
      const effW = w * Math.cos(rad) + h * Math.sin(rad);
      const effH = h * Math.cos(rad) + w * Math.sin(rad) * 0.45;

      // Offset point labels cleanly below the circular marker icon & pulse ring
      const centerY = item.kind === 'point' ? pt.y + 30 : pt.y;
      const box = {
        x1: pt.x - effW / 2 - padX,
        y1: centerY - effH / 2 - padY,
        x2: pt.x + effW / 2 + padX,
        y2: centerY + effH / 2 + padY,
      };

      if (!isFocused) {
        const collides = occupied.some(
          (o) =>
            !(box.x2 < o.x1 || box.x1 > o.x2 || box.y2 < o.y1 || box.y1 > o.y2)
        );
        if (collides) continue;
      }

      occupied.push(box);
      accepted.push(item);
    }

    return accepted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    candidates,
    enabled,
    isRecallActive,
    recallRevealedId,
    hoveredFeatureId,
    selectedLocationId,
    viewState.zoom,
    viewState.rev,
    map,
  ]);

  if (visibleLabels.length === 0) return null;

  const isSatellite = mapStyle === 'satellite';
  const isHoverIsolate = !isRecallActive && Boolean(hoveredFeatureId);

  return (
    <Pane name="atlas-inline-labels" style={{ zIndex: 520, pointerEvents: 'none' }}>
      {visibleLabels.map((item) => {
        const isHovered = item.id === hoveredFeatureId;
        const isSelected = item.id === selectedLocationId;
        const isRevealed = item.id === recallRevealedId;
        const dimmed = isHoverIsolate && !isHovered;

        const textColor = isRevealed
          ? '#B45309'
          : isSatellite
            ? '#FBF8F1'
            : item.color;

        const haloClass = isSatellite
          ? 'atlas-inline-text-sat'
          : 'atlas-inline-text-light';

        const fontStyle =
          item.kind === 'plateau'
            ? 'font-size:10px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;'
            : item.kind === 'ridge'
              ? 'font-size:10.5px;font-weight:700;letter-spacing:0.03em;font-style:italic;'
              : item.kind === 'river'
                ? 'font-size:10.5px;font-weight:700;letter-spacing:0.015em;'
                : 'font-size:10px;font-weight:700;letter-spacing:0.01em;';

        const scale = isHovered || isSelected || isRevealed ? 1.09 : 1;

        const pyqMark =
          item.isPyq && !isRecallActive
            ? `<span style="display:inline-block;width:5px;height:5px;border-radius:9999px;background:#D97706;margin-left:3px;vertical-align:middle;"></span>`
            : '';

        // Use explicit `width:max-content;position:absolute;left:0;top:0;` so `translate(-50%, ...)`
        // truly centers text around the anchor point (0x0 divIcon otherwise resolves -50% as 0px!).
        // Point-marker labels anchor 22px cleanly below the pin center so the marker / pulse ring
        // never covers the opening letters.
        const labelTransform =
          item.kind === 'point'
            ? `translate(-50%, 22px) scale(${scale})`
            : `translate(-50%, -50%) rotate(${item.angleDeg}deg) scale(${scale})`;
        const transformOrigin =
          item.kind === 'point' ? 'top center' : 'center center';

        const icon = L.divIcon({
          className: 'sahitick-inline-label',
          html: `<div class="${haloClass}" style="position:absolute;left:0;top:0;width:max-content;text-align:center;transform:${labelTransform};transform-origin:${transformOrigin};color:${textColor};${fontStyle}white-space:nowrap;pointer-events:none;transition:opacity 180ms ease, transform 180ms ease;">${escapeHtml(
            item.text
          )}${pyqMark}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        return (
          <Marker
            key={`lbl-${item.id}-${item.text}-${item.angleDeg}-${isSatellite ? 'sat' : 'lt'}-${isRevealed ? 'rev' : 'n'}`}
            position={item.position}
            icon={icon}
            interactive={false}
            opacity={dimmed ? 0.2 : 1}
          />
        );
      })}
    </Pane>
  );
}

// ============================================================================
// Camera Controller & Custom Atlas Controls
// ============================================================================

function MapViewportController({
  region,
  worldContinent,
  filterKey,
  locations,
  focusTarget,
  mapStyle,
  hasBottomRecallBar,
  hasRightInspector,
}: {
  region: MapRegion;
  worldContinent?: WorldContinent;
  filterKey: string;
  locations: MapLocationWithQuestions[];
  focusTarget?: MapFocusTarget | null;
  mapStyle: BasemapStyle;
  hasBottomRecallBar?: boolean;
  hasRightInspector?: boolean;
}) {
  const map = useMap();
  const hasMountedRef = useRef(false);
  const prevRegionRef = useRef<MapRegion>(region);
  const entryTimerRef = useRef<number | null>(null);
  const locationsRef = useRef(locations);
  locationsRef.current = locations;

  // Cinematic India entry: start slightly zoomed out, then glide into crisp focus
  const playIndiaEntry = useCallback(() => {
    if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
    map.invalidateSize({ animate: false });
    map.setView(INDIA_ENTRY_START_CENTER, INDIA_ENTRY_START_ZOOM, { animate: false });
    entryTimerRef.current = window.setTimeout(() => {
      entryTimerRef.current = null;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      map.flyTo(
        INDIA_ENTRY_END_CENTER,
        isMobile ? REGION_VIEWPORTS.india.mobileZoom : INDIA_ENTRY_END_ZOOM,
        { duration: 1.15, easeLinearity: 0.25 }
      );
    }, 120);
  }, [map]);

  useEffect(
    () => () => {
      if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
    },
    []
  );
  // Keep Leaflet maxZoom aligned with active basemap style so Relief never turns blank
  useEffect(() => {
    const styleMaxZoom = BASEMAP_CONFIG[mapStyle].maxZoom;
    map.setMaxZoom(styleMaxZoom);
    if (map.getZoom() > styleMaxZoom) {
      map.setZoom(styleMaxZoom, { animate: true });
    }
  }, [map, mapStyle]);

  // Invalidate size cleanly on mount & container resize (e.g. sidebar collapse/open)
  useEffect(() => {
    const container = map.getContainer();
    const recenterViewport = (animate: boolean) => {
      map.invalidateSize({ animate: false });
      const vp = REGION_VIEWPORTS[region];
      map.setView(vp.center, getInitialZoom(region), { animate });
    };

    const rafId = window.requestAnimationFrame(() => {
      if (region === 'india' && !focusTarget) {
        playIndiaEntry();
      } else {
        recenterViewport(false);
      }
    });
    const timerId = window.setTimeout(() => {
      map.invalidateSize({ animate: false, pan: false });
    }, 180);

    let observer: ResizeObserver | null = null;
    let resizeRaf: number | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => {
        if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
        resizeRaf = window.requestAnimationFrame(() => {
          map.invalidateSize({ animate: false, pan: false });
        });
      });
      observer.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      window.clearTimeout(timerId);
      observer?.disconnect();
    };
    // Run once on mount to establish clean dimensions & center
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Re-fit bounds smoothly when Region or active layer filter changes
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const prevRegion = prevRegionRef.current;
    prevRegionRef.current = region;
    if (focusTarget) return;

    // World Atlas -> India: replay the cinematic entry zoom-in
    if (region === 'india' && prevRegion === 'world') {
      playIndiaEntry();
      return;
    }

    map.invalidateSize({ animate: false });
    const bounds = computeLocationsBounds(locations);
    const padBottom = hasBottomRecallBar ? 190 : 48;
    const padRight =
      hasRightInspector && typeof window !== 'undefined' && window.innerWidth >= 1024
        ? 410
        : 48;

    if (bounds && locations.length >= 2) {
      const styleMaxZoom = BASEMAP_CONFIG[mapStyle].maxZoom;
      const spanDeg = Math.max(
        bounds.getNorth() - bounds.getSouth(),
        bounds.getEast() - bounds.getWest()
      );
      const adaptiveMaxZoom =
        region === 'world'
          ? worldContinent && worldContinent !== 'all'
            ? 5.5
            : 4.5
          : spanDeg < 1.8
            ? Math.min(9.5, styleMaxZoom)
            : spanDeg < 3.6
              ? Math.min(8.2, styleMaxZoom)
              : 6;

      map.flyToBounds(bounds, {
        paddingTopLeft: [48, 76],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: adaptiveMaxZoom,
        duration: 0.75,
        easeLinearity: 0.25,
      });
    } else if (locations.length === 1) {
      const only = locations[0];
      const pathBounds = computeSingleLocationBounds(only);
      if (pathBounds) {
        map.flyToBounds(pathBounds, {
          paddingTopLeft: [56, 80],
          paddingBottomRight: [padRight, padBottom],
          maxZoom: Math.min(8.2, BASEMAP_CONFIG[mapStyle].maxZoom),
          duration: 0.75,
          easeLinearity: 0.25,
        });
      } else {
        const styleMaxZoom = BASEMAP_CONFIG[mapStyle].maxZoom;
        map.flyTo(
          [only.lat, only.lng],
          Math.min(Math.max(only.zoom_level, 6), styleMaxZoom),
          { duration: 0.75, easeLinearity: 0.25 }
        );
      }
    } else if (region === 'world' && worldContinent) {
      const cMeta = WORLD_CONTINENT_META[worldContinent];
      const targetZoom =
        typeof window !== 'undefined' && window.innerWidth < 768
          ? cMeta.mobileZoom
          : cMeta.zoom;
      map.flyTo(cMeta.center, targetZoom, { duration: 0.75, easeLinearity: 0.25 });
    } else {
      const vp = REGION_VIEWPORTS[region];
      map.flyTo(vp.center, getInitialZoom(region), {
        duration: 0.75,
        easeLinearity: 0.25,
      });
    }
    // Deliberately triggered on region/continent/filterKey changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, region, worldContinent, filterKey]);

  // Smooth Camera Choreography on Pin Click, Search Hit, or Recall Target
  useEffect(() => {
    if (!focusTarget) return;
    const styleMaxZoom = BASEMAP_CONFIG[mapStyle].maxZoom;
    map.invalidateSize({ animate: false });

    const padBottom = hasBottomRecallBar ? 200 : 60;
    const padRight =
      hasRightInspector && typeof window !== 'undefined' && window.innerWidth >= 1024
        ? 420
        : 56;

    const duration = focusTarget.duration ?? 0.75;
    const loc = focusTarget.location;
    if (loc?.geojson_path) {
      const pathBounds = computeSingleLocationBounds(loc);
      if (pathBounds) {
        const spanDeg = Math.max(
          pathBounds.getNorth() - pathBounds.getSouth(),
          pathBounds.getEast() - pathBounds.getWest()
        );
        const lineMaxZoom =
          spanDeg < 1.5
            ? Math.min(8.8, styleMaxZoom)
            : spanDeg < 3.2
              ? Math.min(7.8, styleMaxZoom)
              : Math.min(7, styleMaxZoom);
        map.flyToBounds(pathBounds, {
          paddingTopLeft: [56, 80],
          paddingBottomRight: [padRight, padBottom],
          maxZoom: lineMaxZoom,
          duration,
          easeLinearity: 0.25,
        });
        return;
      }
    }

    // Smart tight-cluster auto-zoom: when neighboring pins are < 1.2° away (e.g. Panch Prayag),
    // automatically zoom closer so junctions & meeting rivers read crisply without overlap!
    const nearestDeg = computeNearestPinDistanceDeg(
      focusTarget.lat,
      focusTarget.lng,
      loc?.id ?? null,
      locations
    );
    const clusterBoostZoom =
      nearestDeg < 0.38
        ? 9.5
        : nearestDeg < 0.75
          ? 8.5
          : nearestDeg < 1.2
            ? 7.6
            : focusTarget.zoom;

    const targetZoom = Math.min(
      Math.max(focusTarget.zoom, clusterBoostZoom),
      styleMaxZoom
    );

    // Zoom-accurate vertical projection offset so the pin sits cleanly in the visible
    // upper-center canvas above the bottom Recall/Tour card at EVERY zoom level (5 -> 12).
    let targetCenter: LatLngTuple = [focusTarget.lat, focusTarget.lng];
    if (hasBottomRecallBar) {
      const projected = map.project(
        L.latLng(focusTarget.lat, focusTarget.lng),
        targetZoom
      );
      const mapHeight = map.getSize().y || 640;
      const pixelShiftY = Math.round(Math.min(115, Math.max(70, mapHeight * 0.165)));
      const shifted = map.unproject(
        L.point(projected.x, projected.y + pixelShiftY),
        targetZoom
      );
      targetCenter = [shifted.lat, shifted.lng];
    }

    map.flyTo(targetCenter, targetZoom, {
      duration,
      easeLinearity: 0.25,
    });
  }, [map, focusTarget, mapStyle, hasBottomRecallBar, hasRightInspector, locations]);

  return null;
}

function AtlasZoomAndResetControls({
  region,
  locations,
  shiftLeftForInspector,
}: {
  region: MapRegion;
  locations: MapLocationWithQuestions[];
  shiftLeftForInspector?: boolean;
}) {
  const map = useMap();

  const handleReset = useCallback(() => {
    map.invalidateSize({ animate: false });
    const bounds = computeLocationsBounds(locations);
    if (bounds && locations.length >= 2) {
      map.flyToBounds(bounds, {
        paddingTopLeft: [48, 76],
        paddingBottomRight: [48, 48],
        maxZoom: region === 'world' ? 4 : 5.5,
        duration: 0.75,
        easeLinearity: 0.25,
      });
    } else {
      const vp = REGION_VIEWPORTS[region];
      map.flyTo(vp.center, getInitialZoom(region), {
        duration: 0.75,
        easeLinearity: 0.25,
      });
    }
  }, [map, region, locations]);

  return (
    <div
      className={`absolute bottom-5 z-[18] flex flex-col gap-1.5 transition-all duration-200 ${
        shiftLeftForInspector ? 'right-3 lg:right-[416px]' : 'right-3'
      }`}
    >
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 shadow-md backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92">
        <button
          type="button"
          onClick={() => map.zoomIn(0.5)}
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center border-b border-[#DED5C3]/75 text-[#1A1815] transition hover:bg-[#14532D]/10 dark:border-[#2E2A24] dark:text-[#F3EFE6] dark:hover:bg-[#34A876]/15"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => map.zoomOut(0.5)}
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center text-[#1A1815] transition hover:bg-[#14532D]/10 dark:text-[#F3EFE6] dark:hover:bg-[#34A876]/15"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
      </div>
      <button
        type="button"
        onClick={handleReset}
        title="Fit all visible features"
        aria-label="Reset camera view"
        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 text-[#1A1815] shadow-md backdrop-blur-md transition hover:bg-[#14532D] hover:text-[#FBF8F1] dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#F3EFE6] dark:hover:bg-[#34A876] dark:hover:text-[#141311]"
      >
        <LocateFixed className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ============================================================================
// SahiTick Editorial Ivory Tooltip Card (Name + Hindi + 1-line Hook + PYQ)
// ============================================================================

function EditorialTooltipCard({
  loc,
  isHi,
  rank,
}: {
  loc: MapLocationWithQuestions;
  isHi: boolean;
  rank?: number;
}) {
  const hook = getLocationTooltipHook(loc, isHi);
  const palette = getSemanticFeaturePalette(loc);
  const latestPyq =
    loc.pyq_years.length > 0 ? Math.max(...loc.pyq_years) : null;

  return (
    <div className="min-w-[200px] max-w-[268px] whitespace-normal">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {typeof rank === 'number' ? (
              <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-[#14532D] px-1 font-mono text-[9px] font-extrabold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
                #{rank}
              </span>
            ) : (
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: palette.badgeColor }}
              />
            )}
            <span className="text-xs font-bold leading-snug text-[#1A1815] dark:text-[#F3EFE6]">
              {pickLang(isHi ? 'hi' : 'en', loc.name, loc.name_hi)}
            </span>
          </div>
          {!isHi && loc.name_hi && (
            <div className="mt-0.5 font-devanagari text-[10px] font-medium text-[#5C564C] dark:text-[#A39B8E]">
              {loc.name_hi}
            </div>
          )}
        </div>
        {latestPyq && (
          <span className="shrink-0 rounded-md border border-[#B45309]/35 bg-[#B45309]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#B45309] dark:border-[#D99B43]/40 dark:bg-[#D99B43]/15 dark:text-[#D99B43]">
            PYQ {latestPyq}
          </span>
        )}
      </div>

      {hook && (
        <p className="mt-1.5 text-[11px] leading-snug text-[#5C564C] dark:text-[#D5CEC2]">
          {hook}
        </p>
      )}

      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-[#DED5C3]/70 pt-1.5 font-mono text-[9px] text-[#5C564C] dark:border-[#2E2A24] dark:text-[#A39B8E]">
        <span className="font-semibold" style={{ color: palette.badgeColor }}>
          {isHi ? palette.kindLabelHi : palette.kindLabel}
        </span>
        {typeof loc.metadata?.elevation_m === 'number' && (
          <>
            <span>·</span>
            <span className="font-bold text-[#4338CA] tabular-nums dark:text-indigo-300">
              ▲ {loc.metadata.elevation_m.toLocaleString('en-IN')} m
            </span>
          </>
        )}
        {loc.metadata?.parent_river && (
          <>
            <span>·</span>
            <span className="font-semibold text-[#0369A1] dark:text-sky-300">
              ↳ {loc.metadata.parent_river}
            </span>
          </>
        )}
        {loc.state_or_country && (
          <>
            <span>·</span>
            <span>{loc.state_or_country}</span>
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Dynamic Edge-Aware Hover Tooltip (Zero Top Clipping + Above Map HUD Controls)
// ============================================================================

type DynamicTooltipDirection = 'top' | 'bottom' | 'left' | 'right';

interface ActiveHoverTooltipState {
  loc: MapLocationWithQuestions;
  rank?: number;
  point: { x: number; y: number };
  direction: DynamicTooltipDirection;
  offset: [number, number];
  containerWidth: number;
  containerHeight: number;
  effectiveRightEdge: number;
}

function MapInstanceBridge({
  mapRef,
  onViewportMove,
}: {
  mapRef: React.MutableRefObject<L.Map | null>;
  onViewportMove: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    mapRef.current = map;
    return () => {
      if (mapRef.current === map) {
        mapRef.current = null;
      }
    };
  }, [map, mapRef]);

  useMapEvents({
    movestart: onViewportMove,
    zoomstart: onViewportMove,
  });

  return null;
}

function clampNum(val: number, min: number, max: number): number {
  if (min > max) return val;
  return Math.max(min, Math.min(max, val));
}

function EdgeAwareHoverTooltipOverlay({
  tooltip,
  isHi,
}: {
  tooltip: ActiveHoverTooltipState | null;
  isHi: boolean;
}) {
  if (!tooltip) return null;

  const {
    loc,
    rank,
    point,
    direction,
    offset,
    containerWidth,
    containerHeight,
    effectiveRightEdge,
  } = tooltip;

  const halfCardW = 142;
  const sideMargin = 12;
  const maxRight = Math.max(260, effectiveRightEdge);

  let style: React.CSSProperties;
  let caretStyle: React.CSSProperties;
  let caretBorderClass = '';

  if (direction === 'bottom') {
    const x =
      maxRight > halfCardW * 2 + sideMargin * 2
        ? clampNum(point.x + offset[0], halfCardW + sideMargin, maxRight - halfCardW - sideMargin)
        : clampNum(point.x + offset[0], sideMargin + 100, Math.max(sideMargin + 100, containerWidth - 112));
    const y = point.y + offset[1];
    const caretDeltaX = clampNum(point.x - x, -96, 96);
    style = {
      left: `${x}px`,
      top: `${y}px`,
      transform: 'translate(-50%, 0%)',
    };
    caretStyle = {
      left: `calc(50% + ${caretDeltaX}px)`,
      top: '-5px',
      transform: 'translateX(-50%) rotate(45deg)',
    };
    caretBorderClass = 'border-l border-t';
  } else if (direction === 'left') {
    const x = Math.max(sideMargin + 210, point.x + offset[0]);
    const y = clampNum(point.y + offset[1], 88, Math.max(88, containerHeight - 88));
    const caretDeltaY = clampNum(point.y - y, -34, 34);
    style = {
      left: `${x}px`,
      top: `${y}px`,
      transform: 'translate(-100%, -50%)',
    };
    caretStyle = {
      right: '-5px',
      top: `calc(50% + ${caretDeltaY}px)`,
      transform: 'translateY(-50%) rotate(45deg)',
    };
    caretBorderClass = 'border-r border-t';
  } else if (direction === 'right') {
    const x = Math.min(maxRight - 210, point.x + offset[0]);
    const y = clampNum(point.y + offset[1], 88, Math.max(88, containerHeight - 88));
    const caretDeltaY = clampNum(point.y - y, -34, 34);
    style = {
      left: `${x}px`,
      top: `${y}px`,
      transform: 'translate(0%, -50%)',
    };
    caretStyle = {
      left: '-5px',
      top: `calc(50% + ${caretDeltaY}px)`,
      transform: 'translateY(-50%) rotate(45deg)',
    };
    caretBorderClass = 'border-l border-b';
  } else {
    // Default 'top'
    const x =
      maxRight > halfCardW * 2 + sideMargin * 2
        ? clampNum(point.x + offset[0], halfCardW + sideMargin, maxRight - halfCardW - sideMargin)
        : clampNum(point.x + offset[0], sideMargin + 100, Math.max(sideMargin + 100, containerWidth - 112));
    const y = point.y + offset[1];
    const caretDeltaX = clampNum(point.x - x, -96, 96);
    style = {
      left: `${x}px`,
      top: `${y}px`,
      transform: 'translate(-50%, -100%)',
    };
    caretStyle = {
      left: `calc(50% + ${caretDeltaX}px)`,
      bottom: '-5px',
      transform: 'translateX(-50%) rotate(45deg)',
    };
    caretBorderClass = 'border-r border-b';
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[23] overflow-hidden"
    >
      <div
        style={style}
        className="pointer-events-none absolute rounded-xl border border-[#DED5C3] bg-[#FBF8F1]/[0.97] px-[11px] py-[9px] text-[#1A1815] shadow-[0_12px_30px_rgba(26,24,21,0.16),0_2px_6px_rgba(26,24,21,0.08)] backdrop-blur-md transition-opacity duration-150 dark:border-[#2E2A24] dark:bg-[#1D1B18]/[0.96] dark:text-[#F3EFE6] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      >
        <span
          style={caretStyle}
          className={`pointer-events-none absolute h-2.5 w-2.5 border-[#DED5C3] bg-[#FBF8F1]/[0.97] dark:border-[#2E2A24] dark:bg-[#1D1B18]/[0.96] ${caretBorderClass}`}
        />
        <EditorialTooltipCard loc={loc} isHi={isHi} rank={rank} />
      </div>
    </div>
  );
}

// ============================================================================
// Earth Reference Lines Overlay (Pane 402):
// Tropic of Cancer (23.5°N), IST (82.5°E), Equator (0°), Capricorn (23.5°S)
// ============================================================================

interface ReferenceLineSpec {
  id: string;
  positions: LatLngTuple[];
  labelPos: LatLngTuple;
  color: string;
  dashArray: string;
  shortTag: string;
  recallTag: string;
  title: string;
  titleHi: string;
  mnemonic: string;
  trap: string;
  trapHi: string;
  showIn: 'both' | 'india' | 'world';
}

const EARTH_REFERENCE_LINES: ReferenceLineSpec[] = [
  {
    id: 'tropic-of-cancer',
    positions: [
      [23.5, -180],
      [23.5, 180],
    ],
    labelPos: [23.5, 73.2],
    color: '#C2410C',
    dashArray: '8 6',
    shortTag: '23.5°N · Tropic of Cancer',
    recallTag: '23.5°N',
    title: 'Tropic of Cancer (23.5°N)',
    titleHi: 'कर्क रेखा (23.5°N)',
    mnemonic:
      '8 Indian States (W→E): Gujarat · Rajasthan · MP · Chhattisgarh · Jharkhand · West Bengal · Tripura · Mizoram',
    trap: 'Mahi River crosses 23.5°N TWICE! Closest capital: Ranchi (Jharkhand).',
    trapHi: 'माही नदी कर्क रेखा को दो बार काटती है! निकटतम राजधानी: राँची।',
    showIn: 'both',
  },
  {
    id: 'ist-meridian',
    positions: [
      [5.5, 82.5],
      [37.5, 82.5],
    ],
    labelPos: [16.8, 82.5],
    color: '#14532D',
    dashArray: '7 5',
    shortTag: '82.5°E · IST (UTC+5:30)',
    recallTag: '82.5°E',
    title: 'Indian Standard Time Meridian (82.5°E)',
    titleHi: 'भारतीय मानक समय देशांतर (82.5°E)',
    mnemonic:
      '5 Indian States (N→S): Uttar Pradesh · Madhya Pradesh · Chhattisgarh · Odisha · Andhra Pradesh',
    trap: 'Mirzapur / Prayagraj reference · Intersects Tropic of Cancer in Koriya / Surajpur (Chhattisgarh)!',
    trapHi:
      'मिर्ज़ापुर/प्रयागराज संदर्भ · छत्तीसगढ़ के कोरिया/सूरजपुर में कर्क रेखा को काटती है!',
    showIn: 'india',
  },
  {
    id: 'equator-line',
    positions: [
      [0, -180],
      [0, 180],
    ],
    labelPos: [0, 26.5],
    color: '#0F766E',
    dashArray: '9 6',
    shortTag: '0° · Equator',
    recallTag: '0°',
    title: 'The Equator (0° Latitude)',
    titleHi: 'विषुवत रेखा (0° अक्षांश)',
    mnemonic:
      '13 Countries: Ecuador · Colombia · Brazil · São Tomé · Gabon · Congo · DRC · Uganda · Kenya · Somalia · Maldives · Indonesia · Kiribati',
    trap: 'Congo River crosses Equator TWICE · Lake Victoria sits right ON 0°!',
    trapHi: 'कांगो नदी विषुवत रेखा को दो बार काटती है · विक्टोरिया झील ठीक 0° पर स्थित है!',
    showIn: 'world',
  },
  {
    id: 'tropic-of-capricorn',
    positions: [
      [-23.5, -180],
      [-23.5, 180],
    ],
    labelPos: [-23.5, 22.0],
    color: '#9A3412',
    dashArray: '8 6',
    shortTag: '23.5°S · Tropic of Capricorn',
    recallTag: '23.5°S',
    title: 'Tropic of Capricorn (23.5°S)',
    titleHi: 'मकर रेखा (23.5°S)',
    mnemonic:
      '10 Countries: Chile · Argentina · Paraguay · Brazil · Namibia · Botswana · S. Africa · Mozambique · Madagascar · Australia',
    trap: 'Limpopo River crosses Tropic of Capricorn TWICE!',
    trapHi: 'लिम्पोपो नदी मकर रेखा को दो बार काटती है!',
    showIn: 'world',
  },
];

function createReferenceLineTagIcon(
  text: string,
  color: string,
  isSatellite: boolean,
  vertical?: boolean
): L.DivIcon {
  const bg = isSatellite
    ? 'rgba(20, 19, 17, 0.84)'
    : 'rgba(251, 248, 241, 0.94)';
  const textCol = isSatellite ? '#FBF8F1' : color;
  const borderCol = isSatellite ? 'rgba(251, 248, 241, 0.4)' : `${color}66`;
  const rotate = vertical ? 'rotate(-90deg)' : '';

  return L.divIcon({
    className: 'sahitick-inline-label',
    html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%) ${rotate};padding:2px 7px;border-radius:9999px;background:${bg};border:1px solid ${borderCol};color:${textCol};font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:9.5px;font-weight:700;letter-spacing:0.03em;white-space:nowrap;box-shadow:0 2px 8px rgba(26,24,21,0.12);pointer-events:none;">${escapeHtml(
      text
    )}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createOrderDrillMarkerIcon(
  item: OrderDrillCandidateMarker,
  axis: 'ns' | 'we',
  submitted: boolean
): L.DivIcon {
  const { letter, userRank, trueRank, status, loc } = item;
  const bg =
    status === 'correct'
      ? '#15803D'
      : status === 'wrong'
        ? '#DC2626'
        : status === 'picked'
          ? '#D97706'
          : '#1A1815';
  const mainLabel = submitted ? String(trueRank ?? letter) : letter;
  const subBadge =
    !submitted && typeof userRank === 'number'
      ? `<span style="position:absolute;top:-7px;right:-7px;min-width:18px;height:18px;padding:0 4px;border-radius:9999px;background:#14532D;color:#FBF8F1;border:1.5px solid #FBF8F1;font-family:ui-monospace,SFMono-Regular,monospace;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;">#${userRank}</span>`
      : '';
  const coordPill = submitted
    ? `<div style="position:absolute;top:36px;left:50%;transform:translateX(-50%);padding:2px 6px;border-radius:6px;background:rgba(251,248,241,0.96);border:1px solid ${bg};color:#1A1815;font-family:ui-monospace,SFMono-Regular,monospace;font-size:9.5px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(26,24,21,0.18);">${escapeHtml(
        loc.name.replace(/\s*\([^)]*\)/g, '').slice(0, 18)
      )} · ${
        axis === 'ns'
          ? `${Math.abs(loc.lat).toFixed(1)}°${loc.lat >= 0 ? 'N' : 'S'}`
          : `${Math.abs(loc.lng).toFixed(1)}°${loc.lng >= 0 ? 'E' : 'W'}`
      }</div>`
    : '';

  return L.divIcon({
    className: 'sahitick-map-pin',
    html: `<div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
      <div class="atlas-pin-body" style="width:32px;height:32px;border-radius:9999px;background:${bg};color:#FBF8F1;border:2.5px solid #FBF8F1;box-shadow:0 4px 14px rgba(26,24,21,0.38);font-family:ui-monospace,SFMono-Regular,monospace;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;">${mainLabel}</div>
      ${subBadge}
      ${coordPill}
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

// ============================================================================
// Persistent India States Layer — built ONCE, restyled in-place via setStyle()
// ============================================================================

function PersistentIndiaStatesLayer({
  states,
  interactive,
  tooltipsEnabled,
  suppressHover,
  hoveredStateName,
  hasStateXRay,
  highlightedStateSet,
  pulsedStateName,
  isParchment,
  isSatellite,
  stateBorderColor,
  onHover,
}: {
  states: IndiaStatesOverlayData['states'];
  interactive: boolean;
  tooltipsEnabled: boolean;
  suppressHover: boolean;
  hoveredStateName: string | null;
  hasStateXRay: boolean;
  highlightedStateSet: Set<string>;
  pulsedStateName: string | null;
  isParchment: boolean;
  isSatellite: boolean;
  stateBorderColor: string;
  onHover: (name: string | null) => void;
}) {
  const map = useMap();
  const layersRef = useRef<Map<string, L.Polygon>>(new Map());
  const groupRef = useRef<L.LayerGroup | null>(null);
  const interactiveRef = useRef(interactive);
  const onHoverRef = useRef(onHover);
  interactiveRef.current = interactive;
  onHoverRef.current = onHover;

  // Mount polygons exactly once per data set
  useEffect(() => {
    if (!map.getPane('atlas-india-states')) {
      const pane = map.createPane('atlas-india-states');
      pane.style.zIndex = '380';
    }
    const group = L.layerGroup();
    const store = new Map<string, L.Polygon>();
    for (const st of states) {
      const poly = L.polygon(st.positions as L.LatLngExpression[][], {
        pane: 'atlas-india-states',
        smoothFactor: 1.2,
        interactive: true,
        weight: 1,
        fillOpacity: 0.001,
      });
      poly.on('mouseover', () => {
        if (interactiveRef.current) onHoverRef.current(st.name);
      });
      poly.on('mouseout', () => {
        if (interactiveRef.current) onHoverRef.current(null);
      });
      store.set(st.name, poly);
      group.addLayer(poly);
    }
    group.addTo(map);
    groupRef.current = group;
    layersRef.current = store;
    return () => {
      group.remove();
      groupRef.current = null;
      layersRef.current = new Map();
    };
  }, [map, states]);

  // Tooltip bind/unbind (cheap; only when the toggle flips)
  useEffect(() => {
    layersRef.current.forEach((poly, name) => {
      poly.unbindTooltip();
      if (tooltipsEnabled) {
        poly.bindTooltip(name, {
          sticky: true,
          interactive: false,
          direction: 'top',
          offset: [0, -6],
          opacity: 0.92,
          className: 'atlas-state-tooltip',
        });
      }
    });
  }, [tooltipsEnabled, states]);

  // In-place restyle on X-Ray / hover / basemap changes
  useEffect(() => {
    layersRef.current.forEach((poly, name) => {
      const isStateHovered = !suppressHover && hoveredStateName === name;
      const isXRayHit = hasStateXRay && highlightedStateSet.has(name);
      const isPulsed = isXRayHit && pulsedStateName === name;

      const color = isXRayHit
        ? isPulsed
          ? '#991B1B'
          : isSatellite
            ? '#FCA5A5'
            : '#B91C1C'
        : stateBorderColor;
      const weight = isXRayHit ? (isPulsed ? 2.6 : 1.8) : isParchment ? 1.05 : 0.9;
      const opacity = isXRayHit
        ? 0.92
        : hasStateXRay
          ? 0.3
          : isSatellite
            ? 0.52
            : isParchment
              ? 0.65
              : 0.45;
      const fillColor = isXRayHit
        ? '#DC2626'
        : hasStateXRay
          ? isParchment
            ? '#EFECE4'
            : '#E7E5E4'
          : isParchment
            ? isStateHovered
              ? '#EDE4D1'
              : '#F6F2E9'
            : '#14532D';
      const fillOpacity = isXRayHit
        ? isPulsed
          ? 0.3
          : isSatellite
            ? 0.24
            : 0.17
        : hasStateXRay
          ? isParchment
            ? 0.85
            : 0.08
          : isParchment
            ? isStateHovered
              ? 0.96
              : 0.9
            : isStateHovered
              ? 0.055
              : 0.001;

      poly.setStyle({ color, weight, opacity, fillColor, fillOpacity });
    });
  }, [
    states,
    hoveredStateName,
    suppressHover,
    hasStateXRay,
    highlightedStateSet,
    pulsedStateName,
    isParchment,
    isSatellite,
    stateBorderColor,
  ]);

  return null;
}

// ============================================================================
// Main Atlas Map Canvas
// ============================================================================

export default function InteractiveMapCanvas({
  region,
  worldContinent,
  filterKey,
  locations,
  baseRiverNetwork = [],
  confluencePoints = [],
  selectedLocationId,
  focusTarget,
  mapStyle = 'parchment',
  showInlineLabels = true,
  showStateBorders = true,
  showReferenceLines = false,
  hideLabelsForQuiz = false,
  recallTargetId = null,
  recallRevealedId = null,
  activeTourStopId = null,
  highlightedLinkedRivers = [],
  stateXRayEnabled = true,
  highlightedStates = [],
  pulsedStateName = null,
  highlightedMountains = [],
  orderDrillOverlay = null,
  hasBottomRecallBar = false,
  hasRightInspector = false,
  quizHighlight,
  lockedLocationIds,
  spatialOrder = 'off',
  onSelectLocation,
}: InteractiveMapCanvasProps) {
  const { lang } = useLanguage();
  const isHi = lang === 'hi';

  const mapRef = useRef<L.Map | null>(null);
  const [useTopoOsmFallback, setUseTopoOsmFallback] = useState(false);
  const [hoveredFeatureId, setHoveredFeatureId] = useState<string | null>(null);
  const [hoverTooltip, setHoverTooltip] =
    useState<ActiveHoverTooltipState | null>(null);
  const [hoveredStateName, setHoveredStateName] = useState<string | null>(null);
  const [indiaStatesData, setIndiaStatesData] =
    useState<IndiaStatesOverlayData | null>(() => cachedIndiaStates);

  const isParchment = mapStyle === 'parchment';
  const highlightedStateSet = useMemo(
    () => new Set(highlightedStates),
    [highlightedStates]
  );
  const hasStateXRay =
    region === 'india' &&
    stateXRayEnabled &&
    highlightedStateSet.size > 0 &&
    !(orderDrillOverlay && orderDrillOverlay.candidates.length > 0);
  const shouldShowIndiaBorders =
    region === 'india' && (showStateBorders || isParchment || hasStateXRay);

  // Load Official Survey of India States & UTs overlay once when viewing India
  useEffect(() => {
    if (region !== 'india' || !shouldShowIndiaBorders || indiaStatesData) return;
    let active = true;
    void loadIndiaStatesOverlay().then((data) => {
      if (active && data) setIndiaStatesData(data);
    });
    return () => {
      active = false;
    };
  }, [region, shouldShowIndiaBorders, indiaStatesData]);

  useEffect(() => {
    if (mapStyle === 'topo') {
      setUseTopoOsmFallback(false);
    }
  }, [mapStyle]);

  useEffect(() => {
    if (hoveredFeatureId && !locations.some((l) => l.id === hoveredFeatureId)) {
      setHoveredFeatureId(null);
      setHoverTooltip(null);
    }
  }, [locations, hoveredFeatureId]);

  const activeTile = useMemo(() => {
    if (mapStyle === 'parchment') {
      return {
        key: 'studio-parchment',
        url: BASEMAP_CONFIG.parchment.url,
        attribution: BASEMAP_CONFIG.parchment.attribution,
        maxNativeZoom: BASEMAP_CONFIG.parchment.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.parchment.maxZoom,
        className: 'atlas-parchment-tiles',
      };
    }
    if (mapStyle === 'relief') {
      return {
        key: 'esri-relief',
        url: BASEMAP_CONFIG.relief.url,
        attribution: BASEMAP_CONFIG.relief.attribution,
        maxNativeZoom: BASEMAP_CONFIG.relief.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.relief.maxZoom,
        className: undefined,
      };
    }
    if (mapStyle === 'satellite') {
      return {
        key: 'esri-satellite',
        url: BASEMAP_CONFIG.satellite.url,
        attribution: BASEMAP_CONFIG.satellite.attribution,
        maxNativeZoom: BASEMAP_CONFIG.satellite.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.satellite.maxZoom,
        className: undefined,
      };
    }
    if (useTopoOsmFallback) {
      return {
        key: 'osm-topo-fallback',
        url: BASEMAP_CONFIG.topo.fallbackUrl,
        attribution: BASEMAP_CONFIG.topo.fallbackAttribution,
        maxNativeZoom: BASEMAP_CONFIG.topo.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.topo.maxZoom,
        className: undefined,
      };
    }
    return {
      key: 'esri-topo',
      url: BASEMAP_CONFIG.topo.url,
      attribution: BASEMAP_CONFIG.topo.attribution,
      maxNativeZoom: BASEMAP_CONFIG.topo.maxNativeZoom,
      maxZoom: BASEMAP_CONFIG.topo.maxZoom,
      className: undefined,
    };
  }, [mapStyle, useTopoOsmFallback]);

  const initialCenter = region === 'india' ? INDIA_ENTRY_START_CENTER : REGION_VIEWPORTS[region].center;
  const initialZoom = useMemo(
    () => (region === 'india' ? INDIA_ENTRY_START_ZOOM : getInitialZoom(region)),
    [region]
  );
  const resolvedFilterKey = filterKey ?? `${region}:${locations.length}`;

  const isRecallActive = Boolean(recallTargetId);
  const isOrderDrillActive = Boolean(
    orderDrillOverlay && orderDrillOverlay.candidates.length > 0
  );
  const isTapMapMode = hideLabelsForQuiz && !recallTargetId && !isOrderDrillActive;
  const suppressTooltips =
    hideLabelsForQuiz || isRecallActive || isOrderDrillActive;

  useEffect(() => {
    if (suppressTooltips) {
      setHoverTooltip(null);
    }
  }, [suppressTooltips]);

  // Compute edge-aware tooltip placement via `map.latLngToContainerPoint(latlng)`
  // with `sticky: false` and `interactive: false` so tooltips never flicker, clip, or block clicks.
  const openFeatureHover = useCallback(
    (
      loc: MapLocationWithQuestions,
      anchorLatLng: LatLngTuple,
      rank?: number
    ) => {
      setHoveredStateName(null);
      setHoveredFeatureId(loc.id);

      if (suppressTooltips) {
        setHoverTooltip(null);
        return;
      }

      const map = mapRef.current;
      if (!map) return;

      const point = map.latLngToContainerPoint(
        L.latLng(anchorLatLng[0], anchorLatLng[1])
      );
      const size = map.getSize();
      const containerWidth = size.x;
      const containerHeight = size.y;
      const effectiveRightEdge =
        hasRightInspector && containerWidth >= 1024
          ? containerWidth - 408
          : containerWidth;

      let direction: DynamicTooltipDirection = 'top';
      let offset: [number, number] = [0, -14];

      if (point.y < 180) {
        direction = 'bottom';
        offset = [0, 14];
      } else if (
        (point.x > containerWidth - 260 ||
          point.x > effectiveRightEdge - 260) &&
        point.x >= 285
      ) {
        direction = 'left';
        offset = [-16, 0];
      } else if (point.x < 150 && effectiveRightEdge - point.x >= 285) {
        direction = 'right';
        offset = [16, 0];
      }

      setHoverTooltip({
        loc,
        rank,
        point: { x: point.x, y: point.y },
        direction,
        offset,
        containerWidth,
        containerHeight,
        effectiveRightEdge,
      });
    },
    [suppressTooltips, hasRightInspector]
  );

  const closeFeatureHover = useCallback((locId: string) => {
    setHoveredFeatureId((prev) => (prev === locId ? null : prev));
    setHoverTooltip((prev) => (prev?.loc.id === locId ? null : prev));
  }, []);

  const handleViewportMoveClearTooltip = useCallback(() => {
    setHoverTooltip(null);
  }, []);

  // Spatial Order Ranks (1, 2, 3...) for currently visible locations
  const spatialRanks = useMemo(
    () =>
      hideLabelsForQuiz || isRecallActive
        ? new Map<string, number>()
        : computeSpatialOrderRanks(locations, spatialOrder),
    [locations, spatialOrder, hideLabelsForQuiz, isRecallActive]
  );

  // Build 100% continuous, vertex-snapped & confluence-pinned river network across Explore, Tour & Recall
  const { mergedRiverPool, connectedRiverMap } = useMemo(() => {
    const riverById = new Map<string, MapLocationWithQuestions>();
    const confById = new Map<string, MapLocationWithQuestions>();

    for (const r of baseRiverNetwork) {
      if (
        r.geojson_path &&
        (r.geojson_path.type === 'LineString' ||
          r.geojson_path.type === 'MultiLineString')
      ) {
        riverById.set(r.id, r);
      }
    }
    for (const loc of locations) {
      if (
        isRiverFeature(loc) &&
        loc.geojson_path &&
        (loc.geojson_path.type === 'LineString' ||
          loc.geojson_path.type === 'MultiLineString')
      ) {
        riverById.set(loc.id, loc);
      } else if (loc.sub_category === 'rivers' && !loc.geojson_path) {
        confById.set(loc.id, loc);
      }
    }
    for (const pt of confluencePoints) {
      confById.set(pt.id, pt);
    }

    const pool = Array.from(riverById.values());
    const confluences = Array.from(confById.values());
    const network = buildConnectedRiverNetwork(pool, confluences);
    return { mergedRiverPool: pool, connectedRiverMap: network };
  }, [baseRiverNetwork, locations, confluencePoints]);

  // Partition & Chaikin-smooth all vector geometries + compute inline label placements
  const {
    riverFeatures,
    ridgeFeatures,
    polygonFeatures,
    pointLocations,
    vectorRankAnchors,
    labelCandidates,
    hasHimalayan,
    hasPeninsular,
    hasPassOrPeak,
    hasWarmCurrent,
    hasColdCurrent,
    hasWaterway,
  } = useMemo(() => {
    const rivers: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[] | LatLngTuple[][];
      upstreamLine: LatLngTuple[] | null;
      downstreamLine: LatLngTuple[] | null;
      flowTier: RiverFlowTier;
      endpoints: { origin: LatLngTuple; mouth: LatLngTuple } | null;
      palette: ReturnType<typeof getSemanticFeaturePalette>;
    }> = [];
    const ridges: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[] | LatLngTuple[][];
      palette: ReturnType<typeof getSemanticFeaturePalette>;
    }> = [];
    const polygons: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[][] | LatLngTuple[][][];
      palette: ReturnType<typeof getSemanticFeaturePalette>;
    }> = [];
    const points: MapLocationWithQuestions[] = [];
    const vecAnchors: Array<{
      loc: MapLocationWithQuestions;
      position: LatLngTuple;
      color: string;
    }> = [];
    const labels: InlineLabelCandidate[] = [];

    let himalayan = false;
    let peninsular = false;
    let passOrPeak = false;
    let warmCurrent = false;
    let coldCurrent = false;
    let waterway = false;

    for (const loc of locations) {
      const palette = getSemanticFeaturePalette(loc);
      if (palette.isHimalayanRiver) himalayan = true;
      if (palette.isPeninsularRiver) peninsular = true;
      if (palette.isPass || palette.isPeakOrGlacier) passOrPeak = true;
      if (palette.isWarmCurrent) warmCurrent = true;
      if (palette.isColdCurrent) coldCurrent = true;
      if (palette.isWaterway) waterway = true;

      const isFlowLine =
        isRiverFeature(loc) ||
        isWaterwayFeature(loc) ||
        isOceanCurrentFeature(loc) ||
        isCoastLineFeature(loc);

      const connectedRiver = isRiverFeature(loc)
        ? connectedRiverMap.get(loc.id) ?? null
        : null;
      const smoothed = connectedRiver
        ? null
        : smoothGeoJsonToLatLngs(loc.geojson_path, 2, loc.id);
      const shortText = deriveShortLabel(loc, isHi);
      const defaultTier: 1 | 2 =
        loc.metadata?.label_tier ??
        (isFlowLine || isPolygonFeature(loc) || isMountainRidgeFeature(loc)
          ? 1
          : 2);

      if (smoothed && smoothed.kind === 'polygon' && isPolygonFeature(loc)) {
        polygons.push({ loc, positions: smoothed.positions, palette });
        const center =
          computePolygonLabelCenter(smoothed.outerRings) ?? [loc.lat, loc.lng];
        vecAnchors.push({ loc, position: center, color: palette.badgeColor });
        labels.push({
          id: loc.id,
          loc,
          position: center,
          angleDeg: 0,
          text: shortText,
          kind: 'plateau',
          color: '#713F12',
          tier: defaultTier,
          isPyq: loc.pyq_years.length > 0,
        });
      } else if (connectedRiver) {
        rivers.push({
          loc,
          positions: connectedRiver.positions,
          upstreamLine: connectedRiver.isMultiLine
            ? null
            : connectedRiver.upstreamLine,
          downstreamLine: connectedRiver.isMultiLine
            ? null
            : connectedRiver.downstreamLine,
          flowTier: connectedRiver.flowTier,
          endpoints: connectedRiver.endpoints,
          palette,
        });
        const placement = computeLineLabelPlacement(connectedRiver.primaryLine);
        const anchorPos = placement?.position ?? [loc.lat, loc.lng];
        const isTributary = isTributaryRiverFeature(loc);
        vecAnchors.push({ loc, position: anchorPos, color: palette.badgeColor });
        labels.push({
          id: loc.id,
          loc,
          position: anchorPos,
          angleDeg: placement?.angleDeg ?? 0,
          text: shortText,
          kind: 'river',
          color: palette.stroke,
          tier: isTributary ? 2 : defaultTier,
          minZoom: isTributary ? 6 : undefined,
          isPyq: loc.pyq_years.length > 0,
        });
      } else if (smoothed && smoothed.kind === 'line' && isFlowLine) {
        rivers.push({
          loc,
          positions: smoothed.positions,
          upstreamLine: null,
          downstreamLine: null,
          flowTier: 'secondary',
          endpoints:
            isOceanCurrentFeature(loc) || isCoastLineFeature(loc)
              ? null
              : getPathEndpoints(loc.geojson_path),
          palette,
        });
        const placement = computeLineLabelPlacement(smoothed.primaryLine);
        const anchorPos = placement?.position ?? [loc.lat, loc.lng];
        const isTributary = isTributaryRiverFeature(loc);
        vecAnchors.push({ loc, position: anchorPos, color: palette.badgeColor });
        labels.push({
          id: loc.id,
          loc,
          position: anchorPos,
          angleDeg: placement?.angleDeg ?? 0,
          text: shortText,
          kind: 'river',
          color: palette.stroke,
          tier: isTributary ? 2 : defaultTier,
          minZoom: isTributary ? 6 : undefined,
          isPyq: loc.pyq_years.length > 0,
        });
      } else if (
        smoothed &&
        smoothed.kind === 'line' &&
        isMountainRidgeFeature(loc)
      ) {
        ridges.push({ loc, positions: smoothed.positions, palette });
        const placement = computeLineLabelPlacement(smoothed.primaryLine);
        const anchorPos = placement?.position ?? [loc.lat, loc.lng];
        vecAnchors.push({ loc, position: anchorPos, color: palette.badgeColor });
        labels.push({
          id: loc.id,
          loc,
          position: anchorPos,
          angleDeg: placement?.angleDeg ?? 0,
          text: shortText,
          kind: 'ridge',
          color: '#9A3412',
          tier: defaultTier,
          isPyq: loc.pyq_years.length > 0,
        });
      } else {
        points.push(loc);
        labels.push({
          id: loc.id,
          loc,
          position: [loc.lat, loc.lng],
          angleDeg: 0,
          text: shortText,
          kind: 'point',
          color: palette.badgeColor,
          tier: defaultTier,
          isPyq: loc.pyq_years.length > 0,
        });
      }
    }

    return {
      riverFeatures: rivers,
      ridgeFeatures: ridges,
      polygonFeatures: polygons,
      pointLocations: points,
      vectorRankAnchors: vecAnchors,
      labelCandidates: labels,
      hasHimalayan: himalayan,
      hasPeninsular: peninsular,
      hasPassOrPeak: passOrPeak,
      hasWarmCurrent: warmCurrent,
      hasColdCurrent: coldCurrent,
      hasWaterway: waterway,
    };
  }, [locations, connectedRiverMap, isHi]);

  // Background continuous base river network (renders any connected rivers not in `locations`
  // so Explore subsets, Guided Tours, and Recall Mode NEVER show floating/disconnected river stubs!)
  const backgroundBaseRivers = useMemo(() => {
    if (baseRiverNetwork.length === 0) return [];
    const activeRiverIds = new Set(riverFeatures.map((r) => r.loc.id));
    const list: Array<{
      loc: MapLocationWithQuestions;
      geom: ConnectedRiverGeometry;
      palette: ReturnType<typeof getSemanticFeaturePalette>;
    }> = [];
    for (const rLoc of baseRiverNetwork) {
      if (activeRiverIds.has(rLoc.id)) continue;
      const geom = connectedRiverMap.get(rLoc.id);
      if (!geom) continue;
      list.push({
        loc: rLoc,
        geom,
        palette: getSemanticFeaturePalette(rLoc),
      });
    }
    return list;
  }, [baseRiverNetwork, riverFeatures, connectedRiverMap]);

  // Softly highlight the exact connected mainstem + feeder stream meeting at the active Tour or Recall pin
  // (Strictly NO text labels or names are ever shown during Recall!)
  const activeJunctionContext = useMemo(() => {
    const activeId = recallTargetId ?? activeTourStopId;
    if (!activeId) {
      return {
        primaryIds: new Set<string>(),
        feederIds: new Set<string>(),
      };
    }
    const targetLoc =
      locations.find((l) => l.id === activeId) ??
      confluencePoints.find((c) => c.id === activeId) ??
      mergedRiverPool.find((r) => r.id === activeId) ??
      null;
    return findJunctionConnectedRiverIds(
      targetLoc,
      mergedRiverPool,
      connectedRiverMap
    );
  }, [
    recallTargetId,
    activeTourStopId,
    locations,
    confluencePoints,
    mergedRiverPool,
    connectedRiverMap,
  ]);

  // Precompute nearest-neighbor distance for every point pin so tight clusters (e.g., Panch Prayag)
  // render with crisp, compact, non-overlapping pins & open-center Amber junction reticles.
  const pointNearestDistMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const pt of pointLocations) {
      map.set(
        pt.id,
        computeNearestPinDistanceDeg(pt.lat, pt.lng, pt.id, pointLocations)
      );
    }
    return map;
  }, [pointLocations]);

  const highlightedLinkedRiverIds = useMemo(
    () => new Set(highlightedLinkedRivers.map((r) => r.id)),
    [highlightedLinkedRivers]
  );

  const highlightedMountainIds = useMemo(
    () => new Set(highlightedMountains.map((m) => m.id)),
    [highlightedMountains]
  );

  const allowCorridorGlow =
    !isOrderDrillActive && (!isRecallActive || Boolean(recallRevealedId));

  // Smooth linked rivers that should pulse live on the map (even when the Rivers layer is off!)
  const liveLinkedRiverFeatures = useMemo(() => {
    if (!allowCorridorGlow || highlightedLinkedRivers.length === 0) return [];
    const list: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[] | LatLngTuple[][];
      labelPos: LatLngTuple;
      shortText: string;
    }> = [];
    for (const rLoc of highlightedLinkedRivers) {
      const connected = connectedRiverMap.get(rLoc.id);
      if (connected) {
        const placement = computeLineLabelPlacement(connected.primaryLine);
        list.push({
          loc: rLoc,
          positions: connected.positions,
          labelPos: placement?.position ?? [rLoc.lat, rLoc.lng],
          shortText: deriveShortLabel(rLoc, isHi),
        });
        continue;
      }
      const smoothed = smoothGeoJsonToLatLngs(rLoc.geojson_path, 2, rLoc.id);
      if (!smoothed || smoothed.kind !== 'line') continue;
      const placement = computeLineLabelPlacement(smoothed.primaryLine);
      list.push({
        loc: rLoc,
        positions: smoothed.positions,
        labelPos: placement?.position ?? [rLoc.lat, rLoc.lng],
        shortText: deriveShortLabel(rLoc, isHi),
      });
    }
    return list;
  }, [highlightedLinkedRivers, allowCorridorGlow, connectedRiverMap, isHi]);

  // Smooth linked mountain ranges / hills / plateaus illuminated in warm amber-terracotta halo
  const liveLinkedMountainFeatures = useMemo(() => {
    if (!allowCorridorGlow || highlightedMountains.length === 0) return [];
    const lines: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[] | LatLngTuple[][];
      labelPos: LatLngTuple;
      shortText: string;
    }> = [];
    const polys: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[][] | LatLngTuple[][][];
      labelPos: LatLngTuple;
      shortText: string;
    }> = [];
    const pts: Array<{
      loc: MapLocationWithQuestions;
      shortText: string;
    }> = [];

    for (const mLoc of highlightedMountains) {
      const shortText = deriveShortLabel(mLoc, isHi);
      const smoothed = smoothGeoJsonToLatLngs(mLoc.geojson_path, 2, mLoc.id);
      if (smoothed && smoothed.kind === 'polygon') {
        const center =
          computePolygonLabelCenter(smoothed.outerRings) ?? [mLoc.lat, mLoc.lng];
        polys.push({
          loc: mLoc,
          positions: smoothed.positions,
          labelPos: center,
          shortText,
        });
      } else if (smoothed && smoothed.kind === 'line') {
        const placement = computeLineLabelPlacement(smoothed.primaryLine);
        lines.push({
          loc: mLoc,
          positions: smoothed.positions,
          labelPos: placement?.position ?? [mLoc.lat, mLoc.lng],
          shortText,
        });
      } else {
        pts.push({ loc: mLoc, shortText });
      }
    }
    return { lines, polys, pts };
  }, [highlightedMountains, allowCorridorGlow, isHi]);

  const isHoverIsolateActive = !isRecallActive && Boolean(hoveredFeatureId);
  const hasAnySelection = Boolean(selectedLocationId);
  const hasActiveTourFocus = Boolean(activeTourStopId);

  const shouldDimFeature = (locId: string, isCorrect: boolean): boolean => {
    if (isRecallActive) {
      return (
        locId !== recallTargetId &&
        !(Boolean(recallRevealedId) && (highlightedLinkedRiverIds.has(locId) || highlightedMountainIds.has(locId)))
      );
    }
    if (hasActiveTourFocus) {
      return (
        locId !== activeTourStopId &&
        locId !== hoveredFeatureId &&
        !highlightedLinkedRiverIds.has(locId) &&
        !highlightedMountainIds.has(locId)
      );
    }
    if (isHoverIsolateActive) {
      return (
        locId !== hoveredFeatureId &&
        !highlightedLinkedRiverIds.has(locId) &&
        !highlightedMountainIds.has(locId)
      );
    }
    if (hasAnySelection) {
      return (
        locId !== selectedLocationId &&
        !isCorrect &&
        !highlightedLinkedRiverIds.has(locId) &&
        !highlightedMountainIds.has(locId)
      );
    }
    return false;
  };

  const isSatellite = mapStyle === 'satellite';
  const stateBorderColor = isSatellite
    ? '#FBF8F1'
    : isParchment
      ? '#7C7262'
      : '#3F3A34';
  const outerBorderColor = isSatellite
    ? '#FBF8F1'
    : isParchment
      ? '#2C2620'
      : '#26221D';

  const visibleReferenceLines = useMemo(() => {
    if (!showReferenceLines) return [];
    return EARTH_REFERENCE_LINES.filter((line) => {
      if (line.showIn === 'both') return true;
      return line.showIn === region;
    });
  }, [showReferenceLines, region]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        isParchment
          ? 'atlas-parchment-map bg-[#E6EEF2] dark:bg-[#152026]'
          : 'bg-[#D5E2E5] dark:bg-[#13181A]'
      }`}
    >
      <style jsx global>{`
        .sahitick-map-pin {
          background: transparent !important;
          border: none !important;
          transition: opacity 180ms ease;
        }
        .sahitick-inline-label {
          background: transparent !important;
          border: none !important;
          pointer-events: none !important;
          transition: opacity 180ms ease;
        }
        .atlas-inline-text-light {
          font-family: var(--font-geist-sans), var(--font-devanagari), system-ui,
            sans-serif;
          text-shadow:
            -1.2px -1.2px 0 rgba(251, 248, 241, 0.94),
            1.2px -1.2px 0 rgba(251, 248, 241, 0.94),
            -1.2px 1.2px 0 rgba(251, 248, 241, 0.94),
            1.2px 1.2px 0 rgba(251, 248, 241, 0.94),
            0 0 6px rgba(251, 248, 241, 0.92);
        }
        .atlas-inline-text-sat {
          font-family: var(--font-geist-sans), var(--font-devanagari), system-ui,
            sans-serif;
          text-shadow:
            -1px -1px 0 rgba(20, 19, 17, 0.9),
            1px -1px 0 rgba(20, 19, 17, 0.9),
            -1px 1px 0 rgba(20, 19, 17, 0.9),
            1px 1px 0 rgba(20, 19, 17, 0.9),
            0 1px 6px rgba(0, 0, 0, 0.85);
        }
        .sahitick-map-pin .atlas-pin-body {
          transition:
            transform 170ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 170ms ease;
        }
        .sahitick-map-pin:hover .atlas-pin-body {
          transform: scale(1.18);
          box-shadow:
            0 6px 18px rgba(26, 24, 21, 0.42),
            0 0 0 3.5px rgba(251, 248, 241, 0.72) !important;
        }
        .leaflet-interactive {
          transition:
            opacity 180ms ease,
            stroke-opacity 180ms ease,
            fill-opacity 180ms ease,
            stroke-width 180ms ease;
        }
        @keyframes atlas-river-flow {
          0% {
            stroke-dashoffset: 44;
          }
          100% {
            stroke-dashoffset: 0;
          }
        }
        .atlas-river-flow-line {
          animation: atlas-river-flow 2.2s linear infinite;
          pointer-events: none;
        }
        .atlas-river-flow-line-selected {
          animation: atlas-river-flow 1.2s linear infinite;
          pointer-events: none;
        }
        @keyframes atlas-radar-ring {
          0% {
            transform: scale(0.95);
            opacity: 0.8;
          }
          100% {
            transform: scale(2.2);
            opacity: 0;
          }
        }
        .atlas-ca-pulse {
          position: absolute;
          inset: -2px;
          border-radius: 9999px;
          border: 2px solid #e11d48;
          animation: atlas-radar-ring 2.2s cubic-bezier(0.16, 1, 0.3, 1)
            infinite;
          pointer-events: none;
        }
        .atlas-ca-pulse-delayed {
          animation-delay: 1.1s;
        }
        @keyframes atlas-radar-ring-tight {
          0% {
            transform: scale(0.95);
            opacity: 0.78;
          }
          100% {
            transform: scale(1.62);
            opacity: 0;
          }
        }
        .atlas-recall-pulse {
          position: absolute;
          inset: -4px;
          border-radius: 9999px;
          border: 2.5px solid #d97706;
          animation: atlas-radar-ring 1.75s cubic-bezier(0.16, 1, 0.3, 1)
            infinite;
          pointer-events: none;
        }
        .atlas-recall-pulse-tight {
          position: absolute;
          inset: -3px;
          border-radius: 9999px;
          border: 2px solid #d97706;
          animation: atlas-radar-ring-tight 1.75s cubic-bezier(0.16, 1, 0.3, 1)
            infinite;
          pointer-events: none;
        }
        .atlas-recall-pulse-delayed {
          animation-delay: 0.85s;
        }
        /* Studio Parchment: crisp Esri light-gray atlas warmed with a subtle editorial tint (zero labels, zero API key) */
        .atlas-parchment-map .leaflet-tile-pane {
          filter: sepia(0.22) saturate(0.88) brightness(1.01) contrast(1.02);
        }
        .dark .atlas-parchment-map .leaflet-tile-pane {
          filter: invert(0.92) hue-rotate(180deg) sepia(0.18) brightness(0.86)
            contrast(0.95);
        }
        .leaflet-tile-pane {
          will-change: transform;
        }
        @keyframes atlas-linked-river-pulse {
          0%,
          100% {
            stroke-opacity: 0.36;
          }
          50% {
            stroke-opacity: 0.72;
          }
        }
        .atlas-linked-river-halo {
          animation: atlas-linked-river-pulse 1.9s ease-in-out infinite;
          pointer-events: none;
        }
        .leaflet-container {
          z-index: 10 !important;
          font-family: var(--font-geist-sans), system-ui, sans-serif;
          background: ${isParchment ? '#e6eef2' : '#d5e2e5'};
        }
        .dark .leaflet-container {
          background: ${isParchment ? '#152026' : '#13181a'};
        }
        .leaflet-top,
        .leaflet-bottom {
          z-index: 15 !important;
        }
        .leaflet-tooltip-pane {
          z-index: 650 !important;
          pointer-events: none !important;
        }
        /* SahiTick Editorial Warm Ivory Floating Tooltip */
        .leaflet-tooltip.atlas-editorial-tooltip {
          background: rgba(251, 248, 241, 0.97) !important;
          border: 1px solid #ded5c3 !important;
          border-radius: 12px !important;
          padding: 9px 11px !important;
          color: #1a1815 !important;
          box-shadow:
            0 12px 30px rgba(26, 24, 21, 0.16),
            0 2px 6px rgba(26, 24, 21, 0.08) !important;
          backdrop-filter: blur(10px);
        }
        .leaflet-tooltip-top.atlas-editorial-tooltip::before {
          border-top-color: rgba(251, 248, 241, 0.97) !important;
        }
        .leaflet-tooltip-bottom.atlas-editorial-tooltip::before {
          border-bottom-color: rgba(251, 248, 241, 0.97) !important;
        }
        .leaflet-tooltip-left.atlas-editorial-tooltip::before {
          border-left-color: rgba(251, 248, 241, 0.97) !important;
        }
        .leaflet-tooltip-right.atlas-editorial-tooltip::before {
          border-right-color: rgba(251, 248, 241, 0.97) !important;
        }
        .dark .leaflet-tooltip.atlas-editorial-tooltip {
          background: rgba(29, 27, 24, 0.96) !important;
          border: 1px solid #2e2a24 !important;
          color: #f3efe6 !important;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45) !important;
        }
        .dark .leaflet-tooltip-top.atlas-editorial-tooltip::before {
          border-top-color: rgba(29, 27, 24, 0.96) !important;
        }
        .dark .leaflet-tooltip-bottom.atlas-editorial-tooltip::before {
          border-bottom-color: rgba(29, 27, 24, 0.96) !important;
        }
        .dark .leaflet-tooltip-left.atlas-editorial-tooltip::before {
          border-left-color: rgba(29, 27, 24, 0.96) !important;
        }
        .dark .leaflet-tooltip-right.atlas-editorial-tooltip::before {
          border-right-color: rgba(29, 27, 24, 0.96) !important;
        }
        /* Ultra-subtle State Orientation Tooltip */
        .leaflet-tooltip.atlas-state-tooltip {
          background: rgba(251, 248, 241, 0.88) !important;
          border: 1px solid rgba(222, 213, 195, 0.9) !important;
          border-radius: 7px !important;
          padding: 2px 7px !important;
          color: #5c564c !important;
          font-family: var(--font-geist-mono), ui-monospace, monospace !important;
          font-size: 9.5px !important;
          font-weight: 600 !important;
          letter-spacing: 0.03em !important;
          box-shadow: 0 4px 12px rgba(26, 24, 21, 0.1) !important;
          backdrop-filter: blur(6px);
        }
        .leaflet-tooltip.atlas-state-tooltip::before {
          display: none !important;
        }
        .leaflet-control-attribution {
          font-size: 9px !important;
          padding: 1px 6px !important;
          background: rgba(251, 248, 241, 0.85) !important;
          color: #5c564c !important;
        }
        .dark .leaflet-control-attribution {
          background: rgba(20, 19, 17, 0.82) !important;
          color: #a39b8e !important;
        }
      `}</style>

      {/* ================================================================== */}
      {/* Leaflet Map Canvas — Tuned for Silky 60fps Interaction Physics     */}
      {/* ================================================================== */}
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        minZoom={2}
        maxZoom={17}
        maxBounds={[
          [-82, -195],
          [85, 195],
        ]}
        maxBoundsViscosity={0.65}
        worldCopyJump
        zoomSnap={0.25}
        zoomDelta={0.5}
        zoomAnimation
        fadeAnimation
        markerZoomAnimation
        wheelDebounceTime={40}
        wheelPxPerZoomLevel={100}
        inertiaDeceleration={2600}
        preferCanvas={false}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          key={activeTile.key}
          url={activeTile.url}
          attribution={activeTile.attribution}
          maxNativeZoom={activeTile.maxNativeZoom}
          maxZoom={activeTile.maxZoom}
          className={activeTile.className}
          eventHandlers={
            mapStyle === 'topo' && !useTopoOsmFallback
              ? {
                  tileerror: () => {
                    setUseTopoOsmFallback(true);
                  },
                }
              : undefined
          }
        />

        <MapInstanceBridge
          mapRef={mapRef}
          onViewportMove={handleViewportMoveClearTooltip}
        />

        <MapViewportController
          region={region}
          worldContinent={worldContinent}
          filterKey={resolvedFilterKey}
          locations={locations}
          focusTarget={focusTarget}
          mapStyle={mapStyle}
          hasBottomRecallBar={hasBottomRecallBar}
          hasRightInspector={hasRightInspector}
        />

        <AtlasZoomAndResetControls
          region={region}
          locations={locations}
          shiftLeftForInspector={hasRightInspector}
        />

        {/* ================================================================ */}
        {/* Strict Pane Z-Index Hierarchy                                    */}
        {/* States(380) < Outer India(382) < Plateaus(390) < River hit(405)  */}
        {/* < Rivers(410) < Ridges(415) < Endpoints(450) < Inline Labels(520)*/}
        {/* < Custom SVG Markers (Leaflet markerPane = 600)                  */}
        {/* ================================================================ */}

        {/* PANE 380: Persistent Survey of India States Layer (mounted ONCE, restyled in-place) */}
        {shouldShowIndiaBorders && indiaStatesData && (
          <PersistentIndiaStatesLayer
            states={indiaStatesData.states}
            interactive={!suppressTooltips}
            tooltipsEnabled={!suppressTooltips && !hoveredFeatureId}
            suppressHover={Boolean(hoveredFeatureId) || suppressTooltips}
            hoveredStateName={hoveredStateName}
            hasStateXRay={hasStateXRay}
            highlightedStateSet={highlightedStateSet}
            pulsedStateName={pulsedStateName}
            isParchment={isParchment}
            isSatellite={isSatellite}
            stateBorderColor={stateBorderColor}
            onHover={setHoveredStateName}
          />
        )}

        {/* PANE 382: Crisp Outer Survey of India External Boundary */}
        {shouldShowIndiaBorders && indiaStatesData && (
          <Pane
            name="atlas-india-outer"
            style={{ zIndex: 382, pointerEvents: 'none' }}
          >
            {indiaStatesData.outerLines.map((line, idx) => (
              <Polyline
                key={`ind-outer-${idx}`}
                positions={line}
                interactive={false}
                smoothFactor={1.2}
                pathOptions={{
                  color: outerBorderColor,
                  weight: isParchment ? 1.8 : 1.5,
                  opacity: isSatellite ? 0.78 : isParchment ? 0.84 : 0.68,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            ))}
          </Pane>
        )}

        {/* PANE 384: Subtle State Name Labels ONLY for Crimson X-Ray Highlighted States */}
        {hasStateXRay && indiaStatesData && (
          <Pane
            name="atlas-xray-state-labels"
            style={{ zIndex: 384, pointerEvents: 'none' }}
          >
            {indiaStatesData.states.map((st) => {
              if (!highlightedStateSet.has(st.name) || !st.labelCenter) {
                return null;
              }
              const isPulsed = pulsedStateName === st.name;
              const shortState = st.name
                .replace('Jammu and Kashmir', 'J&K')
                .replace('Arunachal Pradesh', 'Arunachal')
                .replace('Himachal Pradesh', 'Himachal')
                .replace('Andhra Pradesh', 'Andhra')
                .replace('Madhya Pradesh', 'MP')
                .replace('Uttar Pradesh', 'UP');

              return (
                <Marker
                  key={`xray-st-lbl-${st.name}-${isPulsed ? 'p' : 'n'}-${isSatellite ? 's' : 'l'}`}
                  position={st.labelCenter}
                  interactive={false}
                  icon={L.divIcon({
                    className: 'sahitick-inline-label',
                    html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%) scale(${
                      isPulsed ? 1.12 : 1
                    });padding:1.5px 6px;border-radius:6px;background:${
                      isPulsed
                        ? 'rgba(185,28,28,0.92)'
                        : isSatellite
                          ? 'rgba(20,19,17,0.72)'
                          : 'rgba(254,242,242,0.86)'
                    };border:1px solid ${
                      isPulsed
                        ? '#FBF8F1'
                        : isSatellite
                          ? 'rgba(252,165,165,0.55)'
                          : 'rgba(185,28,28,0.35)'
                    };color:${
                      isPulsed || isSatellite ? '#FEF2F2' : '#991B1B'
                    };font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:9px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;white-space:nowrap;pointer-events:none;transition:transform 160ms ease;">${escapeHtml(
                      shortState
                    )}</div>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                  })}
                />
              );
            })}
          </Pane>
        )}

        {/* PANE 390: Shaded Indian Plateaus / Regional Polygons (Below Rivers!) */}
        {!isOrderDrillActive && (
        <Pane name="atlas-polygon-pane" style={{ zIndex: 390 }}>
          {polygonFeatures.map(({ loc, positions, palette }) => {
            const isSelected = loc.id === selectedLocationId;
            const isHovered = loc.id === hoveredFeatureId;
            const isRecallTarget =
              loc.id === recallTargetId || loc.id === activeTourStopId;
            const isCorrect = quizHighlight?.correctLocationId === loc.id;
            const isDimmed = shouldDimFeature(loc.id, isCorrect);

            const strokeColor = isRecallTarget
              ? SEMANTIC_COLORS.recallGold
              : isCorrect
                ? '#15803D'
                : palette.stroke;

            return (
              <Polygon
                key={`poly-${loc.id}`}
                positions={positions}
                smoothFactor={1.2}
                pathOptions={{
                  color: strokeColor,
                  weight: isRecallTarget
                    ? 3.2
                    : isSelected
                      ? 2.8
                      : isHovered
                        ? 3.0
                        : 1.6,
                  dashArray:
                    isRecallTarget || isSelected || isHovered
                      ? undefined
                      : '5 4',
                  opacity: isDimmed ? 0.22 : 0.9,
                  fillColor: strokeColor,
                  fillOpacity: isDimmed
                    ? 0.05
                    : isRecallTarget
                      ? 0.36
                      : isHovered || isSelected
                        ? 0.34
                        : 0.16,
                }}
                eventHandlers={{
                  click: () => {
                    setHoverTooltip(null);
                    onSelectLocation(loc);
                  },
                  mouseover: (e) => {
                    openFeatureHover(
                      loc,
                      [e.latlng.lat, e.latlng.lng],
                      spatialRanks.get(loc.id)
                    );
                  },
                  mouseout: () => closeFeatureHover(loc.id),
                }}
              />
            );
          })}
        </Pane>
        )}

        {/* PANE 402: Earth Reference Lines (Tropic of Cancer 23.5°N, IST 82.5°E, Equator 0°, Capricorn 23.5°S) */}
        {visibleReferenceLines.length > 0 && (
          <Pane name="atlas-reference-lines" style={{ zIndex: 402 }}>
            {visibleReferenceLines.map((line) => {
              const isIst = line.id === 'ist-meridian';
              const labelPosition: LatLngTuple =
                line.id === 'tropic-of-cancer' && region === 'world'
                  ? [23.5, 16.0]
                  : line.labelPos;
              const tagText = suppressTooltips ? line.recallTag : line.shortTag;

              return (
                <React.Fragment key={line.id}>
                  {/* Wide invisible hover/click corridor for effortless tooltip inspection */}
                  <Polyline
                    positions={line.positions}
                    interactive={!suppressTooltips}
                    pathOptions={{
                      color: line.color,
                      weight: 14,
                      opacity: 0,
                    }}
                  >
                    {!suppressTooltips && (
                      <Tooltip
                        sticky
                        interactive={false}
                        direction="top"
                        offset={[0, -10]}
                        className="atlas-editorial-tooltip"
                      >
                        <div className="min-w-[220px] max-w-[290px] whitespace-normal">
                          <div
                            className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider"
                            style={{ color: line.color }}
                          >
                            {isHi ? line.titleHi : line.title}
                          </div>
                          <p className="mt-1 text-[11px] font-semibold leading-snug text-[#1A1815] dark:text-[#F3EFE6]">
                            {line.mnemonic}
                          </p>
                          <p className="mt-1.5 rounded-md border border-[#B45309]/30 bg-[#B45309]/10 px-2 py-1 text-[10.5px] leading-snug text-[#9A3412] dark:border-[#D99B43]/35 dark:bg-[#D99B43]/15 dark:text-[#FBBF24]">
                            <span className="font-mono font-bold uppercase">
                              UPSC Trap:{' '}
                            </span>
                            {isHi ? line.trapHi : line.trap}
                          </p>
                        </div>
                      </Tooltip>
                    )}
                  </Polyline>

                  {/* Crisp dashed cartographic reference line */}
                  <Polyline
                    positions={line.positions}
                    interactive={false}
                    pathOptions={{
                      color: isSatellite ? '#FDE68A' : line.color,
                      weight: 1.75,
                      opacity: isSatellite ? 0.88 : 0.78,
                      dashArray: line.dashArray,
                      lineCap: 'round',
                    }}
                  />

                  {/* Clean inline pill along the reference line */}
                  <Marker
                    key={`ref-lbl-${line.id}-${region}-${isSatellite ? 'sat' : 'lt'}-${suppressTooltips ? 'r' : 'e'}`}
                    position={labelPosition}
                    icon={createReferenceLineTagIcon(
                      tagText,
                      line.color,
                      isSatellite,
                      isIst
                    )}
                    interactive={false}
                    zIndexOffset={180}
                  />
                </React.Fragment>
              );
            })}

            {/* Highlight Intersection Point: Tropic of Cancer (23.5°N) x IST (82.5°E) in Chhattisgarh */}
            {region === 'india' && (
              <CircleMarker
                center={[23.5, 82.5]}
                radius={5}
                interactive={!suppressTooltips}
                pathOptions={{
                  color: '#FBF8F1',
                  weight: 2,
                  fillColor: '#14532D',
                  fillOpacity: 0.95,
                }}
              >
                {!suppressTooltips && (
                  <Tooltip
                    direction="top"
                    offset={[0, -8]}
                    className="atlas-editorial-tooltip"
                  >
                    <div className="max-w-[230px] whitespace-normal text-[11px]">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#14532D] dark:text-[#6EE7B7]">
                        23.5°N × 82.5°E Intersection
                      </div>
                      <p className="mt-0.5 text-[#1A1815] dark:text-[#F3EFE6]">
                        {isHi
                          ? 'कर्क रेखा और IST छत्तीसगढ़ के कोरिया / सूरजपुर जिले में एक-दूसरे को काटती हैं!'
                          : 'Tropic of Cancer & IST intersect in Koriya / Surajpur district (Chhattisgarh)!'}
                      </p>
                    </div>
                  </Tooltip>
                )}
              </CircleMarker>
            )}
          </Pane>
        )}

        {/* PANE 403: Always-On Continuous Connected Base River Network (Explore, Tour & Recall) */}
        {backgroundBaseRivers.length > 0 && (
          <Pane name="atlas-base-hydrology" style={{ zIndex: 403 }}>
            {backgroundBaseRivers.map(({ loc, geom, palette }) => {
              const isJunctionPrimary = activeJunctionContext.primaryIds.has(loc.id);
              const isJunctionFeeder = activeJunctionContext.feederIds.has(loc.id);
              const isJunctionActive = isJunctionPrimary || isJunctionFeeder;

              const upWeight =
                geom.flowTier === 'mainstem'
                  ? isJunctionActive
                    ? 3.1
                    : 2.1
                  : geom.flowTier === 'secondary'
                    ? isJunctionActive
                      ? 2.6
                      : 1.65
                    : isJunctionActive
                      ? 2.4
                      : 1.35;
              const downWeight =
                geom.flowTier === 'mainstem'
                  ? isJunctionActive
                    ? 4.4
                    : 3.1
                  : geom.flowTier === 'secondary'
                    ? isJunctionActive
                      ? 3.6
                      : 2.35
                    : isJunctionActive
                      ? 3.2
                      : 1.85;

              const strokeColor = isJunctionPrimary
                ? '#0284C7'
                : isJunctionFeeder
                  ? '#0EA5E9'
                  : palette.stroke;
              const baseOpacity = isJunctionActive
                ? 0.94
                : isTapMapMode
                  ? 0.62
                  : isRecallActive
                    ? 0.56
                    : 0.5;

              return (
                <React.Fragment key={`base-hydro-${loc.id}`}>
                  {isJunctionActive && (
                    <Polyline
                      positions={geom.positions}
                      interactive={false}
                      smoothFactor={0.2}
                      pathOptions={{
                        color: isJunctionPrimary ? '#38BDF8' : '#7DD3FC',
                        weight: downWeight + 6,
                        opacity: 0.36,
                        lineCap: 'round',
                        lineJoin: 'round',
                      }}
                    />
                  )}
                  {geom.isMultiLine ? (
                    <Polyline
                      positions={geom.positions}
                      interactive={false}
                      smoothFactor={0.2}
                      pathOptions={{
                        color: strokeColor,
                        weight: downWeight,
                        opacity: baseOpacity,
                        lineCap: 'round',
                        lineJoin: 'round',
                      }}
                    />
                  ) : (
                    <>
                      <Polyline
                        positions={geom.upstreamLine}
                        interactive={false}
                        smoothFactor={0.2}
                        pathOptions={{
                          color: strokeColor,
                          weight: upWeight,
                          opacity: baseOpacity,
                          lineCap: 'round',
                          lineJoin: 'round',
                        }}
                      />
                      <Polyline
                        positions={geom.downstreamLine}
                        interactive={false}
                        smoothFactor={0.2}
                        pathOptions={{
                          color: strokeColor,
                          weight: downWeight,
                          opacity: baseOpacity,
                          lineCap: 'round',
                          lineJoin: 'round',
                        }}
                      />
                    </>
                  )}
                </React.Fragment>
              );
            })}
          </Pane>
        )}

        {/* PANE 405: Wide Invisible Clickable Hit-Targets for Flowing Rivers */}
        {!isOrderDrillActive && (
        <Pane name="atlas-river-hit" style={{ zIndex: 405 }}>
          {riverFeatures.map(({ loc, positions, palette }) => (
            <Polyline
              key={`river-hit-${loc.id}`}
              positions={positions}
              smoothFactor={0.2}
              pathOptions={{
                color: palette.stroke,
                weight: 18,
                opacity: 0,
                lineCap: 'round',
                lineJoin: 'round',
              }}
              eventHandlers={{
                click: () => {
                  setHoverTooltip(null);
                  onSelectLocation(loc);
                },
                mouseover: (e) => {
                  openFeatureHover(
                    loc,
                    [e.latlng.lat, e.latlng.lng],
                    spatialRanks.get(loc.id)
                  );
                },
                mouseout: () => closeFeatureHover(loc.id),
              }}
            />
          ))}
        </Pane>
        )}

        {/* PANE 410: Smooth Semantic Himalayan Cobalt vs Peninsular Teal Tapered Rivers */}
        {!isOrderDrillActive && (
        <Pane name="atlas-river-visual" style={{ zIndex: 410 }}>
          {riverFeatures.map(
            ({ loc, positions, upstreamLine, downstreamLine, flowTier, palette }) => {
              const isSelected = loc.id === selectedLocationId;
              const isHovered = loc.id === hoveredFeatureId;
              const isRecallTarget =
                loc.id === recallTargetId || loc.id === activeTourStopId;
              const isCorrect = quizHighlight?.correctLocationId === loc.id;
              const isJunctionPrimary = activeJunctionContext.primaryIds.has(loc.id);
              const isJunctionFeeder = activeJunctionContext.feederIds.has(loc.id);
              const isJunctionHighlighted =
                !isRecallTarget && (isJunctionPrimary || isJunctionFeeder);
              const isDimmed =
                !isJunctionHighlighted && shouldDimFeature(loc.id, isCorrect);

              const baseColor = isRecallTarget
                ? SEMANTIC_COLORS.recallGold
                : isCorrect
                  ? '#15803D'
                  : isJunctionPrimary
                    ? '#0284C7'
                    : isJunctionFeeder
                      ? '#0EA5E9'
                      : palette.stroke;
              const glowColor = isRecallTarget
                ? SEMANTIC_COLORS.recallGoldGlow
                : isCorrect
                  ? '#4ADE80'
                  : isJunctionHighlighted
                    ? '#38BDF8'
                    : palette.glow;

              const isTributary = isTributaryRiverFeature(loc);
              const isTier2River = loc.metadata?.label_tier === 2;

              // Tapered directional stroke widths: thinner headwaters/upstream -> bolder downstream mainstem
              const restingUp =
                flowTier === 'mainstem'
                  ? 2.4
                  : flowTier === 'secondary'
                    ? 2.0
                    : flowTier === 'headwater'
                      ? 1.55
                      : 1.7;
              const restingDown =
                flowTier === 'mainstem'
                  ? 3.7
                  : flowTier === 'secondary'
                    ? 2.9
                    : flowTier === 'headwater'
                      ? 2.2
                      : 2.35;

              const upWeight = isRecallTarget
                ? restingUp + 2.0
                : isSelected || isCorrect
                  ? restingUp + 1.6
                  : isJunctionHighlighted
                    ? restingUp + 1.1
                    : isHovered
                      ? restingUp + 1.4
                      : restingUp;
              const downWeight = isRecallTarget
                ? restingDown + 2.2
                : isSelected || isCorrect
                  ? restingDown + 1.7
                  : isJunctionHighlighted
                    ? restingDown + 1.3
                    : isHovered
                      ? restingDown + 1.5
                      : restingDown;

              // Keep non-target rivers clearly legible in Recall (0.58) so the full drainage tree stays unbroken!
              const strokeOpacity = isDimmed
                ? isRecallActive
                  ? 0.58
                  : 0.34
                : isTributary && !isSelected && !isHovered && !isJunctionHighlighted
                  ? 0.9
                  : 0.96;

              return (
                <React.Fragment key={`river-vis-${loc.id}`}>
                  {/* Soft continuous luminous halo (zero gap-inducing dashArray) */}
                  <Polyline
                    positions={positions}
                    interactive={false}
                    smoothFactor={0.2}
                    pathOptions={{
                      color: glowColor,
                      weight: isRecallTarget
                        ? downWeight + 7
                        : isSelected || isCorrect
                          ? downWeight + 5.5
                          : isJunctionHighlighted
                            ? downWeight + 5.5
                            : isHovered
                              ? downWeight + 5
                              : isTributary
                                ? 3.8
                                : isTier2River
                                  ? 4.4
                                  : 5.8,
                      opacity: isDimmed
                        ? 0.12
                        : isRecallTarget
                          ? 0.56
                          : isSelected || isCorrect
                            ? 0.44
                            : isJunctionHighlighted
                              ? 0.42
                              : isHovered
                                ? 0.48
                                : isTributary
                                  ? 0.14
                                  : 0.2,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  {/* Continuous solid tapered channel (thinner upstream -> thicker downstream, exact shared split vertex) */}
                  {upstreamLine && downstreamLine ? (
                    <>
                      <Polyline
                        positions={upstreamLine}
                        interactive={false}
                        smoothFactor={0.2}
                        pathOptions={{
                          color: baseColor,
                          weight: upWeight,
                          opacity: strokeOpacity,
                          lineCap: 'round',
                          lineJoin: 'round',
                        }}
                      />
                      <Polyline
                        positions={downstreamLine}
                        interactive={false}
                        smoothFactor={0.2}
                        pathOptions={{
                          color: baseColor,
                          weight: downWeight,
                          opacity: strokeOpacity,
                          lineCap: 'round',
                          lineJoin: 'round',
                        }}
                      />
                    </>
                  ) : (
                    <Polyline
                      positions={positions}
                      interactive={false}
                      smoothFactor={0.2}
                      pathOptions={{
                        color: baseColor,
                        weight: downWeight,
                        opacity: strokeOpacity,
                        lineCap: 'round',
                        lineJoin: 'round',
                      }}
                    />
                  )}
                </React.Fragment>
              );
            }
          )}
        </Pane>
        )}

        {/* PANE 412: Live Cross-Feature Linked River Illumination (Pulses even when Rivers layer is off!) */}
        {liveLinkedRiverFeatures.length > 0 && (
          <Pane name="atlas-linked-rivers" style={{ zIndex: 412 }}>
            {liveLinkedRiverFeatures.map(
              ({ loc: rLoc, positions, labelPos, shortText }) => (
                <React.Fragment key={`linked-river-${rLoc.id}`}>
                  {/* Wide clickable hit-area so clicking the illuminated river inspects it */}
                  <Polyline
                    positions={positions}
                    smoothFactor={0.2}
                    pathOptions={{
                      color: '#0284C7',
                      weight: 16,
                      opacity: 0,
                      lineCap: 'round',
                    }}
                    eventHandlers={{
                      click: () => {
                        setHoverTooltip(null);
                        onSelectLocation(rLoc);
                      },
                      mouseover: (e) =>
                        openFeatureHover(rLoc, [e.latlng.lat, e.latlng.lng]),
                      mouseout: () => closeFeatureHover(rLoc.id),
                    }}
                  />
                  {/* Gently pulsing sky-cyan halo */}
                  <Polyline
                    positions={positions}
                    interactive={false}
                    smoothFactor={0.2}
                    pathOptions={{
                      color: '#38BDF8',
                      weight: 11,
                      opacity: 0.48,
                      lineCap: 'round',
                      lineJoin: 'round',
                      className: 'atlas-linked-river-halo',
                    }}
                  />
                  {/* Crisp unbroken cobalt river stroke */}
                  <Polyline
                    positions={positions}
                    interactive={false}
                    smoothFactor={0.2}
                    pathOptions={{
                      color: '#0284C7',
                      weight: 4.2,
                      opacity: 0.96,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  {/* Clean inline badge announcing the live linked river (hidden during unrevealed Recall) */}
                  {!suppressTooltips && (
                    <Marker
                      position={labelPos}
                      interactive={false}
                      zIndexOffset={540}
                      icon={L.divIcon({
                        className: 'sahitick-inline-label',
                        html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%);padding:2px 8px;border-radius:9999px;background:rgba(3,105,161,0.95);border:1.5px solid #FBF8F1;color:#FBF8F1;font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(3,105,161,0.45);pointer-events:none;">🌊 ${escapeHtml(
                          shortText
                        )}</div>`,
                        iconSize: [0, 0],
                        iconAnchor: [0, 0],
                      })}
                    />
                  )}
                </React.Fragment>
              )
            )}
          </Pane>
        )}

        {/* PANE 415: Mountain Ranges as Warm Burnt Terracotta Smooth Ridges */}
        {!isOrderDrillActive && (
        <Pane name="atlas-ridge-pane" style={{ zIndex: 415 }}>
          {ridgeFeatures.map(({ loc, positions, palette }) => {
            const isSelected = loc.id === selectedLocationId;
            const isHovered = loc.id === hoveredFeatureId;
            const isRecallTarget =
              loc.id === recallTargetId || loc.id === activeTourStopId;
            const isCorrect = quizHighlight?.correctLocationId === loc.id;
            const isDimmed = shouldDimFeature(loc.id, isCorrect);

            const ridgeBaseColor = isRecallTarget
              ? SEMANTIC_COLORS.recallGold
              : isCorrect
                ? '#15803D'
                : palette.stroke;
            const ridgeCrestColor = isRecallTarget
              ? '#FEF3C7'
              : isSelected || isHovered
                ? '#FDE68A'
                : '#F59E0B';

            return (
              <React.Fragment key={`ridge-${loc.id}`}>
                <Polyline
                  positions={positions}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: palette.stroke,
                    weight: 16,
                    opacity: 0,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                  eventHandlers={{
                    click: () => {
                      setHoverTooltip(null);
                      onSelectLocation(loc);
                    },
                    mouseover: (e) => {
                      openFeatureHover(
                        loc,
                        [e.latlng.lat, e.latlng.lng],
                        spatialRanks.get(loc.id)
                      );
                    },
                    mouseout: () => closeFeatureHover(loc.id),
                  }}
                />

                {(isHovered || isSelected || isRecallTarget) && (
                  <Polyline
                    positions={positions}
                    interactive={false}
                    smoothFactor={1.2}
                    pathOptions={{
                      color: isRecallTarget
                        ? SEMANTIC_COLORS.recallGoldGlow
                        : '#F59E0B',
                      weight: isRecallTarget ? 14 : 11,
                      opacity: isRecallTarget ? 0.55 : 0.36,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                )}

                <Polyline
                  positions={positions}
                  interactive={false}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: ridgeBaseColor,
                    weight: isRecallTarget
                      ? 8.5
                      : isSelected || isCorrect
                        ? 7.5
                        : isHovered
                          ? 7.5
                          : 5.2,
                    opacity: isDimmed
                      ? 0.24
                      : isSelected || isRecallTarget
                        ? 0.88
                        : 0.68,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                />

                <Polyline
                  positions={positions}
                  interactive={false}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: ridgeCrestColor,
                    weight:
                      isRecallTarget || isSelected
                        ? 3
                        : isHovered
                          ? 2.8
                          : 2,
                    opacity: isDimmed ? 0.22 : 0.92,
                    dashArray: '3 7',
                    lineCap: 'round',
                  }}
                />
              </React.Fragment>
            );
          })}
        </Pane>
        )}

        {/* PANE 416: Linked Mountain Ranges / Hills / Plateaus Warm Amber-Terracotta X-Ray Halo */}
        {!Array.isArray(liveLinkedMountainFeatures) &&
          (liveLinkedMountainFeatures.lines.length > 0 ||
            liveLinkedMountainFeatures.polys.length > 0 ||
            liveLinkedMountainFeatures.pts.length > 0) && (
            <Pane name="atlas-xray-mountains" style={{ zIndex: 416 }}>
              {liveLinkedMountainFeatures.polys.map(
                ({ loc: mLoc, positions, labelPos, shortText }) => (
                  <React.Fragment key={`xray-mtn-poly-${mLoc.id}`}>
                    <Polygon
                      positions={positions}
                      smoothFactor={1.2}
                      pathOptions={{
                        color: '#B45309',
                        weight: 2.4,
                        dashArray: '5 4',
                        opacity: 0.88,
                        fillColor: '#D97706',
                        fillOpacity: 0.18,
                      }}
                      eventHandlers={{
                        click: () => {
                          setHoverTooltip(null);
                          onSelectLocation(mLoc);
                        },
                        mouseover: (e) =>
                          openFeatureHover(mLoc, [e.latlng.lat, e.latlng.lng]),
                        mouseout: () => closeFeatureHover(mLoc.id),
                      }}
                    />
                    <Marker
                      position={labelPos}
                      interactive={false}
                      zIndexOffset={530}
                      icon={L.divIcon({
                        className: 'sahitick-inline-label',
                        html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%);padding:1.5px 7px;border-radius:9999px;background:rgba(161,98,7,0.92);border:1.5px solid #FBF8F1;color:#FBF8F1;font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:9.5px;font-weight:700;white-space:nowrap;box-shadow:0 2px 8px rgba(161,98,7,0.4);pointer-events:none;">⛰ ${escapeHtml(
                          shortText
                        )}</div>`,
                        iconSize: [0, 0],
                        iconAnchor: [0, 0],
                      })}
                    />
                  </React.Fragment>
                )
              )}

              {liveLinkedMountainFeatures.lines.map(
                ({ loc: mLoc, positions, labelPos, shortText }) => (
                  <React.Fragment key={`xray-mtn-line-${mLoc.id}`}>
                    <Polyline
                      positions={positions}
                      smoothFactor={1.2}
                      pathOptions={{
                        color: '#B45309',
                        weight: 16,
                        opacity: 0,
                        lineCap: 'round',
                      }}
                      eventHandlers={{
                        click: () => {
                          setHoverTooltip(null);
                          onSelectLocation(mLoc);
                        },
                        mouseover: (e) =>
                          openFeatureHover(mLoc, [e.latlng.lat, e.latlng.lng]),
                        mouseout: () => closeFeatureHover(mLoc.id),
                      }}
                    />
                    <Polyline
                      positions={positions}
                      interactive={false}
                      smoothFactor={1.2}
                      pathOptions={{
                        color: '#F59E0B',
                        weight: 13,
                        opacity: 0.4,
                        lineCap: 'round',
                        lineJoin: 'round',
                        className: 'atlas-linked-river-halo',
                      }}
                    />
                    <Polyline
                      positions={positions}
                      interactive={false}
                      smoothFactor={1.2}
                      pathOptions={{
                        color: '#B45309',
                        weight: 5.5,
                        opacity: 0.9,
                        lineCap: 'round',
                        lineJoin: 'round',
                      }}
                    />
                    <Polyline
                      positions={positions}
                      interactive={false}
                      smoothFactor={1.2}
                      pathOptions={{
                        color: '#FEF3C7',
                        weight: 2.2,
                        opacity: 0.92,
                        dashArray: '3 7',
                        lineCap: 'round',
                      }}
                    />
                    <Marker
                      position={labelPos}
                      interactive={false}
                      zIndexOffset={535}
                      icon={L.divIcon({
                        className: 'sahitick-inline-label',
                        html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%);padding:1.5px 7px;border-radius:9999px;background:rgba(180,83,9,0.94);border:1.5px solid #FBF8F1;color:#FBF8F1;font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:9.5px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(180,83,9,0.42);pointer-events:none;">⛰ ${escapeHtml(
                          shortText
                        )}</div>`,
                        iconSize: [0, 0],
                        iconAnchor: [0, 0],
                      })}
                    />
                  </React.Fragment>
                )
              )}

              {liveLinkedMountainFeatures.pts.map(({ loc: mLoc, shortText }) => (
                <Marker
                  key={`xray-mtn-pt-${mLoc.id}`}
                  position={[mLoc.lat, mLoc.lng]}
                  zIndexOffset={535}
                  icon={L.divIcon({
                    className: 'sahitick-inline-label',
                    html: `<div style="position:absolute;left:0;top:0;width:max-content;transform:translate(-50%,-50%);padding:2px 7px;border-radius:9999px;background:rgba(180,83,9,0.94);border:1.5px solid #FBF8F1;color:#FBF8F1;font-family:var(--font-geist-mono),ui-monospace,monospace;font-size:9.5px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(180,83,9,0.42);">⛰ ${escapeHtml(
                      shortText
                    )}</div>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                  })}
                  eventHandlers={{
                    click: () => {
                      setHoverTooltip(null);
                      onSelectLocation(mLoc);
                    },
                  }}
                />
              ))}
            </Pane>
          )}

        {/* PANE 450: Selected River or Active Tour Stop Origin & Mouth Highlight Dots */}
        <Pane name="atlas-endpoints" style={{ zIndex: 450 }}>
          {riverFeatures.map(({ loc, endpoints }) => {
            if (
              !endpoints ||
              (loc.id !== selectedLocationId && loc.id !== activeTourStopId) ||
              isRecallActive
            ) {
              return null;
            }
            return (
              <React.Fragment key={`endpoints-${loc.id}`}>
                <CircleMarker
                  center={endpoints.origin}
                  radius={6}
                  pathOptions={{
                    color: '#FBF8F1',
                    weight: 2,
                    fillColor: '#15803D',
                    fillOpacity: 1,
                  }}
                >
                  <Tooltip
                    permanent
                    direction="top"
                    offset={[0, -8]}
                    className="atlas-editorial-tooltip"
                  >
                    <span className="font-mono text-[10px] font-bold text-[#14532D] dark:text-[#6EE7B7]">
                      Origin
                    </span>
                  </Tooltip>
                </CircleMarker>
                <CircleMarker
                  center={endpoints.mouth}
                  radius={6}
                  pathOptions={{
                    color: '#FBF8F1',
                    weight: 2,
                    fillColor: '#0369A1',
                    fillOpacity: 1,
                  }}
                >
                  <Tooltip
                    permanent
                    direction="bottom"
                    offset={[0, 8]}
                    className="atlas-editorial-tooltip"
                  >
                    <span className="font-mono text-[10px] font-bold text-[#0369A1] dark:text-sky-300">
                      Mouth
                    </span>
                  </Tooltip>
                </CircleMarker>
              </React.Fragment>
            );
          })}
        </Pane>

        {/* PANE 460: Interactive N→S / W→E Sequencing Drill Proof Trajectory & Neutral A–D Markers */}
        {isOrderDrillActive && orderDrillOverlay && (
          <Pane name="atlas-order-drill" style={{ zIndex: 460 }}>
            {orderDrillOverlay.submitted &&
              orderDrillOverlay.trueSequence.length >= 2 && (
                <>
                  {/* Luminous underlay glow */}
                  <Polyline
                    positions={orderDrillOverlay.trueSequence.map((l) => [
                      l.lat,
                      l.lng,
                    ])}
                    interactive={false}
                    pathOptions={{
                      color: '#F59E0B',
                      weight: 9,
                      opacity: 0.34,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  {/* Crisp animated 1→2→3→4 geographic sequence polyline */}
                  <Polyline
                    positions={orderDrillOverlay.trueSequence.map((l) => [
                      l.lat,
                      l.lng,
                    ])}
                    interactive={false}
                    pathOptions={{
                      color: '#14532D',
                      weight: 3.5,
                      opacity: 0.94,
                      dashArray: '10 8',
                      lineCap: 'round',
                      lineJoin: 'round',
                      className: 'atlas-river-flow-line-selected',
                    }}
                  />
                </>
              )}

            {orderDrillOverlay.candidates.map((item) => (
              <Marker
                key={`order-pin-${item.loc.id}-${item.letter}-${item.userRank ?? 'x'}-${item.status}-${orderDrillOverlay.submitted ? 'sub' : 'open'}`}
                position={[item.loc.lat, item.loc.lng]}
                icon={createOrderDrillMarkerIcon(
                  item,
                  orderDrillOverlay.axis,
                  orderDrillOverlay.submitted
                )}
                zIndexOffset={900}
                eventHandlers={{
                  click: () => {
                    onSelectLocation(item.loc);
                  },
                }}
              />
            ))}
          </Pane>
        )}

        {/* PANE 520: Smart Zoom-Aware, Collision-Checked, Recall-Safe Inline Labels */}
        <AtlasInlineLabels
          candidates={labelCandidates}
          enabled={showInlineLabels && !hideLabelsForQuiz && !isOrderDrillActive}
          isRecallActive={isRecallActive || hideLabelsForQuiz || isOrderDrillActive}
          recallRevealedId={recallRevealedId}
          hoveredFeatureId={hoveredFeatureId}
          selectedLocationId={activeTourStopId ?? selectedLocationId}
          mapStyle={mapStyle}
        />

        {/* ================================================================ */}
        {/* Compact N→S / W→E Rank Badges for Vector Features (Rivers/Ranges/Plateaus) */}
        {/* ================================================================ */}
        {spatialOrder !== 'off' &&
          !suppressTooltips &&
          vectorRankAnchors.map(({ loc, position, color }) => {
            const rank = spatialRanks.get(loc.id);
            if (typeof rank !== 'number') return null;
            const isDimmed = shouldDimFeature(loc.id, false);
            return (
              <Marker
                key={`rank-${loc.id}-${rank}`}
                position={position}
                icon={createCompactRankIcon(rank, color)}
                opacity={isDimmed ? 0.25 : 1}
                zIndexOffset={420}
                eventHandlers={{
                  click: () => {
                    setHoverTooltip(null);
                    onSelectLocation(loc);
                  },
                  mouseover: () => openFeatureHover(loc, position, rank),
                  mouseout: () => closeFeatureHover(loc.id),
                }}
              />
            );
          })}

        {/* ================================================================ */}
        {/* Custom SVG Markers for Point Features (Passes, Peaks, Parks, Sites) */}
        {/* ================================================================ */}
        {!isOrderDrillActive &&
          pointLocations.map((loc) => {
          const isSelected = loc.id === selectedLocationId;
          const isHovered = loc.id === hoveredFeatureId;
          const isRecallTarget =
            loc.id === recallTargetId || loc.id === activeTourStopId;
          const isLocked = Boolean(lockedLocationIds?.has(loc.id));
          const quizState =
            quizHighlight?.correctLocationId === loc.id
              ? 'correct'
              : quizHighlight?.wrongLocationId === loc.id
                ? 'wrong'
                : null;
          const isCorrect = quizState === 'correct';
          const isDimmed = isTapMapMode ? false : shouldDimFeature(loc.id, isCorrect);
          const palette = getSemanticFeaturePalette(loc);
          const rankNumber = spatialRanks.get(loc.id);
          const nearestDeg = pointNearestDistMap.get(loc.id) ?? Infinity;
          const isTightCluster = nearestDeg < 1.2;

          const icon = createAtlasPinIcon({
            subCategory: loc.sub_category,
            color: palette.badgeColor,
            isPass: isPassFeature(loc),
            isPeakOrGlacier: isPeakOrGlacierFeature(loc),
            isPeakOnly: isPeakOnlyFeature(loc),
            isPyqHotspot: loc.pyq_years.length > 0,
            isSelected,
            isRecallTarget,
            isLocked,
            isCurrentAffairs: loc.subject_pillar === 'current_affairs',
            rankNumber,
            quizState,
            compactCluster: isTightCluster,
            isTapMapNeutral: isTapMapMode,
          });

          const zIndexOffset = isRecallTarget
            ? 800
            : isHovered
              ? 700
              : isSelected
                ? 500
                : quizState
                  ? 450
                  : 240;

          const markerOpacity = isTapMapMode
            ? 1
            : isDimmed
              ? isRecallActive
                ? isTightCluster
                  ? 0.65
                  : 0.28
                : 0.28
              : isLocked && !isSelected && !isHovered && !isRecallTarget
                ? 0.84
                : 1;

          return (
            <Marker
              key={`${loc.id}:${rankNumber ?? 'none'}:${isSelected ? 's' : 'n'}:${isRecallTarget ? 'r' : 'x'}:${quizState ?? 'q'}:${isLocked ? 'l' : 'u'}:${isTightCluster ? 'c' : 'w'}:${isTapMapMode ? 't' : 'm'}`}
              position={[loc.lat, loc.lng]}
              icon={icon}
              opacity={markerOpacity}
              zIndexOffset={zIndexOffset}
              eventHandlers={{
                click: () => {
                  setHoverTooltip(null);
                  onSelectLocation(loc);
                },
                mouseover: () => {
                  openFeatureHover(loc, [loc.lat, loc.lng], rankNumber);
                },
                mouseout: () => closeFeatureHover(loc.id),
              }}
            />
          );
        })}
      </MapContainer>

      {/* ================================================================== */}
      {/* Dynamic Edge-Aware Hover Tooltip Layer (z-[23] > Top HUD z-[22],   */}
      {/* strictly below Inspector Drawer z-[25], Navbar z-40 & Modals z-50) */}
      {/* ================================================================== */}
      {!suppressTooltips && (
        <EdgeAwareHoverTooltipOverlay tooltip={hoverTooltip} isHi={isHi} />
      )}

      {/* ================================================================== */}
      {/* Bottom-Left Compact Semantic Legend Pill (Hidden during Recall)    */}
      {/* ================================================================== */}
      {!hasBottomRecallBar && (
        <div className="pointer-events-none absolute bottom-4 left-3 z-[18] hidden max-w-[calc(100%-100px)] flex-wrap items-center gap-2.5 rounded-xl border border-[#DED5C3]/95 bg-[#FBF8F1]/92 px-3 py-1.5 font-mono text-[10px] text-[#5C564C] shadow-sm backdrop-blur-md dark:border-[#2E2A24] dark:bg-[#1D1B18]/92 dark:text-[#A39B8E] sm:inline-flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#D97706] ring-2 ring-[#D97706]/30" />
            PYQ
          </span>
          {hasHimalayan && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.himalayanRiver }}
              />
              {isHi ? 'हिमालयी' : 'Himalayan'}
            </span>
          )}
          {hasPeninsular && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.peninsularRiver }}
              />
              {isHi ? 'प्रायद्वीपीय' : 'Peninsular'}
            </span>
          )}
          {hasWaterway && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.portNavy }}
              />
              {isHi ? 'राष्ट्रीय जलमार्ग' : 'Waterways'}
            </span>
          )}
          {hasWarmCurrent && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.warmCurrentCrimson }}
              />
              {isHi ? 'उष्ण धारा' : 'Warm Current'}
            </span>
          )}
          {hasColdCurrent && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.coldCurrentCerulean }}
              />
              {isHi ? 'शीत धारा' : 'Cold Current'}
            </span>
          )}
          {ridgeFeatures.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1 w-3.5 rounded-full"
                style={{ backgroundColor: SEMANTIC_COLORS.mountainRidge }}
              />
              {isHi ? 'पर्वत श्रेणी' : 'Ranges'}
            </span>
          )}
          {polygonFeatures.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-3.5 rounded-[3px] border border-dashed"
                style={{
                  borderColor: SEMANTIC_COLORS.plateauOlive,
                  backgroundColor: 'rgba(161, 98, 7, 0.2)',
                }}
              />
              {isHi ? 'पठार' : 'Plateaus'}
            </span>
          )}
          {hasPassOrPeak && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{ backgroundColor: SEMANTIC_COLORS.passPeakIndigo }}
              />
              {isHi ? 'दर्रे व शिखर' : 'Passes & Peaks'}
            </span>
          )}
          {spatialOrder !== 'off' && (
            <span className="inline-flex items-center gap-1 rounded bg-[#14532D] px-1.5 py-0.5 font-bold text-[#FBF8F1] dark:bg-[#34A876] dark:text-[#141311]">
              {spatialOrder === 'ns' ? '1→N: N→S' : '1→N: W→E'}
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-semibold text-[#1A1815] dark:text-[#F3EFE6]">
            <Globe className="h-3 w-3 opacity-70" />
            {locations.length} {isHi ? 'स्थान' : 'visible'}
          </span>
        </div>
      )}
    </div>
  );
}
