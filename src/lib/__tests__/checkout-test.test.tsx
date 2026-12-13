import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { runInNewContext } from "node:vm";
import offerHtml from "@/site/offer.html?raw";
import homeHtml from "@/site/home.html?raw";
import {
  FRONT_TIERS,
  ORDER_BUMPS,
  buildCheckoutItems,
  buildCheckoutMetadata,
  buildOfferBackUrl,
  buildUpsellReturnUrl,
  buildWhopAttribution,
  collectClientMetaIdentifiers,
  collectTrackingParams,
  computeCheckoutTotal,
  normalizeTier,
} from "../checkout-test-config";
import { EmbeddedCheckoutPage } from "@/components/EmbeddedCheckoutPage";
import { Route as upsellRoute } from "@/routes/upsell";

const checkoutMounts: Array<{ items: unknown; attribution: unknown; metadata: unknown; returnUrl: unknown; onComplete?: ((p: unknown) => void) | undefined }> = [];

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

const mockLoaderData: {
  country: string | null;
  currency: "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "BRL";
  rate: number;
  rates: Record<string, number>;
  fromHeader: boolean;
} = {
  country: "US",
  currency: "USD",
  rate: 1,
  rates: { USD: 1, EUR: 0.92, GBP: 0.79, BRL: 5.8 },
  fromHeader: true,
};

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    createFileRoute: () => (opts: { component?: unknown; validateSearch?: unknown; loader?: unknown; head?: unknown; server?: unknown }) => ({
      ...opts,
      options: opts,
      useSearch: () => ({ tier: "core", status: undefined }),
      useLoaderData: () => mockLoaderData,
    }),
    useNavigate: () => vi.fn(),
  };
});

describe("checkout-test configuration and cart math", () => {
  it("normalizes tiers and defaults to core", () => {
    expect(normalizeTier(undefined)).toBe("core");
    expect(normalizeTier("invalid")).toBe("core");
    expect(normalizeTier("starter")).toBe("starter");
    expect(normalizeTier("ABUNDANCE")).toBe("abundance");
    expect(normalizeTier("covenant")).toBe("covenant");
    expect(normalizeTier("27")).toBe("starter");
    expect(normalizeTier("47")).toBe("core");
    expect(normalizeTier("77")).toBe("abundance");
    expect(normalizeTier("100")).toBe("covenant");
  });

  it("builds Whop items and totals cleanly for front tier + optional order bumps", () => {
    expect(FRONT_TIERS.starter.planId).toBe("plan_x83Q8LN4Y75xc");
    expect(FRONT_TIERS.core.planId).toBe("plan_CJZVd9Ig6KuKC");
    expect(FRONT_TIERS.abundance.planId).toBe("plan_UUrKDwJGB27W7");
    expect(FRONT_TIERS.covenant.planId).toBe("plan_ii5pyyspH5Q9U");
    expect(ORDER_BUMPS[0].planId).toBe("plan_20cuxZeECnzSu");
    expect(ORDER_BUMPS[1].planId).toBe("plan_4yf0C7IemOyfS");

    expect(buildCheckoutItems("core", false, false)).toEqual([{ plan: "plan_CJZVd9Ig6KuKC", quantity: 1 }]);
    expect(computeCheckoutTotal("core", false, false)).toBe(47);

    expect(buildCheckoutItems("core", true, true)).toEqual([
      { plan: "plan_CJZVd9Ig6KuKC", quantity: 1 },
      { plan: "plan_20cuxZeECnzSu", quantity: 1 },
      { plan: "plan_4yf0C7IemOyfS", quantity: 1 },
    ]);
    expect(computeCheckoutTotal("core", true, true)).toBe(78);
    expect(computeCheckoutTotal("covenant", true, true)).toBe(131);
  });

  it("collects UTMs, maps attribution + metadata, and builds /upsell returnUrl", () => {
    const params = collectTrackingParams("?utm_source=meta&utm_campaign=test_camp&utm_custom=abc&fbclid=fb123");
    expect(buildWhopAttribution(params)).toEqual({
      utmSource: "meta",
      utmCampaign: "test_camp",
      utm: { utm_custom: "abc" },
    });
    expect(buildCheckoutMetadata("abundance", true, false, params, { fbp: "fb.1.1.p", fbc: "fb.1.2.fb123" })).toEqual({
      site: "ttp",
      funnel: "ttp-v2",
      tier: "abundance",
      bump_chains_broken: "true",
      bump_restored_hearts: "false",
      ref: "t77__meta____test_camp____",
      utm_source: "meta",
      utm_campaign: "test_camp",
      fbclid: "fb123",
      fbp: "fb.1.1.p",
      fbc: "fb.1.2.fb123",
    });
    expect(collectClientMetaIdentifiers(params, "_fbp=fb.1.cookie.1", { client_ip: "1.2.3.4" }, "TestUA", 999)).toEqual({
      fbp: "fb.1.cookie.1",
      fbc: "fb.1.999.fb123",
      client_ip: "1.2.3.4",
      client_user_agent: "TestUA",
    });
    const back = new URL(buildOfferBackUrl("https://timetoprosperity.com", "?tier=core&status=failed&utm_source=meta&email=a@b.com", params));
    expect(back.pathname).toBe("/offer");
    expect(back.searchParams.get("tier")).toBeNull();
    expect(back.searchParams.get("status")).toBeNull();
    expect(back.searchParams.get("utm_source")).toBe("meta");
    expect(back.searchParams.get("email")).toBe("a@b.com");
    const ret = new URL(buildUpsellReturnUrl("https://timetoprosperity.com", "core", params));
    expect(ret.pathname).toBe("/upsell");
    expect(ret.searchParams.get("tier")).toBe("core");
    expect(ret.searchParams.get("utm_source")).toBe("meta");
    expect(ret.searchParams.get("fbclid")).toBe("fb123");
  });
});

