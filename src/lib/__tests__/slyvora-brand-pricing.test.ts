import { describe, expect, it } from "vitest";
import { BRAND } from "@/config/brand";
import {
  PRICING_TIERS,
  buildModularCheckoutPreview,
  formatInr,
  getTierPriceDisplay,
} from "@/config/pricing";

describe("Slyvora Brand & INR Pricing Configuration", () => {
  it("exposes centralized Slyvora brand identity and preserved storage buckets", () => {
    expect(BRAND.name).toBe("Slyvora");
    expect(BRAND.tagline).toBe("Ideas, intelligently presented.");
    expect(BRAND.storage.exportsBucket).toBe("slideforge-exports");
    expect(BRAND.storage.assetsBucket).toBe("slideforge-assets");
  });

  it("formats Indian Rupee pricing tiers accurately for monthly and annual intervals", () => {
    expect(PRICING_TIERS.map((t) => t.id)).toEqual(["free", "student", "pro", "premium"]);
    expect(formatInr(0)).toBe("₹0");
    expect(formatInr(99)).toBe("₹99");
    expect(formatInr(299)).toBe("₹299");
    expect(formatInr(599)).toBe("₹599");
    expect(formatInr(2999)).toBe("₹2,999");
    expect(formatInr(5999)).toBe("₹5,999");

    const pro = PRICING_TIERS.find((t) => t.id === "pro")!;
    expect(getTierPriceDisplay(pro, "monthly").priceText).toBe("₹299");
    expect(getTierPriceDisplay(pro, "annual").priceText).toBe("₹2,999");
    expect(getTierPriceDisplay(pro, "annual").annualSavingsPct).toBeGreaterThan(10);
  });

  it("returns modular unconfigured preview checkout sessions without pretending charges are active", () => {
    const session = buildModularCheckoutPreview("student", "monthly");
    expect(session.ready).toBe(false);
    expect(session.amountInr).toBe(99);
    expect(session.message).toContain("₹99");
  });
});
