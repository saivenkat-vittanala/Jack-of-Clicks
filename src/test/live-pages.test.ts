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
  it("points footer links at homepage sections and matching pages", async () => {
    const home = await loadLivePage("index");
    const inner = await loadLivePage("faq");
    for (const id of ["about", "team", "contact"]) expect(home?.html).toContain(`id="${id}"`);
    for (const page of [home, inner]) {
      const footer = page?.html.slice(page.html.indexOf("<footer")) ?? "";
      for (const href of ["/#about", "/#team", "/#contact", "/magazine", "/case-studies", "/services"]) {
        expect(footer).toContain(`href="${href}"`);
      }
      expect(footer).not.toContain('href="/about"');
    }
  });
});
