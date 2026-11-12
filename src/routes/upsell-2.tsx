import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell-2.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Post-purchase upsell page (Stripe redirects here after payment).
export const Route = createFileRoute("/upsell-2")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
