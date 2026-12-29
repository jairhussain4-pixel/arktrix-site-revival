import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-4-upsell-3.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Offer 4 copy of the 7 Holy Seals upsell; offer 1 keeps /upsell-3 untouched.
export const Route = createFileRoute("/offer-4/upsell-3")({
  head: () => ({
    meta: [
      { title: "The 7 Holy Seals \u2014 Time to Prosperity" },
      {
        name: "description",
        content: "Explore The 7 Holy Seals devotional collection from Time to Prosperity.",
      },
      { property: "og:title", content: "The 7 Holy Seals \u2014 Time to Prosperity" },
      {
        property: "og:description",
        content: "Explore The 7 Holy Seals devotional collection from Time to Prosperity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
