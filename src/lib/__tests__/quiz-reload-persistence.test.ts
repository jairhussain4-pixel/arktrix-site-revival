import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { htmlResponse } from "../static-page";
import { esHtmlResponse } from "../es-static-page";
import { sacredHtmlResponse } from "../sacred-test-page";
import { readQuizOfferState } from "../checkout-test-config";
import { readEsQuizOfferState } from "../es-checkout";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const read = (path: string) => readFileSync(path, "utf8");

const quizzes = [
  { path: "src/site/index.html", progress: "planfaith_quiz_progress", offer: "planfaith_offer", foreign: ["ttt_quiz_progress", "ttp3_quiz_progress", "ttp4_quiz_progress", "planfaith_es_quiz_progress", "flourish_classic_prog"] },
  { path: "src/site/quiz-2.html", progress: "ttt_quiz_progress", offer: "ttt_offer_state", foreign: ["planfaith_quiz_progress", "ttp3_quiz_progress", "ttp4_quiz_progress", "planfaith_es_quiz_progress", "flourish_classic_prog"] },
  { path: "src/site/quiz-3.html", progress: "ttp3_quiz_progress", offer: "ttp3_offer_state", foreign: ["planfaith_quiz_progress", "ttt_quiz_progress", "ttp4_quiz_progress", "planfaith_es_quiz_progress", "flourish_classic_prog"] },
  { path: "src/site/quiz-4.html", progress: "ttp4_quiz_progress", offer: "ttp4_offer_state", foreign: ["planfaith_quiz_progress", "ttt_quiz_progress", "ttp3_quiz_progress", "planfaith_es_quiz_progress", "flourish_classic_prog"] },
  { path: "src/site/es/quiz.html", progress: "planfaith_es_quiz_progress", offer: "planfaith_es_offer", foreign: ["planfaith_quiz_progress", "ttt_quiz_progress", "ttp3_quiz_progress", "ttp4_quiz_progress", "flourish_classic_prog"] },
  { path: "public/sacred-test/index.html", progress: "flourish_classic_prog", offer: "flourish_offer", foreign: ["planfaith_quiz_progress", "ttt_quiz_progress", "ttp3_quiz_progress", "ttp4_quiz_progress", "planfaith_es_quiz_progress"] },
] as const;

function stubMedia(dom: JSDOM) {
  const proto = dom.window.HTMLMediaElement.prototype;
  proto.play = () => Promise.resolve();
  proto.pause = () => {};
  proto.load = () => {};
}

