import { createFileRoute, notFound } from "@tanstack/react-router";
import { LivePageView } from "@/components/live-page";
import { liveHead, loadLivePageMeta } from "@/lib/live-pages";

export const Route = createFileRoute("/$")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    const page = await loadLivePageMeta((params._splat || "").replace(/^\/+|\/+$/g, ""));
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData, params }) => liveHead(loaderData, `/${(params._splat || "").replace(/^\/+|\/+$/g, "")}`),
  component: Page,
});

function Page() {
  const page = Route.useLoaderData();
  return <LivePageView key={page.slug} page={page} />;
}
