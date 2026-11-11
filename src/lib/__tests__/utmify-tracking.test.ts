import { describe, it, expect } from "vitest";
import { decodeTracking } from "@/routes/api/public/stripe-webhook";

describe("decodeTracking", () => {
  it("decodes UTMs packed in client_reference_id", () => {
    const b64 = btoa(JSON.stringify({ utm_source: "FB", utm_campaign: "C1|123" })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const t = decodeTracking("u" + b64, null);
    expect(t["utm_source"]).toBe("FB");
    expect(t["utm_campaign"]).toBe("C1|123");
    expect(t["utm_term"]).toBeNull();
  });
  it("returns nulls without tracking", () => {
    expect(decodeTracking(null, null)["utm_source"]).toBeNull();
  });
});
