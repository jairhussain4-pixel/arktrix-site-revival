import { afterEach, describe, expect, it, vi } from "vitest";
import { whopCheckoutUrl } from "../whop-checkout";
import { whopMetadata, withCheckoutTracking } from "../checkout-tracking";
import { prosperEnCheckoutUrl } from "../prosper-en/checkout";

const tracking = {
  utm_source: "FB",
  utm_campaign: "Campaign|52606021765757",
  utm_content: `Creative|52606022634757::${"x".repeat(500)}::`,
  fbclid: "x".repeat(500),
  sck: "pf_regression123",
};

async function checkoutPayload(tier: string, values = tracking) {
  vi.stubEnv("WHOP_API_KEY", "test-key");
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_test/" })));
  await whopCheckoutUrl(tier, `t${tier}__FB`, values, { fbp: "fb.1.test", fbc: "fb.1.click" }, fetchMock);
  const options = fetchMock.mock.calls[0]?.[1];
  if (typeof options?.body !== "string") throw new Error("Missing checkout payload");
  return JSON.parse(options.body) as { redirect_url: string; metadata: Record<string, string> };
}

describe("upsell return URL limits", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it.each(["pe-seed", "pe-roots", "pe-harvest", "pe-legacy", "pe-97", "pe-sanctuary", "pe-seals", "pe-bundle", "pe-bump9", "pe-bump12", "pe-bump15"])("preserves all English attribution in metadata with a bounded return for %s", async (tier) => {
    const payload = await checkoutPayload(tier);
    expect(payload.redirect_url.length).toBeLessThanOrEqual(512);
    expect(new URL(payload.redirect_url).search).toBe("?sck=pf_regression123");
    expect(payload.metadata).toMatchObject({ ...whopMetadata(tracking), funnel: "prosper-en", site: "ttp" });
  });
  it("does not silently open an untracked English checkout when Whop rejects creation", async () => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response("Rejected", { status: 400 })));
    expect(await prosperEnCheckoutUrl("seed", "t27__FB", tracking, {})).toEqual({ failed: true });
  });
  it.each([
    ["97", "/upsell-2"], ["147", "/upsell-2"],
    ["19", "/upsell-3"], ["347", "/members"],
  ])("keeps tier %s return under Whop's 512-character limit and preserves attribution", async (tier, path) => {
    const payload = await checkoutPayload(tier);
    expect(payload.redirect_url.length).toBeLessThanOrEqual(512);
    expect(payload.redirect_url).toBe(`https://timetoprosperity.com${path}?sck=pf_regression123`);
    expect(payload.metadata).toMatchObject({ ...whopMetadata(tracking), tier, site: "ttp", fbp: "fb.1.test", fbc: "fb.1.click" });
  });
  it.each(["27", "47", "77", "100"])("keeps the whole attribution on front checkout %s when it fits", async (tier) => {
    const values = { ...tracking, utm_content: "Creative|52606022634757", fbclid: "abc" };
    const payload = await checkoutPayload(tier, values);
    expect(payload.redirect_url).toBe(withCheckoutTracking("https://timetoprosperity.com/upsell", values));
  });
  it.each(["27", "47", "77", "100"])("stays within Whop's limits on front checkout %s with long ad values", async (tier) => {
    const payload = await checkoutPayload(tier);
    expect(payload.redirect_url.length).toBeLessThanOrEqual(512);
    expect(new URL(payload.redirect_url).searchParams.get("sck")).toBe(tracking.sck);
    expect(new URL(payload.redirect_url).searchParams.get("utm_source")).toBe("FB");
    expect(Math.max(...Object.values(payload.metadata).map((value) => value.length))).toBeLessThanOrEqual(500);
  });
  it("omits an invalid oversized session token from the upsell return without losing metadata", async () => {
    const values = { ...tracking, sck: "x".repeat(1000) };
    const payload = await checkoutPayload("97", values);
    expect(payload.redirect_url).toBe("https://timetoprosperity.com/upsell-2");
    expect(payload.metadata["sck"]).toBe(values.sck.slice(0, 500));
  });
});