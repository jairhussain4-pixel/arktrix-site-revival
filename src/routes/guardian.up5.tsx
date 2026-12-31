import { createFileRoute } from "@tanstack/react-router";
import html from "@/guardian/pages/up5.html?raw";
import { guardianHtmlResponse } from "@/guardian/render";

export const Route = createFileRoute("/guardian/up5")({
  head: () => ({
    meta: [
      { title: "The Guardian Angel Message - up5" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Guardian Angel Message - up5" },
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
