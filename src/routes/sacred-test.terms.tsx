import { createFileRoute } from "@tanstack/react-router";
import html from "../../public/sacred-test/terms/index.html?raw";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

export const Route = createFileRoute("/sacred-test/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — Time To Flourish" },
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