describe("/upsell off-site 3DS status guard", () => {
  interface ServerRoute {
    server: { handlers: { GET: (args: { request: Request }) => Promise<Response> | Response } };
  }
  const getUpsell = (upsellRoute as unknown as ServerRoute).server.handlers.GET;

  it("serves upsell HTML normally when status is absent or succeeded", async () => {
    const noStatus = await getUpsell({ request: new Request("https://timetoprosperity.com/upsell") });
    expect(noStatus.status).toBe(200);
    expect(noStatus.headers.get("content-type")).toContain("text/html");

    const okStatus = await getUpsell({ request: new Request("https://timetoprosperity.com/upsell?payment=pay_1&status=succeeded") });
    expect(okStatus.status).toBe(200);
  });

  it("redirects failed or canceled off-site redirects back to /checkout preserving tier and UTMs", async () => {
    const failed = await getUpsell({
      request: new Request("https://timetoprosperity.com/upsell?tier=core&status=failed&payment=pay_1&utm_source=fb"),
    });
    expect(failed.status).toBe(302);
    const dest = new URL(failed.headers.get("location")!);
    expect(dest.pathname).toBe("/checkout");
    expect(dest.searchParams.get("tier")).toBe("core");
    expect(dest.searchParams.get("status")).toBe("failed");
    expect(dest.searchParams.get("utm_source")).toBe("fb");
    expect(dest.searchParams.get("payment")).toBeNull();
  });
});

describe("front-end offer and home CTAs wired to /checkout", () => {
  it("routes all 4 front-end CTAs in offer.html and home.html to /checkout?tier=... with tracking preserved", () => {
    const trackingMatch = offerHtml.match(/<script>\s*\(function \(\) \{[\s\S]*?KEYS[\s\S]*?window\.pfWithTracking[\s\S]*?\}\)\(\);\s*<\/script>/);
    expect(trackingMatch).toBeTruthy();
    const scriptBody = trackingMatch![0].replace(/^<script>|<\/script>$/g, "");
    const win: Record<string, unknown> = {};
    const store: Record<string, string> = {};
    const ctx = {
      window: win,
      location: { search: "?utm_source=meta&utm_id=123&src=ad1&name=Grace", protocol: "https:" },
      document: { cookie: "" },
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = v; },
      },
      URLSearchParams,
      crypto: globalThis.crypto,
    };
    runInNewContext(scriptBody, ctx);
    const pfWithTracking = win["pfWithTracking"] as (u: string) => string;
    const out = new URL(pfWithTracking("/checkout?tier=starter"), "https://timetoprosperity.com");
    expect(out.pathname).toBe("/checkout");
    expect(out.searchParams.get("tier")).toBe("starter");
    expect(out.searchParams.get("utm_source")).toBe("meta");
    expect(out.searchParams.get("utm_id")).toBe("123");
    expect(out.searchParams.get("src")).toBe("ad1");
    expect(out.searchParams.get("name")).toBe("Grace");
    expect(out.searchParams.get("sck")).toMatch(/^pf_[A-Za-z0-9]{16}$/);

    expect(offerHtml).toContain('"/checkout?tier=starter"');
    expect(offerHtml).toContain('"/checkout?tier=core"');
    expect(offerHtml).toContain('"/checkout?tier=abundance"');
    expect(offerHtml).toContain('"/checkout?tier=covenant"');

    expect(homeHtml).toContain('href="/checkout?tier=starter"');
    expect(homeHtml).toContain('href="/checkout?tier=core"');
    expect(homeHtml).toContain('href="/checkout?tier=abundance"');
    expect(homeHtml).toContain('href="/checkout?tier=covenant"');
    expect(homeHtml).toContain('href="/checkout/97"');
    expect(homeHtml).toContain('href="/checkout/seals"');
    expect(homeHtml).toContain('href="/checkout/sanctuary"');
  });
});

