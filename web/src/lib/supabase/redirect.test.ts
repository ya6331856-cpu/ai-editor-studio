import { describe, expect, it } from "vitest";
import { getSafeInternalPath } from "./redirect";

describe("getSafeInternalPath", () => {
  it("accepts an internal path", () => {
    expect(getSafeInternalPath("/auth/reset-password")).toBe("/auth/reset-password");
  });

  it("rejects external and malformed redirect targets", () => {
    expect(getSafeInternalPath("https://example.com")).toBe("/");
    expect(getSafeInternalPath("//example.com")).toBe("/");
    expect(getSafeInternalPath("/\\\\example.com")).toBe("/");
    expect(getSafeInternalPath(null)).toBe("/");
  });
});
