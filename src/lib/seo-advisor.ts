import { z } from "zod";

/** Limits on what one analysis may send to the model. */
export const MAX_QUERIES = 250;
export const MAX_PAGES = 150;

export const performanceRowSchema = z.object({
  key: z.string().trim().min(1).max(300),
  clicks: z.number().finite().min(0),
  impressions: z.number().finite().min(0),
  ctr: z.number().finite().min(0).max(100),
  position: z.number().finite().min(0).max(1000),
});
export type PerformanceRow = z.infer<typeof performanceRowSchema>;

export const advisorInputSchema = z
  .object({
    period: z.string().trim().max(80),
    queries: z.array(performanceRowSchema).max(MAX_QUERIES),
    pages: z.array(performanceRowSchema).max(MAX_PAGES),
  })
  .refine((input) => input.queries.length + input.pages.length > 0, "Add search or page data first.");
export type AdvisorInput = z.infer<typeof advisorInputSchema>;

export const recommendationSchema = z.object({
  priority: z.number().int().min(1).max(50),
  title: z.string().min(1).max(200),
  category: z.enum(["title_and_description", "content", "new_page", "internal_links", "technical", "other"]),
  target: z.string().max(400),
  evidence: z.string().max(1200),
  action: z.string().min(1).max(2000),
  impact: z.enum(["high", "medium", "low"]),
  effort: z.enum(["low", "medium", "high"]),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const advisorReportSchema = z.object({
  summary: z.string().min(1).max(3000),
  recommendations: z.array(recommendationSchema).min(1).max(20),
});
export type AdvisorReport = z.infer<typeof advisorReportSchema>;

export const saveReportSchema = advisorReportSchema.extend({
  period: z.string().trim().max(80),
  queryCount: z.number().int().min(0).max(MAX_QUERIES),
  pageCount: z.number().int().min(0).max(MAX_PAGES),
});

/** Marks the start of an error message at the end of the streamed answer. */
export const STREAM_ERROR_MARK = "\u001e";

function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      cells.push(cell);
      cell = "";
    } else cell += char;
  }
  cells.push(cell);
  return cells.map((value) => value.trim());
}

function toNumber(value: string | undefined): number {
  const cleaned = (value ?? "").replace(/[%\s,]/g, "");
  const parsed = cleaned === "" ? Number.NaN : Number(cleaned);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Reads a Search Console "Queries" or "Pages" export (CSV, or rows pasted from the report table).
 * Columns are matched by their header names; without a header the usual order is assumed:
 * name, clicks, impressions, CTR, position.
 */
export function parsePerformanceTable(text: string): PerformanceRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  const first = lines[0];
  if (first === undefined) return [];
  const delimiter = first.includes("\t") ? "\t" : ",";
  const header = splitLine(first, delimiter).map((cell) => cell.toLowerCase());
  const hasHeader = Number.isNaN(toNumber(header[1]));
  const column = (name: string, fallback: number) => {
    const index = hasHeader ? header.findIndex((cell) => cell.includes(name)) : -1;
    return index === -1 ? fallback : index;
  };
  const columns = {
    clicks: column("click", 1),
    impressions: column("impression", 2),
    ctr: column("ctr", 3),
    position: column("position", 4),
  };
  const rows: PerformanceRow[] = [];
  for (const line of hasHeader ? lines.slice(1) : lines) {
    const cells = splitLine(line, delimiter);
    const row = performanceRowSchema.safeParse({
      key: cells[0],
      clicks: toNumber(cells[columns.clicks]),
      impressions: toNumber(cells[columns.impressions]),
      ctr: toNumber(cells[columns.ctr]),
      position: toNumber(cells[columns.position]),
    });
    if (row.success) rows.push(row.data);
  }
  return rows;
}

/** Keeps the rows with the most impressions, so large exports stay within the analysis limit. */
export function topRows(rows: PerformanceRow[], limit: number): PerformanceRow[] {
  return [...rows].sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks).slice(0, limit);
}
