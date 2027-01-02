import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";

function openOffer(saved: Record<string, string> = {}) {
  const dom = new JSDOM(readFileSync("src/site/offer.html", "utf8"), {
    url: "https://timetoprosperity.com/offer?utm_campaign=keep",
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  dom.window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  dom.window.HTMLMediaElement.prototype.pause = () => {};
  dom.window.scrollTo = vi.fn();
  for (const [key, value] of Object.entries(saved)) dom.window.localStorage.setItem(key, value);
  const script = [...dom.window.document.querySelectorAll("script")].find(s => s.textContent?.includes("var VSL_KEY="));
  if (!script?.textContent) throw new Error("Missing VSL script");
  dom.window.eval(script.textContent);
  return dom;
}

describe("Offer 1 return experience", () => {
  it("restores the exact saved scroll and video only after Continue", () => {
    const dom = openOffer({
      planfaith_offer_position: JSON.stringify({v:1, ts:Date.now(), y:1234}),
      planfaith_vsl_progress: JSON.stringify({v:1, started:true, t:82}),
    });
    const video = dom.window.document.getElementById("vsl-video") as HTMLVideoElement;
    Object.defineProperty(video, "readyState", {value:1});
    expect(dom.window.document.getElementById("offer-resume")?.hidden).toBe(false);
    expect(video.currentTime).toBe(0);
    dom.window.document.getElementById("offer-continue")?.click();
    expect(video.currentTime).toBe(82);
    expect(dom.window.scrollTo).toHaveBeenCalledWith(0,1234);
    expect(dom.window.document.getElementById("offer-resume")?.hidden).toBe(true);
    expect(dom.window.location.search).toBe("?utm_campaign=keep");
    dom.window.close();
  });

  it("saves scroll immediately and offers resume after a quick tab exit", () => {
    const dom = openOffer();
    Object.defineProperty(dom.window, "scrollY", {value:720, configurable:true});
    dom.window.dispatchEvent(new dom.window.Event("scroll"));
    expect(JSON.parse(dom.window.localStorage.getItem("planfaith_offer_position") ?? "{}")["y"]).toBe(720);
    Object.defineProperty(dom.window.document, "hidden", {value:true, configurable:true});
    dom.window.document.dispatchEvent(new dom.window.Event("visibilitychange"));
    Object.defineProperty(dom.window.document, "hidden", {value:false, configurable:true});
    dom.window.document.dispatchEvent(new dom.window.Event("visibilitychange"));
    expect(dom.window.document.getElementById("offer-resume")?.hidden).toBe(false);
    dom.window.close();
  });

  it("does not offer stale or foreign progress and restarts only this video", () => {
    const stale=openOffer({planfaith_offer_position:JSON.stringify({v:1, ts:0, y:800}), foreign_position:'keep'});
    expect(stale.window.document.getElementById("offer-resume")?.hidden).toBe(true);
    stale.window.close();
    const dom=openOffer({planfaith_vsl_progress:JSON.stringify({v:1,started:true,t:90}), foreign_position:'keep'});
    dom.window.document.getElementById("offer-restart")?.click();
    expect(JSON.parse(dom.window.localStorage.getItem("planfaith_vsl_progress") ?? "{}")).toMatchObject({started:false,t:0});
    expect(dom.window.localStorage.getItem("foreign_position")).toBe("keep");
    expect(dom.window.scrollTo).toHaveBeenCalledWith(0,0);
    dom.window.close();
  });
});