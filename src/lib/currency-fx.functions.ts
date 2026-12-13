import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { checkoutMetaIdentifiers } from "./checkout-tracking";
import {
  countryToCurrency,
  getUsdFxRates,
  resolveDisplayCurrency,
  type SupportedCurrency,
} from "./currency-fx";

export interface CheckoutCurrencyPayload {
  country: string | null;
  currency: SupportedCurrency;
  rate: number;
  rates: Partial<Record<SupportedCurrency, number>>;
  fromHeader: boolean;
  metaIdentifiers?: Record<string, string>;
}

export const getCheckoutCurrency = createServerFn({ method: "GET" }).handler(
  async (): Promise<CheckoutCurrencyPayload> => {
    const cfCountry = getRequestHeader("cf-ipcountry")?.trim().toUpperCase() || null;
    const hasHeaderCountry = Boolean(cfCountry && cfCountry !== "XX" && cfCountry !== "T1");
    const requested: SupportedCurrency = hasHeaderCountry ? countryToCurrency(cfCountry) : "USD";
    const rates = await getUsdFxRates();
    const { currency, rate } = resolveDisplayCurrency(requested, rates);
    let metaIdentifiers: Record<string, string> = { site: "ttp" };
    try {
      metaIdentifiers = checkoutMetaIdentifiers(getRequest());
    } catch {
      // ignore if request context is unavailable in unit tests
    }
    return {
      country: hasHeaderCountry ? cfCountry : null,
      currency,
      rate,
      rates,
      fromHeader: hasHeaderCountry,
      metaIdentifiers,
    };
  },
);
