import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/members/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/members")({
  head: () => ({
    meta: [
      { title: "Members Area — Time to Flourish | The Sacred Test" },
      { name: "description", content: "Your Time To Flourish members library: Divine Manifestation Script, guides and prayer audios." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#141a2e" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => sacredHtmlResponse(html, request.method),
      HEAD: ({ request }) => sacredHtmlResponse(html, request.method),
    },
  },
});
