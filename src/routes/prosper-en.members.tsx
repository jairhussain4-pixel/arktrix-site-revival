import { createFileRoute } from "@tanstack/react-router";

// Same Oferta 1 members app. Query string (sck / UTMs) is preserved.
export const Route = createFileRoute("/prosper-en/members")({
  head: () => ({
    meta: [
      { title: "Members Area — Seed of Faith | Time to Prosperity" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const dest = new URL("/members", url.origin);
        dest.search = url.search;
        return Response.redirect(dest.toString(), 302);
      },
    },
  },
});
