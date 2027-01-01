import { createFileRoute } from "@tanstack/react-router";
import { checkoutMetaIdentifiers, requestTrackingParams, trackingValues } from "@/lib/checkout-tracking";
import { prospererCheckoutComingSoon, prospererCheckoutUrl } from "@/lib/prosperer/checkout";
import { prospererFrontPlan, prospererUpsellPlan } from "@/lib/prosperer/config";
import { buyerEmailForSession, checkoutRetryResponse, withPrefilledEmail } from "@/lib/whop-checkout";

/** Isolated French checkout: /prosperer/checkout/{graine,racines,moisson,heritage,97,147,sanctuary,seals,vip-*}. */
export const Route = createFileRoute("/prosperer/checkout/$tier")({
  head: () => ({
    meta: [
      { title: "Paiement sécurisé — Time to Prosperity" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const front = prospererFrontPlan(params.tier);
        const upsell = prospererUpsellPlan(params.tier);
        if (!front && !upsell) return prospererCheckoutComingSoon();
        const q = requestTrackingParams(request);
        const tracking = trackingValues(q);
        const clean = (v: string | null) => {
          if (!v) return "";
          const t = v.split("::")[0] ?? "";
          return (t.includes("|") ? t.slice(t.lastIndexOf("|") + 1) : t)
            .replace(/[^A-Za-z0-9_-]/g, "")
            .replace(/_{2,}/g, "_");
        };
        const tag = front ? String(front.euros) : (upsell?.tier ?? params.tier);
        const vals = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map((k) =>
          clean(q.get(k)),
        );
        const build = () => [`t${tag}`, ...vals].join("__");
        while (build().length > 200) {
          const i = vals.reduce((m, v, j) => (v.length > (vals[m] ?? "").length ? j : m), 0);
          vals[i] = (vals[i] ?? "").slice(0, -1);
        }
        const ref = build();
        const result = await prospererCheckoutUrl(
          params.tier,
          ref,
          tracking,
          checkoutMetaIdentifiers(request),
        );
        if (!result) return prospererCheckoutComingSoon();
        if ("failed" in result) return checkoutRetryResponse(request.url);
        let url = result.url;
        if (upsell) url = withPrefilledEmail(url, await buyerEmailForSession(tracking["sck"]));
        const dest = JSON.stringify(url).replace(/</g, "\\u003c");
        const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>Redirection…</title></head><body><script>location.replace(${dest});</script></body></html>`;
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
