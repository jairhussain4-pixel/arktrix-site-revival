import { createFileRoute } from "@tanstack/react-router";
import { OFFER4_UPSELLS } from "@/lib/offer-4";
import { offer4UpsellCheckoutUrl } from "@/lib/offer-4-checkout";
import {
  checkoutMetaIdentifiers,
  requestTrackingParams,
  trackingValues,
} from "@/lib/checkout-tracking";
import {
  buyerEmailForSession,
  checkoutRetryResponse,
  withPrefilledEmail,
} from "@/lib/whop-checkout";

/**
 * Offer 4 upsell and VIP checkouts: /checkout-4/97, /147, /sanctuary, /seals, /vip-147, /vip-197, /vip-297.
 * Same products as offer 1's upsells, but the buyer returns to offer 4's own next pages.
 */
export const Route = createFileRoute("/checkout-4/$tier")({
  head: () => ({
    meta: [
      { title: "Secure Checkout \u2014 Time to Prosperity" },
      {
        name: "description",
        content: "Continue to secure checkout for your Time to Prosperity digital product.",
      },
      { property: "og:title", content: "Secure Checkout \u2014 Time to Prosperity" },
      {
        property: "og:description",
        content: "Continue to secure checkout for your Time to Prosperity digital product.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const upsell = Object.hasOwn(OFFER4_UPSELLS, params.tier)
          ? OFFER4_UPSELLS[params.tier]
          : undefined;
        if (!upsell)
          return new Response(
            `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout coming soon</title></head><body style="font-family:Georgia,serif;text-align:center;padding:48px 16px"><h1>Checkout coming soon</h1><p>This offer will be available again shortly.</p></body></html>`,
            {
              status: 503,
              headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
            },
          );
        // client_reference_id compacto (padrão UTMify): t<tier>__source__medium__campaign__content__term
        // Stripe só aceita [A-Za-z0-9_-] e no máximo 200 caracteres — as 5 UTMs cabem sempre.
        const q = requestTrackingParams(request);
        const tracking = trackingValues(q);
        const clean = (v: string | null) => {
          if (!v) return "";
          const t = v.split("::")[0] ?? "";
          return (t.includes("|") ? t.slice(t.lastIndexOf("|") + 1) : t)
            .replace(/[^A-Za-z0-9_-]/g, "")
            .replace(/_{2,}/g, "_");
        };
        const vals = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map(
          (k) => clean(q.get(k)),
        );
        const build = () => [`t${upsell.tier}`, ...vals].join("__");
        // Só se passar de 200: encurta o valor mais longo (nunca descarta uma UTM).
        while (build().length > 200) {
          const i = vals.reduce((m, v, j) => (v.length > (vals[m] ?? "").length ? j : m), 0);
          vals[i] = (vals[i] ?? "").slice(0, -1);
        }
        const ref = build();
        const result = await offer4UpsellCheckoutUrl(
          params.tier,
          ref,
          tracking,
          checkoutMetaIdentifiers(request),
        );
        if (!result || "failed" in result) return checkoutRetryResponse(request.url);
        // The buyer has just paid on this site: prefill the email so they only confirm payment.
        const url = withPrefilledEmail(result.url, await buyerEmailForSession(tracking["sck"]));
        const dest = JSON.stringify(url).replace(/</g, "\\u003c");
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
