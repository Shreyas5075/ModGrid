import { describe, expect, it } from "vitest";
import { AI_SUPPORTED_PRODUCT_SLUGS } from "@/lib/ai-preview/service";
import { submitVerifiedReview, submitInstalledPhoto } from "@/lib/trust/store";

describe("Phase 5 & 6 trust content and AI preview rules", () => {
  it("caps AI preview strictly to 10 supported products", () => {
    expect(AI_SUPPORTED_PRODUCT_SLUGS.size).toBe(10);
  });

  it("rejects customer photo upload without explicit consent", () => {
    expect(() =>
      submitInstalledPhoto({
        productId: "prod-01",
        productSlug: "oem-style-boot-lip-spoiler-swift",
        vehicleLabel: "Swift 2024",
        storagePath: "/api/uploads/test.webp",
        caption: "test",
        uploaderEmail: "user@example.com",
        consent: false,
      }),
    ).toThrow(/consent/i);
  });

  it("rejects verified review without a matching delivered order", () => {
    expect(() =>
      submitVerifiedReview({
        productId: "prod-01",
        productSlug: "oem-style-boot-lip-spoiler-swift",
        orderNumber: "MG-2026-999999",
        email: "nonbuyer@example.com",
        authorName: "Non Buyer",
        rating: 5,
        title: "Fake review",
        body: "Should be blocked because there is no delivered order.",
      }),
    ).toThrow(/DELIVERED order/i);
  });
});
