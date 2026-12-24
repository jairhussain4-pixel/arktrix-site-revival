import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  OFFER3_IC_RECENT_MS,
  OFFER3_IC_STORAGE_KEY,
  hasRecentOffer3InitiateCheckout,
  markOffer3InitiateCheckout,
  trackOffer3CheckoutInitiateCheckout,
  trackOffer3CheckoutPageView,
  type Offer3InitiateCheckoutEnv,
  type Offer3InitiateCheckoutWindow,
} from "../offer-3-initiate-checkout";
import { htmlResponse } from "../static-page";
import { isAutomatedMetaVisitor } from "../meta-automation";

const chrome = "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial };
  return {
    get length() {
      return Object.keys(data).length;
    },
    clear() {
      for (const key of Object.keys(data)) delete data[key];
    },
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key]! : null;
    },
    key(index: number) {
      return Object.keys(data)[index] ?? null;
    },
    removeItem(key: string) {
      delete data[key];
    },
    setItem(key: string, value: string) {
      data[key] = String(value);
    },
  };
}

function setup(
  overrides: Partial<Offer3InitiateCheckoutEnv> = {},
  winOverrides: Partial<Offer3InitiateCheckoutWindow> = {},
) {
  const fbq = vi.fn();
  const sendBeacon = vi.fn().mockReturnValue(true);
  const win: Offer3InitiateCheckoutWindow = {
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    fbq,
    ...winOverrides,
  };
  const env: Offer3InitiateCheckoutEnv = {
    hostname: "timetoprosperity.com",
    href: "https://timetoprosperity.com/checkout-3?tier=starter",
    userAgent: chrome,
    webdriver: false,
    visibilityState: "visible",
    sendBeacon,
    now: 1_700_000_000_000,
    ...overrides,
  };
  return { win, env, fbq, sendBeacon };
}

describe("Portugal checkout InitiateCheckout backup", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends one Pixel + CAPI InitiateCheckout with the same event_id on a direct open", async () => {
    const { win, env, fbq, sendBeacon } = setup();
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 27)).toBe(true);
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(fbq.mock.calls[0]?.[0]).toBe("track");
    expect(fbq.mock.calls[0]?.[1]).toBe("InitiateCheckout");
    expect(fbq.mock.calls[0]?.[2]).toEqual({ value: 27, currency: "EUR" });
    const eventId = (fbq.mock.calls[0]?.[3] as { eventID: string }).eventID;
    expect(eventId).toMatch(/^InitiateCheckout_/);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const blob = sendBeacon.mock.calls[0]?.[1] as Blob;
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
    const payload = JSON.parse(text) as {
      event_id: string;
      custom_data: { value: number; currency: string };
    };
    expect(payload.event_id).toBe(eventId);
    expect(payload.custom_data).toEqual({ value: 27, currency: "EUR" });
    expect(win.localStorage?.getItem(OFFER3_IC_STORAGE_KEY)).toBe(String(env.now));
    expect(win.sessionStorage?.getItem(OFFER3_IC_STORAGE_KEY)).toBe(String(env.now));
  });

  it("does not send again after the offer-page click marked the visit", () => {
    const { win, env, fbq, sendBeacon } = setup();
    markOffer3InitiateCheckout(win, env.now);
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 47)).toBe(false);
    expect(fbq).not.toHaveBeenCalled();
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it("does not send again on reload while the earlier mark is still recent", () => {
    const { win, env, fbq } = setup();
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 77)).toBe(true);
    expect(
      trackOffer3CheckoutInitiateCheckout(win, { ...env, now: (env.now ?? 0) + 5_000 }, 77),
    ).toBe(false);
    expect(fbq).toHaveBeenCalledTimes(1);
  });

  it("treats a mark in another tab's localStorage as already sent", () => {
    const shared = memoryStorage();
    const first = setup({}, { localStorage: shared, sessionStorage: memoryStorage() });
    markOffer3InitiateCheckout(first.win, first.env.now);
    const second = setup({}, { localStorage: shared, sessionStorage: memoryStorage() });
    expect(hasRecentOffer3InitiateCheckout(second.win, second.env.now)).toBe(true);
    expect(trackOffer3CheckoutInitiateCheckout(second.win, second.env, 100)).toBe(false);
    expect(second.fbq).not.toHaveBeenCalled();
  });

  it("sends again after the 30-minute window", () => {
    const { win, env, fbq } = setup();
    markOffer3InitiateCheckout(win, env.now);
    const later = { ...env, now: (env.now ?? 0) + OFFER3_IC_RECENT_MS };
    expect(trackOffer3CheckoutInitiateCheckout(win, later, 27)).toBe(true);
    expect(fbq).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["localhost", { hostname: "localhost" }],
    ["preview host", { hostname: "preview.example" }],
    ["hidden tab", { visibilityState: "hidden" }],
    ["webdriver", { webdriver: true }],
    ["HeadlessChrome", { userAgent: "HeadlessChrome/131" }],
    ["Playwright", { userAgent: "Playwright" }],
  ] as const)("does not send from %s", (_label, override) => {
    const { win, env, fbq, sendBeacon } = setup(override);
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 27)).toBe(false);
    expect(fbq).not.toHaveBeenCalled();
    expect(sendBeacon).not.toHaveBeenCalled();
    expect(win.localStorage?.getItem(OFFER3_IC_STORAGE_KEY)).toBeNull();
  });

  it("does not send when the shared automation flag is set", () => {
    const { win, env, fbq } = setup({}, { __metaAutomation: true });
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 27)).toBe(false);
    expect(fbq).not.toHaveBeenCalled();
  });

  it("keeps the backup off every other offer page", () => {
    for (const name of [
      "index",
      "offer",
      "quiz-2",
      "quiz-3",
      "offer-2",
      "upsell",
      "upsell-2",
      "upsell-3",
      "upsell-pt",
      "es/offer",
      "es/quiz",
    ]) {
      const html = readFileSync(`src/site/${name}.html`, "utf8");
      expect(html).not.toContain("ttp3_ic");
      expect(html).not.toContain("trackOffer3CheckoutOpen");
    }
    expect(readFileSync("src/components/EmbeddedCheckoutPage.tsx", "utf8")).not.toContain(
      "ttp3_ic",
    );
    expect(readFileSync("src/components/Offer2CheckoutPage.tsx", "utf8")).not.toContain("ttp3_ic");
    expect(readFileSync("src/components/EsCheckoutPage.tsx", "utf8")).not.toContain("ttp3_ic");
    expect(readFileSync("src/components/Offer3CheckoutPage.tsx", "utf8")).toContain(
      "trackOffer3CheckoutOpen",
    );
  });
});

