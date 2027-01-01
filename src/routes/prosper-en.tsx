import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosper-en.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Isolated English front funnel. Existing offers are untouched.
export const Route = createFileRoute("/prosper-en")({
  head: () => ({
    meta: [
      { title: "The Hour of Prosperity — A message from Archangel Michael" },
      {
        name: "description",
        content:
          "A message from Archangel Michael is waiting for you. Answer with your heart and receive your Divine Manifestation Script.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "The Hour of Prosperity — A message from Archangel Michael" },
      {
        property: "og:description",
        content: "Answer with your heart and receive your Divine Manifestation Script.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
