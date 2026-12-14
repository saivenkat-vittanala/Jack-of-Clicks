import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address people still visit; the page itself lives at /about-us.
export const Route = createFileRoute("/about")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/$", params: { _splat: "about-us" }, statusCode: 301 });
  },
});