function openQuiz(path: string, saved: Record<string, string> = {}) {
  const html = read(path);
  const dom = new JSDOM(html, {
    url: "https://timetoprosperity.com/quiz?utm_source=FB&utm_campaign=KeepMe",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  stubMedia(dom);
  for (const [key, value] of Object.entries(saved)) dom.window.localStorage.setItem(key, value);
  const scripts = [...dom.window.document.querySelectorAll("script")].filter((script) => {
    const text = script.textContent ?? "";
    return text.includes("questions") && (text.includes("restoreQuizProgress") || text.includes("restoreClassicProgress"));
  });
  const pageScript = scripts.at(-1);
  if (!pageScript?.textContent) throw new Error(`Missing quiz script in ${path}`);
  dom.window.eval(pageScript.textContent);
  return dom;
}

describe("funnel reload persistence", () => {
  it.each(quizzes)("$path stores progress under its own key and ignores the other offers", ({ path, progress, offer, foreign }) => {
    const html = read(path);
    expect(html).toContain(progress);
    expect(html).toContain(offer);
    expect(html).toContain("try");
    expect(html).toMatch(/JSON\.parse\(/);
    for (const key of foreign) expect(html).not.toContain(key);
    expect(html).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
    expect(html).toContain("__metaTrack('PageView')");
    expect(html).toMatch(/utm_source|pf_tracking/);
  });

  it("restores offer 1 to the saved question and ignores corrupt or out-of-range state", () => {
    const valid = openQuiz("src/site/index.html", {
      planfaith_quiz_progress: JSON.stringify({
        v: 1,
        ts: Date.now(),
        screen: "question",
        name: "Maria",
        current: 4,
        answers: [1500, "Yes", "Every day", "Yes"],
        unlocked: ["mult"],
        balance: 151500,
      }),
    });
    expect(valid.window.document.getElementById("gateBtn")?.textContent).toBe("CONTINUE MY JOURNEY");
    expect(valid.window.document.getElementById("questionScreen")?.classList.contains("active")).toBe(false);
    valid.window.document.getElementById("gateBtn")?.click();
    expect(valid.window.document.getElementById("questionScreen")?.classList.contains("active")).toBe(true);
    expect(valid.window.document.getElementById("hello")?.textContent).toContain("Maria");
    expect(valid.window.document.getElementById("qtext")?.textContent).toContain("direct result of your own choices");
    valid.window.close();

    const corrupt = openQuiz("src/site/index.html", { planfaith_quiz_progress: "{not-json" });
    expect(corrupt.window.document.getElementById("entrance")?.classList.contains("active")).toBe(true);
    expect(corrupt.window.document.getElementById("questionScreen")?.classList.contains("active")).toBe(false);
    corrupt.window.close();

    const outOfRange = openQuiz("src/site/index.html", {
      planfaith_quiz_progress: JSON.stringify({
        v: 1,
        ts: Date.now(),
        screen: "question",
        name: "Maria",
        current: 99,
        answers: [],
        unlocked: [],
        balance: 0,
      }),
    });
    expect(outOfRange.window.document.getElementById("questionScreen")?.classList.contains("active")).toBe(false);
    outOfRange.window.close();
  });

  it("does not let offer 2 progress restore offer 1", () => {
    const dom = openQuiz("src/site/index.html", {
      ttt_quiz_progress: JSON.stringify({
        v: 1,
        ts: Date.now(),
        phase: "question",
        name: "Other",
        current: 6,
        unlocked: [],
      }),
    });
    expect(dom.window.document.getElementById("questionScreen")?.classList.contains("active")).toBe(false);
    expect(dom.window.localStorage.getItem("ttt_quiz_progress")).toContain("Other");
    dom.window.close();
  });

  it("offers resume even after a quick exit before entering a name", () => {
    const dom = openQuiz("src/site/index.html", {
      planfaith_quiz_progress: JSON.stringify({v:1, ts:Date.now(), screen:"entrance", name:"", current:0, answers:[], unlocked:[], balance:0, draft:"Maria"}),
    });
    expect(dom.window.document.getElementById("gateBtn")?.textContent).toBe("CONTINUE MY JOURNEY");
    dom.window.document.getElementById("gateBtn")?.click();
    expect((dom.window.document.getElementById("nameInput") as HTMLInputElement).value).toBe("Maria");
    dom.window.close();
  });

  it("restarts only offer 1 when the visitor chooses to start over", () => {
    const dom = openQuiz("src/site/index.html", {
      planfaith_quiz_progress: JSON.stringify({v:1, ts:Date.now(), screen:"entrance", name:"", current:0, answers:[], unlocked:[], balance:0}),
      other_progress: "keep",
    });
    dom.window.document.getElementById("quizRestart")?.click();
    expect(dom.window.localStorage.getItem("planfaith_quiz_progress")).toBeNull();
    expect(dom.window.localStorage.getItem("other_progress")).toBe("keep");
    expect(dom.window.document.getElementById("gateBtn")?.textContent).toBe("▶ TAP TO BEGIN");
    dom.window.close();
  });

  it("keeps offer hand-off names after a reload even if sessionStorage is empty", () => {
    const local = {
      getItem: (key: string) => (key === "planfaith_offer" ? JSON.stringify({ fromQuiz: true, name: "Maria" }) : null),
    } as Storage;
    expect(readQuizOfferState(undefined, local)).toEqual({ fromQuiz: true, name: "Maria" });
    const esLocal = {
      getItem: (key: string) => (key === "planfaith_es_offer" ? JSON.stringify({ fromQuiz: true, name: "Lucia" }) : null),
    } as Storage;
    expect(readEsQuizOfferState(undefined, esLocal)).toEqual({ fromQuiz: true, name: "Lucia" });
    expect(readQuizOfferState({ getItem: () => "{bad" } as unknown as Storage)).toEqual({ fromQuiz: false });
  });

  it("injects pull-to-refresh containment without changing tracking scripts", async () => {
    const served = await htmlResponse(read("src/site/index.html")).text();
    expect(served).toContain("data-funnel-overscroll");
    expect(served).toContain("overscroll-behavior-y:contain");
    expect(served).toContain("<script data-funnel-tracking>");
    expect(served).toContain("<script data-meta-automation>");
    expect(served).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);

    const spanish = await esHtmlResponse(read("src/site/es/quiz.html")).text();
    expect(spanish).toContain("overscroll-behavior-y:contain");
    expect(spanish).toContain("<script data-funnel-tracking>");

    const sacred = await sacredHtmlResponse(read("public/sacred-test/index.html")).text();
    expect(sacred).toContain("overscroll-behavior-y:contain");
    expect(sacred).toContain("<script data-funnel-tracking>");
    expect(read("public/sacred-test/members/index.html")).toContain('q.get("seed")');
  });
});
