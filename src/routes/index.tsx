import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/home.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Raiz do domínio: loja institucional (white page) com todos os produtos.
export const Route = createFileRoute("/")({
  server: { handlers: { GET: () => htmlResponse(html) } },
});
