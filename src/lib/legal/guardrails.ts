import type { LegalStatus, ProductStatus } from "@/lib/types";

export const DENIED_KEYWORDS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\bsiren(s)?\b/i, label: "Sirens" },
  { pattern: /\bpolice\b.*\b(flasher|strobe|light|beacon|plate|sticker|horn)\b/i, label: "Police lights/plates/stickers" },
  { pattern: /\b(red\s*\/?\s*blue|blue\s*\/?\s*red)\s+(flasher|strobe|beacon|led|light)/i, label: "Red/blue flashers or strobes" },
  { pattern: /\bflame[\s-]?kit\b/i, label: "Flame-kit exhaust" },
  { pattern: /\b(multi[\s-]?tone|pressure|air|la\s*cucaracha)\s+horn(s)?\b/i, label: "Loud or multi-tone horns" },
  { pattern: /\bfake\s+(gov|govt|government|police|army|military|press|vip)\b/i, label: "Fake government/police/army/press plates or stickers" },
  { pattern: /\b(govt|government|army|press)\s+(sticker|plate|emblem)\b/i, label: "Government/army/press stickers or plates" },
  { pattern: /\b(sun\s?film|window\s+tint|black\s+film|dark\s+tint)\b/i, label: "Aftermarket window sunfilm/tint (CMVR Rule 100)" },
  { pattern: /\b(bull\s?bar|crash\s?guard|tubular\s+bumper\s+guard)\b/i, label: "Metal bull bars / crash guards" },
];

export interface PublishGuardrailResult {
  allowed: boolean;
  errors: string[];
}

export function checkDeniedKeywords(text: string): string[] {
  const hits: string[] = [];
  for (const rule of DENIED_KEYWORDS) {
    if (rule.pattern.test(text)) {
      hits.push(rule.label);
    }
  }
  return Array.from(new Set(hits));
}

export function validateProductPublishability(params: {
  title: string;
  subtitle?: string;
  description?: string;
  isDeniedCategory: boolean;
  legalStatus: LegalStatus | null;
  status: ProductStatus;
}): PublishGuardrailResult {
  const errors: string[] = [];
  const combinedText = `${params.title} ${params.subtitle ?? ""} ${params.description ?? ""}`;
  const deniedHits = checkDeniedKeywords(combinedText);

  if (params.isDeniedCategory) {
    errors.push("This category is blocked under ModGrid road-legal guardrails.");
  }

  if (deniedHits.length > 0) {
    errors.push(`Blocked restricted item keywords detected: ${deniedHits.join(", ")}.`);
  }

  if (params.status === "published" && !params.legalStatus) {
    errors.push("Select an explicit legal_status before publishing this product.");
  }

  return {
    allowed: errors.length === 0,
    errors,
  };
}

/**
 * Only return a verified legal status label if an admin actually set & stamped it.
 */
export function getVerifiedLegalStatus(
  legalStatus: LegalStatus | null,
  verifiedAt: string | null,
): LegalStatus | "pending_review" {
  if (!legalStatus || !verifiedAt) return "pending_review";
  return legalStatus;
}
