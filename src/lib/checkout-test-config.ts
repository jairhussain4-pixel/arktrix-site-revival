import type { CheckoutAttributionInput, CheckoutItemInput } from "@whop/elements/checkout";

export type FrontTierKey = "starter" | "core" | "abundance" | "covenant";

export interface FrontTierSpec {
  key: FrontTierKey;
  label: string;
  title: string;
  price: number;
  planId: string;
  summary: string;
}

export interface OrderBumpSpec {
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

export const FRONT_TIERS: Record<FrontTierKey, FrontTierSpec> = {
  starter: {
    key: "starter",
    label: "Starter",
    title: "Starter — 50 Sacred Prayers",
    price: 27,
    planId: "plan_x83Q8LN4Y75xc",
    summary: "Personalized Script + Faith & Abundance Blueprint (50 Prayers) + 3 bonus guides",
  },
  core: {
    key: "core",
    label: "Core Blessing",
    title: "Core Blessing — 100 Sacred Prayers",
    price: 47,
    planId: "plan_CJZVd9Ig6KuKC",
    summary: "Personalized Script + Faith & Abundance Blueprint (100 Prayers) + 3 bonus guides",
  },
  abundance: {
    key: "abundance",
    label: "Abundance Pact",
    title: "Abundance Pact — 150 Sacred Prayers",
    price: 77,
    planId: "plan_UUrKDwJGB27W7",
    summary: "Personalized Script + Faith & Abundance Blueprint (150 Prayers) + 3 bonus guides",
  },
  covenant: {
    key: "covenant",
    label: "Complete Covenant",
    title: "Complete Covenant — 200 Sacred Prayers",
    price: 100,
    planId: "plan_ii5pyyspH5Q9U",
    summary: "Personalized Script + Faith & Abundance Blueprint (200 Prayers) + 3 bonus guides",
  },
};

export const ORDER_BUMPS: readonly [OrderBumpSpec, OrderBumpSpec] = [
  {
    id: "chains_broken",
    name: "Chains Broken & Still Waters",
    badge: "MOST POPULAR · ONE-TIME ADD-ON",
    title: "Yes! Add Chains Broken & Still Waters — Only $17",
    originalPrice: 47,
    price: 17,
    planId: "plan_20cuxZeECnzSu",
    imageUrl: "/images/order-bump-chains-broken.jpg",
    imageAlt: "Jesus breaking golden chains over still waters",
    copy: "Release financial pressure and anxious nights with 5 guided healing & deliverance audio prayers (including 528Hz & 888Hz restorative tracks) + the 14-Day Prayer Guide PDF. Instant access.",
    metadataKey: "bump_chains_broken",
  },
  {
    id: "restored_hearts",
    name: "Restored Hearts",
    badge: "FAMILY BLESSING · ONE-TIME ADD-ON",
    title: "Yes! Add Restored Hearts — Only $14",
    originalPrice: 37,
    price: 14,
    planId: "plan_4yf0C7IemOyfS",
    imageUrl: "/images/order-bump-restored-hearts.jpg",
    imageAlt: "Jesus with golden bridge and reconciled family",
    copy: "Invite peace, forgiveness, and reconciliation back into your home with 4 guided family & marriage restoration audio prayers + 21 Prayers for Family Reconciliation PDF. Instant access.",
    metadataKey: "bump_restored_hearts",
  },
];

export function normalizeTier(raw: unknown): FrontTierKey {
  if (typeof raw === "string") {
    const k = raw.trim().toLowerCase();
    if (k === "starter" || k === "27") return "starter";
    if (k === "core" || k === "47") return "core";
    if (k === "abundance" || k === "77") return "abundance";
    if (k === "covenant" || k === "100") return "covenant";
  }
  return "core";
}

export function buildCheckoutItems(tier: FrontTierKey, bump1: boolean, bump2: boolean): CheckoutItemInput[] {
  const items: CheckoutItemInput[] = [{ plan: FRONT_TIERS[tier].planId, quantity: 1 }];
  if (bump1) items.push({ plan: ORDER_BUMPS[0].planId, quantity: 1 });
  if (bump2) items.push({ plan: ORDER_BUMPS[1].planId, quantity: 1 });
  return items;
}

export function computeCheckoutTotal(tier: FrontTierKey, bump1: boolean, bump2: boolean): number {
  return FRONT_TIERS[tier].price + (bump1 ? ORDER_BUMPS[0].price : 0) + (bump2 ? ORDER_BUMPS[1].price : 0);
}

const META_IDENTIFIER_KEYS = ["fbp", "fbc", "client_ip", "client_user_agent"] as const;

export function buildCompactRef(tier: FrontTierKey, params: Record<string, string>): string {
  const clean = (value: string | undefined) => {
    if (!value) return "";
    const trimmed = value.split("::")[0] ?? "";
    const tail = trimmed.includes("|") ? trimmed.slice(trimmed.lastIndexOf("|") + 1) : trimmed;
    return tail.replace(/[^A-Za-z0-9_-]/g, "").replace(/_{2,}/g, "_");
  };
  const values = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].map((k) => clean(params[k]));
  const build = () => [`t${FRONT_TIERS[tier].price}`, ...values].join("__");
  while (build().length > 200) {
    const longest = values.reduce((best, val, idx) => (val.length > (values[best] ?? "").length ? idx : best), 0);
    values[longest] = (values[longest] ?? "").slice(0, -1);
  }
  return build();
}

