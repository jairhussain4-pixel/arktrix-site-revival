import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell2-pt.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/upsell2-pt")({
  head: () => ({ meta: [
    { title: "O Santuário Diário — Time to Prosperity" },
    { name: "description", content: "Conheça o santuário diário da Time to Prosperity, em português de Portugal." },
    { property: "og:title", content: "O Santuário Diário — Time to Prosperity" },
    { property: "og:description", content: "Conheça o santuário diário da Time to Prosperity, em português de Portugal." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
