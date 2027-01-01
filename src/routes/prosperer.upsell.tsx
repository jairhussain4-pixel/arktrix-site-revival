import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosperer-upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosperer/upsell")({
  head: () => ({
    meta: [
      { title: "Un message privé pour vous — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");
        if (status && status !== "succeeded") {
          const retry = new URL("/prosperer", url.origin);
          for (const [k, v] of url.searchParams.entries()) {
            if (k !== "payment" && k !== "setup") retry.searchParams.set(k, v);
          }
          return Response.redirect(retry.toString(), 302);
        }
        return htmlResponse(html);
      },
    },
  },
});
