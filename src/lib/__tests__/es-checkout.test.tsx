import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { EsCheckoutPage } from "@/components/EsCheckoutPage";
import {
  ES_CHECKOUT_PATHS,
  ES_FRONT_TIERS,
  ES_ORDER_BUMPS,
  ES_UPSELL_PLANS,
  buildEsCheckoutItems,
  buildEsCheckoutMetadata,
  buildEsOfferBackUrl,
  buildEsUpsellReturnUrl,
  computeEsCheckoutTotal,
} from "@/lib/es-checkout";
import { esUpsellCheckoutUrl } from "@/lib/es-whop-checkout";
import { WHOP_PLANS, tierFromPlan, whopPlanForTier } from "@/lib/whop";

const checkoutMounts: Array<{
  items: unknown;
  attribution: unknown;
  metadata: unknown;
  returnUrl: unknown;
  onComplete?: ((p: unknown) => void) | undefined;
}> = [];

vi.mock("@whop/elements", () => ({
  loadWhop: vi.fn(() => Promise.resolve(vi.fn())),
}));

vi.mock("@whop/elements-react", () => ({
  WhopElements: ({ children }: { children: ReactNode }) => <div data-testid="whop-elements">{children}</div>,
  Checkout: (props: {
    children: ReactNode;
    items?: unknown;
    attribution?: unknown;
    metadata?: unknown;
    returnUrl?: unknown;
    onComplete?: ((p: unknown) => void) | undefined;
    onLoadingChange?: (loading: boolean) => void;
  }) => {
    checkoutMounts.push({
      items: props.items,
      attribution: props.attribution,
      metadata: props.metadata,
      returnUrl: props.returnUrl,
      onComplete: props.onComplete,
    });
    return <div data-testid="whop-checkout">{props.children}</div>;
  },
  CheckoutElement: () => <div data-testid="whop-checkout-element" />,
}));

const mockLoaderData = {
  country: "ES",
  currency: "USD" as const,
  rate: 1,
  rates: { USD: 1, EUR: 0.92, GBP: 0.79, BRL: 5.8 },
  fromHeader: true,
};

