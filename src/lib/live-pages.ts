/** Pages captured from the live site; each one is loaded on demand by slug. */
export type LivePage = { title: string; description: string; bodyClass: string; html: string };

const modules = import.meta.glob<{ default: LivePage }>("../data/live/*.json");

export function hasLivePage(slug: string) {
  return `../data/live/${slug.replace(/\//g, "__")}.json` in modules;
}

export async function loadLivePage(slug: string): Promise<LivePage | null> {
  const load = modules[`../data/live/${slug.replace(/\//g, "__")}.json`];
  if (!load) return null;
  return (await load()).default;
}

export function liveHead(page: LivePage | undefined) {
  if (!page) return { meta: [{ title: "Page not found | Jackofclicks" }, { name: "robots", content: "noindex" }] };
  const meta = [
    { title: page.title },
    { property: "og:title", content: page.title },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
  if (page.description) meta.push({ name: "description", content: page.description }, { property: "og:description", content: page.description });
  return { meta };
}
