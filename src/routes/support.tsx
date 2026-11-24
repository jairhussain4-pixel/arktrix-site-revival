import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/support.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{"title": "Customer Support \u2014 Time to Prosperity"}, {"name": "description", "content": "Contact Time to Prosperity for help with orders and digital products."}, {"property": "og:title", "content": "Customer Support \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Contact Time to Prosperity for help with orders and digital products."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
