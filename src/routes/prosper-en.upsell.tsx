import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosper-en-upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosper-en/upsell")({
  head: () => ({
    meta: [
      { title: "90-Day Faith & Abundance Activation Plan — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");
        if (status && status !== "succeeded") {
          const retry = new URL("/prosper-en", url.origin);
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
