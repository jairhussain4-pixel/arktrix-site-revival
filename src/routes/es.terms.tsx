import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/terms.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/terms")({
  head: () => ({
    meta: [
      { title: "Términos de Uso — Tiempo de Prosperar" },
      { name: "description", content: "Términos y condiciones de uso de Tiempo de Prosperar." },
      { property: "og:title", content: "Términos de Uso — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
