import { describe, expect, it } from "vitest";
import { paymentSite } from "../payment-origin";

describe("payment site precedence", () => {
  it.each(["showcase", "SHOWCASE", "Showcase"])("honors explicit %s before TTP IDs", (site) => {
    expect(paymentSite({ site, campaign: "120251372354620633" }, "plan_HIWtazcxiwhUU", null)).toBe("showcase");
  });
  it.each(["ttp", "TTP", "Ttp"])("honors explicit %s before BMV IDs and hidden plans", (site) => {
    expect(paymentSite({ site, campaign: "52603695095357" }, "plan_EQjYYv1uKdn1O", null)).toBe("ttp");
  });
  it("detects BMV in ref", () => {
    expect(paymentSite(null, "plan_HIWtazcxiwhUU", "campaign|52603695095357")).toBe("showcase");
  });
  it("checks every string metadata value and gives BMV precedence over TTP IDs", () => {
    expect(paymentSite({ arbitrary: "ad|52603695763357", campaign: "120251372354620633" }, null, null)).toBe("showcase");
  });
  it("detects TTP in ref before a hidden-plan fallback", () => {
    expect(paymentSite(null, "plan_RURzXBK9nkxx5", "campaign|120251372354620633")).toBe("ttp");
  });
  it("detects TTP in any string metadata value", () => {
    expect(paymentSite({ arbitrary: "ad|120251372442410633" }, "plan_RURzXBK9nkxx5", null)).toBe("ttp");
  });
  it.each([
    "plan_EQjYYv1uKdn1O", "plan_uFvBhIkRk7MJs", "plan_RURzXBK9nkxx5", "plan_5R9K9ExmGUa0S",
    "plan_IcAAQQBraUc3l", "plan_XzgAClYsdSFlr", "plan_PDsRnCg5bQAwv", "plan_PrSddiya3Obmr",
  ])("defaults hidden plan %s to showcase", (plan) => {
    expect(paymentSite({}, plan, null)).toBe("showcase");
  });
  it("ignores nonstring metadata and unknown site values", () => {
    expect(paymentSite({ site: 123, id: 52603695095357, nested: { id: "52603695095357" } }, null, null)).toBe("ttp");
    expect(paymentSite({ site: "other" }, "plan_unknown", null)).toBe("ttp");
  });
  it("requires numeric word boundaries and at least eight digits after 5260", () => {
    expect(paymentSite({ short: "52601234567", embedded: "x52603695095357x" }, null, null)).toBe("ttp");
  });
  it("defaults visible, unknown and missing plans to TTP", () => {
    expect(paymentSite(null, "plan_2VEemYdJWNT2D", null)).toBe("ttp");
    expect(paymentSite(undefined, undefined, undefined)).toBe("ttp");
  });
});