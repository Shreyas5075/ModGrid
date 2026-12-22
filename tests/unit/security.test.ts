import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import {
  createGuestOrderToken,
  verifyGuestOrderToken,
  verifyRazorpayWebhookSignature,
} from "@/lib/security/tokens";
import { detectImageMime } from "@/lib/security/upload";
import { InMemoryRateLimiter } from "@/lib/security/rate-limiter";

describe("security helpers", () => {
  it("verifies signed guest order tokens and rejects tampered ones", () => {
    const { raw, hash } = createGuestOrderToken("MG-2026-001001");
    expect(verifyGuestOrderToken("MG-2026-001001", raw, hash)).toBe(true);
    expect(verifyGuestOrderToken("MG-2026-001002", raw, hash)).toBe(false);
    expect(verifyGuestOrderToken("MG-2026-001001", `${raw}x`, hash)).toBe(false);
  });

  it("verifies Razorpay webhook HMAC-SHA256 signatures", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const secret = "test-webhook-secret";
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyRazorpayWebhookSignature({ rawBody: body, signatureHeader: sig, webhookSecret: secret })).toBe(true);
    expect(verifyRazorpayWebhookSignature({ rawBody: body, signatureHeader: "bad", webhookSecret: secret })).toBe(false);
  });

  it("detects valid image magic bytes and rejects SVG/script payloads", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const svg = Buffer.from("<svg onload=alert(1)></svg>");
    expect(detectImageMime(jpeg)).toBe("image/jpeg");
    expect(detectImageMime(png)).toBe("image/png");
    expect(detectImageMime(svg)).toBeNull();
  });

  it("enforces sliding window rate limits", async () => {
    const rl = new InMemoryRateLimiter();
    const key = `unit-test-${Date.now()}`;
    expect((await rl.check(key, 2, 10_000)).allowed).toBe(true);
    expect((await rl.check(key, 2, 10_000)).allowed).toBe(true);
    expect((await rl.check(key, 2, 10_000)).allowed).toBe(false);
  });
});
