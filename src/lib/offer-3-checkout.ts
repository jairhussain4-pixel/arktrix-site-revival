import { whopMetadata, withCheckoutTracking } from "./checkout-tracking";
import { OFFER3_UPSELLS } from "./offer-3";
import { OFFER3_UPSELL_PLANS } from "./whop";
import type { CheckoutResult } from "./whop-checkout";

const SITE = "https://timetoprosperity.com";

/**
 * Whop checkout for an offer 3 (pt-PT) upsell: its dedicated euro plan, returning to the
 * next Portuguese page. Mirrors whopCheckoutUrl (retries, metadata, bounded return URL) without touching it.
 */
export async function offer3UpsellCheckoutUrl(slug: string, ref: string, tracking: Record<string, string>, identifiers: Record<string, string>, fetchImpl: typeof fetch = fetch, delayMs = 300): Promise<CheckoutResult> {
  const upsell = Object.hasOwn(OFFER3_UPSELLS, slug) ? OFFER3_UPSELLS[slug] : undefined;
  const plan = upsell ? OFFER3_UPSELL_PLANS[upsell.tier] : undefined;
  if (!upsell || !plan) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) { console.error("Offer 3 checkout: WHOP_API_KEY missing"); return { failed: true }; }
  // Whop limits return URLs to 512 characters: only the bounded session token crosses the return.
  const session = tracking["sck"];
  const returnTracking: Record<string, string> = session && /^pf_[A-Za-z0-9_-]{6,120}$/.test(session) ? { sck: session } : {};
  const redirectUrl = withCheckoutTracking(SITE + upsell.redirect, returnTracking);
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: plan, metadata: whopMetadata({ ref, tier: upsell.tier, ...tracking, ...identifiers, site: "ttp", offer: "3" }), redirect_url: redirectUrl }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url)) return { url: withCheckoutTracking(j.purchase_url, tracking) };
        console.error("Offer 3 checkout: missing purchase_url");
      } else {
        console.error("Offer 3 checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) { console.error("Offer 3 checkout error", e); retryable = true; }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return { failed: true };
}
