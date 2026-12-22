import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number, options?: { showDecimals?: boolean }): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
    maximumFractionDigits: options?.showDecimals ? 2 : 0,
  }).format(rupees);
}

export function discountPercent(mrpPaise: number, pricePaise: number): number {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Prefixes local static assets cleanly when built for GitHub Pages subpath (/ModGrid).
 */
export function assetPath(src: string): string {
  if (!src || src.startsWith("http") || src.startsWith("/api/")) return src;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (!base || src.startsWith(`${base}/`)) return src;
  return `${base}${src.startsWith("/") ? src : `/${src}`}`;
}
