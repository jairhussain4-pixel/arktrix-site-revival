import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-3.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Terceira oferta (oferta 1 em português de Portugal): funil isolado em /quiz-3 → /offer-3, sem tocar nas ofertas 1 e 2.
export const Route = createFileRoute("/offer-3")({
  head: () => ({
    meta: [
      { title: "O Teu Guião Divino de Manifestação — Time to Prosperity" },
      { name: "description", content: "Conhece a coleção de orações da Time to Prosperity e escolhe a tua edição." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "O Teu Guião Divino de Manifestação — Time to Prosperity" },
      { property: "og:description", content: "Conhece a coleção de orações da Time to Prosperity e escolhe a tua edição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
