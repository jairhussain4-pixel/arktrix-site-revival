import { WHOP_PLANS } from "./whop";
import { withCheckoutTracking } from "./checkout-tracking";

const SITE = "https://timetoprosperity.com";

export type CheckoutResult = { url: string } | { failed: true } | null;

/** Cria um checkout Whop com metadados; nunca recorre a um link de plano sem metadados. */
export async function whopCheckoutUrl(tier: string, ref: string, tracking: Record<string, string>, identifiers: Record<string, string>, fetchImpl: typeof fetch = fetch, delayMs = 300): Promise<CheckoutResult> {
  const w = WHOP_PLANS[tier];
  if (!w) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) { console.error("Whop checkout: WHOP_API_KEY missing"); return { failed: true }; }
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: w.plan, metadata: { ref, tier, ...tracking, ...identifiers, site: "ttp" }, redirect_url: withCheckoutTracking(SITE + w.redirect, tracking) }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url)) return { url: withCheckoutTracking(j.purchase_url, tracking) };
        console.error("Whop checkout: missing purchase_url");
      } else {
        console.error("Whop checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) { console.error("Whop checkout error", e); retryable = true; }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return { failed: true };
}

/** 502 page that retries the same /checkout/{tier} URL (query string included). */
export function checkoutRetryResponse(currentUrl: string): Response {
  const u = new URL(currentUrl);
  const self = JSON.stringify(u.pathname + u.search).replace(/</g, "\\u003c");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One moment…</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 16px"><h1>Preparing your secure checkout…</h1><p>Something took longer than expected. Please try again — we'll retry automatically in a moment.</p><script>setTimeout(function(){location.replace(${self});},2000);</script></body></html>`;
  return new Response(html, { status: 502, headers: { "content-type": "text/html; charset=utf-8", "referrer-policy": "no-referrer", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}

