export type SupportedCurrency = "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "BRL";

const EU_COUNTRIES = new Set([
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR",
  "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
]);

const COUNTRY_TO_CURRENCY: Record<string, SupportedCurrency> = {
  US: "USD",
  GB: "GBP",
  UK: "GBP",
  CA: "CAD",
  AU: "AUD",
  BR: "BRL",
};

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "Pacific/Honolulu": "US",
  "Europe/London": "GB",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Montreal": "CA",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "America/Sao_Paulo": "BR",
  "America/Fortaleza": "BR",
  "America/Recife": "BR",
  "America/Bahia": "BR",
  "Europe/Lisbon": "PT",
  "Europe/Madrid": "ES",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Rome": "IT",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Dublin": "IE",
  "Europe/Vienna": "AT",
  "Europe/Athens": "GR",
  "Europe/Helsinki": "FI",
};

const FX_TTL_MS = 6 * 60 * 60 * 1000;
let cachedRates: { fetchedAt: number; rates: Partial<Record<SupportedCurrency, number>> } | null = null;

export function countryToCurrency(countryCode: string | null | undefined): SupportedCurrency {
  const code = countryCode?.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1") return "USD";
  if (EU_COUNTRIES.has(code)) return "EUR";
  return COUNTRY_TO_CURRENCY[code] ?? "USD";
}

export function inferCurrencyFromIntl(locale?: string, timeZone?: string): SupportedCurrency {
  if (timeZone && TIMEZONE_TO_COUNTRY[timeZone]) {
    return countryToCurrency(TIMEZONE_TO_COUNTRY[timeZone]);
  }
  if (locale) {
    const region = locale.match(/[-_]([A-Za-z]{2})\b/)?.[1];
    if (region) return countryToCurrency(region);
  }
  return "USD";
}

export function clearFxRateCacheForTest(): void {
  cachedRates = null;
}

export async function getUsdFxRates(
  fetchImpl: typeof fetch = fetch,
  now = Date.now(),
): Promise<Partial<Record<SupportedCurrency, number>>> {
  if (cachedRates && now - cachedRates.fetchedAt < FX_TTL_MS) {
    return cachedRates.rates;
  }

  const pickRates = (raw: Record<string, unknown> | undefined): Partial<Record<SupportedCurrency, number>> => {
    const out: Partial<Record<SupportedCurrency, number>> = { USD: 1 };
    for (const cur of ["EUR", "GBP", "CAD", "AUD", "BRL"] as const) {
      const val = raw?.[cur];
      if (typeof val === "number" && Number.isFinite(val) && val > 0) out[cur] = val;
    }
    return out;
  };

  const fetchJson = async (url: string) => {
    const signal = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(2000) : null;
    const res = signal ? await fetchImpl(url, { signal }) : await fetchImpl(url);
    if (!res.ok) return null;
    return (await res.json()) as { rates?: Record<string, unknown> };
  };

  try {
    const json = await fetchJson("https://open.er-api.com/v6/latest/USD");
    const rates = pickRates(json?.rates);
    if (Object.keys(rates).length > 1) {
      cachedRates = { fetchedAt: now, rates };
      return rates;
    }
  } catch {
    // Fall back to secondary provider / USD below
  }

  try {
    const json = await fetchJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,CAD,AUD,BRL");
    const rates = pickRates(json?.rates);
    if (Object.keys(rates).length > 1) {
      cachedRates = { fetchedAt: now, rates };
      return rates;
    }
  } catch {
    // Graceful fallback to USD
  }

  return cachedRates?.rates ?? { USD: 1 };
}

export function resolveDisplayCurrency(
  requested: SupportedCurrency,
  rates: Partial<Record<SupportedCurrency, number>>,
): { currency: SupportedCurrency; rate: number } {
  if (requested === "USD") return { currency: "USD", rate: 1 };
  const rate = rates[requested];
  if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
    return { currency: requested, rate };
  }
  return { currency: "USD", rate: 1 };
}

export function formatBumpPrice(usdAmount: number, currency: SupportedCurrency, rate: number): string {
  if (currency === "USD" || !Number.isFinite(rate) || rate <= 0) {
    return `$${usdAmount}`;
  }
  const converted = usdAmount * rate;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}
