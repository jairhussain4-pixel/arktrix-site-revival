import { PROSPERER_BUMP_PLANS, PROSPERER_FRONT_PLANS, PROSPERER_UPSELL_PLANS } from "./prosperer/config";
import { PROSPER_EN_DECODE_CENTS } from "./prosper-en/delivery";
import { prosperEnCheckoutPlan } from "./prosper-en/config";

/**
 * Whop helpers (browser-safe: no secrets here).
 * Tier → Whop plan id. Delivery picks the e-book by the plan bought, never by the amount
 * (Whop charges in the buyer's local currency).
 */
export const WHOP_PLANS: Record<string, { plan: string; redirect: string }> = {
  // Checkouts novos (Nov 2026) — empresa Whop "Time to Prosperity".
  "27": { plan: "plan_x83Q8LN4Y75xc", redirect: "/upsell" },
  "47": { plan: "plan_CJZVd9Ig6KuKC", redirect: "/upsell" },
  "77": { plan: "plan_UUrKDwJGB27W7", redirect: "/upsell" },
  "100": { plan: "plan_ii5pyyspH5Q9U", redirect: "/upsell" },
  // Upsell 1 — 90-Day Plan ($97) e downsell 50% ($47, tag 147 para não colidir com a oferta de $47)
  "97": { plan: "plan_WXcf2OYijLKtU", redirect: "/upsell-2" },
  "147": { plan: "plan_8ApC5jnLO3ju0", redirect: "/upsell-2" },
  // Upsell 2 — Sanctuary (7 dias grátis, depois $19/mês), tag 19
  "19": { plan: "plan_yhvNQ1cocidie", redirect: "/upsell-3" },
  // Upsell 3 — 7 Holy Seals ($47), tag 347
  "347": { plan: "plan_1ArwmiwXk9uAo", redirect: "/members" },
};

/** VIP Blessing plans offered inside /members (non-colliding tier keys 1147/1197/1297). */
export const VIP_WHOP_PLANS: Record<string, { plan: string; redirect: string }> = {
  "1147": { plan: "plan_9k9neLyKigznZ", redirect: "/members" },
  "1197": { plan: "plan_H22jsHm2Lym3z", redirect: "/members" },
  "1297": { plan: "plan_1F3JsnhP74RYA", redirect: "/members" },
};

/**
 * Offer 2 (/quiz-2 → /offer-2): its own front plans, delivering the same products as offer 1.
 * Kept out of WHOP_PLANS so offer 1's checkouts and returns never change.
 */
export const OFFER2_FRONT_PLANS: Readonly<Record<string, string>> = {
  "27": "plan_Xmtjo8h8GZMQx",
  "47": "plan_uVFNMuVJQl0ok",
  "77": "plan_SV9Lh4d8cdwZj",
  "100": "plan_LQiQrpyjOxgW6",
};

/** Dedicated offer 2 upsells; keys are delivery identifiers, not the charged prices. */
export const OFFER2_UPSELL_PLANS: Readonly<Record<string, string>> = {
  "97": "plan_gN3xjKnUR7z2S",
  "147": "plan_1CkC92uttIQns",
  "19": "plan_gOD4DH3207GDv",
  "347": "plan_OF2pja5vDSbW0",
};

/**
 * Offer 3 (pt-PT, /quiz-3 → /offer-3): its own euro plans. Keys are delivery identifiers
 * shared with the other offers; the charge itself is in EUR.
 */
export const OFFER3_FRONT_PLANS: Readonly<Record<string, string>> = {
  "27": "plan_LTbGPhjdodt3u",
  "47": "plan_wfYWO3exlFXzN",
  "77": "plan_ox3dIKDKmMIsG",
  "100": "plan_djVPxKROjLfrz",
};

/** Offer 3 upsells in euros (97 €, 47 € downsell, Sanctuary 19 €/month after 7 free days, Seals 47 €). */
export const OFFER3_UPSELL_PLANS: Readonly<Record<string, string>> = {
  "97": "plan_wT9Q1n2NLGRPh",
  "147": "plan_QCpx8GOt3aEsk",
  "19": "plan_3PMqamsp6ebGZ",
  "347": "plan_PmFTqAtKbjC2s",
};

/**
 * Offer 4 (/quiz-4 → /offer-4): its own Whop plans, delivering the same products as offer 1.
 * Kept out of WHOP_PLANS so offer 1's checkouts and returns never change.
 */
export const OFFER4_FRONT_PLANS: Readonly<Record<string, string>> = {
  "27": "plan_VWMqgW0krk3ln",
  "47": "plan_OaJIOx16NEZeq",
  "77": "plan_E77hnCaBjyju8",
  "100": "plan_2Kanz53mKsZch",
};

/** Offer 4 order bumps: same packages as offer 1, dedicated plan IDs. */
export const OFFER4_BUMP_PLANS: Readonly<Record<"chains_broken" | "restored_hearts", string>> = {
  chains_broken: "plan_6UMS9Say20rkw",
  restored_hearts: "plan_gbnRQIwQKzs8u",
};

