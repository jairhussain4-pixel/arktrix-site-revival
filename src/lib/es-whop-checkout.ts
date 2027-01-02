import { whopMetadata, withCheckoutTracking } from "./checkout-tracking";
import { ES_UPSELL_PLANS } from "./es-checkout";
import type { CheckoutResult } from "./whop-checkout";

const SITE = "https://timetoprosperity.com";

/**
 * Creates a Whop Checkout Configuration for a Spanish upsell (/es/checkout/{97,147,sanctuary,seals}).
 * Mirrors whopCheckoutUrl (retries, bounded returnUrl with `sck`, tracking + meta identifiers, `lang: "es"`).
 */
export async function esUpsellCheckoutUrl(
  slug: string,
  ref: string,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
  delayMs = 300,
): Promise<CheckoutResult> {
  const upsell = Object.hasOwn(ES_UPSELL_PLANS, slug) ? ES_UPSELL_PLANS[slug] : undefined;
  if (!upsell) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) {
    console.error("ES Whop checkout: WHOP_API_KEY missing");
    return { failed: true };
  }
  const session = tracking["sck"];
  const returnTracking: Record<string, string> = session && /^pf_[A-Za-z0-9_-]{6,120}$/.test(session) ? { sck: session } : {};
  const redirectUrl = withCheckoutTracking(SITE + upsell.redirect, returnTracking);
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          variant_id: upsell.plan,
          metadata: whopMetadata({
            ref,
            tier: upsell.tier,
            lang: "es",
            ...tracking,
            ...identifiers,
            site: "ttp",
          }),
          redirect_url: redirectUrl,
        }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url)) {
          return { url: withCheckoutTracking(j.purchase_url, tracking) };
        }
        console.error("ES Whop checkout: missing purchase_url");
      } else {
        console.error("ES Whop checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) {
      console.error("ES Whop checkout error", e);
      retryable = true;
    }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return { failed: true };
}

export function esCheckoutRetryResponse(currentUrl: string): Response {
  const u = new URL(currentUrl);
  const self = JSON.stringify(u.pathname + u.search).replace(/</g, "\\u003c");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Un momento…</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 16px"><h1>Preparando tu pago seguro…</h1><p>Algo tardó más de lo esperado. Por favor espera — lo reintentaremos automáticamente en unos segundos.</p><script>setTimeout(function(){location.replace(${self});},2000);</script></body></html>`;
  return new Response(html, {
    status: 502,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "referrer-policy": "no-referrer",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
