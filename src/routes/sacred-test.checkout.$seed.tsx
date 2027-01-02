import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  checkoutMetaIdentifiers,
  requestTrackingParams,
  trackingValues,
  whopMetadata,
  withCheckoutTracking,
} from "@/lib/checkout-tracking";
import { isSacredSeed, sacredCheckoutUrl } from "@/lib/sacred-test-checkout";
import { cleanSacredName } from "@/lib/sacred-test-script-pdf";
import {
  isSacredUpsellCheckoutSlug,
  isSacredUpsellCheckoutUrl,
  SACRED_UPSELL_CHECKOUTS,
  SACRED_UPSELL_RETURN_PATHS,
} from "@/lib/sacred-test-upsell-checkout";
import { SACRED_TEST_UPSELL_PLANS, SLUG_TIERS } from "@/lib/whop";

const SITE_URL = "https://timetoprosperity.com";
const emailSchema = z.string().trim().email().max(255);

export function sacredUpsellPlanForSlug(slug: string): string | undefined {
  const tierKey = SLUG_TIERS[slug] ?? slug;
  const tierNum = Number(tierKey);
  if (!Number.isFinite(tierNum)) return undefined;
  const targetCents = tierNum * 100;
  return Object.entries(SACRED_TEST_UPSELL_PLANS).find(([, cents]) => cents === targetCents)?.[0];
}

export async function sacredUpsellCheckoutUrl(
  slug: string,
  tracking: Record<string, string>,
  identifiers: Record<string, string>,
  firstName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ url: string; tracked: boolean }> {
  const fixed = SACRED_UPSELL_CHECKOUTS[slug] ?? "";
  const fallback = { url: withCheckoutTracking(fixed, tracking), tracked: false };
  const variantId = sacredUpsellPlanForSlug(slug);
  const returnPath = SACRED_UPSELL_RETURN_PATHS[slug];
  const key = process.env["WHOP_API_KEY"];
  if (!variantId || !returnPath || !key) {
    console.error("Sacred Test upsell checkout: plan, return path, or WHOP_API_KEY missing", { slug });
    return fallback;
  }
  try {
    const r = await fetchImpl("https://api.whop.com/api/v1/checkout_configurations", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        variant_id: variantId,
        metadata: whopMetadata({
          ...tracking,
          ...identifiers,
          ...(firstName ? { first_name: firstName } : {}),
          slug,
          funnel: "sacred-test",
          site: "ttp",
        }),
        redirect_url: `${SITE_URL}${returnPath}`,
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (r.ok) {
      const j = (await r.json()) as { purchase_url?: string };
      if (j.purchase_url && /^https:\/\/whop\.com\/checkout\//.test(j.purchase_url)) {
        return { url: withCheckoutTracking(j.purchase_url, tracking), tracked: true };
      }
      console.error("Sacred Test upsell checkout: missing purchase_url", { slug });
      return fallback;
    }
    console.error("Sacred Test upsell checkout failed", r.status, await r.text());
  } catch (e) {
    console.error("Sacred Test upsell checkout error", e);
  }
  return fallback;
}

/**
 * The Sacred Test seed checkouts: /sacred-test/checkout/27, /47, /77, /100.
 * Opens a Whop checkout that carries the visitor's UTMs in the payment itself.
 * Upsell and VIP slugs on this same path also create tracked dynamic sessions
 * via Whop API and fall back to SACRED_UPSELL_CHECKOUTS on error.
 */
export const Route = createFileRoute("/sacred-test/checkout/$seed")({
  head: () => ({
    meta: [
      { title: "Secure Checkout — Time to Flourish" },
      { name: "description", content: "Continue to the secure checkout for your Seed of Faith." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Secure Checkout — Time to Flourish" },
      {
        property: "og:description",
        content: "Continue to the secure checkout for your Seed of Faith.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const query = new URL(request.url).searchParams;
        const firstName = cleanSacredName(query.get("first_name") ?? "");
        const email = emailSchema.safeParse(query.get("email") ?? "");
        const tracking = trackingValues(requestTrackingParams(request));
        const identifiers = checkoutMetaIdentifiers(request);

        let checkout: { url: string; tracked: boolean };
        if (isSacredUpsellCheckoutSlug(params.seed)) {
          const fallbackUrl = SACRED_UPSELL_CHECKOUTS[params.seed] ?? "";
          if (!isSacredUpsellCheckoutUrl(fallbackUrl)) return new Response("Not found", { status: 404 });
          checkout = await sacredUpsellCheckoutUrl(params.seed, tracking, identifiers, firstName);
        } else if (isSacredSeed(params.seed)) {
          checkout = await sacredCheckoutUrl(params.seed, tracking, identifiers, firstName);
        } else {
          return new Response("Not found", { status: 404 });
        }
        const target = new URL(checkout.url);
        if (email.success) target.searchParams.set("email", email.data);
        if (!checkout.tracked && firstName) target.searchParams.set("first_name", firstName);
        const dest = JSON.stringify(target.toString()).replace(/</g, "\\u003c");
        const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>Redirecting…</title></head><body><script>location.replace(${dest});</script></body></html>`;
        return new Response(html, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "referrer-policy": "no-referrer",
            "cache-control": "no-store",
            "x-robots-tag": "noindex, nofollow",
          },
        });
      },
    },
  },
});
