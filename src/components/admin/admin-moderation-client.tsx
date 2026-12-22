"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import type { InstalledPhotoRecord, ReviewRecord } from "@/lib/trust/store";
import { Button } from "@/components/ui/button";

export function AdminModerationClient({
  initialPhotos,
  initialReviews,
}: {
  initialPhotos: InstalledPhotoRecord[];
  initialReviews: ReviewRecord[];
}) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [reviews, setReviews] = useState(initialReviews);

  async function act(type: "photo" | "review", id: string, status: "approved" | "rejected") {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, status }),
    });
    if (!res.ok) return;
    if (type === "photo") {
      setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, moderation_status: status } : p)));
    } else {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, moderation_status: status } : r)));
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Moderation Queue</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Customer-submitted installed photos and verified-purchase reviews stay hidden until approved here.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Installed Photos ({photos.length})</h2>
        {photos.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">No photos submitted yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => (
              <div key={p.id} className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 space-y-2 text-xs">
                <p className="font-semibold text-[var(--color-text-primary)]">{p.product_slug}</p>
                <p className="text-[var(--color-text-muted)]">{p.vehicle_label} · {p.moderation_status}</p>
                <p>{p.caption}</p>
                <div className="flex gap-2 pt-2">
                  <Button size="sm" onClick={() => act("photo", p.id, "approved")}>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => act("photo", p.id, "rejected")}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Verified Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">No reviews submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 flex flex-wrap justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold">{r.title} ({r.rating}/5) — <span className="font-mono">{r.order_number}</span></p>
                  <p className="text-[var(--color-text-secondary)]">{r.body}</p>
                  <p className="text-[var(--color-text-muted)]">Status: {r.moderation_status}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => act("review", r.id, "approved")}>Approve</Button>
                  <Button size="sm" variant="danger" onClick={() => act("review", r.id, "rejected")}>Reject</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
