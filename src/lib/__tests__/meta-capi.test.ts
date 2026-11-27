import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (context: { request: Request }) => Promise<Response>;
const routes = vi.hoisted(() => new Map<string, { POST?: Handler }>());
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: { server: { handlers: { POST?: Handler } } }) => {
    routes.set(path, options.server.handlers);
    return options;
  },
}));
import "@/routes/api/public/meta-capi";

const fetchMock = vi.fn<typeof fetch>();

async function post(eventSourceUrl: string): Promise<Response> {
  const handler = routes.get("/api/public/meta-capi")?.POST;
  if (!handler) throw new Error("Missing Meta CAPI handler");
  return handler({ request: new Request("https://timetoprosperity.com/api/public/meta-capi", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Test browser" },
    body: JSON.stringify({
      event_name: "PageView",
      event_id: "PageView_test123",
      event_source_url: eventSourceUrl,
    }),
  }) });
}

beforeEach(() => {
  vi.stubEnv("META_CAPI_TOKEN", "test-only-key");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(Response.json({ events_received: 1 }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); fetchMock.mockReset(); });

describe("Meta CAPI production-host gate", () => {
  it.each(["https://timetoprosperity.com/offer", "https://www.timetoprosperity.com/offer?utm_source=FB"])
  ("forwards an allowed browser event for %s", async (eventSourceUrl) => {
    expect((await post(eventSourceUrl)).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toContain("graph.facebook.com/v21.0/1407757031166700/events");
    const payload = JSON.parse(String(init?.body)) as { data: { event_source_url: string }[] };
    expect(payload.data[0]?.event_source_url).toBe(eventSourceUrl);
  });

  it.each([
    "https://id-preview--b128510d-20b2-493f-b2a9-2545d5b13e61.lovable.app/offer",
    "https://example.lovableproject.com/offer",
    "https://example.lovable.app/offer",
    "https://lovable.dev/offer",
    "http://localhost:8080/offer",
    "http://127.0.0.1:8080/offer",
    "file:///tmp/offer.html",
    "https://timetoprosperity.com.example.com/offer",
  ])("returns 204 without a Meta call for %s", async (eventSourceUrl) => {
    expect((await post(eventSourceUrl)).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
