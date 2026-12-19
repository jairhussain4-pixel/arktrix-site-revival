import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const quiz2 = readFileSync("src/site/quiz-2.html", "utf8");
const offer2 = readFileSync("src/site/offer-2.html", "utf8");

// Regra do dono: a segunda oferta vive em /quiz-2 e /offer-2 e não interfere em nada com a primeira.
describe("second offer isolation", () => {
  it("sends the quiz to /offer-2 and never to the first offer", () => {
    expect(quiz2).toContain("var OFFER_PATH = '/offer-2';");
    expect(quiz2).not.toMatch(/['"]\/offer['"?]/);
    expect(quiz2).not.toContain("planfaith_offer");
  });

  it("never links to the first offer's checkouts or upsells", () => {
    for (const page of [quiz2, offer2]) {
      expect(page).not.toMatch(/\/checkout[/?"']/);
      expect(page).not.toContain("/upsell");
    }
  });

  it("measures with the same Pixel as the first offer", () => {
    for (const page of [quiz2, offer2]) expect(page).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
  });
});
