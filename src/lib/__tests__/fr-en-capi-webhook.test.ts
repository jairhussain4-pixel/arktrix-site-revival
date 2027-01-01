import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { WHOP_PLANS } from "../whop";
import { PROSPERER_BUMP_PLANS, PROSPERER_FRONT_PLANS } from "../prosperer/config";
import { PROSPER_EN_FRONT_PLANS } from "../prosper-en/config";
import {
  sendCapiPurchaseReliable,
  TTP_PIXEL_ID,
} from "../purchase-tracking";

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

const graphCalls = (fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes("graph.facebook.com"));

const utmCalls = (fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes("utmify.com.br"));

function paymentRequest(data: Record<string, unknown>) {
  return new Request("https://timetoprosperity.com/api/public/whop-webhook", {
    method: "POST",
    body: JSON.stringify({ type: "payment.succeeded", data }),
  });
}

function capiPayload(call: readonly unknown[] | undefined) {
  const init = call?.[1] as RequestInit | undefined;
  return JSON.parse(String(init?.body)) as {
    data: Array<{ event_id: string; event_name: string; custom_data: { num_items: number; content_ids: string[] } }>;
  };
}

describe("FR/EN Meta CAPI Purchase reliability", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    fetchMock.mockImplementation(async () => new Response("{}", { status: 201 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("waits for a Graph call slower than 1.5s on a French /prosperer payment", async () => {
    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes("graph.facebook.com")) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return new Response("{}", { status: 200 });
      }
      return new Response("{}", { status: 201 });
    });
    const started = Date.now();
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_fr_slow_capi",
        variant_id: PROSPERER_FRONT_PLANS.racines.planId,
        customer_email: "buyer@example.test",
        presentment_total: { amount: 0.58, currency: "eur" },
        metadata: { site: "ttp", funnel: "prosperer", utm_source: "FB" },
      }),
    });
    expect(res.status).toBe(200);
    expect(Date.now() - started).toBeGreaterThanOrEqual(1900);
    const capi = graphCalls(fetchMock);
    expect(capi).toHaveLength(1);
    expect(String(capi[0]?.[0])).toContain(`/${TTP_PIXEL_ID}/events`);
    expect(capiPayload(capi[0]).data[0]?.event_id).toBe("purchase_pay_fr_slow_capi");
    const utm = JSON.parse(String(utmCalls(fetchMock)[0]?.[1]?.body)) as { products: Array<{ id: string }> };
    expect(utm.products[0]?.id).toBe(PROSPERER_FRONT_PLANS.racines.productId);
  });

  it("retries a French 5xx once with the same event_id and counts selected bumps", async () => {
    let graphAttempts = 0;
    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes("graph.facebook.com")) {
        graphAttempts += 1;
        if (graphAttempts === 1) return new Response("upstream", { status: 503 });
        return new Response("{}", { status: 200 });
      }
      return new Response("{}", { status: 201 });
    });
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_fr_retry",
        variant_id: PROSPERER_FRONT_PLANS.racines.planId,
        line_items: [
          { variant_id: PROSPERER_FRONT_PLANS.racines.planId },
          { variant_id: PROSPERER_BUMP_PLANS.chains_broken.planId },
        ],
        customer_email: "buyer@example.test",
        presentment_total: { amount: 46, currency: "eur" },
        metadata: { site: "ttp", funnel: "prosperer", utm_source: "FB" },
      }),
    });
    expect(res.status).toBe(200);
    const capi = graphCalls(fetchMock);
    expect(capi).toHaveLength(2);
    const first = capiPayload(capi[0]);
    const second = capiPayload(capi[1]);
    expect(first.data[0]?.event_id).toBe("purchase_pay_fr_retry");
    expect(second.data[0]?.event_id).toBe("purchase_pay_fr_retry");
    expect(first.data[0]?.custom_data.num_items).toBe(2);
    expect(first.data[0]?.custom_data.content_ids).toEqual([
      PROSPERER_FRONT_PLANS.racines.planId,
      PROSPERER_BUMP_PLANS.chains_broken.planId,
    ]);
  });

  it("logs the payment id when both French CAPI attempts fail and still returns 200 after email", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes("graph.facebook.com")) return new Response("upstream", { status: 500 });
      return new Response("{}", { status: 201 });
    });
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_fr_capi_fail",
        variant_id: PROSPERER_FRONT_PLANS.racines.planId,
        customer_email: "buyer@example.test",
        presentment_total: { amount: 29, currency: "eur" },
        metadata: { site: "ttp", funnel: "prosperer", utm_source: "FB" },
      }),
    });
    expect(res.status).toBe(200);
    expect(graphCalls(fetchMock)).toHaveLength(2);
    expect(errSpy).toHaveBeenCalledWith(
      "Meta CAPI Purchase failed after retry",
      expect.objectContaining({ paymentId: "pay_fr_capi_fail" }),
    );
  });

  it("does not retry a French 4xx CAPI response", async () => {
    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes("graph.facebook.com")) return new Response("bad token", { status: 400 });
      return new Response("{}", { status: 201 });
    });
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_fr_capi_400",
        variant_id: PROSPERER_FRONT_PLANS.racines.planId,
        customer_email: "buyer@example.test",
        presentment_total: { amount: 29, currency: "eur" },
        metadata: { site: "ttp", funnel: "prosperer", utm_source: "FB" },
      }),
    });
    expect(res.status).toBe(200);
    expect(graphCalls(fetchMock)).toHaveLength(1);
  });

  it("uses the English product id and waits for CAPI on /prosper-en", async () => {
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_en_capi",
        variant_id: PROSPER_EN_FRONT_PLANS.roots.planId,
        customer_email: "buyer@example.test",
        presentment_total: { amount: 47, currency: "usd" },
        metadata: { site: "ttp", funnel: "prosper-en", utm_source: "FB" },
      }),
    });
    expect(res.status).toBe(200);
    expect(graphCalls(fetchMock)).toHaveLength(1);
    expect(capiPayload(graphCalls(fetchMock)[0]).data[0]?.event_id).toBe("purchase_pay_en_capi");
    const utm = JSON.parse(String(utmCalls(fetchMock)[0]?.[1]?.body)) as { products: Array<{ id: string }> };
    expect(utm.products[0]?.id).toBe(PROSPER_EN_FRONT_PLANS.roots.productId);
  });

  it("keeps the 1.5s auxiliary timeout for offer 1 and does not retry CAPI", async () => {
    const plan = WHOP_PLANS["47"];
    if (!plan) throw new Error("Missing offer 1 plan");
    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes("graph.facebook.com")) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return new Response("{}", { status: 200 });
      }
      return new Response("{}", { status: 201 });
    });
    const started = Date.now();
    const res = await postWebhook({
      request: paymentRequest({
        id: "pay_offer1_slow_capi",
        variant_id: plan.plan,
        customer_email: "buyer@example.test",
        presentment_total: { amount: 47, currency: "usd" },
        metadata: { site: "ttp", utm_source: "FB" },
      }),
    });
    const elapsed = Date.now() - started;
    expect(res.status).toBe(200);
    expect(elapsed).toBeGreaterThanOrEqual(1400);
    expect(elapsed).toBeLessThan(1900);
    expect(graphCalls(fetchMock)).toHaveLength(1);
    const utm = JSON.parse(String(utmCalls(fetchMock)[0]?.[1]?.body)) as { products: Array<{ id: string }> };
    expect(utm.products[0]?.id).toBe("seed_4700");
  });
});

