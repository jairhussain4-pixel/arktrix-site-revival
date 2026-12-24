import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/")({
  head: () => ({
    meta: [
      { title: "TIME TO FLOURISH" },
      { name: "description", content: "Begin The Sacred Test and receive your Divine Manifestation Script." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "TIME TO FLOURISH" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => sacredHtmlResponse(html, request.method),
      HEAD: ({ request }) => sacredHtmlResponse(html, request.method),
    },
  },
});
