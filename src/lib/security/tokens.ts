import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";

function hmacHex(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function createGuestOrderToken(orderNumber: string): { raw: string; hash: string } {
  const env = getServerEnv();
  const nonce = crypto.randomBytes(18).toString("base64url");
  const sig = hmacHex(`${orderNumber}:${nonce}`, env.GUEST_ORDER_TOKEN_SECRET).slice(0, 32);
  const raw = `${nonce}.${sig}`;
  return { raw, hash: sha256Hex(raw) };
}

export function verifyGuestOrderToken(orderNumber: string, rawToken: string, storedHash: string | null): boolean {
  if (!rawToken || !storedHash) return false;
  const parts = rawToken.split(".");
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const env = getServerEnv();
  const expectedSig = hmacHex(`${orderNumber}:${nonce}`, env.GUEST_ORDER_TOKEN_SECRET).slice(0, 32);
  if (!constantTimeEqual(sig, expectedSig)) return false;
  return constantTimeEqual(sha256Hex(rawToken), storedHash);
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
  secret: string;
}): boolean {
  const expected = hmacHex(
    `${params.razorpayOrderId}|${params.razorpayPaymentId}`,
    params.secret,
  );
  return constantTimeEqual(params.signature, expected);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  webhookSecret: string;
}): boolean {
  if (!params.signatureHeader || !params.webhookSecret) return false;
  const expected = hmacHex(params.rawBody, params.webhookSecret);
  return constantTimeEqual(params.signatureHeader, expected);
}

export const ADMIN_SESSION_COOKIE = "mg_admin_session";

export function createDemoAdminSession(email: string): string {
  const env = getServerEnv();
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12h
  const payload = Buffer.from(JSON.stringify({ email, role: "admin", exp })).toString("base64url");
  const sig = hmacHex(payload, env.GUEST_ORDER_TOKEN_SECRET);
  return `${payload}.${sig}`;
}

export function verifyDemoAdminSession(cookieValue: string | undefined): { email: string; role: "admin" } | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const env = getServerEnv();
  const expected = hmacHex(payload, env.GUEST_ORDER_TOKEN_SECRET);
  if (!constantTimeEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== "admin" || !parsed.email || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email, role: "admin" };
  } catch {
    return null;
  }
}
