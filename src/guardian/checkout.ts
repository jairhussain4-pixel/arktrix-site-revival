/**
 * Guardian offer — centralized checkout & destination URLs.
 *
 * Replace each placeholder below with your Whop checkout URL.
 * While a value starts with "#", accept buttons on upsell pages keep linking
 * to the next /guardian/* step so you can preview the whole funnel end-to-end.
 * Once replaced with an https:// URL, clicking the buy/accept button redirects
 * straight to Whop.
 */

export const GUARDIAN_CHECKOUT = {
  /** Front VSL A — "The Guardian" ($17) */
  CHECKOUT_FRONT_GUARDIAN: "#CHECKOUT_FRONT_GUARDIAN",
  /** Front VSL B — "The 13 Sealed Words" ($17) */
  CHECKOUT_FRONT_13_SEALED_WORDS: "#CHECKOUT_FRONT_13_SEALED_WORDS",
  /** Upsell 1 — "Daily Strength" ($67) / Shield / Ups1-appsell */
  CHECKOUT_UPSELL_1: "#CHECKOUT_UPSELL_1",
  /** Upsell 2 — "Life Direction" ($87) / Vision / Ups2-appsell */
  CHECKOUT_UPSELL_2: "#CHECKOUT_UPSELL_2",
  /** Upsell 3 — "Better Connections" ($197) / Connection / Ups3-appsell */
  CHECKOUT_UPSELL_3: "#CHECKOUT_UPSELL_3",
  /** Upsell 4 — "The Life I Choose" ($77) */
  CHECKOUT_UPSELL_4: "#CHECKOUT_UPSELL_4",
  /** Upsell 5 — "Heavens Code" ($38.01) */
  CHECKOUT_UPSELL_5: "#CHECKOUT_UPSELL_5",
  /** Upsell 6 — "The Guardian" ($26.01) */
  CHECKOUT_UPSELL_6: "#CHECKOUT_UPSELL_6",
  /** Upsell 7 — "The 7 Amens of the Early" ($257.90) */
  CHECKOUT_UPSELL_7: "#CHECKOUT_UPSELL_7",
  /** Thank-you page — Members area button */
  MEMBERS_AREA: "#MEMBERS_AREA",
} as const;
