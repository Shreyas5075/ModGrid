"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Upload, ExternalLink } from "lucide-react";
import type { Category, ProductWithDetails } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { LegalStatusBadge } from "@/components/legal/legal-status-badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

export function AdminProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: ProductWithDetails[];
  categories: Category[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [hsnCode, setHsnCode] = useState("8708");
  const [gstRate, setGstRate] = useState("18");
  const [legalStatus, setLegalStatus] = useState<string>("road_legal");
  const [legalNote, setLegalNote] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");
  const [sku, setSku] = useState("");
  const [finish, setFinish] = useState("Matte Black");
  const [colourName, setColourName] = useState("Obsidian Black");
  const [colourHex, setColourHex] = useState("#171A21");
  const [mrpRupees, setMrpRupees] = useState("2499");
  const [priceRupees, setPriceRupees] = useState("1999");
  const [stockQty, setStockQty] = useState("15");
  const [imageUrl, setImageUrl] = useState("/images/cat-aero.webp");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setImageUrl(data.url);
      setNotice("Image uploaded and stripped of EXIF metadata.");
    } catch {
      setError("Network error uploading image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle,
          description,
          category_id: categoryId,
          hsn_code: hsnCode,
          gst_rate: Number(gstRate),
          legal_status: legalStatus === "" ? null : legalStatus,
          legal_status_note: legalNote,
          status,
          image_url: imageUrl,
          variant: {
            sku: sku.toUpperCase(),
            label: finish,
            finish,
            colour_name: colourName,
            colour_hex: colourHex,
            mrp_rupees: Number(mrpRupees),
            price_rupees: Number(priceRupees),
            stock_qty: Number(stockQty),
            weight_grams: 900,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create product.");
        return;
      }
      setProducts((prev) => [data.product as ProductWithDetails, ...prev]);
      setShowForm(false);
      setTitle("");
      setSubtitle("");
      setDescription("");
      setSku("");
      setNotice(`Created "${data.product.title}".`);
    } catch {
      setError("Network error creating product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Products ({products.length})</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Denied items (sirens, red/blue strobes, sunfilm, bull bars, fake govt plates) are blocked at API &amp; DB level.
          </p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)} data-testid="toggle-add-product-btn">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showForm ? "Cancel" : "Add Product"}
        </Button>
      </div>

      {notice && (
        <div className="rounded-lg border border-[#10b981]/30 bg-[var(--color-legal-ok-bg)] p-3 text-xs text-[var(--color-legal-ok)]">
          {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] p-3 text-xs text-[var(--color-legal-offroad)]">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateProduct}
          className="grid gap-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="sm:col-span-2">
            <label htmlFor="p-title" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Product Title *
            </label>
            <Input id="p-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Boot Sill Carbon Protector (Swift)" />
          </div>

          <div>
            <label htmlFor="p-cat" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Category *
            </label>
            <Select id="p-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="p-sub" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Short Subtitle
            </label>
            <Input id="p-sub" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Prevents luggage scuffs during loading" />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="p-desc" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Description *
            </label>
            <Textarea id="p-desc" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detailed material, mounting and fitment overview…" />
          </div>

          <div>
            <label htmlFor="p-hsn" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">HSN Code *</label>
            <Input id="p-hsn" required value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} className="font-mono" />
          </div>

          <div>
            <label htmlFor="p-gst" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">GST Rate (%) *</label>
            <Input id="p-gst" type="number" step="0.5" min="0" max="28" required value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="font-mono" />
          </div>

          <div>
            <label htmlFor="p-legal" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Legal Status *</label>
            <Select id="p-legal" value={legalStatus} onChange={(e) => setLegalStatus(e.target.value)}>
              <option value="road_legal">road_legal</option>
              <option value="needs_rto_approval">needs_rto_approval</option>
              <option value="off_road_only">off_road_only</option>
              <option value="">(Unset — draft only)</option>
            </Select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="p-legal-note" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Legal Note</label>
            <Input id="p-legal-note" value={legalNote} onChange={(e) => setLegalNote(e.target.value)} placeholder="Plain-language compliance context" />
          </div>

          <div>
            <label htmlFor="p-status" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Publish Status</label>
            <Select id="p-status" value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")}>
              <option value="published">published</option>
              <option value="draft">draft</option>
            </Select>
          </div>

          <div>
            <label htmlFor="p-sku" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">SKU *</label>
            <Input id="p-sku" required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="MG-NEW-001" className="font-mono uppercase" />
          </div>

          <div>
            <label htmlFor="p-finish" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Finish *</label>
            <Input id="p-finish" required value={finish} onChange={(e) => setFinish(e.target.value)} />
          </div>

          <div>
            <label htmlFor="p-colour" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Colour Name *</label>
            <Input id="p-colour" required value={colourName} onChange={(e) => setColourName(e.target.value)} />
          </div>

          <div>
            <label htmlFor="p-mrp" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">MRP (₹) *</label>
            <Input id="p-mrp" type="number" min="1" required value={mrpRupees} onChange={(e) => setMrpRupees(e.target.value)} className="font-mono" />
          </div>

          <div>
            <label htmlFor="p-price" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Selling Price (₹ incl. GST) *</label>
            <Input id="p-price" type="number" min="1" required value={priceRupees} onChange={(e) => setPriceRupees(e.target.value)} className="font-mono" />
          </div>

          <div>
            <label htmlFor="p-stock" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Stock Qty *</label>
            <Input id="p-stock" type="number" min="0" required value={stockQty} onChange={(e) => setStockQty(e.target.value)} className="font-mono" />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="p-img-file" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
              Upload Image (JPEG/PNG/WebP ≤ 5 MB, EXIF stripped)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-base)] px-4 text-xs font-semibold hover:bg-[var(--color-bg-elevated)]">
                <Upload className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                {uploading ? "Uploading…" : "Choose image file"}
                <input id="p-img-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleImageUpload} />
              </label>
              <span className="truncate font-mono text-[11px] text-[var(--color-text-muted)]">{imageUrl}</span>
            </div>
          </div>

          <div>
            <label htmlFor="p-hex" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Swatch Hex</label>
            <Input id="p-hex" value={colourHex} onChange={(e) => setColourHex(e.target.value)} className="font-mono" />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <Button type="submit" size="lg" disabled={saving || uploading} data-testid="save-product-btn">
              {saving ? "Saving…" : "Save Product"}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">HSN / GST</th>
              <th className="px-4 py-3 font-semibold">Legal</th>
              <th className="px-4 py-3 font-semibold text-right">Price</th>
              <th className="px-4 py-3 font-semibold text-right">Stock</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {products.map((p) => {
              const v = p.variants[0];
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--color-text-primary)]">{p.title}</p>
                    <p className="font-mono text-[11px] text-[var(--color-text-muted)]">
                      {p.category.name} · {v?.sku ?? "NO-SKU"} · {p.status}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--color-text-secondary)]">
                    {p.hsn_code} ({p.gst_rate}%)
                  </td>
                  <td className="px-4 py-3">
                    <LegalStatusBadge legalStatus={p.legal_status} verifiedAt={p.legal_status_verified_at} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {v ? formatINR(v.price_paise) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {p.variants.reduce((sum, item) => sum + item.stock_qty, 0)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/products/${p.slug}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                        aria-label={`View ${p.title}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--color-border-strong)] text-[var(--color-text-muted)] hover:text-[var(--color-legal-offroad)] cursor-pointer"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
