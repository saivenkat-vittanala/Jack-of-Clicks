import { createFileRoute, notFound } from "@tanstack/react-router";
import { LivePageView } from "@/components/live-page";
import { liveHead, loadLivePageMeta } from "@/lib/live-pages";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: async () => {
    const page = await loadLivePageMeta("index");
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => liveHead(loaderData, "/"),
  component: Index,
});

function Index() {
  return <LivePageView page={Route.useLoaderData()} />;
}
