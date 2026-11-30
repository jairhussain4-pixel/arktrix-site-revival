import { afterEach, describe, expect, it, vi } from "vitest";
import { WHOP_PLANS, WHOP_PLAN_ALIASES } from "../whop";
import { TRACKING_ENABLED, TTP_PIXEL_ID, sendCapiPurchase, sendUtmifyOrder } from "../purchase-tracking";

// Reset pedido pelo dono: nenhum checkout nem rastreio antigo até nova configuração.
describe("tracking and checkout reset", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("has no old checkout plans", () => {
    expect(Object.keys(WHOP_PLANS)).toEqual([]);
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
