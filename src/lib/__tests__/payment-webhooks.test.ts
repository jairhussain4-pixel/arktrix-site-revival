import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (context: { request: Request; params: { tier: string } }) => Promise<Response>;
const routes = vi.hoisted(() => new Map<string, { GET?: Handler; POST?: Handler }>());
const purchaseMark = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: { server: { handlers: { GET?: Handler; POST?: Handler } } }) => {
    routes.set(path, options.server.handlers);
    return options;
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: purchaseMark }) }) }) },
}));
import "@/routes/api/public/whop-webhook";
import "@/routes/api/public/stripe-webhook";
import "@/routes/checkout.$tier";

const fetchMock = vi.fn<typeof fetch>();
const identifiers = { fbp: "fb.1.100.browser", fbc: "fb.1.100.click", client_ip: "203.0.113.10", client_user_agent: "Test browser" };
const buyer = { email: "buyer@example.com", name: "Test Buyer" };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

async function signedRequest(provider: "whop" | "stripe", event: unknown): Promise<Request> {
  const body = JSON.stringify(event);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const message = provider === "whop" ? `msg_test.${timestamp}.${body}` : `${timestamp}.${body}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("test-webhook-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  const headers = provider === "whop" ? {
    "webhook-id": "msg_test", "webhook-timestamp": timestamp,
    "webhook-signature": `v1,${btoa(String.fromCharCode(...signature))}`,
  } : { "stripe-signature": `t=${timestamp},v1=${Array.from(signature, (byte) => byte.toString(16).padStart(2, "0")).join("")}` };
  return new Request(`https://timetoprosperity.com/api/public/${provider}-webhook`, { method: "POST", headers, body });
}

async function invoke(provider: "whop" | "stripe", event: unknown): Promise<Response> {
  const handler = routes.get(`/api/public/${provider}-webhook`)?.POST;
  if (!handler) throw new Error("Missing webhook handler");
  return handler({ request: await signedRequest(provider, event), params: { tier: "47" } });
}

function payment(metadata: Record<string, unknown> = { site: "ttp", ...identifiers }, plan = "plan_2VEemYdJWNT2D") {
  return {
    id: "pay_test", member_id: "mber_test", variant_id: plan, customer_email: buyer.email,
    user: { ...buyer, id: "user_test" }, billing_address: { country: "US", city: " St. Louis, MO " },
    metadata, total: { amount: 47, currency: "usd" },
  };
}

function outbound(host: string): Record<string, unknown> {
  const call = fetchMock.mock.calls.find(([url]) => String(url).includes(host));
  if (!call || typeof call[1]?.body !== "string") throw new Error(`Missing ${host} request`);
  return JSON.parse(call[1].body) as Record<string, unknown>;
}

function metaEvent(): { user_data: Record<string, unknown>; custom_data: Record<string, unknown>; event_name: string; event_id: string } {
  return (outbound("graph.facebook.com")["data"] as {
    user_data: Record<string, unknown>; custom_data: Record<string, unknown>; event_name: string; event_id: string;
  }[])[0] ?? (() => { throw new Error("Missing Meta event"); })();
}

