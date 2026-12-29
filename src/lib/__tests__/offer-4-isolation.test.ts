import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { htmlResponse } from "../static-page";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const read = (path: string) => readFileSync(path, "utf8");
const quiz4 = read("src/site/quiz-4.html");
const offer4 = read("src/site/offer-4.html");
const upsell4 = read("src/site/offer-4-upsell.html");
const upsell42 = read("src/site/offer-4-upsell-2.html");
const upsell43 = read("src/site/offer-4-upsell-3.html");
const vip4 = read("src/site/offer-4-vip-blessing.html");
const pages = [quiz4, offer4];
const upsellPages = [upsell4, upsell42, upsell43, vip4];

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

function offer4FunnelLinks(html: string): string[] {
  return [
    ...html.matchAll(/["'](\/(?:checkout-4(?:\/[^"'\s]*)?|offer-4\/upsell(?:-[23])?))["']/g),
  ].map((m) => m[1] ?? "");
}

function mediaPaths(html: string): string[] {
  return [...html.matchAll(/\/offer-4\/[^"'?\s]+\.(?:mp4|mp3|jpg|jpeg|png|webp)/g)].map(
    (m) => m[0] ?? "",
  );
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
      expect(page).not.toMatch(
        /planfaith_offer|ttt_offer_state|ttp3_offer_state|planfaith_quiz_progress|ttt_quiz_progress|ttp3_quiz_progress/,
      );
    }
    expect(funnelLinks(quiz4)).toEqual(["/offer-4"]);
  });

  it("links the four seed buttons to Offer 4's own Whop checkout", () => {
    expect(offer4).toContain('"/checkout-4?tier=starter"');
    expect(offer4).toContain('"/checkout-4?tier=core"');
    expect(offer4).toContain('"/checkout-4?tier=abundance"');
    expect(offer4).toContain('"/checkout-4?tier=covenant"');
    expect(offer4).toContain("encodeURIComponent(st.name.trim())");
    expect(
      funnelLinks(offer4)
        .filter((link) => link.startsWith("/checkout"))
        .sort(),
    ).toEqual([
      "/checkout-4?tier=abundance",
      "/checkout-4?tier=core",
      "/checkout-4?tier=covenant",
      "/checkout-4?tier=starter",
    ]);
    expect(offer4).not.toContain("/checkout-2");
  });

  it("chains the cloned upsells 1 → 2 → 3 → members, like the first offer", () => {
    expect(offer4FunnelLinks(upsell4).sort()).toEqual([
      "/checkout-4/147",
      "/checkout-4/97",
      "/offer-4/upsell-2",
    ]);
    expect([...new Set(offer4FunnelLinks(upsell42))].sort()).toEqual([
      "/checkout-4/sanctuary",
      "/offer-4/upsell-3",
    ]);
    expect(offer4FunnelLinks(upsell43)).toEqual(["/checkout-4/seals"]);
    expect(upsell4).toContain('href="/offer-4/members"');
    expect(upsell43).toContain('href="/offer-4/members"');
    expect(vip4).toContain('href="/offer-4/members"');
    expect(upsell4).not.toContain('href="/members"');
    expect(upsell43).not.toContain('href="/members"');
    expect(vip4).not.toContain('href="/members"');
    expect(vip4).toContain("window.pfWithTracking('/checkout-4/' + tier)");
    expect(upsell4).toContain("/offer-4/upsells/upsell_vsl.mp4");
    expect(upsell42).toContain("/offer-4/upsells/upsell2_vsl.mp4");
    expect(upsell42).toContain("/offer-4/upsells/sanctuary_phone.jpg");
    expect(upsell43).toContain("/offer-4/upsells/upsell3_vsl.mp4");
    expect(vip4).toContain("/offer-4/upsells/vip-vsl.mp4");
    for (const page of [upsell4, upsell42, upsell43, vip4]) {
      expect(page).not.toMatch(/\/checkout\/(?:97|147|sanctuary|seals|vip-)/);
      expect(page).not.toContain("__l5e/assets-v1");
      expect(page).not.toMatch(/ttp_up_seen|ttp_up2_seen|ttp_up3_seen|ttp_vip_blessing_seen/);
    }
    expect(upsell4).toContain("ttp4_up_seen");
    expect(upsell4).toContain("ttp4_up_vsl_progress");
    expect(upsell42).toContain("ttp4_up2_seen");
    expect(upsell43).toContain("ttp4_up3_seen");
    expect(vip4).toContain("ttp4_vip_blessing_seen");
  });

  it("uses the Jesus gate, native VSL, and this site's Pixel", () => {
    expect(quiz4).toContain("A message from Jesus");
    expect(quiz4).toContain("Jesus is speaking");
    expect(offer4).toContain('<video id="vsl"');
    expect(offer4).toContain("/offer-4/vsl/vsl-offer.mp4");
    expect(offer4).not.toMatch(/<vturb|smartplayer|converteai/i);
    for (const page of [...pages, ...upsellPages]) {
      expect(page).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
      expect(page).toContain("__metaTrack('PageView')");
    }
  });

  it("contains none of the competitor trackers, domains, or clone locks", () => {
    for (const page of pages) {
      for (const marker of FORBIDDEN)
        expect(page.toLowerCase()).not.toContain(marker.toLowerCase());
    }
  });

  it("resolves every referenced media file from the isolated public folder", () => {
    const referenced = new Set([
      ...mediaPaths(quiz4),
      ...mediaPaths(offer4),
      ...mediaPaths(upsell4),
      ...mediaPaths(upsell42),
      ...mediaPaths(upsell43),
      ...mediaPaths(vip4),
    ]);
    expect(referenced.size).toBeGreaterThan(20);
    for (const url of referenced) {
      const file = join("public", url);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
    const hosted = hostedFiles("public/offer-4");
    expect(hosted.length).toBeGreaterThanOrEqual(53);
    for (const file of hosted) expect(statSync(file).size).toBeGreaterThan(0);
  });

  it("serves /quiz-4 and /offer-4 through htmlResponse with Pixel, UTMify persistence, and pull-to-refresh containment", async () => {
    expect(read("src/routes/quiz-4.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.upsell.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.upsell-2.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.upsell-3.tsx")).toContain("htmlResponse(html)");
    expect(read("src/routes/offer-4.vip-blessing.tsx")).toContain("htmlResponse(html)");
    for (const page of [...pages, ...upsellPages]) {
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
    for (const name of [
      "index",
      "offer",
      "quiz-2",
      "offer-2",
      "quiz-3",
      "offer-3",
      "upsell",
      "upsell-2",
      "upsell-3",
      "vip-blessing",
    ]) {
      const html = read(`src/site/${name}.html`);
      expect(html).not.toMatch(
        /quiz-4|offer-4|checkout-4|ttp4_quiz_progress|ttp4_offer_state|ttp4_vsl_progress|ttp4_up_seen/,
      );
    }
  });
});
