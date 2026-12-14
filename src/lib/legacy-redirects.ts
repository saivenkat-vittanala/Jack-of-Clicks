import { hasLivePage } from "./live-pages";

/** Query values the old site added to addresses; they never change what a page shows. */
export const LEGACY_QUERY_KEYS = ["j", "replytocom"];

/**
 * Where an address from the old site lives now, or null when the address is current
 * (or was never a public page). Takes a path without its trailing slash.
 */
export function legacyRedirect(path: string): string | null {
  const feed = path.match(/^(.*)\/feed$/);
  if (feed) {
    const page = feed[1] ?? "";
    if (page && hasLivePage(page.slice(1))) return page;
    return legacyRedirect(page) ?? "/magazine";
  }
  if (/^\/(tag|category|author)(\/|$)/.test(path) || path === "/comments") return "/magazine";
  if (/^\/blog-standard\/page\/\d+$/.test(path)) return "/blog-standard";
  if (/^\/portfolio(-\d+|-category)?(\/|$)/.test(path)) return "/case-studies";
  if (/^\/home(-\d+)?(-one-page)?$/.test(path)) return "/";
  if (path === "/edu") return "/case-studies/edu";
  if (path === "/service") return "/services";
  if (path === "/aeo-blueprint-to-ai-search-visibility") return "/services/aeo-blueprint-to-ai-search-visibility";
  return null;
}

/** The permanent address for a requested URL, or null when it is already the right one. */
export function permanentLocation(url: URL): string | null {
  const trimmed = url.pathname.replace(/\/+$/, "") || "/";
  const path = legacyRedirect(trimmed) ?? trimmed;
  const params = new URLSearchParams(url.search);
  for (const key of LEGACY_QUERY_KEYS) params.delete(key);
  const search = params.toString();
  const target = path + (search ? `?${search}` : "");
  return target === url.pathname + url.search ? null : target;
}
