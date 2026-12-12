import { describe, expect, it } from "vitest";
import { dayKey, earningsFor, workingDays } from "@/lib/earnings";
import { MATERIALS } from "@/lib/materials";
import type { PickupRequest } from "@/lib/types";

function done(id: string, completedAt: number, lines: [PickupRequest["items"][number]["material"], number, number][], sample = false, collectorId = "c1"): PickupRequest {
  return {
    id,
    householdId: "h1",
    area: "merul_badda",
    addressNote: "",
    day: "today",
    slot: "s17",
    items: [],
    status: "completed",
    collectorId,
    createdAt: completedAt,
    completedAt,
    verified: lines.map(([material, kg, ratePerKg]) => ({ material, kg, ratePerKg })),
    sample,
  };
}

describe("collector earnings", () => {
  it("keeps the difference between the shop rate and what the household was paid", () => {
    const e = earningsFor([done("a", 0, [["newspaper", 10, 28]])]);
    expect(e.paid).toBe(280);
    expect(e.shop).toBe(10 * MATERIALS.newspaper.shopRatePerKg);
    expect(e.keep).toBe(e.shop - e.paid);
    expect(e.stops).toBe(1);
  });

  it("every sample shop rate is above the top of the household rate", () => {
    for (const m of Object.values(MATERIALS)) expect(m.shopRatePerKg).toBeGreaterThan(m.ratePerKg[1]);
  });

  it("groups by day, always includes today, and keeps the last 7 working days", () => {
    const now = new Date(2026, 11, 12, 18).getTime();
    const day = (d: number) => new Date(2026, 11, d, 12).getTime();
    const reqs = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => done(`s${d}`, day(d), [["iron", 2, 47]], true));
    reqs.push(done("other", day(9), [["iron", 50, 47]], false, "c2"));
    const { today, days } = workingDays(reqs, "c1", now);
    expect(days).toHaveLength(7);
    expect(days.at(-1)!.isToday).toBe(true);
    expect(today.stops).toBe(0);
    expect(days[0].day).toBe(dayKey(day(4)));
    expect(days.find((d) => d.day === dayKey(day(9)))!.kg).toBe(2);
    expect(days[0].sample).toBe(true);
  });
});
