import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosperer.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Isolated French front funnel. Existing offers are untouched.
export const Route = createFileRoute("/prosperer")({
  head: () => ({
    meta: [
      { title: "L'Heure de Prospérer — Un message de l'Archange Michel" },
      {
        name: "description",
        content:
          "Un message de l'Archange Michel t'attend. Réponds avec ton cœur et reçois ton Script de Manifestation Divine.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "L'Heure de Prospérer — Un message de l'Archange Michel" },
      {
        property: "og:description",
        content: "Réponds avec ton cœur et reçois ton Script de Manifestation Divine.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
