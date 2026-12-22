"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "modgrid_analytics_consent_v1";
const subscribeNoop = () => () => {};

/**
 * Consent-aware analytics banner placeholder (Phase 7).
 * GA4 / Meta Pixel scripts only mount once user accepts AND real IDs are set in env vars.
 */
export function ConsentBanner() {
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [dismissed, setDismissed] = useState(false);

  if (!hydrated || dismissed) return null;
  try {
    if (window.localStorage.getItem(CONSENT_KEY)) return null;
  } catch {
    return null;
  }

  function decide(value: "accepted" | "declined") {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    setDismissed(true);
  }

  return (
    <div
      role="region"
      aria-label="Analytics consent"
      className="fixed bottom-20 left-3 right-3 z-30 mx-auto max-w-md rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]/95 p-3.5 text-xs shadow-xl backdrop-blur-md sm:bottom-5 sm:left-5 sm:right-auto"
    >
      <p className="text-[var(--color-text-secondary)]">
        We use essential cookies for your cart &amp; My Garage. Optional analytics (GA4 / Meta Pixel
        placeholders) stay disabled unless you allow them.
      </p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => decide("accepted")}>
          Allow analytics
        </Button>
        <Button size="sm" variant="outline" onClick={() => decide("declined")}>
          Essential only
        </Button>
      </div>
    </div>
  );
}
