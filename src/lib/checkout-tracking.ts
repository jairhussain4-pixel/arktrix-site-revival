/** Only attribution fields may cross checkout boundaries; never forward session/auth parameters. */
export const TRACKING_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "fbclid", "gclid", "ttclid", "xcod", "sck", "src"] as const;

export function trackingValues(params: URLSearchParams): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of TRACKING_KEYS) {
    const value = params.get(key);
    if (value && value.length <= 2048) values[key] = value;
  }
  return values;
}

/** Keys the offer/index snippet persists in the first-party pf_tracking cookie. */
export const PF_COOKIE_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "sck", "fbp", "fbc"] as const;

/** Reads the pf_tracking cookie (URL-encoded JSON); returns only bounded string values for known keys. */
export function pfTrackingCookie(cookieHeader: string | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of (cookieHeader ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== "pf_tracking") continue;
    let parsed: unknown;
    try { parsed = JSON.parse(decodeURIComponent(part.slice(separator + 1).trim())); } catch { return result; }
    if (!parsed || typeof parsed !== "object") return result;
    for (const key of PF_COOKIE_KEYS) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string" && value && value.length <= 2048) result[key] = value;
    }
    return result;
  }
  return result;
}

/** Query string wins; missing keys fall back to the pf_tracking cookie. */
export function requestTrackingParams(request: Request): URLSearchParams {
  const params = new URLSearchParams(new URL(request.url).searchParams);
  for (const [key, value] of Object.entries(pfTrackingCookie(request.headers.get("cookie")))) {
    if (!params.get(key)) params.set(key, value);
  }
  return params;
}

export function withCheckoutTracking(url: string, tracking: Record<string, string>): string {
  const target = new URL(url);
  for (const key of TRACKING_KEYS) {
    const value = tracking[key];
    if (value) target.searchParams.set(key, value);
  }
  return target.toString();
}

/** Whop rejects a checkout with a longer redirect_url or metadata value. */
const WHOP_RETURN_URL_LIMIT = 512;
const WHOP_METADATA_VALUE_LIMIT = 500;

/** Most important first: what is kept when the whole attribution does not fit in the return URL. */
const RETURN_PRIORITY = ["sck", "utm_source", "utm_campaign", "utm_medium", "utm_content", "utm_term", "utm_id", "fbclid", "gclid", "ttclid", "xcod", "src"] as const;

/** Return URL with as much attribution as Whop accepts; a value that does not fit is left out. */
export function whopReturnUrl(url: string, tracking: Record<string, string>): string {
  const full = withCheckoutTracking(url, tracking);
  if (full.length <= WHOP_RETURN_URL_LIMIT) return full;
  const target = new URL(url);
  for (const key of RETURN_PRIORITY) {
    const value = tracking[key];
    if (!value) continue;
    target.searchParams.set(key, value);
    if (target.toString().length > WHOP_RETURN_URL_LIMIT) target.searchParams.delete(key);
  }
  return target.toString();
}

/** Shortens oversized values so one long ad name can never make Whop refuse the checkout. */
export function whopMetadata(metadata: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(metadata).map(([key, value]) => [key, value.slice(0, WHOP_METADATA_VALUE_LIMIT)]));
}

/** Prefer exact metadata on new checkouts; retain compact-ref compatibility for older events. */
export function whopTracking(metadata: Record<string, unknown> | null | undefined, legacy: Record<string, string | null>): Record<string, string | null> {
  const result = { ...legacy };
  for (const key of TRACKING_KEYS) {
    const value = metadata?.[key];
    if (typeof value === "string" && value) result[key] = value;
  }
  return result;
}

function boundedString(value: unknown, max: number): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;
}

/** Cookie values take precedence over query identifiers; every metadata value is a string. */
export function checkoutMetaIdentifiers(request: Request, now: number = Date.now()): Record<string, string> {
  const params = requestTrackingParams(request);
  const cookies: Record<string, string> = {};
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key !== "_fbp" && key !== "_fbc") continue;
    const raw = part.slice(separator + 1).trim();
    try { cookies[key] = decodeURIComponent(raw); } catch { cookies[key] = raw; }
  }
  const fbp = boundedString(cookies["_fbp"], 500) ?? boundedString(params.get("fbp"), 500);
  const fbclid = boundedString(params.get("fbclid"), 450);
  const fbc = boundedString(cookies["_fbc"], 500) ?? boundedString(params.get("fbc"), 500)
    ?? (fbclid ? `fb.1.${now}.${fbclid}` : undefined);
  const clientIp = boundedString(request.headers.get("cf-connecting-ip"), 100)
    ?? boundedString(request.headers.get("x-forwarded-for")?.split(",")[0], 100);
  const userAgent = boundedString(request.headers.get("user-agent"), 500);
  return {
    site: "ttp",
    ...(fbp ? { fbp } : {}), ...(fbc ? { fbc } : {}),
    ...(clientIp ? { client_ip: clientIp } : {}), ...(userAgent ? { client_user_agent: userAgent } : {}),
  };
}

/** Meta requires these identifiers as plain strings, unlike hashed em/fn/ln arrays. */
export function capiMetaIdentifiers(metadata: Record<string, unknown> | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [source, target, max] of [
    ["fbp", "fbp", 500], ["fbc", "fbc", 500],
    ["client_ip", "client_ip_address", 100], ["client_user_agent", "client_user_agent", 500],
  ] as const) {
    const value = boundedString(metadata?.[source], max);
    if (value) result[target] = value;
  }
  return result;
}