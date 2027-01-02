import { afterEach, describe, expect, it, vi } from "vitest";
import { WHOP_PLANS } from "../whop";
import { prospererCheckoutUrl } from "../prosperer/checkout";
import {
  PROSPERER_BUMP_PLANS,
  PROSPERER_FRONT_PLANS,
  PROSPERER_UPSELL_PLANS,
  prospererCheckoutTarget,
} from "../prosperer/config";

const tracking = {
  utm_source: "meta",
  utm_campaign: "fr_launch",
  fbclid: "fb123",
  sck: "pf_abcdef123456",
};

async function payloadFor(slug: string, fetchImpl: typeof fetch) {
  vi.stubEnv("WHOP_API_KEY", "test-key");
  const result = await prospererCheckoutUrl(
    slug,
    `t${slug}__meta`,
    tracking,
    { fbp: "fb.1.test", fbc: "fb.1.click", site: "ttp" },
    fetchImpl,
    0,
  );
  return result;
}

describe("/prosperer checkout configurations", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("keeps Oferta 1 plan mapping unchanged", () => {
    expect(WHOP_PLANS["27"]?.plan).toBe("plan_x83Q8LN4Y75xc");
    expect(WHOP_PLANS["97"]?.plan).toBe("plan_WXcf2OYijLKtU");
    expect(WHOP_PLANS["27"]?.redirect).toBe("/upsell");
  });

  it.each([
    ["graine", PROSPERER_FRONT_PLANS.graine.planId, "/prosperer/upsell", "front", false],
    ["racines", PROSPERER_FRONT_PLANS.racines.planId, "/prosperer/upsell", "front", false],
    ["moisson", PROSPERER_FRONT_PLANS.moisson.planId, "/prosperer/upsell", "front", false],
    ["heritage", PROSPERER_FRONT_PLANS.heritage.planId, "/prosperer/upsell", "front", false],
    [
      "chains_broken",
      PROSPERER_BUMP_PLANS.chains_broken.planId,
      "/prosperer/upsell",
      "bump",
      false,
    ],
    [
      "restored_hearts",
      PROSPERER_BUMP_PLANS.restored_hearts.planId,
      "/prosperer/upsell",
      "bump",
      false,
    ],
    ["97", PROSPERER_UPSELL_PLANS["97"].planId, "/prosperer/upsell-2", "upsell_1", true],
    ["147", PROSPERER_UPSELL_PLANS["147"].planId, "/prosperer/upsell-2", "downsell", true],
    ["sanctuary", PROSPERER_UPSELL_PLANS.sanctuary.planId, "/prosperer/upsell-3", "upsell_2", true],
    ["seals", PROSPERER_UPSELL_PLANS.seals.planId, "/prosperer/members", "upsell_3", true],
    ["vip-147", PROSPERER_UPSELL_PLANS["vip-147"].planId, "/prosperer/members", "vip", true],
    ["vip-197", PROSPERER_UPSELL_PLANS["vip-197"].planId, "/prosperer/members", "vip", true],
    ["vip-297", PROSPERER_UPSELL_PLANS["vip-297"].planId, "/prosperer/members", "vip", true],
  ] as const)(
    "creates a French checkout configuration for %s",
    async (slug, planId, next, stage, upsell) => {
      expect(prospererCheckoutTarget(slug)).toMatchObject({
        planId,
        redirect: next,
        stage,
        upsell,
      });
      const fetchImpl = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_fresh_session/" }),
            { status: 200 },
          ),
        );
      const result = await payloadFor(slug, fetchImpl);
      expect(result).toEqual({
        url: expect.stringContaining("https://whop.com/checkout/ch_fresh_session/"),
      });
      const body = JSON.parse(String((fetchImpl.mock.calls[0]?.[1] as RequestInit).body)) as {
        variant_id: string;
        redirect_url: string;
        metadata: Record<string, string>;
      };
      expect(body.variant_id).toBe(planId);
      expect(body.variant_id).not.toBe(WHOP_PLANS["27"]?.plan);
      expect(body.metadata).toMatchObject({
        funnel: "prosperer",
        lang: "fr",
        stage,
        site: "ttp",
        utm_source: "meta",
        utm_campaign: "fr_launch",
        fbp: "fb.1.test",
        fbc: "fb.1.click",
      });
      expect(body.redirect_url.length).toBeLessThanOrEqual(512);
      if (upsell) {
        expect(body.redirect_url).toBe(`https://timetoprosperity.com${next}?sck=pf_abcdef123456`);
      } else {
        expect(body.redirect_url).toContain(`https://timetoprosperity.com${next}?`);
        expect(body.redirect_url).toContain("utm_source=meta");
        expect(body.redirect_url).toContain("sck=pf_abcdef123456");
      }
    },
  );

  it.each(["graine", "racines", "moisson", "heritage", "chains_broken", "restored_hearts"])(
    "stays within Whop's limits for %s with long ad values",
    async (slug) => {
      vi.stubEnv("WHOP_API_KEY", "test-key");
      const fetchImpl = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_ok/" })),
        );
      const long = { ...tracking, utm_content: "c".repeat(900), fbclid: "f".repeat(600) };
      await prospererCheckoutUrl(slug, "t", long, {}, fetchImpl, 0);
      const body = JSON.parse(String((fetchImpl.mock.calls[0]?.[1] as RequestInit).body)) as {
        redirect_url: string;
        metadata: Record<string, string>;
      };
      expect(body.redirect_url.length).toBeLessThanOrEqual(512);
      expect(new URL(body.redirect_url).searchParams.get("utm_source")).toBe("meta");
      expect(new URL(body.redirect_url).searchParams.get("utm_campaign")).toBe("fr_launch");
      expect(body.metadata["utm_content"]).toBe("c".repeat(500));
      expect(body.metadata["fbclid"]).toBe("f".repeat(500));
    },
  );

  it("never opens an untracked fixed link when the configuration API fails", async () => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("nope", { status: 400 }));
    const result = await prospererCheckoutUrl("graine", "tgraine", tracking, {}, fetchImpl, 0);
    expect(result).toEqual({ failed: true });
  });
});
