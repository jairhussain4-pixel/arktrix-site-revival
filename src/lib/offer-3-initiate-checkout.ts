import { isAutomatedMetaVisitor } from "./meta-automation";

/**
 * Portugal-only Meta events for /checkout-3.
 * Other offers never read or write the InitiateCheckout mark.
 *
 * localStorage is shared across tabs, so a plan click on /offer-3 still
 * suppresses the checkout backup if the visitor later opens /checkout-3
 * in another tab. sessionStorage is written too, as a same-tab fallback
 * when localStorage is unavailable.
 */
export const OFFER3_IC_STORAGE_KEY = "ttp3_ic";
export const OFFER3_IC_RECENT_MS = 30 * 60 * 1000;

const PRODUCTION_HOSTS = new Set(["timetoprosperity.com", "www.timetoprosperity.com"]);

export interface Offer3InitiateCheckoutWindow {
  localStorage?: Storage;
  sessionStorage?: Storage;
  fbq?: (...args: unknown[]) => void;
  __metaAutomation?: boolean;
}

export interface Offer3InitiateCheckoutEnv {
  hostname: string;
  href: string;
  userAgent: string;
  webdriver: boolean;
  visibilityState?: string;
  sendBeacon?: ((url: string, data?: BodyInit | null) => boolean) | undefined;
  fetch?: typeof fetch | undefined;
  now?: number;
}

function storagesOf(win: Offer3InitiateCheckoutWindow): Storage[] {
  const list: Storage[] = [];
  try {
    if (win.localStorage) list.push(win.localStorage);
  } catch {
    // private mode can throw when touching storage
  }
  try {
    if (win.sessionStorage) list.push(win.sessionStorage);
  } catch {
    // ignore
  }
  return list;
}

function readMark(storage: Storage): number | null {
  try {
    const raw = storage.getItem(OFFER3_IC_STORAGE_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** True when /offer-3 or /checkout-3 already recorded InitiateCheckout in the last 30 minutes. */
export function hasRecentOffer3InitiateCheckout(
  win: Offer3InitiateCheckoutWindow,
  now = Date.now(),
): boolean {
  for (const storage of storagesOf(win)) {
    const markedAt = readMark(storage);
    if (markedAt === null) continue;
    const age = now - markedAt;
    if (age >= 0 && age < OFFER3_IC_RECENT_MS) return true;
    // Clock skew: a mark slightly in the future still counts as recent.
    if (age < 0 && markedAt - now < OFFER3_IC_RECENT_MS) return true;
  }
  return false;
}

export function markOffer3InitiateCheckout(
  win: Offer3InitiateCheckoutWindow,
  now = Date.now(),
): void {
  const stamp = String(now);
  for (const storage of storagesOf(win)) {
    try {
      storage.setItem(OFFER3_IC_STORAGE_KEY, stamp);
    } catch {
      // ignore quota / private-mode failures
    }
  }
}

function isProductionHost(hostname: string): boolean {
  return PRODUCTION_HOSTS.has(hostname);
}

function canMeasure(win: Offer3InitiateCheckoutWindow, env: Offer3InitiateCheckoutEnv): boolean {
  if (!isProductionHost(env.hostname)) return false;
  if (win.__metaAutomation || isAutomatedMetaVisitor(env.userAgent, env.webdriver)) return false;
  if (env.visibilityState && env.visibilityState !== "visible") return false;
  return true;
}

function newEventId(name: string): string {
  return `${name}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sendRelay(
  env: Offer3InitiateCheckoutEnv,
  eventName: "PageView" | "InitiateCheckout",
  eventId: string,
  customData?: { value: number; currency: "EUR" },
): void {
  const body = JSON.stringify({
    event_name: eventName,
    event_id: eventId,
    event_source_url: env.href,
    ...(customData ? { custom_data: customData } : {}),
  });
  try {
    if (env.sendBeacon) {
      env.sendBeacon("/api/public/meta-capi", new Blob([body], { type: "application/json" }));
      return;
    }
    const post = env.fetch ?? (typeof fetch === "function" ? fetch : undefined);
    post?.("/api/public/meta-capi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // measurement must never block checkout
  }
}

function trackPairedEvent(
  win: Offer3InitiateCheckoutWindow,
  env: Offer3InitiateCheckoutEnv,
  eventName: "PageView" | "InitiateCheckout",
  customData?: { value: number; currency: "EUR" },
): boolean {
  if (!canMeasure(win, env)) return false;
  const eventId = newEventId(eventName);
  try {
    win.fbq?.("track", eventName, customData ?? {}, { eventID: eventId });
  } catch {
    // still attempt the server relay
  }
  sendRelay(env, eventName, eventId, customData);
  return true;
}

/**
 * PageView when /checkout-3 opens. Pixel and CAPI share one event_id.
 * A reload is a new page view, matching the other funnel pages.
 */
export function trackOffer3CheckoutPageView(
  win: Offer3InitiateCheckoutWindow,
  env: Offer3InitiateCheckoutEnv,
): boolean {
  return trackPairedEvent(win, env, "PageView");
}

/**
 * Backup InitiateCheckout when /checkout-3 opens.
 * Sends only on the production host, never for automation, and only when
 * no recent Portugal InitiateCheckout mark exists. Pixel and CAPI share
 * one event_id so Meta counts the pair once.
 *
 * This is a page-open event, so it does not use the 3-second click gate:
 * a full navigation from /offer-3 resets that timer, and a direct open of
 * /checkout-3 has no tap yet. Automation and production-host guards still apply.
 */
export function trackOffer3CheckoutInitiateCheckout(
  win: Offer3InitiateCheckoutWindow,
  env: Offer3InitiateCheckoutEnv,
  value: number,
): boolean {
  if (!canMeasure(win, env)) return false;
  const now = env.now ?? Date.now();
  if (hasRecentOffer3InitiateCheckout(win, now)) return false;

  // Mark before sending so a reload, Strict Mode remount, or second tab
  // that reads storage immediately afterwards cannot emit another copy.
  markOffer3InitiateCheckout(win, now);
  return trackPairedEvent(win, env, "InitiateCheckout", { value, currency: "EUR" });
}

function browserEnv(): Offer3InitiateCheckoutEnv {
  return {
    hostname: location.hostname,
    href: location.href,
    userAgent: navigator.userAgent,
    webdriver: navigator.webdriver === true,
    visibilityState: document.visibilityState,
    sendBeacon: navigator.sendBeacon?.bind(navigator),
    fetch: typeof fetch === "function" ? fetch.bind(globalThis) : undefined,
  };
}

/** Browser entry used by the Portugal checkout page. */
export function trackOffer3CheckoutOpen(value: number): {
  pageView: boolean;
  initiateCheckout: boolean;
} {
  if (typeof window === "undefined") return { pageView: false, initiateCheckout: false };
  const env = browserEnv();
  return {
    pageView: trackOffer3CheckoutPageView(window, env),
    initiateCheckout: trackOffer3CheckoutInitiateCheckout(window, env, value),
  };
}
