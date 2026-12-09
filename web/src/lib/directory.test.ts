import { describe, expect, it } from "vitest";
import { businesses, filterBusinesses, mayShareCustomerDetails } from "./directory";

describe("business directory filters", () => {
  it("returns every sample listing for the All category", () => {
    expect(filterBusinesses(businesses, "", "All")).toHaveLength(businesses.length);
  });

  it("filters by category", () => {
    const results = filterBusinesses(businesses, "", "Health");
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe("CityCare Health Centre");
  });

  it("searches services as well as business names", () => {
    const results = filterBusinesses(businesses, "fan installation", "All");
    expect(results.map((item) => item.id)).toEqual(["demo-electric"]);
  });

  it("does not share customer details just because a user browsed", () => {
    expect(mayShareCustomerDetails({
      customerStartedRequest: false,
      explicitConsent: false,
      selectedBusinessId: null,
    })).toBe(false);
  });

  it("requires a customer-initiated request and explicit consent", () => {
    expect(mayShareCustomerDetails({
      customerStartedRequest: true,
      explicitConsent: false,
      selectedBusinessId: "demo-electric",
    })).toBe(false);
    expect(mayShareCustomerDetails({
      customerStartedRequest: true,
      explicitConsent: true,
      selectedBusinessId: "demo-electric",
    })).toBe(true);
  });
});
