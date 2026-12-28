import type { CheckoutItemInput } from "@whop/elements/checkout";
import {
  buildCheckoutMetadata,
  buildOfferBackUrl,
  buildUpsellReturnUrl,
  type FrontTierKey,
} from "./checkout-test-config";

export interface EsFrontTierSpec {
  key: FrontTierKey;
  label: string;
  title: string;
  price: number;
  planId: string;
  summary: string;
}

export interface EsOrderBumpSpec {
  id: "chains_broken" | "restored_hearts";
  name: string;
  badge: string;
  title: string;
  originalPrice: number;
  price: number;
  planId: string;
  imageUrl: string;
  imageAlt: string;
  copy: string;
  metadataKey: "bump_chains_broken" | "bump_restored_hearts";
}

export const ES_CHECKOUT_PATHS = {
  offer: "/es/offer",
  checkout: "/es/checkout",
  upsell1: "/es/upsell",
  upsell2: "/es/upsell-2",
  upsell3: "/es/upsell-3",
  members: "/es/members",
} as const;

/** Front-end one-time Spanish Whop plans ($27 / $47 / $77 / $100). */
export const ES_FRONT_TIERS: Readonly<Record<FrontTierKey, EsFrontTierSpec>> = {
  starter: {
    key: "starter",
    label: "Esencial",
    title: "Kit de Bendición Esencial — 50 Oraciones Sagradas",
    price: 27,
    planId: "plan_ASawKu5DG0O3v",
    summary: "Guion Personalizado + Plan de Fe y Abundancia (50 Oraciones) + 3 guías de regalo",
  },
  core: {
    key: "core",
    label: "Familia y Provisión",
    title: "Kit de Familia y Provisión — 100 Oraciones Sagradas",
    price: 47,
    planId: "plan_Nsny6hEzgdV5r",
    summary: "Guion Personalizado + Plan de Fe y Abundancia (100 Oraciones) + 3 guías de regalo",
  },
  abundance: {
    key: "abundance",
    label: "Restauración",
    title: "Kit de Restauración — 150 Oraciones Sagradas",
    price: 77,
    planId: "plan_F9RXkzBx6P6mN",
    summary: "Guion Personalizado + Plan de Fe y Abundancia (150 Oraciones) + 3 guías de regalo",
  },
  covenant: {
    key: "covenant",
    label: "Reino Completo",
    title: "Kit Completo del Reino — 200 Oraciones Sagradas",
    price: 100,
    planId: "plan_TEk0dPh31H4y2",
    summary: "Guion Personalizado + Plan de Fe y Abundancia (200 Oraciones) + 3 guías de regalo",
  },
};

/** Spanish Order Bumps added to /es/checkout (both unchecked by default). */
export const ES_ORDER_BUMPS: readonly [EsOrderBumpSpec, EsOrderBumpSpec] = [
  {
    id: "chains_broken",
    name: "Cadenas Rotas y Aguas Tranquilas",
    badge: "MÁS POPULAR · COMPLEMENTO ÚNICO",
    title: "¡Sí! Añade Cadenas Rotas y Aguas Tranquilas — Solo $17",
    originalPrice: 47,
    price: 17,
    planId: "plan_Uz0dKjeKUXUjd",
    imageUrl: "/images/order-bump-chains-broken.jpg",
    imageAlt: "Jesús rompiendo cadenas doradas sobre aguas tranquilas",
    copy: "Libera la presión financiera y las noches de ansiedad con 5 audios guiados de oración de sanidad y liberación (incluye pistas restauradoras de 528Hz y 888Hz) + la Guía de Oración de 14 Días en PDF. Acceso inmediato.",
    metadataKey: "bump_chains_broken",
  },
  {
    id: "restored_hearts",
    name: "Corazones Restaurados",
    badge: "BENDICIÓN FAMILIAR · COMPLEMENTO ÚNICO",
    title: "¡Sí! Añade Corazones Restaurados — Solo $14",
    originalPrice: 37,
    price: 14,
    planId: "plan_ZKgWiw9ObFcHi",
    imageUrl: "/images/order-bump-restored-hearts.jpg",
    imageAlt: "Jesús con un puente dorado y una familia reconciliada",
    copy: "Invita la paz, el perdón y la reconciliación de vuelta a tu hogar con 4 audios guiados de oración por la familia y el matrimonio + 21 Oraciones para la Reconciliación Familiar en PDF. Acceso inmediato.",
    metadataKey: "bump_restored_hearts",
  },
];

/** Spanish upsell routes (/es/checkout/<slug>) → Whop plan ID and post-purchase redirect target. */
export const ES_UPSELL_PLANS: Readonly<Record<string, { tier: string; plan: string; redirect: string }>> = {
  "97": { tier: "97", plan: "plan_8sPyYZHIW8lBo", redirect: ES_CHECKOUT_PATHS.upsell2 },
  "147": { tier: "147", plan: "plan_TUvmMhVaVVaEn", redirect: ES_CHECKOUT_PATHS.upsell2 },
  sanctuary: { tier: "19", plan: "plan_rLH3jIY1PxtH6", redirect: ES_CHECKOUT_PATHS.upsell3 },
  seals: { tier: "347", plan: "plan_5DlyCKXlNKXb3", redirect: ES_CHECKOUT_PATHS.members },
};

export function buildEsCheckoutItems(tier: FrontTierKey, bump1: boolean, bump2: boolean): CheckoutItemInput[] {
  const items: CheckoutItemInput[] = [{ plan: ES_FRONT_TIERS[tier].planId, quantity: 1 }];
  if (bump1) items.push({ plan: ES_ORDER_BUMPS[0].planId, quantity: 1 });
  if (bump2) items.push({ plan: ES_ORDER_BUMPS[1].planId, quantity: 1 });
  return items;
}

export function computeEsCheckoutTotal(tier: FrontTierKey, bump1: boolean, bump2: boolean): number {
  return ES_FRONT_TIERS[tier].price + (bump1 ? ES_ORDER_BUMPS[0].price : 0) + (bump2 ? ES_ORDER_BUMPS[1].price : 0);
}

export function buildEsCheckoutMetadata(
  tier: FrontTierKey,
  bump1: boolean,
  bump2: boolean,
  trackingParams?: Record<string, string>,
  metaIdentifiers?: Record<string, string>,
): Record<string, string> {
  return {
    ...buildCheckoutMetadata(tier, bump1, bump2, trackingParams, metaIdentifiers),
    lang: "es",
  };
}

export function buildEsUpsellReturnUrl(origin: string, tier: FrontTierKey, params: Record<string, string>): string {
  const url = new URL(buildUpsellReturnUrl(origin, tier, params));
  url.pathname = ES_CHECKOUT_PATHS.upsell1;
  return url.toString();
}

export function buildEsOfferBackUrl(origin: string, search: string, params: Record<string, string>): string {
  const url = new URL(buildOfferBackUrl(origin, search, params));
  url.pathname = ES_CHECKOUT_PATHS.offer;
  return url.toString();
}

export function readEsQuizOfferState(storage: Storage | undefined, local?: Storage): { fromQuiz: boolean; name?: string } {
  for (const store of [storage, local]) {
    if (!store) continue;
    try {
      const parsed = JSON.parse(store.getItem("planfaith_es_offer") || "null") as { fromQuiz?: unknown; name?: unknown } | null;
      if (!parsed || typeof parsed !== "object") continue;
      const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 200) : undefined;
      return { fromQuiz: Boolean(parsed.fromQuiz), ...(name ? { name } : {}) };
    } catch {
      // ignore unreadable storage or invalid JSON
    }
  }
  return { fromQuiz: false };
}
