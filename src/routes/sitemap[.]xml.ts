import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { livePagePaths } from "@/lib/live-pages";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";

const BASE_URL = "https://jackofclicks.com";

// Captured pages left out because another page carries the same content.
const DUPLICATE_PATHS = new Set(["/services/wikipedia-page-creation-singapore-2"]);

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // The captured pages are all served by the catch-all route, one per page file.
        if (isSitemapRouteIncluded(router.routesById["/$"])) {
          for (const pagePath of livePagePaths()) {
            if (pagePath === "/" || DUPLICATE_PATHS.has(pagePath)) continue;
            const location = router.buildLocation({
              to: "/$",
              params: { _splat: pagePath.slice(1) },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, "/$");
            if (path) entries.push({ path });
          }
        }
        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
