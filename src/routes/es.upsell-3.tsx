import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/upsell-3.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/upsell-3")({
  head: () => ({
    meta: [
      { title: "Los 7 Sellos Sagrados — Tiempo de Prosperar" },
      { name: "description", content: "Mira esto antes de entrar a tu Santuario." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Los 7 Sellos Sagrados — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
