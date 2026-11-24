import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/refund.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/refund")({
  head: () => ({ meta: [{"title": "Refund Policy \u2014 Time to Prosperity"}, {"name": "description", "content": "Read the refund terms for Time to Prosperity digital products."}, {"property": "og:title", "content": "Refund Policy \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Read the refund terms for Time to Prosperity digital products."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
