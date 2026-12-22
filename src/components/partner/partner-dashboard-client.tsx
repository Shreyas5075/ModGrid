"use client";

import { useState } from "react";
import type { BookingStatus, InstallBooking } from "@/lib/workshops/store";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function PartnerDashboardClient({ initialBookings }: { initialBookings: InstallBooking[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [error, setError] = useState<string | null>(null);

  async function transition(id: string, status: BookingStatus) {
    setError(null);
    const res = await fetch(`/api/partner/bookings?id=${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Update failed");
      return;
    }
    setBookings((prev) => prev.map((b) => (b.id === id ? (data.booking as InstallBooking) : b)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Partner Workshop Bookings ({bookings.length})</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Accept assigned installation slots, start bay work, and mark jobs complete so customers see live tracking updates.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] p-3 text-xs text-[var(--color-legal-offroad)]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
          No installation bookings assigned yet. Place a test order with installation at checkout.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold text-[var(--color-text-primary)]">
                    {b.order_number}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {b.workshop_name}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--color-bg-elevated)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--color-accent)]">
                  {b.status}
                </span>
              </div>

              <div className="text-xs text-[var(--color-text-muted)] space-y-1">
                <p>Slot: <strong className="text-[var(--color-text-primary)]">{b.scheduled_date} · {b.window_label}</strong></p>
                <p>Fee: {formatINR(b.price_paise)} (SAC {b.sac_code}, incl. 18% GST)</p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {b.status === "assigned" && (
                  <Button size="sm" onClick={() => transition(b.id, "accepted")}>
                    Accept Booking
                  </Button>
                )}
                {b.status === "accepted" && (
                  <Button size="sm" variant="secondary" onClick={() => transition(b.id, "in_progress")}>
                    Start Install
                  </Button>
                )}
                {(b.status === "accepted" || b.status === "in_progress") && (
                  <Button size="sm" onClick={() => transition(b.id, "completed")}>
                    Mark Completed
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
