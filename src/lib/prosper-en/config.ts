/**
 * English offer "The Hour of Prosperity" (/prosper-en).
 * All Whop plan IDs and checkout URLs for this offer live here.
 * Existing offers never read this file.
 */

export const PROSPER_EN_OFFER = "prosper-en" as const;

export const PROSPER_EN_PATHS = {
  front: "/prosper-en",
  checkout: "/prosper-en/checkout",
  upsell1: "/prosper-en/upsell",
  upsell2: "/prosper-en/upsell-2",
  upsell3: "/prosper-en/upsell-3",
  bundle: "/prosper-en/bundle",
  members: "/prosper-en/members",
} as const;

const checkout = (id: string) => `https://whop.com/checkout/${id}/`;

export const PROSPER_EN_FRONT_PLANS = {
  seed: {
    slug: "seed",
    usd: 27,
    label: "I choose to begin – $27",
    productId: "prod_3R012pUv3zBFT",
    planId: "plan_fpZr4PK0Spyos",
    checkoutId: "ch_Y2pTQRoRZgYg9yH",
    checkoutUrl: checkout("ch_Y2pTQRoRZgYg9yH"),
  },
  roots: {
    slug: "roots",
    usd: 47,
    label: "I choose to grow – $47",
    productId: "prod_qfRDHc2jyFUBt",
    planId: "plan_3lcxeTe7SA4vs",
    checkoutId: "ch_Td7NVW01J7i6ErR",
    checkoutUrl: checkout("ch_Td7NVW01J7i6ErR"),
  },
  harvest: {
    slug: "harvest",
    usd: 77,
    label: "I choose to prosper – $77",
    productId: "prod_bSW3eXvpM3a6A",
    planId: "plan_rCNUrjgXUKx0L",
    checkoutId: "ch_x9jARwdUI5gPZxz",
    checkoutUrl: checkout("ch_x9jARwdUI5gPZxz"),
  },
  legacy: {
    slug: "legacy",
    usd: 100,
    label: "I choose the complete blessing – $100",
    productId: "prod_O0hSfX18Cn3Y1",
    planId: "plan_YdfrCBNNJDAyr",
    checkoutId: "ch_Pk1B389iG32whzB",
    checkoutUrl: checkout("ch_Pk1B389iG32whzB"),
  },
} as const;

export const PROSPER_EN_BUMP_PLANS = {
  bump9: {
    slug: "bump9",
    usd: 9,
    name: "Frequencies of Prosperity",
    productId: "prod_9JyXuSvhL3dwa",
    planId: "plan_uI6mWYQdsOnw7",
    checkoutId: "ch_y28bXBBJopjQnB4",
    checkoutUrl: checkout("ch_y28bXBBJopjQnB4"),
  },
  bump12: {
    slug: "bump12",
    usd: 12,
    name: "The Shield of Saint Michael",
    productId: "prod_2z4j1CRta6KRz",
    planId: "plan_F1CHOgpW3CGr0",
    checkoutId: "ch_FI6LyNzojHBh3FS",
    checkoutUrl: checkout("ch_FI6LyNzojHBh3FS"),
  },
  bump15: {
    slug: "bump15",
    usd: 15,
    name: "The Path of Saint Monica",
    productId: "prod_jpI4KKxBItqsH",
    planId: "plan_6hb1PRAXk1LVR",
    checkoutId: "ch_if7dlIxyjpxVfkP",
    checkoutUrl: checkout("ch_if7dlIxyjpxVfkP"),
  },
} as const;

export const PROSPER_EN_UPSELL_PLANS = {
  "97": {
    slug: "97",
    usd: 97,
    productId: "prod_78xDtU7UtwrWQ",
    planId: "plan_dHQvCHCTe5uvZ",
    checkoutId: "ch_olpCutYyZHYSaKd",
    checkoutUrl: checkout("ch_olpCutYyZHYSaKd"),
    redirect: PROSPER_EN_PATHS.upsell2,
  },
  sanctuary: {
    slug: "sanctuary",
    usd: 32,
    productId: "prod_E5WS2yneXHU3j",
    planId: "plan_GiuXctb1PEbYP",
    checkoutId: "ch_v31kBun6IYgPl88",
    checkoutUrl: checkout("ch_v31kBun6IYgPl88"),
    redirect: PROSPER_EN_PATHS.upsell3,
  },
  seals: {
    slug: "seals",
    usd: 47,
    productId: "prod_8hYT1ywRvqALG",
    planId: "plan_kGO5tYmxouwBZ",
    checkoutId: "ch_lA6adZ0Lg9rpb7j",
    checkoutUrl: checkout("ch_lA6adZ0Lg9rpb7j"),
    redirect: PROSPER_EN_PATHS.members,
  },
  bundle: {
    slug: "bundle",
    usd: 127,
    productId: "prod_oXWUH0sW8kGue",
    planId: "plan_oASfHmwzQfp9Y",
    checkoutId: "ch_vdsvnMJwPWqAoD4",
    checkoutUrl: checkout("ch_vdsvnMJwPWqAoD4"),
    redirect: PROSPER_EN_PATHS.members,
  },
} as const;

