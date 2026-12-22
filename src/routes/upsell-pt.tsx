import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell-pt.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/upsell-pt")({
  head: () => ({ meta: [
    { title: "Plano de Ativação Sagrada de 90 Dias — Time to Prosperity" },
    { name: "description", content: "Conheça plano de ativação sagrada de 90 dias da Time to Prosperity, em português de Portugal." },
    { property: "og:title", content: "Plano de Ativação Sagrada de 90 Dias — Time to Prosperity" },
    { property: "og:description", content: "Conheça plano de ativação sagrada de 90 dias da Time to Prosperity, em português de Portugal." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
