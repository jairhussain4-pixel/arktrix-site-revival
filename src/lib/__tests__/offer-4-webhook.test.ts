import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { SITE_URL, EBOOKS } from "../stripe-delivery";
import {
  OFFER4_BUMP_PLANS,
  OFFER4_FRONT_PLANS,
  OFFER4_UPSELL_PLANS,
  OFFER4_VIP_PLANS,
} from "../whop";
import { orderBumpFiles } from "../order-bump-delivery";
import { vipEmailForTier } from "../vip-delivery";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("../whop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../whop")>()),
  verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }),
  },
}));

interface WebhookOptions {
  server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
}
const postWebhook = (whopRoute as unknown as WebhookOptions).server.handlers.POST;

describe("offer 4 webhook delivery", () => {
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

  const send = (type: string, data: Record<string, unknown>) =>
    postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({ type, data }),
      }),
    });

  it("delivers the front e-book plus offer 4 order-bump files", async () => {
    const res = await send("payment.succeeded", {
      id: "pay_offer4_combo",
      variant_id: OFFER4_FRONT_PLANS["47"],
      line_items: [
        { variant_id: OFFER4_BUMP_PLANS.chains_broken },
        { variant_id: OFFER4_FRONT_PLANS["47"] },
        { plan_id: OFFER4_BUMP_PLANS.restored_hearts },
      ],
      customer_email: "buyer@example.test",
      presentment_total: { amount: 78, currency: "usd" },
      metadata: {
        site: "ttp",
        offer: "4",
        bump_chains_broken: "true",
        bump_restored_hearts: "true",
        utm_source: "FB",
      },
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    const payload = JSON.parse(String(brevo?.[1]?.body)) as { htmlContent: string };
    expect(payload.htmlContent).toContain("/downloads/Seed_of_Faith_100_Prayers_7c806620bf71.pdf");
    expect(payload.htmlContent).toContain(`${SITE_URL}/offer-4/members`);
    expect(payload.htmlContent).not.toContain(`${SITE_URL}/members"`);
    for (const file of [...orderBumpFiles("chains_broken"), ...orderBumpFiles("restored_hearts")]) {
      expect(payload.htmlContent).toContain(new URL(file.url, SITE_URL).href);
    }
    const utm = JSON.parse(
      String(
        fetchMock.mock.calls.find(([url]) => String(url).includes("utmify.com.br"))?.[1]?.body,
      ),
    ) as {
      products: Array<{ planId: string | null }>;
    };
    expect(utm.products.map((p) => p.planId)).toEqual([
      OFFER4_FRONT_PLANS["47"],
      OFFER4_BUMP_PLANS.chains_broken,
      OFFER4_BUMP_PLANS.restored_hearts,
    ]);
  });

  it.each([
    ["97", 97],
    ["147", 47],
    ["347", 47],
  ] as const)("delivers offer 4 upsell %s with the same ebook as offer 1", async (tier, charge) => {
    const plan = OFFER4_UPSELL_PLANS[tier];
    const ebook = EBOOKS[Number(tier) * 100];
    if (!plan || !ebook) throw new Error(`Missing offer 4 upsell ${tier}`);
    const res = await send("payment.succeeded", {
      id: `pay_offer4_${tier}`,
      variant_id: plan,
      customer_email: "buyer@example.test",
      presentment_total: { amount: charge, currency: "usd" },
      metadata: { site: "ttp", offer: "4", utm_source: "FB" },
    });
    expect(res.status).toBe(200);
    const email = JSON.parse(
      String(
        fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"))?.[1]?.body,
      ),
    ) as { htmlContent: string };
    expect(email.htmlContent).toContain(SITE_URL + ebook.file);
    expect(email.htmlContent).toContain(`${SITE_URL}/offer-4/members`);
  });

  it("welcomes an offer 4 Sanctuary trial and stays silent on the paid renewal", async () => {
    const plan = OFFER4_UPSELL_PLANS["19"];
    if (!plan) throw new Error("Missing offer 4 Sanctuary plan");
    fetchMock.mockImplementation(
      async (url) =>
        new Response(
          JSON.stringify(
            String(url).includes("/members/") ? { email: "buyer@example.test", name: "Buyer" } : {},
          ),
          { status: 201 },
        ),
    );
    const trial = await send("membership.activated", {
      id: "mem_offer4",
      status: "trialing",
      variant_id: plan,
      member_id: "mber_test123",
      metadata: { site: "ttp", offer: "4", utm_source: "FB" },
    });
    expect(trial.status).toBe(200);
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com")),
    ).toHaveLength(1);
    const welcome = JSON.parse(
      String(fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"))?.[1]?.body),
    ) as { htmlContent: string };
    expect(welcome.htmlContent).toContain(`${SITE_URL}/offer-4/members`);
    expect(welcome.htmlContent).not.toContain(`${SITE_URL}/members"`);
    const trialCapi = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes("graph.facebook.com"),
    );
    expect(JSON.parse(String(trialCapi[0]?.[1]?.body))).toMatchObject({
      data: [{ event_name: "StartTrial" }],
    });
    fetchMock.mockClear();
    const renewal = await send("payment.succeeded", {
      id: "pay_offer4_renewal",
      variant_id: plan,
      customer_email: "buyer@example.test",
      presentment_total: { amount: 19, currency: "usd" },
      metadata: { site: "ttp", offer: "4", utm_source: "FB" },
    });
    expect(renewal.status).toBe(200);
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com")),
    ).toHaveLength(0);
  });

  it.each([
    ["1147", OFFER4_VIP_PLANS["1147"], 114700],
    ["1197", OFFER4_VIP_PLANS["1197"], 119700],
    ["1297", OFFER4_VIP_PLANS["1297"], 129700],
  ] as const)("sends the VIP email for offer 4 plan %s", async (_tier, plan, cents) => {
    if (!plan) throw new Error("Missing offer 4 VIP plan");
    const res = await send("payment.succeeded", {
      id: `pay_offer4_vip_${cents}`,
      variant_id: plan,
      customer_email: "buyer@example.test",
      presentment_total: {
        amount: cents === 114700 ? 147 : cents === 119700 ? 197 : 297,
        currency: "usd",
      },
      metadata: { site: "ttp", offer: "4", utm_source: "FB" },
    });
    expect(res.status).toBe(200);
    const email = JSON.parse(
      String(
        fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"))?.[1]?.body,
      ),
    ) as { htmlContent: string; tags: string[] };
    expect(email.tags).toEqual(["vip-blessing-delivery"]);
    expect(email.htmlContent).toBe(vipEmailForTier(cents, null, SITE_URL, "/offer-4/members")?.html);
    expect(email.htmlContent).toContain(`${SITE_URL}/offer-4/members`);
    expect(vipEmailForTier(cents, null, SITE_URL)?.html).toContain(`${SITE_URL}/members`);
  });
});
