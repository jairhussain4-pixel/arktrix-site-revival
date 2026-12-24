import { afterEach, describe, expect, it, vi } from "vitest";
import { sacredCheckoutUrl } from "../sacred-test-checkout";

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
    expect(body.metadata.seed).toBe("27");
    expect(body.metadata.utm_source).toBe("FB");
    expect(body.metadata.funnel).toBe("sacred-test");
  });
});
