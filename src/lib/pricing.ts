import { MATERIALS, type MaterialId } from "./materials";
import type { ListingItem, VerifiedLine } from "./types";

/** Price range in BDT for a listing, from the rate board (never from the AI). */
export function estimateValue(items: ListingItem[]): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const item of items) {
    const [lo, hi] = MATERIALS[item.material].ratePerKg;
    min += item.kgMin * lo;
    max += item.kgMax * hi;
  }
  return { min: Math.round(min), max: Math.round(max) };
}

export function totalKg(items: ListingItem[]): { min: number; max: number; mid: number } {
  const min = items.reduce((s, i) => s + i.kgMin, 0);
  const max = items.reduce((s, i) => s + i.kgMax, 0);
  return { min: round1(min), max: round1(max), mid: round1((min + max) / 2) };
}

/** The rate a collector offers by default: the middle of the board's range. */
export function defaultRate(material: MaterialId): number {
  const [lo, hi] = MATERIALS[material].ratePerKg;
  return Math.round((lo + hi) / 2);
}

export function verifiedTotal(lines: VerifiedLine[]): { kg: number; taka: number } {
  const kg = lines.reduce((s, l) => s + l.kg, 0);
  const taka = lines.reduce((s, l) => s + l.kg * l.ratePerKg, 0);
  return { kg: round1(kg), taka: Math.round(taka) };
}

/** True when the collector's rate is inside the published rate range. */
export function rateIsFair(material: MaterialId, rate: number): boolean {
  const [lo, hi] = MATERIALS[material].ratePerKg;
  return rate >= lo && rate <= hi;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatTaka(n: number, lang: "en" | "bn"): string {
  const s = Math.round(n).toLocaleString(lang === "bn" ? "bn-BD" : "en-IN");
  return `৳${s}`;
}

export function formatNum(n: number, lang: "en" | "bn", digits = 1): string {
  return n.toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: digits });
}