export function collectClientMetaIdentifiers(
  params: Record<string, string>,
  cookieHeader?: string,
  ssrIdentifiers?: Record<string, string>,
  userAgent?: string,
  now: number = Date.now(),
): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const part of (cookieHeader ?? "").split(";")) {
    const sep = part.indexOf("=");
    if (sep < 0) continue;
    const key = part.slice(0, sep).trim();
    if (key !== "_fbp" && key !== "_fbc") continue;
    const raw = part.slice(sep + 1).trim();
    try {
      cookies[key] = decodeURIComponent(raw);
    } catch {
      cookies[key] = raw;
    }
  }
  const bound = (v: string | undefined, max: number) => (v && v.trim() ? v.trim().slice(0, max) : undefined);
  const fbp = bound(cookies["_fbp"], 500) ?? bound(params["fbp"], 500) ?? bound(ssrIdentifiers?.["fbp"], 500);
  const fbclid = bound(params["fbclid"], 450);
  const fbc =
    bound(cookies["_fbc"], 500) ??
    bound(params["fbc"], 500) ??
    bound(ssrIdentifiers?.["fbc"], 500) ??
    (fbclid ? `fb.1.${now}.${fbclid}` : undefined);
  const clientIp = bound(ssrIdentifiers?.["client_ip"], 100);
  const clientUa = bound(ssrIdentifiers?.["client_user_agent"], 500) ?? bound(userAgent, 500);
  return {
    ...(fbp ? { fbp } : {}),
    ...(fbc ? { fbc } : {}),
    ...(clientIp ? { client_ip: clientIp } : {}),
    ...(clientUa ? { client_user_agent: clientUa } : {}),
  };
}

export function buildCheckoutMetadata(
  tier: FrontTierKey,
  bump1: boolean,
  bump2: boolean,
  trackingParams?: Record<string, string>,
  metaIdentifiers?: Record<string, string>,
): Record<string, string> {
  const metadata: Record<string, string> = {
    site: "ttp",
    funnel: "ttp-v2",
    tier,
    bump_chains_broken: String(bump1),
    bump_restored_hearts: String(bump2),
  };
  if (trackingParams) {
    metadata["ref"] = buildCompactRef(tier, trackingParams);
    for (const key of RETURN_PARAM_KEYS) {
      const value = trackingParams[key];
      if (value && value.trim()) metadata[key] = value.trim().slice(0, 1000);
    }
  }
  if (metaIdentifiers) {
    for (const key of META_IDENTIFIER_KEYS) {
      const value = metaIdentifiers[key];
      if (value && value.trim()) metadata[key] = value.trim().slice(0, 500);
    }
  }
  return metadata;
}

const TRACKING_STORE_KEY = "pf_tracking";
const UTM_PARAM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const RETURN_PARAM_KEYS = [...UTM_PARAM_KEYS, "utm_id", "fbclid", "gclid", "ttclid", "xcod", "sck", "src"] as const;

