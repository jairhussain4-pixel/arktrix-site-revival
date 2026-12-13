import { describe, expect, it } from "vitest";
import { htmlResponse } from "../static-page";
import { trackingValues, withCheckoutTracking, whopTracking } from "../checkout-tracking";
import { WHOP_PLANS } from "../whop";

describe("tracking across funnel pages", () => {
  it("keeps campaign values when returning without a query and clicking an upsell", async () => {
    const response = await htmlResponse('<html><head></head><body><a href="/checkout/97">Buy</a></body></html>').text();
    const script = response.match(/<script data-funnel-tracking>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeDefined();
    if (!script) throw new Error("Missing shared funnel tracking");
    localStorage.setItem("pf_tracking", JSON.stringify({ utm_source: "FB", utm_campaign: "CampanhaTesteUtms|0000000000000001" }));
    document.head.innerHTML = "";
    document.body.innerHTML = '<a href="/checkout/97">Buy</a><a href="/checkout?tier=starter">Starter</a>';
    window.eval(script);
    const links = document.querySelectorAll("a");
    for (const link of links) {
      link.addEventListener("click", (event) => event.preventDefault());
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      const url = new URL(link.href);
      expect(url.searchParams.get("utm_source")).toBe("FB");
      expect(url.searchParams.get("utm_campaign")).toBe("CampanhaTesteUtms|0000000000000001");
    }
    expect(new URL(links[1]!.href).searchParams.get("tier")).toBe("starter");
    localStorage.clear();
  });

  it.each(Object.keys(WHOP_PLANS))("preserves all five UTMs on checkout and return for tier %s", (tier) => {
    const plan = WHOP_PLANS[tier];
    if (!plan) throw new Error("Missing plan");
    const tracking = { utm_source: "FB", utm_medium: "adsetTeste", utm_campaign: "CampanhaTesteUtms|0000000000000001", utm_content: "Anúncio 1|456", utm_term: "Conjunto 1|789", sck: "pf_test" };
    for (const url of [`https://whop.com/checkout/${plan.plan}?session=keep_this`, `https://timetoprosperity.com${plan.redirect}`]) {
      const target = new URL(withCheckoutTracking(url, tracking));
      for (const [key, value] of Object.entries(tracking)) expect(target.searchParams.get(key)).toBe(value);
      if (target.hostname === "whop.com") expect(target.searchParams.get("session")).toBe("keep_this");
    }
  });

  it("does not forward caller-supplied checkout session or credential parameters", () => {
    expect(trackingValues(new URLSearchParams("utm_source=FB&session=bad&token=private"))).toEqual({ utm_source: "FB" });
  });

  it("passes exact metadata instead of a shortened legacy campaign", () => {
    expect(whopTracking({ utm_campaign: "CampanhaTesteUtms|0000000000000001", sck: "pf_test" }, { utm_campaign: "0000000000000001", utm_source: "FB" })).toEqual({ utm_campaign: "CampanhaTesteUtms|0000000000000001", utm_source: "FB", sck: "pf_test" });
  });
});