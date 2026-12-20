import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { SITE_URL, EBOOKS, deliveryEmailHtml } from "../stripe-delivery";
import { WHOP_PLANS, OFFER2_UPSELL_PLANS } from "../whop";
import { orderBumpFiles } from "../order-bump-delivery";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("../whop", async (importOriginal) => ({
  ...await importOriginal<typeof import("../whop")>(),
  verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }) },
}));

interface WebhookOptions {
  server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
}
const postWebhook = (whopRoute as unknown as WebhookOptions).server.handlers.POST;

describe("multi-item Whop webhook fulfillment & tracking", () => {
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

  it.each([["97", 97], ["147", 47], ["347", 47]] as const)(
    "delivers offer 2 upsell %s identically and sends one Purchase per payment",
    async (tier, charge) => {
      const plan = OFFER2_UPSELL_PLANS[tier];
      const ebook = EBOOKS[Number(tier) * 100];
      if (!plan || !ebook) throw new Error(`Missing offer 2 upsell ${tier}`);
      const res = await postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST", body: JSON.stringify({ type: "payment.succeeded", data: {
          id: `pay_offer2_${tier}`, variant_id: plan, customer_email: "buyer@example.test",
          presentment_total: { amount: charge, currency: "usd" },
          metadata: { site: "ttp", offer: "2", utm_source: "FB" },
        } }),
      }) });
      expect(res.status).toBe(200);
      const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
      expect(brevo).toHaveLength(1);
      const email = JSON.parse(String(brevo[0]?.[1]?.body)) as { htmlContent: string };
      expect(email.htmlContent).toContain(SITE_URL + ebook.file);
      const capi = fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"));
      expect(capi).toHaveLength(1);
      const meta = JSON.parse(String(capi[0]?.[1]?.body)) as { data: { event_name: string; event_id: string; custom_data: { content_ids: string[]; value: number } }[] };
      expect(meta.data[0]).toMatchObject({ event_name: "Purchase", event_id: `purchase_pay_offer2_${tier}`, custom_data: { content_ids: [plan], value: charge } });
      const utm = fetchMock.mock.calls.filter(([url]) => String(url).includes("utmify.com.br"));
      expect(utm).toHaveLength(1);
      expect(JSON.parse(String(utm[0]?.[1]?.body))).toMatchObject({ orderId: `pay_offer2_${tier}`, commission: { totalPriceInCents: charge * 100 } });
    },
  );

  it.each(["offer1", "offer2"] as const)("keeps %s Sanctuary trial welcome separate from its paid renewal", async (offer) => {
    const plan = offer === "offer2" ? OFFER2_UPSELL_PLANS["19"] : WHOP_PLANS["19"]?.plan;
    if (!plan) throw new Error("Missing Sanctuary plan");
    fetchMock.mockImplementation(async (url) => new Response(JSON.stringify(
      String(url).includes("/members/") ? { email: "buyer@example.test", name: "Buyer" } : {},
    ), { status: 201 }));
    const send = (type: string, data: Record<string, unknown>) => postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST", body: JSON.stringify({ type, data }),
    }) });
    const trial = await send("membership.activated", {
      id: `mem_${offer}`, status: "trialing", variant_id: plan, member_id: "mber_test123",
      metadata: { site: "ttp", offer: offer === "offer2" ? "2" : "1", utm_source: "FB" },
    });
    expect(trial.status).toBe(200);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(1);
    const trialCapi = fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"));
    expect(trialCapi).toHaveLength(1);
    expect(JSON.parse(String(trialCapi[0]?.[1]?.body))).toMatchObject({ data: [{ event_name: "StartTrial", event_id: `purchase_mem_${offer}` }] });
    fetchMock.mockClear();
    const renewal = await send("payment.succeeded", {
      id: `pay_renewal_${offer}`, variant_id: plan, customer_email: "buyer@example.test",
      presentment_total: { amount: 19, currency: "usd" }, metadata: { site: "ttp", utm_source: "FB" },
    });
    expect(renewal.status).toBe(200);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(0);
    const renewalCapi = fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"));
    expect(renewalCapi).toHaveLength(1);
    expect(JSON.parse(String(renewalCapi[0]?.[1]?.body))).toMatchObject({ data: [{ event_name: "Purchase", event_id: `purchase_pay_renewal_${offer}` }] });
  });

  it("delivers front e-book + bonus vault links and sends multi-item CAPI/UTMify payloads", async () => {
    const req = new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST",
      body: JSON.stringify({
        type: "payment.succeeded",
        data: {
          id: "pay_combo_999",
          variant_id: "plan_CJZVd9Ig6KuKC",
          line_items: [
            { variant_id: "plan_20cuxZeECnzSu" },
            { variant_id: "plan_CJZVd9Ig6KuKC" },
            { plan_id: "plan_4yf0C7IemOyfS" },
          ],
          customer_email: "buyer@example.test",
          presentment_total: { amount: 78, currency: "usd" },
          metadata: {
            funnel: "ttp-v2",
            tier: "core",
            bump_chains_broken: "true",
            bump_restored_hearts: "true",
            utm_source: "FB",
            utm_campaign: "TestCamp",
          },
        },
      }),
    });

    const res = await postWebhook({ request: req });
    expect(res.status).toBe(200);

    const utmCall = fetchMock.mock.calls.find(([url]) => String(url).includes("utmify.com.br"));
    expect(utmCall).toBeDefined();
    const utmPayload = JSON.parse(String(utmCall?.[1]?.body)) as {
      products: Array<{ id: string; name: string; planId: string | null; priceInCents: number }>;
      commission: { totalPriceInCents: number };
    };
    expect(utmPayload.commission.totalPriceInCents).toBe(7800);
    expect(utmPayload.products).toEqual([
      { id: "seed_4700", name: "Seed of Faith — 100 Prayers & Bible Verses", planId: "plan_CJZVd9Ig6KuKC", planName: null, quantity: 1, priceInCents: 4700 },
      { id: "bump_chains_broken", name: "Chains Broken & Still Waters", planId: "plan_20cuxZeECnzSu", planName: null, quantity: 1, priceInCents: 1700 },
      { id: "bump_restored_hearts", name: "Restored Hearts", planId: "plan_4yf0C7IemOyfS", planName: null, quantity: 1, priceInCents: 1400 },
    ]);

    const capiCall = fetchMock.mock.calls.find(([url]) => String(url).includes("graph.facebook.com"));
    expect(capiCall).toBeDefined();
    const capiPayload = JSON.parse(String(capiCall?.[1]?.body)) as {
      data: Array<{ event_id: string; custom_data: { value: number; num_items: number; content_ids: string[] } }>;
    };
    expect(capiPayload.data[0]?.event_id).toBe("purchase_pay_combo_999");
    expect(capiPayload.data[0]?.custom_data.value).toBe(78);
    expect(capiPayload.data[0]?.custom_data.num_items).toBe(3);
    expect(capiPayload.data[0]?.custom_data.content_ids).toEqual([
      "plan_CJZVd9Ig6KuKC",
      "plan_20cuxZeECnzSu",
      "plan_4yf0C7IemOyfS",
    ]);

    const brevoCall = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    expect(brevoCall).toBeDefined();
    const brevoPayload = JSON.parse(String(brevoCall?.[1]?.body)) as { htmlContent: string };
    expect(brevoPayload.htmlContent).toContain("Seed of Faith — 100 Prayers");
    expect(brevoPayload.htmlContent).toContain("Chains Broken &amp; Still Waters");
    expect(brevoPayload.htmlContent).toContain("Restored Hearts");
    expect(brevoPayload.htmlContent).not.toContain("https://whop.com/joined/jarik-co/");
    for (const file of [...orderBumpFiles("chains_broken"), ...orderBumpFiles("restored_hearts")]) {
      expect(brevoPayload.htmlContent).toContain(new URL(file.url, SITE_URL).href);
    }
  });

  it("keeps single-item production email untouched when no order bumps are present", async () => {
    const req = new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST",
      body: JSON.stringify({
        type: "payment.succeeded",
        data: {
          id: "pay_single_1",
          variant_id: "plan_CJZVd9Ig6KuKC",
          customer_email: "buyer@example.test",
          presentment_total: { amount: 47, currency: "usd" },
          metadata: { utm_source: "FB" },
        },
      }),
    });
    const res = await postWebhook({ request: req });
    expect(res.status).toBe(200);
    const brevoCall = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    const brevoPayload = JSON.parse(String(brevoCall?.[1]?.body)) as { htmlContent: string };
    expect(brevoPayload.htmlContent).not.toContain("https://whop.com/joined/jarik-co/");
    expect(brevoPayload.htmlContent).not.toContain("Included Order Bump Bonuses");
    expect(brevoPayload.htmlContent).toBe(deliveryEmailHtml(null, "Seed of Faith — 100 Prayers & Bible Verses", SITE_URL + "/downloads/Seed_of_Faith_100_Prayers_7c806620bf71.pdf"));
  });

  it.each([
    { id: "chains_broken", planId: "plan_20cuxZeECnzSu", other: "restored_hearts", count: 6, currency: "eur", amount: 59.14 },
    { id: "restored_hearts", planId: "plan_4yf0C7IemOyfS", other: "chains_broken", count: 5, currency: "aud", amount: 95.72 },
  ])("delivers only $id files with converted currency and fees", async ({ id, planId, other, count, currency, amount }) => {
    const res = await postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST",
      body: JSON.stringify({ type: "payment.succeeded", data: {
        id: `pay_${id}`, variant_id: "plan_CJZVd9Ig6KuKC",
        line_items: [{ variant_id: "plan_CJZVd9Ig6KuKC" }, { variant_id: planId }],
        customer_email: "buyer@example.test", presentment_total: { amount, currency },
        metadata: { site: "ttp", utm_source: "FB" },
      } }),
    }) });
    expect(res.status).toBe(200);
    const brevoCall = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    const payload = JSON.parse(String(brevoCall?.[1]?.body)) as { htmlContent: string };
    expect(orderBumpFiles(id)).toHaveLength(count);
    for (const file of orderBumpFiles(id)) expect(payload.htmlContent).toContain(new URL(file.url, SITE_URL).href);
    for (const file of orderBumpFiles(other)) expect(payload.htmlContent).not.toContain(file.url);
    expect(payload.htmlContent).toContain("/downloads/Seed_of_Faith_100_Prayers_7c806620bf71.pdf");
  });

  it("preserves both selected packages through signed checkout metadata when item details are absent", async () => {
    const res = await postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST", body: JSON.stringify({ type: "payment.succeeded", data: {
        id: "pay_metadata_combo", variant_id: "plan_CJZVd9Ig6KuKC", customer_email: "buyer@example.test",
        presentment_total: { amount: 2.13, currency: "gbp" },
        metadata: { site: "ttp", bump_chains_broken: "true", bump_restored_hearts: "true", utm_source: "FB" },
      } }),
    }) });
    expect(res.status).toBe(200);
    const call = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    const payload = JSON.parse(String(call?.[1]?.body)) as { htmlContent: string };
    for (const file of [...orderBumpFiles("chains_broken"), ...orderBumpFiles("restored_hearts")]) {
      expect(payload.htmlContent).toContain(new URL(file.url, SITE_URL).href);
    }
  });

  it.each([27, 47, 77, 100].flatMap((tier) => [
    { tier, chains: false, hearts: false },
    { tier, chains: true, hearts: false },
    { tier, chains: false, hearts: true },
    { tier, chains: true, hearts: true },
  ]))("preserves $tier principal and only selected files (chains=$chains, hearts=$hearts)", async ({ tier, chains, hearts }) => {
    const plan = WHOP_PLANS[String(tier)];
    const ebook = EBOOKS[tier * 100];
    if (!plan || !ebook) throw new Error(`Missing front product ${tier}`);
    const res = await postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST", body: JSON.stringify({ type: "payment.succeeded", data: {
        id: `pay_front_${tier}_${chains}_${hearts}`, variant_id: plan.plan,
        customer_email: "buyer@example.test", presentment_total: { amount: 1.25, currency: "eur" },
        metadata: { site: "ttp", utm_source: "FB", bump_chains_broken: String(chains), bump_restored_hearts: String(hearts) },
      } }),
    }) });
    expect(res.status).toBe(200);
    const call = fetchMock.mock.calls.find(([url]) => String(url).includes("api.brevo.com"));
    expect(call).toBeDefined();
    const payload = JSON.parse(String(call?.[1]?.body)) as { htmlContent: string };
    expect(payload.htmlContent).toContain(SITE_URL + ebook.file);
    for (const [id, selected] of [["chains_broken", chains], ["restored_hearts", hearts]] as const) {
      for (const file of orderBumpFiles(id)) {
        expect(payload.htmlContent.includes(new URL(file.url, SITE_URL).href)).toBe(selected);
      }
    }
    expect(payload.htmlContent).not.toContain("https://whop.com/joined/jarik-co/");
  });
});
