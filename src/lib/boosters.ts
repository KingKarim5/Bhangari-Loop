import { MATERIALS, type MaterialId } from "./materials";
import { round1 } from "./pricing";
import type { ListingItem } from "./types";

/**
 * Money maths for the AI's "earn more" tips. The AI only suggests the action;
 * every taka figure here comes from the rate board.
 */
export interface BoosterTip {
  from: MaterialId;
  to: MaterialId | null;
  en: string;
  bn: string;
}

export interface PricedBooster extends BoosterTip {
  /** Extra taka per kg the step can earn (rate-board difference). */
  perKg: number;
  /** Upper bound on extra taka for the listed amount ("up to"). */
  upTo: number;
}

const mid = (m: MaterialId) => (MATERIALS[m].ratePerKg[0] + MATERIALS[m].ratePerKg[1]) / 2;

/**
 * - Sorting into a better material (to ≠ null): mid(to) − mid(from) per kg.
 * - Same material, better condition (to = null): top of the range vs the middle.
 * The "up to" assumes all of the listed amount qualifies, at its midpoint weight.
 */
export function priceBoosters(tips: BoosterTip[], items: ListingItem[]): PricedBooster[] {
  const kgByMaterial = new Map<MaterialId, number>();
  for (const i of items) kgByMaterial.set(i.material, (kgByMaterial.get(i.material) ?? 0) + (i.kgMin + i.kgMax) / 2);
  const out: PricedBooster[] = [];
  for (const tip of tips) {
    const kg = kgByMaterial.get(tip.from);
    if (!kg) continue;
    const perKg = tip.to ? mid(tip.to) - mid(tip.from) : MATERIALS[tip.from].ratePerKg[1] - mid(tip.from);
    if (perKg <= 0) continue;
    out.push({ ...tip, perKg: round1(perKg), upTo: Math.round(kg * perKg) });
  }
  return out;
}

/** Merge newly described items into an existing list (same material → ranges add up). */
export function mergeItems(existing: ListingItem[], incoming: ListingItem[]): ListingItem[] {
  const out = existing.map((i) => ({ ...i }));
  for (const inc of incoming) {
    const match = out.find((i) => i.material === inc.material);
    if (match) {
      match.kgMin = round1(match.kgMin + inc.kgMin);
      match.kgMax = round1(match.kgMax + inc.kgMax);
      if (inc.confidence === "low") match.confidence = "low";
    } else {
      out.push({ ...inc });
    }
  }
  return out;
}
