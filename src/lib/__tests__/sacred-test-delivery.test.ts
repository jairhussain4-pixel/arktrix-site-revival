import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { Route as leadRoute } from "@/routes/api/public/sacred-test-lead";
import { SACRED_BLUEPRINT_URL, SACRED_BONUSES, SACRED_SEED_GUIDES } from "@/lib/sacred-test-delivery";
import { clearSacredLeadMemoryForTests, findSacredTestLeadName, sacredLeadKey } from "@/lib/sacred-test-lead-store";
import * as pdfGen from "@/lib/sacred-test-script-pdf";

const mockLeadRows = new Map<string, Record<string, unknown>>();
const mockUpsertSpy = vi.fn();

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/whop", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/whop")>(),
  verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table === "member_progress") {
        return {
          upsert: async (row: { email: string; data: Record<string, unknown> }) => {
            mockUpsertSpy(row);
            mockLeadRows.set(row.email, row.data);
            return { error: null };
          },
          select: () => ({
            eq: (_col: string, val: string) => ({
              maybeSingle: async () => ({
                data: mockLeadRows.has(val) ? { data: mockLeadRows.get(val) } : null,
                error: null,
              }),
            }),
          }),
        };
      }
      return { update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) };
    },
  },
}));

interface WebhookOptions {
  server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
}
const postWebhook = (whopRoute as unknown as WebhookOptions).server.handlers.POST;
const postSacredLead = (leadRoute as unknown as WebhookOptions).server.handlers.POST;

const SACRED_PLANS = [
  { planId: "plan_cHNhwLBNdWVlQ", productId: "prod_Or9MrpETezyd9", seed: "27" as const, price: 27, name: "Maria" },
  { planId: "plan_eqgEjPzsJ5l2y", productId: "prod_c6zC8t04F4A17", seed: "47" as const, price: 47, name: "Sarah" },
  { planId: "plan_N2rItVKubU5RX", productId: "prod_wRbMYPconiJ0q", seed: "77" as const, price: 77, name: "Daniel" },
  { planId: "plan_34CtENTU0Yk0j", productId: "prod_gYsumo5EfAgHZ", seed: "100" as const, price: 100, name: "Hannah" },
];

function decodeBase64Bytes(b64: string): Uint8Array {
  return Uint8Array.from(Buffer.from(b64, "base64"));
}

