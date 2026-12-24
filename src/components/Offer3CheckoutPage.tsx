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
import { TTP_PIXEL_ID } from "@/lib/purchase-tracking";
import { isAutomatedMetaVisitor } from "@/lib/meta-automation";
import type { CheckoutCurrencyPayload } from "@/lib/currency-fx.functions";
import { buildWhopAttribution, collectClientMetaIdentifiers, collectTrackingParams, type FrontTierKey } from "@/lib/checkout-test-config";
import {
  OFFER3_PATHS,
  OFFER3_TIERS,
  buildOffer3BackUrl,
  buildOffer3CheckoutItems,
  buildOffer3CheckoutMetadata,
  buildOffer3ReturnUrl,
  readOffer3QuizName,
} from "@/lib/offer-3";
import { trackOffer3CheckoutOpen } from "@/lib/offer-3-initiate-checkout";

// Offer 3 checkout (Portugal): Portuguese copy, euro plans, no dollar add-ons, returning to the
// Portuguese upsells. The other offers' checkout pages are never edited for this.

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
  const prod = location.hostname === "timetoprosperity.com" || location.hostname === "www.timetoprosperity.com";
  if (!prod || window.__metaAutomation || isAutomatedMetaVisitor(navigator.userAgent, navigator.webdriver === true)) {
    if (!window.fbq) window.fbq = () => {};
    return;
  }
  if (!window.fbq) {
    const n = function (...args: unknown[]) {
      const fn = n as typeof n & { callMethod?: (...a: unknown[]) => void; queue: unknown[][] };
      if (fn.callMethod) fn.callMethod(...args);
      else fn.queue.push(args);
    } as NonNullable<Window["fbq"]> & { push?: unknown; loaded?: boolean; version?: string; queue: unknown[][] };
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
      aria-label="A carregar o pagamento"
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

export interface Offer3CheckoutPageProps {
  selectedTier: FrontTierKey;
  redirectStatus?: string | undefined;
  prefillEmail?: string | undefined;
  prefillName?: string | undefined;
  loaderData?: CheckoutCurrencyPayload | undefined;
  onNavigate?: ((url: string) => void) | undefined;
}

export function Offer3CheckoutPage({ selectedTier, redirectStatus, prefillEmail, prefillName, loaderData, onNavigate }: Offer3CheckoutPageProps) {
  const [hydrated, setHydrated] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const firedPaymentsRef = useRef<Set<string>>(new Set());
  const redirectedPaymentsRef = useRef<Set<string>>(new Set());
  const spec = OFFER3_TIERS[selectedTier];

  useEffect(() => {
    setHydrated(true);
    ensureCheckoutMetaPixel();
  }, []);

  // Portugal checkout only: PageView on open, plus InitiateCheckout if the
  // /offer-3 plan click did not already record a recent event.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const send = () => {
      trackOffer3CheckoutOpen(spec.price);
    };
    if (!document.visibilityState || document.visibilityState === "visible") {
      send();
      return;
    }
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      send();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [spec.price]);

  const navigateTo = useCallback(
    (url: string) => {
      if (onNavigate) onNavigate(url);
      else window.location.assign(url);
    },
    [onNavigate],
  );

  const trackingParams = useMemo(() => {
    if (typeof window === "undefined") return {};
    return collectTrackingParams(window.location.search, document.cookie, window.localStorage, window.sessionStorage);
  }, [hydrated]);

  const metaIdentifiers = useMemo(() => {
    if (typeof window === "undefined") return loaderData?.metaIdentifiers ?? { site: "ttp" };
    return collectClientMetaIdentifiers(trackingParams, document.cookie, loaderData?.metaIdentifiers, navigator.userAgent);
  }, [trackingParams, loaderData, hydrated]);

  const quizName = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    return readOffer3QuizName(window.sessionStorage, window.localStorage);
  }, [hydrated]);

  const resolvedEmail = prefillEmail?.trim() || undefined;
  const resolvedName = prefillName?.trim() || quizName;

  const items = useMemo(() => buildOffer3CheckoutItems(selectedTier), [selectedTier]);
  const attribution = useMemo(() => buildWhopAttribution(trackingParams), [trackingParams]);
  const metadata = useMemo(() => buildOffer3CheckoutMetadata(selectedTier, trackingParams, metaIdentifiers), [selectedTier, trackingParams, metaIdentifiers]);
  const returnUrl = useMemo(() => {
    if (typeof window === "undefined") return `https://timetoprosperity.com${OFFER3_PATHS.upsell1}`;
    return buildOffer3ReturnUrl(window.location.origin, selectedTier, trackingParams);
  }, [selectedTier, trackingParams, hydrated]);

  const handleBack = useCallback(() => {
    if (typeof window === "undefined") return;
    navigateTo(buildOffer3BackUrl(window.location.origin, window.location.search, trackingParams));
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
        // Same event id as the server-side Purchase, so Meta counts the sale once.
        window.fbq?.(
          "track",
          "Purchase",
          { value: spec.price, currency: "EUR", content_ids: items.map((item) => item.plan), content_type: "product", num_items: items.length, order_id: payload.paymentId },
          { eventID: `purchase_${payload.paymentId}` },
        );
      }
      if (!redirectedPaymentsRef.current.has(payload.paymentId)) {
        redirectedPaymentsRef.current.add(payload.paymentId);
        window.setTimeout(() => navigateTo(returnUrl), 250);
      }
    },
    [items, navigateTo, returnUrl, spec.price],
  );

  return (
    <div className="members-theme dark min-h-screen bg-[#0f1526] text-[#f7efe1]" lang="pt-PT">
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-5">
        <div className="mb-3 flex items-center justify-start">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-[#161e36]/80 px-3 py-1 text-xs font-semibold text-amber-200/85 transition-colors hover:border-amber-400/60 hover:text-amber-100"
          >
            &larr; Voltar
          </button>
        </div>

        <div className="mb-5 text-center">
          <img src="/logo.png" alt="Time to Prosperity" className="mx-auto mb-3 h-12 w-auto" />
          <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Conclua a sua encomenda
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">{spec.title}</h1>
          <p className="mt-1 text-sm text-amber-100/75">{spec.summary}</p>
          <p className="mt-2 text-lg font-bold text-amber-300">{spec.price} € · pagamento único</p>
        </div>

        {redirectStatus && redirectStatus !== "succeeded" && (
          <div role="alert" className="mb-5 rounded-2xl border border-red-400/50 bg-red-950/60 px-4 py-3 text-sm text-red-100">
            A tentativa de pagamento anterior não foi concluída e não foi feita qualquer cobrança. Reveja os seus dados e tente novamente abaixo.
          </div>
        )}

        <section aria-label="Dados de pagamento" className="rounded-2xl border border-amber-300/40 bg-[#fbf7ee] p-3 text-[#1a1206] shadow-2xl sm:p-5">
          {hydrated ? (
            <div className="relative min-h-[360px]">
              {checkoutLoading && (
                <div className="absolute inset-0 z-10 bg-[#fbf7ee]">
                  <CheckoutSkeleton />
                </div>
              )}
              <WhopElements elements={whopPromise} locale="pt" appearance={{ theme: { appearance: "light", accentColor: "gold", grayColor: "sand" } }}>
                <Checkout
                  key={selectedTier}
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
                    {...(resolvedName ? { defaultValues: { billingDetails: { name: resolvedName } } } : {})}
                  />
                </Checkout>
              </WhopElements>
            </div>
          ) : (
            <CheckoutSkeleton />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-amber-900/10 pt-3 text-xs font-semibold text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-700" aria-hidden /> Pagamento seguro e encriptado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" aria-hidden /> Garantia de reembolso de 7 dias
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
