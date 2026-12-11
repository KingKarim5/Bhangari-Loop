import { describe, expect, it } from "vitest";
import { mergeItems, priceBoosters } from "@/lib/boosters";
import { MATERIALS } from "@/lib/materials";
import type { ListingItem } from "@/lib/types";

const item = (material: ListingItem["material"], kgMin: number, kgMax: number): ListingItem => ({ id: material, material, kgMin, kgMax });

describe("price boosters", () => {
  it("prices sorting into a better material from the rate board", () => {
    const [b] = priceBoosters([{ from: "mixed_paper", to: "newspaper", en: "", bn: "" }], [item("mixed_paper", 4, 6)]);
    const mid = (m: keyof typeof MATERIALS) => (MATERIALS[m].ratePerKg[0] + MATERIALS[m].ratePerKg[1]) / 2;
    expect(b.perKg).toBeCloseTo(mid("newspaper") - mid("mixed_paper"), 1);
    expect(b.upTo).toBe(Math.round(5 * (mid("newspaper") - mid("mixed_paper"))));
  });

  it("prices a condition tip as top of range vs middle", () => {
    const [b] = priceBoosters([{ from: "cardboard", to: null, en: "", bn: "" }], [item("cardboard", 2, 2)]);
    const [lo, hi] = MATERIALS.cardboard.ratePerKg;
    expect(b.perKg).toBe(hi - (lo + hi) / 2);
  });

  it("drops tips for unlisted items or that would earn less", () => {
    const out = priceBoosters(
      [
        { from: "iron", to: null, en: "", bn: "" },
        { from: "newspaper", to: "glass", en: "", bn: "" },
      ],
      [item("newspaper", 1, 2)],
    );
    expect(out).toHaveLength(0);
  });
});

describe("mergeItems", () => {
  it("adds ranges for the same material and appends new ones", () => {
    const merged = mergeItems([item("newspaper", 2, 3)], [item("newspaper", 1, 1.5), item("iron", 1, 2)]);
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({ kgMin: 3, kgMax: 4.5 });
    expect(merged[1].material).toBe("iron");
  });
});
