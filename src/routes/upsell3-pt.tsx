import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell3-pt.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/upsell3-pt")({
  head: () => ({ meta: [
    { title: "Os 7 Selos Sagrados — Time to Prosperity" },
    { name: "description", content: "Conheça os 7 selos sagrados da Time to Prosperity, em português de Portugal." },
    { property: "og:title", content: "Os 7 Selos Sagrados — Time to Prosperity" },
    { property: "og:description", content: "Conheça os 7 selos sagrados da Time to Prosperity, em português de Portugal." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
