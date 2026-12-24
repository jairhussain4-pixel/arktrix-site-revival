import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { Offer3CheckoutPage } from "@/components/Offer3CheckoutPage";

const trackOffer3CheckoutOpen = vi.fn();

vi.mock("@/lib/offer-3-initiate-checkout", () => ({
  trackOffer3CheckoutOpen: (...args: unknown[]) => trackOffer3CheckoutOpen(...args),
}));

vi.mock("@whop/elements", () => ({
  loadWhop: vi.fn(() => Promise.resolve(vi.fn())),
}));

vi.mock("@whop/elements-react", () => ({
  WhopElements: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Checkout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CheckoutElement: () => <div data-testid="whop-checkout-element" />,
}));

describe("Offer 3 checkout InitiateCheckout backup", () => {
  afterEach(() => {
    trackOffer3CheckoutOpen.mockReset();
  });

  it.each([
    ["starter", 27],
    ["core", 47],
    ["abundance", 77],
    ["covenant", 100],
  ] as const)("asks the Portugal backup to record %s at €%s when checkout opens", (tier, price) => {
    render(<Offer3CheckoutPage selectedTier={tier} />);
    expect(trackOffer3CheckoutOpen).toHaveBeenCalledTimes(1);
    expect(trackOffer3CheckoutOpen).toHaveBeenCalledWith(price);
  });

  it("does not send Purchase when checkout opens", () => {
    const fbq = vi.fn();
    window.fbq = fbq;
    render(<Offer3CheckoutPage selectedTier="starter" />);
    expect(fbq.mock.calls.some((call) => call[0] === "track" && call[1] === "Purchase")).toBe(
      false,
    );
  });
});
