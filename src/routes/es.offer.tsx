import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/offer.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/offer")({
  head: () => ({
    meta: [
      { title: "Tu Guion Divino de Manifestación — Tiempo de Prosperar" },
      { name: "description", content: "Explora la colección de oraciones devocionales y ediciones disponibles de Tiempo de Prosperar." },
      { property: "og:title", content: "Tu Guion Divino de Manifestación — Tiempo de Prosperar" },
      { property: "og:description", content: "Explora la colección de oraciones devocionales y ediciones disponibles de Tiempo de Prosperar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