beforeEach(() => {
  for (const key of ["WHOP_WEBHOOK_SECRET", "STRIPE_WEBHOOK_SECRET"]) vi.stubEnv(key, "test-webhook-secret");
  for (const key of ["UTMIFY_API_TOKEN", "META_CAPI_TOKEN", "BREVO_API_KEY", "LOVABLE_API_KEY", "WHOP_API_KEY"]) vi.stubEnv(key, "test-only-key");
  vi.stubEnv("OWN_PAYMENT_LINK_IDS", "");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  purchaseMark.mockClear();
  fetchMock.mockImplementation(async (input) => String(input).includes("/members/")
    ? Response.json(buyer) : Response.json({ OK: true }));
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Whop origin filtering precedes all side effects", () => {
  it.each(["payment.succeeded", "payment.failed", "membership.activated"])("ignores explicit showcase %s", async (type) => {
    const data = type === "membership.activated"
      ? { id: "mem_test", status: "trialing", variant_id: "plan_ByxVjlqPgbj0c", member_id: "mber_test", metadata: { site: "SHOWCASE" } }
      : payment({ site: "SHOWCASE" });
    expect(await (await invoke("whop", { type, data })).json()).toEqual({ status: "ignored_other_site" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(purchaseMark).not.toHaveBeenCalled();
  });
  it.each(["payment.succeeded", "payment.failed", "membership.activated"])("ignores hidden-plan %s", async (type) => {
    const data = type === "membership.activated"
      ? { id: "mem_test", status: "trialing", variant_id: "plan_PDsRnCg5bQAwv", member_id: "mber_test" }
      : payment({}, "plan_RURzXBK9nkxx5");
    const response = await invoke("whop", { type, data });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ignored_other_site" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("ignores BMV metadata on an otherwise valid visible plan", async () => {
    expect(await (await invoke("whop", { type: "payment.succeeded", data: payment({ utm_content: "52603695763357" }) })).json())
      .toEqual({ status: "ignored_other_site" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("accepts an explicit TTP origin on a decoding alias", async () => {
    expect((await invoke("whop", { type: "payment.succeeded", data: payment({ site: "ttp" }, "plan_uFvBhIkRk7MJs") })).status).toBe(200);
    expect(metaEvent().event_name).toBe("Purchase");
    expect(outbound("utmify")["products"]).toEqual([expect.objectContaining({ id: "seed_4700" })]);
  });
  it("retains the legacy ref tier fallback for TTP payments", async () => {
    expect((await invoke("whop", { type: "payment.succeeded", data: payment({ site: "ttp", ref: "t47__FB" }, "plan_unknown") })).status).toBe(200);
    expect(metaEvent().event_name).toBe("Purchase");
  });
});

describe.each(["whop", "stripe"] as const)("%s delivery-independent tracking", (provider) => {
  const event = (email = true) => provider === "whop"
    ? { type: "payment.succeeded", data: { ...payment(), customer_email: email ? buyer.email : null, user: email ? buyer : null } }
    : { type: "checkout.session.completed", data: { object: {
      id: "cs_test", client_reference_id: "t47__FB", payment_status: "paid", amount_total: 4700,
      customer_details: email ? { ...buyer, address: { country: "US", city: " St. Louis, MO " } } : null,
      metadata: identifiers,
    } } };

  it.each(["BREVO_API_KEY", "LOVABLE_API_KEY"])("tracks with missing %s", async (key) => {
    vi.stubEnv(key, "");
    expect((await invoke(provider, event())).status).toBe(200);
    expect(outbound("utmify")["status"]).toBe("paid");
    expect(metaEvent().event_name).toBe("Purchase");
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("brevo"))).toBe(false);
  });
  it.each(["http", "network"])("settles tracking before responding to a Brevo %s error", async (error) => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input).includes("brevo")) {
        if (error === "network") throw new Error("Simulated email network failure");
        return new Response("Simulated email failure", { status: 503 });
      }
      return Response.json({ OK: true });
    });
    expect((await invoke(provider, event())).status).toBe(502);
    expect(outbound("utmify")["status"]).toBe("paid");
    expect(metaEvent().event_name).toBe("Purchase");
  });
  it("keeps browser identifiers unhashed while hashing names and email", async () => {
    await invoke(provider, event());
    expect(metaEvent().user_data).toMatchObject({ fbp: identifiers.fbp, fbc: identifiers.fbc, client_ip_address: identifiers.client_ip, client_user_agent: identifiers.client_user_agent });
    for (const field of ["em", "fn", "ln"]) expect(metaEvent().user_data[field]).toEqual([expect.stringMatching(/^[a-f0-9]{64}$/)]);
  });
  it("adds the Whop plan and product fields without changing value, currency or order ID", async () => {
    await invoke(provider, event());
    expect(metaEvent().custom_data).toEqual({
      value: 47, currency: "USD", order_id: provider === "whop" ? "pay_test" : "cs_test",
      content_ids: ["plan_2VEemYdJWNT2D"], content_type: "product", num_items: 1,
    });
  });
  it("uses the normalized email for external_id when an email exists", async () => {
    await invoke(provider, event());
    expect(metaEvent().user_data["external_id"]).toEqual([hash(buyer.email)]);
  });
  it("hashes a valid billing country and normalized billing city", async () => {
    await invoke(provider, event());
    expect(metaEvent().user_data["country"]).toEqual([hash("us")]);
    expect(metaEvent().user_data["ct"]).toEqual([hash("stlouismo")]);
  });
  it("still attempts CAPI when email is absent", async () => {
    expect((await invoke(provider, event(false))).status).toBe(200);
    expect(metaEvent().user_data["fbp"]).toBe(identifiers.fbp);
    expect(metaEvent().user_data["em"]).toBeUndefined();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("brevo") || String(url).includes("utmify"))).toBe(false);
  });
  it("retains stable tracking IDs across retries", async () => {
    await invoke(provider, event());
    const first = metaEvent().event_id;
    fetchMock.mockClear();
    await invoke(provider, event());
    expect(metaEvent().event_id).toBe(first);
    expect(outbound("utmify")["orderId"]).toBe(provider === "whop" ? "pay_test" : "cs_test");
  });
});

