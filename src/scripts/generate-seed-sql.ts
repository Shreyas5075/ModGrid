import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PINCODES,
  SEED_PRODUCTS,
} from "@/lib/seed/catalog-data";

function sqlStr(val: string | null | undefined): string {
  if (val === null || val === undefined) return "NULL";
  return `'${val.replace(/'/g, "''")}'`;
}

const lines: string[] = [
  "-- =====================================================================",
  "-- ModGrid — Phase 1 Seed Data (Generated from src/lib/seed/catalog-data.ts)",
  "-- Idempotent inserts for categories, 30 demo products, variants, images,",
  "-- Udupi-Manipal-Mangalore + metro pincodes, and store settings.",
  "-- =====================================================================",
  "",
  "insert into public.store_settings (key, value_json) values",
  `  ('store_config', ${sqlStr(JSON.stringify(DEFAULT_STORE_SETTINGS))}::jsonb)`,
  "on conflict (key) do update set value_json = excluded.value_json;",
  "",
];

for (const c of SEED_CATEGORIES) {
  lines.push(
    `insert into public.categories (slug, name, description, image_url, hsn_default, gst_rate_default, install_base_price_paise, is_denied_category, sort_order) values (${sqlStr(c.slug)}, ${sqlStr(c.name)}, ${sqlStr(c.description)}, ${sqlStr(c.image_url)}, ${sqlStr(c.hsn_default)}, ${c.gst_rate_default}, ${c.install_base_price_paise}, ${c.is_denied_category}, ${c.sort_order}) on conflict (slug) do nothing;`,
  );
}

lines.push("");

for (const p of SEED_PRODUCTS) {
  lines.push(
    `insert into public.products (slug, category_id, title, subtitle, description, brand_label, hsn_code, gst_rate, legal_status, legal_status_note, legal_status_verified_at, is_fitment_universal, is_ai_preview_enabled, status, install_required, featured, specs) values (${sqlStr(p.slug)}, (select id from public.categories where slug = ${sqlStr(p.category.slug)}), ${sqlStr(p.title)}, ${sqlStr(p.subtitle)}, ${sqlStr(p.description)}, ${sqlStr(p.brand_label)}, ${sqlStr(p.hsn_code)}, ${p.gst_rate}, ${sqlStr(p.legal_status)}::public.legal_status, ${sqlStr(p.legal_status_note)}, now(), ${p.is_fitment_universal}, ${p.is_ai_preview_enabled}, 'published'::public.product_status, ${p.install_required}, ${p.featured}, ${sqlStr(JSON.stringify(p.specs))}::jsonb) on conflict (slug) do nothing;`,
  );

  for (const v of p.variants) {
    lines.push(
      `insert into public.product_variants (product_id, sku, label, finish, colour_name, colour_hex, mrp_paise, price_paise, stock_qty, weight_grams, is_active) values ((select id from public.products where slug = ${sqlStr(p.slug)}), ${sqlStr(v.sku)}, ${sqlStr(v.label)}, ${sqlStr(v.finish)}, ${sqlStr(v.colour_name)}, ${sqlStr(v.colour_hex)}, ${v.mrp_paise}, ${v.price_paise}, ${v.stock_qty}, ${v.weight_grams}, ${v.is_active}) on conflict (sku) do nothing;`,
    );
  }

  for (const img of p.images) {
    lines.push(
      `insert into public.product_images (product_id, storage_path, alt_text, is_real_installed_photo, sort_order) select p.id, ${sqlStr(img.storage_path)}, ${sqlStr(img.alt_text)}, ${img.is_real_installed_photo}, ${img.sort_order} from public.products p where p.slug = ${sqlStr(p.slug)} and not exists (select 1 from public.product_images i where i.product_id = p.id and i.storage_path = ${sqlStr(img.storage_path)});`,
    );
  }
}

lines.push("");

for (const pin of SEED_PINCODES) {
  lines.push(
    `insert into public.serviceable_pincodes (pincode, city, district, state, cod_allowed, eta_days_min, eta_days_max, local_install_hub) values (${sqlStr(pin.pincode)}, ${sqlStr(pin.city)}, ${sqlStr(pin.district)}, ${sqlStr(pin.state)}, ${pin.cod_allowed}, ${pin.eta_days_min}, ${pin.eta_days_max}, ${pin.local_install_hub}) on conflict (pincode) do update set cod_allowed = excluded.cod_allowed, eta_days_min = excluded.eta_days_min, eta_days_max = excluded.eta_days_max, local_install_hub = excluded.local_install_hub;`,
  );
}

const outPath = path.join(process.cwd(), "supabase", "seed.sql");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${lines.join("\n")}\n`, "utf8");
console.log(`Wrote ${outPath} (${lines.length} lines)`);
