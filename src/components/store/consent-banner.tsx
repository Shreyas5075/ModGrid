"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "modgrid_analytics_consent_v1";
const subscribeNoop = () => () => {};

/**
 * Compact consent-aware analytics bar.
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
      className="fixed bottom-3 left-3 right-16 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-strong)] bg-[#11161d]/95 px-3.5 py-2 text-[11px] shadow-xl backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-lg sm:flex-nowrap sm:gap-3"
    >
      <p className="text-[var(--color-text-secondary)] leading-snug">
        Essential cookies only. Allow optional analytics?
      </p>
      <div className="flex shrink-0 gap-1.5">
        <Button size="sm" className="min-h-[30px] px-3 text-[11px]" onClick={() => decide("accepted")}>
          Allow
        </Button>
        <Button size="sm" variant="outline" className="min-h-[30px] px-2.5 text-[11px]" onClick={() => decide("declined")}>
          Decline
        </Button>
      </div>
    </div>
  );
}
