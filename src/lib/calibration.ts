import { MATERIAL_IDS, type MaterialId } from "./materials";
import type { PickupRequest } from "./types";
import { round1 } from "./pricing";

/**
 * The feedback loop: every completed pickup stores the AI's estimate next to the
 * weight the collector verified on the scale. From those pairs we learn a
 * correction factor per material and apply it to new AI estimates.
 *
 * factor = (sum of actual/estimate ratios + PRIOR_WEIGHT * 1) / (n + PRIOR_WEIGHT)
 *
 * The prior pulls the factor towards 1.0 until there is enough evidence, so one
 * odd pickup cannot swing future estimates.
 */
export const PRIOR_WEIGHT = 2;
const MIN_FACTOR = 0.4;
const MAX_FACTOR = 2.5;

export interface MaterialCalibration {
  material: MaterialId;
  factor: number;
  samples: number;
}

export type CalibrationTable = Partial<Record<MaterialId, MaterialCalibration>>;

/**
 * Completed pickups that carry both an AI photo estimate and a verified weight.
 * Spoken/typed amounts come from the household, not the model, so they are not
 * used to judge or calibrate the photo estimator.
 */
export function verifiedPairs(requests: PickupRequest[]): PickupRequest[] {
  return requests
    .filter(
      (r) =>
        r.status === "completed" &&
        r.estimate?.byModel === true &&
        r.estimate.source === "photo" &&
        r.verified &&
        r.verified.length > 0,
    )
    .sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0));
}

export function buildCalibration(requests: PickupRequest[]): CalibrationTable {
  const ratios: Partial<Record<MaterialId, number[]>> = {};
  for (const r of verifiedPairs(requests)) {
    const raw = r.estimate!.rawKgByMaterial;
    for (const line of r.verified!) {
      const est = raw[line.material];
      if (!est || est <= 0 || line.kg <= 0) continue;
      (ratios[line.material] ??= []).push(line.kg / est);
    }
  }
  const table: CalibrationTable = {};
  for (const m of MATERIAL_IDS) {
    const list = ratios[m];
    if (!list || list.length === 0) continue;
    const sum = list.reduce((s, x) => s + x, 0);
    const factor = clamp((sum + PRIOR_WEIGHT) / (list.length + PRIOR_WEIGHT), MIN_FACTOR, MAX_FACTOR);
    table[m] = { material: m, factor: Math.round(factor * 100) / 100, samples: list.length };
  }
  return table;
}

export function applyCalibration(
  material: MaterialId,
  kgMin: number,
  kgMax: number,
  table: CalibrationTable,
): { kgMin: number; kgMax: number; factor: number } {
  const factor = table[material]?.factor ?? 1;
  return { kgMin: round1(kgMin * factor), kgMax: round1(kgMax * factor), factor };
}

export interface AccuracyPoint {
  id: string;
  sample: boolean;
  estimateKg: number;
  actualKg: number;
  /** Absolute percentage error of the (calibrated) estimate vs the scale. */
  errorPct: number;
  /** Absolute percentage error the raw (uncalibrated) estimate would have had. */
  rawErrorPct: number;
}

export function accuracySeries(requests: PickupRequest[]): AccuracyPoint[] {
  return verifiedPairs(requests).map((r) => {
    const est = sum(Object.values(r.estimate!.kgByMaterial));
    const raw = sum(Object.values(r.estimate!.rawKgByMaterial));
    const actual = sum(r.verified!.map((l) => l.kg));
    return {
      id: r.id,
      sample: r.sample,
      estimateKg: round1(est),
      actualKg: round1(actual),
      errorPct: pctError(est, actual),
      rawErrorPct: pctError(raw, actual),
    };
  });
}

export function meanError(points: AccuracyPoint[], key: "errorPct" | "rawErrorPct" = "errorPct"): number {
  if (points.length === 0) return 0;
  return Math.round(points.reduce((s, p) => s + p[key], 0) / points.length);
}

function pctError(estimate: number, actual: number): number {
  if (actual <= 0) return 0;
  return Math.round((Math.abs(estimate - actual) / actual) * 100);
}

function sum(values: (number | undefined)[]): number {
  return values.reduce<number>((s, v) => s + (v ?? 0), 0);
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
