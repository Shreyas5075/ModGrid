import { isLocalDemoStoreActive, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  Category,
  OrderWithDetails,
  Product,
  ProductWithDetails,
  StoreSettings,
} from "@/lib/types";
import {
  localCreateOrder,
  localCreateProduct,
  localDeleteProduct,
  localFindVariant,
  localGetAvailableFinishes,
  localGetOrderByNumber,
  localGetProductBySlug,
  localGetSettings,
  localListCategories,
  localListOrders,
  localListProducts,
  localMarkOrderPaid,
  localToggleProductStatus,
  localUpdateOrderStatus,
  type CreateOrderInput,
  type LocalCreateProductInput,
  type ProductQuery,
} from "@/lib/db/local-store";
import { DEFAULT_STORE_SETTINGS } from "@/lib/seed/catalog-data";

export function getBackendMode(): "supabase" | "local-demo" {
  if (isSupabaseConfigured()) return "supabase";
  if (isLocalDemoStoreActive()) return "local-demo";
  throw new Error("No database backend configured. Set Supabase env vars in .env.local.");
}

export async function listCategories(): Promise<Category[]> {
  if (getBackendMode() === "local-demo") return localListCategories();
  const sb = createSupabaseAdminClient();
  const { data, error } = await sb.from("categories").select("*").order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (getBackendMode() === "local-demo") return localGetSettings();
  const sb = createSupabaseAdminClient();
  const { data } = await sb
    .from("store_settings")
    .select("value_json")
    .eq("key", "store_config")
    .maybeSingle();
  return (data?.value_json as StoreSettings | undefined) ?? DEFAULT_STORE_SETTINGS;
}

export async function listProducts(query: ProductQuery = {}): Promise<ProductWithDetails[]> {
  if (getBackendMode() === "local-demo") return localListProducts(query);
  const sb = createSupabaseAdminClient();
  let req = sb
    .from("products")
    .select(
      "*, category:categories(*), variants:product_variants(*), images:product_images(*)",
    );
  if (!query.includeDrafts) req = req.eq("status", "published");
  if (query.featuredOnly) req = req.eq("featured", true);
  if (query.legal) req = req.eq("legal_status", query.legal);
  const { data, error } = await req;
  if (error) throw new Error(error.message);
  let rows = (data ?? []) as unknown as ProductWithDetails[];
  if (query.category) rows = rows.filter((p) => p.category?.slug === query.category);
  if (query.finish) {
    const f = query.finish.toLowerCase();
    rows = rows.filter((p) => p.variants?.some((v) => v.finish.toLowerCase().includes(f)));
  }
  if (query.q?.trim()) {
    const needle = query.q.trim().toLowerCase();
    rows = rows.filter((p) =>
      [p.title, p.subtitle, p.hsn_code, p.category?.name, ...(p.variants ?? []).map((v) => v.sku)]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }
  if (query.sort === "price_asc") {
    rows.sort((a, b) => (a.variants[0]?.price_paise ?? 0) - (b.variants[0]?.price_paise ?? 0));
  } else if (query.sort === "price_desc") {
    rows.sort((a, b) => (b.variants[0]?.price_paise ?? 0) - (a.variants[0]?.price_paise ?? 0));
  }
  return rows;
}

export async function getProductBySlug(
  slug: string,
  includeDrafts = false,
): Promise<ProductWithDetails | null> {
  if (getBackendMode() === "local-demo") return localGetProductBySlug(slug, includeDrafts);
  const sb = createSupabaseAdminClient();
  let req = sb
    .from("products")
    .select(
      "*, category:categories(*), variants:product_variants(*), images:product_images(*)",
    )
    .eq("slug", slug);
  if (!includeDrafts) req = req.eq("status", "published");
  const { data } = await req.maybeSingle();
  return (data as unknown as ProductWithDetails | null) ?? null;
}

export async function getAvailableFinishes(): Promise<string[]> {
  if (getBackendMode() === "local-demo") return localGetAvailableFinishes();
  const products = await listProducts();
  const set = new Set<string>();
  for (const p of products) {
    for (const v of p.variants) set.add(v.finish);
  }
  return Array.from(set).sort();
}

export async function findPublishedVariant(variantId: string) {
  if (getBackendMode() === "local-demo") return localFindVariant(variantId);
  const products = await listProducts();
  for (const p of products) {
    const v = p.variants.find((vv) => vv.id === variantId && vv.is_active);
    if (v) return { product: p, variant: v };
  }
  return null;
}

export async function createOrder(input: CreateOrderInput) {
  if (getBackendMode() === "local-demo") return localCreateOrder(input);
  throw new Error(
    "Supabase order transaction RPC not wired yet — run in local demo mode or add RPC migration before enabling live Supabase checkout.",
  );
}

export async function markOrderPaid(params: {
  orderNumber: string;
  razorpayPaymentId: string;
  eventId: string;
  eventType: string;
}) {
  if (getBackendMode() === "local-demo") return localMarkOrderPaid(params);
  throw new Error("Supabase payment webhook RPC requires live Supabase setup.");
}

export async function getOrderByNumber(orderNumber: string): Promise<OrderWithDetails | null> {
  if (getBackendMode() === "local-demo") return localGetOrderByNumber(orderNumber);
  const sb = createSupabaseAdminClient();
  const { data: order } = await sb
    .from("orders")
    .select("*")
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (!order) return null;
  const [{ data: items }, { data: events }] = await Promise.all([
    sb.from("order_items").select("*").eq("order_id", order.id),
    sb.from("order_status_events").select("*").eq("order_id", order.id).order("created_at"),
  ]);
  return {
    ...(order as OrderWithDetails),
    items: (items ?? []) as OrderWithDetails["items"],
    events: (events ?? []) as OrderWithDetails["events"],
  };
}

export async function listAllOrders(): Promise<OrderWithDetails[]> {
  if (getBackendMode() === "local-demo") return localListOrders();
  const sb = createSupabaseAdminClient();
  const { data: orders, error } = await sb
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (orders ?? []) as OrderWithDetails[];
}

export async function updateOrderStatus(params: {
  orderNumber: string;
  toStatus: OrderWithDetails["status"];
  note: string;
  actorId: string;
}): Promise<OrderWithDetails> {
  if (getBackendMode() === "local-demo") return localUpdateOrderStatus(params);
  throw new Error("Supabase order status RPC requires live Supabase setup.");
}

export async function createProduct(input: LocalCreateProductInput): Promise<ProductWithDetails> {
  if (getBackendMode() === "local-demo") return localCreateProduct(input);
  throw new Error("Supabase product create requires live Supabase setup.");
}

export async function deleteProduct(productId: string): Promise<boolean> {
  if (getBackendMode() === "local-demo") return localDeleteProduct(productId);
  const sb = createSupabaseAdminClient();
  const { error } = await sb.from("products").delete().eq("id", productId);
  return !error;
}

export async function toggleProductStatus(
  productId: string,
  status: Product["status"],
): Promise<ProductWithDetails> {
  if (getBackendMode() === "local-demo") return localToggleProductStatus(productId, status);
  throw new Error("Supabase product status update requires live Supabase setup.");
}
