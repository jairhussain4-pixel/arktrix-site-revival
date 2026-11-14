import { describe, it, expect } from "vitest";
import { tierFromPlan, verifyWhopSignature } from "../whop";

async function sign(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return "v1," + btoa(String.fromCharCode(...s));
}

describe("whop", () => {
  it("maps plans to tiers", () => {
    expect(tierFromPlan("plan_HIWtazcxiwhUU")).toBe(2700);
    expect(tierFromPlan("plan_XDab0BYvzQA99")).toBe(10000);
    expect(tierFromPlan("plan_other")).toBeNull();
  });
  it("verifies signatures and rejects tampering/old timestamps", async () => {
    const secret = "ws_abc123", body = '{"type":"payment.succeeded"}', now = 1_800_000_000;
    const sig = await sign(secret, `msg_1.${now}.${body}`);
    expect(await verifyWhopSignature(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(true);
    expect(await verifyWhopSignature(body + " ", { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(false);
    expect(await verifyWhopSignature(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now + 600)).toBe(false);
  });
});
