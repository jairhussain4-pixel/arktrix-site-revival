import { readFileSync } from "node:fs";
import { Blob as NodeBlob } from "node:buffer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { htmlResponse } from "../static-page";
import { Route } from "../../routes/api/public/meta-capi";

const chrome = "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36";
interface RelayOptions {
  server: { handlers: { POST: (input: { request: Request }) => Promise<Response> } };
}
const relay = (Route.options as unknown as RelayOptions).server.handlers.POST;

type Listener = (e: { isTrusted: boolean }) => void;

/** Minimal document able to fire events and change visibility. */
function fakeDocument(visibilityState: string) {
  const listeners: Record<string, Listener[]> = {};
  return {
    visibilityState,
    addEventListener(type: string, fn: Listener) { (listeners[type] ??= []).push(fn); },
    removeEventListener(type: string, fn: Listener) { listeners[type] = (listeners[type] ?? []).filter((l) => l !== fn); },
    fire(type: string, isTrusted: boolean) { for (const l of [...(listeners[type] ?? [])]) l({ isTrusted }); },
  };
}

async function runPixel(pageName: string, visibility = "visible") {
  const html = await htmlResponse(readFileSync(`src/site/${pageName}.html`, "utf8")).text();
  const guard = html.match(/<script data-meta-automation>([\s\S]*?)<\/script>/)?.[1];
  const pixel = html.match(/<script>\s*(\(function\(\)\{\s*var productionHost[\s\S]*?)<\/script>/)?.[1];
  if (!guard || !pixel) throw new Error("Missing measurement scripts");
  const fbq = vi.fn();
  const sendBeacon = vi.fn();
  const doc = fakeDocument(visibility);
  const win: { fbq: typeof fbq; __metaTrack?: (name: string, p?: object) => void } = { fbq };
  new Function("window", "navigator", "location", "document", "Blob", `${guard}\n${pixel}`)(
    win, { userAgent: chrome, webdriver: false, sendBeacon },
    { hostname: "timetoprosperity.com", href: "https://timetoprosperity.com/offer?utm_source=FB" }, doc, NodeBlob,
  );
  const tracked = (name: string) => fbq.mock.calls.filter((c) => c[0] === "track" && c[1] === name).length;
  return { win, doc, fbq, sendBeacon, tracked };
}

describe("human-only InitiateCheckout and visible-only PageView", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it.each(["offer", "upsell", "upsell-2", "upsell-3"])("ignores InitiateCheckout with no real tap on %s", async (page) => {
    const r = await runPixel(page);
    r.win.__metaTrack?.("InitiateCheckout");
    expect(r.tracked("InitiateCheckout")).toBe(0);
    expect(r.sendBeacon).toHaveBeenCalledTimes(1); // only PageView
  });

  it("ignores InitiateCheckout after a script-simulated click", async () => {
    const r = await runPixel("offer");
    r.doc.fire("click", false);
    r.win.__metaTrack?.("InitiateCheckout");
    expect(r.tracked("InitiateCheckout")).toBe(0);
  });

  it("sends InitiateCheckout to Pixel and relay after a genuine tap", async () => {
    const r = await runPixel("offer");
    r.doc.fire("pointerdown", true);
    r.win.__metaTrack?.("InitiateCheckout", { value: 27, currency: "USD" });
    expect(r.tracked("InitiateCheckout")).toBe(1);
    expect(r.sendBeacon).toHaveBeenCalledTimes(2);
  });

  it("expires a genuine tap after 3 seconds", async () => {
    vi.useFakeTimers();
    const r = await runPixel("offer");
    r.doc.fire("pointerdown", true);
    vi.advanceTimersByTime(3001);
    r.win.__metaTrack?.("InitiateCheckout");
    expect(r.tracked("InitiateCheckout")).toBe(0);
  });

  it("waits for the page to become visible before PageView, and sends it once", async () => {
    const r = await runPixel("index", "hidden");
    expect(r.tracked("PageView")).toBe(0);
    expect(r.sendBeacon).not.toHaveBeenCalled();
    r.doc.visibilityState = "visible";
    r.doc.fire("visibilitychange", true);
    r.doc.fire("visibilitychange", true);
    expect(r.tracked("PageView")).toBe(1);
    expect(r.sendBeacon).toHaveBeenCalledTimes(1);
  });

  it.each(["cross-site", "same-site", "none"])("relay drops requests with sec-fetch-site %s", async (site) => {
    vi.stubEnv("META_CAPI_TOKEN", "test-token");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await relay({ request: new Request("https://timetoprosperity.com/api/public/meta-capi", {
      method: "POST", headers: { "user-agent": chrome, "sec-fetch-site": site },
      body: JSON.stringify({ event_name: "InitiateCheckout", event_id: "event_test_123", event_source_url: "https://timetoprosperity.com/offer" }),
    }) });
    expect(res.status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("relay still forwards same-origin requests", async () => {
    vi.stubEnv("META_CAPI_TOKEN", "test-token");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await relay({ request: new Request("https://timetoprosperity.com/api/public/meta-capi", {
      method: "POST", headers: { "user-agent": chrome, "sec-fetch-site": "same-origin" },
      body: JSON.stringify({ event_name: "PageView", event_id: "event_test_456", event_source_url: "https://timetoprosperity.com/quiz" }),
    }) });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
