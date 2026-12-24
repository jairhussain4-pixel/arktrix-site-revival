import { afterEach, describe, expect, it, vi } from "vitest";
import { SACRED_FALLBACK_CHECKOUTS, sacredCheckoutUrl } from "../sacred-test-checkout";

describe("Sacred Test front checkout return", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends a paid front seed to Sacred Test upsell 1 and keeps the seed", async () => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_session_sacred/" }),
          { status: 200 },
        ),
      );
    await sacredCheckoutUrl("27", { utm_source: "FB" }, { fbp: "fb.1.test" }, "Maria", fetchImpl);
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body)) as {
      redirect_url: string;
      metadata: Record<string, string>;
    };
    expect(body.redirect_url).toBe("https://timetoprosperity.com/sacred-test/upsell?seed=27");
    expect(body.metadata["seed"]).toBe("27");
    expect(body.metadata["utm_source"]).toBe("FB");
    expect(body.metadata["funnel"]).toBe("sacred-test");
  });

  it("uses backup checkouts that return to Sacred Test upsell 1 when tracked checkout creation fails", async () => {
    expect(SACRED_FALLBACK_CHECKOUTS).toEqual({
      "27": "https://whop.com/checkout/ch_7qyIiX725jz8vOo/",
      "47": "https://whop.com/checkout/ch_19gNopZ94yKYVNR/",
      "77": "https://whop.com/checkout/ch_qjzP0Z9YDjAucdj/",
      "100": "https://whop.com/checkout/ch_xBFtN0DWPAubj1S/",
    });
    for (const oldId of [
      "ch_kBsvCD9v1MPmEof",
      "ch_PDLKCPsYE5GC4sQ",
      "ch_XDFPBBsOfUIo9Cf",
      "ch_TYetLnsy2FMqlhe",
    ]) {
      expect(Object.values(SACRED_FALLBACK_CHECKOUTS).join(" ")).not.toContain(oldId);
    }

    vi.stubEnv("WHOP_API_KEY", "");
    const checkout = await sacredCheckoutUrl("47", { utm_source: "FB" }, {}, "Maria");
    expect(checkout.tracked).toBe(false);
    expect(checkout.url).toContain("https://whop.com/checkout/ch_19gNopZ94yKYVNR/");
    expect(checkout.url).not.toContain("ch_PDLKCPsYE5GC4sQ");
  });
});
