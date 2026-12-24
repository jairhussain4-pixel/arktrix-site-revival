import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/upsell-3/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/upsell-3")({
  head: () => ({
    meta: [
      { title: "One Final Message: The 7 Holy Seals — Time to Flourish" },
      {
        name: "description",
        content: "Explore The 7 Holy Seals collection prepared for your Sacred Test journey.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "One Final Message: The 7 Holy Seals — Time to Flourish" },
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
