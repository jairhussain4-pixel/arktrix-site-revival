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
import { Check, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { ensureCheckoutMetaPixel } from "@/components/EmbeddedCheckoutPage";
import type { CheckoutCurrencyPayload } from "@/lib/currency-fx.functions";
import {
  formatBumpPrice,
  inferCurrencyFromIntl,
  resolveDisplayCurrency,
  type SupportedCurrency,
} from "@/lib/currency-fx";
import {
  buildWhopAttribution,
  collectClientMetaIdentifiers,
  collectTrackingParams,
  type FrontTierKey,
} from "@/lib/checkout-test-config";
import {
  ES_FRONT_TIERS,
  ES_ORDER_BUMPS,
  buildEsCheckoutItems,
  buildEsCheckoutMetadata,
  buildEsOfferBackUrl,
  buildEsUpsellReturnUrl,
  computeEsCheckoutTotal,
  readEsQuizOfferState,
  type EsOrderBumpSpec,
} from "@/lib/es-checkout";

const whopPromise = typeof window !== "undefined" ? loadWhop() : null;

function EsCheckoutSkeleton() {
  return (
    <div
      className="space-y-4 rounded-2xl border border-amber-200/70 bg-[#fbf7ee] p-5 shadow-inner"
      aria-busy="true"
      aria-label="Cargando el pago"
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

interface EsOrderBumpCardProps {
  bump: EsOrderBumpSpec;
  checked: boolean;
  formattedPrice: string;
  formattedOriginal: string;
  onToggle: () => void;
}

function EsOrderBumpCard({
  bump,
  checked,
  formattedPrice,
  formattedOriginal,
  onToggle,
}: EsOrderBumpCardProps) {
  return (
    <label
      className={
        checked
          ? "block cursor-pointer rounded-2xl border-2 border-dashed border-[#f3c34e] bg-[#fbf7ee] p-3.5 text-[#1d140a] shadow-[0_0_24px_rgba(243,195,78,0.28)] transition-all sm:p-4"
          : "block cursor-pointer rounded-2xl border-2 border-dashed border-amber-400/50 bg-[#fdfaf2] p-3.5 text-[#1d140a] transition-all hover:border-[#f3c34e] sm:p-4"
      }
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 sm:px-2.5 sm:tracking-widest">
          {bump.badge}
        </span>
        <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-stone-500">
          Antes <s className="text-stone-400">{formattedOriginal}</s>{" "}
          <strong className="text-sm font-extrabold text-amber-800">+{formattedPrice}</strong>
        </span>
      </div>

      <div className="flex items-start gap-2.5 sm:gap-3.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="sr-only"
          aria-label={bump.title}
        />
        <span
          aria-hidden
          className={
            checked
              ? "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700 bg-amber-600 text-white"
              : "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700/60 bg-white"
          }
        >
          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </span>

        <img
          src={bump.imageUrl}
          alt={bump.imageAlt}
          width={64}
          height={64}
          decoding="async"
          className="h-14 w-14 shrink-0 rounded-lg border border-amber-400/30 object-cover shadow-sm sm:h-16 sm:w-16"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-snug text-[#1a1206] sm:text-base">
            ¡Sí! Añade {bump.name} —{" "}
            <span className="whitespace-nowrap">Solo {formattedPrice}</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-700 sm:text-sm">{bump.copy}</p>
        </div>
      </div>
    </label>
  );
}

export interface EsCheckoutPageProps {
  selectedTier: FrontTierKey;
  redirectStatus?: string | undefined;
  prefillEmail?: string | undefined;
  prefillName?: string | undefined;
  loaderData?: CheckoutCurrencyPayload | undefined;
  onNavigate?: ((url: string) => void) | undefined;
}

export function EsCheckoutPage({
  selectedTier,
  redirectStatus,
  prefillEmail,
  prefillName,
  loaderData,
  onNavigate,
}: EsCheckoutPageProps) {
  const [bump1, setBump1] = useState(false);
  const [bump2, setBump2] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const [displayCurrency, setDisplayCurrency] = useState<{ currency: SupportedCurrency; rate: number }>({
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
    return collectTrackingParams(window.location.search, document.cookie, window.localStorage, window.sessionStorage);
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
    return readEsQuizOfferState(window.sessionStorage, window.localStorage);
  }, [hydrated]);

  const resolvedEmail = prefillEmail?.trim() || undefined;
  const resolvedName = prefillName?.trim() || quizState.name;

  const frontSpec = ES_FRONT_TIERS[selectedTier];
  const totalUsd = computeEsCheckoutTotal(selectedTier, bump1, bump2);
  const cartKey = `es-${selectedTier}-${bump1}-${bump2}`;

  const items = useMemo(() => buildEsCheckoutItems(selectedTier, bump1, bump2), [selectedTier, bump1, bump2]);
  const attribution = useMemo(() => buildWhopAttribution(trackingParams), [trackingParams]);
  const metadata = useMemo(
    () => buildEsCheckoutMetadata(selectedTier, bump1, bump2, trackingParams, metaIdentifiers),
    [selectedTier, bump1, bump2, trackingParams, metaIdentifiers],
  );
  const returnUrl = useMemo(() => {
    if (typeof window === "undefined") return "https://timetoprosperity.com/es/upsell";
    return buildEsUpsellReturnUrl(window.location.origin, selectedTier, trackingParams);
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
        if (ref.origin === window.location.origin && /^\/es\/offer\/?$/.test(ref.pathname)) {
          window.history.back();
          return;
        }
      }
    } catch {
      // ignore invalid referrer URL
    }
    navigateTo(buildEsOfferBackUrl(window.location.origin, window.location.search, trackingParams));
  }, [navigateTo, trackingParams]);

  const handleComplete = useCallback(
    (payload: CheckoutPaymentCompletion | CheckoutWaitlistCompletion | CheckoutSetupCompletion) => {
      if (payload.result !== "payment") return;
      const dedupeKey = `ttp_es_pixel_purchase_${payload.paymentId}`;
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
            &larr; Volver
          </button>
        </div>

        <div className="mb-5 text-center">
          <img src="/es/logo.png" alt="Tiempo de Prosperar" className="mx-auto mb-3 h-12 w-auto" />
          <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Completa Tu Orden Sagrada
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
            Tu intento de pago anterior devolvió el estado <strong>{redirectStatus}</strong>. No se realizó ningún cargo — por favor revisa tus datos e inténtalo de nuevo abajo.
          </div>
        )}

        <section aria-label="Ofertas especiales únicas" className="mb-5 space-y-3.5">
          {ES_ORDER_BUMPS.map((bump, idx) => {
            const checked = idx === 0 ? bump1 : bump2;
            const onToggle = idx === 0 ? toggleBump1 : toggleBump2;
            const formattedPrice = formatBumpPrice(bump.price, displayCurrency.currency, displayCurrency.rate);
            const formattedOriginal = formatBumpPrice(bump.originalPrice, displayCurrency.currency, displayCurrency.rate);
            return (
              <EsOrderBumpCard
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
              Precios mostrados en tu moneda local — el total exacto se confirma abajo al pagar.
            </p>
          )}
        </section>

        <section
          aria-label="Detalles de pago"
          className="rounded-2xl border border-amber-300/40 bg-[#fbf7ee] p-3 text-[#1a1206] shadow-2xl sm:p-5"
        >
          {hydrated ? (
            <div className="relative min-h-[360px]">
              {checkoutLoading && (
                <div className="absolute inset-0 z-10 bg-[#fbf7ee]">
                  <EsCheckoutSkeleton />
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
                  fallback={<EsCheckoutSkeleton />}
                >
                  <CheckoutElement
                    {...(resolvedEmail ? { buyerEmail: resolvedEmail } : {})}
                    {...(resolvedName ? { defaultValues: { billingDetails: { name: resolvedName } } } : {})}
                  />
                </Checkout>
              </WhopElements>
            </div>
          ) : (
            <EsCheckoutSkeleton />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-amber-900/10 pt-3 text-xs font-semibold text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-700" aria-hidden /> Cifrado SSL de 256 bits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" aria-hidden /> Garantía de devolución de 7 días
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
