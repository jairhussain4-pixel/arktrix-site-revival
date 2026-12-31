import { createFileRoute } from "@tanstack/react-router";
import html from "@/guardian/pages/ups2-appsell.html?raw";
import { guardianHtmlResponse } from "@/guardian/render";

export const Route = createFileRoute("/guardian/ups2-appsell")({
  head: () => ({
    meta: [
      { title: "The Guardian Angel Message - Upsell 2" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Guardian Angel Message - Upsell 2" },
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
