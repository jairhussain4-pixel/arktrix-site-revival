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

export function withCheckoutTracking(url: string, tracking: Record<string, string>): string {
  const target = new URL(url);
  for (const key of TRACKING_KEYS) {
    const value = tracking[key];
    if (value) target.searchParams.set(key, value);
  }
  return target.toString();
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