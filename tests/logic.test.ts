import { describe, expect, it } from "vitest";
import { applyCalibration, accuracySeries, buildCalibration, meanError } from "@/lib/calibration";
import { planRoute, rankForCollector, scorePickup } from "@/lib/matching";
import { parseLocal } from "@/lib/parse-local";
import { estimateValue, rateIsFair, verifiedTotal } from "@/lib/pricing";
import { COLLECTORS, seedRequests } from "@/lib/seed";
import type { PickupRequest } from "@/lib/types";

const rafiq = COLLECTORS[0];

function req(partial: Partial<PickupRequest>): PickupRequest {
  return {
    id: "r1",
    householdId: "h_nusrat",
    area: "merul_badda",
    addressNote: "",
    day: "today",
    slot: "s17",
    items: [{ id: "i1", material: "newspaper", kgMin: 4, kgMax: 6 }],
    status: "open",
    createdAt: 0,
    sample: false,
    ...partial,
  };
}

describe("pricing", () => {
  it("prices a listing from the rate board range", () => {
    const v = estimateValue([{ id: "a", material: "newspaper", kgMin: 4, kgMax: 6 }]);
    expect(v.min).toBe(100); // 4 kg × ৳25
    expect(v.max).toBe(192); // 6 kg × ৳32
  });

  it("totals verified lines", () => {
    expect(verifiedTotal([{ material: "iron", kg: 2.5, ratePerKg: 48 }])).toEqual({ kg: 2.5, taka: 120 });
  });

  it("flags rates outside the published range", () => {
    expect(rateIsFair("newspaper", 28)).toBe(true);
    expect(rateIsFair("newspaper", 12)).toBe(false);
  });
});

describe("calibration loop", () => {
  const table = buildCalibration(seedRequests());

  it("learns that photos under-guess newspaper and over-guess cardboard", () => {
    expect(table.newspaper!.factor).toBeGreaterThan(1);
    expect(table.cardboard!.factor).toBeLessThan(1);
  });

  it("pulls factors towards 1 when there is little evidence", () => {
    const one = buildCalibration([
      req({
        status: "completed",
        estimate: { source: "photo", kgByMaterial: { iron: 1 }, rawKgByMaterial: { iron: 1 }, confidence: "low", byModel: true },
        verified: [{ material: "iron", kg: 3, ratePerKg: 48 }],
        completedAt: 1,
      }),
    ]);
    // ratio 3.0 with prior weight 2 → (3 + 2) / 3 ≈ 1.67, not 3.0
    expect(one.iron!.factor).toBeCloseTo(1.67, 2);
  });

  it("applies the factor to a new estimate", () => {
    const out = applyCalibration("cardboard", 4, 6, table);
    expect(out.kgMax).toBeLessThan(6);
  });

  it("ignores pickups without a model estimate", () => {
    const manual = req({
      status: "completed",
      estimate: { source: "manual", kgByMaterial: { iron: 1 }, rawKgByMaterial: { iron: 1 }, confidence: "low", byModel: false },
      verified: [{ material: "iron", kg: 5, ratePerKg: 48 }],
    });
    expect(buildCalibration([manual])).toEqual({});
    expect(accuracySeries([manual])).toHaveLength(0);
  });

  it("reports mean error", () => {
    const series = accuracySeries(seedRequests());
    expect(series.length).toBe(8);
    expect(meanError(series)).toBeGreaterThan(0);
  });
});

describe("matching", () => {
  it("gives a nearby, matching, in-window pickup a high score", () => {
    const near = scorePickup(req({}), rafiq);
    const far = scorePickup(req({ area: "niketan", slot: "s09", items: [{ id: "x", material: "glass", kgMin: 1, kgMax: 2 }] }), rafiq);
    expect(near.score).toBeGreaterThan(far.score);
    expect(near.reasons.find((r) => r.kind === "slot")).toMatchObject({ fits: true });
  });

  it("marks pickups in the same area and slot as a batch", () => {
    const ranked = rankForCollector([req({ id: "a" }), req({ id: "b" })], rafiq);
    expect(ranked[0].reasons.some((r) => r.kind === "batch")).toBe(true);
  });

  it("orders a route by time slot first", () => {
    const route = planRoute([req({ id: "late", slot: "s17" }), req({ id: "early", slot: "s15", area: "banasree" })], rafiq);
    expect(route.map((r) => r.id)).toEqual(["early", "late"]);
  });
});

describe("offline parser (fallback, not AI)", () => {
  it("reads a Bangla request with Bangla digits and a time", () => {
    const out = parseLocal("৫ কে জি পুরনো পেপার আর কিছু বোতল, কাল বিকালে নিতে পারবেন?");
    expect(out.items).toContainEqual({ material: "newspaper", kgMin: 5, kgMax: 5 });
    expect(out.items.find((i) => i.material === "pet_bottle")).toBeTruthy();
    expect(out.day).toBe("tomorrow");
    expect(out.slot).toBe("s15");
  });

  it("reads an English request", () => {
    const out = parseLocal("about 3 kg of cans and 10 kg cardboard boxes this evening");
    expect(out.items).toContainEqual({ material: "aluminium", kgMin: 3, kgMax: 3 });
    expect(out.items).toContainEqual({ material: "cardboard", kgMin: 10, kgMax: 10 });
    expect(out.slot).toBe("s17");
  });

  it("does not mistake glass bottles for plastic", () => {
    expect(parseLocal("2 kg glass bottles").items[0].material).toBe("glass");
  });
});
