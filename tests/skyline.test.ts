import { describe, expect, it } from "vitest";
import { AREAS } from "@/lib/areas";
import { approxSpot, buildSkyline, METRES_PER_KG, towerFor } from "@/lib/skyline";
import type { PickupRequest } from "@/lib/types";

function req(id: string, items: Array<[PickupRequest["items"][number]["material"], number, number]>): PickupRequest {
  return {
    id,
    householdId: "h1",
    area: "merul_badda",
    addressNote: "",
    day: "today",
    slot: "s17",
    items: items.map(([material, kgMin, kgMax], i) => ({ id: `${id}-${i}`, material, kgMin, kgMax })),
    status: "open",
    createdAt: 0,
    sample: true,
  };
}

function metresBetween(a: [number, number], b: [number, number]) {
  const dy = (a[1] - b[1]) * 111_320;
  const dx = (a[0] - b[0]) * 111_320 * Math.cos((a[1] * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

describe("scrap skyline", () => {
  it("puts a pile near, but never exactly on, its area centre, and always on the same spot", () => {
    const r = req("abc", [["newspaper", 3, 5]]);
    const spot = approxSpot(r);
    const centre: [number, number] = [AREAS.merul_badda.lng, AREAS.merul_badda.lat];
    const d = metresBetween(spot, centre);
    expect(d).toBeGreaterThanOrEqual(115);
    expect(d).toBeLessThanOrEqual(425);
    expect(approxSpot(r)).toEqual(spot);
  });

  it("stacks one block per material, largest first, with height from kg", () => {
    const r = req("x", [
      ["pet_bottle", 1, 1],
      ["newspaper", 4, 6],
      ["newspaper", 1, 1],
    ]);
    const blocks = towerFor(r, "open");
    expect(blocks.map((b) => b.properties.material)).toEqual(["newspaper", "pet_bottle"]);
    expect(blocks[0].properties.base).toBe(0);
    expect(blocks[0].properties.height).toBeCloseTo(6 * METRES_PER_KG);
    expect(blocks[1].properties.base).toBeGreaterThan(blocks[0].properties.height);
  });

  it("draws a route from the collector's base through accepted stops in order", () => {
    const a = req("a", [["iron", 2, 3]]);
    const b = req("b", [["glass", 2, 3]]);
    const sky = buildSkyline([], [a, b], "rampura");
    expect(sky.route?.geometry.coordinates).toHaveLength(3);
    expect(sky.route?.geometry.coordinates[1]).toEqual(approxSpot(a));
    expect(sky.spots.features.every((f) => f.properties.status === "accepted")).toBe(true);
    expect(buildSkyline([a], [], "rampura").route).toBeNull();
  });
});
