import { createFileRoute } from "@tanstack/react-router";

/**
 * Slugs de checkout: /checkout/27, /47, /77, /100.
 * Os botões da oferta apontam para aqui; esta página reencaminha para a Stripe
 * sem enviar o endereço da oferta (Referrer-Policy: no-referrer).
 */
const STRIPE_LINKS: Record<string, string> = {
  "27": "https://buy.stripe.com/8x214n04MfSG3fpcpD5gc06",
  "47": "https://buy.stripe.com/eVq14n8BifSGbLVexL5gc07",
  "77": "https://buy.stripe.com/6oUfZh2cUcGug2b0GV5gc08",
  "100": "https://buy.stripe.com/6oU00j04M35U8zJblz5gc09",
};

export const Route = createFileRoute("/checkout/$tier")({
  server: {
    handlers: {
      GET: ({ request, params }) => {
        const base = STRIPE_LINKS[params.tier];
        if (!base) return new Response("Not found", { status: 404 });
        const target = new URL(base);
        new URL(request.url).searchParams.forEach((v, k) => target.searchParams.set(k, v));
        // Guarda as UTMs no client_reference_id (base64url) para o webhook repassar à UTMify.
        const q = new URL(request.url).searchParams;
        const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck"];
        const utm: Record<string, string> = { tier: params.tier };
        for (const k of keys) { const v = q.get(k); if (v) utm[k] = v.slice(0, 120); }
        if (!q.get("client_reference_id")) {
          const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(utm)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
          if (b64.length <= 199) target.searchParams.set("client_reference_id", "u" + b64);
          else target.searchParams.set("client_reference_id", "u" + btoa(JSON.stringify({ tier: params.tier })).replace(/=+$/, ""));
          if (false) target.searchParams.set("client_reference_id", "u" + b64);
        }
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
