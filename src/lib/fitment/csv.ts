import { z } from "zod";

const fitmentCsvRowSchema = z.object({
  product_slug: z.string().trim().min(2),
  generation_slug: z.string().trim().min(2),
  compatibility_status: z.enum(["verified", "unverified", "incompatible"]),
  fitment_notes: z.string().trim().max(280).optional().default(""),
  requires_drilling: z
    .string()
    .trim()
    .optional()
    .default("false")
    .transform((v) => v.toLowerCase() === "true" || v === "1" || v.toLowerCase() === "yes"),
});

export type ValidFitmentCsvRow = z.infer<typeof fitmentCsvRowSchema>;

export interface CsvRowError {
  row_number: number;
  error: string;
  raw_row: string;
}

export interface FitmentCsvParseResult {
  total_rows: number;
  valid_rows: ValidFitmentCsvRow[];
  errors: CsvRowError[];
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseFitmentCsv(params: {
  csvText: string;
  knownProductSlugs: Set<string>;
  knownGenerationSlugs: Set<string>;
}): FitmentCsvParseResult {
  const lines = params.csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      total_rows: 0,
      valid_rows: [],
      errors: [{ row_number: 1, error: "CSV file is empty.", raw_row: "" }],
    };
  }

  const headers = splitCsvLine(lines[0]!).map((h) => h.trim().toLowerCase());
  const required = ["product_slug", "generation_slug", "compatibility_status"];
  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    return {
      total_rows: lines.length - 1,
      valid_rows: [],
      errors: [
        {
          row_number: 1,
          error: `Missing required header column(s): ${missing.join(", ")}`,
          raw_row: lines[0]!,
        },
      ],
    };
  }

  const validRows: ValidFitmentCsvRow[] = [];
  const errors: CsvRowError[] = [];
  const seenKeys = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i]!;
    const cols = splitCsvLine(raw);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });

    const parsed = fitmentCsvRowSchema.safeParse(obj);
    if (!parsed.success) {
      errors.push({
        row_number: i + 1,
        error: parsed.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`).join("; "),
        raw_row: raw,
      });
      continue;
    }

    const row = parsed.data;
    if (!params.knownProductSlugs.has(row.product_slug)) {
      errors.push({
        row_number: i + 1,
        error: `Unknown product_slug "${row.product_slug}"`,
        raw_row: raw,
      });
      continue;
    }
    if (!params.knownGenerationSlugs.has(row.generation_slug)) {
      errors.push({
        row_number: i + 1,
        error: `Unknown generation_slug "${row.generation_slug}"`,
        raw_row: raw,
      });
      continue;
    }

    const dedupeKey = `${row.product_slug}::${row.generation_slug}`;
    if (seenKeys.has(dedupeKey)) {
      errors.push({
        row_number: i + 1,
        error: `Duplicate fitment pair (${row.product_slug}, ${row.generation_slug})`,
        raw_row: raw,
      });
      continue;
    }
    seenKeys.add(dedupeKey);
    validRows.push(row);
  }

  return {
    total_rows: lines.length - 1,
    valid_rows: validRows,
    errors,
  };
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildErrorReportCsv(errors: CsvRowError[]): string {
  const header = "row_number,error,raw_row";
  const rows = errors.map(
    (e) => `${e.row_number},${csvEscape(e.error)},${csvEscape(e.raw_row)}`,
  );
  return [header, ...rows].join("\n");
}

export function buildFitmentExportCsv(
  rows: Array<{
    product_slug: string;
    generation_slug: string;
    compatibility_status: string;
    fitment_notes: string;
    requires_drilling: boolean;
  }>,
): string {
  const header =
    "product_slug,generation_slug,compatibility_status,fitment_notes,requires_drilling";
  const body = rows.map(
    (r) =>
      `${csvEscape(r.product_slug)},${csvEscape(r.generation_slug)},${csvEscape(r.compatibility_status)},${csvEscape(r.fitment_notes)},${r.requires_drilling}`,
  );
  return [header, ...body].join("\n");
}
