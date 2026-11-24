import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/index.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Página interativa original (antes estava na raiz); a raiz agora é a loja institucional.
export const Route = createFileRoute("/start")({
  head: () => ({ meta: [{"title": "Begin Your Faith Reflection \u2014 Time to Prosperity"}, {"name": "description", "content": "Begin a personal devotional reflection with Time to Prosperity."}, {"property": "og:title", "content": "Begin Your Faith Reflection \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Begin a personal devotional reflection with Time to Prosperity."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
