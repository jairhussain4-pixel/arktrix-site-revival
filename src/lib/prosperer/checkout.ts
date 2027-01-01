import { withCheckoutTracking } from "../checkout-tracking";
import type { CheckoutResult } from "../whop-checkout";
import { prospererCheckoutUrlForSlug } from "./config";

/**
 * Hosted Whop checkout links for /prosperer. Redirects and funnel=prosperer
 * metadata are configured on the Whop side; we only append attribution.
 */
export async function prospererCheckoutUrl(
  slug: string,
  _ref: string,
  tracking: Record<string, string>,
  _identifiers: Record<string, string>,
): Promise<CheckoutResult> {
  const url = prospererCheckoutUrlForSlug(slug);
  if (!url) return null;
  return { url: withCheckoutTracking(url, tracking) };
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
