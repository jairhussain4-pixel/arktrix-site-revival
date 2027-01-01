import { describe, expect, it, vi } from "vitest";
import { Route as prospererUpsellRoute } from "@/routes/prosperer.upsell";
import { Route as prospererUpsell2Route } from "@/routes/prosperer.upsell-2";
import { Route as prospererUpsell3Route } from "@/routes/prosperer.upsell-3";

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    createFileRoute: () => (opts: { head?: unknown; server?: unknown }) => ({
      ...opts,
      options: opts,
    }),
  };
});

interface ServerRoute {
  server: { handlers: { GET: (args: { request: Request }) => Promise<Response> | Response } };
}

const get = (route: unknown) => (route as ServerRoute).server.handlers.GET;

const WHOP_RETURNS = [
  "https://timetoprosperity.com/prosperer/upsell",
  "https://timetoprosperity.com/prosperer/upsell?payment_id=pay_test&status=success",
  "https://timetoprosperity.com/prosperer/upsell?payment_id=pay_eJqsuG9tdFH8lF&status=success&checkout_id=ch_qkhagcLPtbVmZo5",
  "https://timetoprosperity.com/prosperer/upsell?status=succeeded",
  "https://timetoprosperity.com/prosperer/upsell-2?payment_id=pay_test&status=success",
  "https://timetoprosperity.com/prosperer/upsell-3?payment_id=pay_test&status=success",
];

describe("/prosperer Whop hosted-checkout returns", () => {
  it("renders the French upsell pages for any Whop redirect query, including status=success", async () => {
    const handlers = [
      get(prospererUpsellRoute),
      get(prospererUpsellRoute),
      get(prospererUpsellRoute),
      get(prospererUpsellRoute),
      get(prospererUpsell2Route),
      get(prospererUpsell3Route),
    ];

    for (const [i, href] of WHOP_RETURNS.entries()) {
      const res = await handlers[i]!({ request: new Request(href) });
      expect(res.status, href).toBe(200);
      expect(res.headers.get("content-type"), href).toContain("text/html");
      expect(res.headers.get("location"), href).toBeNull();
      const body = await res.text();
      expect(body, href).toContain("Time to Prosperity");
    }
  });
});
