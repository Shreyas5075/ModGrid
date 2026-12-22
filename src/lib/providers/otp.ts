import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { sha256Hex, constantTimeEqual } from "@/lib/security/tokens";

export interface OtpChallenge {
  challenge_id: string;
  phone: string;
  otp_hash: string;
  expires_at: number;
  attempts: number;
  verified: boolean;
}

const challenges = new Map<string, OtpChallenge>();

export interface OtpDispatchResult {
  challenge_id: string;
  provider: "stub" | "whatsapp";
  dev_hint_otp?: string;
}

/**
 * Stubbed WhatsApp/SMS OTP provider for COD confirmation.
 * Returns dev_hint_otp ONLY when ALLOW_TEST_OTP_IN_DEV=true AND not in Vercel production.
 */
export async function sendCodOtp(phone: string): Promise<OtpDispatchResult> {
  const env = getServerEnv();
  const isDevTest = env.ALLOW_TEST_OTP_IN_DEV === "true" && env.VERCEL_ENV !== "production";
  const otp = isDevTest ? "424242" : String(crypto.randomInt(100000, 999999));
  const challengeId = `otp_${crypto.randomBytes(10).toString("hex")}`;

  challenges.set(challengeId, {
    challenge_id: challengeId,
    phone,
    otp_hash: sha256Hex(`${challengeId}:${otp}:${env.GUEST_ORDER_TOKEN_SECRET}`),
    expires_at: Date.now() + 10 * 60 * 1000,
    attempts: 0,
    verified: false,
  });

  if (process.env.NODE_ENV !== "production" || isDevTest) {
    console.info(`[ModGrid OTP STUB] phone=${phone.slice(0, -4)}**** challenge=${challengeId}`);
  }

  return {
    challenge_id: challengeId,
    provider: "stub",
    ...(isDevTest ? { dev_hint_otp: otp } : {}),
  };
}

export function verifyCodOtp(challengeId: string, phone: string, otpCode: string): boolean {
  const env = getServerEnv();
  const entry = challenges.get(challengeId);
  if (!entry) return false;
  if (entry.verified || entry.expires_at < Date.now() || entry.attempts >= 5) return false;
  if (entry.phone !== phone) return false;

  entry.attempts += 1;
  const candidate = sha256Hex(`${challengeId}:${otpCode}:${env.GUEST_ORDER_TOKEN_SECRET}`);
  const ok = constantTimeEqual(candidate, entry.otp_hash);
  if (ok) {
    entry.verified = true;
    challenges.delete(challengeId);
  }
  return ok;
}

export interface NotificationMessage {
  channel: "email" | "whatsapp";
  to: string;
  template: string;
  vars: Record<string, string>;
}

export async function sendNotificationStub(msg: NotificationMessage): Promise<void> {
  const masked = msg.to.includes("@")
    ? msg.to.replace(/^(.).*(@.*)$/, "$1***$2")
    : `${msg.to.slice(0, -4)}****`;
  console.info(
    `[ModGrid Notification STUB] channel=${msg.channel} template=${msg.template} to=${masked}`,
  );
}
