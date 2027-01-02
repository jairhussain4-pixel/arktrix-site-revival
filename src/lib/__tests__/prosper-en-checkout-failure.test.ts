import { afterEach, describe, expect, it, vi } from "vitest";
import { Route as sharedRoute } from "@/routes/checkout.$tier";
import { Route as englishRoute } from "@/routes/prosper-en.checkout.$tier";
import { Route as frenchRoute } from "@/routes/prosperer.checkout.$tier";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));

interface CheckoutOptions {
  server: { handlers: { GET: (args: { request: Request; params: { tier: string } }) => Promise<Response> } };
}

describe("English and French checkout failures preserve attribution", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it.each([
    [sharedRoute, "pe-seed", "/checkout/pe-seed"],
    [englishRoute, "seed", "/prosper-en/checkout/seed"],
    [frenchRoute, "racines", "/prosperer/checkout/racines"],
  ] as const)("retries %s without falling back to an untracked hosted link", async (route, tier, path) => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response("Rejected", { status: 400 })));
    const get = (route as unknown as CheckoutOptions).server.handlers.GET;
    const response = await get({
      request: new Request(`https://timetoprosperity.com${path}?utm_source=FB&utm_campaign=campaign123`),
      params: { tier },
    });
    expect(response.status).toBe(502);
    const html = await response.text();
    expect(html).toContain(`${path}?utm_source=FB&utm_campaign=campaign123`);
    expect(html).not.toContain("whop.com/checkout/ch_");
  });
});