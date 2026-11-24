import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const pages = ["index", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "terms", "refund", "support"];

describe("Replacement Meta Pixel", () => {
  it.each(pages)("initializes the new pixel on %s and preserves relay deduplication", (page) => {
    const html = readFileSync(resolve("src/site", `${page}.html`), "utf8");
    const script = html.match(/<!-- Meta Pixel Code -->\s*<script>([\s\S]*?)<\/script>/)?.[1];
    if (!script) throw new Error(`Missing Pixel script: ${page}`);
    const calls: unknown[][] = [];
    const relays: string[] = [];
    const scope = {
      fbq: (...args: unknown[]) => calls.push(args),
      location: { href: "https://timetoprosperity.com/offer" },
      navigator: { sendBeacon: (url: string) => relays.push(url) },
      Blob,
      document: {},
      window: {},
    };
    // Reuse an existing queue to avoid loading Meta or sending test data.
    Object.assign(scope.window, { fbq: scope.fbq });
    runInNewContext(script, scope);
    expect(calls[0]).toEqual(["init", "1407757031166700", {}, { agent: "lovable" }]);
    expect(calls[1]?.[0]).toBe("track");
    expect(calls[1]?.[1]).toBe("PageView");
    expect(relays).toEqual(["/api/public/meta-capi"]);
  });
});