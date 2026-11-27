import { afterEach, describe, expect, it, vi } from "vitest";
import { checkoutRetryResponse, whopCheckoutUrl } from "../whop-checkout";
import { checkoutMetaIdentifiers, pfTrackingCookie, requestTrackingParams, trackingValues } from "../checkout-tracking";

const bare = /^https:\/\/whop\.com\/checkout\/plan_/;

describe("Whop checkout never falls back to a bare plan link", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it("returns failed (not a plan_ URL) when the API key is missing", async () => {
    vi.stubEnv("WHOP_API_KEY", "");
    const result = await whopCheckoutUrl("47", "t47", {}, {}, vi.fn() as unknown as typeof fetch, 0);
    expect(result).toEqual({ failed: true });
  });

  it("retries 3 times on 5xx and then fails without a plan_ URL", async () => {
    vi.stubEnv("WHOP_API_KEY", "k");
    const f = vi.fn(async () => new Response("err", { status: 503 }));
    const result = await whopCheckoutUrl("47", "t47", {}, {}, f as unknown as typeof fetch, 0);
    expect(f).toHaveBeenCalledTimes(3);
    expect(result).toEqual({ failed: true });
  });

  it("recovers on a later attempt and stamps site ttp", async () => {
    vi.stubEnv("WHOP_API_KEY", "k");
    const f = vi.fn()
      .mockRejectedValueOnce(new Error("net"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_abc?session=s" }), { status: 200 }));
    const result = await whopCheckoutUrl("47", "t47", { utm_source: "FB" }, { site: "ttp" }, f as unknown as typeof fetch, 0);
    expect(result && "url" in result && !bare.test(result.url)).toBe(true);
    const body = JSON.parse((f.mock.calls[1]?.[1] as RequestInit).body as string);
    expect(body.metadata.site).toBe("ttp");
    expect(body.metadata.utm_source).toBe("FB");
  });

  it("502 page retries the same checkout URL with its query", async () => {
    const r = checkoutRetryResponse("https://timetoprosperity.com/checkout/47?utm_source=FB&sck=x");
    expect(r.status).toBe(502);
    const html = await r.text();
    expect(html).toContain('"/checkout/47?utm_source=FB&sck=x"');
    expect(html).not.toMatch(/whop\.com\/checkout\/plan_/);
  });
});

describe("pf_tracking cookie recovery", () => {
  const cookie = "pf_tracking=" + encodeURIComponent(JSON.stringify({ utm_source: "FB", utm_campaign: "C|1", utm_content: "Ad|2", fbp: "fb.1.1.1", fbc: "fb.1.1.abc", sck: "pf_x", bad: 5 }));

  it("recovers UTMs from the cookie when the query string is empty", () => {
    const req = new Request("https://timetoprosperity.com/checkout/47", { headers: { cookie } });
    expect(trackingValues(requestTrackingParams(req))).toEqual({ utm_source: "FB", utm_campaign: "C|1", utm_content: "Ad|2", sck: "pf_x" });
    const ids = checkoutMetaIdentifiers(req);
    expect(ids["fbp"]).toBe("fb.1.1.1");
    expect(ids["fbc"]).toBe("fb.1.1.abc");
  });

  it("query string wins over the cookie", () => {
    const req = new Request("https://timetoprosperity.com/checkout/47?utm_source=IG", { headers: { cookie } });
    expect(trackingValues(requestTrackingParams(req))["utm_source"]).toBe("IG");
  });

  it("ignores malformed cookies and non-string values", () => {
    expect(pfTrackingCookie("pf_tracking=%7Bnope")).toEqual({});
    expect(pfTrackingCookie(cookie)["bad" as "sck"]).toBeUndefined();
  });
});
