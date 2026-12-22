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
  it.each(pages)("%s never starts an English or dollar checkout", (name) => {
    const dom = open(name);
    const purchases = [...dom.window.document.querySelectorAll<HTMLAnchorElement>(".checkout-btn")];
    expect(purchases.length).toBeGreaterThan(0);
    for (const purchase of purchases) {
      expect(purchase.hash).toBe("#checkout-pending");
      expect(purchase.pathname).toBe(`/${name}`);
    }
    dom.window.close();
  });

  it("keeps refusal navigation within the Portuguese funnel and preserves attribution", () => {
    const expected = { "upsell-pt": "/upsell2-pt", "upsell2-pt": "/upsell3-pt", "upsell3-pt": "/members" };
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
    expect(dom.window.localStorage.getItem("ttp_up_seen")).toBe("english");
    expect(dom.window.localStorage.getItem("ttp_up2_seen")).toBe("english");
    expect(dom.window.localStorage.getItem("ttp_up3_seen")).toBe("english");
    const ownKey = name === "upsell-pt" ? "ttp_pt_up_seen" : name === "upsell2-pt" ? "ttp_pt_up2_seen" : "ttp_pt_up3_seen";
    expect(dom.window.localStorage.getItem(ownKey)).toBe("1");
    dom.window.close();
  });
});
