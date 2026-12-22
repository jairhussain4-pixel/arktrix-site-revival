import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import prosperity from "@/assets/es-delivery/01-oracion-prosperidad-ES.mp3.asset.json";
import family from "@/assets/es-delivery/02-oracion-familia-ES.mp3.asset.json";
import unity from "@/assets/es-delivery/03-oracion-unidad-ES.mp3.asset.json";
import morning from "@/assets/es-delivery/04-consagracion-manana-ES.mp3.asset.json";
import night from "@/assets/es-delivery/05-oracion-noche-paz-ES.mp3.asset.json";
import blessing from "@/assets/es-delivery/06-oracion-bendicion-ES.mp3.asset.json";
import { AUDIO_SRC } from "@/components/members-es/audio-sources";
import {
  MEMBER_ES_COUNSEL_KEY,
  MEMBER_ES_FAVORITES_KEY,
  MEMBER_ES_PROSPERITY_KEY,
  MEMBER_ES_SESSION_KEY,
  MEMBER_ES_STREAK_KEY,
} from "@/lib/members-content-es";
import { MEMBER_PT_SYNC_KEYS, MEMBER_SESSION_KEY, MEMBER_SYNC_KEYS } from "@/lib/member-sync-keys";

const esUpsells = ["upsell", "upsell-2", "upsell-3"] as const;
const esAllHtmlPages = ["quiz", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "refund", "support", "terms"] as const;

function openEsUpsell(name: (typeof esUpsells)[number], saved: Record<string, string> = {}) {
  const html = readFileSync(`src/site/es/${name}.html`, "utf8");
  const slug = name === "upsell" ? "/es/upsell" : `/es/${name}`;
  const dom = new JSDOM(html, {
    url: `https://timetoprosperity.com${slug}?utm_source=fb&utm_campaign=es&fbclid=fb123&src=ad1&sck=pf_es`,
    runScripts: "outside-only",
  });
  dom.window.requestAnimationFrame = () => 0;
  dom.window.setTimeout = () => 0;
  for (const [key, value] of Object.entries(saved)) dom.window.localStorage.setItem(key, value);
  const inlineScripts = [...dom.window.document.querySelectorAll("script")].filter((s) => !s.hasAttribute("data-ax-sem-rastreador"));
  const pageScript = inlineScripts[inlineScripts.length - 1];
  if (pageScript?.textContent) dom.window.eval(pageScript.textContent);
  return dom;
}

