import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const read = (name: string) => readFileSync(`src/site/${name}.html`, "utf8");
const quiz3 = read("quiz-3");
const offer3 = read("offer-3");

/** Every same-site funnel path a page links to (href, or a quoted path in its script). */
function funnelLinks(html: string): string[] {
  return [...html.matchAll(/["'](\/(?:checkout|upsell|offer|quiz)[^"'\s]*)["']/g)].map((m) => m[1] ?? "").filter((l) => l !== "/offer-theme.css");
}

// Regra do dono: a terceira oferta (pt-PT, em euros) vive nas suas próprias páginas e não interfere com as ofertas 1 e 2.
describe("third offer isolation", () => {
  it("sends the quiz to /offer-3 with its own saved state", () => {
    expect(funnelLinks(quiz3)).toEqual(["/offer-3"]);
    expect(quiz3).toContain("'ttp3_offer_state'");
    expect(offer3).toContain("'ttp3_offer_state'");
    for (const page of [quiz3, offer3]) expect(page).not.toMatch(/planfaith_offer|ttt_offer_state/);
  });

  it("links only to its own checkout, never to offer 1 or offer 2", () => {
    expect(funnelLinks(offer3).sort()).toEqual([
      "/checkout-3?tier=abundance",
      "/checkout-3?tier=core",
      "/checkout-3?tier=covenant",
      "/checkout-3?tier=starter",
    ]);
  });

  it("shows the owner's euro prices and measures checkout starts in euros", () => {
    for (const amount of ["27", "47", "77", "100"]) expect(offer3).toContain(`amount: "${amount}"`);
    expect(offer3).toContain("'<p class=\"seed-price\">'+a+' € · pagamento único</p>'");
    expect(offer3).toContain("currency:'EUR'");
    expect(offer3).not.toMatch(/\$'\+a|currency:'USD'/);
  });

  it("records a Portugal-only InitiateCheckout mark after the plan click", () => {
    expect(offer3).toContain("sent=window.__metaTrack('InitiateCheckout',{value:Number(a),currency:'EUR'})===true");
    expect(offer3).toContain("if(sent){ try{ var t=String(Date.now()); localStorage.setItem('ttp3_ic', t); sessionStorage.setItem('ttp3_ic', t); }catch(e){} }");
    expect(offer3).toContain("return true;");
    expect(read("offer")).not.toContain("ttp3_ic");
    expect(read("offer-2")).not.toContain("ttp3_ic");
  });

  it("measures with the same Pixel as the other offers and keeps no scraped leftovers", () => {
    for (const page of [quiz3, offer3]) {
      expect(page).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
      expect(page).toContain("__metaTrack('PageView')");
      expect(page).toContain('<html lang="pt-PT">');
      expect(page).not.toMatch(/ax-sem-rastreador|lovable-badge|__l5e\/events|pt-assets\//);
    }
    expect(offer3).toContain("__metaTrack('ViewContent'");
    expect(offer3).toContain("__metaTrack('InitiateCheckout'");
  });

  it("marks human-support requests as coming from /offer-3", () => {
    expect(offer3).toContain("tr='[Sent from /offer-3]'");
    expect(offer3).toContain("'tsw3_live'");
  });

  it("serves every image and video from this project's own media", () => {
    const pointers = readdirSync("src/assets/offer-3").map((f) => JSON.parse(readFileSync(`src/assets/offer-3/${f}`, "utf8")) as { url: string });
    expect(pointers).toHaveLength(35);
    const used = new Set([...`${quiz3}${offer3}`.matchAll(/\/__l5e\/assets-v1\/[^"'?)\s]+/g)].map((m) => m[0]));
    for (const p of pointers) expect(used.has(p.url)).toBe(true);
  });

  it("leaves the other offers' pages without any offer 3 link", () => {
    for (const name of ["index", "offer", "quiz-2", "offer-2", "upsell", "upsell-2", "upsell-3"]) {
      expect(read(name)).not.toMatch(/checkout-3|offer-3|quiz-3|ttp3_offer_state|ttp3_ic/);
    }
  });
});
