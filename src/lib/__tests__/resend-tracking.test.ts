import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (context: { request: Request }) => Promise<Response>;
const routes = vi.hoisted(() => new Map<string, { POST?: Handler }>());
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: { server: { handlers: { POST?: Handler } } }) => {
    routes.set(path, options.server.handlers);
    return options;
  },
}));
import "@/routes/api/admin/resend-tracking";

const fetchMock = vi.fn<typeof fetch>();
const SECRET = "unit-test-only-secret";

function whopPayment(metadata: Record<string, unknown>, plan = "plan_2VEemYdJWNT2D") {
  return { id: "pay_abc123", created_at: "2026-11-26T02:39:00Z", variant_id: plan, customer_email: "buyer@example.com",
    user: { email: "buyer@example.com", name: "Test Buyer" }, metadata, total: { amount: 47, currency: "usd" } };
}

function setWhop(payment: unknown) {
  fetchMock.mockImplementation(async (url) => {
    if (String(url).includes("api.whop.com")) return Response.json(payment);
    return new Response("{}", { status: 200 });
  });
}

async function call(body: unknown, token: string | null = SECRET): Promise<Response> {
  const handler = routes.get("/api/admin/resend-tracking")?.POST;
  if (!handler) throw new Error("missing handler");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return handler({ request: new Request("https://timetoprosperity.com/api/admin/resend-tracking", { method: "POST", headers, body: JSON.stringify(body) }) });
}

const hosts = () => fetchMock.mock.calls.map(([u]) => String(u));

beforeEach(() => {
  vi.stubEnv("TRACKING_RESEND_SECRET", SECRET);
  for (const k of ["UTMIFY_API_TOKEN", "META_CAPI_TOKEN", "WHOP_API_KEY"]) vi.stubEnv(k, "test-only-key");
  vi.stubGlobal("fetch", fetchMock);
  setWhop(whopPayment({ site: "ttp", utm_campaign: "Bidcap Jesus dia 25|120251372354620633" }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); fetchMock.mockReset(); });

describe("resend-tracking", () => {
  it("rejects missing or wrong tokens with 401 and sends nothing", async () => {
    expect((await call({ paymentId: "pay_abc123" }, null)).status).toBe(401);
    expect((await call({ paymentId: "pay_abc123" }, "wrong")).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts the env secret via X-Tracking-Resend-Key and sends CAPI with purchase_<id>", async () => {
    const handler = routes.get("/api/admin/resend-tracking")!.POST!;
    const res = await handler({ request: new Request("https://x/api/admin/resend-tracking", {
      method: "POST", headers: { "X-Tracking-Resend-Key": SECRET }, body: JSON.stringify({ paymentId: "pay_abc123" }) }) });
    expect(res.status).toBe(200);
    const json = await res.json() as Record<string, unknown>;
    expect(json).toMatchObject({ ok: true, site: "ttp", pixel: "1407757031166700", event_id: "purchase_pay_abc123" });
    const capi = fetchMock.mock.calls.find(([u]) => String(u).includes("graph.facebook.com/v21.0/1407757031166700"));
    const ev = JSON.parse(String(capi?.[1]?.body)) as { data: { event_id: string; event_time: number }[]; partner_agent: string };
    expect(ev.data[0]?.event_id).toBe("purchase_pay_abc123");
    expect(ev.data[0]?.event_time).toBe(Math.floor(Date.parse("2026-11-26T02:39:00Z") / 1000));
    expect(ev.partner_agent).toBe("lovable");
    const utm = fetchMock.mock.calls.find(([u]) => String(u).includes("utmify"));
    expect(JSON.parse(String(utm?.[1]?.body))).toMatchObject({ orderId: "pay_abc123", createdAt: "2026-11-26 02:39:00" });
    expect(hosts().some((h) => h.includes("brevo"))).toBe(false);
    expect(JSON.stringify(json)).not.toContain("test-only-key");
  });

  it.each([
    ["showcase site", whopPayment({ site: "showcase" })],
    ["(B) plan", whopPayment({}, "plan_RURzXBK9nkxx5")],
    ["BMV campaign id", whopPayment({ utm_campaign: "x|52603695095357" })],
  ])("returns 409 wrong_site for %s without contacting UTMify or Meta", async (_l, payment) => {
    setWhop(payment);
    const res = await call({ paymentId: "pay_abc123" });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, error: "wrong_site" });
    expect(hosts().some((h) => h.includes("utmify") || h.includes("graph.facebook.com"))).toBe(false);
  });

  it("honours skipCapi and skipUtmify", async () => {
    await call({ paymentId: "pay_abc123", skipCapi: true });
    expect(hosts().some((h) => h.includes("graph.facebook.com"))).toBe(false);
    expect(hosts().some((h) => h.includes("utmify"))).toBe(true);
    fetchMock.mockClear();
    await call({ paymentId: "pay_abc123", skipUtmify: true });
    expect(hosts().some((h) => h.includes("utmify"))).toBe(false);
    expect(hosts().some((h) => h.includes("graph.facebook.com"))).toBe(true);
  });

  it("reports a missing destination token as 503 without leaking secrets", async () => {
    vi.stubEnv("META_CAPI_TOKEN", "");
    const json = await (await call({ paymentId: "pay_abc123" })).json() as { capi: { status: number } };
    expect(json.capi.status).toBe(503);
  });
});
