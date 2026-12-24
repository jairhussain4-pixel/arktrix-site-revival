import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SACRED_FALLBACK_CHECKOUTS } from "../sacred-test-checkout";
import {
  isSacredUpsellCheckoutSlug,
  isSacredUpsellCheckoutUrl,
  SACRED_UPSELL_CHECKOUTS,
  SACRED_UPSELL_RETURN_PATHS,
} from "../sacred-test-upsell-checkout";

const read = (path: string) => readFileSync(path, "utf8");
const offer1 = {
  upsell: read("src/site/upsell.html"),
  upsell2: read("src/site/upsell-2.html"),
  upsell3: read("src/site/upsell-3.html"),
  vip: read("src/site/vip-blessing.html"),
};
const sacred = {
  upsell: read("public/sacred-test/upsell/index.html"),
  upsell2: read("public/sacred-test/upsell-2/index.html"),
  upsell3: read("public/sacred-test/upsell-3/index.html"),
  vip: read("public/sacred-test/vip-blessing/index.html"),
  members: read("public/sacred-test/members/index.html"),
};

function funnelLinks(html: string): string[] {
  return [
    ...html.matchAll(
      /["'](\/(?:sacred-test\/)?(?:checkout|upsell(?:-2|-3)?|members|vip-blessing)(?:\/[^"'\s]*)?)["']/g,
    ),
  ]
    .map((m) => m[1] ?? "")
    .filter((link) => !/\.(?:jpg|jpeg|png|webp|mp4|css)$/i.test(link));
}

