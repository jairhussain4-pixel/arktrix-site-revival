import { SITE_URL } from "@/lib/stripe-delivery";
import { capiMetaIdentifiers } from "@/lib/checkout-tracking";

/** Only Meta pixel this funnel may ever receive purchases on. */
export const TTP_PIXEL_ID = "1212348984451105";
export const TRACKING_ENABLED = true;

export const fmtUtc = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

/** Normalised (trim + lowercase) SHA-256 for Meta user_data. */
export async function sha256Normalized(v: string): Promise<string> {
  return sha256Hex(v.trim().toLowerCase());
}

/** Raw UTF-8 SHA-256 hex. */
export async function sha256Hex(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const UTM_KEYS = ["src", "sck", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export function hasTracking(params: Record<string, string | null | undefined>): boolean {
  return UTM_KEYS.some((k) => typeof params[k] === "string" && params[k]!.trim() !== "");
}

/** Prefer the original payment time (unix seconds); otherwise now. */
export function eventTimeFrom(createdAt: string | null | undefined): number {
  const t = createdAt ? Date.parse(createdAt) : NaN;
  return Math.floor((Number.isFinite(t) ? t : Date.now()) / 1000);
}

export interface UtmifyProduct {
  id: string;
  name: string;
  planId?: string | null;
  quantity?: number;
  cents: number;
}

export interface UtmifyOrderInput {
  token: string; orderId: string; createdAt: string; email: string; name: string | null;
  productId: string; productName: string; cents: number; currency: string;
  trackingParameters: Record<string, string | null>;
  products?: UtmifyProduct[];
}

/** Same orderId updates the existing UTMify order. Throws on non-2xx. */
export async function sendUtmifyOrder(o: UtmifyOrderInput): Promise<void> {
  if (!TRACKING_ENABLED) return;
  const products = (o.products?.length ? o.products : [{ id: o.productId, name: o.productName, planId: null, quantity: 1, cents: o.cents }]).map((item) => ({
    id: item.id,
    name: item.name,
    planId: item.planId ?? null,
    planName: null,
    quantity: item.quantity ?? 1,
    priceInCents: item.cents,
  }));
  const r = await fetch("https://api.utmify.com.br/api-credentials/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-token": o.token },
    body: JSON.stringify({
      orderId: o.orderId, platform: "Whop", paymentMethod: "credit_card", status: "paid",
      createdAt: o.createdAt, approvedDate: fmtUtc(new Date()), refundedAt: null,
      customer: { name: o.name ?? o.email, email: o.email, phone: null, document: null },
      products,
      trackingParameters: o.trackingParameters,
      commission: { totalPriceInCents: o.cents, gatewayFeeInCents: 0, userCommissionInCents: o.cents, currency: o.currency },
      isTest: false,
    }),
  });
  if (!r.ok) { console.error("UTMify failed", r.status, await r.text()); throw new Error(`utmify_${r.status}`); }
}

export interface CapiPurchaseInput {
  token: string; paymentId: string; eventName: "Purchase" | "StartTrial"; eventTime: number;
  email: string | null; name: string | null; metadata: Record<string, unknown> | null | undefined;
  cents: number; currency: string; planId: string | null; memberId: string | null;
  billingCountry: string | null; billingCity: string | null;
  planIds?: string[];
  numItems?: number;
}

/** CAPI Purchase on the TTP pixel; email optional. Throws on non-2xx. */
export async function sendCapiPurchase(c: CapiPurchaseInput): Promise<string> {
  if (!TRACKING_ENABLED || !TTP_PIXEL_ID) return "";
  const [first, ...rest] = (c.name ?? "").trim().split(/\s+/);
  const user_data: Record<string, string | string[]> = { ...capiMetaIdentifiers(c.metadata) };
  if (c.email?.trim()) {
    user_data["em"] = [await sha256Normalized(c.email)];
    user_data["external_id"] = [await sha256Normalized(c.email)];
  } else if (c.memberId) {
    user_data["external_id"] = [await sha256Hex(c.memberId)];
  }
  if (first) user_data["fn"] = [await sha256Normalized(first)];
  if (rest.length) user_data["ln"] = [await sha256Normalized(rest.join(" "))];
  const country = c.billingCountry?.trim().toLowerCase();
  if (country && /^[a-z]{2}$/.test(country)) user_data["country"] = [await sha256Hex(country)];
  const city = c.billingCity?.trim().toLowerCase().replace(/[\s\p{P}]/gu, "");
  if (city) user_data["ct"] = [await sha256Hex(city)];
  const contentIds = c.planIds?.length ? c.planIds : (c.planId ? [c.planId] : []);
  const numItems = c.numItems ?? Math.max(1, contentIds.length);
  const event_id = `purchase_${c.paymentId}`;
  const r = await fetch(`https://graph.facebook.com/v21.0/${TTP_PIXEL_ID}/events?access_token=${encodeURIComponent(c.token)}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [{
      event_name: c.eventName, event_time: c.eventTime, event_id,
      action_source: "website", event_source_url: `${SITE_URL}/offer`, user_data,
      custom_data: {
        value: c.cents / 100, currency: c.currency, order_id: c.paymentId,
        content_ids: contentIds, content_type: "product", num_items: numItems,
      },
    }], partner_agent: "lovable" }),
  });
  if (!r.ok) { console.error("Meta Purchase failed", r.status, await r.text()); throw new Error(`capi_${r.status}`); }
  return event_id;
}
