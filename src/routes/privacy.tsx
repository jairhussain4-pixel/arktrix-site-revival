import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/privacy.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{"title": "Privacy Policy \u2014 Time to Prosperity"}, {"name": "description", "content": "Learn how Time to Prosperity handles personal data and privacy choices."}, {"property": "og:title", "content": "Privacy Policy \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Learn how Time to Prosperity handles personal data and privacy choices."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
