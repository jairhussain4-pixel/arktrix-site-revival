import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/refund.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/refund")({
  head: () => ({
    meta: [
      { title: "Política de Reembolso — Tiempo de Prosperar" },
      { name: "description", content: "Garantía de devolución de dinero de 7 días de Tiempo de Prosperar." },
      { property: "og:title", content: "Política de Reembolso — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
