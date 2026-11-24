import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/terms.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{"title": "Terms of Use \u2014 Time to Prosperity"}, {"name": "description", "content": "Read the terms for using Time to Prosperity and purchasing digital products."}, {"property": "og:title", "content": "Terms of Use \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Read the terms for using Time to Prosperity and purchasing digital products."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
