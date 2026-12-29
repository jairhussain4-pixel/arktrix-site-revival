import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FRONT_TIERS, ORDER_BUMPS, type FrontTierKey } from "../checkout-test-config";
import {
  OFFER2_FRONT_PLANS,
  OFFER2_UPSELL_PLANS,
  OFFER4_BUMP_PLANS,
  OFFER4_FRONT_PLANS,
  OFFER4_UPSELL_PLANS,
  OFFER4_VIP_PLANS,
  VIP_WHOP_PLANS,
  WHOP_PLANS,
  tierFromPlan,
  whopPlanForTier,
} from "../whop";
import {
  OFFER4_ORDER_BUMPS,
  OFFER4_UPSELLS,
  buildOffer4BackUrl,
  buildOffer4CheckoutItems,
  buildOffer4CheckoutMetadata,
  buildOffer4ReturnUrl,
  readOffer4QuizState,
} from "../offer-4";
import { offer4UpsellCheckoutUrl } from "../offer-4-checkout";
import { ebookForAmount } from "../stripe-delivery";
import { whopTier } from "@/routes/api/public/whop-webhook";

const offer1Plans = new Set([
  ...Object.values(WHOP_PLANS).map((v) => v.plan),
  ...Object.values(VIP_WHOP_PLANS).map((v) => v.plan),
  ...Object.values(FRONT_TIERS).map((t) => t.planId),
  ...ORDER_BUMPS.map((b) => b.planId),
]);

