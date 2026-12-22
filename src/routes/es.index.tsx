import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/es/quiz.html?raw";
import { esHtmlResponse } from "@/lib/es-static-page";

export const Route = createFileRoute("/es/")({
  head: () => ({
    meta: [
      { title: "TIEMPO DE PROSPERAR" },
      { name: "description", content: "Descubre tu guion divino de manifestación y recibe tus oraciones personalizadas." },
      { property: "og:title", content: "TIEMPO DE PROSPERAR" },
      { property: "og:description", content: "Descubre tu guion divino de manifestación y recibe tus oraciones personalizadas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => esHtmlResponse(html) } },
});
