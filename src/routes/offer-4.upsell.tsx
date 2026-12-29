import { createFileRoute } from "@tanstack/react-router";
import html from "@/site/offer-4-upsell.html?raw";
import { htmlResponse } from "@/lib/static-page";

// Offer 4 copy of the post-purchase upsell page; offer 1 keeps /upsell untouched.
export const Route = createFileRoute("/offer-4/upsell")({
  head: () => ({
    meta: [
      { title: "90-Day Devotional Plan \u2014 Time to Prosperity" },
      { name: "description", content: "Discover the Time to Prosperity 90-day devotional plan." },
      { property: "og:title", content: "90-Day Devotional Plan \u2014 Time to Prosperity" },
      {
        property: "og:description",
        content: "Discover the Time to Prosperity 90-day devotional plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get("status");
        // Guard off-site 3DS/wallet redirects from Whop Elements: non-succeeded outcomes return to checkout instead of upsell.
        if (status && status !== "succeeded") {
          const retry = new URL("/checkout-4", url.origin);
          for (const [k, v] of url.searchParams.entries()) {
            if (k !== "payment" && k !== "setup") retry.searchParams.set(k, v);
          }
          return Response.redirect(retry.toString(), 302);
        }
        return htmlResponse(html);
      },
    },
  },
});
