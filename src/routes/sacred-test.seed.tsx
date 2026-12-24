import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/seed/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/seed")({
  head: () => ({
    meta: [
      { title: "Your Divine Manifestation Script — Time To Flourish" },
      { name: "description", content: "Watch your message and choose your Seed of Faith to unlock your Script." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Your Divine Manifestation Script — Time To Flourish" },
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
