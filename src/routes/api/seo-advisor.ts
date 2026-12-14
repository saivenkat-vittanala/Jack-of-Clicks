import { createFileRoute } from "@tanstack/react-router";

import { livePagePaths } from "@/lib/live-pages";
import { advisorInputSchema, STREAM_ERROR_MARK } from "@/lib/seo-advisor";

// Streams the advisor's answer to the signed-in owner's browser as it is written.
export const Route = createFileRoute("/api/seo-advisor")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { advisorErrorMessage, streamSeoPlan, supabaseForRequest } = await import("@/lib/seo-advisor.server");
        const supabase = await supabaseForRequest(request);
        if (!supabase) return new Response("Sign in to use the SEO advisor.", { status: 401 });
        const { data: allowed, error } = await supabase.rpc("claim_owner_role");
        if (error || allowed !== true) return new Response("This account cannot use the SEO advisor.", { status: 403 });

        const input = advisorInputSchema.safeParse(await request.json().catch(() => null));
        if (!input.success) return new Response("The search data could not be read.", { status: 400 });

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const piece of streamSeoPlan(input.data, livePagePaths())) {
                controller.enqueue(encoder.encode(piece));
              }
            } catch (failure) {
              // Headers are already sent, so the failure travels at the end of the stream.
              controller.enqueue(encoder.encode(STREAM_ERROR_MARK + advisorErrorMessage(failure)));
            }
            controller.close();
          },
        });
        return new Response(body, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
