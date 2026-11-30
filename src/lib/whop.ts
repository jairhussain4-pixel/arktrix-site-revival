/**
 * Whop helpers (browser-safe: no secrets here).
 * Tier → Whop plan id. Delivery picks the e-book by the plan bought, never by the amount
 * (Whop charges in the buyer's local currency).
 */
export const WHOP_PLANS: Record<string, { plan: string; redirect: string }> = {
  // Vazio: checkouts antigos removidos. Adicionar aqui os novos planos Whop.
};

/** Slug pública do botão → tier interno. */
export const SLUG_TIERS: Record<string, string> = { sanctuary: "19", seals: "347" };

/** Decoding only: never use these sister-site plans to create this site's checkouts. */
export const WHOP_PLAN_ALIASES: Readonly<Record<string, number>> = {};

/** plan id → tier in cents (same unit used by ebookForAmount). */
export function tierFromPlan(planId: string | null | undefined): number | null {
  if (!planId) return null;
  for (const [tier, v] of Object.entries(WHOP_PLANS)) if (v.plan === planId) return Number(tier) * 100;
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
