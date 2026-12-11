import type { Collector, Household, PickupRequest, VerifiedLine } from "./types";
import type { MaterialId } from "./materials";
import { buildCalibration } from "./calibration";
import { defaultRate, round1 } from "./pricing";

/**
 * SAMPLE DATA. Every record here is fictional and is flagged `sample: true`,
 * which the UI shows as a "Sample" badge. Pickups created while using the app
 * are flagged `sample: false` and shown as "Live".
 */

export const HOUSEHOLDS: Household[] = [
  { id: "h_nusrat", name: "Nusrat", area: "merul_badda" },
  { id: "h_tanvir", name: "Tanvir", area: "rampura" },
  { id: "h_shirin", name: "Shirin", area: "aftabnagar" },
  { id: "h_karim", name: "Karim", area: "banasree" },
  { id: "h_mitu", name: "Mitu", area: "uttar_badda" },
  { id: "h_salma", name: "Salma", area: "madhya_badda" },
];

export const COLLECTORS: Collector[] = [
  {
    id: "c_rafiq",
    name: "Rafiq",
    base: "merul_badda",
    buys: ["newspaper", "mixed_paper", "cardboard", "pet_bottle", "hard_plastic", "iron", "aluminium"],
    slots: ["s15", "s17"],
    rating: 4.8,
    phoneHint: "01X-XXXX-2741",
  },
  {
    id: "c_jamal",
    name: "Jamal",
    base: "rampura",
    buys: ["iron", "aluminium", "copper_brass", "ewaste"],
    slots: ["s09", "s11"],
    rating: 4.6,
    phoneHint: "01X-XXXX-5530",
  },
  {
    id: "c_shefali",
    name: "Shefali",
    base: "banasree",
    buys: ["pet_bottle", "hard_plastic", "glass", "cardboard"],
    slots: ["s11", "s15"],
    rating: 4.7,
    phoneHint: "01X-XXXX-8812",
  },
];

const BASE = Date.UTC(2026, 10, 20, 6, 0, 0); // 20 Nov 2026
const DAY = 86_400_000;

type Line = [MaterialId, number, number]; // material, AI raw estimate kg, verified kg

function completed(
  id: string,
  householdId: string,
  area: PickupRequest["area"],
  dayOffset: number,
  lines: Line[],
  collectorId = "c_rafiq",
): PickupRequest {
  const raw: Partial<Record<MaterialId, number>> = {};
  const verified: VerifiedLine[] = [];
  for (const [m, est, actual] of lines) {
    raw[m] = est;
    verified.push({ material: m, kg: actual, ratePerKg: defaultRate(m) });
  }
  return {
    id,
    householdId,
    area,
    addressNote: "",
    day: "today",
    slot: "s17",
    items: lines.map(([m, est], i) => ({ id: `${id}_${i}`, material: m, kgMin: round1(est * 0.8), kgMax: round1(est * 1.2) })),
    estimate: { source: "photo", kgByMaterial: { ...raw }, rawKgByMaterial: raw, confidence: "medium", byModel: true },
    status: "completed",
    collectorId,
    createdAt: BASE + dayOffset * DAY,
    acceptedAt: BASE + dayOffset * DAY + 3_600_000,
    completedAt: BASE + dayOffset * DAY + 7_200_000,
    verified,
    receiptConfirmed: true,
    sample: true,
  };
}

/**
 * Sample history. The pattern is deliberate and realistic: photo estimates tend
 * to UNDER-guess dense stacks of newspaper and OVER-guess bulky but light
 * cardboard. The calibration loop learns this from verified weights.
 */
const HISTORY: PickupRequest[] = [
  completed("s_h1", "h_tanvir", "rampura", 0, [["newspaper", 6, 7.4], ["cardboard", 4, 3.1]]),
  completed("s_h2", "h_shirin", "aftabnagar", 1, [["pet_bottle", 2, 2.2], ["newspaper", 4, 4.9]]),
  completed("s_h3", "h_karim", "banasree", 2, [["cardboard", 6, 4.4], ["iron", 3, 3.4]]),
  completed("s_h4", "h_mitu", "uttar_badda", 4, [["newspaper", 8, 9.3], ["mixed_paper", 3, 3.3]]),
  completed("s_h5", "h_salma", "madhya_badda", 5, [["cardboard", 5, 3.9], ["pet_bottle", 1.5, 1.4]]),
  completed("s_h6", "h_tanvir", "rampura", 7, [["newspaper", 5, 6.1], ["aluminium", 1, 0.8]]),
  completed("s_h7", "h_shirin", "aftabnagar", 9, [["cardboard", 7, 5.6], ["newspaper", 3, 3.5]]),
  completed("s_h8", "h_karim", "banasree", 11, [["hard_plastic", 4, 4.6], ["newspaper", 6, 7.2]]),
];

// Replay the calibration loop over the history in order, exactly as the live app
// does: each pickup's shown estimate is its raw AI guess corrected by what had been
// learned from the pickups weighed before it.
HISTORY.forEach((r, i) => {
  const table = buildCalibration(HISTORY.slice(0, i));
  const est = r.estimate!;
  for (const [m, kg] of Object.entries(est.rawKgByMaterial) as [MaterialId, number][]) {
    est.kgByMaterial[m] = round1(kg * (table[m]?.factor ?? 1));
  }
});

function open(
  id: string,
  householdId: string,
  area: PickupRequest["area"],
  day: PickupRequest["day"],
  slot: PickupRequest["slot"],
  items: [MaterialId, number, number][],
  addressNote: string,
): PickupRequest {
  return {
    id,
    householdId,
    area,
    addressNote,
    day,
    slot,
    items: items.map(([material, kgMin, kgMax], i) => ({ id: `${id}_${i}`, material, kgMin, kgMax })),
    status: "open",
    createdAt: BASE + 20 * DAY,
    sample: true,
  };
}

const OPEN: PickupRequest[] = [
  open("s_o1", "h_mitu", "uttar_badda", "today", "s17", [["newspaper", 6, 8], ["pet_bottle", 1, 2]], "Road 12, House 5"),
  open("s_o2", "h_salma", "madhya_badda", "today", "s17", [["cardboard", 4, 6], ["iron", 2, 3]], "Near the mosque gate"),
  open("s_o3", "h_tanvir", "rampura", "today", "s15", [["aluminium", 1, 2], ["copper_brass", 0.5, 1]], "TV Center road, 3rd floor"),
  open("s_o4", "h_karim", "banasree", "tomorrow", "s11", [["glass", 3, 5], ["pet_bottle", 2, 3]], "Block C, Lane 4"),
  open("s_o5", "h_shirin", "aftabnagar", "tomorrow", "s15", [["mixed_paper", 5, 7]], "Block E, opposite the school"),
  open("s_o6", "h_nusrat", "merul_badda", "today", "s17", [["newspaper", 3, 4]], "Kha-block lane, 2nd floor"),
];

export function seedRequests(): PickupRequest[] {
  return [...HISTORY, ...OPEN].map((r) => structuredClone(r));
}

export function householdById(id: string): Household {
  return HOUSEHOLDS.find((h) => h.id === id) ?? HOUSEHOLDS[0];
}

export function collectorById(id: string | undefined): Collector | undefined {
  return COLLECTORS.find((c) => c.id === id);
}
