import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TTP_PIXEL_ID } from "../purchase-tracking";
import { FRONT_TIERS, ORDER_BUMPS, type FrontTierKey } from "../checkout-test-config";
import { OFFER2_FRONT_PLANS, OFFER2_UPSELL_PLANS, WHOP_PLANS, VIP_WHOP_PLANS, tierFromPlan, whopPlanForTier } from "../whop";
import { OFFER2_UPSELLS, buildOffer2BackUrl, buildOffer2CheckoutItems, buildOffer2CheckoutMetadata, buildOffer2ReturnUrl, readOffer2QuizState } from "../offer-2";
import { offer2UpsellCheckoutUrl } from "../offer-2-checkout";
import { ebookForAmount } from "../stripe-delivery";
import { whopTier } from "@/routes/api/public/whop-webhook";

const read = (name: string) => readFileSync(`src/site/${name}.html`, "utf8");
const quiz2 = read("quiz-2");
const offer2 = read("offer-2");
const upsells2 = ["upsell-2-1", "upsell-2-2", "upsell-2-3"].map(read);
const offer2Pages = [quiz2, offer2, ...upsells2];

/** Every same-site path a page links to (href, or a quoted path in its script). */
function funnelLinks(html: string): string[] {
  return [...html.matchAll(/["'](\/(?:checkout|upsell|offer|quiz)[^"'\s]*)["']/g)].map((m) => m[1] ?? "");
}

// Regra do dono: a segunda oferta vive nas suas próprias páginas e não interfere em nada com a primeira.
describe("second offer isolation", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends the quiz to /offer-2 and never to the first offer", () => {
    expect(quiz2).toContain("var OFFER_PATH = '/offer-2';");
    expect(quiz2).not.toMatch(/['"]\/offer['"?]/);
    expect(quiz2).not.toContain("planfaith_offer");
  });

  it("links only to its own checkout and upsell pages, never the first offer's", () => {
    const allowed = /^\/(?:checkout-2(?:[/?].*)?|upsell-2-[123]|offer-2|quiz-2)$/;
    for (const page of offer2Pages) {
      for (const link of funnelLinks(page)) expect(link).toMatch(allowed);
    }
    expect(funnelLinks(offer2).sort()).toEqual(["/checkout-2?tier=abundance", "/checkout-2?tier=core", "/checkout-2?tier=covenant", "/checkout-2?tier=starter"]);
  });

  it("chains the cloned upsells 1 → 2 → 3 → members, like the first offer", () => {
    expect(funnelLinks(upsells2[0] ?? "").sort()).toEqual(["/checkout-2/147", "/checkout-2/97", "/upsell-2-2"]);
    expect([...new Set(funnelLinks(upsells2[1] ?? ""))].sort()).toEqual(["/checkout-2/sanctuary", "/upsell-2-3"]);
    expect(funnelLinks(upsells2[2] ?? "")).toEqual(["/checkout-2/seals"]);
    expect(upsells2[2]).toContain('href="/members"');
  });

  it("leaves the first offer's upsell pages pointing at the first offer", () => {
    for (const name of ["offer", "upsell", "upsell-2", "upsell-3"]) {
      expect(read(name)).not.toMatch(/checkout-2|upsell-2-[123]|offer-2/);
    }
  });

  it("measures with the same Pixel as the first offer", () => {
    for (const page of offer2Pages) expect(page).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
  });
});

