import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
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
}

export const getCheckoutCurrency = createServerFn({ method: "GET" }).handler(
  async (): Promise<CheckoutCurrencyPayload> => {
    const cfCountry = getRequestHeader("cf-ipcountry")?.trim().toUpperCase() || null;
    const hasHeaderCountry = Boolean(cfCountry && cfCountry !== "XX" && cfCountry !== "T1");
    const requested: SupportedCurrency = hasHeaderCountry ? countryToCurrency(cfCountry) : "USD";
    const rates = await getUsdFxRates();
    const { currency, rate } = resolveDisplayCurrency(requested, rates);
    return {
      country: hasHeaderCountry ? cfCountry : null,
      currency,
      rate,
      rates,
      fromHeader: hasHeaderCountry,
    };
  },
);
