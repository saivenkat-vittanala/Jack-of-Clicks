import { createFileRoute } from "@tanstack/react-router";

import { SeoAdvisorPage } from "@/components/seo-advisor";

export const Route = createFileRoute("/_authenticated/seo-advisor")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "SEO advisor | Jackofclicks" },
      { name: "description", content: "Private tool that turns Search Console data into prioritized SEO improvements." },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Syne:wght@600;700&display=swap" }],
  }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  return <SeoAdvisorPage user={user} />;
}
