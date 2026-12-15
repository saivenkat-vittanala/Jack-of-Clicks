import { describe, expect, it } from "vitest";
import { hasLivePage, liveHead, livePagePaths, loadLivePage } from "@/lib/live-pages";
import { permanentLocation } from "@/lib/legacy-redirects";

describe("live pages", () => {
  it("links shared files whose names match their content, so a year-long browser cache never serves a stale copy", async () => {
    const { createHash } = await import("node:crypto");
    const { readFileSync } = await import("node:fs");
    const { LIVE_SCRIPT } = await import("@/lib/live-pages");
    const seen = new Set([LIVE_SCRIPT]);
    for (const path of livePagePaths()) {
      const page = await loadLivePage(path === "/" ? "index" : path.slice(1));
      expect(page?.html).not.toContain('"/live/');
      for (const match of page?.html.matchAll(/"(\/assets\/live\/[^"]+)"/g) ?? []) seen.add(match[1] ?? "");
    }
    expect(seen.size).toBe(3);
    for (const file of seen) {
      const hash = createHash("sha256").update(readFileSync(`public${file}`)).digest("hex").slice(0, 8);
      expect(file.split(".").at(-2)).toBe(hash);
    }
  });
  it("names icon-only social links and loads fonts with a single request", async () => {
    for (const path of livePagePaths()) {
      const page = await loadLivePage(path === "/" ? "index" : path.slice(1));
      expect(page?.html.match(/fonts\.googleapis\.com/g)).toHaveLength(1);
      for (const match of page?.html.matchAll(/<a\b([^>]*)>\s*<i [^>]*class="fab [^>]*><\/i>\s*<\/a>/g) ?? []) {
        expect(match[1]).toContain("aria-label=");
      }
      // A link or button that holds no words (an icon, a picture or nothing at all) must still carry a name.
      for (const match of page?.html.matchAll(/<a\b([^>]*\bhref="[^"]*"[^>]*)>((?:(?!<\/a>)[\s\S])*)<\/a>/g) ?? []) {
        const words = (match[2] ?? "").replace(/<[^>]+>/g, "").trim();
        const named = /aria-label="[^"]+"/.test(match[1] ?? "") || /<img[^>]*alt="[^"]+"/.test(match[2] ?? "");
        expect(words !== "" || named, `${path}: ${match[0].slice(0, 120)}`).toBe(true);
      }
      expect(page?.html).not.toContain('class="search-submit">');
    }
  });
  it("hands routes a page without its markup, so the document carries the markup once", async () => {
    const { liveHtml, loadLivePageMeta } = await import("@/lib/live-pages");
    const meta = await loadLivePageMeta("index");
    expect(meta && "html" in meta).toBe(false);
    expect(meta?.bodyClass).toBeTruthy();
    expect(liveHtml("index")).toContain("pxl-wapper");
  });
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
      for (const href of ["/about-us", "/#team", "/#contact", "/magazine", "/case-studies", "/services"]) {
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
  it("links only to pages that exist", async () => {
    const known = new Set([...livePagePaths(), "/about"]);
    for (const path of livePagePaths()) {
      const page = await loadLivePage(path === "/" ? "index" : path.slice(1));
      for (const [, href] of page?.html.matchAll(/<a\b[^>]*?href="(\/[^"#?]*)/g) ?? []) {
        if (href?.startsWith("//")) continue;
        expect(known, `${path} links to ${href}`).toContain(href === "/" ? "/" : href?.replace(/\/+$/, ""));
      }
    }
  });
  it("gives every page a description and its own address for search engines", async () => {
    for (const path of livePagePaths()) {
      const page = await loadLivePage(path === "/" ? "index" : path.slice(1));
      expect(page?.description.length, path).toBeGreaterThan(50);
      const canonical = liveHead(page ?? undefined, path).links?.find((link) => link.rel === "canonical")?.href;
      expect(canonical).toBe(page?.canonical ?? `https://jackofclicks.com${path}`);
    }
  });
  it.each([
    ["/tag/ranking/", "/magazine"],
    ["/author/techneel23/page/2/", "/magazine"],
    ["/category/marketing/feed/", "/magazine"],
    ["/comments/feed/", "/magazine"],
    ["/portfolio/maugli-wear-fashion-website-design/", "/case-studies"],
    ["/portfolio-category/branding/", "/case-studies"],
    ["/portfolio-2/", "/case-studies"],
    ["/home-5-one-page", "/"],
    ["/home/", "/"],
    ["/blog-standard/page/3/", "/blog-standard"],
    ["/why-great-ux-isnt-always-great-design/feed/", "/why-great-ux-isnt-always-great-design"],
    ["/service/yoga/", "/service/yoga"],
    ["/?j=423830221", "/"],
    ["/faq?replytocom=2", "/faq"],
  ])("moves the old address %s permanently to %s", (from, to) => {
    expect(permanentLocation(new URL(from, "https://jackofclicks.com"))).toBe(to);
  });
  it("leaves current addresses alone", () => {
    for (const path of ["/", "/service/yoga", "/magazine", "/wp-admin/setup-config.php", "/seo-advisor"]) {
      expect(permanentLocation(new URL(path, "https://jackofclicks.com"))).toBeNull();
    }
  });
});
