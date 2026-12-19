import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell-2-3.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Offer 2 copy of the post-purchase upsell page; offer 1 keeps its own route untouched.
export const Route = createFileRoute("/upsell-2-3")({
  head: () => ({ meta: [{"title": "The 7 Holy Seals \u2014 Time to Prosperity"}, {"name": "robots", "content": "noindex, nofollow"}, {"name": "description", "content": "Explore The 7 Holy Seals devotional collection from Time to Prosperity."}, {"property": "og:title", "content": "The 7 Holy Seals \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Explore The 7 Holy Seals devotional collection from Time to Prosperity."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
