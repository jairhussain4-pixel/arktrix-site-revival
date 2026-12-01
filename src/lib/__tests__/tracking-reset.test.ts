import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WHOP_PLANS, WHOP_PLAN_ALIASES } from "../whop";
import { TRACKING_ENABLED, TTP_PIXEL_ID, sendCapiPurchase, sendUtmifyOrder } from "../purchase-tracking";

// Nova configuração do dono: só o Pixel 1212348984451105 e a nova UTMify.
describe("tracking and checkout reset", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses only the new checkout plans", () => {
    expect(Object.fromEntries(Object.entries(WHOP_PLANS).map(([t, v]) => [t, v.plan]))).toEqual({
      "27": "plan_x83Q8LN4Y75xc", "47": "plan_CJZVd9Ig6KuKC", "77": "plan_UUrKDwJGB27W7", "100": "plan_ii5pyyspH5Q9U",
      "97": "plan_WXcf2OYijLKtU", "147": "plan_8ApC5jnLO3ju0", "19": "plan_yhvNQ1cocidie", "347": "plan_1ArwmiwXk9uAo",
    });
    expect(WHOP_PLANS["27"]?.redirect).toBe("/upsell");
    expect(WHOP_PLANS["147"]?.redirect).toBe("/upsell-2");
    expect(WHOP_PLANS["19"]?.redirect).toBe("/upsell-3");
    expect(WHOP_PLANS["347"]?.redirect).toBe("/members");
    expect(Object.keys(WHOP_PLAN_ALIASES)).toEqual([]);
  });

  it("uses only the new Pixel and tracking is on", () => {
    expect(TTP_PIXEL_ID).toBe("1212348984451105");
    expect(TRACKING_ENABLED).toBe(true);
  });

  it("sends CAPI Purchase only to the new Pixel with a dedup event id", async () => {
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", f);
    const id = await sendCapiPurchase({ token: "t", paymentId: "pay_1", eventName: "Purchase", eventTime: 0, email: "a@b.c", name: null, metadata: null, cents: 4700, currency: "USD", planId: "plan_CJZVd9Ig6KuKC", memberId: null, billingCountry: null, billingCity: null });
    expect(id).toBe("purchase_pay_1");
    expect(String(f.mock.calls[0]?.[0])).toContain("/1212348984451105/events");
  });

  it("every funnel page loads the new Pixel and UTMify, never the old Pixel", () => {
    for (const name of ["index", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "refund", "support", "terms"]) {
      const html = readFileSync(`src/site/${name}.html`, "utf8");
      expect(html).toContain("fbq('init', '1212348984451105'");
      expect(html).toContain("DJad/hWfwLzPQUXAUO2");
      expect(html).not.toContain("1407757031166700");
      expect(html).not.toContain("1606784743715714");
    }
  });
});
