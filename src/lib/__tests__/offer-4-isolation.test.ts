import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { htmlResponse } from "../static-page";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const read = (path: string) => readFileSync(path, "utf8");
const quiz4 = read("src/site/quiz-4.html");
const offer4 = read("src/site/offer-4.html");
const pages = [quiz4, offer4];

const FORBIDDEN = [
  "mylightguide.com",
  "src=clone2",
  "app.planfaith.com",
  "converteai",
  "vturb",
  "6a7de3495ebc77d2dd08bf55",
  "1909212763764731",
  "1328178869180593",
  "6ad7ceeb0cf1e1f9acfa07c7",
  "commas.com",
  "Horizon Access LLC",
  "company-horizon.shop",
];

function funnelLinks(html: string): string[] {
  return [...html.matchAll(/["'](\/(?:checkout|upsell|offer|quiz)[^"'\s]*)["']/g)]
    .map((m) => m[1] ?? "")
    .filter((link) => !link.startsWith("/offer-4/"));
}

function mediaPaths(html: string): string[] {
  return [...html.matchAll(/\/offer-4\/[^"'?\s]+/g)].map((m) => m[0] ?? "");
}

function hostedFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? hostedFiles(path) : [path];
  });
}

function stubMedia(dom: JSDOM) {
  const proto = dom.window.HTMLMediaElement.prototype;
  proto.play = () => Promise.resolve();
  proto.pause = () => {};
  proto.load = () => {};
}

describe("fourth offer isolation", () => {
  it("sends the quiz to /offer-4 with its own saved state", () => {
    expect(quiz4).toContain("var OFFER_PATH = '/offer-4';");
    expect(quiz4).toContain("ttp4_quiz_progress");
    expect(quiz4).toContain("ttp4_offer_state");
    expect(offer4).toContain("ttp4_offer_state");
    expect(offer4).toContain("ttp4_vsl_progress");
    for (const page of pages) {
      expect(page).not.toMatch(/planfaith_offer|ttt_offer_state|ttp3_offer_state|planfaith_quiz_progress|ttt_quiz_progress|ttp3_quiz_progress/);
    }
    expect(funnelLinks(quiz4)).toEqual(["/offer-4"]);
  });

  it("links the four seed buttons to the existing Offer 2 Whop checkout", () => {
    expect(offer4).toContain('"/checkout-2?tier=starter"');
    expect(offer4).toContain('"/checkout-2?tier=core"');
    expect(offer4).toContain('"/checkout-2?tier=abundance"');
    expect(offer4).toContain('"/checkout-2?tier=covenant"');
    expect(offer4).toContain("encodeURIComponent(st.name.trim())");
    expect(funnelLinks(offer4).filter((link) => link.startsWith("/checkout")).sort()).toEqual([
      "/checkout-2?tier=abundance",
      "/checkout-2?tier=core",
      "/checkout-2?tier=covenant",
      "/checkout-2?tier=starter",
    ]);
  });

  it("uses the Jesus gate, native VSL, and this site's Pixel", () => {
    expect(quiz4).toContain("A message from Jesus");
    expect(quiz4).toContain("Jesus is speaking");
    expect(offer4).toContain('<video id="vsl"');
    expect(offer4).toContain("/offer-4/vsl/vsl-offer.mp4");
    expect(offer4).not.toMatch(/<vturb|smartplayer|converteai/i);
    for (const page of pages) {
      expect(page).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
      expect(page).toContain("__metaTrack('PageView')");
    }
  });

  it("contains none of the competitor trackers, domains, or clone locks", () => {
    for (const page of pages) {
      for (const marker of FORBIDDEN) expect(page.toLowerCase()).not.toContain(marker.toLowerCase());
    }
  });

  it("resolves every referenced media file from the isolated public folder", () => {
    const referenced = new Set([...mediaPaths(quiz4), ...mediaPaths(offer4)]);
    expect(referenced.size).toBeGreaterThan(20);
    for (const url of referenced) {
      const file = join("public", url);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
    const hosted = hostedFiles("public/offer-4");
    expect(hosted.length).toBeGreaterThanOrEqual(45);
    for (const file of hosted) expect(statSync(file).size).toBeGreaterThan(0);
  });

  it("serves /quiz-4 and /offer-4 through htmlResponse with Pixel, UTMify persistence, and pull-to-refresh containment", async () => {
    expect(read("src/routes/quiz-4.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.tsx")).toContain("htmlResponse(html)");
    for (const page of pages) {
      const response = htmlResponse(page);
      expect(response.status).toBe(200);
      const html = await response.text();
      expect(html).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
      expect(html).toContain("data-funnel-overscroll");
      expect(html).toContain("overscroll-behavior-y:contain");
      expect(html).toContain("<script data-funnel-tracking>");
      expect(html).toContain("<script data-meta-automation>");
      expect(html).toContain("DJad/hWfwLzPQUXAUO2");
    }
    const injected = await htmlResponse(quiz4).text();
    expect(injected).toContain("ttp4_quiz_progress");
  });

  it("restores quiz progress only from ttp4_quiz_progress", () => {
    const html = quiz4;
    const open = (saved: Record<string, string>) => {
      const dom = new JSDOM(html, {
        url: "https://timetoprosperity.com/quiz-4?utm_source=FB&utm_campaign=KeepMe",
        runScripts: "outside-only",
        pretendToBeVisual: true,
      });
      stubMedia(dom);
      for (const [key, value] of Object.entries(saved)) dom.window.localStorage.setItem(key, value);
      const scripts = [...dom.window.document.querySelectorAll("script")].filter((script) => {
        const text = script.textContent ?? "";
        return text.includes("questions") && text.includes("restoreQuizProgress");
      });
      const pageScript = scripts.at(-1);
      if (!pageScript?.textContent) throw new Error("Missing quiz-4 script");
      dom.window.eval(pageScript.textContent);
      return dom;
    };

    const restored = open({
      ttp4_quiz_progress: JSON.stringify({
        v: 1,
        ts: Date.now(),
        phase: "question",
        name: "Maria",
        current: 4,
        answers: [],
        unlocked: ["mult"],
        balance: 151500,
        shownBalance: 151500,
        sacredDone: true,
        sacredAnswered: true,
      }),
    });
    expect(restored.window.document.getElementById("gate")?.hidden).toBe(true);
    expect(restored.window.document.getElementById("hello")?.textContent).toContain("Maria");
    restored.window.close();

    const foreign = open({
      ttt_quiz_progress: JSON.stringify({
        v: 1,
        ts: Date.now(),
        phase: "question",
        name: "Other",
        current: 6,
        unlocked: [],
      }),
    });
    expect(foreign.window.document.getElementById("gate")?.hidden).toBe(false);
    expect(foreign.window.localStorage.getItem("ttt_quiz_progress")).toContain("Other");
    foreign.window.close();
  });

  it("leaves the other offers' pages without any offer 4 link or storage key", () => {
    for (const name of ["index", "offer", "quiz-2", "offer-2", "quiz-3", "offer-3", "upsell", "upsell-2", "upsell-3"]) {
      const html = read(`src/site/${name}.html`);
      expect(html).not.toMatch(/quiz-4|offer-4|ttp4_quiz_progress|ttp4_offer_state|ttp4_vsl_progress/);
    }
  });
});
