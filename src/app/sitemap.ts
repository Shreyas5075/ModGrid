import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://modgrid.in";
  const products = await listProducts();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/garage`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/workshops`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/legal-guide`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/policies/shipping`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/policies/returns`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/policies/fitment-guarantee`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/policies/privacy`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/policies/terms`, changeFrequency: "monthly", priority: 0.4 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(p.updated_at),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...productRoutes];
}