describe("Spanish /es checkout plans & Whop integration", () => {
  afterEach(() => {
    checkoutMounts.length = 0;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("maps the exact Spanish Whop plan IDs without modifying EN WHOP_PLANS", () => {
    expect(ES_FRONT_TIERS.starter.planId).toBe("plan_ASawKu5DG0O3v");
    expect(ES_FRONT_TIERS.core.planId).toBe("plan_Nsny6hEzgdV5r");
    expect(ES_FRONT_TIERS.abundance.planId).toBe("plan_F9RXkzBx6P6mN");
    expect(ES_FRONT_TIERS.covenant.planId).toBe("plan_TEk0dPh31H4y2");

    expect(ES_ORDER_BUMPS[0].planId).toBe("plan_Uz0dKjeKUXUjd");
    expect(ES_ORDER_BUMPS[0].price).toBe(17);
    expect(ES_ORDER_BUMPS[1].planId).toBe("plan_ZKgWiw9ObFcHi");
    expect(ES_ORDER_BUMPS[1].price).toBe(14);

    expect(ES_UPSELL_PLANS["97"]).toEqual({ tier: "97", plan: "plan_8sPyYZHIW8lBo", redirect: "/es/upsell-2" });
    expect(ES_UPSELL_PLANS["147"]).toEqual({ tier: "147", plan: "plan_TUvmMhVaVVaEn", redirect: "/es/upsell-2" });
    expect(ES_UPSELL_PLANS["sanctuary"]).toEqual({ tier: "19", plan: "plan_rLH3jIY1PxtH6", redirect: "/es/upsell-3" });
    expect(ES_UPSELL_PLANS["seals"]).toEqual({ tier: "347", plan: "plan_5DlyCKXlNKXb3", redirect: "/es/members" });

    // EN plans and lookup helpers remain untouched
    expect(WHOP_PLANS["27"]?.plan).toBe("plan_x83Q8LN4Y75xc");
    expect(whopPlanForTier("97")?.plan).toBe("plan_WXcf2OYijLKtU");
    expect(whopPlanForTier("97")?.redirect).toBe("/upsell-2");

    // Webhook tierFromPlan recognizes all 8 single-item ES plans (including Sanctuary 1900 trial)
    expect(tierFromPlan("plan_ASawKu5DG0O3v")).toBe(2700);
    expect(tierFromPlan("plan_Nsny6hEzgdV5r")).toBe(4700);
    expect(tierFromPlan("plan_F9RXkzBx6P6mN")).toBe(7700);
    expect(tierFromPlan("plan_TEk0dPh31H4y2")).toBe(10000);
    expect(tierFromPlan("plan_8sPyYZHIW8lBo")).toBe(9700);
    expect(tierFromPlan("plan_TUvmMhVaVVaEn")).toBe(14700);
    expect(tierFromPlan("plan_rLH3jIY1PxtH6")).toBe(1900);
    expect(tierFromPlan("plan_5DlyCKXlNKXb3")).toBe(34700);
  });

  it("builds metadata with ref, site, tier, lang='es', UTMs, sck and identifiers", () => {
    const meta = buildEsCheckoutMetadata(
      "abundance",
      true,
      false,
      {
        utm_source: "fb",
        utm_medium: "cpc",
        utm_campaign: "es_launch",
        fbclid: "fb_es_1",
        sck: "pf_es_session",
      },
      {
        fbp: "fb.1.123",
        fbc: "fb.1.123.fb_es_1",
        client_ip: "1.2.3.4",
        client_user_agent: "Mozilla/5.0",
      },
    );
    expect(meta["lang"]).toBe("es");
    expect(meta["site"]).toBe("ttp");
    expect(meta["tier"]).toBe("abundance");
    expect(meta["bump_chains_broken"]).toBe("true");
    expect(meta["bump_restored_hearts"]).toBe("false");
    expect(meta["ref"]).toMatch(/^t77__/);
    expect(meta["fbclid"]).toBe("fb_es_1");
    expect(meta["sck"]).toBe("pf_es_session");
    expect(meta["client_ip"]).toBe("1.2.3.4");
    expect(meta["client_user_agent"]).toBe("Mozilla/5.0");
  });

  it("builds /es/upsell return URL and /es/offer back URL preserving attribution", () => {
    const ret = buildEsUpsellReturnUrl("https://timetoprosperity.com", "core", {
      utm_source: "fb",
      sck: "pf_es_1",
    });
    expect(ret).toBe("https://timetoprosperity.com/es/upsell?tier=core&utm_source=fb&sck=pf_es_1");

    const back = buildEsOfferBackUrl("https://timetoprosperity.com", "?tier=core&utm_source=fb", {
      utm_source: "fb",
      sck: "pf_es_1",
    });
    expect(back).toBe("https://timetoprosperity.com/es/offer?utm_source=fb&sck=pf_es_1");
    expect(ES_CHECKOUT_PATHS.checkout).toBe("/es/checkout");
  });

  it("renders EsCheckoutPage in Spanish, keeps bumps unchecked by default, toggles Spanish plans and redirects to /es/upsell", () => {
    window.history.replaceState({}, "", "/es/checkout?tier=core&utm_source=fb&sck=pf_es123");
    const onNavigate = vi.fn();
    const fbq = vi.fn();
    window.fbq = fbq;

    render(<EsCheckoutPage selectedTier="core" loaderData={mockLoaderData} onNavigate={onNavigate} />);

    expect(screen.getByText(/Completa Tu Orden Sagrada/i)).toBeTruthy();
    expect(screen.getByText(/Kit de Familia y Provisión/i)).toBeTruthy();
    expect(screen.getByText(/Cadenas Rotas y Aguas Tranquilas/i)).toBeTruthy();
    expect(screen.getByText(/Corazones Restaurados/i)).toBeTruthy();

    const firstMount = checkoutMounts[checkoutMounts.length - 1];
    expect(firstMount?.items).toEqual([{ plan: "plan_Nsny6hEzgdV5r", quantity: 1 }]);
    expect(firstMount?.returnUrl).toContain("/es/upsell?tier=core");
    expect((firstMount?.metadata as Record<string, string>)?.["lang"]).toBe("es");

    const checkboxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]?.checked).toBe(false);
    expect(checkboxes[1]?.checked).toBe(false);

    fireEvent.click(checkboxes[0]!);
    fireEvent.click(checkboxes[1]!);

    const lastMount = checkoutMounts[checkoutMounts.length - 1];
    expect(lastMount?.items).toEqual([
      { plan: "plan_Nsny6hEzgdV5r", quantity: 1 },
      { plan: "plan_Uz0dKjeKUXUjd", quantity: 1 },
      { plan: "plan_ZKgWiw9ObFcHi", quantity: 1 },
    ]);
    expect(computeEsCheckoutTotal("core", true, true)).toBe(78);
    expect(buildEsCheckoutItems("core", true, true)).toHaveLength(3);

    vi.useFakeTimers();
    lastMount?.onComplete?.({ result: "payment", paymentId: "pay_es_999" });
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "Purchase",
      expect.objectContaining({
        value: 78,
        currency: "USD",
        content_ids: ["plan_Nsny6hEzgdV5r", "plan_Uz0dKjeKUXUjd", "plan_ZKgWiw9ObFcHi"],
      }),
      { eventID: "purchase_pay_es_999" },
    );
    vi.advanceTimersByTime(300);
    expect(onNavigate).toHaveBeenCalledWith(expect.stringContaining("/es/upsell?tier=core"));
    vi.useRealTimers();
  });

  it("creates Whop upsell checkouts for /es/checkout/{97,147,sanctuary,seals} with Spanish plans, tracking metadata and exact redirects", async () => {
    vi.stubEnv("WHOP_API_KEY", "test_whop_key");
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/chk_es_test" }), { status: 200 }),
    );

    const cases = [
      { slug: "97", plan: "plan_8sPyYZHIW8lBo", tier: "97", redirect: "https://timetoprosperity.com/es/upsell-2?sck=pf_es_session" },
      { slug: "147", plan: "plan_TUvmMhVaVVaEn", tier: "147", redirect: "https://timetoprosperity.com/es/upsell-2?sck=pf_es_session" },
      { slug: "sanctuary", plan: "plan_rLH3jIY1PxtH6", tier: "19", redirect: "https://timetoprosperity.com/es/upsell-3?sck=pf_es_session" },
      { slug: "seals", plan: "plan_5DlyCKXlNKXb3", tier: "347", redirect: "https://timetoprosperity.com/es/members?sck=pf_es_session" },
    ];

    for (const c of cases) {
      fetchMock.mockClear();
      const res = await esUpsellCheckoutUrl(
        c.slug,
        `t${c.tier}__fb`,
        { utm_source: "fb", sck: "pf_es_session", fbclid: "fb1" },
        { client_ip: "5.6.7.8", client_user_agent: "UA" },
        fetchMock as unknown as typeof fetch,
      );
      expect(res).toEqual({ url: expect.stringContaining("https://whop.com/checkout/chk_es_test") });
      const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
      expect(body.variant_id).toBe(c.plan);
      expect(body.redirect_url).toBe(c.redirect);
      expect(body.metadata).toMatchObject({
        ref: `t${c.tier}__fb`,
        tier: c.tier,
        lang: "es",
        site: "ttp",
        utm_source: "fb",
        sck: "pf_es_session",
        fbclid: "fb1",
        client_ip: "5.6.7.8",
        client_user_agent: "UA",
      });
    }
  });
});
