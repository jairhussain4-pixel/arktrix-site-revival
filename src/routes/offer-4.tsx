import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-4.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Fourth offer (Jesus quiz): isolated funnel at /quiz-4 → /offer-4, without touching offers 1–3.
export const Route = createFileRoute("/offer-4")({
  head: () => ({
    meta: [
      { title: "Your Divine Manifestation Script — Time to Prosperity" },
      { name: "description", content: "A message from Jesus is waiting for you." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Your Divine Manifestation Script — Time to Prosperity" },
      { property: "og:description", content: "A message from Jesus is waiting for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
