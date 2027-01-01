/**
 * French offer "L'Heure de Prospérer" (/prosperer).
 * All Whop plan IDs and checkout URLs for this offer live here.
 * Business: biz_SJDYoxO5vbhris. Existing offers never read this file.
 */

export const PROSPERER_OFFER = "prosperer" as const;

export const PROSPERER_PATHS = {
  front: "/prosperer",
  checkout: "/prosperer/checkout",
  upsell1: "/prosperer/upsell",
  upsell2: "/prosperer/upsell-2",
  upsell3: "/prosperer/upsell-3",
  vip: "/prosperer/vip-blessing",
  members: "/prosperer/members",
} as const;

const checkout = (id: string) => `https://whop.com/checkout/${id}/`;

/** Front seeds shown on /prosperer. Prices are euros. */
export const PROSPERER_FRONT_PLANS = {
  graine: {
    slug: "graine",
    euros: 19,
    label: "Je choisis de commencer – 19 €",
    title: "Graine — 50 Prières Sacrées et Versets Bibliques",
    productId: "prod_B6aJgRTMVw6FB",
    planId: "plan_wMsq2axJIp3Ph",
    checkoutId: "ch_qkhagcLPtbVmZo5",
    checkoutUrl: checkout("ch_qkhagcLPtbVmZo5"),
  },
  racines: {
    slug: "racines",
    euros: 29,
    label: "Je choisis de grandir – 29 €",
    title: "Racines — 100 Prières Sacrées et Versets Bibliques",
    productId: "prod_exip5Y22J4RZI",
    planId: "plan_4qxyZgy42AS5A",
    checkoutId: "ch_IfpTeWJOOqg9qN0",
    checkoutUrl: checkout("ch_IfpTeWJOOqg9qN0"),
  },
  moisson: {
    slug: "moisson",
    euros: 49,
    label: "Je choisis de prospérer – 49 €",
    title: "Moisson — 150 Prières Sacrées et Versets Bibliques",
    productId: "prod_sowD13rIygUQl",
    planId: "plan_hkD3RS6TdO2so",
    checkoutId: "ch_aQCmvJHlp6VX8LD",
    checkoutUrl: checkout("ch_aQCmvJHlp6VX8LD"),
  },
  heritage: {
    slug: "heritage",
    euros: 79,
    label: "Je choisis la bénédiction complète – 79 €",
    title: "Héritage — Le Trésor Complet de 200 Prières Sacrées",
    productId: "prod_GXukx4qwn3ItJ",
    planId: "plan_X6yK91icUQpRH",
    checkoutId: "ch_81h6GrGtTG7Pfxp",
    checkoutUrl: checkout("ch_81h6GrGtTG7Pfxp"),
  },
} as const;

/** Same two add-ons as Oferta 1, with dedicated euro plans. */
export const PROSPERER_BUMP_PLANS = {
  chains_broken: {
    id: "chains_broken" as const,
    euros: 17,
    name: "Chaînes Brisées et Eaux Paisibles",
    productId: "prod_so9PXLM6EkhTR",
    planId: "plan_iwTPSiIrV40f3",
    checkoutId: "ch_BgR4U2Ahlk1YQux",
    checkoutUrl: checkout("ch_BgR4U2Ahlk1YQux"),
  },
  restored_hearts: {
    id: "restored_hearts" as const,
    euros: 14,
    name: "Cœurs Restaurés",
    productId: "prod_ffYIZcVconnG6",
    planId: "plan_gtmx032lfTw0T",
    checkoutId: "ch_t6PY5QCrCq7knLd",
    checkoutUrl: checkout("ch_t6PY5QCrCq7knLd"),
  },
} as const;

