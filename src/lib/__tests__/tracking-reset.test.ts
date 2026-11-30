import { afterEach, describe, expect, it, vi } from "vitest";
import { WHOP_PLANS, WHOP_PLAN_ALIASES } from "../whop";
import { TRACKING_ENABLED, TTP_PIXEL_ID, sendCapiPurchase, sendUtmifyOrder } from "../purchase-tracking";

// Reset pedido pelo dono: nenhum checkout nem rastreio antigo até nova configuração.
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

  it("has no pixel configured and tracking switched off", () => {
    expect(TTP_PIXEL_ID).toBe("");
    expect(TRACKING_ENABLED).toBe(false);
  });

  it("sends nothing to Meta or UTMify", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await sendUtmifyOrder({ token: "t", orderId: "o", createdAt: "", email: "a@b.c", name: null, productId: "p", productName: "n", cents: 100, currency: "USD", trackingParameters: {} });
    await sendCapiPurchase({ token: "t", paymentId: "p", eventName: "Purchase", eventTime: 0, email: null, name: null, metadata: null, cents: 100, currency: "USD", planId: null, memberId: null, billingCountry: null, billingCity: null });
    expect(f).not.toHaveBeenCalled();
  });
});
