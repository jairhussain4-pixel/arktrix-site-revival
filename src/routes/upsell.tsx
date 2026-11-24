import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Post-purchase upsell page (Stripe redirects here after payment).
export const Route = createFileRoute("/upsell")({
  head: () => ({ meta: [{"title": "90-Day Devotional Plan \u2014 Time to Prosperity"}, {"name": "description", "content": "Discover the Time to Prosperity 90-day devotional plan."}, {"property": "og:title", "content": "90-Day Devotional Plan \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Discover the Time to Prosperity 90-day devotional plan."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
