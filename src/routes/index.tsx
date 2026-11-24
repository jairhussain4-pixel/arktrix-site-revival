import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/home.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Raiz do domínio: loja institucional (white page) com todos os produtos.
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{"title": "Christian Prayer E-books \u2014 Time to Prosperity"}, {"name": "description", "content": "Browse Christian prayer collections and devotionals from Time to Prosperity."}, {"property": "og:title", "content": "Christian Prayer E-books \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Browse Christian prayer collections and devotionals from Time to Prosperity."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
