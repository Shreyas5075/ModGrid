import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

export const AI_SUPPORTED_PRODUCT_SLUGS = new Set([
  "oem-style-boot-lip-spoiler-swift",
  "rear-diffuser-fin-trim-creta-fl",
  "blackout-dechrome-window-trim-virtus",
  "hinge-stone-guard-pack-thar",
  "rain-visor-smoked-set-nexon",
  "3d-tpe-floor-mats-swift-gen4",
  "3d-tpe-floor-mats-creta-fl",
  "7d-quilted-floor-mats-thar-3d",
  "bi-led-fog-projector-kit-3inch",
  "brushed-alloy-sport-pedal-set-mt",
]); // Strictly 10 supported products

export interface AiPreviewRecord {
  id: string;
  product_slug: string;
  upload_filename: string;
  output_filename: string;
  provider: "mock" | "remote";
  model_name: string;
  estimated_cost_paise: number;
  consent_given_at: string;
  expires_at: string;
  deleted_at: string | null;
  created_at: string;
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const AI_DIR = path.join(DATA_DIR, "uploads");
const LOG_FILE = path.join(DATA_DIR, "ai-previews.json");

function readLogs(): AiPreviewRecord[] {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(LOG_FILE)) return [];
  return JSON.parse(fs.readFileSync(LOG_FILE, "utf8")) as AiPreviewRecord[];
}

function writeLogs(rows: AiPreviewRecord[]) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(LOG_FILE, JSON.stringify(rows, null, 2), "utf8");
}

export async function generateWatermarkedMockPreview(rawBuf: Buffer): Promise<Buffer> {
  const watermarkSvg = Buffer.from(`
    <svg width="960" height="90" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="960" height="90" fill="rgba(11,13,16,0.72)"/>
      <text x="28" y="56" font-family="Arial, sans-serif" font-size="28" font-weight="700" fill="#FF6224">
        AI PREVIEW — INDICATIVE ONLY (ModGrid)
      </text>
    </svg>
  `);

  return sharp(rawBuf)
    .rotate()
    .resize({ width: 960, withoutEnlargement: true })
    .composite([{ input: watermarkSvg, gravity: "south" }])
    .webp({ quality: 80 })
    .toBuffer();
}

export async function createAiPreviewJob(params: {
  rawImageBuffer: Buffer;
  productSlug: string;
  consent: boolean;
  retentionDays?: number;
}): Promise<AiPreviewRecord> {
  if (!params.consent) throw new Error("Explicit photo consent is required.");
  if (!AI_SUPPORTED_PRODUCT_SLUGS.has(params.productSlug)) {
    throw new Error("AI preview is enabled for 10 selected products only.");
  }

  fs.mkdirSync(AI_DIR, { recursive: true });
  const now = new Date();
  const retention = params.retentionDays ?? Number(process.env.AI_PREVIEW_RETENTION_DAYS || 30);
  const expiresAt = new Date(now.getTime() + retention * 24 * 60 * 60 * 1000);

  // Strip EXIF & watermark
  const cleanUpload = await sharp(params.rawImageBuffer)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  const watermarked = await generateWatermarkedMockPreview(cleanUpload);
  const uploadName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  const outputName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;

  fs.writeFileSync(path.join(AI_DIR, uploadName), cleanUpload);
  fs.writeFileSync(path.join(AI_DIR, outputName), watermarked);

  const rec: AiPreviewRecord = {
    id: `aip-${crypto.randomBytes(6).toString("hex")}`,
    product_slug: params.productSlug,
    upload_filename: uploadName,
    output_filename: outputName,
    provider: process.env.AI_PREVIEW_PROVIDER === "remote" && process.env.AI_PREVIEW_API_KEY ? "remote" : "mock",
    model_name: process.env.AI_PREVIEW_MODEL || "mock-watermark-v1",
    estimated_cost_paise: process.env.AI_PREVIEW_PROVIDER === "remote" ? 350 : 0,
    consent_given_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    deleted_at: null,
    created_at: now.toISOString(),
  };

  const rows = readLogs();
  rows.unshift(rec);
  writeLogs(rows);
  return rec;
}

export function deleteAiPreviewById(id: string): boolean {
  const rows = readLogs();
  const rec = rows.find((r) => r.id === id);
  if (!rec) return false;
  for (const name of [rec.upload_filename, rec.output_filename]) {
    const target = path.join(AI_DIR, name);
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
  rec.deleted_at = new Date().toISOString();
  writeLogs(rows);
  return true;
}

export function purgeExpiredAiPreviews(): number {
  const rows = readLogs();
  const now = Date.now();
  let purged = 0;
  for (const rec of rows) {
    if (!rec.deleted_at && new Date(rec.expires_at).getTime() <= now) {
      for (const name of [rec.upload_filename, rec.output_filename]) {
        const target = path.join(AI_DIR, name);
        if (fs.existsSync(target)) fs.unlinkSync(target);
      }
      rec.deleted_at = new Date().toISOString();
      purged += 1;
    }
  }
  writeLogs(rows);
  return purged;
}
