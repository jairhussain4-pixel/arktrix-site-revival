import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/upsell-2.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/upsell-2")({
  head: () => ({
    meta: [
      { title: "Tu Santuario Diario — Tiempo de Prosperar" },
      { name: "description", content: "Un último regalo: tu Santuario Diario." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Tu Santuario Diario — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
