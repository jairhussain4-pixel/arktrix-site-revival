import { describe, expect, it } from "vitest";
import { capiMetaIdentifiers, checkoutMetaIdentifiers } from "../checkout-tracking";

describe("checkout Meta identifiers", () => {
  it("prefers browser cookies over query strings", () => {
    const request = new Request("https://timetoprosperity.com/checkout/47?fbp=query&fbc=query&fbclid=click", {
      headers: { cookie: "_fbp=fb.1.100.browser; _fbc=fb.1.100.cookie" },
    });
    expect(checkoutMetaIdentifiers(request, 123)).toEqual({ site: "ttp", fbp: "fb.1.100.browser", fbc: "fb.1.100.cookie" });
  });
  it("uses query values when cookies are missing", () => {
    expect(checkoutMetaIdentifiers(new Request("https://timetoprosperity.com/checkout/47?fbp=browser&fbc=click"), 123))
      .toEqual({ site: "ttp", fbp: "browser", fbc: "click" });
  });
  it("constructs fbc from fbclid and the current timestamp", () => {
    expect(checkoutMetaIdentifiers(new Request("https://timetoprosperity.com/checkout/47?fbclid=meta-click"), 1800000000123))
      .toEqual({ site: "ttp", fbc: "fb.1.1800000000123.meta-click" });
  });
  it("does not invent an fbc without a click identifier", () => {
    expect(checkoutMetaIdentifiers(new Request("https://timetoprosperity.com/checkout/47"))).toEqual({ site: "ttp" });
  });
  it("captures Cloudflare IP ahead of forwarded IP, and caps metadata values", () => {
    const metadata = checkoutMetaIdentifiers(new Request(`https://timetoprosperity.com/checkout/47?fbp=${"p".repeat(600)}&fbc=${"c".repeat(600)}`, {
      headers: { "cf-connecting-ip": "203.0.113.10", "x-forwarded-for": "203.0.113.20, 203.0.113.30", "user-agent": "u".repeat(600) },
    }));
    expect(metadata["client_ip"]).toBe("203.0.113.10");
    expect(metadata["client_user_agent"]).toHaveLength(500);
    expect(metadata["fbp"]).toHaveLength(500);
    expect(metadata["fbc"]).toHaveLength(500);
    expect(Object.values(metadata).every((value) => typeof value === "string")).toBe(true);
  });
  it("uses only the first forwarded IP when Cloudflare IP is missing", () => {
    expect(checkoutMetaIdentifiers(new Request("https://timetoprosperity.com/checkout/47", {
      headers: { "x-forwarded-for": "203.0.113.20, 203.0.113.30" },
    }))["client_ip"]).toBe("203.0.113.20");
  });
  it("passes identifiers to CAPI as unhashed strings and ignores wrong types", () => {
    expect(capiMetaIdentifiers({ fbp: "browser", fbc: "click", client_ip: "203.0.113.10", client_user_agent: "Test browser", em: "not-allowed" }))
      .toEqual({ fbp: "browser", fbc: "click", client_ip_address: "203.0.113.10", client_user_agent: "Test browser" });
    expect(capiMetaIdentifiers({ fbp: 123, fbc: [], client_ip: null, client_user_agent: "" })).toEqual({});
  });
});