describe("Spanish /es funnel isolation", () => {
  it.each(esAllHtmlPages)("%s.html includes Meta Pixel 1212348984451105, UTMify and Clarity", (name) => {
    const html = readFileSync(`src/site/es/${name}.html`, "utf8");
    expect(html).toContain("1212348984451105");
    expect(html).toContain("DJad/hWfwLzPQUXAUO2");
    expect(html).toContain("zt0qasaa2a");
  });

  it.each(esAllHtmlPages)("%s.html references only existing /es/* static assets on disk", (name) => {
    const html = readFileSync(`src/site/es/${name}.html`, "utf8");
    const assetMatches = html.match(/["'](\/es\/(?:es-assets|media|videos|upsell-2|logo\.png|background\.jpg|offer-theme\.css|sedd-of-fath-27\.jpg|seed-of-faith47\.jpg|seed-of-fath-77\.jpg|seed-of-faith-100\.jpg)[^"'?]*)/g) ?? [];
    for (const raw of assetMatches) {
      const cleanPath = raw.slice(1);
      expect(existsSync(`public${cleanPath}`), `Missing asset: public${cleanPath}`).toBe(true);
    }
  });

  it("links /es/offer to /es/checkout?tier=* with all 4 Spanish plans", () => {
    const offerHtml = readFileSync("src/site/es/offer.html", "utf8");
    expect(offerHtml).toContain('"/es/checkout?tier=starter"');
    expect(offerHtml).toContain('"/es/checkout?tier=core"');
    expect(offerHtml).toContain('"/es/checkout?tier=abundance"');
    expect(offerHtml).toContain('"/es/checkout?tier=covenant"');
    expect(offerHtml).not.toContain('"/checkout?tier=');
  });

  it.each(esUpsells)("%s preserves Spanish checkout targets and UTMs/tracking params", (name) => {
    const dom = openEsUpsell(name);
    const purchases = [...dom.window.document.querySelectorAll<HTMLAnchorElement>(".checkout-btn")];
    expect(purchases.length).toBeGreaterThan(0);
    const allowed = {
      upsell: ["/es/checkout/97", "/es/checkout/147"],
      "upsell-2": ["/es/checkout/sanctuary"],
      "upsell-3": ["/es/checkout/seals"],
    }[name];
    for (const purchase of purchases) {
      expect(allowed).toContain(purchase.pathname);
      expect(purchase.search).toBe("?utm_source=fb&utm_campaign=es&fbclid=fb123&src=ad1&sck=pf_es");
    }
    dom.window.close();
  });

  it("keeps decline navigation inside /es funnel and preserves query params", () => {
    const expected = {
      upsell: "/es/upsell-2",
      "upsell-2": "/es/upsell-3",
      "upsell-3": "/es/members",
    };
    for (const name of esUpsells) {
      const dom = openEsUpsell(name);
      const selector = name === "upsell" ? "#give" : name === "upsell-2" ? ".up-no" : ".no";
      const link = dom.window.document.querySelector<HTMLAnchorElement>(selector);
      expect(link?.pathname).toBe(expected[name]);
      expect(link?.search).toBe("?utm_source=fb&utm_campaign=es&fbclid=fb123&src=ad1&sck=pf_es");
      dom.window.close();
    }
  });

  it.each(esUpsells)("%s saves only ttp_es_* progress without overwriting EN/PT keys", (name) => {
    const dom = openEsUpsell(name, {
      ttp_up_seen: "english",
      ttp_up2_seen: "english",
      ttp_up3_seen: "english",
      ttp_pt_up_seen: "pt",
      ttp_pt_up2_seen: "pt",
      ttp_pt_up3_seen: "pt",
    });
    const video = dom.window.document.getElementById("vsl");
    expect(video?.getAttribute("src")).toMatch(/^\/es\/videos\/upsell-[123]-vsl-ES\.mp4$/);
    video?.dispatchEvent(new dom.window.Event("ended"));
    expect(dom.window.localStorage.getItem("ttp_up_seen")).toBe("english");
    expect(dom.window.localStorage.getItem("ttp_pt_up_seen")).toBe("pt");
    const ownKey = name === "upsell" ? "ttp_es_up_seen" : name === "upsell-2" ? "ttp_es_up2_seen" : "ttp_es_up3_seen";
    expect(dom.window.localStorage.getItem(ownKey)).toBe("1");
    dom.window.close();
  });

  it("keeps Spanish members audio paths and ttp_es_* storage keys isolated", () => {
    expect(AUDIO_SRC).toEqual({ prosperity: prosperity.url, family: family.url, unity: unity.url, morning: morning.url, night: night.url, blessing: blessing.url });
    const esKeys = [
      MEMBER_ES_SESSION_KEY,
      MEMBER_ES_STREAK_KEY,
      MEMBER_ES_PROSPERITY_KEY,
      MEMBER_ES_COUNSEL_KEY,
      MEMBER_ES_FAVORITES_KEY,
    ];
    for (const k of esKeys) {
      expect(k.startsWith("ttp_es_")).toBe(true);
      expect(k).not.toBe(MEMBER_SESSION_KEY);
      expect(MEMBER_SYNC_KEYS).not.toContain(k);
      expect(MEMBER_PT_SYNC_KEYS).not.toContain(k);
    }
    const membersEsSrc = readFileSync("src/routes/es.members.tsx", "utf8");
    expect(membersEsSrc).not.toContain("Bendición VIP");
    expect(membersEsSrc).not.toContain("/vip-blessing");
  });
});
