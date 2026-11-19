import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/index.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Quiz interativo; no final redireciona para /offer mantendo os parâmetros (UTMs).
export const Route = createFileRoute("/quiz")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
