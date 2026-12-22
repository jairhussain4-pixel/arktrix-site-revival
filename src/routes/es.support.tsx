import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/support.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/support")({
  head: () => ({
    meta: [
      { title: "Soporte — Tiempo de Prosperar" },
      { name: "description", content: "Contacta al equipo de soporte de Tiempo de Prosperar." },
      { property: "og:title", content: "Soporte — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
