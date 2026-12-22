import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listModerationQueue } from "@/lib/trust/store";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminModerationClient } from "@/components/admin/admin-moderation-client";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");
  const queue = listModerationQueue();

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <AdminModerationClient initialPhotos={queue.photos} initialReviews={queue.reviews} />
    </AdminShell>
  );
}
