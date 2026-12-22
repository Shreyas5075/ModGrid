import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listAllOrders } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminOrdersClient } from "@/components/admin/admin-orders-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");
  const orders = await listAllOrders();

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <AdminOrdersClient initialOrders={orders} />
    </AdminShell>
  );
}
