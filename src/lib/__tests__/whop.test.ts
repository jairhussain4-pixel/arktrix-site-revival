import { describe, it, expect } from "vitest";
import { WHOP_PLANS, tierFromPlan, verifyWhopSignature } from "../whop";

async function sign(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return "v1," + btoa(String.fromCharCode(...s));
}

describe("whop", () => {
  it.each([
    ["27", "plan_HIWtazcxiwhUU", "plan_EQjYYv1uKdn1O", 2700],
    ["47", "plan_2VEemYdJWNT2D", "plan_uFvBhIkRk7MJs", 4700],
    ["77", "plan_r0DFc0QSQBHql", "plan_RURzXBK9nkxx5", 7700],
    ["100", "plan_XDab0BYvzQA99", "plan_5R9K9ExmGUa0S", 10000],
    ["97", "plan_VIw0NHmlP3Q0E", "plan_IcAAQQBraUc3l", 9700],
    ["147", "plan_zcmu8ICyEQSDi", "plan_XzgAClYsdSFlr", 14700],
    ["19", "plan_ByxVjlqPgbj0c", "plan_PDsRnCg5bQAwv", 1900],
    ["347", "plan_kndddqCTdRMG8", "plan_PrSddiya3Obmr", 34700],
  ] as const)("decodes alias for %s without replacing checkout plan", (tier, visible, alias, cents) => {
    expect(WHOP_PLANS[tier]?.plan).toBe(visible);
    expect(tierFromPlan(visible)).toBe(cents);
    expect(tierFromPlan(alias)).toBe(cents);
  });
  it("maps plans to tiers", () => {
    expect(tierFromPlan("plan_HIWtazcxiwhUU")).toBe(2700);
    expect(tierFromPlan("plan_XDab0BYvzQA99")).toBe(10000);
    expect(tierFromPlan("plan_other")).toBeNull();
    expect(tierFromPlan("toString")).toBeNull();
  });
  it("verifies signatures and rejects tampering/old timestamps", async () => {
    const secret = "ws_abc123", body = '{"type":"payment.succeeded"}', now = 1_800_000_000;
    const sig = await sign(secret, `msg_1.${now}.${body}`);
    expect(await verifyWhopSignature(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(true);
    expect(await verifyWhopSignature(body + " ", { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(false);
    expect(await verifyWhopSignature(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now + 600)).toBe(false);
  });
});

describe("upsell 1 on Whop", () => {
  it("maps the $97 plan to the 90-day plan tier", () => {
    expect(tierFromPlan("plan_VIw0NHmlP3Q0E")).toBe(9700);
  });
  it("maps the $47 (50% off) plan to tier 147, not the $47 offer", () => {
    expect(tierFromPlan("plan_zcmu8ICyEQSDi")).toBe(14700);
  });
  it("sends upsell 1 buyers to upsell 2", () => {
    expect(WHOP_PLANS["97"]?.redirect).toBe("/upsell-2");
    expect(WHOP_PLANS["147"]?.redirect).toBe("/upsell-2");
  });
});

import { SLUG_TIERS } from "@/lib/whop";
describe("upsells 2 e 3 na Whop", () => {
  it("sanctuary → tier 19 (1900 cêntimos)", () => {
    expect(SLUG_TIERS["sanctuary"]).toBe("19");
    expect(tierFromPlan("plan_ByxVjlqPgbj0c")).toBe(1900);
  });
  it("seals → tier 347 (34700 cêntimos)", () => {
    expect(SLUG_TIERS["seals"]).toBe("347");
    expect(tierFromPlan("plan_kndddqCTdRMG8")).toBe(34700);
  });
});
