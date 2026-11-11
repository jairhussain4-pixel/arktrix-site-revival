import { describe, it, expect } from "vitest";
import { ebookForAmount, verifyStripeSignature } from "../stripe-delivery";

async function sign(payload: string, secret: string, t: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

describe("ebook mapping", () => {
  it("$27 → 50 prayers", () => expect(ebookForAmount(2700)?.file).toContain("50_Prayers"));
  it("$47 → 100 prayers", () => expect(ebookForAmount(4700)?.file).toContain("100_Prayers"));
  it("$77 → 150 prayers", () => expect(ebookForAmount(7700)?.file).toContain("150_Prayers"));
  it("$100 → 200 prayers", () => expect(ebookForAmount(10000)?.file).toContain("200_Prayers"));
  it("unknown amount → nothing", () => expect(ebookForAmount(999)).toBeNull());
});

describe("stripe signature", () => {
  it("accepts valid and rejects tampered", async () => {
    const t = 1_700_000_000, p = '{"a":1}';
    const v = await sign(p, "whsec_x", t);
    expect(await verifyStripeSignature(p, `t=${t},v1=${v}`, "whsec_x", 300, t)).toBe(true);
    expect(await verifyStripeSignature('{"a":2}', `t=${t},v1=${v}`, "whsec_x", 300, t)).toBe(false);
  });
});
