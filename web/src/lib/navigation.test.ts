import { describe, expect, it } from "vitest";
import { formatCount, navigation } from "./navigation";

describe("FutureNet navigation", () => {
  it("uses the five approved primary destinations in order", () => {
    expect(navigation.map((item) => item.label)).toEqual([
      "Home",
      "Explore",
      "Create",
      "Messages",
      "Profile",
    ]);
    expect(new Set(navigation.map((item) => item.label)).size).toBe(5);
  });

  it("formats engagement counts consistently", () => {
    expect(formatCount(850)).toBe("850");
    expect(formatCount(1_500)).toBe("1.5K");
    expect(formatCount(12_000)).toBe("12K");
    expect(formatCount(2_500_000)).toBe("2.5M");
  });
});
