import { describe, it, expect } from "vitest";
import { recoveryProduct, recoveryUrl, isFirstFailure, recoveryEmailHtml, RECOVERY_SUBJECT } from "@/lib/payment-recovery";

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

  it("uses the approved subject line", () => {
    expect(RECOVERY_SUBJECT).toBe("A gentle message was waiting for you 🕊️");
  });

  it("greets the reader as a friend instead of personalizing by name", () => {
    const html = htmlFor();
    expect(html).toContain("Dear friend,");
    expect(html).not.toContain("Dear Test");
    expect(html).not.toContain("Test Buyer");
  });

  it("holds the real product title for the reader and escapes it", () => {
    expect(htmlFor()).toContain("<strong>100 Prayers &amp; Bible Verses</strong>");
    expect(recoveryEmailHtml(null, "The 7 Holy Seals", "$47", "https://timetoprosperity.com/checkout/seals"))
      .toContain("<strong>The 7 Holy Seals</strong>");
  });

  it("uses neutral wording by default without inventing a bank security check", () => {
    const html = htmlFor();
    expect(html).toContain("Sometimes, right before a blessing arrives, there's a small pause.");
    expect(html).toContain("Your payment didn't go through");
    expect(html).toContain("nothing was charged");
    expect(html).toContain("is still here, held for you");
    expect(html).toContain("Do not be afraid, for I have heard your prayer");
    expect(html).toContain("An angel spoke these words long ago");
    expect(html).toContain("If anything got in the way, just reply to this email and we'll help you personally.");
    expect(html).toContain("With love and prayers,");
    expect(html).toContain("Time to Prosperity");
    expect(html).toContain("support@timetoprosperity.com");
    expect(html).not.toContain("bank paused");
    expect(html).not.toContain("bank's alert");
    expect(html).not.toContain("security code on the back");
    expect(html).not.toContain("sufficient funds");
    expect(html).not.toContain("reserved under your email");
    expect(html).not.toContain("JARIK.CO");
  });

  it("shows the approved button label without the price", () => {
    const html = htmlFor();
    expect(html).toContain("Receive My Blessing");
    expect(html).not.toContain("Complete My Blessing");
    expect(html).not.toContain("$47");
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

  it("keeps the recovery URL on the button", () => {
    expect(htmlFor()).toContain("href=\"https://timetoprosperity.com/checkout/47\"");
  });
});
