import { createFileRoute } from "@tanstack/react-router";
import { EsCheckoutPage } from "@/components/EsCheckoutPage";
import { normalizeTier } from "@/lib/checkout-test-config";
import { getCheckoutCurrency } from "@/lib/currency-fx.functions";

export const Route = createFileRoute("/es/checkout/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tier: normalizeTier(search["tier"]),
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    email: typeof search["email"] === "string" ? search["email"] : undefined,
    name: typeof search["name"] === "string" ? search["name"] : undefined,
  }),
  loader: () => getCheckoutCurrency(),
  head: () => ({
    meta: [
      { title: "Pago Seguro — Tiempo de Prosperar" },
      { name: "description", content: "Completa tu pedido seguro de Tiempo de Prosperar." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#141a2e" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Nunito+Sans:wght@400;600;700;800&display=swap",
      },
    ],
  }),
  component: EsCheckoutRoutePage,
});

function EsCheckoutRoutePage() {
  const { tier, status, email, name } = Route.useSearch();
  const loaderData = Route.useLoaderData();
  return (
    <EsCheckoutPage
      selectedTier={tier}
      redirectStatus={status}
      prefillEmail={email}
      prefillName={name}
      loaderData={loaderData}
    />
  );
}
