import type { CheckoutItemInput } from "@whop/elements/checkout";
import { buildCheckoutMetadata, buildOfferBackUrl, buildUpsellReturnUrl, type FrontTierKey } from "./checkout-test-config";
import { OFFER3_FRONT_PLANS } from "./whop";

/**
 * Offer 3 (pt-PT, euros): /quiz-3 → /offer-3 → /checkout-3 → /upsell-pt → /upsell2-pt → /upsell3-pt → /members-pt.
 * Browser-safe. Everything here is offer 3's own; the other offers' maps and pages are only read.
 */
export const OFFER3_PATHS = {
  offer: "/offer-3",
  checkout: "/checkout-3",
  upsell1: "/upsell-pt",
  upsell2: "/upsell2-pt",
  upsell3: "/upsell3-pt",
  members: "/members-pt",
} as const;

export interface Offer3TierSpec {
  /** Price in euros, also the key of OFFER3_FRONT_PLANS. */
  price: number;
  title: string;
  summary: string;
}

/** The owner's euro prices for Portugal: 27 € / 47 € / 77 € / 100 €. */
export const OFFER3_TIERS: Readonly<Record<FrontTierKey, Offer3TierSpec>> = {
  starter: { price: 27, title: "Semente de Fé — 50 Orações Sagradas", summary: "50 Orações Sagradas e Versículos Bíblicos, em português" },
  core: { price: 47, title: "Semente de Fé — 100 Orações Sagradas", summary: "100 Orações Sagradas e Versículos Bíblicos, em português" },
  abundance: { price: 77, title: "Semente de Fé — 150 Orações Sagradas", summary: "150 Orações Sagradas e Versículos Bíblicos, em português" },
  covenant: { price: 100, title: "Semente de Fé — O Tesouro Completo de 200 Orações", summary: "O Tesouro Completo de 200 Orações Sagradas e Versículos Bíblicos, em português" },
};

function offer3FrontPlan(tier: FrontTierKey): string {
  const plan = OFFER3_FRONT_PLANS[String(OFFER3_TIERS[tier].price)];
  if (!plan) throw new Error(`Offer 3 has no plan for tier ${tier}`);
  return plan;
}

/** Upsell slugs → delivery tier key and the next Portuguese page. */
export const OFFER3_UPSELLS: Readonly<Record<string, { tier: string; redirect: string }>> = {
  "97": { tier: "97", redirect: OFFER3_PATHS.upsell2 },
  "147": { tier: "147", redirect: OFFER3_PATHS.upsell2 },
  sanctuary: { tier: "19", redirect: OFFER3_PATHS.upsell3 },
  seals: { tier: "347", redirect: OFFER3_PATHS.members },
};

/** One euro plan per order: the dollar add-ons of the other offers are never sold here. */
export function buildOffer3CheckoutItems(tier: FrontTierKey): CheckoutItemInput[] {
  return [{ plan: offer3FrontPlan(tier), quantity: 1 }];
}

/** Same attribution metadata as the other offers, marked so every offer 3 sale can be told apart. */
export function buildOffer3CheckoutMetadata(
  tier: FrontTierKey,
  trackingParams?: Record<string, string>,
  metaIdentifiers?: Record<string, string>,
): Record<string, string> {
  return { ...buildCheckoutMetadata(tier, false, false, trackingParams, metaIdentifiers), offer: "3" };
}

export function buildOffer3ReturnUrl(origin: string, tier: FrontTierKey, params: Record<string, string>): string {
  const url = new URL(buildUpsellReturnUrl(origin, tier, params));
  url.pathname = OFFER3_PATHS.upsell1;
  return url.toString();
}

export function buildOffer3BackUrl(origin: string, search: string, params: Record<string, string>): string {
  const url = new URL(buildOfferBackUrl(origin, search, params));
  url.pathname = OFFER3_PATHS.offer;
  return url.toString();
}

/** Name typed in the offer 3 quiz (its own state key), used to prefill the checkout name. */
export function readOffer3QuizName(session: Storage | undefined, local?: Storage): string | undefined {
  for (const storage of [session, local]) {
    if (!storage) continue;
    try {
      const parsed = JSON.parse(storage.getItem("ttp3_offer_state") || "null") as { name?: unknown } | null;
      if (parsed && typeof parsed === "object" && typeof parsed.name === "string" && parsed.name.trim()) return parsed.name.trim().slice(0, 200);
    } catch {
      // ignore unreadable storage or invalid JSON
    }
  }
  return undefined;
}