export type ProsperEnFrontSlug = keyof typeof PROSPER_EN_FRONT_PLANS;
export type ProsperEnUpsellSlug = keyof typeof PROSPER_EN_UPSELL_PLANS;
export type ProsperEnBumpSlug = keyof typeof PROSPER_EN_BUMP_PLANS;

export function prosperEnFrontPlan(slug: string) {
  return Object.hasOwn(PROSPER_EN_FRONT_PLANS, slug)
    ? PROSPER_EN_FRONT_PLANS[slug as ProsperEnFrontSlug]
    : undefined;
}

export function prosperEnUpsellPlan(slug: string) {
  return Object.hasOwn(PROSPER_EN_UPSELL_PLANS, slug)
    ? PROSPER_EN_UPSELL_PLANS[slug as ProsperEnUpsellSlug]
    : undefined;
}

export function prosperEnBumpPlan(slug: string) {
  return Object.hasOwn(PROSPER_EN_BUMP_PLANS, slug)
    ? PROSPER_EN_BUMP_PLANS[slug as ProsperEnBumpSlug]
    : undefined;
}

export function prosperEnCheckoutUrlForSlug(slug: string): string | undefined {
  return (
    prosperEnFrontPlan(slug)?.checkoutUrl ??
    prosperEnUpsellPlan(slug)?.checkoutUrl ??
    prosperEnBumpPlan(slug)?.checkoutUrl
  );
}

/**
 * Unique keys for Oferta 1's /checkout/$tier endpoint. Prefixed so they never
 * collide with offer 1 tiers such as 97, sanctuary, or seals.
 */
export const PROSPER_EN_CHECKOUT_PLANS: Readonly<
  Record<string, { plan: string; redirect: string; stage: string; tier: string; fallback: string; upsell: boolean }>
> = {
  "pe-seed": {
    plan: PROSPER_EN_FRONT_PLANS.seed.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "front",
    tier: "seed",
    fallback: PROSPER_EN_FRONT_PLANS.seed.checkoutUrl,
    upsell: false,
  },
  "pe-roots": {
    plan: PROSPER_EN_FRONT_PLANS.roots.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "front",
    tier: "roots",
    fallback: PROSPER_EN_FRONT_PLANS.roots.checkoutUrl,
    upsell: false,
  },
  "pe-harvest": {
    plan: PROSPER_EN_FRONT_PLANS.harvest.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "front",
    tier: "harvest",
    fallback: PROSPER_EN_FRONT_PLANS.harvest.checkoutUrl,
    upsell: false,
  },
  "pe-legacy": {
    plan: PROSPER_EN_FRONT_PLANS.legacy.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "front",
    tier: "legacy",
    fallback: PROSPER_EN_FRONT_PLANS.legacy.checkoutUrl,
    upsell: false,
  },
  "pe-bump9": {
    plan: PROSPER_EN_BUMP_PLANS.bump9.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "order_bump",
    tier: "bump9",
    fallback: PROSPER_EN_BUMP_PLANS.bump9.checkoutUrl,
    upsell: false,
  },
  "pe-bump12": {
    plan: PROSPER_EN_BUMP_PLANS.bump12.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "order_bump",
    tier: "bump12",
    fallback: PROSPER_EN_BUMP_PLANS.bump12.checkoutUrl,
    upsell: false,
  },
  "pe-bump15": {
    plan: PROSPER_EN_BUMP_PLANS.bump15.planId,
    redirect: PROSPER_EN_PATHS.upsell1,
    stage: "order_bump",
    tier: "bump15",
    fallback: PROSPER_EN_BUMP_PLANS.bump15.checkoutUrl,
    upsell: false,
  },
  "pe-97": {
    plan: PROSPER_EN_UPSELL_PLANS["97"].planId,
    redirect: PROSPER_EN_PATHS.upsell2,
    stage: "upsell_1",
    tier: "97",
    fallback: PROSPER_EN_UPSELL_PLANS["97"].checkoutUrl,
    upsell: true,
  },
  "pe-sanctuary": {
    plan: PROSPER_EN_UPSELL_PLANS.sanctuary.planId,
    redirect: PROSPER_EN_PATHS.upsell3,
    stage: "upsell_2",
    tier: "32",
    fallback: PROSPER_EN_UPSELL_PLANS.sanctuary.checkoutUrl,
    upsell: true,
  },
  "pe-seals": {
    plan: PROSPER_EN_UPSELL_PLANS.seals.planId,
    redirect: PROSPER_EN_PATHS.members,
    stage: "upsell_3",
    tier: "47",
    fallback: PROSPER_EN_UPSELL_PLANS.seals.checkoutUrl,
    upsell: true,
  },
  "pe-bundle": {
    plan: PROSPER_EN_UPSELL_PLANS.bundle.planId,
    redirect: PROSPER_EN_PATHS.members,
    stage: "bundle",
    tier: "127",
    fallback: PROSPER_EN_UPSELL_PLANS.bundle.checkoutUrl,
    upsell: true,
  },
};

