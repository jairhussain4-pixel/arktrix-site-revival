import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/privacy.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/privacy")({
  head: () => ({
    meta: [
      { title: "Política de Privacidad — Tiempo de Prosperar" },
      { name: "description", content: "Conoce cómo Tiempo de Prosperar gestiona los datos personales y tus opciones de privacidad." },
      { property: "og:title", content: "Política de Privacidad — Tiempo de Prosperar" },
      { property: "og:type", content: "website" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
