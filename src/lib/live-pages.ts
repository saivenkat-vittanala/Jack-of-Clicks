/** Pages captured from the live site; each one is loaded on demand by slug. */
export type LivePage = {
  title: string;
  description: string;
  bodyClass: string;
  html: string;
  /** Optional search extras a page can carry: its own address, the regions it targets and structured data. */
  canonical?: string;
  hreflang?: string[];
  jsonLd?: unknown[];
  /** The large image a visitor sees first, fetched early so the page paints sooner. */
  preloadImage?: string;
};

/** The interaction bundle; its name carries a hash of its content because browsers keep /assets files for a year. */
export const LIVE_SCRIPT = "/assets/live/site.49a53e51.js";

const modules = import.meta.glob<{ default: LivePage }>("../data/live/*.json");

export function hasLivePage(slug: string) {
  return `../data/live/${slug.replace(/\//g, "__")}.json` in modules;
}

/** Every captured page's address path, such as "/" or "/service/yoga". */
export function livePagePaths() {
  return Object.keys(modules)
    .map((key) => key.replace(/^.*\/|\.json$/g, "").replace(/__/g, "/"))
    .map((slug) => (slug === "index" ? "/" : `/${slug}`))
    .sort();
}

export async function loadLivePage(slug: string): Promise<LivePage | null> {
  const load = modules[`../data/live/${slug.replace(/\//g, "__")}.json`];
  if (!load) return null;
  return (await load()).default;
}

/** What a route hands to the browser: everything about the page except its markup. */
export type LivePageMeta = Omit<LivePage, "html"> & { slug: string };

const htmlBySlug = new Map<string, string>();

/**
 * Loads a page for a route. The markup is already in the HTML the server sends, so it is kept
 * here instead of being returned: route data is repeated inside the document, which would send it twice.
 */
export async function loadLivePageMeta(slug: string): Promise<LivePageMeta | null> {
  const page = await loadLivePage(slug);
  if (!page) return null;
  htmlBySlug.set(slug, page.html);
  const { html: _html, ...meta } = page;
  return { ...meta, slug };
}

/** The markup remembered by `loadLivePageMeta`; undefined in a browser that received the page from the server. */
export function liveHtml(slug: string) {
  return htmlBySlug.get(slug);
}

const SITE_URL = "https://jackofclicks.com";

/** Head tags for a page; every page names its own address so search engines index one copy of it. */
export function liveHead(page: Omit<LivePage, "html"> | undefined, path: string) {
  if (!page) return { meta: [{ title: "Page not found | Jackofclicks" }, { name: "robots", content: "noindex" }] };
  const meta = [
    { title: page.title },
    { property: "og:title", content: page.title },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
  if (page.description) meta.push({ name: "description", content: page.description }, { property: "og:description", content: page.description });
  const url = page.canonical ?? SITE_URL + path;
  meta.push({ property: "og:url", content: url });
  return {
    meta,
    links: [
      ...(page.preloadImage ? [{ rel: "preload", as: "image", href: page.preloadImage, fetchPriority: "high" as const }] : []),
      { rel: "canonical", href: url },
      ...(page.hreflang ?? []).map((hrefLang) => ({ rel: "alternate", hrefLang, href: url })),
    ],
    scripts: (page.jsonLd ?? []).map((item) => ({ type: "application/ld+json", children: JSON.stringify(item) })),
  };
}
