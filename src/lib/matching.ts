import { distanceKm } from "./areas";
import { MATERIALS, type MaterialId } from "./materials";
import { estimateValue, totalKg } from "./pricing";
import { SLOTS } from "./slots";
import type { Collector, PickupRequest, SlotId } from "./types";

/**
 * Explainable matching. Each pickup gets a score out of 100 from four parts,
 * and every part produces a plain-language reason the collector can read.
 * This is deliberately a transparent scoring rule, not a black box.
 */
export const WEIGHTS = { distance: 35, materials: 30, slot: 20, value: 15 } as const;

export type Reason =
  | { kind: "distance"; km: number }
  | { kind: "materials"; matched: MaterialId[]; share: number }
  | { kind: "slot"; slot: SlotId; fits: boolean }
  | { kind: "value"; takaMax: number; kgMid: number }
  | { kind: "batch"; count: number };

export interface ScoredPickup {
  request: PickupRequest;
  score: number;
  km: number;
  reasons: Reason[];
}

export function scorePickup(request: PickupRequest, collector: Collector): ScoredPickup {
  const km = distanceKm(collector.base, request.area);
  // 0 km → full marks, 5 km or more → zero.
  const distancePts = WEIGHTS.distance * Math.max(0, 1 - km / 5);

  const value = estimateValue(request.items);
  const totalMax = Math.max(1, value.max);
  const matched = new Set<MaterialId>();
  let matchedValue = 0;
  for (const item of request.items) {
    if (collector.buys.includes(item.material)) {
      matched.add(item.material);
      matchedValue += item.kgMax * MATERIALS[item.material].ratePerKg[1];
    }
  }
  const share = matchedValue / totalMax;
  const materialPts = WEIGHTS.materials * share;

  const fits = collector.slots.includes(request.slot);
  const slotPts = fits ? WEIGHTS.slot : 0;

  // A ৳400+ pile earns full value marks.
  const valuePts = WEIGHTS.value * Math.min(1, value.max / 400);

  const score = Math.round(distancePts + materialPts + slotPts + valuePts);
  const kg = totalKg(request.items);
  return {
    request,
    km,
    score,
    reasons: [
      { kind: "distance", km },
      { kind: "materials", matched: [...matched], share: Math.round(share * 100) },
      { kind: "slot", slot: request.slot, fits },
      { kind: "value", takaMax: value.max, kgMid: kg.mid },
    ],
  };
}

/** Rank open pickups for a collector and mark pickups that can be batched together. */
export function rankForCollector(requests: PickupRequest[], collector: Collector): ScoredPickup[] {
  const scored = requests.map((r) => scorePickup(r, collector));
  const groups = new Map<string, number>();
  for (const s of scored) {
    const key = batchKey(s.request);
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  for (const s of scored) {
    const count = groups.get(batchKey(s.request)) ?? 1;
    if (count > 1) s.reasons.push({ kind: "batch", count });
  }
  return scored.sort((a, b) => b.score - a.score);
}

export function batchKey(r: PickupRequest): string {
  return `${r.area}|${r.day}|${r.slot}`;
}

/** Best collectors for a new household request, for the "who might come" preview. */
export function suggestCollectors(
  request: PickupRequest,
  collectors: Collector[],
): (ScoredPickup & { collectorId: string })[] {
  return collectors
    .map((c) => ({ ...scorePickup(request, c), collectorId: c.id }))
    .sort((a, b) => b.score - a.score);
}

/**
 * Order accepted pickups into a walking route: group by day and slot, then
 * nearest-neighbour from the collector's base inside each slot.
 */
export function planRoute(accepted: PickupRequest[], collector: Collector): PickupRequest[] {
  const byTime = [...accepted].sort((a, b) => {
    if (a.day !== b.day) return a.day === "today" ? -1 : 1;
    return SLOTS[a.slot].start - SLOTS[b.slot].start;
  });
  const result: PickupRequest[] = [];
  let i = 0;
  let here = collector.base;
  while (i < byTime.length) {
    const key = `${byTime[i].day}|${byTime[i].slot}`;
    const group: PickupRequest[] = [];
    while (i < byTime.length && `${byTime[i].day}|${byTime[i].slot}` === key) group.push(byTime[i++]);
    while (group.length > 0) {
      let best = 0;
      for (let j = 1; j < group.length; j++) {
        if (distanceKm(here, group[j].area) < distanceKm(here, group[best].area)) best = j;
      }
      const [next] = group.splice(best, 1);
      result.push(next);
      here = next.area;
    }
  }
  return result;
}