export function prosperEnCheckoutPlan(key: string) {
  return Object.hasOwn(PROSPER_EN_CHECKOUT_PLANS, key) ? PROSPER_EN_CHECKOUT_PLANS[key] : undefined;
}

/** Map /prosper-en/checkout/{seed,...} slugs onto the shared /checkout/pe-* keys. */
export const PROSPER_EN_SLUG_TO_CHECKOUT_KEY: Readonly<Record<string, string>> = {
  seed: "pe-seed",
  roots: "pe-roots",
  harvest: "pe-harvest",
  legacy: "pe-legacy",
  bump9: "pe-bump9",
  bump12: "pe-bump12",
  bump15: "pe-bump15",
  "97": "pe-97",
  sanctuary: "pe-sanctuary",
  seals: "pe-seals",
  bundle: "pe-bundle",
};

export const PROSPER_EN_BUMP_PLAN_IDS: readonly string[] = Object.values(PROSPER_EN_BUMP_PLANS).map(
  (b) => b.planId,
);

export const PROSPER_EN_PLAN_IDS: readonly string[] = [
  ...Object.values(PROSPER_EN_FRONT_PLANS).map((p) => p.planId),
  ...Object.values(PROSPER_EN_UPSELL_PLANS).map((p) => p.planId),
  ...PROSPER_EN_BUMP_PLAN_IDS,
];

export function isProsperEnPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && PROSPER_EN_PLAN_IDS.includes(planId);
}

export function isProsperEnBumpPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && PROSPER_EN_BUMP_PLAN_IDS.includes(planId);
}

export function isProsperEnPayment(
  planIds: readonly string[],
  metadata?: Record<string, unknown> | null,
): boolean {
  if (planIds.some((id) => isProsperEnPlan(id))) return true;
  return metadata?.["funnel"] === PROSPER_EN_OFFER;
}

/** Fallback when Whop sends funnel metadata without a recognised plan id. */
export function prosperEnPlanIdFromMetadata(
  metadata?: Record<string, unknown> | null,
): string | undefined {
  if (metadata?.["funnel"] !== PROSPER_EN_OFFER) return undefined;
  const stage = typeof metadata["stage"] === "string" ? metadata["stage"] : "";
  const tier = typeof metadata["tier"] === "string" ? metadata["tier"] : "";
  if (stage === "front" && prosperEnFrontPlan(tier)) return prosperEnFrontPlan(tier)!.planId;
  if (stage === "order_bump" && prosperEnBumpPlan(tier)) return prosperEnBumpPlan(tier)!.planId;
  if (stage === "upsell_1") return PROSPER_EN_UPSELL_PLANS["97"].planId;
  if (stage === "upsell_2") return PROSPER_EN_UPSELL_PLANS.sanctuary.planId;
  if (stage === "upsell_3") return PROSPER_EN_UPSELL_PLANS.seals.planId;
  if (stage === "bundle") return PROSPER_EN_UPSELL_PLANS.bundle.planId;
  return undefined;
}