function readStoredMap(storage: Storage | undefined): Record<string, string> {
  if (!storage) return {};
  const out: Record<string, string> = {};
  for (const k of RETURN_PARAM_KEYS) {
    try {
      const direct = storage.getItem(k);
      if (direct && direct.length <= 2048) out[k] = direct;
    } catch {
      // ignore storage access errors
    }
  }
  try {
    const parsed = JSON.parse(storage.getItem(TRACKING_STORE_KEY) || "{}");
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string" && v && v.length <= 2048) out[k] = v;
      }
    }
  } catch {
    // ignore invalid JSON
  }
  return out;
}

export function collectTrackingParams(
  search: string,
  cookieHeader?: string,
  local?: Storage,
  session?: Storage,
): Record<string, string> {
  const out: Record<string, string> = {
    ...readStoredMap(local),
    ...readStoredMap(session),
  };

  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const idx = part.indexOf("=");
      if (idx < 0 || part.slice(0, idx).trim() !== TRACKING_STORE_KEY) continue;
      try {
        const parsed = JSON.parse(decodeURIComponent(part.slice(idx + 1).trim()));
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof v === "string" && v && v.length <= 2048 && !out[k]) out[k] = v;
          }
        }
      } catch {
        // Ignore malformed tracking cookie
      }
      break;
    }
  }

  const query = new URLSearchParams(search);
  for (const [k, v] of query.entries()) {
    if ((k.startsWith("utm_") || RETURN_PARAM_KEYS.includes(k as (typeof RETURN_PARAM_KEYS)[number])) && v && v.length <= 2048) {
      out[k] = v;
    }
  }
  return out;
}

export function buildWhopAttribution(params: Record<string, string>): CheckoutAttributionInput {
  const extraUtm: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (k.startsWith("utm_") && !UTM_PARAM_KEYS.includes(k as (typeof UTM_PARAM_KEYS)[number]) && v) {
      extraUtm[k] = v;
    }
  }
  return {
    ...(params["utm_source"] ? { utmSource: params["utm_source"] } : {}),
    ...(params["utm_medium"] ? { utmMedium: params["utm_medium"] } : {}),
    ...(params["utm_campaign"] ? { utmCampaign: params["utm_campaign"] } : {}),
    ...(params["utm_term"] ? { utmTerm: params["utm_term"] } : {}),
    ...(params["utm_content"] ? { utmContent: params["utm_content"] } : {}),
    ...(Object.keys(extraUtm).length ? { utm: extraUtm } : {}),
  };
}

export function buildUpsellReturnUrl(origin: string, tier: FrontTierKey, params: Record<string, string>): string {
  const url = new URL("/upsell", origin);
  url.searchParams.set("tier", tier);
  for (const key of RETURN_PARAM_KEYS) {
    const v = params[key];
    if (v) url.searchParams.set(key, v);
  }
  return url.toString();
}

export function buildOfferBackUrl(origin: string, search: string, params: Record<string, string>): string {
  const url = new URL("/offer", origin);
  for (const [key, value] of new URLSearchParams(search).entries()) {
    if (key === "tier" || key === "status" || key === "payment" || key === "setup") continue;
    if (value) url.searchParams.set(key, value);
  }
  for (const key of RETURN_PARAM_KEYS) {
    const value = params[key];
    if (value && !url.searchParams.get(key)) url.searchParams.set(key, value);
  }
  return url.toString();
}

export function readQuizOfferState(storage: Storage | undefined, local?: Storage): { fromQuiz: boolean; name?: string } {
  for (const store of [storage, local]) {
    if (!store) continue;
    try {
      const parsed = JSON.parse(store.getItem("planfaith_offer") || "null") as { fromQuiz?: unknown; name?: unknown } | null;
      if (!parsed || typeof parsed !== "object") continue;
      const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 200) : undefined;
      return { fromQuiz: Boolean(parsed.fromQuiz), ...(name ? { name } : {}) };
    } catch {
      // ignore unreadable storage or invalid JSON
    }
  }
  return { fromQuiz: false };
}
