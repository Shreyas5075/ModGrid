import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { importFitmentsFromCsv } from "@/lib/fitment/store";

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let csvText = "";
  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const fd = await request.formData();
    const file = fd.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "CSV file is required." }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "CSV must be ≤ 2 MB." }, { status: 400 });
    }
    csvText = await file.text();
  } else {
    const body = (await request.json().catch(() => null)) as { csv?: string } | null;
    csvText = body?.csv ?? "";
  }

  if (!csvText.trim()) {
    return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
  }

  const report = importFitmentsFromCsv(csvText, admin.email);
  return NextResponse.json(report);
}
