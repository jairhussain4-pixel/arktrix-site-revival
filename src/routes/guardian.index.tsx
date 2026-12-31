import { createFileRoute } from "@tanstack/react-router";
import html from "@/guardian/pages/index.html?raw";
import { guardianHtmlResponse } from "@/guardian/render";

export const Route = createFileRoute("/guardian/")({
  head: () => ({
    meta: [
      { title: "The Guardian Angel Message" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Guardian Angel Message" },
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