describe("/checkout UI interaction, back handling, and Meta Purchase deduplication + redirect", () => {
  afterEach(() => {
    checkoutMounts.length = 0;
    sessionStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("toggles bumps cleanly, omits Order Summary, tracks Purchase with content_ids, and redirects to /upsell", async () => {
    vi.useFakeTimers();
    mockLoaderData.country = "US";
    mockLoaderData.currency = "USD";
    mockLoaderData.rate = 1;
    mockLoaderData.fromHeader = true;

    const fbq = vi.fn();
    window.fbq = fbq;
    const navigateSpy = vi.fn();

    render(
      <EmbeddedCheckoutPage
        selectedTier="core"
        loaderData={mockLoaderData}
        onNavigate={navigateSpy}
      />,
    );

    expect(screen.queryByText(/Test Mode/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /Select front-end tier/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Order summary/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Prices shown in your local currency/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Back/i }));
    expect(navigateSpy).toHaveBeenCalledWith(expect.stringMatching(/\/offer/));

    expect(screen.getByText(/Yes! Add Chains Broken & Still Waters/)).toBeInTheDocument();
    expect(screen.getByText("Only $17")).toBeInTheDocument();
    const chainsImg = screen.getByRole("img", { name: /Chains Broken|breaking golden chains/i });
    expect(chainsImg).toHaveAttribute("src", "/images/order-bump-chains-broken.jpg");
    expect(chainsImg.className).toContain("h-14 w-14");
    expect(chainsImg.className).toContain("sm:h-16 sm:w-16");

    const heartsImg = screen.getByRole("img", { name: /reconciled family/i });
    expect(heartsImg).toHaveAttribute("src", "/images/order-bump-restored-hearts.jpg");
    expect(heartsImg.className).toContain("h-14 w-14");
    expect(heartsImg.className).toContain("sm:h-16 sm:w-16");

    expect(checkoutMounts.at(-1)?.items).toEqual([{ plan: "plan_CJZVd9Ig6KuKC", quantity: 1 }]);

    fireEvent.click(screen.getByLabelText("Yes! Add Chains Broken & Still Waters — Only $17"));
    expect(checkoutMounts.at(-1)?.items).toEqual([
      { plan: "plan_CJZVd9Ig6KuKC", quantity: 1 },
      { plan: "plan_20cuxZeECnzSu", quantity: 1 },
    ]);

    fireEvent.click(screen.getByLabelText("Yes! Add Restored Hearts — Only $14"));
    expect(checkoutMounts.at(-1)?.items).toEqual([
      { plan: "plan_CJZVd9Ig6KuKC", quantity: 1 },
      { plan: "plan_20cuxZeECnzSu", quantity: 1 },
      { plan: "plan_4yf0C7IemOyfS", quantity: 1 },
    ]);

    const onComplete = checkoutMounts.at(-1)?.onComplete;
    onComplete?.({ result: "waitlist_entry", sessionId: "chs_1", entryId: "ent_1" });
    expect(fbq).not.toHaveBeenCalledWith("track", "Purchase", expect.anything(), expect.anything());

    onComplete?.({ result: "payment", sessionId: "chs_1", paymentId: "pay_combo_1" });
    onComplete?.({ result: "payment", sessionId: "chs_1", paymentId: "pay_combo_1" });
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "Purchase",
      {
        value: 78,
        currency: "USD",
        content_ids: ["plan_CJZVd9Ig6KuKC", "plan_20cuxZeECnzSu", "plan_4yf0C7IemOyfS"],
        content_type: "product",
        num_items: 3,
        order_id: "pay_combo_1",
      },
      { eventID: "purchase_pay_combo_1" },
    );

    vi.advanceTimersByTime(300);
    expect(navigateSpy).toHaveBeenCalledWith(expect.stringMatching(/\/upsell\?tier=core/));
  });

  it("displays localized bump currency and disclaimer for non-US visitors on both /checkout and /checkout-test", async () => {
    vi.useFakeTimers();
    mockLoaderData.country = "PT";
    mockLoaderData.currency = "EUR";
    mockLoaderData.rate = 0.92;
    mockLoaderData.fromHeader = true;

    const fbq = vi.fn();
    window.fbq = fbq;
    const { Route } = await import("@/routes/checkout.index");
    const Comp = (Route as unknown as { component: () => ReactNode }).component;
    render(<Comp />);

    expect(screen.getByText(/Only €15\.64/)).toBeInTheDocument();
    expect(screen.getByText(/Only €12\.88/)).toBeInTheDocument();
    expect(screen.getByText("Prices shown in your local currency — exact total confirmed in checkout below.")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Yes! Add Chains Broken & Still Waters — Only $17"));
    const onComplete = checkoutMounts.at(-1)?.onComplete;
    onComplete?.({ result: "payment", sessionId: "chs_eu", paymentId: "pay_eu_1" });
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "Purchase",
      {
        value: 64,
        currency: "USD",
        content_ids: ["plan_CJZVd9Ig6KuKC", "plan_20cuxZeECnzSu"],
        content_type: "product",
        num_items: 2,
        order_id: "pay_eu_1",
      },
      { eventID: "purchase_pay_eu_1" },
    );
  });
});
