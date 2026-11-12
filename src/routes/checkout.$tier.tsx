import { createFileRoute } from "@tanstack/react-router";

/**
 * Slugs de checkout: /checkout/27, /47, /77, /100.
 * Os botões da oferta apontam para aqui; esta página reencaminha para a Stripe
 * sem enviar o endereço da oferta (Referrer-Policy: no-referrer).
 */
/** Slug → etiqueta numérica no client_reference_id (o webhook só lê números). */
const TAGS: Record<string, string> = { sanctuary: "19", seals: "347" };

const STRIPE_LINKS: Record<string, string> = {
  "27": "https://buy.stripe.com/8x214n04MfSG3fpcpD5gc06",
  "47": "https://buy.stripe.com/eVq14n8BifSGbLVexL5gc07",
  "77": "https://buy.stripe.com/6oUfZh2cUcGug2b0GV5gc08",
  "100": "https://buy.stripe.com/6oU00j04M35U8zJblz5gc09",
  // Upsell ($97) e downsell com 50% ($47) — ids próprios para não colidir com a oferta de $47
  "97": "https://buy.stripe.com/bJeaEX6ta7mabLV3T75gc0a",
  "147": "https://buy.stripe.com/dRm14n5p69ui6rB2P35gc0b",
  // Upsell 2 — Sanctuary (7 dias grátis, depois $19/mês)
  "sanctuary": "https://buy.stripe.com/eVq14n04M21Q8zJ89n5gc0c",
  // Upsell 3 — 7 Holy Seals ($47)
  "seals": "https://buy.stripe.com/14A6oH5p6aym3fpcpD5gc0d",
};

export const Route = createFileRoute("/checkout/$tier")({
  server: {
    handlers: {
      GET: ({ request, params }) => {
        const base = STRIPE_LINKS[params.tier];
        if (!base) return new Response("Not found", { status: 404 });
        const target = new URL(base);
        new URL(request.url).searchParams.forEach((v, k) => target.searchParams.set(k, v));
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
        target.searchParams.set("client_reference_id", ref);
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
