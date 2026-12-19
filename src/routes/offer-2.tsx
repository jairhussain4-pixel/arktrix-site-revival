import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-2.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Segunda oferta (Time To Thrive): funil isolado em /quiz-2 → /offer-2, sem tocar na oferta 1.
export const Route = createFileRoute("/offer-2")({
  head: () => ({
    meta: [
      { title: "Time To Thrive" },
      { name: "description", content: "A message from Archangel Michael is waiting for you." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Time To Thrive" },
      { property: "og:description", content: "A message from Archangel Michael is waiting for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
