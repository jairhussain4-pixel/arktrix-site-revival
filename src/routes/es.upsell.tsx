import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/upsell.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/upsell")({
  head: () => ({
    meta: [
      { title: "Un mensaje privado para ti — Tiempo de Prosperar" },
      { name: "description", content: "Mira este breve mensaje del Arcángel antes de continuar." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Un mensaje privado para ti — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
