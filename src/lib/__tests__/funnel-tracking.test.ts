import { describe, expect, it } from "vitest";
import { htmlResponse } from "../static-page";

describe("tracking across funnel pages", () => {
  it("keeps campaign values when returning without a query and clicking an upsell", async () => {
    const response = await htmlResponse('<html><head></head><body><a href="/checkout/97">Buy</a></body></html>').text();
    const script = response.match(/<script data-funnel-tracking>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeDefined();
    if (!script) throw new Error("Missing shared funnel tracking");
    localStorage.setItem("pf_tracking", JSON.stringify({ utm_source: "FB", utm_campaign: "CampanhaTesteUtms|0000000000000001" }));
    document.head.innerHTML = "";
    document.body.innerHTML = '<a href="/checkout/97">Buy</a>';
    window.eval(script);
    const link = document.querySelector("a");
    if (!link) throw new Error("Missing checkout link");
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    const url = new URL(link.href);
    expect(url.searchParams.get("utm_source")).toBe("FB");
    expect(url.searchParams.get("utm_campaign")).toBe("CampanhaTesteUtms|0000000000000001");
    localStorage.clear();
  });
});