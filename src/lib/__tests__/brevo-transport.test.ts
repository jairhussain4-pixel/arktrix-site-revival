import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendBrevoEmail } from "../brevo.server";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { WHOP_PLANS } from "../whop";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("../whop", async (importOriginal) => ({
  ...await importOriginal<typeof import("../whop")>(), verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("../purchase-tracking", async (importOriginal) => ({
  ...await importOriginal<typeof import("../purchase-tracking")>(),
  sendCapiPurchase: vi.fn().mockResolvedValue(undefined), sendUtmifyOrder: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }) },
}));

interface WebhookOptions { server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } } }
const post = (whopRoute as unknown as WebhookOptions).server.handlers.POST;

describe("direct Brevo email transport", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("LOVABLE_API_KEY", "");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it("sends support emails with the provider key, without a Lovable key", async () => {
    await sendBrevoEmail({ to: "buyer@example.test", subject: "Support", html: "Help", replyTo: "reply@example.test" });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("https://api.brevo.com/v3/smtp/email", expect.objectContaining({
      method: "POST", headers: { "Content-Type": "application/json", "api-key": "test-brevo-key" },
    }));
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { replyTo: { email: string }; to: { email: string }[] };
    expect(body.replyTo.email).toBe("reply@example.test");
    expect(body.to).toEqual([{ email: "buyer@example.test" }]);
  });

  it("preserves provider failures and does not retry or fall back", async () => {
    fetchMock.mockResolvedValue(new Response("Unauthorized", { status: 401 }));
    await expect(sendBrevoEmail({ to: "buyer@example.test", subject: "Support", html: "Help" }))
      .rejects.toThrow("Brevo failed [401]: Unauthorized");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  const paymentRequest = () => {
    const plan = WHOP_PLANS["27"];
    if (!plan) throw new Error("Missing Starter plan");
    return new Request("https://timetoprosperity.com/api/public/whop-webhook", { method: "POST", body: JSON.stringify({
      type: "payment.succeeded", data: { id: "pay_test_delivery", variant_id: plan.plan,
        customer_email: "buyer@example.test", presentment_total: { amount: 0.54, currency: "usd" },
        metadata: { utm_source: "FB", utm_campaign: "test_campaign", utm_content: "test_creative" } },
    }) });
  };

  it("delivers a discounted Whop purchase directly and preserves payment idempotency and tracking", async () => {
    expect((await post({ request: paymentRequest() })).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("https://api.brevo.com/v3/smtp/email", expect.objectContaining({
      headers: { "Content-Type": "application/json", "api-key": "test-brevo-key", "Idempotency-Key": "pay_test_delivery" },
    }));
    const { sendCapiPurchase, sendUtmifyOrder } = await import("../purchase-tracking");
    expect(sendCapiPurchase).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ paymentId: "pay_test_delivery", cents: 54, currency: "USD" }));
    expect(sendUtmifyOrder).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ orderId: "pay_test_delivery", cents: 54,
      trackingParameters: expect.objectContaining({ utm_campaign: "test_campaign", utm_content: "test_creative" }) }));
  });

  it("still settles tracking when the email provider rejects delivery", async () => {
    fetchMock.mockResolvedValue(new Response("Rejected", { status: 401 }));
    expect((await post({ request: paymentRequest() })).status).toBe(502);
    const { sendCapiPurchase, sendUtmifyOrder } = await import("../purchase-tracking");
    expect(sendCapiPurchase).toHaveBeenCalledTimes(1);
    expect(sendUtmifyOrder).toHaveBeenCalledTimes(1);
  });

  it("sends no recovery email when a Whop payment fails (external automation owns it)", async () => {
    const plan = WHOP_PLANS["27"];
    if (!plan) throw new Error("Missing Starter plan");
    const res = await post({ request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
      method: "POST",
      body: JSON.stringify({ type: "payment.failed", data: { id: "pay_test_failure", variant_id: plan.plan,
        customer_email: "buyer@example.test", presentment_total: { amount: 0.27, currency: "usd" },
        substatus: "failed", decline_code: "insufficient_funds", metadata: { utm_source: "FB" } } }),
    }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "recovery_disabled_external" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});