import { describe, it, expect } from "vitest";
import { recoveryProduct, recoveryUrl, isFirstFailure } from "@/lib/payment-recovery";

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
