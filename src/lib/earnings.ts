/**
 * Collector earnings. A bhangariwala buys from households and sells to a scrap
 * shop, so what they keep is the difference:
 *
 *   paid to households  = verified kg x the rate on the receipt   (real, from weigh-ins)
 *   shop pays           = verified kg x the shop's rate            (estimate: sample shop rates)
 *   you keep            = shop pays - paid to households           (estimate)
 */
import { MATERIALS, type MaterialId } from "./materials";
import type { PickupRequest, VerifiedLine } from "./types";

export interface MaterialEarning {
  material: MaterialId;
  kg: number;
  paid: number;
  shop: number;
  keep: number;
}

export interface Earnings {
  stops: number;
  kg: number;
  paid: number;
  shop: number;
  keep: number;
  byMaterial: MaterialEarning[];
}

export interface DayEarnings extends Earnings {
  /** Local calendar day, yyyy-mm-dd. */
  day: string;
  /** True when every pickup that day is sample data. */
  sample: boolean;
  isToday: boolean;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Local calendar day for a timestamp, as yyyy-mm-dd. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function earningsFor(pickups: Pick<PickupRequest, "verified">[]): Earnings {
  const byMat = new Map<MaterialId, MaterialEarning>();
  let stops = 0;
  for (const p of pickups) {
    if (!p.verified?.length) continue;
    stops++;
    for (const line of p.verified as VerifiedLine[]) {
      const e = byMat.get(line.material) ?? { material: line.material, kg: 0, paid: 0, shop: 0, keep: 0 };
      e.kg += line.kg;
      e.paid += line.kg * line.ratePerKg;
      e.shop += line.kg * MATERIALS[line.material].shopRatePerKg;
      byMat.set(line.material, e);
    }
  }
  const byMaterial = [...byMat.values()]
    .map((e) => ({ ...e, kg: round1(e.kg), paid: Math.round(e.paid), shop: Math.round(e.shop), keep: Math.round(e.shop - e.paid) }))
    .sort((a, b) => b.keep - a.keep);
  const paid = byMaterial.reduce((s, e) => s + e.paid, 0);
  const shop = byMaterial.reduce((s, e) => s + e.shop, 0);
  return {
    stops,
    kg: round1(byMaterial.reduce((s, e) => s + e.kg, 0)),
    paid,
    shop,
    keep: shop - paid,
    byMaterial,
  };
}

/**
 * Today's earnings plus the collector's most recent working days (days with at
 * least one completed pickup), oldest first. Today is always included.
 */
export function workingDays(requests: PickupRequest[], collectorId: string, now: number, maxDays = 7): { today: DayEarnings; days: DayEarnings[] } {
  const mine = requests.filter((r) => r.status === "completed" && r.collectorId === collectorId && r.completedAt && r.verified?.length);
  const groups = new Map<string, PickupRequest[]>();
  for (const r of mine) {
    const k = dayKey(r.completedAt!);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const todayKey = dayKey(now);
  if (!groups.has(todayKey)) groups.set(todayKey, []);
  const days: DayEarnings[] = [...groups.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(-maxDays)
    .map(([day, list]) => ({
      ...earningsFor(list),
      day,
      sample: list.length > 0 && list.every((r) => r.sample),
      isToday: day === todayKey,
    }));
  return { today: days.find((d) => d.isToday)!, days };
}
