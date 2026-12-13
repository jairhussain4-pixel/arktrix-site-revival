import { createFileRoute } from "@tanstack/react-router";
import { EmbeddedCheckoutPage } from "@/components/EmbeddedCheckoutPage";
import { getCheckoutCurrency } from "@/lib/currency-fx.functions";
import { normalizeTier } from "@/lib/checkout-test-config";

export const Route = createFileRoute("/checkout-test")({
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
  component: CheckoutTestPage,
});

function CheckoutTestPage() {
  const { tier, status, email, name } = Route.useSearch();
  const loaderData = Route.useLoaderData();
  return (
    <EmbeddedCheckoutPage
      selectedTier={tier}
      redirectStatus={status}
      prefillEmail={email}
      prefillName={name}
      loaderData={loaderData}
    />
  );
}
