import { createFileRoute } from "@tanstack/react-router";
import { OriginalSite } from "@/components/original-site";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Jackofclicks | SEO & Digital Marketing" },
    { name: "description", content: "Expert SEO and digital marketing services from Jackofclicks. Explore our services, team, and SEO packages." },
    { property: "og:title", content: "Jackofclicks | SEO & Digital Marketing" },
    { property: "og:description", content: "Expert SEO and digital marketing services, team, and SEO packages." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <OriginalSite />;
}
