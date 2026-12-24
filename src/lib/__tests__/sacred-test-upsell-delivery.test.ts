import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { EBOOKS, SITE_URL } from "@/lib/stripe-delivery";
import { SACRED_TEST_UPSELL_PLANS, WHOP_PLANS, VIP_WHOP_PLANS, isSacredTestUpsellPlan, tierFromPlan } from "@/lib/whop";
import { sacredUpsellCheckoutUrl, sacredUpsellPlanForSlug } from "@/routes/sacred-test.checkout.$seed";
import { SACRED_UPSELL_CHECKOUTS } from "@/lib/sacred-test-upsell-checkout";
import { VIP_PACKAGES } from "@/lib/vip-delivery";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/whop", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/whop")>(),
  verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }) },
}));

interface WebhookOptions {
  server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
}
const postWebhook = (whopRoute as unknown as WebhookOptions).server.handlers.POST;

describe("Sacred Test (/sacred-test) upsell & VIP Blessing Whop delivery", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WHOP_API_KEY", "test-whop-key");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("maps all 7 Sacred Test upsell/VIP plans in SACRED_TEST_UPSELL_PLANS and tierFromPlan", () => {
    const expected: Record<string, number> = {
      plan_Ey1qBgFXZnVIF: 9700,
      plan_ezmQ3LvJwtxpj: 14700,
      plan_7joUxTbjpFkKq: 1900,
      plan_jKEVWsWCjYzJC: 34700,
      plan_gsIkqNBHUWq8R: 114700,
      plan_EzIRg1jp6AgrY: 119700,
      plan_dnD4qEQ1FbluL: 129700,
    };
    expect(SACRED_TEST_UPSELL_PLANS).toEqual(expected);
    for (const [planId, cents] of Object.entries(expected)) {
      expect(isSacredTestUpsellPlan(planId)).toBe(true);
      expect(tierFromPlan(planId)).toBe(cents);
    }
    expect(isSacredTestUpsellPlan(WHOP_PLANS["97"]!.plan)).toBe(false);
    expect(isSacredTestUpsellPlan(VIP_WHOP_PLANS["1147"]!.plan)).toBe(false);
    expect(isSacredTestUpsellPlan(null)).toBe(false);
  });

  it.each([
    { planId: "plan_Ey1qBgFXZnVIF", tier: 9700, charge: 97, label: "Upsell 1 $97" },
    { planId: "plan_ezmQ3LvJwtxpj", tier: 14700, charge: 47, label: "Downsell Upsell 1 $47" },
    { planId: "plan_jKEVWsWCjYzJC", tier: 34700, charge: 47, label: "Upsell 3 $47 (7 Holy Seals)" },
  ])("delivers $label ($planId) with Offer 1 files and /sacred-test/members/ links", async ({ planId, tier, charge }) => {
    const ebook = EBOOKS[tier]!;
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: `pay_sacred_up_${planId}`,
            variant_id: planId,
            customer_email: "sacred-buyer@example.test",
            user: { name: "Maria Silva" },
            presentment_total: { amount: charge, currency: "usd" },
            metadata: { site: "ttp", utm_source: "FB" },
          },
        }),
      }),
    });

    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const payload = JSON.parse(String(brevo[0]![1]!.body)) as { htmlContent: string; tags: string[]; attachment?: unknown[] };
    expect(payload.htmlContent).toContain(SITE_URL + ebook.file);
    expect(payload.htmlContent).toContain(`${SITE_URL}/sacred-test/members/`);
    expect(payload.htmlContent).not.toMatch(new RegExp(`${SITE_URL.replace(/\./g, "\\.")}/members(?!/|")|${SITE_URL.replace(/\./g, "\\.")}/members"`));
    expect(payload.attachment).toBeUndefined();
  });

  it.each([
    { planId: "plan_gsIkqNBHUWq8R", tier: 114700, charge: 147 },
    { planId: "plan_EzIRg1jp6AgrY", tier: 119700, charge: 197 },
    { planId: "plan_dnD4qEQ1FbluL", tier: 129700, charge: 297 },
  ])("delivers VIP Blessing $charge ($planId) with VIP files and /sacred-test/members/ link", async ({ planId, tier, charge }) => {
    const pkg = VIP_PACKAGES[tier]!;
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: `pay_sacred_vip_${charge}`,
            variant_id: planId,
            customer_email: "vip-sacred@example.test",
            user: { name: "Sarah Connor" },
            presentment_total: { amount: charge, currency: "usd" },
            metadata: { site: "ttp", utm_source: "FB" },
          },
        }),
      }),
    });

    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const payload = JSON.parse(String(brevo[0]![1]!.body)) as { subject: string; htmlContent: string; tags: string[] };
    expect(payload.subject).toBe(pkg.subject);
    expect(payload.tags).toEqual(["vip-blessing-delivery"]);
    expect(payload.htmlContent).toContain(`${SITE_URL}${pkg.coverPath}`);
    expect(payload.htmlContent).toContain(`${SITE_URL}/sacred-test/members/`);
    expect(payload.htmlContent).not.toContain(`"${SITE_URL}/members"`);
  });

  it("welcomes Daily Sanctuary (plan_7joUxTbjpFkKq) once on trial start with /sacred-test/members/ and skips paid renewal email", async () => {
    fetchMock.mockImplementation(async (url) => new Response(JSON.stringify(
      String(url).includes("/members/") ? { email: "sanctuary@example.test", name: "Hannah" } : {},
    ), { status: 201 }));

    const send = (type: string, data: Record<string, unknown>) => postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({ type, data }),
      }),
    });

    const trial = await send("membership.activated", {
      id: "mem_sacred_sanctuary",
      status: "trialing",
      variant_id: "plan_7joUxTbjpFkKq",
      member_id: "mber_sacred123",
      metadata: { site: "ttp", utm_source: "FB" },
    });
    expect(trial.status).toBe(200);
    const brevoTrial = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevoTrial).toHaveLength(1);
    const trialBody = JSON.parse(String(brevoTrial[0]![1]!.body)) as { htmlContent: string; tags: string[] };
    expect(trialBody.tags).toEqual(["sanctuary-welcome"]);
    expect(trialBody.htmlContent).toContain(`${SITE_URL}/sacred-test/members/`);
    expect(trialBody.htmlContent).not.toContain(`"${SITE_URL}/members"`);

    fetchMock.mockClear();

    const renewal = await send("payment.succeeded", {
      id: "pay_sacred_sanctuary_renewal",
      variant_id: "plan_7joUxTbjpFkKq",
      customer_email: "sanctuary@example.test",
      presentment_total: { amount: 19, currency: "usd" },
      metadata: { site: "ttp", utm_source: "FB" },
    });
    expect(renewal.status).toBe(200);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(0);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"))).toHaveLength(1);
  });

  it("keeps Offer 1 upsell & VIP Blessing emails pointing to /members unchanged", async () => {
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_offer1_up97",
            variant_id: WHOP_PLANS["97"]!.plan,
            customer_email: "offer1@example.test",
            presentment_total: { amount: 97, currency: "usd" },
            metadata: { site: "ttp", utm_source: "FB" },
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const body = JSON.parse(String(brevo[0]![1]!.body)) as { htmlContent: string };
    expect(body.htmlContent).toContain(`"${SITE_URL}/members"`);
    expect(body.htmlContent).not.toContain("/sacred-test/members/");
  });

  it("delivers Brevo email even when UTMify and Meta CAPI auxiliary calls fail or reject", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes("utmify.com.br") || target.includes("graph.facebook.com")) {
        return new Response("upstream timeout", { status: 504 });
      }
      return new Response("{}", { status: 201 });
    });

    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_aux_fail",
            variant_id: "plan_Ey1qBgFXZnVIF",
            customer_email: "aux-fail@example.test",
            presentment_total: { amount: 97, currency: "usd" },
            metadata: { site: "ttp", utm_source: "FB" },
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(1);
    expect(errSpy).toHaveBeenCalled();
  });

  it("creates tracked Whop sessions for Sacred Test upsell/VIP slugs and falls back to fixed links on failure", async () => {
    expect(sacredUpsellPlanForSlug("97")).toBe("plan_Ey1qBgFXZnVIF");
    expect(sacredUpsellPlanForSlug("147")).toBe("plan_ezmQ3LvJwtxpj");
    expect(sacredUpsellPlanForSlug("sanctuary")).toBe("plan_7joUxTbjpFkKq");
    expect(sacredUpsellPlanForSlug("seals")).toBe("plan_jKEVWsWCjYzJC");
    expect(sacredUpsellPlanForSlug("vip-147")).toBe("plan_gsIkqNBHUWq8R");
    expect(sacredUpsellPlanForSlug("vip-197")).toBe("plan_EzIRg1jp6AgrY");
    expect(sacredUpsellPlanForSlug("vip-297")).toBe("plan_dnD4qEQ1FbluL");

    vi.stubEnv("WHOP_API_KEY", "test-whop-key");
    const okFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_dynamic_upsell/" }), { status: 200 }),
    );
    const tracked = await sacredUpsellCheckoutUrl("vip-197", { utm_source: "FB" }, { fbp: "fb.1.123" }, "Maria", okFetch);
    expect(tracked.tracked).toBe(true);
    expect(tracked.url).toContain("https://whop.com/checkout/ch_dynamic_upsell/");
    const reqBody = JSON.parse(String(okFetch.mock.calls[0]?.[1]?.body)) as {
      variant_id: string;
      redirect_url: string;
      metadata: Record<string, string>;
    };
    expect(reqBody.variant_id).toBe("plan_EzIRg1jp6AgrY");
    expect(reqBody.redirect_url).toBe("https://timetoprosperity.com/sacred-test/members/");
    expect(reqBody.metadata).toMatchObject({ utm_source: "FB", fbp: "fb.1.123", first_name: "Maria", slug: "vip-197", funnel: "sacred-test", site: "ttp" });

    vi.stubEnv("WHOP_API_KEY", "");
    const fallback = await sacredUpsellCheckoutUrl("sanctuary", { utm_source: "FB" }, {}, "Maria");
    expect(fallback.tracked).toBe(false);
    expect(fallback.url).toContain(SACRED_UPSELL_CHECKOUTS["sanctuary"]);
  });
});
