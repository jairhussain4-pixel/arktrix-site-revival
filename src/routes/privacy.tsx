import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/privacy.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Recovered page from the original site, served as-is.
export const Route = createFileRoute("/privacy")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