describe("sendCapiPurchaseReliable", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const input = {
    token: "t", paymentId: "pay_reliable", eventName: "Purchase" as const, eventTime: 0,
    email: "a@b.c", name: null, metadata: null, cents: 2900, currency: "EUR",
    planId: PROSPERER_FRONT_PLANS.racines.planId, memberId: null, billingCountry: null, billingCity: null,
  };

  it("retries a timed-out Graph call with the same event_id", async () => {
    const f = vi.fn<typeof fetch>().mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => {
        reject(Object.assign(new Error("The operation was aborted"), { name: "TimeoutError" }));
      });
    }));
    vi.stubGlobal("fetch", f);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await sendCapiPurchaseReliable(input, { timeoutMs: 30, retryPauseMs: 10 });
    expect(id).toBe("");
    expect(f).toHaveBeenCalledTimes(2);
    const first = JSON.parse(String(f.mock.calls[0]?.[1]?.body)) as { data: Array<{ event_id: string }> };
    const second = JSON.parse(String(f.mock.calls[1]?.[1]?.body)) as { data: Array<{ event_id: string }> };
    expect(first.data[0]?.event_id).toBe("purchase_pay_reliable");
    expect(second.data[0]?.event_id).toBe("purchase_pay_reliable");
    expect(errSpy).toHaveBeenCalledWith(
      "Meta CAPI Purchase failed after retry",
      expect.objectContaining({ paymentId: "pay_reliable" }),
    );
  });
});
