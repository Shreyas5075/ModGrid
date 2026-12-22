import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const SAFE_FILENAME = /^[0-9]+-[a-f0-9]+\.(webp|jpg|png)$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const { name } = await context.params;
  if (!SAFE_FILENAME.test(name)) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }
  const filePath = path.join(process.cwd(), ".local-data", "uploads", name);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const buf = fs.readFileSync(filePath);
  const contentType = name.endsWith(".png")
    ? "image/png"
    : name.endsWith(".jpg")
      ? "image/jpeg"
      : "image/webp";

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
