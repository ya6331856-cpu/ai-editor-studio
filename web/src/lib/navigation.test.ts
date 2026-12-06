import { describe, expect, it } from "vitest";
import { formatCount, navigation } from "./navigation";

describe("FutureNet navigation", () => {
  it("exposes the core destinations without duplicate labels", () => {
    const labels = navigation.map((item) => item.label);
    expect(labels).toContain("Home");
    expect(labels).toContain("Explore");
    expect(labels).toContain("Messages");
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("formats engagement counts consistently", () => {
    expect(formatCount(850)).toBe("850");
    expect(formatCount(1_500)).toBe("1.5K");
    expect(formatCount(12_000)).toBe("12K");
    expect(formatCount(2_500_000)).toBe("2.5M");
  });
});