describe("Portugal checkout PageView", () => {
  it("sends one Pixel + CAPI PageView with the same event_id when checkout opens", async () => {
    const { win, env, fbq, sendBeacon } = setup();
    expect(trackOffer3CheckoutPageView(win, env)).toBe(true);
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "PageView",
      {},
      { eventID: expect.stringMatching(/^PageView_/) },
    );
    const eventId = (fbq.mock.calls[0]?.[3] as { eventID: string }).eventID;
    const blob = sendBeacon.mock.calls[0]?.[1] as Blob;
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
    expect(JSON.parse(text)).toMatchObject({ event_name: "PageView", event_id: eventId });
    expect(win.localStorage?.getItem(OFFER3_IC_STORAGE_KEY)).toBeNull();
  });

  it("still sends PageView after a recent InitiateCheckout mark", () => {
    const { win, env, fbq } = setup();
    markOffer3InitiateCheckout(win, env.now);
    expect(trackOffer3CheckoutPageView(win, env)).toBe(true);
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(fbq.mock.calls[0]?.[1]).toBe("PageView");
  });

  it.each([
    "Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23G83 Safari/604.1 [FBAN/FBIOS;FBAV/583.0.0.61.69]",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/589.0.0.103.55;IABMV/1;]",
  ])("does not treat a real Facebook in-app visit as automation: %s", (userAgent) => {
    expect(isAutomatedMetaVisitor(userAgent)).toBe(false);
    const { win, env, fbq } = setup({ userAgent });
    expect(trackOffer3CheckoutPageView(win, env)).toBe(true);
    expect(trackOffer3CheckoutInitiateCheckout(win, env, 27)).toBe(true);
    expect(fbq.mock.calls.map((call) => call[1])).toEqual(["PageView", "InitiateCheckout"]);
  });
});

