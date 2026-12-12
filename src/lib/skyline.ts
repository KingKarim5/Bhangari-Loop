/**
 * "Scrap skyline": turns pickups into 3D towers for the collector's map.
 *
 * Each pickup becomes one tower on the map, stacked from its materials:
 * one coloured block per material, taller blocks for more kg.
 *
 * Privacy: a pickup is drawn at an approximate spot inside its neighbourhood
 * (a stable offset from the area centre), never at the household's address.
 * The exact address note is only shown in the list once a collector accepts.
 */
import { AREAS, type AreaId } from "./areas";
import { MATERIALS, type MaterialId } from "./materials";
import type { PickupRequest } from "./types";

/** Metres of tower height per kg of scrap. */
export const METRES_PER_KG = 38;
/** Minimum height of one material block, so small amounts stay visible. */
const MIN_BLOCK_M = 30;
/** Gap between stacked blocks, so the layers read as separate materials. */
const GAP_M = 8;
/** Half the width of a tower's footprint, in metres. */
const HALF_SIDE_M = 55;

const M_PER_DEG_LAT = 111_320;

type Position = [number, number];

export interface TowerProps {
  requestId: string;
  material: MaterialId;
  color: string;
  base: number;
  height: number;
  status: "open" | "accepted";
}

export interface TowerFeature {
  type: "Feature";
  properties: TowerProps;
  geometry: { type: "Polygon"; coordinates: Position[][] };
}

export interface SpotFeature {
  type: "Feature";
  properties: { requestId: string; status: "open" | "accepted" };
  geometry: { type: "Point"; coordinates: Position };
}

/** Small stable hash, so the same pickup always lands on the same spot. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Moves a point by metres east and north. */
function offset([lng, lat]: Position, eastM: number, northM: number): Position {
  const dLat = northM / M_PER_DEG_LAT;
  const dLng = eastM / (M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  return [lng + dLng, lat + dLat];
}

export function areaCentre(area: AreaId): Position {
  return [AREAS[area].lng, AREAS[area].lat];
}

/** Approximate spot for a pickup: 120–420 m from its area centre, at a stable angle. */
export function approxSpot(request: Pick<PickupRequest, "id" | "area">): Position {
  const h = hash(request.id);
  const angle = ((h % 3600) / 3600) * 2 * Math.PI;
  const radius = 120 + ((h >>> 12) % 300);
  return offset(areaCentre(request.area), Math.cos(angle) * radius, Math.sin(angle) * radius);
}

function square(centre: Position, half: number): Position[][] {
  const ring: Position[] = [
    offset(centre, -half, -half),
    offset(centre, half, -half),
    offset(centre, half, half),
    offset(centre, -half, half),
  ];
  ring.push(ring[0]);
  return [ring];
}

/** One block per material, stacked from the ground up. Largest amount at the bottom. */
export function towerFor(request: PickupRequest, status: "open" | "accepted"): TowerFeature[] {
  const centre = approxSpot(request);
  const byMaterial = new Map<MaterialId, number>();
  for (const item of request.items) {
    byMaterial.set(item.material, (byMaterial.get(item.material) ?? 0) + (item.kgMin + item.kgMax) / 2);
  }
  const blocks = [...byMaterial.entries()].sort((a, b) => b[1] - a[1]);
  const features: TowerFeature[] = [];
  let base = 0;
  blocks.forEach(([material, kg], i) => {
    const h = Math.max(MIN_BLOCK_M, kg * METRES_PER_KG);
    // Upper blocks are slightly narrower, so the stack reads as a pile.
    const half = HALF_SIDE_M * (1 - Math.min(i, 3) * 0.12);
    features.push({
      type: "Feature",
      properties: { requestId: request.id, material, color: MATERIALS[material].color, base, height: base + h, status },
      geometry: { type: "Polygon", coordinates: square(centre, half) },
    });
    base += h + GAP_M;
  });
  return features;
}

export interface Skyline {
  towers: { type: "FeatureCollection"; features: TowerFeature[] };
  spots: { type: "FeatureCollection"; features: SpotFeature[] };
  route: { type: "Feature"; properties: Record<string, never>; geometry: { type: "LineString"; coordinates: Position[] } } | null;
  centre: Position;
}

/** Builds everything the map draws: towers, ground spots and the route line. */
export function buildSkyline(open: PickupRequest[], route: PickupRequest[], base: AreaId): Skyline {
  const towers: TowerFeature[] = [];
  const spots: SpotFeature[] = [];
  for (const [list, status] of [
    [open, "open"],
    [route, "accepted"],
  ] as const) {
    for (const r of list) {
      if (r.items.length === 0) continue;
      towers.push(...towerFor(r, status));
      spots.push({ type: "Feature", properties: { requestId: r.id, status }, geometry: { type: "Point", coordinates: approxSpot(r) } });
    }
  }
  const home = areaCentre(base);
  const routeLine =
    route.length > 0
      ? {
          type: "Feature" as const,
          properties: {} as Record<string, never>,
          geometry: { type: "LineString" as const, coordinates: [home, ...route.map((r) => approxSpot(r))] },
        }
      : null;
  const all = [home, ...spots.map((s) => s.geometry.coordinates)];
  const centre: Position = [all.reduce((s, p) => s + p[0], 0) / all.length, all.reduce((s, p) => s + p[1], 0) / all.length];
  return { towers: { type: "FeatureCollection", features: towers }, spots: { type: "FeatureCollection", features: spots }, route: routeLine, centre };
}
