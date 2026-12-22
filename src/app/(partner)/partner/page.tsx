import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listBookings } from "@/lib/workshops/store";
import { AdminShell } from "@/components/admin/admin-shell";
import { PartnerDashboardClient } from "@/components/partner/partner-dashboard-client";

export const dynamic = "force-dynamic";

export default async function PartnerPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");
  const bookings = listBookings();

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <PartnerDashboardClient initialBookings={bookings} />
    </AdminShell>
  );
}
