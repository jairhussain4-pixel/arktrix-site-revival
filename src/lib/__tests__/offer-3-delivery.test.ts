import activationPlan from "@/assets/offer-3-ebooks/Plano-Ativacao-Sagrada-90-Dias-PT.pdf.asset.json";
import sacredSeals from "@/assets/offer-3-ebooks/Os-7-Selos-Sagrados-PT.pdf.asset.json";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { EBOOKS, SITE_URL } from "../stripe-delivery";
import { OFFER3_EBOOKS, OFFER3_EMAIL_TAG, offer3Delivery } from "../offer-3-delivery";
import { OFFER3_UPSELLS, buildOffer3CheckoutItems, buildOffer3CheckoutMetadata, buildOffer3ReturnUrl } from "../offer-3";
import { offer3UpsellCheckoutUrl } from "../offer-3-checkout";
import { OFFER2_FRONT_PLANS, OFFER2_UPSELL_PLANS, OFFER3_FRONT_PLANS, OFFER3_UPSELL_PLANS, VIP_WHOP_PLANS, WHOP_PLANS, isOffer3Plan, tierFromPlan } from "../whop";
import { ORDER_BUMPS } from "../checkout-test-config";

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
const send = (type: string, data: Record<string, unknown>) => postWebhook({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", { method: "POST", body: JSON.stringify({ type, data }) }) });

const otherOfferPlans = [
  ...Object.values(WHOP_PLANS).map((p) => p.plan), ...Object.values(VIP_WHOP_PLANS).map((p) => p.plan),
  ...Object.values(OFFER2_FRONT_PLANS), ...Object.values(OFFER2_UPSELL_PLANS), ...ORDER_BUMPS.map((b) => b.planId),
];
const offer3Plans = [...Object.values(OFFER3_FRONT_PLANS), ...Object.values(OFFER3_UPSELL_PLANS)];
const ptFiles = [...Object.values(OFFER3_EBOOKS).map((e) => e.url), activationPlan.url, sacredSeals.url];

// Regra do dono: os PDFs portugueses são estritamente da oferta de Portugal; a compra segue
// front → /upsell-pt → /upsell2-pt → /upsell3-pt → aplicação.
describe("offer 3 (Portugal) plans and route", () => {
  it("has eight euro plans of its own, shared with no other offer", () => {
    expect(new Set(offer3Plans).size).toBe(8);
    for (const plan of offer3Plans) expect(otherOfferPlans).not.toContain(plan);
    for (const plan of offer3Plans) expect(isOffer3Plan(plan)).toBe(true);
    for (const plan of otherOfferPlans) expect(isOffer3Plan(plan)).toBe(false);
  });

  it("sells one euro plan per front tier, without the dollar add-ons", () => {
    expect(buildOffer3CheckoutItems("starter")).toEqual([{ plan: OFFER3_FRONT_PLANS["27"], quantity: 1 }]);
    expect(buildOffer3CheckoutItems("core")).toEqual([{ plan: OFFER3_FRONT_PLANS["47"], quantity: 1 }]);
    expect(buildOffer3CheckoutItems("abundance")).toEqual([{ plan: OFFER3_FRONT_PLANS["77"], quantity: 1 }]);
    expect(buildOffer3CheckoutItems("covenant")).toEqual([{ plan: OFFER3_FRONT_PLANS["100"], quantity: 1 }]);
    expect(buildOffer3CheckoutMetadata("core", { utm_source: "FB" })).toMatchObject({ site: "ttp", offer: "3", utm_source: "FB", bump_chains_broken: "false", bump_restored_hearts: "false" });
  });

  it("sends the buyer front → /upsell-pt → /upsell2-pt → /upsell3-pt → members", () => {
    const back = new URL(buildOffer3ReturnUrl("https://timetoprosperity.com", "starter", { utm_source: "FB", sck: "pf_abc123" }));
    expect(back.pathname).toBe("/upsell-pt");
    expect(back.searchParams.get("utm_source")).toBe("FB");
    expect(OFFER3_UPSELLS["97"]?.redirect).toBe("/upsell2-pt");
    expect(OFFER3_UPSELLS["147"]?.redirect).toBe("/upsell2-pt");
    expect(OFFER3_UPSELLS["sanctuary"]?.redirect).toBe("/upsell3-pt");
    expect(OFFER3_UPSELLS["seals"]?.redirect).toBe("/members-pt");
  });

  it.each([["97", "/upsell2-pt"], ["147", "/upsell2-pt"], ["sanctuary", "/upsell3-pt"], ["seals", "/members-pt"]] as const)(
    "opens upsell %s on its own euro plan and returns to %s",
    async (slug, next) => {
      vi.stubEnv("WHOP_API_KEY", "test-whop-key");
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_test" }), { status: 200 }));
      const result = await offer3UpsellCheckoutUrl(slug, "t__", { sck: "pf_abc123", utm_source: "FB" }, {}, fetchImpl, 0);
      expect(result).toMatchObject({ url: expect.stringContaining("https://whop.com/checkout/ch_test") });
      const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body)) as { variant_id: string; redirect_url: string; metadata: Record<string, string> };
      expect(body.variant_id).toBe(OFFER3_UPSELL_PLANS[OFFER3_UPSELLS[slug]?.tier ?? ""]);
      expect(body.redirect_url).toBe(`https://timetoprosperity.com${next}?sck=pf_abc123`);
      expect(body.metadata).toMatchObject({ site: "ttp", offer: "3", utm_source: "FB" });
      vi.unstubAllEnvs();
    },
  );

  it("refuses slugs that are not offer 3 upsells", async () => {
    expect(await offer3UpsellCheckoutUrl("27", "t", {}, {}, vi.fn<typeof fetch>(), 0)).toBeNull();
  });
});

