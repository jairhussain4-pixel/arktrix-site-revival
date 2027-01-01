import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosper-en-upsell-3.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosper-en/upsell-3")({
  head: () => ({
    meta: [
      { title: "The 7 Sacred Seals — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
