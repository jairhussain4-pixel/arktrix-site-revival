import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell-2.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Post-purchase upsell page (Stripe redirects here after payment).
export const Route = createFileRoute("/upsell-2")({
  head: () => ({ meta: [{"title": "Daily Sanctuary \u2014 Time to Prosperity"}, {"name": "description", "content": "Explore the Time to Prosperity Daily Sanctuary devotional subscription."}, {"property": "og:title", "content": "Daily Sanctuary \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Explore the Time to Prosperity Daily Sanctuary devotional subscription."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
