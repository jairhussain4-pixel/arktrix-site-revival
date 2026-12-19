import type { CheckoutItemInput } from "@whop/elements/checkout";
import {
  ORDER_BUMPS,
  buildCheckoutMetadata,
  buildOfferBackUrl,
  buildUpsellReturnUrl,
  type FrontTierKey,
} from "./checkout-test-config";
import { OFFER2_FRONT_PLANS } from "./whop";

/**
 * Offer 2 (Time To Thrive): /quiz-2 → /offer-2 → /checkout-2 → /upsell-2-1 → /upsell-2-2 → /upsell-2-3 → /members.
 * Browser-safe. Everything here is offer 2's own; offer 1's maps and pages are only read, never changed.
 */
export const OFFER2_PATHS = {
  offer: "/offer-2",
  checkout: "/checkout-2",
  upsell1: "/upsell-2-1",
  upsell2: "/upsell-2-2",
  upsell3: "/upsell-2-3",
} as const;

/** Front tier → price key of OFFER2_FRONT_PLANS (same four prices as offer 1). */
const OFFER2_TIER_PRICE: Record<FrontTierKey, string> = { starter: "27", core: "47", abundance: "77", covenant: "100" };

function offer2FrontPlan(tier: FrontTierKey): string {
  const plan = OFFER2_FRONT_PLANS[OFFER2_TIER_PRICE[tier]];
  if (!plan) throw new Error(`Offer 2 has no plan for tier ${tier}`);
  return plan;
}

/**
 * Offer 2 upsell slugs. `tier` is offer 1's upsell tier key (same product and plan);
 * only the page the buyer returns to after paying is different.
 */
export const OFFER2_UPSELLS: Readonly<Record<string, { tier: string; redirect: string }>> = {
  "97": { tier: "97", redirect: OFFER2_PATHS.upsell2 },
  "147": { tier: "147", redirect: OFFER2_PATHS.upsell2 },
  sanctuary: { tier: "19", redirect: OFFER2_PATHS.upsell3 },
  seals: { tier: "347", redirect: "/members" },
};

/** Offer 2's own front plan plus the same optional order bumps as offer 1. */
export function buildOffer2CheckoutItems(tier: FrontTierKey, bump1: boolean, bump2: boolean): CheckoutItemInput[] {
  const items: CheckoutItemInput[] = [{ plan: offer2FrontPlan(tier), quantity: 1 }];
  if (bump1) items.push({ plan: ORDER_BUMPS[0].planId, quantity: 1 });
  if (bump2) items.push({ plan: ORDER_BUMPS[1].planId, quantity: 1 });
  return items;
}

/** Same attribution metadata as offer 1, marked so every offer 2 sale can be told apart. */
export function buildOffer2CheckoutMetadata(
  tier: FrontTierKey,
  bump1: boolean,
  bump2: boolean,
  trackingParams?: Record<string, string>,
  metaIdentifiers?: Record<string, string>,
): Record<string, string> {
  return { ...buildCheckoutMetadata(tier, bump1, bump2, trackingParams, metaIdentifiers), offer: "2" };
}

export function buildOffer2ReturnUrl(origin: string, tier: FrontTierKey, params: Record<string, string>): string {
  const url = new URL(buildUpsellReturnUrl(origin, tier, params));
  url.pathname = OFFER2_PATHS.upsell1;
  return url.toString();
}

export function buildOffer2BackUrl(origin: string, search: string, params: Record<string, string>): string {
  const url = new URL(buildOfferBackUrl(origin, search, params));
  url.pathname = OFFER2_PATHS.offer;
  return url.toString();
}

/** Name typed in the offer 2 quiz (its own state key), used to prefill the checkout name. */
export function readOffer2QuizState(session: Storage | undefined, local?: Storage): { fromQuiz: boolean; name?: string } {
  for (const storage of [session, local]) {
    if (!storage) continue;
    try {
      const parsed = JSON.parse(storage.getItem("ttt_offer_state") || "null") as { name?: unknown } | null;
      if (!parsed || typeof parsed !== "object") continue;
      const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 200) : undefined;
      return { fromQuiz: true, ...(name ? { name } : {}) };
    } catch {
      // ignore unreadable storage or invalid JSON
    }
  }
  return { fromQuiz: false };
}
