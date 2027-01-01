import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosper-en-upsell-2.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosper-en/upsell-2")({
  head: () => ({
    meta: [
      { title: "Daily Sanctuary of Faith — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
