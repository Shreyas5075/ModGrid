import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  Category,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  OrderStatusEvent,
  OrderWithDetails,
  PincodeRecord,
  Product,
  ProductImage,
  ProductVariant,
  ProductWithDetails,
  ShippingAddress,
  StoreSettings,
} from "@/lib/types";
import {
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PINCODES,
  SEED_PRODUCTS,
} from "@/lib/seed/catalog-data";
import { computeShippingPaise, splitInclusiveGst } from "@/lib/pricing/gst";
import { createGuestOrderToken } from "@/lib/security/tokens";
import { slugify } from "@/lib/utils";
import { validateProductPublishability } from "@/lib/legal/guardrails";

interface PaymentEventLog {
  event_id: string;
  event_type: string;
  processed_at: string;
}

interface LocalDbState {
  categories: Category[];
  products: ProductWithDetails[];
  pincodes: PincodeRecord[];
  orders: OrderRecord[];
  order_items: OrderItemSnapshot[];
  order_events: OrderStatusEvent[];
  payment_events: PaymentEventLog[];
  settings: StoreSettings;
  order_seq: number;
  invoice_seq: number;
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

function createInitialState(): LocalDbState {
  return {
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    pincodes: structuredClone(SEED_PINCODES),
    orders: [],
    order_items: [],
    order_events: [],
    payment_events: [],
    settings: structuredClone(DEFAULT_STORE_SETTINGS),
    order_seq: 1001,
    invoice_seq: 1001,
  };
}

function readDb(): LocalDbState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const init = createInitialState();
    fs.writeFileSync(DATA_FILE, JSON.stringify(init, null, 2), "utf8");
    return init;
  }
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw) as LocalDbState;
}