/** Dedicated offer 4 upsells; keys are delivery identifiers, not the charged prices. */
export const OFFER4_UPSELL_PLANS: Readonly<Record<string, string>> = {
  "97": "plan_nNjdraV9aejt5",
  "147": "plan_M79zz37lxx83L",
  "19": "plan_b2SKnnY9rWwXB",
  "347": "plan_IQUc80CtXnh9o",
};

/** Offer 4 VIP Blessing plans; same delivery tiers as offer 1 (1147/1197/1297). */
export const OFFER4_VIP_PLANS: Readonly<Record<string, string>> = {
  "1147": "plan_Gn16tGnf8eBJv",
  "1197": "plan_C1zC7xHvHNhls",
  "1297": "plan_DMyGtp9UyHKpK",
};

/** Decoding-only bump amounts so every offer 4 plan ID is recognised; delivery still keys off bump IDs. */
const OFFER4_BUMP_TIERS: Readonly<Record<string, number>> = {
  [OFFER4_BUMP_PLANS.chains_broken]: 1700,
  [OFFER4_BUMP_PLANS.restored_hearts]: 1400,
};

const OFFER3_PLAN_IDS: ReadonlySet<string> = new Set([...Object.values(OFFER3_FRONT_PLANS), ...Object.values(OFFER3_UPSELL_PLANS)]);

/** True only for the Portuguese offer's plans: selects Portuguese delivery, never by amount or currency. */
export function isOffer3Plan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && OFFER3_PLAN_IDS.has(planId);
}

export function whopPlanForTier(tier: string): { plan: string; redirect: string } | undefined {
  const existing = WHOP_PLANS[tier] ?? VIP_WHOP_PLANS[tier];
  if (existing) return existing;
  const prosperEn = prosperEnCheckoutPlan(tier);
  return prosperEn ? { plan: prosperEn.plan, redirect: prosperEn.redirect } : undefined;
}

/** Slug pública do botão → tier interno. */
export const SLUG_TIERS: Record<string, string> = {
  sanctuary: "19",
  seals: "347",
  "vip-147": "1147",
  "vip-197": "1197",
  "vip-297": "1297",
};

/** Spanish funnel (/es) plans: lookup only inside tierFromPlan; EN/PT routes never read these. */
export const ES_PLAN_TIERS: Readonly<Record<string, number>> = {
  plan_ASawKu5DG0O3v: 2700,
  plan_Nsny6hEzgdV5r: 4700,
  plan_F9RXkzBx6P6mN: 7700,
  plan_TEk0dPh31H4y2: 10000,
  plan_8sPyYZHIW8lBo: 9700,
  plan_TUvmMhVaVVaEn: 14700,
  plan_rLH3jIY1PxtH6: 1900,
  plan_5DlyCKXlNKXb3: 34700,
};

/** Sacred Test / Time to Flourish (/sacred-test) plans: lookup only, isolated from all other offers. */
export const SACRED_TEST_PLANS: Readonly<Record<string, { seed: "27" | "47" | "77" | "100"; cents: number; productId: string; title: string }>> = {
  plan_cHNhwLBNdWVlQ: { seed: "27", cents: 2700, productId: "prod_Or9MrpETezyd9", title: "First Seed — 50 Sacred Prayers & Bible Verses for Divine Abundance" },
  plan_eqgEjPzsJ5l2y: { seed: "47", cents: 4700, productId: "prod_c6zC8t04F4A17", title: "Seed of Faith — 100 Sacred Prayers & Bible Verses for Wealth & Generational Blessing" },
  plan_N2rItVKubU5RX: { seed: "77", cents: 7700, productId: "prod_wRbMYPconiJ0q", title: "Harvest Seed — 150 Sacred Prayers & Bible Verses of Authority & Divine Favor" },
  plan_34CtENTU0Yk0j: { seed: "100", cents: 10000, productId: "prod_gYsumo5EfAgHZ", title: "Legacy Seed — The Complete Treasury of 200 Sacred Prayers" },
};

export function isSacredTestPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && Object.hasOwn(SACRED_TEST_PLANS, planId);
}

/** Sacred Test / Time to Flourish (/sacred-test) upsells & VIP Blessing: Offer 1 delivery tiers, isolated by plan ID. */
export const SACRED_TEST_UPSELL_PLANS: Readonly<Record<string, number>> = {
  plan_Ey1qBgFXZnVIF: 9700,   // Upsell 1 $97 — 90-Day Sacred Activation Plan
  plan_ezmQ3LvJwtxpj: 14700,  // Downsell Upsell 1 $47 — 90-Day Sacred Activation Plan
  plan_7joUxTbjpFkKq: 1900,   // Upsell 2 $19/mês, 7 dias grátis — Daily Sanctuary
  plan_jKEVWsWCjYzJC: 34700,  // Upsell 3 $47 — 7 Holy Seals
  plan_gsIkqNBHUWq8R: 114700, // VIP Blessing $147
  plan_EzIRg1jp6AgrY: 119700, // VIP Blessing $197
  plan_dnD4qEQ1FbluL: 129700, // VIP Blessing $297
};

