import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/vip-blessing/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/vip-blessing")({
  head: () => ({
    meta: [
      { title: "VIP Blessing — Time to Flourish" },
      {
        name: "description",
        content:
          "Watch your private VIP Blessing message and unlock your spiritual sanctuary collection.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "VIP Blessing — Time to Flourish" },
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
