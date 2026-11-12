import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Post-purchase upsell page (Stripe redirects here after payment).
export const Route = createFileRoute("/upsell")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
