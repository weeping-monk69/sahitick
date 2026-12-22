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
  isMountainRidgeFeature,
  isPassFeature,
  isPeakOrGlacierFeature,
  isPolygonFeature,
  isRiverFeature,
  SEMANTIC_COLORS,
} from '@/lib/atlasPalette';
import {
  computeLineLabelPlacement,
  computePolygonLabelCenter,
  extractOuterIndiaBoundaryLines,
  smoothGeoJsonToLatLngs,
  type IndiaStatesFeatureCollection,
  type LatLngTuple,
} from '@/lib/geoSmoothing';
import {
  computeSpatialOrderRanks,
  getLocationTooltipHook,
  REGION_VIEWPORTS,
} from '@/lib/mappingData';
import {
  type MapLocationWithQuestions,
  type MapRegion,
  type MapSubCategory,
  type SpatialOrderMode,
} from '@/types/mapping';

export type BasemapStyle = 'relief' | 'topo' | 'satellite';

export const BASEMAP_CONFIG = {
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

export interface MapFocusTarget {
  lat: number;
  lng: number;
  zoom: number;
  location?: MapLocationWithQuestions | null;
  seq?: number;
}

export interface InteractiveMapCanvasProps {
  region: MapRegion;
  filterKey?: string;
  locations: MapLocationWithQuestions[];
  selectedLocationId: string | null;
  focusTarget?: MapFocusTarget | null;
  mapStyle?: BasemapStyle;
  /** Toggle inline map labels on rivers, mountain ranges, plateaus & passes */
  showInlineLabels?: boolean;
  /** Toggle official Survey of India state & UT borders overlay */
  showStateBorders?: boolean;
  hideLabelsForQuiz?: boolean;
  /** Highlight a single feature in bright SahiTick Amber-Gold glow during Flashcard Recall */
  recallTargetId?: string | null;
  /** Reveal ONLY this feature's inline label after user clicks Reveal Answer in Recall mode */
  recallRevealedId?: string | null;
  /** Add extra bottom padding when floating Recall bar sits over the map */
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
          };
        }
        const polys = (feat.geometry.coordinates as number[][][][]).map((poly) =>
          poly.map((ring) => ring.map(([lng, lat]): LatLngTuple => [lat, lng]))
        );
        return {
          name: feat.properties.name,
          isMulti: true,
          positions: polys,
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
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>`;
    case 'mountains_passes':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`;
    case 'plateaus':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18 7 8h10l4 10H3z"/></svg>`;
    case 'lakes':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    case 'islands_channels':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="4"/><path d="M3 19c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/></svg>`;
    case 'straits_seas':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><line x1="12" y1="22" x2="12" y2="7.5"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>`;
    case 'world_physical':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>`;
    case 'tiger_reserves':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="7.5" cy="7.5" r="2.1"/><circle cx="12" cy="5.5" r="2.1"/><circle cx="16.5" cy="7.5" r="2.1"/><circle cx="19" cy="11.5" r="1.9"/><path d="M12 11c-3.2 0-5.8 2.4-5.8 5.2 0 1.8 1.4 3.3 3.3 3.3 1.1 0 1.8-.4 2.5-.4s1.4.4 2.5.4c1.9 0 3.3-1.5 3.3-3.3C17.8 13.4 15.2 11 12 11z"/></svg>`;
    case 'national_parks':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-5 7h3l-4 7h12l-4-7h3l-5-7z"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
    case 'ramsar_biosphere':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/></svg>`;
    case 'ivc_prehistoric':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8"/><path d="M9 3v3l-3 4.5a6 6 0 0 0 1.5 8.5h9a6 6 0 0 0 1.5-8.5L15 6V3"/><path d="M7 13h10"/></svg>`;
    case 'ashokan_buddhist_jain':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><line x1="12" y1="4" x2="12" y2="9.8"/><line x1="12" y1="14.2" x2="12" y2="20"/><line x1="4" y1="12" x2="9.8" y2="12"/><line x1="14.2" y1="12" x2="20" y2="12"/></svg>`;
    case 'temples_unesco':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3"/><path d="M9 8h6l-3-3-3 3z"/><path d="M7 12h10l-2-4H9l-2 4z"/><path d="M5 20h14v-8H5v8z"/><path d="M10 20v-4h4v4"/></svg>`;
    case 'ancient_ports':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M12 4l7 8h-7"/><path d="M4 17c1.5 2.5 4.5 3.5 8 3.5s6.5-1 8-3.5H4z"/></svg>`;
    case 'modern_history':
      return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4.5L16 13H5"/></svg>`;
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
  isPyqHotspot: boolean;
  isSelected: boolean;
  isRecallTarget: boolean;
  isLocked: boolean;
  isCurrentAffairs: boolean;
  rankNumber?: number;
  quizState: 'correct' | 'wrong' | null;
}): L.DivIcon {
  const {
    subCategory,
    color,
    isPass,
    isPeakOrGlacier,
    isPyqHotspot,
    isSelected,
    isRecallTarget,
    isLocked,
    isCurrentAffairs,
    rankNumber,
    quizState,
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

  const baseSize = isRecallTarget ? 34 : isSelected || quizState ? 31 : 26;
  const svg = getPinSvgGlyph(subCategory, isPass, isPeakOrGlacier);

  const pulseRing = isRecallTarget
    ? `<span class="atlas-recall-pulse"></span>
       <span class="atlas-recall-pulse atlas-recall-pulse-delayed"></span>`
    : isCurrentAffairs && !isLocked && !quizState
      ? `<span class="atlas-ca-pulse" style="border-color:${pinBg};"></span>
         <span class="atlas-ca-pulse atlas-ca-pulse-delayed" style="border-color:${pinBg};"></span>`
      : '';

  const selectedHalo =
    isSelected || quizState || isRecallTarget
      ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2.5px solid ${pinBg};opacity:0.62;pointer-events:none;"></span>`
      : '';

  const pyqDot =
    isPyqHotspot && !quizState && !isRecallTarget
      ? `<span title="UPSC PYQ" style="position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:9999px;background:#D97706;border:1.5px solid #FBF8F1;box-shadow:0 1px 4px rgba(180,83,9,0.7);"></span>`
      : '';

  const rankBadge =
    typeof rankNumber === 'number'
      ? `<span style="position:absolute;top:-8px;left:-8px;min-width:19px;height:19px;padding:0 4px;border-radius:9999px;background:#14532D;color:#FBF8F1;border:1.5px solid #FBF8F1;font-family:ui-monospace,SFMono-Regular,monospace;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(20,83,45,0.45);line-height:1;">${rankNumber}</span>`
      : '';

  const borderRadius = isPass ? '8px' : '9999px';

  const html = `
    <div class="atlas-pin-wrap" style="position:relative;width:${baseSize}px;height:${baseSize}px;display:flex;align-items:center;justify-content:center;">
      ${pulseRing}
      ${selectedHalo}
      <div class="atlas-pin-body" style="position:relative;width:${baseSize}px;height:${baseSize}px;border-radius:${borderRadius};background:${pinBg};color:#FBF8F1;border:2px solid ${
        isSelected || isRecallTarget ? '#FBF8F1' : 'rgba(251,248,241,0.92)'
      };box-shadow:0 3px 10px rgba(26,24,21,0.34), inset 0 1px 1px rgba(255,255,255,0.28);display:flex;align-items:center;justify-content:center;">
        ${svg}
      </div>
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

  useMapEvents({
    zoomend: () => {
      setViewState((prev) => ({ zoom: map.getZoom(), rev: prev.rev + 1 }));
    },
    moveend: () => {
      setViewState((prev) => ({ zoom: map.getZoom(), rev: prev.rev + 1 }));
    },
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
    const isZoomedIn = zoom >= 5.75;

    // Prioritize: hovered/selected > tier 1 > plateau/river/ridge > tier 2
    const prioritized = [...candidates]
      .filter((c) => {
        if (c.id === hoveredFeatureId || c.id === selectedLocationId) return true;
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

    // Lightweight screen-space bounding-box collision check
    const occupied: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const accepted: InlineLabelCandidate[] = [];

    for (const item of prioritized) {
      const pt = map.latLngToContainerPoint(item.position);
      const isFocused =
        item.id === hoveredFeatureId || item.id === selectedLocationId;
      const charPx = item.kind === 'plateau' ? 6.6 : 6.2;
      const w = Math.max(46, item.text.length * charPx + 10);
      const h = item.kind === 'point' ? 18 : 16;
      const rad = (Math.abs(item.angleDeg) * Math.PI) / 180;
      const effW = w * Math.cos(rad) + h * Math.sin(rad);
      const effH = h * Math.cos(rad) + w * Math.sin(rad) * 0.45;

      // Offset point labels cleanly below the circular marker icon & pulse ring
      const centerY = item.kind === 'point' ? pt.y + 30 : pt.y;
      const box = {
        x1: pt.x - effW / 2 - 4,
        y1: centerY - effH / 2 - 3,
        x2: pt.x + effW / 2 + 4,
        y2: centerY + effH / 2 + 3,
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
  filterKey,
  locations,
  focusTarget,
  mapStyle,
  hasBottomRecallBar,
  hasRightInspector,
}: {
  region: MapRegion;
  filterKey: string;
  locations: MapLocationWithQuestions[];
  focusTarget?: MapFocusTarget | null;
  mapStyle: BasemapStyle;
  hasBottomRecallBar?: boolean;
  hasRightInspector?: boolean;
}) {
  const map = useMap();
  const hasMountedRef = useRef(false);
  const locationsRef = useRef(locations);
  locationsRef.current = locations;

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
      recenterViewport(false);
    });
    const timerId = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
      if (!focusTarget) {
        const activeLocs = locationsRef.current;
        const bounds = computeLocationsBounds(activeLocs);
        if (bounds && activeLocs.length >= 2 && region === 'india') {
          map.fitBounds(bounds, {
            paddingTopLeft: [44, 72],
            paddingBottomRight: [44, 44],
            maxZoom: 5,
            animate: false,
          });
        } else {
          recenterViewport(false);
        }
      }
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
    if (focusTarget) return;

    map.invalidateSize({ animate: false });
    const bounds = computeLocationsBounds(locations);
    const padBottom = hasBottomRecallBar ? 190 : 48;
    const padRight =
      hasRightInspector && typeof window !== 'undefined' && window.innerWidth >= 1024
        ? 410
        : 48;

    if (bounds && locations.length >= 2) {
      map.fitBounds(bounds, {
        paddingTopLeft: [48, 76],
        paddingBottomRight: [padRight, padBottom],
        maxZoom: region === 'world' ? 5 : 6,
        animate: true,
        duration: 0.6,
      });
    } else if (locations.length === 1) {
      const only = locations[0];
      const pathBounds = computeSingleLocationBounds(only);
      if (pathBounds) {
        map.fitBounds(pathBounds, {
          paddingTopLeft: [56, 80],
          paddingBottomRight: [padRight, padBottom],
          maxZoom: 7,
          animate: true,
          duration: 0.6,
        });
      } else {
        const styleMaxZoom = BASEMAP_CONFIG[mapStyle].maxZoom;
        map.flyTo(
          [only.lat, only.lng],
          Math.min(Math.max(only.zoom_level, 6), styleMaxZoom),
          { duration: 0.6 }
        );
      }
    } else {
      const vp = REGION_VIEWPORTS[region];
      map.flyTo(vp.center, getInitialZoom(region), { duration: 0.6 });
    }
    // Deliberately triggered on region/filterKey changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, region, filterKey]);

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

    const loc = focusTarget.location;
    if (loc?.geojson_path) {
      const pathBounds = computeSingleLocationBounds(loc);
      if (pathBounds) {
        map.fitBounds(pathBounds, {
          paddingTopLeft: [56, 80],
          paddingBottomRight: [padRight, padBottom],
          maxZoom: Math.min(7, styleMaxZoom),
          animate: true,
          duration: 0.68,
        });
        return;
      }
    }

    const targetZoom = Math.min(focusTarget.zoom, styleMaxZoom);
    const latOffset = hasBottomRecallBar ? -1.15 : 0;
    map.flyTo([focusTarget.lat + latOffset, focusTarget.lng], targetZoom, {
      duration: 0.68,
      easeLinearity: 0.25,
    });
  }, [map, focusTarget, mapStyle, hasBottomRecallBar, hasRightInspector]);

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
      map.fitBounds(bounds, {
        paddingTopLeft: [48, 76],
        paddingBottomRight: [48, 48],
        maxZoom: region === 'world' ? 4 : 5.5,
        animate: true,
        duration: 0.6,
      });
    } else {
      const vp = REGION_VIEWPORTS[region];
      map.flyTo(vp.center, getInitialZoom(region), { duration: 0.6 });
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
// Main Atlas Map Canvas
// ============================================================================

export default function InteractiveMapCanvas({
  region,
  filterKey,
  locations,
  selectedLocationId,
  focusTarget,
  mapStyle = 'relief',
  showInlineLabels = true,
  showStateBorders = true,
  hideLabelsForQuiz = false,
  recallTargetId = null,
  recallRevealedId = null,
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

  // Load Official Survey of India States & UTs overlay once when viewing India
  useEffect(() => {
    if (region !== 'india' || !showStateBorders || indiaStatesData) return;
    let active = true;
    void loadIndiaStatesOverlay().then((data) => {
      if (active && data) setIndiaStatesData(data);
    });
    return () => {
      active = false;
    };
  }, [region, showStateBorders, indiaStatesData]);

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
    if (mapStyle === 'relief') {
      return {
        key: 'esri-relief',
        url: BASEMAP_CONFIG.relief.url,
        attribution: BASEMAP_CONFIG.relief.attribution,
        maxNativeZoom: BASEMAP_CONFIG.relief.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.relief.maxZoom,
      };
    }
    if (mapStyle === 'satellite') {
      return {
        key: 'esri-satellite',
        url: BASEMAP_CONFIG.satellite.url,
        attribution: BASEMAP_CONFIG.satellite.attribution,
        maxNativeZoom: BASEMAP_CONFIG.satellite.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.satellite.maxZoom,
      };
    }
    if (useTopoOsmFallback) {
      return {
        key: 'osm-topo-fallback',
        url: BASEMAP_CONFIG.topo.fallbackUrl,
        attribution: BASEMAP_CONFIG.topo.fallbackAttribution,
        maxNativeZoom: BASEMAP_CONFIG.topo.maxNativeZoom,
        maxZoom: BASEMAP_CONFIG.topo.maxZoom,
      };
    }
    return {
      key: 'esri-topo',
      url: BASEMAP_CONFIG.topo.url,
      attribution: BASEMAP_CONFIG.topo.attribution,
      maxNativeZoom: BASEMAP_CONFIG.topo.maxNativeZoom,
      maxZoom: BASEMAP_CONFIG.topo.maxZoom,
    };
  }, [mapStyle, useTopoOsmFallback]);

  const initialCenter = REGION_VIEWPORTS[region].center;
  const initialZoom = useMemo(() => getInitialZoom(region), [region]);
  const resolvedFilterKey = filterKey ?? `${region}:${locations.length}`;

  const isRecallActive = Boolean(recallTargetId);
  const suppressTooltips = hideLabelsForQuiz || isRecallActive;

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
  } = useMemo(() => {
    const rivers: Array<{
      loc: MapLocationWithQuestions;
      positions: LatLngTuple[] | LatLngTuple[][];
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

    for (const loc of locations) {
      const palette = getSemanticFeaturePalette(loc);
      if (palette.isHimalayanRiver) himalayan = true;
      if (palette.isPeninsularRiver) peninsular = true;
      if (palette.isPass || palette.isPeakOrGlacier) passOrPeak = true;

      const smoothed = smoothGeoJsonToLatLngs(loc.geojson_path, 2);
      const shortText = deriveShortLabel(loc, isHi);
      const defaultTier: 1 | 2 =
        loc.metadata?.label_tier ??
        (isRiverFeature(loc) || isPolygonFeature(loc) || isMountainRidgeFeature(loc)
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
      } else if (smoothed && smoothed.kind === 'line' && isRiverFeature(loc)) {
        rivers.push({
          loc,
          positions: smoothed.positions,
          endpoints: getPathEndpoints(loc.geojson_path),
          palette,
        });
        const placement = computeLineLabelPlacement(smoothed.primaryLine);
        const anchorPos = placement?.position ?? [loc.lat, loc.lng];
        vecAnchors.push({ loc, position: anchorPos, color: palette.badgeColor });
        labels.push({
          id: loc.id,
          loc,
          position: anchorPos,
          angleDeg: placement?.angleDeg ?? 0,
          text: shortText,
          kind: 'river',
          color: palette.stroke,
          tier: defaultTier,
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
    };
  }, [locations, isHi]);

  const isHoverIsolateActive = !isRecallActive && Boolean(hoveredFeatureId);
  const hasAnySelection = Boolean(selectedLocationId);

  const shouldDimFeature = (locId: string, isCorrect: boolean): boolean => {
    if (isRecallActive) {
      return locId !== recallTargetId;
    }
    if (isHoverIsolateActive) {
      return locId !== hoveredFeatureId;
    }
    if (hasAnySelection) {
      return locId !== selectedLocationId && !isCorrect;
    }
    return false;
  };

  const isSatellite = mapStyle === 'satellite';
  const stateBorderColor = isSatellite ? '#FBF8F1' : '#3F3A34';
  const outerBorderColor = isSatellite ? '#FBF8F1' : '#26221D';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#D5E2E5] dark:bg-[#13181A]">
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
        .atlas-recall-pulse {
          position: absolute;
          inset: -4px;
          border-radius: 9999px;
          border: 2.5px solid #d97706;
          animation: atlas-radar-ring 1.75s cubic-bezier(0.16, 1, 0.3, 1)
            infinite;
          pointer-events: none;
        }
        .atlas-recall-pulse-delayed {
          animation-delay: 0.85s;
        }
        .leaflet-container {
          z-index: 10 !important;
          font-family: var(--font-geist-sans), system-ui, sans-serif;
          background: #d5e2e5;
        }
        .dark .leaflet-container {
          background: #13181a;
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
        zoomSnap={0.25}
        zoomDelta={0.5}
        wheelPxPerZoomLevel={90}
        inertiaDeceleration={2400}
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

        {/* PANE 380: Official Survey of India States & UTs Borders */}
        {region === 'india' && showStateBorders && indiaStatesData && (
          <Pane name="atlas-india-states" style={{ zIndex: 380 }}>
            {indiaStatesData.states.map((st) => {
              const isStateHovered =
                !hoveredFeatureId &&
                !suppressTooltips &&
                hoveredStateName === st.name;

              return (
                <Polygon
                  key={`ind-st-${st.name}`}
                  positions={st.positions}
                  interactive={!suppressTooltips}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: stateBorderColor,
                    weight: 0.9,
                    opacity: isSatellite ? 0.52 : 0.45,
                    fillColor: '#14532D',
                    fillOpacity: isStateHovered ? 0.055 : 0.001,
                  }}
                  eventHandlers={
                    !suppressTooltips
                      ? {
                          mouseover: () => setHoveredStateName(st.name),
                          mouseout: () =>
                            setHoveredStateName((prev) =>
                              prev === st.name ? null : prev
                            ),
                        }
                      : undefined
                  }
                >
                  {!suppressTooltips && !hoveredFeatureId && (
                    <Tooltip
                      sticky
                      interactive={false}
                      direction="top"
                      offset={[0, -6]}
                      opacity={0.92}
                      className="atlas-state-tooltip"
                    >
                      {st.name}
                    </Tooltip>
                  )}
                </Polygon>
              );
            })}
          </Pane>
        )}

        {/* PANE 382: Crisp Outer Survey of India External Boundary */}
        {region === 'india' && showStateBorders && indiaStatesData && (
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
                  weight: 1.5,
                  opacity: isSatellite ? 0.78 : 0.68,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            ))}
          </Pane>
        )}

        {/* PANE 390: Shaded Indian Plateaus / Regional Polygons (Below Rivers!) */}
        <Pane name="atlas-polygon-pane" style={{ zIndex: 390 }}>
          {polygonFeatures.map(({ loc, positions, palette }) => {
            const isSelected = loc.id === selectedLocationId;
            const isHovered = loc.id === hoveredFeatureId;
            const isRecallTarget = loc.id === recallTargetId;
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

        {/* PANE 405: Wide Invisible Clickable Hit-Targets for Flowing Rivers */}
        <Pane name="atlas-river-hit" style={{ zIndex: 405 }}>
          {riverFeatures.map(({ loc, positions, palette }) => (
            <Polyline
              key={`river-hit-${loc.id}`}
              positions={positions}
              smoothFactor={1.2}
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

        {/* PANE 410: Smooth Semantic Himalayan Cobalt vs Peninsular Teal Rivers */}
        <Pane name="atlas-river-visual" style={{ zIndex: 410 }}>
          {riverFeatures.map(({ loc, positions, palette }) => {
            const isSelected = loc.id === selectedLocationId;
            const isHovered = loc.id === hoveredFeatureId;
            const isRecallTarget = loc.id === recallTargetId;
            const isCorrect = quizHighlight?.correctLocationId === loc.id;
            const isDimmed = shouldDimFeature(loc.id, isCorrect);

            const baseColor = isRecallTarget
              ? SEMANTIC_COLORS.recallGold
              : isCorrect
                ? '#15803D'
                : palette.stroke;
            const glowColor = isRecallTarget
              ? SEMANTIC_COLORS.recallGoldGlow
              : isCorrect
                ? '#4ADE80'
                : palette.glow;
            const flowColor = isRecallTarget
              ? '#FEF3C7'
              : palette.isPeninsularRiver
                ? '#CCFBF1'
                : '#E0F2FE';

            const isTier2River = loc.metadata?.label_tier === 2;
            const baseWeight = isTier2River ? 2.4 : 3.2;
            const elevatedWeight = isRecallTarget
              ? 6
              : isSelected || isCorrect
                ? 5.2
                : isHovered
                  ? baseWeight + 2
                  : baseWeight;

            return (
              <React.Fragment key={`river-vis-${loc.id}`}>
                {/* Subtle luminous halo on hover / select / recall */}
                <Polyline
                  positions={positions}
                  interactive={false}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: glowColor,
                    weight: isRecallTarget
                      ? 14
                      : isSelected || isCorrect
                        ? 11
                        : isHovered
                          ? 10
                          : isTier2River
                            ? 4.5
                            : 6,
                    opacity: isDimmed
                      ? 0.08
                      : isRecallTarget
                        ? 0.62
                        : isSelected || isCorrect
                          ? 0.46
                          : isHovered
                            ? 0.5
                            : 0.2,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                />
                {/* Crisp Chaikin-smoothed river channel */}
                <Polyline
                  positions={positions}
                  interactive={false}
                  smoothFactor={1.2}
                  pathOptions={{
                    color: baseColor,
                    weight: elevatedWeight,
                    opacity: isDimmed ? 0.24 : 0.96,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                />
                {/* Smooth animated flow dashes */}
                {(isSelected || isHovered || isRecallTarget || !isDimmed) && (
                  <Polyline
                    positions={positions}
                    interactive={false}
                    smoothFactor={1.2}
                    pathOptions={{
                      color: flowColor,
                      weight:
                        isRecallTarget || isSelected || isCorrect
                          ? 2.4
                          : isHovered
                            ? 2
                            : 1.3,
                      opacity: isDimmed
                        ? 0.12
                        : isRecallTarget || isSelected
                          ? 0.94
                          : isHovered
                            ? 0.85
                            : 0.54,
                      dashArray: '8 14',
                      lineCap: 'round',
                      className:
                        isSelected || isHovered || isRecallTarget
                          ? 'atlas-river-flow-line-selected'
                          : 'atlas-river-flow-line',
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </Pane>

        {/* PANE 415: Mountain Ranges as Warm Burnt Terracotta Smooth Ridges */}
        <Pane name="atlas-ridge-pane" style={{ zIndex: 415 }}>
          {ridgeFeatures.map(({ loc, positions, palette }) => {
            const isSelected = loc.id === selectedLocationId;
            const isHovered = loc.id === hoveredFeatureId;
            const isRecallTarget = loc.id === recallTargetId;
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

        {/* PANE 450: Selected River Origin & Mouth Highlight Dots */}
        <Pane name="atlas-endpoints" style={{ zIndex: 450 }}>
          {riverFeatures.map(({ loc, endpoints }) => {
            if (!endpoints || loc.id !== selectedLocationId || isRecallActive) {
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

        {/* PANE 520: Smart Zoom-Aware, Collision-Checked, Recall-Safe Inline Labels */}
        <AtlasInlineLabels
          candidates={labelCandidates}
          enabled={showInlineLabels && !hideLabelsForQuiz}
          isRecallActive={isRecallActive || hideLabelsForQuiz}
          recallRevealedId={recallRevealedId}
          hoveredFeatureId={hoveredFeatureId}
          selectedLocationId={selectedLocationId}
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
        {pointLocations.map((loc) => {
          const isSelected = loc.id === selectedLocationId;
          const isHovered = loc.id === hoveredFeatureId;
          const isRecallTarget = loc.id === recallTargetId;
          const isLocked = Boolean(lockedLocationIds?.has(loc.id));
          const quizState =
            quizHighlight?.correctLocationId === loc.id
              ? 'correct'
              : quizHighlight?.wrongLocationId === loc.id
                ? 'wrong'
                : null;
          const isCorrect = quizState === 'correct';
          const isDimmed = shouldDimFeature(loc.id, isCorrect);
          const palette = getSemanticFeaturePalette(loc);
          const rankNumber = spatialRanks.get(loc.id);

          const icon = createAtlasPinIcon({
            subCategory: loc.sub_category,
            color: palette.badgeColor,
            isPass: isPassFeature(loc),
            isPeakOrGlacier: isPeakOrGlacierFeature(loc),
            isPyqHotspot: loc.pyq_years.length > 0,
            isSelected,
            isRecallTarget,
            isLocked,
            isCurrentAffairs: loc.subject_pillar === 'current_affairs',
            rankNumber,
            quizState,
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

          const markerOpacity = isDimmed
            ? isRecallActive
              ? 0.22
              : 0.25
            : isLocked && !isSelected && !isHovered && !isRecallTarget
              ? 0.84
              : 1;

          return (
            <Marker
              key={`${loc.id}:${rankNumber ?? 'none'}:${isSelected ? 's' : 'n'}:${isRecallTarget ? 'r' : 'x'}:${quizState ?? 'q'}:${isLocked ? 'l' : 'u'}`}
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