function writeDb(state: LocalDbState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

export interface ProductQuery {
  q?: string;
  category?: string;
  finish?: string;
  legal?: string;
  sort?: string;
  includeDrafts?: boolean;
  featuredOnly?: boolean;
}

export function localListCategories(): Category[] {
  return readDb().categories.sort((a, b) => a.sort_order - b.sort_order);
}

export function localGetSettings(): StoreSettings {
  return readDb().settings;
}

export function localListProducts(query: ProductQuery = {}): ProductWithDetails[] {
  const db = readDb();
  const q = query.q?.trim().toLowerCase() ?? "";

  let list = db.products.filter((p) => {
    if (!query.includeDrafts && p.status !== "published") return false;
    if (query.featuredOnly && !p.featured) return false;
    if (query.category && p.category.slug !== query.category) return false;
    if (query.legal && p.legal_status !== query.legal) return false;
    if (query.finish) {
      const target = query.finish.toLowerCase();
      if (!p.variants.some((v) => v.finish.toLowerCase().includes(target))) return false;
    }
    if (q) {
      const haystack = [
        p.title,
        p.subtitle,
        p.description,
        p.hsn_code,
        p.category.name,
        ...p.variants.map((v) => `${v.sku} ${v.finish} ${v.colour_name}`),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  switch (query.sort) {
    case "price_asc":
      list = list.sort(
        (a, b) =>
          (a.variants[0]?.price_paise ?? 0) - (b.variants[0]?.price_paise ?? 0),
      );
      break;
    case "price_desc":
      list = list.sort(
        (a, b) =>
          (b.variants[0]?.price_paise ?? 0) - (a.variants[0]?.price_paise ?? 0),
      );
      break;
    case "newest":
      list = list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    default:
      list = list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }

  return list;
}

export function localGetProductBySlug(
  slug: string,
  includeDrafts = false,
): ProductWithDetails | null {
  const db = readDb();
  const match = db.products.find((p) => p.slug === slug);
  if (!match) return null;
  if (!includeDrafts && match.status !== "published") return null;
  return match;
}

export function localGetAvailableFinishes(): string[] {
  const db = readDb();
  const set = new Set<string>();
  for (const p of db.products) {
    if (p.status !== "published") continue;
    for (const v of p.variants) {
      set.add(v.finish);
    }
  }
  return Array.from(set).sort();
}

export function localFindVariant(variantId: string): {
  product: ProductWithDetails;
  variant: ProductVariant;
} | null {
  const db = readDb();
  for (const product of db.products) {
    if (product.status !== "published") continue;
    const variant = product.variants.find((v) => v.id === variantId && v.is_active);
    if (variant) return { product, variant };
  }
  return null;
}

export interface CreateOrderInput {
  items: Array<{ variant_id: string; qty: number }>;
  address: ShippingAddress;
  payment_method: "razorpay" | "cod";
  razorpay_order_id?: string;
  cod_otp_verified?: boolean;
}

export function localCreateOrder(input: CreateOrderInput): {
  order: OrderWithDetails;
  guest_token: string;
} {
  const db = readDb();
  const settings = db.settings;

  const orderId = crypto.randomUUID();
  const orderNumber = `MG-2026-${String(db.order_seq++).padStart(6, "0")}`;
  const { raw: guestToken, hash: guestTokenHash } = createGuestOrderToken(orderNumber);

  const nowIso = new Date().toISOString();
  let subtotalPaise = 0;
  let gstTotalPaise = 0;

  const snapshots: OrderItemSnapshot[] = [];

  for (const line of input.items) {
    let foundProduct: ProductWithDetails | null = null;
    let foundVariant: ProductVariant | null = null;

    for (const p of db.products) {
      if (p.status !== "published") continue;
      const v = p.variants.find((vv) => vv.id === line.variant_id && vv.is_active);
      if (v) {
        foundProduct = p;
        foundVariant = v;
        break;
      }
    }

    if (!foundProduct || !foundVariant) {
      throw new Error(`Variant not available: ${line.variant_id}`);
    }
    if (foundVariant.stock_qty < line.qty) {
      throw new Error(`Insufficient stock for ${foundProduct.title} (${foundVariant.label})`);
    }

    const lineTotalPaise = foundVariant.price_paise * line.qty;
    const gst = splitInclusiveGst({
      inclusivePaise: lineTotalPaise,
      gstRate: foundProduct.gst_rate,
      sellerState: settings.seller_state,
      placeOfSupplyState: input.address.state,
    });

    subtotalPaise += lineTotalPaise;
    gstTotalPaise += gst.gst_total_paise;

    snapshots.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      product_id: foundProduct.id,
      variant_id: foundVariant.id,
      title_snapshot: foundProduct.title,
      variant_label_snapshot: foundVariant.label,
      sku_snapshot: foundVariant.sku,
      hsn_code: foundProduct.hsn_code,
      gst_rate: foundProduct.gst_rate,
      qty: line.qty,
      unit_price_paise: foundVariant.price_paise,
      line_total_paise: lineTotalPaise,
      taxable_paise: gst.taxable_paise,
      cgst_paise: gst.cgst_paise,
      sgst_paise: gst.sgst_paise,
      igst_paise: gst.igst_paise,
      vehicle_snapshot: null,
      fitment_status_snapshot: foundProduct.is_fitment_universal ? "universal" : "unverified",
      fits_or_free_return_eligible: false,
    });

    // Reserve / decrement stock immediately for COD orders
    if (input.payment_method === "cod") {
      foundVariant.stock_qty -= line.qty;
    }
  }

  const shippingPaise = computeShippingPaise({
    subtotalPaise,
    freeShippingThresholdPaise: settings.free_shipping_threshold_paise,
    flatShippingPaise: settings.flat_shipping_paise,
  });

  const grandTotalPaise = subtotalPaise + shippingPaise;
  const isCod = input.payment_method === "cod";
  const invoiceNumber = isCod ? `INV-MG-26-${String(db.invoice_seq++).padStart(5, "0")}` : null;

  const order: OrderRecord = {
    id: orderId,
    order_number: orderNumber,
    user_id: null,
    guest_token_hash: guestTokenHash,
    guest_email: input.address.email,
    guest_phone: input.address.phone,
    shipping_address: input.address,
    place_of_supply_state: input.address.state,
    payment_method: input.payment_method,
    payment_status: isCod ? "pending" : "pending",
    razorpay_order_id: input.razorpay_order_id ?? null,
    razorpay_payment_id: null,
    cod_otp_verified_at: input.cod_otp_verified ? nowIso : null,
    status: isCod ? "confirmed" : "placed",
    subtotal_paise: subtotalPaise,
    install_total_paise: 0,
    shipping_paise: shippingPaise,
    discount_paise: 0,
    gst_total_paise: gstTotalPaise,
    grand_total_paise: grandTotalPaise,
    invoice_number: invoiceNumber,
    invoice_storage_path: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const event: OrderStatusEvent = {
    id: crypto.randomUUID(),
    order_id: orderId,
    from_status: null,
    to_status: order.status,
    actor_id: null,
    note: isCod
      ? "Order confirmed via Cash on Delivery (OTP verified)."
      : "Order created. Awaiting Razorpay test payment confirmation.",
    created_at: nowIso,
  };

  db.orders.unshift(order);
  db.order_items.push(...snapshots);
  db.order_events.push(event);
  writeDb(db);

  return {
    order: { ...order, items: snapshots, events: [event] },
    guest_token: guestToken,
  };
}

export function localMarkOrderPaid(params: {
  orderNumber: string;
  razorpayPaymentId: string;
  eventId: string;
  eventType: string;
}): { order: OrderWithDetails; duplicate: boolean } {
  const db = readDb();
  if (db.payment_events.some((e) => e.event_id === params.eventId)) {
    const existing = localGetOrderByNumber(params.orderNumber);
    if (!existing) throw new Error("Order not found");
    return { order: existing, duplicate: true };
  }

  const order = db.orders.find((o) => o.order_number === params.orderNumber);
  if (!order) throw new Error("Order not found");

  const items = db.order_items.filter((i) => i.order_id === order.id);
  const nowIso = new Date().toISOString();

  if (order.payment_status !== "paid") {
    for (const item of items) {
      for (const p of db.products) {
        const v = p.variants.find((vv) => vv.id === item.variant_id);
        if (v) {
          v.stock_qty = Math.max(0, v.stock_qty - item.qty);
        }
      }
    }

    const prevStatus = order.status;
    order.payment_status = "paid";
    order.razorpay_payment_id = params.razorpayPaymentId;
    order.status = "confirmed";
    order.invoice_number =
      order.invoice_number ?? `INV-MG-26-${String(db.invoice_seq++).padStart(5, "0")}`;
    order.updated_at = nowIso;

    db.order_events.push({
      id: crypto.randomUUID(),
      order_id: order.id,
      from_status: prevStatus,
      to_status: "confirmed",
      actor_id: null,
      note: `Payment received via Razorpay test mode (${params.razorpayPaymentId}).`,
      created_at: nowIso,
    });
  }

  db.payment_events.push({
    event_id: params.eventId,
    event_type: params.eventType,
    processed_at: nowIso,
  });

  writeDb(db);
  return {
    order: {
      ...order,
      items,
      events: db.order_events
        .filter((e) => e.order_id === order.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    },
    duplicate: false,
  };
}

export function localGetOrderByNumber(orderNumber: string): OrderWithDetails | null {
  const db = readDb();
  const order = db.orders.find((o) => o.order_number === orderNumber);
  if (!order) return null;
  return {
    ...order,
    items: db.order_items.filter((i) => i.order_id === order.id),
    events: db.order_events
      .filter((e) => e.order_id === order.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}

export function localListOrders(): OrderWithDetails[] {
  const db = readDb();
  return db.orders.map((order) => ({
    ...order,
    items: db.order_items.filter((i) => i.order_id === order.id),
    events: db.order_events
      .filter((e) => e.order_id === order.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}

export function localUpdateOrderStatus(params: {
  orderNumber: string;
  toStatus: OrderStatus;
  note: string;
  actorId: string;
}): OrderWithDetails {
  const db = readDb();
  const order = db.orders.find((o) => o.order_number === params.orderNumber);
  if (!order) throw new Error("Order not found");
  const prev = order.status;
  const nowIso = new Date().toISOString();
  order.status = params.toStatus;
  if (params.toStatus === "refunded") {
    order.payment_status = "refunded";
  }
  order.updated_at = nowIso;
  db.order_events.push({
    id: crypto.randomUUID(),
    order_id: order.id,
    from_status: prev,
    to_status: params.toStatus,
    actor_id: params.actorId,
    note: params.note || `Status updated to ${params.toStatus} by admin.`,
    created_at: nowIso,
  });
  writeDb(db);
  return localGetOrderByNumber(params.orderNumber)!;
}

export interface LocalCreateProductInput {
  title: string;
  subtitle: string;
  description: string;
  category_id: string;
  brand_label: string;
  hsn_code: string;
  gst_rate: number;
  legal_status: Product["legal_status"];
  legal_status_note: string;
  is_fitment_universal: boolean;
  install_required: boolean;
  featured: boolean;
  status: Product["status"];
  image_url: string;
  admin_email: string;
  variant: {
    sku: string;
    label: string;
    finish: string;
    colour_name: string;
    colour_hex: string;
    mrp_rupees: number;
    price_rupees: number;
    stock_qty: number;
    weight_grams: number;
  };
}

export function localCreateProduct(input: LocalCreateProductInput): ProductWithDetails {
  const db = readDb();
  const category = db.categories.find((c) => c.id === input.category_id);
  if (!category) throw new Error("Invalid category selected");

  const guardrail = validateProductPublishability({
    title: input.title,
    subtitle: input.subtitle,
    description: input.description,
    isDeniedCategory: category.is_denied_category,
    legalStatus: input.legal_status,
    status: input.status,
  });
  if (!guardrail.allowed) {
    throw new Error(guardrail.errors.join(" "));
  }

  if (input.variant.price_rupees > input.variant.mrp_rupees) {
    throw new Error("Selling price cannot exceed MRP.");
  }

  if (
    db.products.some((p) =>
      p.variants.some((v) => v.sku.toUpperCase() === input.variant.sku.toUpperCase()),
    )
  ) {
    throw new Error(`SKU already exists: ${input.variant.sku}`);
  }

  const baseSlug = slugify(input.title);
  let slug = baseSlug;
  let suffix = 2;
  while (db.products.some((p) => p.slug === slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const productId = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  const variant: ProductVariant = {
    id: `var-${crypto.randomUUID().slice(0, 8)}`,
    product_id: productId,
    sku: input.variant.sku.toUpperCase(),
    label: input.variant.label,
    finish: input.variant.finish,
    colour_name: input.variant.colour_name,
    colour_hex: input.variant.colour_hex,
    mrp_paise: Math.round(input.variant.mrp_rupees * 100),
    price_paise: Math.round(input.variant.price_rupees * 100),
    stock_qty: input.variant.stock_qty,
    weight_grams: input.variant.weight_grams,
    is_active: true,
  };

  const image: ProductImage = {
    id: `img-${crypto.randomUUID().slice(0, 8)}`,
    product_id: productId,
    variant_id: null,
    storage_path: input.image_url,
    alt_text: input.title,
    is_real_installed_photo: false,
    sort_order: 0,
  };

  const created: ProductWithDetails = {
    id: productId,
    slug,
    category_id: category.id,
    title: input.title,
    subtitle: input.subtitle,
    description: input.description,
    brand_label: input.brand_label,
    hsn_code: input.hsn_code,
    gst_rate: input.gst_rate,
    legal_status: input.legal_status,
    legal_status_note: input.legal_status_note,
    legal_status_verified_by: input.legal_status ? input.admin_email : null,
    legal_status_verified_at: input.legal_status ? nowIso : null,
    is_fitment_universal: input.is_fitment_universal,
    is_ai_preview_enabled: false,
    status: input.status,
    install_required: input.install_required,
    featured: input.featured,
    specs: { HSN: input.hsn_code, GST: `${input.gst_rate}%`, Finish: input.variant.finish },
    created_at: nowIso,
    updated_at: nowIso,
    category,
    variants: [variant],
    images: [image],
  };

  db.products.unshift(created);
  writeDb(db);
  return created;
}

export function localDeleteProduct(productId: string): boolean {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === productId);
  if (idx === -1) return false;
  db.products.splice(idx, 1);
  writeDb(db);
  return true;
}

export function localToggleProductStatus(
  productId: string,
  status: Product["status"],
): ProductWithDetails {
  const db = readDb();
  const p = db.products.find((item) => item.id === productId);
  if (!p) throw new Error("Product not found");
  const guardrail = validateProductPublishability({
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    isDeniedCategory: p.category.is_denied_category,
    legalStatus: p.legal_status,
    status,
  });
  if (!guardrail.allowed) {
    throw new Error(guardrail.errors.join(" "));
  }
  p.status = status;
  p.updated_at = new Date().toISOString();
  writeDb(db);
  return p;
}
