import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosperer-vip-blessing.html?raw";
import { htmlResponse } from "@/lib/static-page";

export const Route = createFileRoute("/prosperer/vip-blessing")({
  head: () => ({
    meta: [
      { title: "Bénédiction VIP — Time to Prosperity" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
