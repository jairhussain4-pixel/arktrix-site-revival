import { afterEach, describe, expect, it, vi } from "vitest";
import { buyerEmailForSession, UPSELL_TIERS, withPrefilledEmail } from "../whop-checkout";

const ok = (data: unknown) => vi.fn(async () => new Response(JSON.stringify({ data }), { status: 200 })) as unknown as typeof fetch;

describe("upsell email prefill", () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  it("prefills only upsell checkouts, never the front offers", () => {
    expect([...UPSELL_TIERS].sort()).toEqual(["147", "19", "347", "97"]);
    expect(UPSELL_TIERS.has("27")).toBe(false);
  });
  it("returns the email of the paid order with the same session token", async () => {
    vi.stubEnv("WHOP_API_KEY", "k");
    const f = ok([{ customer_email: "other@x.com", metadata: { sck: "pf_other123", site: "ttp" } }, { customer_email: "buyer@x.com", metadata: { sck: "pf_abc12345", site: "ttp" } }]);
    expect(await buyerEmailForSession("pf_abc12345", f)).toBe("buyer@x.com");
  });
  it("returns nothing for an unknown or missing token", async () => {
    vi.stubEnv("WHOP_API_KEY", "k");
    expect(await buyerEmailForSession("pf_nomatch99", ok([{ customer_email: "b@x.com", metadata: { sck: "pf_abc12345", site: "ttp" } }]))).toBeNull();
    expect(await buyerEmailForSession(undefined, ok([]))).toBeNull();
  });
  it("adds the email parameter to the checkout link", () => {
    expect(new URL(withPrefilledEmail("https://whop.com/checkout/ch_1/?a=1", "b@x.com")).searchParams.get("email")).toBe("b@x.com");
    expect(withPrefilledEmail("https://whop.com/checkout/ch_1/", null)).toBe("https://whop.com/checkout/ch_1/");
  });
});
