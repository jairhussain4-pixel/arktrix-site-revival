import type { CheckoutItemInput } from "@whop/elements/checkout";
import {
  ORDER_BUMPS,
  buildCheckoutMetadata,
  buildOfferBackUrl,
  buildUpsellReturnUrl,
  type FrontTierKey,
  type OrderBumpSpec,
} from "./checkout-test-config";
import { OFFER4_BUMP_PLANS, OFFER4_FRONT_PLANS } from "./whop";

/**
 * Offer 4 (Jesus quiz): /quiz-4 → /offer-4 → /checkout-4 → /offer-4/upsell → /offer-4/upsell-2 → /offer-4/upsell-3 → /offer-4/members.
 * Browser-safe. Everything here is offer 4's own; offer 1's maps and pages are only read, never changed.
 */
export const OFFER4_PATHS = {
  offer: "/offer-4",
  checkout: "/checkout-4",
  upsell1: "/offer-4/upsell",
  upsell2: "/offer-4/upsell-2",
  upsell3: "/offer-4/upsell-3",
  vip: "/offer-4/vip-blessing",
  members: "/offer-4/members",
} as const;

/** Front tier → price key of OFFER4_FRONT_PLANS (same four prices as offer 1). */
const OFFER4_TIER_PRICE: Record<FrontTierKey, string> = {
  starter: "27",
  core: "47",
  abundance: "77",
  covenant: "100",
};

function offer4FrontPlan(tier: FrontTierKey): string {
  const plan = OFFER4_FRONT_PLANS[OFFER4_TIER_PRICE[tier]];
  if (!plan) throw new Error(`Offer 4 has no plan for tier ${tier}`);
  return plan;
}

/** Same bump cards as offer 1, charged on offer 4's dedicated bump plans. */
export const OFFER4_ORDER_BUMPS: readonly [OrderBumpSpec, OrderBumpSpec] = [
  { ...ORDER_BUMPS[0], planId: OFFER4_BUMP_PLANS.chains_broken },
  { ...ORDER_BUMPS[1], planId: OFFER4_BUMP_PLANS.restored_hearts },
];

/**
 * Offer 4 upsell and VIP slugs reuse delivery tier keys, but have dedicated Whop plans and returns.
 */
export const OFFER4_UPSELLS: Readonly<Record<string, { tier: string; redirect: string }>> = {
  "97": { tier: "97", redirect: OFFER4_PATHS.upsell2 },
  "147": { tier: "147", redirect: OFFER4_PATHS.upsell2 },
  sanctuary: { tier: "19", redirect: OFFER4_PATHS.upsell3 },
  seals: { tier: "347", redirect: OFFER4_PATHS.members },
  "vip-147": { tier: "1147", redirect: OFFER4_PATHS.members },
  "vip-197": { tier: "1197", redirect: OFFER4_PATHS.members },
  "vip-297": { tier: "1297", redirect: OFFER4_PATHS.members },
};

/** Offer 4's own front plan plus its own optional order bumps. */
export function buildOffer4CheckoutItems(
  tier: FrontTierKey,
  bump1: boolean,
  bump2: boolean,
): CheckoutItemInput[] {
  const items: CheckoutItemInput[] = [{ plan: offer4FrontPlan(tier), quantity: 1 }];
  if (bump1) items.push({ plan: OFFER4_ORDER_BUMPS[0].planId, quantity: 1 });
  if (bump2) items.push({ plan: OFFER4_ORDER_BUMPS[1].planId, quantity: 1 });
  return items;
}

/** Same attribution metadata as offer 1, marked so every offer 4 sale can be told apart. */
export function buildOffer4CheckoutMetadata(
  tier: FrontTierKey,
  bump1: boolean,
  bump2: boolean,
  trackingParams?: Record<string, string>,
  metaIdentifiers?: Record<string, string>,
): Record<string, string> {
  return {
    ...buildCheckoutMetadata(tier, bump1, bump2, trackingParams, metaIdentifiers),
    offer: "4",
  };
}

export function buildOffer4ReturnUrl(
  origin: string,
  tier: FrontTierKey,
  params: Record<string, string>,
): string {
  const url = new URL(buildUpsellReturnUrl(origin, tier, params));
  url.pathname = OFFER4_PATHS.upsell1;
  return url.toString();
}

export function buildOffer4BackUrl(
  origin: string,
  search: string,
  params: Record<string, string>,
): string {
  const url = new URL(buildOfferBackUrl(origin, search, params));
  url.pathname = OFFER4_PATHS.offer;
  return url.toString();
}

/** Name typed in the offer 4 quiz (its own state key), used to prefill the checkout name. */
export function readOffer4QuizState(
  session: Storage | undefined,
  local?: Storage,
): { fromQuiz: boolean; name?: string } {
  for (const storage of [session, local]) {
    if (!storage) continue;
    try {
      const parsed = JSON.parse(storage.getItem("ttp4_offer_state") || "null") as {
        name?: unknown;
      } | null;
      if (!parsed || typeof parsed !== "object") continue;
      const name =
        typeof parsed.name === "string" && parsed.name.trim()
          ? parsed.name.trim().slice(0, 200)
          : undefined;
      return { fromQuiz: true, ...(name ? { name } : {}) };
    } catch {
      // ignore unreadable storage or invalid JSON
    }
  }
  return { fromQuiz: false };
}
