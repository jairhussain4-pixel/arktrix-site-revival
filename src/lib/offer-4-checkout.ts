import { whopMetadata, withCheckoutTracking } from "./checkout-tracking";
import { OFFER4_UPSELLS } from "./offer-4";
import { OFFER4_UPSELL_PLANS, OFFER4_VIP_PLANS } from "./whop";
import type { CheckoutResult } from "./whop-checkout";

const SITE = "https://timetoprosperity.com";

function offer4PlanForSlug(slug: string): string | undefined {
  const upsell = Object.hasOwn(OFFER4_UPSELLS, slug) ? OFFER4_UPSELLS[slug] : undefined;
  if (!upsell) return undefined;
  return OFFER4_UPSELL_PLANS[upsell.tier] ?? OFFER4_VIP_PLANS[upsell.tier];
}

/**
 * Whop checkout for an offer 4 upsell or VIP plan: its dedicated plan, returning to offer 4's
 * own next page. Mirrors whopCheckoutUrl (retries, metadata, bounded return URL) without touching it.
 */
export async function offer4UpsellCheckoutUrl(
  slug: string,
  ref: string,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
  delayMs = 300,
): Promise<CheckoutResult> {
  const upsell = Object.hasOwn(OFFER4_UPSELLS, slug) ? OFFER4_UPSELLS[slug] : undefined;
  const plan = offer4PlanForSlug(slug);
  if (!upsell || !plan) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) {
    console.error("Offer 4 checkout: WHOP_API_KEY missing");
    return { failed: true };
  }
  // Whop limits return URLs to 512 characters: only the bounded session token crosses the return.
  const session = tracking["sck"];
  const returnTracking: Record<string, string> =
    session && /^pf_[A-Za-z0-9_-]{6,120}$/.test(session) ? { sck: session } : {};
  const redirectUrl = withCheckoutTracking(SITE + upsell.redirect, returnTracking);
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          variant_id: plan,
          metadata: whopMetadata({
            ref,
            tier: upsell.tier,
            ...tracking,
            ...identifiers,
            site: "ttp",
            offer: "4",
          }),
          redirect_url: redirectUrl,
        }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url))
          return { url: withCheckoutTracking(j.purchase_url, tracking) };
        console.error("Offer 4 checkout: missing purchase_url");
      } else {
        console.error("Offer 4 checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) {
      console.error("Offer 4 checkout error", e);
      retryable = true;
    }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return { failed: true };
}
