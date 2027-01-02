import { whopMetadata, withCheckoutTracking } from "./checkout-tracking";
import { SACRED_TEST_PLANS } from "./whop";

const SITE = "https://timetoprosperity.com";

export type SacredSeed = "27" | "47" | "77" | "100";

/**
 * Fixed Whop checkout links of The Sacred Test. They carry no visitor attribution, so they
 * are only the safety net when a tracked checkout cannot be created.
 */
export const SACRED_FALLBACK_CHECKOUTS: Readonly<Record<SacredSeed, string>> = {
  "27": "https://whop.com/checkout/ch_7qyIiX725jz8vOo/",
  "47": "https://whop.com/checkout/ch_19gNopZ94yKYVNR/",
  "77": "https://whop.com/checkout/ch_qjzP0Z9YDjAucdj/",
  "100": "https://whop.com/checkout/ch_xBFtN0DWPAubj1S/",
};

export function isSacredSeed(value: string): value is SacredSeed {
  return Object.hasOwn(SACRED_FALLBACK_CHECKOUTS, value);
}

export function sacredPlanForSeed(seed: SacredSeed): string | undefined {
  return Object.entries(SACRED_TEST_PLANS).find(([, plan]) => plan.seed === seed)?.[0];
}

export interface SacredCheckout {
  url: string;
  /** False when the fixed link was used, which records the sale without UTMs. */
  tracked: boolean;
}

/**
 * Whop checkout for one Sacred Test seed. UTMs, Meta identifiers and the quiz first name go
 * into the payment metadata, which is what the webhook reads; Whop ignores query strings on
 * fixed checkout links. Never blocks a sale: any failure falls back to the fixed link.
 */
export async function sacredCheckoutUrl(
  seed: SacredSeed,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
  firstName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SacredCheckout> {
  const fallback: SacredCheckout = {
    url: withCheckoutTracking(SACRED_FALLBACK_CHECKOUTS[seed], tracking),
    tracked: false,
  };
  const plan = sacredPlanForSeed(seed);
  const key = process.env["WHOP_API_KEY"];
  if (!plan || !key) {
    console.error("Sacred Test checkout: plan or WHOP_API_KEY missing", { seed });
    return fallback;
  }
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          variant_id: plan,
          metadata: whopMetadata({
            ...tracking,
            ...identifiers,
            ...(firstName ? { first_name: firstName } : {}),
            seed,
            funnel: "sacred-test",
            site: "ttp",
          }),
          redirect_url: `${SITE}/sacred-test/upsell?seed=${seed}`,
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && /^https:\/\/whop\.com\/checkout\//.test(j.purchase_url)) {
          return { url: withCheckoutTracking(j.purchase_url, tracking), tracked: true };
        }
        console.error("Sacred Test checkout: missing purchase_url");
        return fallback;
      }
      console.error("Sacred Test checkout failed", r.status, await r.text());
      if (r.status < 500) return fallback;
    } catch (e) {
      console.error("Sacred Test checkout error", e);
    }
  }
  return fallback;
}
