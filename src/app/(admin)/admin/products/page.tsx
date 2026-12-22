import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listCategories, listProducts } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminProductsClient } from "@/components/admin/admin-products-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");

  const [products, categories] = await Promise.all([
    listProducts({ includeDrafts: true }),
    listCategories(),
  ]);

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <AdminProductsClient initialProducts={products} categories={categories} />
    </AdminShell>
  );
}
