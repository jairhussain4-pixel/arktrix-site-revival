import { checkoutMetaIdentifiers, requestTrackingParams, trackingValues, withCheckoutTracking } from "../checkout-tracking";
import { buyerEmailForSession, whopCheckoutUrl, withPrefilledEmail } from "../whop-checkout";
import {
  PROSPER_EN_SLUG_TO_CHECKOUT_KEY,
  prosperEnCheckoutPlan,
  prosperEnCheckoutUrlForSlug,
} from "./config";
import type { CheckoutResult } from "../whop-checkout";

/**
 * Creates a fresh Whop checkout configuration through the same helper Oferta 1 uses.
 * Fixed ch_ links are returned only when that endpoint fails.
 */
export async function prosperEnCheckoutUrl(
  slug: string,
  ref: string,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
): Promise<CheckoutResult> {
  const key = PROSPER_EN_SLUG_TO_CHECKOUT_KEY[slug] ?? slug;
  const mapped = prosperEnCheckoutPlan(key);
  if (!mapped) return null;
  const created = await whopCheckoutUrl(key, ref, tracking, identifiers);
  if (created && "url" in created) {
    let url = created.url;
    if (mapped.upsell) url = withPrefilledEmail(url, await buyerEmailForSession(tracking["sck"]));
    return { url };
  }
  const fallback = prosperEnCheckoutUrlForSlug(slug) ?? mapped.fallback;
  return { url: withCheckoutTracking(fallback, tracking) };
}

export function prosperEnCheckoutComingSoon(): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout unavailable</title></head><body style="font-family:Georgia,serif;text-align:center;padding:48px 16px"><h1>Checkout unavailable</h1><p>This payment link does not exist.</p></body></html>`,
    {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    },
  );
}

export { checkoutMetaIdentifiers, requestTrackingParams, trackingValues };
