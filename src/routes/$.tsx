import { createFileRoute, notFound } from "@tanstack/react-router";
import { LivePageView } from "@/components/live-page";
import { liveHead, loadLivePage } from "@/lib/live-pages";

export const Route = createFileRoute("/$")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    const page = await loadLivePage((params._splat || "").replace(/^\/+|\/+$/g, ""));
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData, params }) => liveHead(loaderData, `/${(params._splat || "").replace(/^\/+|\/+$/g, "")}`),
  component: Page,
});

function Page() {
  return <LivePageView page={Route.useLoaderData()} />;
}
