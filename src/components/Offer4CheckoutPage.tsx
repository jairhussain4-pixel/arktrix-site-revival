import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadWhop } from "@whop/elements";
import {
  Checkout,
  CheckoutElement,
  WhopElements,
  type CheckoutPaymentCompletion,
  type CheckoutSetupCompletion,
  type CheckoutWaitlistCompletion,
} from "@whop/elements-react";
import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import { OrderBumpCard } from "@/components/OrderBumpCard";
import { TTP_PIXEL_ID } from "@/lib/purchase-tracking";
import type { CheckoutCurrencyPayload } from "@/lib/currency-fx.functions";
import {
  formatBumpPrice,
  inferCurrencyFromIntl,
  resolveDisplayCurrency,
  type SupportedCurrency,
} from "@/lib/currency-fx";
import {
  FRONT_TIERS,
  buildWhopAttribution,
  collectClientMetaIdentifiers,
  collectTrackingParams,
  computeCheckoutTotal,
  type FrontTierKey,
} from "@/lib/checkout-test-config";
import {
  OFFER4_ORDER_BUMPS,
  OFFER4_PATHS,
  buildOffer4BackUrl,
  buildOffer4CheckoutItems,
  buildOffer4CheckoutMetadata,
  buildOffer4ReturnUrl,
  readOffer4QuizState,
} from "@/lib/offer-4";

// Offer 4 checkout: a faithful copy of the offer 1 checkout page that sells offer 4's own
// plans and returns to offer 4's own upsell pages. Offer 1's page is never edited for this.

// Initialize once outside React component (client-only so SSR defers cleanly with null)
const whopPromise = typeof window !== "undefined" ? loadWhop() : null;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    __metaAutomation?: boolean;
  }
}

