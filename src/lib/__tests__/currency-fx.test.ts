import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearFxRateCacheForTest,
  countryToCurrency,
  formatBumpPrice,
  getUsdFxRates,
  inferCurrencyFromIntl,
  resolveDisplayCurrency,
} from "../currency-fx";

describe("country-to-currency and FX rate helpers", () => {
  beforeEach(() => clearFxRateCacheForTest());

  it("maps Cloudflare country headers cleanly to supported currencies", () => {
    expect(countryToCurrency("US")).toBe("USD");
    expect(countryToCurrency("PT")).toBe("EUR");
    expect(countryToCurrency("de")).toBe("EUR");
    expect(countryToCurrency("GB")).toBe("GBP");
    expect(countryToCurrency("CA")).toBe("CAD");
    expect(countryToCurrency("AU")).toBe("AUD");
    expect(countryToCurrency("BR")).toBe("BRL");
    expect(countryToCurrency("XX")).toBe("USD");
    expect(countryToCurrency(null)).toBe("USD");
  });

  it("infers currency from Intl timezone/locale when cf-ipcountry is unavailable", () => {
    expect(inferCurrencyFromIntl("pt-PT", "Europe/Lisbon")).toBe("EUR");
    expect(inferCurrencyFromIntl("en-GB", "Europe/London")).toBe("GBP");
    expect(inferCurrencyFromIntl("pt-BR", "America/Sao_Paulo")).toBe("BRL");
    expect(inferCurrencyFromIntl("en-US", "America/New_York")).toBe("USD");
    expect(inferCurrencyFromIntl("en-AU", undefined)).toBe("AUD");
  });

  it("caches FX rates in memory and gracefully falls back to USD on error", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ rates: { EUR: 0.92, GBP: 0.79, CAD: 1.38, AUD: 1.54, BRL: 5.8 } }), { status: 200 }),
    );
    const r1 = await getUsdFxRates(fetchMock, 1000);
    const r2 = await getUsdFxRates(fetchMock, 2000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(r1.EUR).toBe(0.92);
    expect(r2.BRL).toBe(5.8);

    clearFxRateCacheForTest();
    const failFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error("network down"));
    const fallback = await getUsdFxRates(failFetch, 1000);
    expect(fallback).toEqual({ USD: 1 });
    expect(resolveDisplayCurrency("EUR", fallback)).toEqual({ currency: "USD", rate: 1 });
  });

  it("formats exact USD without decimals and converts non-USD cleanly", () => {
    expect(formatBumpPrice(17, "USD", 1)).toBe("$17");
    expect(formatBumpPrice(17, "EUR", 0.92)).toBe("€15.64");
    expect(formatBumpPrice(14, "GBP", 0.79)).toBe("£11.06");
  });
});
