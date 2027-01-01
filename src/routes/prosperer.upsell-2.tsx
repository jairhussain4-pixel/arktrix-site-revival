import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosperer-upsell-2.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosperer/upsell-2")({
  head: () => ({
    meta: [
      { title: "Sanctuaire Quotidien — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