it("sends StartTrial with Meta identifiers even without Brevo", async () => {
  vi.stubEnv("BREVO_API_KEY", "");
  const response = await invoke("whop", { type: "membership.activated", data: {
    id: "mem_test", status: "trialing", variant_id: "plan_ByxVjlqPgbj0c", member_id: "mber_test", metadata: { site: "ttp", ...identifiers },
  } });
  expect(response.status).toBe(200);
  expect(metaEvent().event_name).toBe("StartTrial");
  expect(metaEvent().event_id).toBe("purchase_mem_test");
  expect(metaEvent().custom_data).toMatchObject({ content_ids: ["plan_ByxVjlqPgbj0c"], content_type: "product", num_items: 1 });
  expect(metaEvent().user_data["fbc"]).toBe(identifiers.fbc);
});

describe.each([
  ["member", "mber_CaseSensitive"],
  ["user", "user_CaseSensitive"],
])("Whop external_id fallback without email", (source, id) => {
  it(`hashes the exact ${source} ID`, async () => {
    const data = {
      ...payment(), customer_email: null, member_id: source === "member" ? id : null,
      user: source === "user" ? { id, name: "No Mail" } : { name: "No Mail" },
    };
    expect((await invoke("whop", { type: "payment.succeeded", data })).status).toBe(200);
    expect(metaEvent().user_data["em"]).toBeUndefined();
    expect(metaEvent().user_data["external_id"]).toEqual([hash(id)]);
  });
});

describe("configured checkout metadata", () => {
  it.each([
    ["27", "plan_HIWtazcxiwhUU", "/upsell"], ["47", "plan_2VEemYdJWNT2D", "/upsell"],
    ["77", "plan_r0DFc0QSQBHql", "/upsell"], ["100", "plan_XDab0BYvzQA99", "/upsell"],
    ["97", "plan_VIw0NHmlP3Q0E", "/upsell-2"], ["147", "plan_zcmu8ICyEQSDi", "/upsell-2"],
    ["sanctuary", "plan_ByxVjlqPgbj0c", "/upsell-3"], ["seals", "plan_kndddqCTdRMG8", "/members"],
  ])("creates %s with its unchanged visible plan and TTP metadata", async (tier, plan, redirect) => {
    const handler = routes.get("/checkout/$tier")?.GET;
    if (!handler) throw new Error("Missing checkout handler");
    fetchMock.mockResolvedValue(Response.json({ purchase_url: "https://whop.com/checkout/test?session=example" }));
    const query = new URLSearchParams({ utm_source: "FB", utm_campaign: "Test|120251372354620633", utm_content: "Test|120251372442410633", sck: "example", site: "showcase" });
    const response = await handler({ request: new Request(`https://timetoprosperity.com/checkout/${tier}?${query}`, {
      headers: { cookie: "_fbp=browser; _fbc=click" },
    }), params: { tier } });
    expect(response.status).toBe(200);
    const payload = outbound("checkout_configurations");
    expect(payload["variant_id"]).toBe(plan);
    const metadata = payload["metadata"] as Record<string, unknown>;
    expect(metadata).toMatchObject({ site: "ttp", fbp: "browser", fbc: "click", utm_campaign: query.get("utm_campaign"), sck: "example" });
    expect(metadata["ref"]).toEqual(expect.stringMatching(/^t\d+__/));
    expect(Object.values(metadata).every((value) => typeof value === "string")).toBe(true);
    expect(new URL(String(payload["redirect_url"])).origin).toBe("https://timetoprosperity.com");
    expect(new URL(String(payload["redirect_url"])).pathname).toBe(redirect);
    expect(await response.text()).toContain("utm_campaign=Test%7C120251372354620633");
  });
});

