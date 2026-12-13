import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadWhop } from "@whop/elements";
import { WhopElements, Checkout, CheckoutElement, type CheckoutPaymentCompletion, type CheckoutSetupCompletion, type CheckoutWaitlistCompletion } from "@whop/elements-react";
import { Check, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { TTP_PIXEL_ID } from "@/lib/purchase-tracking";
import {
  FRONT_TIERS,
  ORDER_BUMPS,
  buildCheckoutItems,
  buildCheckoutMetadata,
  buildUpsellReturnUrl,
  buildWhopAttribution,
  collectTrackingParams,
  computeCheckoutTotal,
  normalizeTier,
  type FrontTierKey,
} from "@/lib/checkout-test-config";

// Initialize once outside React component (client-only so SSR defers cleanly with null)
const whopPromise = typeof window !== "undefined" ? loadWhop() : null;

const TIER_ORDER: readonly FrontTierKey[] = ["starter", "core", "abundance", "covenant"];

export const Route = createFileRoute("/checkout-test")({
  validateSearch: (search: Record<string, unknown>) => ({
    tier: normalizeTier(search["tier"]),
    status: typeof search["status"] === "string" ? search["status"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Test Checkout — Time to Prosperity" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#141a2e" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Nunito+Sans:wght@400;600;700;800&display=swap" },
    ],
  }),
  component: CheckoutTestPage,
});

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

function ensureMetaPixel(): void {
  if (typeof window === "undefined") return;
  const prod = location.hostname === "timetoprosperity.com" || location.hostname === "www.timetoprosperity.com";
  if (!prod) {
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
    <div className="space-y-4 rounded-2xl border border-amber-200/70 bg-[#fbf7ee] p-5 shadow-inner" aria-busy="true" aria-label="Loading checkout">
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

function CheckoutTestPage() {
  const { tier: searchTier, status: redirectStatus } = Route.useSearch();
  const navigate = useNavigate({ from: "/checkout-test" });

  const [selectedTier, setSelectedTier] = useState<FrontTierKey>(searchTier);
  const [bump1, setBump1] = useState(false);
  const [bump2, setBump2] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const firedPaymentsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setSelectedTier(searchTier);
  }, [searchTier]);

  useEffect(() => {
    setHydrated(true);
    ensureMetaPixel();
  }, []);

  const trackingParams = useMemo(() => {
    if (typeof window === "undefined") return {};
    return collectTrackingParams(window.location.search, document.cookie, window.localStorage, window.sessionStorage);
  }, [hydrated]);

  const frontSpec = FRONT_TIERS[selectedTier];
  const totalUsd = computeCheckoutTotal(selectedTier, bump1, bump2);
  const cartKey = `${selectedTier}-${bump1}-${bump2}`;

  const items = useMemo(() => buildCheckoutItems(selectedTier, bump1, bump2), [selectedTier, bump1, bump2]);
  const attribution = useMemo(() => buildWhopAttribution(trackingParams), [trackingParams]);
  const metadata = useMemo(() => buildCheckoutMetadata(selectedTier, bump1, bump2), [selectedTier, bump1, bump2]);
  const returnUrl = useMemo(() => {
    if (typeof window === "undefined") return "https://timetoprosperity.com/upsell";
    return buildUpsellReturnUrl(window.location.origin, selectedTier, trackingParams);
  }, [selectedTier, trackingParams, hydrated]);

  const handleSelectTier = (nextTier: FrontTierKey) => {
    if (nextTier === selectedTier) return;
    setCheckoutLoading(true);
    setSelectedTier(nextTier);
    void navigate({ search: (prev) => ({ ...prev, tier: nextTier, status: undefined }), replace: true });
  };

  const toggleBump1 = () => {
    setCheckoutLoading(true);
    setBump1((v) => !v);
  };

  const toggleBump2 = () => {
    setCheckoutLoading(true);
    setBump2((v) => !v);
  };

  const handleComplete = useCallback(
    (payload: CheckoutPaymentCompletion | CheckoutWaitlistCompletion | CheckoutSetupCompletion) => {
      if (payload.result !== "payment") return;
      if (!firedPaymentsRef.current.has(payload.paymentId)) {
        firedPaymentsRef.current.add(payload.paymentId);
        window.fbq?.("track", "Purchase", { value: totalUsd, currency: "USD" }, { eventID: `purchase_${payload.paymentId}` });
      }
    },
    [totalUsd],
  );

  return (
    <div className="members-theme dark min-h-screen bg-[#0f1526] text-[#f7efe1]">
      {/* Dev Tier-Switcher Bar */}
      <div className="border-b border-amber-400/25 bg-[#0a0f1d] px-4 py-2.5">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300/90">
            Test Mode · Tier Switcher
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select front-end tier">
            {TIER_ORDER.map((key) => {
              const spec = FRONT_TIERS[key];
              const active = selectedTier === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTier(key)}
                  className={
                    active
                      ? "rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-[#1a1206] shadow-glow"
                      : "rounded-full border border-amber-400/30 bg-[#161e36] px-3 py-1 text-xs font-semibold text-amber-100/80 hover:border-amber-400/70"
                  }
                >
                  {spec.label} (${spec.price})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 pb-16 pt-6">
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
            Your previous payment attempt returned status <strong>{redirectStatus}</strong>. No charge was completed — please review your details and try again below.
          </div>
        )}

        {/* Order Summary Header */}
        <section
          aria-label="Order summary"
          className="mb-5 rounded-2xl border border-amber-400/35 bg-[#172038] p-4 shadow-glow sm:p-5"
        >
          <div className="flex items-center justify-between border-b border-amber-400/20 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300/80">Order Summary</p>
              <p className="font-display text-xl font-bold text-white">{frontSpec.title}</p>
            </div>
            <p className="text-lg font-extrabold tabular-nums text-amber-300">${frontSpec.price}.00</p>
          </div>

          {(bump1 || bump2) && (
            <ul className="space-y-2 border-b border-amber-400/20 py-3 text-sm">
              {bump1 && (
                <li className="flex items-center justify-between text-amber-100">
                  <span>+ Chains Broken &amp; Still Waters</span>
                  <span className="font-bold tabular-nums text-amber-300">$17.00</span>
                </li>
              )}
              {bump2 && (
                <li className="flex items-center justify-between text-amber-100">
                  <span>+ Restored Hearts</span>
                  <span className="font-bold tabular-nums text-amber-300">$14.00</span>
                </li>
              )}
            </ul>
          )}

          <div className="flex items-center justify-between pt-3">
            <span className="text-sm font-bold uppercase tracking-wider text-amber-100/90">Total Due Today</span>
            <span className="font-display text-3xl font-bold tabular-nums text-amber-300">${totalUsd}.00</span>
          </div>
        </section>

        {/* Order Bumps */}
        <section aria-label="One-time order bumps" className="mb-5 space-y-3.5">
          {ORDER_BUMPS.map((bump, idx) => {
            const checked = idx === 0 ? bump1 : bump2;
            const onToggle = idx === 0 ? toggleBump1 : toggleBump2;
            return (
              <label
                key={bump.id}
                className={
                  checked
                    ? "block cursor-pointer rounded-2xl border-2 border-dashed border-[#f3c34e] bg-[#fbf7ee] p-4 text-[#1d140a] shadow-[0_0_24px_rgba(243,195,78,0.28)] transition-all"
                    : "block cursor-pointer rounded-2xl border-2 border-dashed border-amber-400/50 bg-[#fdfaf2] p-4 text-[#1d140a] transition-all hover:border-[#f3c34e]"
                }
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-block rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-900">
                    {bump.badge}
                  </span>
                  <span className="text-xs font-semibold text-stone-500">
                    Reg. <s className="text-stone-400">${bump.originalPrice}</s>{" "}
                    <strong className="text-sm font-extrabold text-amber-800">${bump.price}</strong>
                  </span>
                </div>

                <div className="flex items-start gap-3">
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
                        ? "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700 bg-amber-600 text-white"
                        : "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700/60 bg-white"
                    }
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold leading-snug text-[#1a1206] sm:text-base">{bump.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-700 sm:text-sm">{bump.copy}</p>
                  </div>
                </div>
              </label>
            );
          })}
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
                  <CheckoutElement />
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
              <ShieldCheck className="h-3.5 w-3.5 text-amber-700" aria-hidden /> 7-Day Money-Back Guarantee
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
