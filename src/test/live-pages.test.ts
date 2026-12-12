import { describe, expect, it } from "vitest";
import { hasLivePage, loadLivePage } from "@/lib/live-pages";

describe("live pages", () => {
  it("serves the homepage without the removed packages table", async () => {
    const page = await loadLivePage("index");
    expect(page?.html).toContain("pxl-wapper");
    expect(page?.html).not.toContain("SEO PACKAGES");
  });
  it("resolves nested slugs and rejects unknown ones", () => {
    expect(hasLivePage("service/yoga")).toBe(true);
    expect(hasLivePage("does-not-exist")).toBe(false);
  });
});
