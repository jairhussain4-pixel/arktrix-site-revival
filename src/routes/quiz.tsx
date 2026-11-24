import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/index.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Quiz interativo; no final redireciona para /offer mantendo os parâmetros (UTMs).
export const Route = createFileRoute("/quiz")({
  head: () => ({ meta: [{"title": "Faith Reflection Quiz \u2014 Time to Prosperity"}, {"name": "description", "content": "Explore your devotional journey with the Time to Prosperity faith reflection quiz."}, {"property": "og:title", "content": "Faith Reflection Quiz \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Explore your devotional journey with the Time to Prosperity faith reflection quiz."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