describe("Sacred Test upsell isolation", () => {
  it("keeps Offer 1 upsell and VIP pages on Offer 1 routes", () => {
    expect(offer1.upsell).toContain('href="/checkout/97"');
    expect(offer1.upsell).toContain('href="/checkout/147"');
    expect(offer1.upsell).toContain('href="/upsell-2"');
    expect(offer1.upsell2).toContain('href="/checkout/sanctuary"');
    expect(offer1.upsell2).toContain('href="/upsell-3"');
    expect(offer1.upsell3).toContain('href="/checkout/seals"');
    expect(offer1.upsell3).toContain('href="/members"');
    expect(offer1.vip).toContain("window.pfWithTracking('/checkout/' + tier)");
    expect(offer1.vip).toContain('href="/members"');
    for (const html of Object.values(offer1)) {
      expect(html).not.toContain("/sacred-test/");
    }
  });

  it("chains Sacred Test upsells 1 → 2 → 3 → members, like Offer 1", () => {
    expect(funnelLinks(sacred.upsell).sort()).toEqual([
      "/sacred-test/checkout/147",
      "/sacred-test/checkout/97",
      "/sacred-test/members/",
      "/sacred-test/upsell-2",
    ]);
    expect([...new Set(funnelLinks(sacred.upsell2))].sort()).toEqual([
      "/sacred-test/checkout/sanctuary",
      "/sacred-test/upsell-3",
    ]);
    expect(funnelLinks(sacred.upsell3).sort()).toEqual([
      "/sacred-test/checkout/seals",
      "/sacred-test/members/",
    ]);
    expect(sacred.vip).toContain("window.pfWithTracking('/sacred-test/checkout/' + tier)");
    expect(sacred.vip).toContain('href="/sacred-test/members/"');
    expect(sacred.members).toContain('href="/sacred-test/vip-blessing"');
    expect(sacred.upsell3).toContain("document.querySelectorAll('.up-yes, a.no')");
    expect(sacred.upsell).toContain("document.querySelectorAll('a.x')");
  });

  it("never sends Sacred Test buyers to Offer 1 checkout or upsell routes", () => {
    for (const html of [
      sacred.upsell,
      sacred.upsell2,
      sacred.upsell3,
      sacred.vip,
      sacred.members,
    ]) {
      expect(html).not.toMatch(
        /href="\/(?:checkout|upsell|upsell-2|upsell-3|members|vip-blessing)(?:\/|"|\?)/,
      );
      expect(html).not.toMatch(/['"]\/checkout\/(?:97|147|sanctuary|seals|vip-)/);
      expect(html).not.toContain("plan_WXcf2OYijLKtU");
      expect(html).not.toContain("plan_8ApC5jnLO3ju0");
      expect(html).not.toContain("plan_yhvNQ1cocidie");
      expect(html).not.toContain("plan_1ArwmiwXk9uAo");
      expect(html).not.toContain("plan_9k9neLyKigznZ");
    }
  });

  it("hosts Offer 1 VSL copies under the Sacred Test slug and keeps VIP prices", () => {
    expect(sacred.upsell).toContain('src="/sacred-test/upsell/upsell_vsl.mp4"');
    expect(sacred.upsell2).toContain('src="/sacred-test/upsell-2/upsell2_vsl.mp4"');
    expect(sacred.upsell3).toContain('src="/sacred-test/upsell-3/upsell3_vsl.mp4"');
    expect(sacred.vip).toContain('src="/sacred-test/vip/vip-vsl.mp4"');
    expect(sacred.upsell).not.toContain("/__l5e/");
    expect(sacred.upsell2).not.toContain("/__l5e/");
    expect(sacred.upsell3).not.toContain("/__l5e/");
    expect(offer1.upsell).toContain(
      "/__l5e/assets-v1/0c229ad4-0b86-4e33-9ee4-2f913ecc95e1/upsell_vsl.mp4",
    );
    expect(sacred.vip).toContain("$147");
    expect(sacred.vip).toContain("$197");
    expect(sacred.vip).toContain("$297");
    expect(existsSync("public/sacred-test/upsell/upsell_vsl.mp4")).toBe(true);
    expect(existsSync("public/sacred-test/upsell-2/upsell2_vsl.mp4")).toBe(true);
    expect(existsSync("public/sacred-test/upsell-3/upsell3_vsl.mp4")).toBe(true);
    expect(existsSync("public/sacred-test/vip/vip-vsl.mp4")).toBe(true);
    expect(existsSync("public/sacred-test/upsell/sanctuary_phone.jpg")).toBe(true);
  });

  it("sends cloned Sacred Test checkouts to their own Whop URLs, never Offer 1", () => {
    expect(SACRED_UPSELL_CHECKOUTS).toEqual({
      "97": "https://whop.com/checkout/ch_4KBwwi65Zr2JjTX/",
      "147": "https://whop.com/checkout/ch_NDVZ1GWmJUwvCWx/",
      sanctuary: "https://whop.com/checkout/ch_lqt5g3hJUB8NqGJ/",
      seals: "https://whop.com/checkout/ch_GpOWlWtT3LTsdqR/",
      "vip-147": "https://whop.com/checkout/ch_Vn95vAC86WpSLgI/",
      "vip-197": "https://whop.com/checkout/ch_NUgF7ZC9UUyPJ37/",
      "vip-297": "https://whop.com/checkout/ch_xRghRj4EqixrfaA/",
    });
    const offer1Checkouts = new Set([
      ...Object.values(SACRED_FALLBACK_CHECKOUTS),
      "https://whop.com/checkout/ch_kBsvCD9v1MPmEof",
    ]);
    for (const [slug, url] of Object.entries(SACRED_UPSELL_CHECKOUTS)) {
      expect(isSacredUpsellCheckoutSlug(slug)).toBe(true);
      expect(isSacredUpsellCheckoutUrl(url)).toBe(true);
      expect(offer1Checkouts.has(url)).toBe(false);
      expect(SACRED_UPSELL_RETURN_PATHS[slug]).toMatch(/^\/sacred-test\//);
    }
    expect(SACRED_UPSELL_RETURN_PATHS["97"]).toBe("/sacred-test/upsell-2");
    expect(SACRED_UPSELL_RETURN_PATHS["147"]).toBe("/sacred-test/upsell-2");
    expect(SACRED_UPSELL_RETURN_PATHS.sanctuary).toBe("/sacred-test/upsell-3");
    expect(SACRED_UPSELL_RETURN_PATHS.seals).toBe("/sacred-test/members/");
    expect(SACRED_UPSELL_RETURN_PATHS["vip-147"]).toBe("/sacred-test/members/");
    expect(read("src/lib/sacred-test-checkout.ts")).toContain(
      "redirect_url: `${SITE}/sacred-test/upsell?seed=${seed}`",
    );
  });
});