describe("offer 3 (Portugal) delivery", () => {
  it.each([2700, 4700, 7700, 10000, 9700, 14700, 1900, 34700])(
    "links tier %s Portuguese delivery only to /members-pt",
    (tier) => {
      const delivery = offer3Delivery(tier, "Maria");
      expect(delivery).not.toBeNull();
      expect(delivery?.html).toContain(`href="${SITE_URL}/members-pt"`);
      expect(delivery?.html).not.toContain(`href="${SITE_URL}/members"`);
    },
  );

  const fetchMock = vi.fn<typeof fetch>();
  const brevoCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com")).map(([, init]) => JSON.parse(String(init?.body)) as { subject: string; htmlContent: string; tags: string[] });

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WHOP_API_KEY", "test-whop-key");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    fetchMock.mockImplementation(async (url) => new Response(JSON.stringify(String(url).includes("/members/") ? { email: "buyer@example.test", name: "Maria" } : {}), { status: 201 }));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it.each([["27", "50 Orações"], ["47", "100 Orações"], ["77", "150 Orações"], ["100", "200 Orações"]] as const)(
    "sends the Portuguese %s € e-book in a Portuguese email, tracked once in euros",
    async (tier, prayers) => {
      const plan = OFFER3_FRONT_PLANS[tier];
      const ebook = OFFER3_EBOOKS[Number(tier) * 100];
      if (!plan || !ebook) throw new Error(`Missing offer 3 tier ${tier}`);
      const res = await send("payment.succeeded", {
        id: `pay_offer3_${tier}`, variant_id: plan, customer_email: "buyer@example.test", user: { name: "Maria Silva" },
        presentment_total: { amount: Number(tier), currency: "eur" }, metadata: { site: "ttp", offer: "3", utm_source: "FB" },
      });
      expect(res.status).toBe(200);
      const emails = brevoCalls();
      expect(emails).toHaveLength(1);
      expect(emails[0]?.tags).toEqual([OFFER3_EMAIL_TAG]);
      expect(emails[0]?.subject).toContain(prayers);
      expect(emails[0]?.htmlContent).toContain(SITE_URL + ebook.url);
      expect(emails[0]?.htmlContent).toContain("Olá Maria,");
      expect(emails[0]?.htmlContent).toContain("Descarregar o meu e-book");
      expect(emails[0]?.htmlContent).not.toMatch(/Seed_of_Faith|Thank you|Download your e-book/);
      const capi = fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"));
      expect(capi).toHaveLength(1);
      expect(JSON.parse(String(capi[0]?.[1]?.body))).toMatchObject({ data: [{ event_name: "Purchase", event_id: `purchase_pay_offer3_${tier}`, custom_data: { value: Number(tier), currency: "EUR" } }] });
      const utm = fetchMock.mock.calls.filter(([url]) => String(url).includes("utmify.com.br"));
      expect(utm).toHaveLength(1);
      expect(JSON.parse(String(utm[0]?.[1]?.body))).toMatchObject({ orderId: `pay_offer3_${tier}`, commission: { totalPriceInCents: Number(tier) * 100, currency: "EUR" } });
    },
  );

  it.each([["offer 1", WHOP_PLANS["27"]?.plan], ["offer 2", OFFER2_FRONT_PLANS["27"]]] as const)("never sends a Portuguese file or email to %s buyers", async (_offer, plan) => {
    const res = await send("payment.succeeded", {
      id: "pay_english_27", variant_id: plan, customer_email: "buyer@example.test",
      presentment_total: { amount: 27, currency: "eur" }, metadata: { site: "ttp", utm_source: "FB" },
    });
    expect(res.status).toBe(200);
    const emails = brevoCalls();
    expect(emails).toHaveLength(1);
    expect(emails[0]?.tags).toEqual(["ebook-delivery"]);
    expect(emails[0]?.htmlContent).toContain(SITE_URL + (EBOOKS[2700]?.file ?? "missing"));
    for (const file of ptFiles) expect(emails[0]?.htmlContent).not.toContain(file);
    expect(emails[0]?.htmlContent).not.toMatch(/Olá|Descarregar/);
  });

  it.each([["97", "Plano de Ativação"], ["147", "Plano de Ativação"], ["347", "7 Selos"]] as const)("emails Portuguese upsell %s buyers in Portuguese", async (tier, words) => {
    const res = await send("payment.succeeded", {
      id: `pay_offer3_up_${tier}`, variant_id: OFFER3_UPSELL_PLANS[tier], customer_email: "buyer@example.test",
      presentment_total: { amount: tier === "97" ? 97 : 47, currency: "eur" }, metadata: { site: "ttp", offer: "3" },
    });
    expect(res.status).toBe(200);
    const emails = brevoCalls();
    expect(emails).toHaveLength(1);
    expect(emails[0]?.tags).toEqual([OFFER3_EMAIL_TAG]);
    expect(emails[0]?.subject).toContain(words);
    expect(emails[0]?.htmlContent).toContain(SITE_URL + (tier === "347" ? sacredSeals.url : activationPlan.url));
    expect(emails[0]?.htmlContent).not.toContain(EBOOKS[Number(tier) * 100]?.file ?? "missing");
  });

  it.each([
    ...(["97", "147", "347"] as const).map((tier) => ["offer 1", tier, WHOP_PLANS[tier]?.plan] as const),
    ...(["97", "147", "347"] as const).map((tier) => ["offer 2", tier, OFFER2_UPSELL_PLANS[tier]] as const),
  ])("keeps %s upsell %s delivery in English even when charged in euros", async (_offer, tier, plan) => {
    const res = await send("payment.succeeded", {
      id: `pay_english_upsell_${tier}`, variant_id: plan, customer_email: "buyer@example.test",
      presentment_total: { amount: tier === "97" ? 97 : 47, currency: "eur" }, metadata: { site: "ttp" },
    });
    expect(res.status).toBe(200);
    const emails = brevoCalls();
    expect(emails).toHaveLength(1);
    expect(emails[0]?.htmlContent).toContain(SITE_URL + (EBOOKS[Number(tier) * 100]?.file ?? "missing"));
    for (const file of ptFiles) expect(emails[0]?.htmlContent).not.toContain(file);
    expect(emails[0]?.tags).not.toContain(OFFER3_EMAIL_TAG);
    expect(emails[0]?.htmlContent).not.toContain(`${SITE_URL}/members-pt`);
  });

  it("welcomes a Portuguese Sanctuary trial once, in Portuguese, and stays silent on the paid renewal", async () => {
    const plan = OFFER3_UPSELL_PLANS["19"];
    const trial = await send("membership.activated", { id: "mem_offer3", status: "trialing", variant_id: plan, member_id: "mber_test123", metadata: { site: "ttp", offer: "3" } });
    expect(trial.status).toBe(200);
    const emails = brevoCalls();
    expect(emails).toHaveLength(1);
    expect(emails[0]?.subject).toBe("Bem-vindo ao seu Santuário Diário ☀️");
    expect(emails[0]?.htmlContent).toContain("19 €/mês");
    fetchMock.mockClear();
    const renewal = await send("payment.succeeded", { id: "pay_offer3_renewal", variant_id: plan, customer_email: "buyer@example.test", presentment_total: { amount: 19, currency: "eur" }, metadata: { site: "ttp", offer: "3" } });
    expect(renewal.status).toBe(200);
    expect(brevoCalls()).toHaveLength(0);
  });

  it("maps every offer 3 plan to a delivery and nothing else to a Portuguese one", () => {
    for (const plan of offer3Plans) expect(offer3Delivery(tierFromPlan(plan) ?? -1, null)).not.toBeNull();
    for (const tier of Object.keys(VIP_WHOP_PLANS)) expect(offer3Delivery(Number(tier) * 100, null)).toBeNull();
  });
});
