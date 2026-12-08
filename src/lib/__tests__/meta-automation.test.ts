import { readFileSync } from "node:fs";
import { Blob as NodeBlob } from "node:buffer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isAutomatedMetaVisitor } from "../meta-automation";
import { htmlResponse } from "../static-page";
import { Route } from "../../routes/api/public/meta-capi";

const chrome = "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36";
interface RelayOptions {
  server: { handlers: { POST: (input: { request: Request }) => Promise<Response> } };
}
const relay = (Route.options as unknown as RelayOptions).server.handlers.POST;

describe("measurement-only automation filtering", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it.each(["HeadlessChrome/131", "facebookexternalhit/1.1", "Googlebot/2.1", "bingbot/2", "Bytespider", "Playwright", "AhrefsBot"]) ("recognizes %s", (ua) => {
    expect(isAutomatedMetaVisitor(ua)).toBe(true);
  });

  it("recognizes webdriver even with an ordinary user agent", () => {
    expect(isAutomatedMetaVisitor(chrome, true)).toBe(true);
  });

  it.each([chrome, "Mozilla/5.0 iPhone AppleWebKit/605.1.15 Mobile/15E148", "Mozilla/5.0 FBAN/FB4A", "Mozilla/5.0 RoboticaBrowser", null])("does not reject unrecognized visitors: %s", (ua) => {
    expect(isAutomatedMetaVisitor(ua)).toBe(false);
  });

  async function runPixel(ua: string, webdriver: boolean, pageName = "index") {
    const html = await htmlResponse(readFileSync(`src/site/${pageName}.html`, "utf8")).text();
    const guard = html.match(/<script data-meta-automation>([\s\S]*?)<\/script>/)?.[1];
    const pixel = html.match(/<script>\s*(\(function\(\)\{\s*var productionHost[\s\S]*?)<\/script>/)?.[1];
    if (!guard || !pixel) throw new Error("Missing measurement scripts");
    const fbq = vi.fn();
    const sendBeacon = vi.fn();
    const fakeWindow: { fbq: typeof fbq; __metaTrack?: (name: string) => void } = { fbq };
    const evaluate = new Function("window", "navigator", "location", "document", "Blob", `${guard}\n${pixel}`);
    evaluate(fakeWindow, { userAgent: ua, webdriver, sendBeacon }, { hostname: "timetoprosperity.com", href: "https://timetoprosperity.com/quiz?utm_source=FB" }, {}, NodeBlob);
    return { fbq, sendBeacon, fakeWindow };
  }

  it.each([[chrome, true], ["HeadlessChrome/131", false], ["facebookexternalhit/1.1", false]])("suppresses both browser and relay events for %s", async (ua, webdriver) => {
    const calls = await runPixel(ua, webdriver);
    expect(calls.fbq).not.toHaveBeenCalled();
    expect(calls.sendBeacon).not.toHaveBeenCalled();
  });

  it.each(["index", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "refund", "support", "terms"])("suppresses PageView and InitiateCheckout on %s without breaking the helper", async (pageName) => {
    const calls = await runPixel(chrome, true, pageName);
    if (!calls.fakeWindow.__metaTrack) throw new Error("Missing safe tracking helper");
    calls.fakeWindow.__metaTrack("InitiateCheckout");
    expect(calls.fbq).not.toHaveBeenCalled();
    expect(calls.sendBeacon).not.toHaveBeenCalled();
  });

  it("preserves normal PageView with the same browser/server event ID", async () => {
    const calls = await runPixel(chrome, false);
    expect(calls.fbq).toHaveBeenCalledWith("init", "1212348984451105", {}, { agent: "lovable" });
    expect(calls.fbq).toHaveBeenCalledWith("track", "PageView", {}, { eventID: expect.stringMatching(/^PageView_/) });
    expect(calls.sendBeacon).toHaveBeenCalledTimes(1);
    const blob = calls.sendBeacon.mock.calls[0]?.[1] as NodeBlob;
    const payload = JSON.parse(await blob.text()) as { event_id: string };
    expect(calls.fbq.mock.calls[1]?.[3]).toEqual({ eventID: payload.event_id });
  });

  it.each(["PageView", "InitiateCheckout"])("returns 204 without a Meta call for automated %s", async (eventName) => {
    vi.stubEnv("META_CAPI_TOKEN", "test-token");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await relay({ request: new Request("https://timetoprosperity.com/api/public/meta-capi", {
      method: "POST", headers: { "user-agent": "HeadlessChrome/131" },
      body: JSON.stringify({ event_name: eventName, event_id: "event_test_123", event_source_url: "https://timetoprosperity.com/quiz" }),
    }) });
    expect(response.status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retains normal InitiateCheckout relay delivery", async () => {
    vi.stubEnv("META_CAPI_TOKEN", "test-token");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    const response = await relay({ request: new Request("https://timetoprosperity.com/api/public/meta-capi", {
      method: "POST", headers: { "user-agent": chrome },
      body: JSON.stringify({ event_name: "InitiateCheckout", event_id: "checkout_test_123", event_source_url: "https://timetoprosperity.com/offer", custom_data: { value: 27, currency: "USD" } }),
    }) });
    expect(response.status).toBe(204);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const payload = JSON.parse(String(options.body)) as { data: Array<{ event_id: string; custom_data: { value: number; currency: string } }> };
    expect(payload.data[0]?.event_id).toBe("checkout_test_123");
    expect(payload.data[0]?.custom_data).toEqual({ value: 27, currency: "USD" });
  });
});