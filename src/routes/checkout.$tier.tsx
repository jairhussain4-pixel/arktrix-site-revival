import { createFileRoute } from "@tanstack/react-router";
import { WHOP_PLANS } from "@/lib/whop";

const SITE = "https://timetoprosperity.com";

/** Cria um checkout Whop com o ref (tier + UTMs) nos metadados; em falha usa o link direto do plano. */
async function whopCheckoutUrl(tier: string, ref: string): Promise<string | null> {
  const w = WHOP_PLANS[tier];
  if (!w) return null;
  const fallback = `https://whop.com/checkout/${w.plan}`;
  const key = process.env["WHOP_API_KEY"];
  if (!key) return fallback;
  try {
    const r = await fetch("https://api.whop.com/api/v1/checkout_configurations", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ variant_id: w.plan, metadata: { ref, tier }, redirect_url: SITE + w.redirect }),
    });
    if (!r.ok) { console.error("Whop checkout failed", r.status, await r.text()); return fallback; }
    const j = (await r.json()) as { purchase_url?: string };
    return j.purchase_url ?? fallback;
  } catch (e) { console.error("Whop checkout error", e); return fallback; }
}

/**
 * Slugs de checkout: /checkout/27, /47, /77, /100.
 * Os botões da oferta apontam para aqui; esta página reencaminha para a Stripe
 * sem enviar o endereço da oferta (Referrer-Policy: no-referrer).
 */
/** Slug → etiqueta numérica no client_reference_id (o webhook só lê números). */
const TAGS: Record<string, string> = { sanctuary: "19", seals: "347" };

const STRIPE_LINKS: Record<string, string> = {
  "27": "https://buy.stripe.com/6oU8wP6ta6i6bLV9dr5gc0k",
  "47": "https://buy.stripe.com/fZu9AT3gY9uibLVblz5gc0l",
  "77": "https://buy.stripe.com/4gM6oHbNu0XM8zJ0GV5gc0m",
  "100": "https://buy.stripe.com/3cI9AT8Bi49Y03dgFT5gc0n",
  // Upsell ($97) e downsell com 50% ($47) — ids próprios para não colidir com a oferta de $47
  "97": "https://buy.stripe.com/9B628reZG49Y7vFgFT5gc0o",
  "147": "https://buy.stripe.com/28EeVdcRygWKaHR2P35gc0p",
  // Upsell 2 — Sanctuary (7 dias grátis, depois $19/mês)
  "sanctuary": "https://buy.stripe.com/eVq14n04M21Q8zJ89n5gc0c",
  // Upsell 3 — 7 Holy Seals ($47)
  "seals": "https://buy.stripe.com/dRm3cvaJq35UeY7dtH5gc0q",
};

export const Route = createFileRoute("/checkout/$tier")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const base = STRIPE_LINKS[params.tier];
        if (!base && !WHOP_PLANS[params.tier]) return new Response("Not found", { status: 404 });
        // client_reference_id compacto (padrão UTMify): t<tier>__source__medium__campaign__content__term
        // Stripe só aceita [A-Za-z0-9_-] e no máximo 200 caracteres — as 5 UTMs cabem sempre.
        const q = new URL(request.url).searchParams;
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
        let url = await whopCheckoutUrl(params.tier, ref);
        if (!url && base) {
          const target = new URL(base);
          new URL(request.url).searchParams.forEach((v, k) => target.searchParams.set(k, v));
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
