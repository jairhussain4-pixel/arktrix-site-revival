import { describe, it, expect } from "vitest";
import { recoveryProduct, recoveryUrl, isFirstFailure, recoveryEmailHtml } from "@/lib/payment-recovery";

describe("payment recovery", () => {
  it("maps the $27 offer to its checkout slug", () => {
    expect(recoveryProduct(2700)?.slug).toBe("27");
  });
  it("does not rescue the Sanctuary trial or unknown plans", () => {
    expect(recoveryProduct(1900)).toBeNull();
    expect(recoveryProduct(null)).toBeNull();
  });
  it("tags the recovery link with utm_source=recovery", () => {
    expect(recoveryUrl("https://timetoprosperity.com", "77")).toBe(
      "https://timetoprosperity.com/checkout/77?utm_source=recovery&utm_medium=email&utm_campaign=failed_payment",
    );
  });
  it("sends only one email for 3 failed attempts in a row", () => {
    const t = 1_000_000_000_000;
    const all = [{ id: "a", createdAt: t, failed: true }, { id: "b", createdAt: t + 60_000, failed: true }, { id: "c", createdAt: t + 120_000, failed: true }];
    expect(all.map((c) => isFirstFailure(c, all))).toEqual([true, false, false]);
  });
  it("sends again when the previous failure was more than 24h earlier", () => {
    const t = 1_000_000_000_000;
    expect(isFirstFailure({ id: "b", createdAt: t + 25 * 3600_000 }, [{ id: "a", createdAt: t, failed: true }])).toBe(true);
  });
});

describe("payment recovery email copy", () => {
  const htmlFor = (reason?: Parameters<typeof recoveryEmailHtml>[4]) => recoveryEmailHtml(
    "Test Buyer", "100 Prayers & Bible Verses", "$47", "https://timetoprosperity.com/checkout/47", reason,
  );

  it("uses neutral wording by default without inventing a bank security check", () => {
    const html = htmlFor();
    expect(html).toContain("your payment didn't go through");
    expect(html).not.toContain("bank paused");
    expect(html).not.toContain("bank's alert");
    expect(html).not.toContain("security code on the back");
    expect(html).not.toContain("sufficient funds");
    expect(html).toContain("Your copy is reserved under your email.");
    expect(html).toContain("Complete My Blessing ($47)");
    expect(html).toContain("JARIK.CO Support Team");
  });

  it.each([
    { decline_code: "incorrect_cvc" },
    { failure_message: "Your card's security code is incorrect." },
  ])("adds the CVC tip when Whop reports an invalid security code: %o", (reason) => {
    expect(htmlFor(reason)).toContain("Check the 3-digit security code on the back of your card and try again.");
  });

  it.each([
    { decline_code: "insufficient_funds" },
    { failure_message: "Your card has insufficient funds." },
  ])("adds the insufficient-funds tip when Whop reports insufficient funds: %o", (reason) => {
    expect(htmlFor(reason)).toContain("Try another card or ensure the account has sufficient funds.");
  });
});
