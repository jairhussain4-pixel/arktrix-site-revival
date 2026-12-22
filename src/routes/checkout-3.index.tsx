import { createFileRoute } from "@tanstack/react-router";
import { Offer3CheckoutPage } from "@/components/Offer3CheckoutPage";
import { getCheckoutCurrency } from "@/lib/currency-fx.functions";
import { normalizeTier } from "@/lib/checkout-test-config";

// Offer 3 checkout (Portugal: own euro plans, returns to /upsell-pt). The other offers keep their own checkouts.
export const Route = createFileRoute("/checkout-3/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tier: normalizeTier(search["tier"]),
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    email: typeof search["email"] === "string" ? search["email"] : undefined,
    name: typeof search["name"] === "string" ? search["name"] : undefined,
  }),
  loader: () => getCheckoutCurrency(),
  head: () => ({
    meta: [
      { title: "Pagamento Seguro — Time to Prosperity" },
      { name: "description", content: "Conclua a sua encomenda em euros com pagamento seguro." },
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
  component: Offer3CheckoutRoutePage,
});

function Offer3CheckoutRoutePage() {
  const { tier, status, email, name } = Route.useSearch();
  const loaderData = Route.useLoaderData();
  return (
    <Offer3CheckoutPage
      selectedTier={tier}
      redirectStatus={status}
      prefillEmail={email}
      prefillName={name}
      loaderData={loaderData}
    />
  );
}
