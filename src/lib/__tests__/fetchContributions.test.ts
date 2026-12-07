import { describe, expect, it } from "vitest";
import { getPeriodRange } from "../fetchContributions";

describe("getPeriodRange", () => {
  it("returns the selected range and an equally-sized previous range", () => {
    const range = getPeriodRange("2026-03-11", "2026-03-21");
    expect(range.from).toBe("2026-03-11T00:00:00.000Z");
    expect(range.to).toBe("2026-03-21T00:00:00.000Z");
    expect(range.prevFrom).toBe("2026-03-01T00:00:00.000Z");
    expect(range.prevTo).toBe("2026-03-11T00:00:00.000Z");
    expect(range.periodDays).toBe(10);
  });
});