describe("Portugal quiz and offer events already in the recovered pages", () => {
  async function runPortugalPixel(pageName: "quiz-3" | "offer-3") {
    const html = await htmlResponse(readFileSync(`src/site/${pageName}.html`, "utf8")).text();
    const guard = html.match(/<script data-meta-automation>([\s\S]*?)<\/script>/)?.[1];
    const pixel = html.match(
      /<script>\s*(\(function\(\)\{\s*var productionHost[\s\S]*?)<\/script>/,
    )?.[1];
    if (!guard || !pixel) throw new Error("Missing measurement scripts");
    const fbq = vi.fn();
    const sendBeacon = vi.fn();
    const listeners: Record<string, Array<(e: { isTrusted: boolean }) => void>> = {};
    const doc = {
      visibilityState: "visible",
      addEventListener(type: string, fn: (e: { isTrusted: boolean }) => void) {
        (listeners[type] ??= []).push(fn);
      },
      removeEventListener() {},
      fire(type: string) {
        for (const listener of [...(listeners[type] ?? [])]) listener({ isTrusted: true });
      },
    };
    const win: {
      fbq: typeof fbq;
      location: { href: string };
      __metaTrack?: (name: string, p?: object) => boolean | void;
    } = { fbq, location: { href: `https://timetoprosperity.com/${pageName}` } };
    new Function("window", "navigator", "location", "document", "Blob", `${guard}\n${pixel}`)(
      win,
      { userAgent: chrome, webdriver: false, sendBeacon },
      { hostname: "timetoprosperity.com", href: `https://timetoprosperity.com/${pageName}` },
      doc,
      Blob,
    );
    return { win, doc, fbq, sendBeacon };
  }

  it("sends PageView on /quiz-3", async () => {
    const page = await runPortugalPixel("quiz-3");
    expect(page.fbq.mock.calls.some((call) => call[0] === "track" && call[1] === "PageView")).toBe(
      true,
    );
    expect(page.sendBeacon).toHaveBeenCalled();
  });

  it("sends PageView, ViewContent, and InitiateCheckout on /offer-3", async () => {
    const page = await runPortugalPixel("offer-3");
    expect(page.fbq.mock.calls.some((call) => call[0] === "track" && call[1] === "PageView")).toBe(
      true,
    );
    page.doc.fire("pointerdown");
    page.win.__metaTrack?.("ViewContent", { content_name: "front VSL" });
    page.win.__metaTrack?.("InitiateCheckout", { value: 27, currency: "EUR" });
    expect(page.fbq.mock.calls.some((call) => call[1] === "ViewContent")).toBe(true);
    expect(page.fbq.mock.calls.some((call) => call[1] === "InitiateCheckout")).toBe(true);
    expect(readFileSync("src/site/offer-3.html", "utf8")).toContain("__metaTrack('ViewContent'");
    expect(readFileSync("src/site/offer-3.html", "utf8")).toContain("currency:'EUR'");
  });

  it("returns true from /offer-3 __metaTrack only when InitiateCheckout is actually sent", async () => {
    const page = await runPortugalPixel("offer-3");
    expect(page.win.__metaTrack?.("InitiateCheckout", { value: 27, currency: "EUR" })).toBeUndefined();
    expect(page.fbq.mock.calls.some((call) => call[1] === "InitiateCheckout")).toBe(false);
    page.doc.fire("pointerdown");
    expect(page.win.__metaTrack?.("InitiateCheckout", { value: 27, currency: "EUR" })).toBe(true);
    expect(page.fbq.mock.calls.some((call) => call[1] === "InitiateCheckout")).toBe(true);
  });

  it("writes ttp3_ic only after a successful /offer-3 InitiateCheckout", async () => {
    const html = readFileSync("src/site/offer-3.html", "utf8");
    const handler = html.match(/b\.onclick = \(\)=>\{[\s\S]*?pfWithTracking\(link\); \};/)?.[0];
    if (!handler) throw new Error("Missing offer-3 click handler");
    const page = await runPortugalPixel("offer-3");
    const store = {
      local: {} as Record<string, string>,
      session: {} as Record<string, string>,
    };
    const localStorage = {
      setItem(key: string, value: string) {
        store.local[key] = value;
      },
    };
    const sessionStorage = {
      setItem(key: string, value: string) {
        store.session[key] = value;
      },
    };
    const button = { getAttribute: () => "27" };
    const runClick = () => {
      new Function(
        "window",
        "localStorage",
        "sessionStorage",
        "seedLinks",
        "pfWithTracking",
        "b",
        `${handler}; b.onclick();`,
      )(
        page.win,
        localStorage,
        sessionStorage,
        { "27": "/checkout-3?tier=starter" },
        (link: string) => link,
        button,
      );
    };

    runClick();
    expect(store.local["ttp3_ic"]).toBeUndefined();
    expect(page.fbq.mock.calls.some((call) => call[1] === "InitiateCheckout")).toBe(false);

    page.doc.fire("pointerdown");
    runClick();
    expect(store.local["ttp3_ic"]).toMatch(/^\d+$/);
    expect(store.session["ttp3_ic"]).toBe(store.local["ttp3_ic"]);
    expect(page.fbq.mock.calls.some((call) => call[1] === "InitiateCheckout")).toBe(true);
  });

  it("does not send ViewContent on /offer-3 until the VSL is unmuted", () => {
    const offer3 = readFileSync("src/site/offer-3.html", "utf8");
    expect(offer3).toContain("btn.onclick=function(){");
    expect(offer3).toContain("if(window.__metaTrack) window.__metaTrack('ViewContent',{content_name:'front VSL'});");
    expect(offer3).not.toMatch(/__metaTrack\('ViewContent'[\s\S]{0,80}PageView/);
  });
});
