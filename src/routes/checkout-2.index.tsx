import { createFileRoute } from "@tanstack/react-router";
import { Offer2CheckoutPage } from "@/components/Offer2CheckoutPage";
import { getCheckoutCurrency } from "@/lib/currency-fx.functions";
import { normalizeTier } from "@/lib/checkout-test-config";

// Offer 2 checkout (own plans, returns to /upsell-2-1). Offer 1 keeps /checkout untouched.
export const Route = createFileRoute("/checkout-2/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tier: normalizeTier(search["tier"]),
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    email: typeof search["email"] === "string" ? search["email"] : undefined,
    name: typeof search["name"] === "string" ? search["name"] : undefined,
  }),
  loader: () => getCheckoutCurrency(),
  head: () => ({
    meta: [
      { title: "Secure Checkout — Time to Prosperity" },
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
  component: Offer2CheckoutRoutePage,
});

function Offer2CheckoutRoutePage() {
  const { tier, status, email, name } = Route.useSearch();
  const loaderData = Route.useLoaderData();
  return (
    <Offer2CheckoutPage
      selectedTier={tier}
      redirectStatus={status}
      prefillEmail={email}
      prefillName={name}
      loaderData={loaderData}
    />
  );
}