describe("fourth offer checkout plans", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sells its own thirteen plans, none shared with offers 1 or 2", () => {
    expect(OFFER4_FRONT_PLANS).toEqual({
      "27": "plan_VWMqgW0krk3ln",
      "47": "plan_OaJIOx16NEZeq",
      "77": "plan_E77hnCaBjyju8",
      "100": "plan_2Kanz53mKsZch",
    });
    expect(OFFER4_BUMP_PLANS).toEqual({
      chains_broken: "plan_6UMS9Say20rkw",
      restored_hearts: "plan_gbnRQIwQKzs8u",
    });
    expect(OFFER4_UPSELL_PLANS).toEqual({
      "97": "plan_nNjdraV9aejt5",
      "147": "plan_M79zz37lxx83L",
      "19": "plan_b2SKnnY9rWwXB",
      "347": "plan_IQUc80CtXnh9o",
    });
    expect(OFFER4_VIP_PLANS).toEqual({
      "1147": "plan_Gn16tGnf8eBJv",
      "1197": "plan_C1zC7xHvHNhls",
      "1297": "plan_DMyGtp9UyHKpK",
    });
    const plans = [
      ...Object.values(OFFER4_FRONT_PLANS),
      ...Object.values(OFFER4_BUMP_PLANS),
      ...Object.values(OFFER4_UPSELL_PLANS),
      ...Object.values(OFFER4_VIP_PLANS),
    ];
    expect(new Set(plans).size).toBe(13);
    for (const plan of plans) {
      expect(offer1Plans.has(plan)).toBe(false);
      expect(Object.values(OFFER2_FRONT_PLANS)).not.toContain(plan);
      expect(Object.values(OFFER2_UPSELL_PLANS)).not.toContain(plan);
    }
    for (const tier of Object.keys(OFFER4_FRONT_PLANS))
      expect(whopPlanForTier(tier)?.plan).toBe(WHOP_PLANS[tier]?.plan);
  });

  it.each([
    ["plan_VWMqgW0krk3ln", 2700],
    ["plan_OaJIOx16NEZeq", 4700],
    ["plan_E77hnCaBjyju8", 7700],
    ["plan_2Kanz53mKsZch", 10000],
    ["plan_6UMS9Say20rkw", 1700],
    ["plan_gbnRQIwQKzs8u", 1400],
    ["plan_nNjdraV9aejt5", 9700],
    ["plan_M79zz37lxx83L", 14700],
    ["plan_b2SKnnY9rWwXB", 1900],
    ["plan_IQUc80CtXnh9o", 34700],
    ["plan_Gn16tGnf8eBJv", 114700],
    ["plan_C1zC7xHvHNhls", 119700],
    ["plan_DMyGtp9UyHKpK", 129700],
  ] as const)("tierFromPlan maps offer 4 plan %s to %s", (plan, cents) => {
    expect(tierFromPlan(plan)).toBe(cents);
  });

  it.each([
    ["starter", "27"],
    ["core", "47"],
    ["abundance", "77"],
    ["covenant", "100"],
  ] as const)(
    "tier %s checks out with the offer 4 plan and offer 4 order bumps",
    (tier: FrontTierKey, price) => {
      expect(buildOffer4CheckoutItems(tier, false, false)).toEqual([
        { plan: OFFER4_FRONT_PLANS[price], quantity: 1 },
      ]);
      expect(buildOffer4CheckoutItems(tier, true, true)).toEqual([
        { plan: OFFER4_FRONT_PLANS[price], quantity: 1 },
        { plan: OFFER4_BUMP_PLANS.chains_broken, quantity: 1 },
        { plan: OFFER4_BUMP_PLANS.restored_hearts, quantity: 1 },
      ]);
      expect(OFFER4_ORDER_BUMPS[0].planId).toBe(OFFER4_BUMP_PLANS.chains_broken);
      expect(OFFER4_ORDER_BUMPS[1].planId).toBe(OFFER4_BUMP_PLANS.restored_hearts);
    },
  );

  it.each([
    ["27", 2700],
    ["47", 4700],
    ["77", 7700],
    ["100", 10000],
  ] as const)(
    "a paid offer 4 $%s plan delivers the same product as the first offer",
    (price, cents) => {
      const plan = OFFER4_FRONT_PLANS[price];
      expect(tierFromPlan(plan)).toBe(cents);
      expect(
        whopTier({
          variant_id: plan ?? null,
          plan: null,
          line_items: null,
          metadata: { offer: "4" },
        }),
      ).toBe(cents);
      expect(ebookForAmount(cents)?.title).toBe(
        ebookForAmount(tierFromPlan(WHOP_PLANS[price]?.plan))?.title,
      );
    },
  );

  it("prefers the front ebook when an offer 4 bump is listed first", () => {
    expect(
      whopTier({
        variant_id: OFFER4_BUMP_PLANS.chains_broken,
        plan: null,
        line_items: [
          { variant_id: OFFER4_BUMP_PLANS.chains_broken },
          { variant_id: OFFER4_FRONT_PLANS["47"] },
        ],
        metadata: { offer: "4" },
      }),
    ).toBe(4700);
  });

  it("keeps the site marker and all UTMs in metadata and marks the sale as offer 4", () => {
    const utms = {
      utm_source: "fb",
      utm_medium: "paid",
      utm_campaign: "camp4",
      utm_content: "ad1",
      utm_term: "t",
      sck: "pf_abcdef123456",
    };
    const meta = buildOffer4CheckoutMetadata("core", true, false, utms);
    expect(meta).toMatchObject({
      ...utms,
      site: "ttp",
      offer: "4",
      tier: "core",
      bump_chains_broken: "true",
      bump_restored_hearts: "false",
    });
  });

  it("returns the buyer to offer 4's first upsell and back to /offer-4, UTMs included", () => {
    const ret = new URL(
      buildOffer4ReturnUrl("https://timetoprosperity.com", "starter", {
        utm_source: "fb",
        utm_campaign: "camp4",
        sck: "pf_abcdef123456",
      }),
    );
    expect(ret.pathname).toBe("/offer-4/upsell");
    expect(Object.fromEntries(ret.searchParams)).toMatchObject({
      utm_source: "fb",
      utm_campaign: "camp4",
      sck: "pf_abcdef123456",
    });
    const back = new URL(
      buildOffer4BackUrl("https://timetoprosperity.com", "?tier=core&utm_source=fb", {}),
    );
    expect(back.pathname).toBe("/offer-4");
    expect(back.searchParams.get("utm_source")).toBe("fb");
    expect(back.searchParams.get("tier")).toBeNull();
  });

  it("reads the buyer's name only from the offer 4 quiz state", () => {
    const store = (data: Record<string, string>) =>
      ({ getItem: (k: string) => data[k] ?? null }) as unknown as Storage;
    expect(
      readOffer4QuizState(store({ ttp4_offer_state: JSON.stringify({ name: " Mary " }) })),
    ).toEqual({ fromQuiz: true, name: "Mary" });
    expect(
      readOffer4QuizState(
        store({ planfaith_offer: JSON.stringify({ fromQuiz: true, name: "Other" }) }),
      ),
    ).toEqual({ fromQuiz: false });
    expect(
      readOffer4QuizState(store({ ttt_offer_state: JSON.stringify({ name: "Offer2" }) })),
    ).toEqual({ fromQuiz: false });
  });

  it.each([
    ["97", "97", "/offer-4/upsell-2"],
    ["147", "147", "/offer-4/upsell-2"],
    ["sanctuary", "19", "/offer-4/upsell-3"],
    ["seals", "347", "/offer-4/members"],
    ["vip-147", "1147", "/offer-4/members"],
    ["vip-197", "1197", "/offer-4/members"],
    ["vip-297", "1297", "/offer-4/members"],
  ] as const)(
    "upsell %s charges its dedicated plan and returns to the offer 4 chain",
    async (slug, tier, next) => {
      vi.stubEnv("WHOP_API_KEY", "test-key");
      expect(OFFER4_UPSELLS[slug]).toEqual({ tier, redirect: next });
      const f = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_test" }), {
          status: 200,
        }),
      );
      const tracking = { utm_source: "fb", utm_campaign: "camp4", sck: "pf_abcdef123456" };
      const result = await offer4UpsellCheckoutUrl(
        slug,
        `t${tier}__fb`,
        tracking,
        {},
        f as unknown as typeof fetch,
        0,
      );
      expect(result).toEqual({ url: expect.stringContaining("https://whop.com/checkout/ch_test") });
      const body = JSON.parse(String((f.mock.calls[0]?.[1] as RequestInit).body)) as {
        variant_id: string;
        redirect_url: string;
        metadata: Record<string, string>;
      };
      const plan = OFFER4_UPSELL_PLANS[tier] ?? OFFER4_VIP_PLANS[tier];
      expect(body.variant_id).toBe(plan);
      expect(offer1Plans.has(body.variant_id)).toBe(false);
      expect(tierFromPlan(body.variant_id)).toBe(Number(tier) * 100);
      expect(
        whopTier({
          variant_id: body.variant_id,
          plan: null,
          line_items: null,
          metadata: { offer: "4" },
        }),
      ).toBe(Number(tier) * 100);
      expect(ebookForAmount(tierFromPlan(body.variant_id))).toEqual(
        ebookForAmount(Number(tier) * 100),
      );
      expect(body.redirect_url).toBe(`https://timetoprosperity.com${next}?sck=pf_abcdef123456`);
      expect(body.redirect_url.length).toBeLessThanOrEqual(512);
      expect(body.metadata).toMatchObject({
        site: "ttp",
        offer: "4",
        tier,
        utm_source: "fb",
        utm_campaign: "camp4",
      });
    },
  );

  it("refuses slugs that are not offer 4 upsells", async () => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    const f = vi.fn();
    expect(
      await offer4UpsellCheckoutUrl("27", "t27", {}, {}, f as unknown as typeof fetch, 0),
    ).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("keeps offer 1 checkout helpers pointing at offer 1 plans", () => {
    expect(readFileSync("src/site/offer.html", "utf8")).not.toContain("checkout-4");
    expect(readFileSync("src/routes/checkout.$tier.tsx", "utf8")).not.toContain("offer-4");
  });
});
