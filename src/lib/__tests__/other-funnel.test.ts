import { describe, it, expect } from "vitest";
import { isOtherFunnel } from "@/routes/api/public/stripe-webhook";

describe("other funnel guard", () => {
  it("ignores purchase without reference", () => expect(isOtherFunnel({ client_reference_id: null }, [])).toBe(true));
  it("ignores unknown reference", () => expect(isOtherFunnel({ client_reference_id: "x47__fb" }, [])).toBe(true));
  it("ignores unknown tier", () => expect(isOtherFunnel({ client_reference_id: "t50__fb" }, [])).toBe(true));
  it.each(["t27", "t47", "t77", "t100", "t97", "t147", "t19", "t347"])("accepts own tier %s", (t) =>
    expect(isOtherFunnel({ client_reference_id: `${t}__fb` }, [])).toBe(false));
  it("ignores aov_ reference", () => expect(isOtherFunnel({ client_reference_id: "aov_123" }, [])).toBe(true));
  it("accepts own compact reference", () => expect(isOtherFunnel({ client_reference_id: "t27__fb__cpc" }, [])).toBe(false));
  it("ignores foreign payment link when allowlist set", () =>
    expect(isOtherFunnel({ client_reference_id: "t27__fb", payment_link: "plink_X" }, ["plink_A"])).toBe(true));
  it("accepts own payment link", () =>
    expect(isOtherFunnel({ client_reference_id: "t27__fb", payment_link: "plink_A" }, ["plink_A"])).toBe(false));
});
