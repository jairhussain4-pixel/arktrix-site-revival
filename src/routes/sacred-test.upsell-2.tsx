import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/upsell-2/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/upsell-2")({
  head: () => ({
    meta: [
      { title: "One Last Gift: Your Daily Sanctuary — Time to Flourish" },
      {
        name: "description",
        content: "Explore the Daily Sanctuary prepared for your Sacred Test journey.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "One Last Gift: Your Daily Sanctuary — Time to Flourish" },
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
