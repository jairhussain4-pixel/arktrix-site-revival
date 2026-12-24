/**
 * Sacred Test upsell / VIP Whop checkouts.
 * These links belong only to /sacred-test. Offer 1 checkouts return buyers to Offer 1.
 */
export const SACRED_UPSELL_CHECKOUTS: Readonly<Record<string, string>> = {
  "97": "https://whop.com/checkout/ch_4KBwwi65Zr2JjTX/",
  "147": "https://whop.com/checkout/ch_NDVZ1GWmJUwvCWx/",
  sanctuary: "https://whop.com/checkout/ch_lqt5g3hJUB8NqGJ/",
  seals: "https://whop.com/checkout/ch_GpOWlWtT3LTsdqR/",
  "vip-147": "https://whop.com/checkout/ch_Vn95vAC86WpSLgI/",
  "vip-197": "https://whop.com/checkout/ch_NUgF7ZC9UUyPJ37/",
  "vip-297": "https://whop.com/checkout/ch_xRghRj4EqixrfaA/",
};

/** After payment, each cloned checkout returns the buyer to the next Sacred Test step. */
export const SACRED_UPSELL_RETURN_PATHS: Readonly<Record<string, string>> = {
  "97": "/sacred-test/upsell-2",
  "147": "/sacred-test/upsell-2",
  sanctuary: "/sacred-test/upsell-3",
  seals: "/sacred-test/members/",
  "vip-147": "/sacred-test/members/",
  "vip-197": "/sacred-test/members/",
  "vip-297": "/sacred-test/members/",
};

export type SacredUpsellCheckoutSlug = keyof typeof SACRED_UPSELL_CHECKOUTS;

export function isSacredUpsellCheckoutSlug(value: string): value is SacredUpsellCheckoutSlug {
  return Object.hasOwn(SACRED_UPSELL_CHECKOUTS, value);
}

export function isSacredUpsellCheckoutUrl(url: string): boolean {
  return /^https:\/\/whop\.com\/checkout\/ch_[A-Za-z0-9]+\/?$/.test(url);
}
