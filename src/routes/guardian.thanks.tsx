import { createFileRoute } from "@tanstack/react-router";
import html from "@/guardian/pages/thanks.html?raw";
import { guardianHtmlResponse } from "@/guardian/render";

export const Route = createFileRoute("/guardian/thanks")({
  head: () => ({
    meta: [
      { title: "The Guardian Angel Message - thanks" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Guardian Angel Message - thanks" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => guardianHtmlResponse(html, request.method),
      HEAD: ({ request }) => guardianHtmlResponse(html, request.method),
    },
  },
});
