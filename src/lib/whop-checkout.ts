import { VIP_WHOP_PLANS, whopPlanForTier } from "./whop";
import { whopMetadata, whopReturnUrl, withCheckoutTracking } from "./checkout-tracking";
import { prosperEnCheckoutPlan } from "./prosper-en/config";

const SITE = "https://timetoprosperity.com";

export type CheckoutResult = { url: string } | { failed: true } | null;

/** Cria um checkout Whop com metadados; nunca recorre a um link de plano sem metadados. */
export async function whopCheckoutUrl(tier: string, ref: string, tracking: Record<string, string>, identifiers: Record<string, string>, fetchImpl: typeof fetch = fetch, delayMs = 300): Promise<CheckoutResult> {
  const w = whopPlanForTier(tier);
  if (!w) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) { console.error("Whop checkout: WHOP_API_KEY missing"); return { failed: true }; }
  // Whop limits return URLs to 512 characters. Full attribution stays in metadata
  // and the existing first-party persistence; only the bounded session token
  // crosses upsell/VIP returns to keep redirect_url safely under Whop's cap.
  const session = tracking["sck"];
  const prosperEn = prosperEnCheckoutPlan(tier);
  // Every English checkout keeps full UTMs in metadata, not in the bounded return URL.
  const returnTracking = UPSELL_TIERS.has(tier) || Object.hasOwn(VIP_WHOP_PLANS, tier) || Boolean(prosperEn)
    ? (session && /^pf_[A-Za-z0-9_-]{6,120}$/.test(session) ? { sck: session } : {})
    : tracking;
  const redirectUrl = whopReturnUrl(SITE + w.redirect, returnTracking);
  const metadata = {
    ref,
    tier,
    ...tracking,
    ...identifiers,
    site: "ttp",
    ...(prosperEn
      ? { funnel: "prosper-en", lang: "en", stage: prosperEn.stage, tier: prosperEn.tier }
      : {}),
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: w.plan, metadata: whopMetadata(metadata), redirect_url: redirectUrl }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url)) return { url: withCheckoutTracking(j.purchase_url, tracking) };
        console.error("Whop checkout: missing purchase_url");
      } else {
        console.error("Whop checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) { console.error("Whop checkout error", e); retryable = true; }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return { failed: true };
}

/** 502 page that retries the same /checkout/{tier} URL (query string included). */
export function checkoutRetryResponse(currentUrl: string): Response {
  const u = new URL(currentUrl);
  const self = JSON.stringify(u.pathname + u.search).replace(/</g, "\\u003c");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One moment…</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 16px"><h1>Preparing your secure checkout…</h1><p>Something took longer than expected. Please try again — we'll retry automatically in a moment.</p><script>setTimeout(function(){location.replace(${self});},2000);</script></body></html>`;
  return new Response(html, { status: 502, headers: { "content-type": "text/html; charset=utf-8", "referrer-policy": "no-referrer", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}


/** Upsell tiers: the buyer has just paid on this site, so their email can be prefilled. */
export const UPSELL_TIERS: ReadonlySet<string> = new Set(["97", "147", "19", "347"]);

/**
 * Finds the email of the buyer whose recent paid order carries this visitor's random `sck` token.
 * Returns null on any doubt; checkout then simply opens with an empty email field.
 */
export async function buyerEmailForSession(sck: string | undefined, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<string | null> {
  const key = process.env["WHOP_API_KEY"];
  if (!key || !sck || !/^pf_[A-Za-z0-9_-]{6,120}$/.test(sck)) return null;
  try {
    const q = new URLSearchParams({ first: "50", status: "paid", created_after: new Date(now - 6 * 3600e3).toISOString() });
    const r = await fetchImpl(`https://api.whop.com/api/v1/payments?${q}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) { console.error("Whop buyer email lookup failed", r.status); return null; }
    const j = (await r.json()) as { data?: { customer_email?: string | null; user?: { email?: string | null } | null; metadata?: Record<string, unknown> | null }[] };
    const hit = (j.data ?? []).find((p) => p.metadata?.["sck"] === sck && p.metadata?.["site"] === "ttp");
    const email = hit?.customer_email ?? hit?.user?.email ?? null;
    return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  } catch (e) { console.error("Whop buyer email lookup error", e); return null; }
}

/** Adds Whop's documented `email` prefill parameter (field stays editable). */
export function withPrefilledEmail(url: string, email: string | null): string {
  if (!email) return url;
  const u = new URL(url);
  u.searchParams.set("email", email);
  return u.toString();
}
