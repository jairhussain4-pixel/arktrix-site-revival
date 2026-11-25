import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const pages = ["index", "offer", "upsell", "upsell-2", "upsell-3", "privacy", "terms", "refund", "support"];

describe("Replacement UTMify loader", () => {
  it.each(pages)("loads the supplied tracking configuration once on %s", (page) => {
    const html = readFileSync(resolve("src/site", `${page}.html`), "utf8");
    const script = html.match(/<!-- UTMify -->\s*<script>([\s\S]*?)<\/script>/)?.[1];
    if (!script) throw new Error(`Missing UTMify loader: ${page}`);
    const inserted: unknown[] = [];
    const attributes: Record<string, string> = {};
    const element = {
      src: "",
      async: false,
      defer: false,
      setAttribute: (name: string, value: string) => { attributes[name] = value; },
    };
    runInNewContext(script, {
      atob,
      escape,
      window: {},
      document: {
        createElement: () => element,
        head: { appendChild: (child: unknown) => inserted.push(child) },
      },
    });
    expect(inserted).toEqual([element]);
    expect(element.src).toBe("https://cdn.utmify.com.br/scripts/utms/latest.js");
    expect(element.async).toBe(true);
    expect(element.defer).toBe(true);
    expect(attributes).toEqual({
      "data-utmify-prevent-xcod-sck": "",
      "data-utmify-prevent-subids": "",
    });
  });
});