import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/quiz-3.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Terceira oferta (oferta 1 em português de Portugal): funil isolado em /quiz-3 → /offer-3, sem tocar nas ofertas 1 e 2.
export const Route = createFileRoute("/quiz-3")({
  head: () => ({
    meta: [
      { title: "Tempo de Prosperar" },
      { name: "description", content: "Faz o questionário de reflexão de fé da Time to Prosperity." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Tempo de Prosperar" },
      { property: "og:description", content: "Faz o questionário de reflexão de fé da Time to Prosperity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