describe("Whop failed-payment recovery", () => {
  function mockPurchaseHistory(payments: Record<string, unknown>[] = [], memberships: Record<string, unknown>[] = []) {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("api.whop.com/api/v1/payments?")) return Response.json({ data: payments });
      if (url.includes("api.whop.com/api/v1/memberships?")) return Response.json({ data: memberships });
      return Response.json({ OK: true });
    });
  }

  it("skips the email when a prior succeeded payment exists for the same plan", async () => {
    mockPurchaseHistory([{ id: "pay_already_paid", created_at: "2026-11-26T00:00:00Z", substatus: "succeeded", status: "succeeded" }]);
    const response = await invoke("whop", { type: "payment.failed", data: payment() });
    expect(await response.json()).toEqual({ status: "recovery_skipped_already_purchased" });
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("brevo"))).toBe(false);
  });

  it.each(["active", "completed", "trialing"])("skips the email for a %s membership on the same plan", async (status) => {
    mockPurchaseHistory([], [{ status, variant_id: "plan_2VEemYdJWNT2D" }]);
    const response = await invoke("whop", { type: "payment.failed", data: payment() });
    expect(await response.json()).toEqual({ status: "recovery_skipped_already_purchased" });
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("brevo"))).toBe(false);
  });

  it("still sends the first failure when there is no successful purchase", async () => {
    mockPurchaseHistory();
    const response = await invoke("whop", { type: "payment.failed", data: payment() });
    expect(await response.json()).toEqual({ status: "recovery_sent" });
    const emailCall = fetchMock.mock.calls.find(([url]) => String(url).includes("brevo"));
    expect(emailCall).toBeDefined();
    expect(new Headers(emailCall?.[1]?.headers).get("Idempotency-Key")).toBe("failed_pay_test");
    const body = outbound("brevo");
    expect(body["subject"]).toBe("A gentle message was waiting for you 🕊️");
    expect(body["htmlContent"]).toContain("Your payment didn't go through");
    expect(body["htmlContent"]).toContain("100 Prayers &amp; Bible Verses");
    expect(body["htmlContent"]).toContain("Receive My Blessing");
    expect(body["htmlContent"]).not.toContain("bank paused");
  });
});

describe("untracked Whop sales", () => {
  it("still sends CAPI and UTMify and logs UNTRACKED_SALE when no UTMs exist", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await invoke("whop", { type: "payment.succeeded", data: { ...payment({}), created_at: "2026-11-26T02:39:00Z" } });
    expect(res.status).toBe(200);
    expect(metaEvent().event_id).toBe("purchase_pay_test");
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("utmify"))).toBe(true);
    expect(err).toHaveBeenCalledWith("UNTRACKED_SALE", expect.objectContaining({ paymentId: "pay_test", site: "ttp" }));
  });

  it("sends CAPI but skips UTMify when the buyer email is missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await invoke("whop", { type: "payment.succeeded", data: { ...payment(), customer_email: null, user: { name: "No Mail" } } });
    expect(metaEvent().event_id).toBe("purchase_pay_test");
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("utmify"))).toBe(false);
  });
});