describe("second offer checkout plans", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  const offer1Plans = new Set([
    ...Object.values(WHOP_PLANS).map((v) => v.plan),
    ...Object.values(VIP_WHOP_PLANS).map((v) => v.plan),
    ...Object.values(FRONT_TIERS).map((t) => t.planId),
  ]);

  it("sells its own four front plans, none shared with the first offer", () => {
    expect(OFFER2_FRONT_PLANS).toEqual({ "27": "plan_Xmtjo8h8GZMQx", "47": "plan_uVFNMuVJQl0ok", "77": "plan_SV9Lh4d8cdwZj", "100": "plan_LQiQrpyjOxgW6" });
    for (const plan of Object.values(OFFER2_FRONT_PLANS)) expect(offer1Plans.has(plan)).toBe(false);
    // Offer 1's own tier lookup never hands out an offer 2 plan.
    for (const tier of Object.keys(OFFER2_FRONT_PLANS)) expect(whopPlanForTier(tier)?.plan).toBe(WHOP_PLANS[tier]?.plan);
  });

  it.each([["starter", "27"], ["core", "47"], ["abundance", "77"], ["covenant", "100"]] as const)(
    "tier %s checks out with the offer 2 plan and the same order bumps",
    (tier: FrontTierKey, price) => {
      expect(buildOffer2CheckoutItems(tier, false, false)).toEqual([{ plan: OFFER2_FRONT_PLANS[price], quantity: 1 }]);
      expect(buildOffer2CheckoutItems(tier, true, true)).toEqual([
        { plan: OFFER2_FRONT_PLANS[price], quantity: 1 },
        { plan: ORDER_BUMPS[0].planId, quantity: 1 },
        { plan: ORDER_BUMPS[1].planId, quantity: 1 },
      ]);
    },
  );

  it.each([["27", 2700], ["47", 4700], ["77", 7700], ["100", 10000]] as const)(
    "a paid offer 2 $%s plan delivers the same product as the first offer",
    (price, cents) => {
      const plan = OFFER2_FRONT_PLANS[price];
      expect(tierFromPlan(plan)).toBe(cents);
      expect(whopTier({ variant_id: plan ?? null, plan: null, line_items: null, metadata: { offer: "2" } })).toBe(cents);
      expect(ebookForAmount(cents)?.title).toBe(ebookForAmount(tierFromPlan(WHOP_PLANS[price]?.plan))?.title);
    },
  );

  it("keeps the site marker and all UTMs in metadata and marks the sale as offer 2", () => {
    const utms = { utm_source: "fb", utm_medium: "paid", utm_campaign: "camp2", utm_content: "ad1", utm_term: "t", sck: "pf_abcdef123456" };
    const meta = buildOffer2CheckoutMetadata("core", true, false, utms);
    expect(meta).toMatchObject({ ...utms, site: "ttp", offer: "2", tier: "core", bump_chains_broken: "true", bump_restored_hearts: "false" });
  });

  it("returns the buyer to offer 2's first upsell and back to /offer-2, UTMs included", () => {
    const ret = new URL(buildOffer2ReturnUrl("https://timetoprosperity.com", "starter", { utm_source: "fb", utm_campaign: "camp2", sck: "pf_abcdef123456" }));
    expect(ret.pathname).toBe("/upsell-2-1");
    expect(Object.fromEntries(ret.searchParams)).toMatchObject({ utm_source: "fb", utm_campaign: "camp2", sck: "pf_abcdef123456" });
    const back = new URL(buildOffer2BackUrl("https://timetoprosperity.com", "?tier=core&utm_source=fb", {}));
    expect(back.pathname).toBe("/offer-2");
    expect(back.searchParams.get("utm_source")).toBe("fb");
    expect(back.searchParams.get("tier")).toBeNull();
  });

  it("reads the buyer's name only from the offer 2 quiz state", () => {
    const store = (data: Record<string, string>) => ({ getItem: (k: string) => data[k] ?? null }) as unknown as Storage;
    expect(readOffer2QuizState(store({ ttt_offer_state: JSON.stringify({ name: " Mary " }) }))).toEqual({ fromQuiz: true, name: "Mary" });
    expect(readOffer2QuizState(store({ planfaith_offer: JSON.stringify({ fromQuiz: true, name: "Other" }) }))).toEqual({ fromQuiz: false });
  });

  it.each([["97", "97", "/upsell-2-2"], ["147", "147", "/upsell-2-2"], ["sanctuary", "19", "/upsell-2-3"], ["seals", "347", "/members"]] as const)(
    "upsell %s charges its dedicated plan and returns to the offer 2 chain",
    async (slug, tier, next) => {
      vi.stubEnv("WHOP_API_KEY", "test-key");
      expect(OFFER2_UPSELLS[slug]).toEqual({ tier, redirect: next });
      const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_test" }), { status: 200 }));
      const tracking = { utm_source: "fb", utm_campaign: "camp2", sck: "pf_abcdef123456" };
      const result = await offer2UpsellCheckoutUrl(slug, `t${tier}__fb`, tracking, {}, f as unknown as typeof fetch, 0);
      expect(result).toEqual({ url: expect.stringContaining("https://whop.com/checkout/ch_test") });
      const body = JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit).body)) as { variant_id: string; redirect_url: string; metadata: Record<string, string> };
      expect(body.variant_id).toBe(OFFER2_UPSELL_PLANS[tier]);
      expect(offer1Plans.has(body.variant_id)).toBe(false);
      expect(tierFromPlan(body.variant_id)).toBe(Number(tier) * 100);
      expect(whopTier({ variant_id: body.variant_id, plan: null, line_items: null, metadata: { offer: "2" } })).toBe(Number(tier) * 100);
      expect(ebookForAmount(tierFromPlan(body.variant_id))).toEqual(ebookForAmount(Number(tier) * 100));
      expect(whopPlanForTier(tier)?.plan).toBe(WHOP_PLANS[tier]?.plan);
      expect(body.redirect_url).toBe(`https://timetoprosperity.com${next}?sck=pf_abcdef123456`);
      expect(body.redirect_url.length).toBeLessThanOrEqual(512);
      expect(body.metadata).toMatchObject({ site: "ttp", offer: "2", tier, utm_source: "fb", utm_campaign: "camp2" });
    },
  );

  it("keeps all eight offer 2 plans distinct from each other and offer 1", () => {
    const plans = [...Object.values(OFFER2_FRONT_PLANS), ...Object.values(OFFER2_UPSELL_PLANS)];
    expect(new Set(plans).size).toBe(8);
    for (const plan of plans) expect(offer1Plans.has(plan)).toBe(false);
  });

  it("refuses slugs that are not offer 2 upsells", async () => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    const f = vi.fn();
    expect(await offer2UpsellCheckoutUrl("27", "t27", {}, {}, f as unknown as typeof fetch, 0)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
});
