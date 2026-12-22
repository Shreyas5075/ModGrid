import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listAllFitments, listVehicleFlatOptions } from "@/lib/fitment/store";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminFitmentClient } from "@/components/admin/admin-fitment-client";

export const dynamic = "force-dynamic";

export default async function AdminFitmentPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");
  const [vehicles, fitments] = [listVehicleFlatOptions(), listAllFitments()];

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <AdminFitmentClient vehicles={vehicles} fitmentCount={fitments.length} />
    </AdminShell>
  );
}
