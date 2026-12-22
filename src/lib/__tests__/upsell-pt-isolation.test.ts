import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

const pages = ["upsell-pt", "upsell2-pt", "upsell3-pt"] as const;
function open(name: typeof pages[number], saved: Record<string, string> = {}) {
  const html = readFileSync(`src/site/${name}.html`, "utf8");
  const dom = new JSDOM(html, { url: `https://timetoprosperity.com/${name}?utm_source=fb&utm_campaign=portugal&sck=pf_pt`, runScripts: "outside-only" });
  dom.window.requestAnimationFrame = () => 0;
  dom.window.setTimeout = () => 0;
  for (const [key, value] of Object.entries(saved)) dom.window.localStorage.setItem(key, value);
  // Exercise only the page's own interaction scripts, never provider scripts.
  const scripts = [...dom.window.document.querySelectorAll("script")].slice(-2);
  for (const script of scripts) dom.window.eval(script.textContent ?? "");
  return dom;
}

describe("Portuguese upsell funnel rules", () => {
  it.each(pages)("%s opens only the Portuguese euro checkouts, with attribution", (name) => {
    const dom = open(name);
    const purchases = [...dom.window.document.querySelectorAll<HTMLAnchorElement>(".checkout-btn")];
    expect(purchases.length).toBeGreaterThan(0);
    const allowed = { "upsell-pt": ["/checkout-3/97", "/checkout-3/147"], "upsell2-pt": ["/checkout-3/sanctuary"], "upsell3-pt": ["/checkout-3/seals"] }[name];
    for (const purchase of purchases) {
      expect(allowed).toContain(purchase.pathname);
      expect(purchase.search).toBe("?utm_source=fb&utm_campaign=portugal&sck=pf_pt");
    }
    expect(dom.window.document.body.textContent).not.toMatch(/em preparação\. Não será feita/);
    dom.window.close();
  });

  it("keeps refusal navigation within the Portuguese funnel and preserves attribution", () => {
    const expected = { "upsell-pt": "/upsell2-pt", "upsell2-pt": "/upsell3-pt", "upsell3-pt": "/members-pt" };
    for (const name of pages) {
      const dom = open(name);
      const selector = name === "upsell-pt" ? "#give" : name === "upsell2-pt" ? ".up-no" : ".no";
      const link = dom.window.document.querySelector<HTMLAnchorElement>(selector);
      expect(link?.pathname).toBe(expected[name]);
      expect(link?.search).toBe("?utm_source=fb&utm_campaign=portugal&sck=pf_pt");
      dom.window.close();
    }
  });

  it.each(pages)("%s saves only its Portuguese progress, leaving English progress untouched", (name) => {
    const dom = open(name, { ttp_up_seen: "english", ttp_up2_seen: "english", ttp_up3_seen: "english" });
    const video = dom.window.document.getElementById("vsl");
    const play = dom.window.document.getElementById("play");
    expect(video?.getAttribute("src")).toMatch(/^\/videos\/upsell-[123]-vsl-PT-PT\.mp4$/);
    expect(video?.getAttribute("preload")).toBe("metadata");
    expect(play?.hasAttribute("disabled")).toBe(false);
    expect(play?.getAttribute("aria-label")).toBe("Clique para ativar o som");
    video?.dispatchEvent(new dom.window.Event("ended"));
    expect(dom.window.localStorage.getItem("ttp_up_seen")).toBe("english");
    expect(dom.window.localStorage.getItem("ttp_up2_seen")).toBe("english");
    expect(dom.window.localStorage.getItem("ttp_up3_seen")).toBe("english");
    const ownKey = name === "upsell-pt" ? "ttp_pt_up_seen" : name === "upsell2-pt" ? "ttp_pt_up2_seen" : "ttp_pt_up3_seen";
    expect(dom.window.localStorage.getItem(ownKey)).toBe("1");
    dom.window.close();
  });
});
