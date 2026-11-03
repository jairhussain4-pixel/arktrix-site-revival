import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/offer")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
