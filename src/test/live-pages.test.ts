import { describe, expect, it } from "vitest";
import { hasLivePage, livePagePaths, loadLivePage } from "@/lib/live-pages";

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
  it("targets India, Singapore and Dubai on the Wikipedia page creation page", async () => {
    const page = await loadLivePage("services/wikipedia-page-creation");
    expect(page?.html.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const market of ["India", "Singapore", "Dubai"]) {
      expect(page?.title).toContain(market);
      expect(page?.description).toContain(market);
    }
    expect(page?.canonical).toBe("https://jackofclicks.com/services/wikipedia-page-creation");
  });
  it("describes the real services in every title and names no other company", async () => {
    for (const path of livePagePaths()) {
      const page = await loadLivePage(path === "/" ? "index" : path.slice(1));
      expect(page?.title).toContain("Jackofclicks");
      expect(page?.title).not.toContain("IT services");
      expect(page?.html).not.toMatch(/97Display|Garseo|IT services a fast-growing/);
    }
  });
  it("has one page per target market with its own heading, address and region", async () => {
    const markets = { singapore: ["Singapore", "en-SG"], dubai: ["Dubai", "en-AE"], india: ["India", "en-IN"] } as const;
    for (const [slug, [name, lang]] of Object.entries(markets)) {
      const page = await loadLivePage(`digital-marketing-agency-${slug}`);
      expect(page?.html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(page?.title).toContain(name);
      expect(page?.description).toContain(name);
      expect(page?.canonical).toBe(`https://jackofclicks.com/digital-marketing-agency-${slug}`);
      expect(page?.hreflang).toEqual([lang]);
    }
    expect((await loadLivePage("index"))?.html).toContain('href="/digital-marketing-agency-dubai"');
  });
  it.each([
    ["india", "India", ["SEO services in Chennai", "SEO services in Hyderabad", "Digital marketing training"]],
    ["singapore", "Singapore", ["SEO services in Singapore", "Multilingual SEO in Singapore", "B2B demand generation & SEM"]],
    ["dubai", "Dubai", ["SEO services in Dubai & UAE", "Lead generation & performance marketing", "Online reputation management"]],
  ])("has a tailored service enquiry form for %s", async (slug, market, services) => {
    const page = await loadLivePage(`digital-marketing-agency-${slug}`);
    expect(page?.html.match(/class="wpcf7-form market-inquiry-form"/g)).toHaveLength(1);
    expect(page?.html).toContain(`aria-label="${market} service enquiry"`);
    expect(page?.html).toContain('name="your-subject"');
    for (const service of services) {
      const value = `${market} — ${service}`.replaceAll("&", "&amp;");
      expect(page?.html).toContain(`value="${value}"`);
    }
  });
  it("shows case study cards without the academy link", async () => {
    const page = await loadLivePage("case-studies");
    const html = page?.html ?? "";
    expect(html).not.toContain('href="/edu"');
    expect(html).toContain('href="/paid-search-audit-case-study"');
    expect(html.match(/class="jc-card[ "]/g)?.length ?? 0).toBeGreaterThanOrEqual(12);
  });
});