function ensureCheckoutMetaPixel(): void {
  if (typeof window === "undefined") return;
  const prod =
    location.hostname === "timetoprosperity.com" ||
    location.hostname === "www.timetoprosperity.com";
  if (!prod || window.__metaAutomation || navigator.webdriver) {
    if (!window.fbq) window.fbq = () => {};
    return;
  }
  if (!window.fbq) {
    const n = function (...args: unknown[]) {
      const fn = n as typeof n & { callMethod?: (...a: unknown[]) => void; queue: unknown[][] };
      if (fn.callMethod) fn.callMethod(...args);
      else fn.queue.push(args);
    } as NonNullable<Window["fbq"]> & {
      push?: unknown;
      loaded?: boolean;
      version?: string;
      queue: unknown[][];
    };
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    window.fbq = n;
    window._fbq = n;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  window.fbq("init", TTP_PIXEL_ID, {}, { agent: "lovable" });
}

function CheckoutSkeleton() {
  return (
    <div
      className="space-y-4 rounded-2xl border border-amber-200/70 bg-[#fbf7ee] p-5 shadow-inner"
      aria-busy="true"
      aria-label="Loading checkout"
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-32 animate-pulse rounded bg-amber-900/15" />
        <div className="h-4 w-16 animate-pulse rounded bg-amber-900/15" />
      </div>
      <div className="h-11 w-full animate-pulse rounded-xl bg-amber-900/10" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-11 animate-pulse rounded-xl bg-amber-900/10" />
        <div className="h-11 animate-pulse rounded-xl bg-amber-900/10" />
      </div>
      <div className="h-24 w-full animate-pulse rounded-xl bg-amber-900/10" />
      <div className="h-12 w-full animate-pulse rounded-xl bg-amber-500/35" />
    </div>
  );
}

export interface Offer4CheckoutPageProps {
  selectedTier: FrontTierKey;
  redirectStatus?: string | undefined;
  prefillEmail?: string | undefined;
  prefillName?: string | undefined;
  loaderData?: CheckoutCurrencyPayload | undefined;
  onNavigate?: ((url: string) => void) | undefined;
}

export function Offer4CheckoutPage({
  selectedTier,
  redirectStatus,
  prefillEmail,
  prefillName,
  loaderData,
  onNavigate,
}: Offer4CheckoutPageProps) {
  const [bump1, setBump1] = useState(false);
  const [bump2, setBump2] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const [displayCurrency, setDisplayCurrency] = useState<{
    currency: SupportedCurrency;
    rate: number;
  }>({
    currency: loaderData?.currency ?? "USD",
    rate: loaderData?.rate ?? 1,
  });
  const firedPaymentsRef = useRef<Set<string>>(new Set());
  const redirectedPaymentsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setHydrated(true);
    ensureCheckoutMetaPixel();
    if (!loaderData?.fromHeader) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const inferred = inferCurrencyFromIntl(navigator.language, tz);
      setDisplayCurrency(resolveDisplayCurrency(inferred, loaderData?.rates ?? { USD: 1 }));
    }
  }, [loaderData]);

  const navigateTo = useCallback(
    (url: string) => {
      if (onNavigate) onNavigate(url);
      else window.location.assign(url);
    },
    [onNavigate],
  );

  const trackingParams = useMemo(() => {
    if (typeof window === "undefined") return {};
    return collectTrackingParams(
      window.location.search,
      document.cookie,
      window.localStorage,
      window.sessionStorage,
    );
  }, [hydrated]);

  const metaIdentifiers = useMemo(() => {
    if (typeof window === "undefined") return loaderData?.metaIdentifiers ?? { site: "ttp" };
    return collectClientMetaIdentifiers(
      trackingParams,
      document.cookie,
      loaderData?.metaIdentifiers,
      navigator.userAgent,
    );
  }, [trackingParams, loaderData, hydrated]);

  const quizState = useMemo(() => {
    if (typeof window === "undefined") return { fromQuiz: false };
    return readOffer4QuizState(window.sessionStorage, window.localStorage);
  }, [hydrated]);

  const resolvedEmail = prefillEmail?.trim() || undefined;
  const resolvedName = prefillName?.trim() || quizState.name;

  const frontSpec = FRONT_TIERS[selectedTier];
  const totalUsd = computeCheckoutTotal(selectedTier, bump1, bump2);
  const cartKey = `${selectedTier}-${bump1}-${bump2}`;

  const items = useMemo(
    () => buildOffer4CheckoutItems(selectedTier, bump1, bump2),
    [selectedTier, bump1, bump2],
  );
  const attribution = useMemo(() => buildWhopAttribution(trackingParams), [trackingParams]);
  const metadata = useMemo(
    () => buildOffer4CheckoutMetadata(selectedTier, bump1, bump2, trackingParams, metaIdentifiers),
    [selectedTier, bump1, bump2, trackingParams, metaIdentifiers],
  );
  const returnUrl = useMemo(() => {
    if (typeof window === "undefined") return `https://timetoprosperity.com${OFFER4_PATHS.upsell1}`;
    return buildOffer4ReturnUrl(window.location.origin, selectedTier, trackingParams);
  }, [selectedTier, trackingParams, hydrated]);

  const toggleBump1 = () => {
    setCheckoutLoading(true);
    setBump1((v) => !v);
  };

  const toggleBump2 = () => {
    setCheckoutLoading(true);
    setBump2((v) => !v);
  };

  const handleBack = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      if (document.referrer && window.history.length > 1) {
        const ref = new URL(document.referrer);
        if (ref.origin === window.location.origin && /^\/offer-4\/?$/.test(ref.pathname)) {
          window.history.back();
          return;
        }
      }
    } catch {
      // ignore invalid referrer URL
    }
    navigateTo(buildOffer4BackUrl(window.location.origin, window.location.search, trackingParams));
  }, [navigateTo, trackingParams]);

  const handleComplete = useCallback(
    (payload: CheckoutPaymentCompletion | CheckoutWaitlistCompletion | CheckoutSetupCompletion) => {
      if (payload.result !== "payment") return;
      const dedupeKey = `ttp_pixel_purchase_${payload.paymentId}`;
      let alreadyFired = firedPaymentsRef.current.has(payload.paymentId);
      if (!alreadyFired) {
        try {
          alreadyFired = window.sessionStorage.getItem(dedupeKey) === "1";
        } catch {
          // ignore storage errors
        }
      }
      if (!alreadyFired) {
        firedPaymentsRef.current.add(payload.paymentId);
        try {
          window.sessionStorage.setItem(dedupeKey, "1");
        } catch {
          // ignore storage errors
        }
        window.fbq?.(
          "track",
          "Purchase",
          {
            value: totalUsd,
            currency: "USD",
            content_ids: items.map((item) => item.plan),
            content_type: "product",
            num_items: items.length,
            order_id: payload.paymentId,
          },
          { eventID: `purchase_${payload.paymentId}` },
        );
      }
      if (!redirectedPaymentsRef.current.has(payload.paymentId)) {
        redirectedPaymentsRef.current.add(payload.paymentId);
        window.setTimeout(() => navigateTo(returnUrl), 250);
      }
    },
    [items, navigateTo, returnUrl, totalUsd],
  );

  return (
    <div className="members-theme dark min-h-screen bg-[#0f1526] text-[#f7efe1]">
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-5">
        <div className="mb-3 flex items-center justify-start">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-[#161e36]/80 px-3 py-1 text-xs font-semibold text-amber-200/85 transition-colors hover:border-amber-400/60 hover:text-amber-100"
          >
            &larr; Back
          </button>
        </div>

        <div className="mb-5 text-center">
          <img src="/logo.png" alt="Time to Prosperity" className="mx-auto mb-3 h-12 w-auto" />
          <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Complete Your Sacred Order
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {frontSpec.title}
          </h1>
          <p className="mt-1 text-sm text-amber-100/75">{frontSpec.summary}</p>
        </div>

        {redirectStatus && redirectStatus !== "succeeded" && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-red-400/50 bg-red-950/60 px-4 py-3 text-sm text-red-100"
          >
            Your previous payment attempt returned status <strong>{redirectStatus}</strong>. No
            charge was completed — please review your details and try again below.
          </div>
        )}

        {/* Order Bumps (both unchecked by default) */}
        <section aria-label="One-time order bumps" className="mb-5 space-y-3.5">
          {OFFER4_ORDER_BUMPS.map((bump, idx) => {
            const checked = idx === 0 ? bump1 : bump2;
            const onToggle = idx === 0 ? toggleBump1 : toggleBump2;
            const formattedPrice = formatBumpPrice(
              bump.price,
              displayCurrency.currency,
              displayCurrency.rate,
            );
            const formattedOriginal = formatBumpPrice(
              bump.originalPrice,
              displayCurrency.currency,
              displayCurrency.rate,
            );
            return (
              <OrderBumpCard
                key={bump.id}
                bump={bump}
                checked={checked}
                formattedPrice={formattedPrice}
                formattedOriginal={formattedOriginal}
                onToggle={onToggle}
              />
            );
          })}
          {displayCurrency.currency !== "USD" && (
            <p className="text-center text-xs text-amber-100/65">
              Prices shown in your local currency — exact total confirmed in checkout below.
            </p>
          )}
        </section>

        {/* Whop Embedded Checkout Element */}
        <section
          aria-label="Payment details"
          className="rounded-2xl border border-amber-300/40 bg-[#fbf7ee] p-3 text-[#1a1206] shadow-2xl sm:p-5"
        >
          {hydrated ? (
            <div className="relative min-h-[360px]">
              {checkoutLoading && (
                <div className="absolute inset-0 z-10 bg-[#fbf7ee]">
                  <CheckoutSkeleton />
                </div>
              )}
              <WhopElements
                elements={whopPromise}
                appearance={{
                  theme: {
                    appearance: "light",
                    accentColor: "gold",
                    grayColor: "sand",
                  },
                }}
              >
                <Checkout
                  key={cartKey}
                  items={items}
                  attribution={attribution}
                  metadata={metadata}
                  returnUrl={returnUrl}
                  onComplete={handleComplete}
                  onLoadingChange={setCheckoutLoading}
                  fallback={<CheckoutSkeleton />}
                >
                  <CheckoutElement
                    {...(resolvedEmail ? { buyerEmail: resolvedEmail } : {})}
                    {...(resolvedName
                      ? { defaultValues: { billingDetails: { name: resolvedName } } }
                      : {})}
                  />
                </Checkout>
              </WhopElements>
            </div>
          ) : (
            <CheckoutSkeleton />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-amber-900/10 pt-3 text-xs font-semibold text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-700" aria-hidden /> 256-bit SSL Encrypted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" aria-hidden /> 7-Day Money-Back
              Guarantee
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
