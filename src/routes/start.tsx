import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/index.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Página interativa original (antes estava na raiz); a raiz agora é a loja institucional.
export const Route = createFileRoute("/start")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
