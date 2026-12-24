import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/privacy/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy & Refund Policy — Time To Flourish" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => sacredHtmlResponse(html, request.method),
      HEAD: ({ request }) => sacredHtmlResponse(html, request.method),
    },
  },
});
