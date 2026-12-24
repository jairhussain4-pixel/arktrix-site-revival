import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SACRED_FALLBACK_CHECKOUTS } from "@/lib/sacred-test-checkout";
import { sacredHtmlResponse } from "@/lib/sacred-test-page";

const pages = [
  "public/sacred-test/index.html",
  "public/sacred-test/seed/index.html",
  "public/sacred-test/members/index.html",
  "public/sacred-test/privacy/index.html",
  "public/sacred-test/terms/index.html",
  "public/sacred-test/upsell/index.html",
  "public/sacred-test/upsell-2/index.html",
  "public/sacred-test/upsell-3/index.html",
  "public/sacred-test/vip-blessing/index.html",
] as const;

describe("Time To Flourish (/sacred-test) isolation", () => {
  it.each(pages)("%s exists, uses domain Pixel + UTMify + Clarity, and strips blocker/UTM-dropper scripts", (path) => {
    expect(existsSync(path)).toBe(true);
    const html = readFileSync(path, "utf8");
    expect(html).toContain("1212348984451105");
    expect(html).toContain("DJad/hWfwLzPQUXAUO2");
    expect(html).toContain("zt0qasaa2a");
    expect(html).not.toContain("data-ax-sem-rastreador");
    expect(html).not.toContain("localStorage.removeItem(\"pf_tracking\")");
    expect(html).not.toContain("var DROP =");
    expect(html).not.toContain("Page not found · GitHub Pages");
    expect(html).not.toMatch(/plan_(?:cHNhwLBNdWVlQ|eqgEjPzsJ5l2y|N2rItVKubU5RX|34CtENTU0Yk0j)/);
  });

  it("does not copy Arktrix extensionless duplicates or __l5e", () => {
    for (const forbidden of [
      "public/sacred-test/_root",
      "public/sacred-test/ttf-privacy",
      "public/sacred-test/ttf-terms",
      "public/sacred-test/__l5e",
    ]) {
      expect(existsSync(forbidden)).toBe(false);
    }
  });

  it("verifies joined VSL, all quiz/offer images, voz media, audios, and PDFs exist on disk", () => {
    const vslPath = "public/sacred-test/thrive/media/seed/vsl.mp4";
    expect(existsSync(vslPath)).toBe(true);
    expect(statSync(vslPath).size).toBe(34895209);

    const quizHtml = readFileSync("public/sacred-test/index.html", "utf8");
    const seedHtml = readFileSync("public/sacred-test/seed/index.html", "utf8");
    const vozJs = readFileSync("public/sacred-test/thrive/media/voz/voz.js", "utf8");

    for (const content of [quizHtml, seedHtml, vozJs]) {
      const refs = content.match(/\/sacred-test\/thrive\/media\/[A-Za-z0-9_.\-/]+\.(?:webp|jpg|jpeg|png|mp4|mp3|js)/g) ?? [];
      expect(refs.length).toBeGreaterThan(0);
      for (const ref of refs) {
        expect(existsSync(`public${ref}`), `Missing asset: public${ref}`).toBe(true);
      }
    }

    for (const audio of [
      "prayer-prosperity",
      "prayer-family",
      "prayer-unity",
      "prayer-morning",
      "prayer-night",
      "prayer-blessing",
    ]) {
      expect(existsSync(`public/sacred-test/members/audio/${audio}.mp3`)).toBe(true);
    }

    for (const pdf of [
      "public/sacred-test/members/files/01-First-Seed-27-50-Sacred-Prayers-and-Bible-Verses-for-Divine-Abundance-EN.pdf",
      "public/sacred-test/members/files/02-Seed-of-Faith-47-100-Sacred-Prayers-and-Bible-Verses-for-Wealth-and-Generational-Blessing-EN.pdf",
      "public/sacred-test/members/files/03-Harvest-Seed-77-150-Sacred-Prayers-and-Bible-Verses-of-Authority-and-Divine-Favor-EN.pdf",
      "public/sacred-test/members/files/04-Legacy-Seed-100-The-Complete-Treasury-of-200-Sacred-Prayers-EN.pdf",
      "public/sacred-test/members/files/05-Faith-and-Abundance-Blueprint-ALL-SEEDS-Complete-Treasury-of-200-Sacred-Prayers-EN.pdf",
      "public/sacred-test/members/files/Bonus-1-The-7-Minute-Morning-Ritual-EN.pdf",
      "public/sacred-test/members/files/Bonus-2-Blessing-of-the-Home-and-Family-EN.pdf",
      "public/sacred-test/members/files/Bonus-3-90-Day-Abundance-Declarations-EN.pdf",
      "public/sacred-test/members/script/Divine-Manifestation-Script-neutral-no-name.pdf",
    ]) {
      expect(existsSync(pdf), `Missing PDF: ${pdf}`).toBe(true);
    }
  });

  it("wires the 4 seed checkouts, preserves flourish_name, email/first_name prefill, and rewrites internal links under /sacred-test/", () => {
    const seedHtml = readFileSync("public/sacred-test/seed/index.html", "utf8");
    const quizHtml = readFileSync("public/sacred-test/index.html", "utf8");
    expect(SACRED_FALLBACK_CHECKOUTS).toEqual({
      "27": "https://whop.com/checkout/ch_7qyIiX725jz8vOo/",
      "47": "https://whop.com/checkout/ch_19gNopZ94yKYVNR/",
      "77": "https://whop.com/checkout/ch_qjzP0Z9YDjAucdj/",
      "100": "https://whop.com/checkout/ch_xBFtN0DWPAubj1S/",
    });
    for (const seed of ["27", "47", "77", "100"] as const) {
      expect(seedHtml).toContain(`/sacred-test/checkout/${seed}`);
      expect(quizHtml).toContain(`/sacred-test/checkout/${seed}`);
    }
    for (const oldId of [
      "ch_kBsvCD9v1MPmEof",
      "ch_PDLKCPsYE5GC4sQ",
      "ch_XDFPBBsOfUIo9Cf",
      "ch_TYetLnsy2FMqlhe",
      "ch_OYupPacERLv7vAt",
      "ch_GxwcBmSZkiThaJm",
      "ch_Jhpm7jMxHQF9Qfl",
      "ch_YGOgWP7zBuSpZXu",
    ]) {
      expect(seedHtml).not.toContain(oldId);
      expect(quizHtml).not.toContain(oldId);
    }
    expect(seedHtml).toContain("flourish_name");
    expect(seedHtml).toContain("addParam(url, 'first_name', nm)");
    expect(seedHtml).toContain("if (prefillEmail) url = addParam(url, 'email', prefillEmail);");
    expect(seedHtml).toContain("/api/public/sacred-test-lead");
    expect(quizHtml).toContain("/api/public/sacred-test-lead");
    expect(seedHtml).not.toMatch(/if\s*\(\s*!prefillEmail\s*\)\s*return url;/);
    expect(seedHtml).toContain("/sacred-test/privacy");
    expect(quizHtml).toContain("/sacred-test/privacy");
    expect(quizHtml).toContain("/sacred-test/terms");
    expect(quizHtml).toContain("/sacred-test/seed");
    expect(quizHtml).not.toMatch(/['"]\/thrive\/seed/);
    expect(quizHtml).not.toMatch(/['"]\/ttf-(?:privacy|terms)/);
  });

  it("wraps HTML with sacredHtmlResponse meta guards and tracking persistence", async () => {
    const res = sacredHtmlResponse("<html><head><title>Test</title></head><body></body></html>");
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("<script data-meta-automation>");
    expect(body).toContain("<script data-funnel-tracking>");
    expect(body).toContain("__sacredTrackedUrl");
  });
});
