import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const pages = ["index", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "terms", "refund", "support"];
const blockedHosts = [
  "id-preview--b128510d-20b2-493f-b2a9-2545d5b13e61.lovable.app",
  "example.lovableproject.com",
  "example.lovable.app",
  "lovable.dev",
  "localhost",
  "127.0.0.1",
  "",
];

type Track = (...args: unknown[]) => void;
interface WindowScope { fbq?: Track; __metaTrack?: Track }

function pixelScript(page: string): string {
  const html = readFileSync(resolve("src/site", `${page}.html`), "utf8");
  const script = html.match(/<!-- Meta Pixel Code -->\s*<script>([\s\S]*?)<\/script>/)?.[1];
  if (!script) throw new Error(`Missing Pixel script: ${page}`);
  return script;
}

describe("Production-gated Meta Pixel", () => {
  it.each(pages)("initializes only the TTP pixel on production %s and preserves relay deduplication", (page) => {
    const html = readFileSync(resolve("src/site", `${page}.html`), "utf8");
    const calls: unknown[][] = [];
    const relays: string[] = [];
    const fbq: Track = (...args) => calls.push(args);
    const scope = {
      location: { hostname: "timetoprosperity.com", href: "https://timetoprosperity.com/offer" },
      navigator: { sendBeacon: (url: string) => relays.push(url) },
      Blob,
      document: {},
      window: { fbq } as WindowScope,
    };
    // Reuse an existing queue to avoid loading Meta or sending test data.
    runInNewContext(pixelScript(page), scope);
    expect(calls[0]).toEqual(["init", "1407757031166700", {}, { agent: "lovable" }]);
    expect(calls[1]?.[0]).toBe("track");
    expect(calls[1]?.[1]).toBe("PageView");
    expect(relays).toEqual(["/api/public/meta-capi"]);
    expect(html).not.toContain("facebook.com/tr");
  });

  it("also permits the www production hostname", () => {
    const calls: unknown[][] = [];
    const fbq: Track = (...args) => calls.push(args);
    const scope = {
      location: { hostname: "www.timetoprosperity.com", href: "https://www.timetoprosperity.com/offer" },
      navigator: { sendBeacon: () => true }, Blob, document: {}, window: { fbq } as WindowScope,
    };
    runInNewContext(pixelScript("offer"), scope);
    expect(calls[0]).toEqual(["init", "1407757031166700", {}, { agent: "lovable" }]);
  });

  it.each(pages)("defines no-op trackers and sends nothing off production on %s", (page) => {
    for (const hostname of blockedHosts) {
      const calls: unknown[][] = [];
      const relays: string[] = [];
      const scripts: string[] = [];
      const windowScope: WindowScope = {};
      const scope = {
        location: { hostname, href: hostname ? `https://${hostname}/offer` : "file:///tmp/offer.html" },
        navigator: { sendBeacon: (url: string) => relays.push(url) },
        fetch: (...args: unknown[]) => { calls.push(args); },
        Blob,
        document: { createElement: (tag: string) => { scripts.push(tag); throw new Error("unexpected script load"); } },
        window: windowScope,
      };
      runInNewContext(pixelScript(page), scope);
      expect(windowScope.fbq).toBeTypeOf("function");
      expect(windowScope.__metaTrack).toBeTypeOf("function");
      windowScope.fbq?.("track", "PageView");
      windowScope.__metaTrack?.("InitiateCheckout", { value: 47 });
      expect(calls).toEqual([]);
      expect(relays).toEqual([]);
      expect(scripts).toEqual([]);
    }
  });
});
