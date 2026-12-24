import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/upsell/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/upsell")({
  head: () => ({
    meta: [
      { title: "A Private Message For You — Time to Flourish" },
      {
        name: "description",
        content: "Watch this short message before you continue your Sacred Test journey.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "A Private Message For You — Time to Flourish" },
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