export const PROSPERER_UPSELL_PLANS = {
  "97": {
    slug: "97",
    tier: "97",
    euros: 97,
    productId: "prod_6wFHVjpwSSwRu",
    planId: "plan_34MjEjCtRCSJ0",
    checkoutId: "ch_QPKVn1LyJaWi4n4",
    checkoutUrl: checkout("ch_QPKVn1LyJaWi4n4"),
    redirect: PROSPERER_PATHS.upsell2,
  },
  "147": {
    slug: "147",
    tier: "147",
    euros: 47,
    productId: "prod_6wFHVjpwSSwRu",
    planId: "plan_QyzlTSUcTXeWn",
    checkoutId: "ch_QgzxmoPmbhC32x2",
    checkoutUrl: checkout("ch_QgzxmoPmbhC32x2"),
    redirect: PROSPERER_PATHS.upsell2,
  },
  sanctuary: {
    slug: "sanctuary",
    tier: "19",
    euros: 19,
    productId: "prod_O73fGuy054tDa",
    planId: "plan_K2V82Cx8oykJV",
    checkoutId: "ch_B3hBLRd3WV9Ofcb",
    checkoutUrl: checkout("ch_B3hBLRd3WV9Ofcb"),
    redirect: PROSPERER_PATHS.upsell3,
  },
  seals: {
    slug: "seals",
    tier: "347",
    euros: 47,
    productId: "prod_07J1NX0UL1mcT",
    planId: "plan_BVH9XTA33EhJ0",
    checkoutId: "ch_9Q0wzl9RDm9oWqH",
    checkoutUrl: checkout("ch_9Q0wzl9RDm9oWqH"),
    redirect: PROSPERER_PATHS.members,
  },
  "vip-147": {
    slug: "vip-147",
    tier: "1147",
    euros: 147,
    productId: "prod_b1Zjcjlf28cQS",
    planId: "plan_GlmuEAu4riPVm",
    checkoutId: "ch_43eknbtXQAC6M8Y",
    checkoutUrl: checkout("ch_43eknbtXQAC6M8Y"),
    redirect: PROSPERER_PATHS.members,
  },
  "vip-197": {
    slug: "vip-197",
    tier: "1197",
    euros: 197,
    productId: "prod_wS3ZjlNGjZ7o5",
    planId: "plan_SwVukqJgPobM2",
    checkoutId: "ch_WxQXC5RzvsP4qY5",
    checkoutUrl: checkout("ch_WxQXC5RzvsP4qY5"),
    redirect: PROSPERER_PATHS.members,
  },
  "vip-297": {
    slug: "vip-297",
    tier: "1297",
    euros: 297,
    productId: "prod_1CIJmy5DshSqw",
    planId: "plan_NgyjPiFk9P1nG",
    checkoutId: "ch_uTqPiceTOupX6qs",
    checkoutUrl: checkout("ch_uTqPiceTOupX6qs"),
    redirect: PROSPERER_PATHS.members,
  },
} as const;

export type ProspererFrontSlug = keyof typeof PROSPERER_FRONT_PLANS;
export type ProspererUpsellSlug = keyof typeof PROSPERER_UPSELL_PLANS;

export function prospererFrontPlan(slug: string) {
  return Object.hasOwn(PROSPERER_FRONT_PLANS, slug)
    ? PROSPERER_FRONT_PLANS[slug as ProspererFrontSlug]
    : undefined;
}

export function prospererUpsellPlan(slug: string) {
  return Object.hasOwn(PROSPERER_UPSELL_PLANS, slug)
    ? PROSPERER_UPSELL_PLANS[slug as ProspererUpsellSlug]
    : undefined;
}

export function prospererCheckoutUrlForSlug(slug: string): string | undefined {
  return prospererFrontPlan(slug)?.checkoutUrl ?? prospererUpsellPlan(slug)?.checkoutUrl;
}

export const PROSPERER_BUMP_PLAN_IDS: readonly string[] = Object.values(PROSPERER_BUMP_PLANS).map(
  (b) => b.planId,
);

export const PROSPERER_PLAN_IDS: readonly string[] = [
  ...Object.values(PROSPERER_FRONT_PLANS).map((p) => p.planId),
  ...Object.values(PROSPERER_UPSELL_PLANS).map((p) => p.planId),
  ...PROSPERER_BUMP_PLAN_IDS,
];

export function isProspererPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && PROSPERER_PLAN_IDS.includes(planId);
}

export function isProspererBumpPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && PROSPERER_BUMP_PLAN_IDS.includes(planId);
}
