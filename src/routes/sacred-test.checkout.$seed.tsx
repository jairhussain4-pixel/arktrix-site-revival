import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  checkoutMetaIdentifiers,
  requestTrackingParams,
  trackingValues,
  withCheckoutTracking,
} from "@/lib/checkout-tracking";
import { isSacredSeed, sacredCheckoutUrl } from "@/lib/sacred-test-checkout";
import { cleanSacredName } from "@/lib/sacred-test-script-pdf";
import {
  isSacredUpsellCheckoutSlug,
  isSacredUpsellCheckoutUrl,
  SACRED_UPSELL_CHECKOUTS,
} from "@/lib/sacred-test-upsell-checkout";

const emailSchema = z.string().trim().email().max(255);

/**
 * The Sacred Test seed checkouts: /sacred-test/checkout/27, /47, /77, /100.
 * Opens a Whop checkout that carries the visitor's UTMs in the payment itself.
 * Upsell and VIP slugs on this same path stay Sacred Test-only and redirect to
 * the dedicated Sacred Test Whop checkouts.
 */
export const Route = createFileRoute("/sacred-test/checkout/$seed")({
  head: () => ({
    meta: [
      { title: "Secure Checkout — Time to Flourish" },
      { name: "description", content: "Continue to the secure checkout for your Seed of Faith." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Secure Checkout — Time to Flourish" },
      {
        property: "og:description",
        content: "Continue to the secure checkout for your Seed of Faith.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (isSacredUpsellCheckoutSlug(params.seed)) {
          const checkout = SACRED_UPSELL_CHECKOUTS[params.seed] ?? "";
          if (!isSacredUpsellCheckoutUrl(checkout))
            return new Response("Not found", { status: 404 });
          const tracking = trackingValues(requestTrackingParams(request));
          const dest = JSON.stringify(withCheckoutTracking(checkout, tracking)).replace(
            /</g,
            "\\u003c",
          );
          const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>Redirecting…</title></head><body><script>location.replace(${dest});</script></body></html>`;
          return new Response(html, {
            headers: {
              "content-type": "text/html; charset=utf-8",
              "referrer-policy": "no-referrer",
              "cache-control": "no-store",
              "x-robots-tag": "noindex, nofollow",
            },
          });
        }
        if (!isSacredSeed(params.seed)) return new Response("Not found", { status: 404 });
        const query = new URL(request.url).searchParams;
        const firstName = cleanSacredName(query.get("first_name") ?? "");
        const email = emailSchema.safeParse(query.get("email") ?? "");
        const tracking = trackingValues(requestTrackingParams(request));
        const checkout = await sacredCheckoutUrl(
          params.seed,
          tracking,
          checkoutMetaIdentifiers(request),
          firstName,
        );
        const target = new URL(checkout.url);
        if (email.success) target.searchParams.set("email", email.data);
        if (!checkout.tracked && firstName) target.searchParams.set("first_name", firstName);
        const dest = JSON.stringify(target.toString()).replace(/</g, "\\u003c");
        const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>Redirecting…</title></head><body><script>location.replace(${dest});</script></body></html>`;
        return new Response(html, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "referrer-policy": "no-referrer",
            "cache-control": "no-store",
            "x-robots-tag": "noindex, nofollow",
          },
        });
      },
    },
  },
});
