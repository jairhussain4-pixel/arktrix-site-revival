import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/prosperer-upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Hosted Whop checkout returns here with query params such as status=success.
// Always render the French upsell; do not reuse Oferta 1's Elements status=succeeded guard.
export const Route = createFileRoute("/prosperer/upsell")({
  head: () => ({
    meta: [
      { title: "Un message privé pour vous — Time to Prosperity" },
      { name: "robots", content: "noindex" },
    ],
  }),
  server: { handlers: { GET: () => htmlResponse(html) } },
});
