import { describe, expect, it } from "vitest";
import { accuracySeries, meanError } from "@/lib/calibration";
import { seedRequests } from "@/lib/seed";

describe("sample history", () => {
  it("replays calibration so later estimates beat the raw AI guess", () => {
    const series = accuracySeries(seedRequests());
    expect(series.length).toBe(8);
    // First pickup has nothing to learn from yet.
    expect(series[0].errorPct).toBe(series[0].rawErrorPct);
    const later = series.slice(3);
    expect(meanError(later)).toBeLessThan(meanError(later, "rawErrorPct"));
  });
});
