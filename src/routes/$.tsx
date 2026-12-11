import { createFileRoute } from "@tanstack/react-router";
import { OriginalSite } from "@/components/original-site";
import pages from "@/data/pages.json";

export const Route = createFileRoute("/$")({
  head: ({ params }) => {
    const page = pages.find(p => p.slug === params._splat?.replace(/\/$/, ""));
    const title = `${page?.title || "Services"} | Jackofclicks`;
    const description = `${page?.title || "SEO services"} from Jackofclicks, your SEO and digital marketing partner.`;
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  component: Page,
});
function Page() { const { _splat } = Route.useParams(); return <OriginalSite slug={(_splat || "").replace(/\/$/, "")} />; }