describe("The Sacred Test / Time to Flourish Whop delivery", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    mockLeadRows.clear();
    mockUpsertSpy.mockClear();
    clearSacredLeadMemoryForTests();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it.each(SACRED_PLANS)(
    "delivers $seed ($planId / $productId) via Brevo from support@timetoprosperity.com with personalized Script PDF and exact guide",
    async ({ planId, seed, price, name }) => {
      const paymentId = `pay_sacred_${seed}_1`;
      const res = await postWebhook({
        request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
          method: "POST",
          body: JSON.stringify({
            type: "payment.succeeded",
            data: {
              id: paymentId,
              variant_id: planId,
              customer_email: `${name.toLowerCase()}@example.test`,
              presentment_total: { amount: price, currency: "usd" },
              user: { name: "WhopFallback Account" },
              metadata: { first_name: name, utm_source: "FB" },
            },
          }),
        }),
      });

      expect(res.status).toBe(200);
      const brevoCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com/v3/smtp/email"));
      expect(brevoCalls).toHaveLength(1);

      const init = brevoCalls[0]![1]!;
      expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe(paymentId);

      const body = JSON.parse(String(init.body)) as {
        sender: { email: string; name: string };
        to: { email: string; name?: string }[];
        subject: string;
        htmlContent: string;
        tags: string[];
        attachment?: { name: string; content: string }[];
      };

      expect(body.sender.email).toBe("support@timetoprosperity.com");
      expect(body.to[0]?.email).toBe(`${name.toLowerCase()}@example.test`);
      expect(body.tags).toEqual(["sacred-test-delivery"]);
      expect(body.subject).toContain(name);

      // Required links: blueprint, exact purchased seed guide only, 3 bonuses, and personalized members link
      expect(body.htmlContent).toContain(SACRED_BLUEPRINT_URL);
      expect(body.htmlContent).toContain(SACRED_SEED_GUIDES[seed].url);
      for (const other of (["27", "47", "77", "100"] as const).filter((s) => s !== seed)) {
        expect(body.htmlContent).not.toContain(SACRED_SEED_GUIDES[other].url);
      }
      for (const bonus of SACRED_BONUSES) {
        expect(body.htmlContent).toContain(bonus.url);
      }
      expect(body.htmlContent).toContain(`https://timetoprosperity.com/sacred-test/members/?first_name=${name}&amp;seed=${seed}`);

      // Must never contain old checkouts
      for (const oldId of ["ch_OYupPacERLv7vAt", "ch_GxwcBmSZkiThaJm", "ch_Jhpm7jMxHQF9Qfl", "ch_YGOgWP7zBuSpZXu"]) {
        expect(body.htmlContent).not.toContain(oldId);
      }

      // Personalized PDF attachment
      expect(body.attachment).toHaveLength(1);
      expect(body.attachment![0]!.name).toBe(`${name}'s Divine Manifestation Script.pdf`);
      const pdfBytes = decodeBase64Bytes(body.attachment![0]!.content);
      expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe("%PDF-");
      const loaded = await PDFDocument.load(pdfBytes);
      expect(loaded.getPageCount()).toBe(10);
      expect(loaded.getTitle()).toBe(`${name}'s Divine Manifestation Script`);
    },
  );

  it("falls back to Whop account first name when checkout first_name is missing", async () => {
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_whop_name",
            variant_id: "plan_eqgEjPzsJ5l2y",
            customer_email: "pedro@example.test",
            presentment_total: { amount: 47, currency: "usd" },
            user: { name: "pedro henrique silva" },
            metadata: {},
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const body = JSON.parse(String(brevo[0]![1]!.body)) as {
      htmlContent: string;
      attachment?: { name: string; content: string }[];
    };
    expect(body.attachment![0]!.name).toBe("Pedro's Divine Manifestation Script.pdf");
    expect(body.htmlContent).toContain("https://timetoprosperity.com/sacred-test/members/?first_name=Pedro&amp;seed=47");
  });

  it("attaches neutral no-name PDF from /sacred-test/members/script/ when no name exists", async () => {
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_noname",
            variant_id: "plan_cHNhwLBNdWVlQ",
            customer_email: "anon@example.test",
            presentment_total: { amount: 27, currency: "usd" },
            metadata: {},
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const body = JSON.parse(String(brevo[0]![1]!.body)) as {
      htmlContent: string;
      attachment?: { name: string; content: string }[];
    };
    const expectedBytes = readFileSync("public/sacred-test/members/script/Divine-Manifestation-Script-neutral-no-name.pdf");
    expect(body.attachment![0]!.name).toBe("Divine-Manifestation-Script-neutral-no-name.pdf");
    expect(Buffer.from(body.attachment![0]!.content, "base64").equals(expectedBytes)).toBe(true);
    expect(body.htmlContent).toContain("https://timetoprosperity.com/sacred-test/members/?seed=27");
  });

  it("still sends the email without attachment (including My Script app link) if PDF generation fails", async () => {
    vi.spyOn(pdfGen, "generateSacredScriptPdf").mockRejectedValueOnce(new Error("Simulated PDF error"));
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_pdf_fail",
            variant_id: "plan_N2rItVKubU5RX",
            customer_email: "grace@example.test",
            presentment_total: { amount: 77, currency: "usd" },
            metadata: { first_name: "Grace" },
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const body = JSON.parse(String(brevo[0]![1]!.body)) as {
      htmlContent: string;
      attachment?: unknown[];
    };
    expect(body.attachment).toBeUndefined();
    expect(body.htmlContent).toContain("https://timetoprosperity.com/sacred-test/members/?first_name=Grace&amp;seed=77#script");
    expect(body.htmlContent).toContain(SACRED_SEED_GUIDES["77"].url);
  });

  it("saves lowercase email + latest name via /api/public/sacred-test-lead and prefers it over Whop account name", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role");

    const r1 = await postSacredLead({
      request: new Request("https://timetoprosperity.com/api/public/sacred-test-lead", {
        method: "POST",
        body: JSON.stringify({ email: "  Maria.Lead@Example.COM ", name: "maria" }),
      }),
    });
    expect(r1.status).toBe(200);
    expect(mockUpsertSpy).toHaveBeenLastCalledWith(expect.objectContaining({
      email: sacredLeadKey("maria.lead@example.com"),
      data: expect.objectContaining({ first_name: "Maria" }),
    }));

    // Same email returns with a newer name -> latest name overwrites previous
    const r2 = await postSacredLead({
      request: new Request("https://timetoprosperity.com/api/public/sacred-test-lead", {
        method: "POST",
        body: JSON.stringify({ email: "MARIA.LEAD@example.com", name: "helena" }),
      }),
    });
    expect(r2.status).toBe(200);
    expect(await findSacredTestLeadName("maria.lead@example.com")).toBe("Helena");

    // Whop purchase comes in WITHOUT checkout first_name in payload, and WITH a different Whop account name
    const res = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_saved_lead_1",
            variant_id: "plan_eqgEjPzsJ5l2y",
            customer_email: "maria.lead@example.com",
            presentment_total: { amount: 47, currency: "usd" },
            user: { name: "Different Account" },
            metadata: {},
          },
        }),
      }),
    });
    expect(res.status).toBe(200);
    const brevo = fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"));
    expect(brevo).toHaveLength(1);
    const body = JSON.parse(String(brevo[0]![1]!.body)) as {
      htmlContent: string;
      attachment?: { name: string; content: string }[];
    };
    expect(body.attachment![0]!.name).toBe("Helena's Divine Manifestation Script.pdf");
    expect(body.htmlContent).toContain("https://timetoprosperity.com/sacred-test/members/?first_name=Helena&amp;seed=47");
  });

  it("never sends email for failed payments or duplicate payment IDs", async () => {
    const failedEvent = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.failed",
          data: { id: "pay_sacred_fail_1", variant_id: "plan_cHNhwLBNdWVlQ", customer_email: "x@example.test" },
        }),
      }),
    });
    expect(failedEvent.status).toBe(200);

    const failedSubstatus = await postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: { id: "pay_sacred_fail_2", substatus: "failed", variant_id: "plan_cHNhwLBNdWVlQ", customer_email: "x@example.test" },
        }),
      }),
    });
    expect(failedSubstatus.status).toBe(200);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(0);

    const sendDup = () => postWebhook({
      request: new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: "pay_sacred_dup_guard",
            variant_id: "plan_34CtENTU0Yk0j",
            customer_email: "dup@example.test",
            presentment_total: { amount: 100, currency: "usd" },
            metadata: { first_name: "Esther" },
          },
        }),
      }),
    });
    const first = await sendDup();
    const second = await sendDup();
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual({ status: "duplicate_ignored" });
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("api.brevo.com"))).toHaveLength(1);
  });
});
