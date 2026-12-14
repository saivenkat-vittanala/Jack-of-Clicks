import { describe, expect, it } from "vitest";
import { advisorInputSchema, MAX_QUERIES, parsePerformanceTable, topRows } from "@/lib/seo-advisor";

describe("SEO advisor data", () => {
  it("reads a Search Console CSV export, including percent CTR and quoted names", () => {
    const rows = parsePerformanceTable(
      '\uFEFFTop queries,Clicks,Impressions,CTR,Position\r\nwikipedia page creation services,12,390,3.08%,8.4\r\n"seo, aeo and geo",0,"1,200",0%,21.5\r\n',
    );
    expect(rows).toEqual([
      { key: "wikipedia page creation services", clicks: 12, impressions: 390, ctr: 3.08, position: 8.4 },
      { key: "seo, aeo and geo", clicks: 0, impressions: 1200, ctr: 0, position: 21.5 },
    ]);
  });
  it("reads rows pasted from the report table and skips lines without numbers", () => {
    const rows = parsePerformanceTable("https://jackofclicks.com/\t5\t100\t5%\t11.2\nnot a data row\n");
    expect(rows).toEqual([{ key: "https://jackofclicks.com/", clicks: 5, impressions: 100, ctr: 5, position: 11.2 }]);
  });
  it("keeps the rows with the most impressions when an export is over the limit", () => {
    const rows = Array.from({ length: MAX_QUERIES + 30 }, (_, i) => ({
      key: `q${i}`,
      clicks: 0,
      impressions: i,
      ctr: 0,
      position: 10,
    }));
    const kept = topRows(rows, MAX_QUERIES);
    expect(kept).toHaveLength(MAX_QUERIES);
    expect(kept[0]?.key).toBe(`q${MAX_QUERIES + 29}`);
    expect(kept.at(-1)?.key).toBe("q30");
  });
  it("refuses an analysis with no data or more rows than the limit", () => {
    expect(advisorInputSchema.safeParse({ period: "", queries: [], pages: [] }).success).toBe(false);
    const row = { key: "q", clicks: 1, impressions: 1, ctr: 1, position: 1 };
    expect(advisorInputSchema.safeParse({ period: "", queries: Array(MAX_QUERIES + 1).fill(row), pages: [] }).success).toBe(false);
    expect(advisorInputSchema.safeParse({ period: "Last 28 days", queries: [row], pages: [] }).success).toBe(true);
  });
});
