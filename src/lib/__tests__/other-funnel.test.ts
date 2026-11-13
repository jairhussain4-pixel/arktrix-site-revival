import { describe, it, expect } from "vitest";
import { isOtherFunnel } from "@/routes/api/public/stripe-webhook";

describe("other funnel guard", () => {
  it("ignores aov_ reference", () => expect(isOtherFunnel({ client_reference_id: "aov_123" }, [])).toBe(true));
  it("accepts own compact reference", () => expect(isOtherFunnel({ client_reference_id: "t27__fb__cpc" }, [])).toBe(false));
  it("ignores foreign payment link when allowlist set", () =>
    expect(isOtherFunnel({ client_reference_id: "t27__fb", payment_link: "plink_X" }, ["plink_A"])).toBe(true));
  it("accepts own payment link", () =>
    expect(isOtherFunnel({ client_reference_id: "t27__fb", payment_link: "plink_A" }, ["plink_A"])).toBe(false));
});
