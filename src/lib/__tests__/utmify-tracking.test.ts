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

import { decodeTier as _dt } from "@/routes/api/public/stripe-webhook";
import { ebookForAmount as _eb } from "@/lib/stripe-delivery";
describe("upsell delivery", () => {
  it("t97 delivers the 90-day plan in any currency", () => {
    expect(_eb(_dt("t97__fb____"))?.title).toBe("The 90-Day Sacred Activation Plan");
  });
  it("t147 (downsell $47) delivers the 90-day plan, not the 100-prayer book", () => {
    expect(_eb(_dt("t147__fb____"))?.title).toBe("The 90-Day Sacred Activation Plan");
  });
});
