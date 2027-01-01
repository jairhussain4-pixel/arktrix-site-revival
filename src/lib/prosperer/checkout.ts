import { withCheckoutTracking } from "../checkout-tracking";
import type { CheckoutResult } from "../whop-checkout";
import { prospererCheckoutTarget } from "./config";

const SITE = "https://timetoprosperity.com";

function fallbackCheckoutUrl(slug: string, tracking: Record<string, string>): CheckoutResult {
  const target = prospererCheckoutTarget(slug);
  if (!target) return null;
  return { url: withCheckoutTracking(target.checkoutUrl, tracking) };
}

/**
 * Creates a fresh Whop checkout configuration for /prosperer, matching Oferta 1:
 * plan id, funnel metadata, attribution, and a French redirect_url.
 * Hosted ch_ links stay as the fallback when the API cannot mint a session.
 */
export async function prospererCheckoutUrl(
  slug: string,
  ref: string,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
  delayMs = 300,
): Promise<CheckoutResult> {
  const target = prospererCheckoutTarget(slug);
  if (!target) return null;
  const key = process.env["WHOP_API_KEY"];
  if (!key) {
    console.error("Prosperer checkout: WHOP_API_KEY missing");
    return fallbackCheckoutUrl(slug, tracking);
  }
  // Front and bump returns keep full attribution. Upsell/VIP returns keep only the
  // bounded session token so redirect_url stays under Whop's 512-character cap.
  const session = tracking["sck"];
  const returnTracking = target.upsell
    ? session && /^pf_[A-Za-z0-9_-]{6,120}$/.test(session)
      ? { sck: session }
      : {}
    : tracking;
  const redirectUrl = withCheckoutTracking(SITE + target.redirect, returnTracking);
  for (let attempt = 1; attempt <= 3; attempt++) {
    let retryable = false;
    try {
      const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          variant_id: target.planId,
          metadata: {
            ref,
            tier: target.tier,
            stage: target.stage,
            funnel: "prosperer",
            lang: "fr",
            ...tracking,
            ...identifiers,
            site: "ttp",
          },
          redirect_url: redirectUrl,
        }),
      });
      if (r.ok) {
        const j = (await r.json()) as { purchase_url?: string };
        if (j.purchase_url && !/^https:\/\/whop\.com\/checkout\/plan_/.test(j.purchase_url)) {
          return { url: withCheckoutTracking(j.purchase_url, tracking) };
        }
        console.error("Prosperer checkout: missing purchase_url");
      } else {
        console.error("Prosperer checkout failed", r.status, await r.text());
        retryable = r.status >= 500;
      }
    } catch (e) {
      console.error("Prosperer checkout error", e);
      retryable = true;
    }
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
  }
  return fallbackCheckoutUrl(slug, tracking);
}

export function prospererCheckoutComingSoon(): Response {
  return new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paiement indisponible</title></head><body style="font-family:Georgia,serif;text-align:center;padding:48px 16px"><h1>Paiement indisponible</h1><p>Ce lien de paiement n'existe pas.</p></body></html>`,
    {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    },
  );
}
