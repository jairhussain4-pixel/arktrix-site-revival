import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/refund.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/refund")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
