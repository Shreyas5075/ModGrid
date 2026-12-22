import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { localListOrders } from "@/lib/db/local-store";

export type ModerationStatus = "pending" | "approved" | "rejected";

export interface InstalledPhotoRecord {
  id: string;
  product_id: string;
  product_slug: string;
  vehicle_label: string;
  storage_path: string;
  caption: string;
  uploader_email: string;
  consent_given_at: string;
  moderation_status: ModerationStatus;
  created_at: string;
}

export interface ReviewRecord {
  id: string;
  product_id: string;
  product_slug: string;
  order_number: string;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  moderation_status: ModerationStatus;
  verified_purchase: true;
  created_at: string;
}

interface TrustState {
  photos: InstalledPhotoRecord[];
  reviews: ReviewRecord[];
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const FILE = path.join(DATA_DIR, "trust.json");

function readState(): TrustState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) {
    const init: TrustState = { photos: [], reviews: [] };
    fs.writeFileSync(FILE, JSON.stringify(init, null, 2), "utf8");
    return init;
  }
  return JSON.parse(fs.readFileSync(FILE, "utf8")) as TrustState;
}

function writeState(state: TrustState) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(state, null, 2), "utf8");
}

export function listApprovedPhotos(productId: string): InstalledPhotoRecord[] {
  return readState().photos.filter(
    (p) => p.product_id === productId && p.moderation_status === "approved",
  );
}

export function listApprovedReviews(productId: string): ReviewRecord[] {
  return readState().reviews.filter(
    (r) => r.product_id === productId && r.moderation_status === "approved",
  );
}

export function listModerationQueue(): TrustState {
  return readState();
}

export function submitInstalledPhoto(params: {
  productId: string;
  productSlug: string;
  vehicleLabel: string;
  storagePath: string;
  caption: string;
  uploaderEmail: string;
  consent: boolean;
  autoApprove?: boolean;
}): InstalledPhotoRecord {
  if (!params.consent) {
    throw new Error("Explicit photo consent is required before uploading.");
  }
  const state = readState();
  const nowIso = new Date().toISOString();
  const rec: InstalledPhotoRecord = {
    id: `pho-${crypto.randomUUID().slice(0, 8)}`,
    product_id: params.productId,
    product_slug: params.productSlug,
    vehicle_label: params.vehicleLabel,
    storage_path: params.storagePath,
    caption: params.caption,
    uploader_email: params.uploaderEmail,
    consent_given_at: nowIso,
    moderation_status: params.autoApprove ? "approved" : "pending",
    created_at: nowIso,
  };
  state.photos.unshift(rec);
  writeState(state);
  return rec;
}

export function deleteInstalledPhoto(id: string): InstalledPhotoRecord | null {
  const state = readState();
  const idx = state.photos.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const [removed] = state.photos.splice(idx, 1);
  writeState(state);
  return removed ?? null;
}

export function submitVerifiedReview(params: {
  productId: string;
  productSlug: string;
  orderNumber: string;
  email: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
}): ReviewRecord {
  const orders = localListOrders();
  const order = orders.find(
    (o) =>
      o.order_number === params.orderNumber &&
      o.guest_email.toLowerCase() === params.email.toLowerCase() &&
      o.status === "delivered" &&
      o.items.some((i) => i.product_id === params.productId),
  );

  if (!order) {
    throw new Error(
      "Verified reviews require a DELIVERED order matching this email and product.",
    );
  }

  const state = readState();
  if (
    state.reviews.some(
      (r) => r.order_number === params.orderNumber && r.product_id === params.productId,
    )
  ) {
    throw new Error("A review has already been submitted for this delivered order item.");
  }

  const rec: ReviewRecord = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    product_id: params.productId,
    product_slug: params.productSlug,
    order_number: params.orderNumber,
    author_name: params.authorName,
    rating: params.rating,
    title: params.title,
    body: params.body,
    moderation_status: "pending",
    verified_purchase: true,
    created_at: new Date().toISOString(),
  };
  state.reviews.unshift(rec);
  writeState(state);
  return rec;
}

export function moderateItem(params: {
  type: "photo" | "review";
  id: string;
  status: ModerationStatus;
}) {
  const state = readState();
  if (params.type === "photo") {
    const p = state.photos.find((item) => item.id === params.id);
    if (!p) throw new Error("Photo not found");
    p.moderation_status = params.status;
    writeState(state);
    return p;
  }
  const r = state.reviews.find((item) => item.id === params.id);
  if (!r) throw new Error("Review not found");
  r.moderation_status = params.status;
  writeState(state);
  return r;
}
