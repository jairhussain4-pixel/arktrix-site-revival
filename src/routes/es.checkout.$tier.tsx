import { createFileRoute } from "@tanstack/react-router";
import { checkoutMetaIdentifiers, requestTrackingParams, trackingValues } from "@/lib/checkout-tracking";
import { ES_UPSELL_PLANS } from "@/lib/es-checkout";
import { esCheckoutRetryResponse, esUpsellCheckoutUrl } from "@/lib/es-whop-checkout";
import { buyerEmailForSession, withPrefilledEmail } from "@/lib/whop-checkout";

/**
 * Checkouts de upsell en español: /es/checkout/97, /147, /sanctuary, /seals.
 * Cada slug abre el plan Whop correspondiente en español y redirige dentro de /es/*.
 */
export const Route = createFileRoute("/es/checkout/$tier")({
  head: () => ({
    meta: [
      { title: "Pago Seguro — Tiempo de Prosperar" },
      { name: "description", content: "Continúa al pago seguro de tu producto digital Tiempo de Prosperar." },
      { property: "og:title", content: "Pago Seguro — Tiempo de Prosperar" },
      { property: "og:description", content: "Continúa al pago seguro de tu producto digital Tiempo de Prosperar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const upsell = Object.hasOwn(ES_UPSELL_PLANS, params.tier) ? ES_UPSELL_PLANS[params.tier] : undefined;
        if (!upsell) {
          return new Response(
            `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pago disponible pronto</title></head><body style="font-family:Georgia,serif;text-align:center;padding:48px 16px"><h1>Pago disponible pronto</h1><p>Esta oferta volverá a estar disponible en unos momentos.</p></body></html>`,
            { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
          );
        }
        const q = requestTrackingParams(request);
        const tracking = trackingValues(q);
        const clean = (v: string | null) => {
          if (!v) return "";
          const t = v.split("::")[0] ?? "";
          return (t.includes("|") ? t.slice(t.lastIndexOf("|") + 1) : t).replace(/[^A-Za-z0-9_-]/g, "").replace(/_{2,}/g, "_");
        };
        const vals = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map((k) => clean(q.get(k)));
        const build = () => [`t${upsell.tier}`, ...vals].join("__");
        while (build().length > 200) {
          const i = vals.reduce((m, v, j) => (v.length > (vals[m] ?? "").length ? j : m), 0);
          vals[i] = (vals[i] ?? "").slice(0, -1);
        }
        const ref = build();
        const result = await esUpsellCheckoutUrl(params.tier, ref, tracking, checkoutMetaIdentifiers(request));
        if (!result || "failed" in result) return esCheckoutRetryResponse(request.url);
        const url = withPrefilledEmail(result.url, await buyerEmailForSession(tracking["sck"]));
        const dest = JSON.stringify(url).replace(/</g, "\\u003c");
        const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>Redirigiendo…</title></head><body><script>location.replace(${dest});</script></body></html>`;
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
