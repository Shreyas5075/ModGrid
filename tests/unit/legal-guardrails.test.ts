import { describe, expect, it } from "vitest";
import {
  getVerifiedLegalStatus,
  validateProductPublishability,
} from "@/lib/legal/guardrails";
import { SEED_PRODUCTS } from "@/lib/seed/catalog-data";

describe("legal guardrails", () => {
  it("blocks sirens, red/blue strobes, sunfilm, bull bars, and fake plates", () => {
    const samples = [
      "Loud Police Siren Kit",
      "Red/Blue Flasher Strobe Bar",
      "Flame Kit Exhaust Tip",
      "Multi-tone Air Horn",
      "Fake Govt Sticker Emblem",
      "Dark Black Window Sunfilm 5%",
      "Heavy Duty Front Bull Bar",
    ];
    for (const title of samples) {
      const res = validateProductPublishability({
        title,
        isDeniedCategory: false,
        legalStatus: "road_legal",
        status: "published",
      });
      expect(res.allowed, `Expected "${title}" to be blocked`).toBe(false);
    }
  });

  it("blocks publishing without explicit legal_status", () => {
    const res = validateProductPublishability({
      title: "Custom Trunk Mat",
      isDeniedCategory: false,
      legalStatus: null,
      status: "published",
    });
    expect(res.allowed).toBe(false);
  });

  it("blocks publishing inside a denied category", () => {
    const res = validateProductPublishability({
      title: "Neutral Accessory",
      isDeniedCategory: true,
      legalStatus: "road_legal",
      status: "published",
    });
    expect(res.allowed).toBe(false);
  });

  it("never claims legal status unless admin verified timestamp is present", () => {
    expect(getVerifiedLegalStatus("road_legal", null)).toBe("pending_review");
    expect(getVerifiedLegalStatus("road_legal", "2026-12-01T00:00:00.000Z")).toBe(
      "road_legal",
    );
  });

  it("seed catalog contains 30 products and zero denied items", () => {
    expect(SEED_PRODUCTS.length).toBe(30);
    for (const p of SEED_PRODUCTS) {
      const res = validateProductPublishability({
        title: p.title,
        subtitle: p.subtitle,
        description: p.description,
        isDeniedCategory: p.category.is_denied_category,
        legalStatus: p.legal_status,
        status: p.status,
      });
      expect(res.allowed, `Seed product flagged: ${p.title} -> ${res.errors.join("; ")}`).toBe(
        true,
      );
      expect(p.hsn_code).toMatch(/^[0-9]{4,8}$/);
    }
  });
});
