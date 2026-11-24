import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/offer")({
  head: () => ({ meta: [{"title": "Prayer Collection \u2014 Time to Prosperity"}, {"name": "description", "content": "Explore the Time to Prosperity devotional prayer collection and available editions."}, {"property": "og:title", "content": "Prayer Collection \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Explore the Time to Prosperity devotional prayer collection and available editions."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
