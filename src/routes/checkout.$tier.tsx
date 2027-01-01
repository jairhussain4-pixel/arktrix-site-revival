import { createFileRoute } from "@tanstack/react-router";
import { SLUG_TIERS, whopPlanForTier } from "@/lib/whop";
import { checkoutMetaIdentifiers, requestTrackingParams, trackingValues, withCheckoutTracking } from "@/lib/checkout-tracking";
import { buyerEmailForSession, checkoutRetryResponse, UPSELL_TIERS, whopCheckoutUrl, withPrefilledEmail } from "@/lib/whop-checkout";
import { prosperEnCheckoutPlan } from "@/lib/prosper-en/config";


/**
 * Slugs de checkout: /checkout/27, /47, /77, /100.
 * Os botões da oferta apontam para aqui; esta página reencaminha para a Stripe
 * sem enviar o endereço da oferta (Referrer-Policy: no-referrer).
 */
/** Slug → etiqueta numérica no client_reference_id (o webhook só lê números). */
const TAGS: Record<string, string> = {
  sanctuary: "19",
  seals: "347",
  "vip-147": "1147",
  "vip-197": "1197",
  "vip-297": "1297",
};

const STRIPE_LINKS: Record<string, string> = {
  // Vazio: links antigos removidos até haver novos checkouts.
};

export const Route = createFileRoute("/checkout/$tier")({
  head: () => ({ meta: [{"title": "Secure Checkout \u2014 Time to Prosperity"}, {"name": "description", "content": "Continue to secure checkout for your Time to Prosperity digital product."}, {"property": "og:title", "content": "Secure Checkout \u2014 Time to Prosperity"}, {"property": "og:description", "content": "Continue to secure checkout for your Time to Prosperity digital product."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary_large_image"}] }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const base = STRIPE_LINKS[params.tier];
        const whopTierKey = SLUG_TIERS[params.tier] ?? params.tier;
        if (!base && !whopPlanForTier(whopTierKey)) return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout coming soon</title></head><body style="font-family:Georgia,serif;text-align:center;padding:48px 16px"><h1>Checkout coming soon</h1><p>This offer will be available again shortly.</p></body></html>`, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
        // client_reference_id compacto (padrão UTMify): t<tier>__source__medium__campaign__content__term
        // Stripe só aceita [A-Za-z0-9_-] e no máximo 200 caracteres — as 5 UTMs cabem sempre.
        const q = requestTrackingParams(request);
        const tracking = trackingValues(q);
        const clean = (v: string | null) => {
          if (!v) return "";
          const t = v.split("::")[0] ?? "";
          return (t.includes("|") ? t.slice(t.lastIndexOf("|") + 1) : t).replace(/[^A-Za-z0-9_-]/g, "").replace(/_{2,}/g, "_");
        };
        const vals = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map((k) => clean(q.get(k)));
        const build = () => [`t${TAGS[params.tier] ?? params.tier}`, ...vals].join("__");
        // Só se passar de 200: encurta o valor mais longo (nunca descarta uma UTM).
        while (build().length > 200) { const i = vals.reduce((m, v, j) => (v.length > (vals[m] ?? "").length ? j : m), 0); vals[i] = (vals[i] ?? "").slice(0, -1); }
        const ref = build();
        const result = await whopCheckoutUrl(whopTierKey, ref, tracking, checkoutMetaIdentifiers(request));
        const prosperEn = prosperEnCheckoutPlan(whopTierKey);
        if (result && "failed" in result && !prosperEn) return checkoutRetryResponse(request.url);
        let url = result && "url" in result ? result.url : null;
        // Fixed hosted links are only a fallback when creating a checkout configuration fails.
        if (!url && prosperEn) url = withCheckoutTracking(prosperEn.fallback, tracking);
        // Upsells: prefill the email the buyer just used, so they only confirm payment.
        if (url && (UPSELL_TIERS.has(whopTierKey) || prosperEn?.upsell)) url = withPrefilledEmail(url, await buyerEmailForSession(tracking["sck"]));
        if (!url && base) {
          const target = new URL(base);
          for (const [k, v] of Object.entries(tracking)) target.searchParams.set(k, v);
          target.searchParams.set("client_reference_id", ref);
          url = target.toString();
        }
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