export function isSacredTestUpsellPlan(planId: string | null | undefined): boolean {
  return typeof planId === "string" && Object.hasOwn(SACRED_TEST_UPSELL_PLANS, planId);
}

/** Decoding only: never use these sister-site plans to create this site's checkouts. */
export const WHOP_PLAN_ALIASES: Readonly<Record<string, number>> = {};

/** Decoding-only cents for /prosperer. Front keys avoid colliding with offer 1 amounts. */
const PROSPERER_DECODE_CENTS: Readonly<Record<string, number>> = {
  [PROSPERER_FRONT_PLANS.graine.planId]: 1919,
  [PROSPERER_FRONT_PLANS.racines.planId]: 2929,
  [PROSPERER_FRONT_PLANS.moisson.planId]: 4949,
  [PROSPERER_FRONT_PLANS.heritage.planId]: 7979,
  [PROSPERER_UPSELL_PLANS["97"].planId]: 9700,
  [PROSPERER_UPSELL_PLANS["147"].planId]: 14700,
  [PROSPERER_UPSELL_PLANS.sanctuary.planId]: 1900,
  [PROSPERER_UPSELL_PLANS.seals.planId]: 34700,
  [PROSPERER_UPSELL_PLANS["vip-147"].planId]: 114700,
  [PROSPERER_UPSELL_PLANS["vip-197"].planId]: 119700,
  [PROSPERER_UPSELL_PLANS["vip-297"].planId]: 129700,
  [PROSPERER_BUMP_PLANS.chains_broken.planId]: 1700,
  [PROSPERER_BUMP_PLANS.restored_hearts.planId]: 1400,
};

/** plan id → tier in cents (same unit used by ebookForAmount). */
export function tierFromPlan(planId: string | null | undefined): number | null {
  if (!planId) return null;
  for (const [tier, v] of Object.entries(WHOP_PLANS)) if (v.plan === planId) return Number(tier) * 100;
  for (const [tier, v] of Object.entries(VIP_WHOP_PLANS)) if (v.plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER2_FRONT_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER2_UPSELL_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER3_FRONT_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER3_UPSELL_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER4_FRONT_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER4_UPSELL_PLANS)) if (plan === planId) return Number(tier) * 100;
  for (const [tier, plan] of Object.entries(OFFER4_VIP_PLANS)) if (plan === planId) return Number(tier) * 100;
  if (Object.hasOwn(OFFER4_BUMP_TIERS, planId)) return OFFER4_BUMP_TIERS[planId] ?? null;
  if (Object.hasOwn(ES_PLAN_TIERS, planId)) return ES_PLAN_TIERS[planId] ?? null;
  if (Object.hasOwn(SACRED_TEST_PLANS, planId)) return SACRED_TEST_PLANS[planId]?.cents ?? null;
  if (Object.hasOwn(SACRED_TEST_UPSELL_PLANS, planId)) return SACRED_TEST_UPSELL_PLANS[planId] ?? null;
  if (Object.hasOwn(PROSPERER_DECODE_CENTS, planId)) return PROSPERER_DECODE_CENTS[planId] ?? null;
  if (Object.hasOwn(PROSPER_EN_DECODE_CENTS, planId)) return PROSPER_EN_DECODE_CENTS[planId] ?? null;
  return Object.hasOwn(WHOP_PLAN_ALIASES, planId) ? WHOP_PLAN_ALIASES[planId] ?? null : null;
}

function b64(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s);
}

function safeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function hmac(keyBytes: Uint8Array<ArrayBuffer>, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)));
}

/**
 * Standard-Webhooks signature: HMAC-SHA256 over `{id}.{timestamp}.{body}`, header `v1,<base64>`.
 * Accepts the key as the raw `ws_...` string, and also the base64 form used by the Standard Webhooks libs.
 * Rejects timestamps more than 5 minutes off.
 */
export async function verifyWhopSignature(
  raw: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) return false;
  const msg = `${id}.${timestamp}.${raw}`;
  const keys: Uint8Array<ArrayBuffer>[] = [new TextEncoder().encode(secret)];
  try {
    const stripped = secret.replace(/^(ws|whsec)_/, "");
    keys.push(Uint8Array.from(atob(stripped), (c) => c.charCodeAt(0)));
    keys.push(Uint8Array.from(atob(secret), (c) => c.charCodeAt(0)));
  } catch { /* not base64 — fine */ }
  const sent = signature.split(" ").map((p) => p.split(",")[1] ?? "").filter(Boolean);
  for (const k of keys) {
    const exp = await hmac(k, msg);
    if (sent.some((s) => safeEq(s, exp))) return true;
  }
  return false;
}
