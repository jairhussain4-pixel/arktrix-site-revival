import { describe, it, expect } from "vitest";
import { decodeTier, decodeTracking } from "@/routes/api/public/stripe-webhook";

describe("compact client_reference_id", () => {
  it.each([[27, 2700], [47, 4700], [77, 7700], [100, 10000]])("tier %i", (t, c) => {
    expect(decodeTier(`t${t}__Meta__cpc__camp__ad__term`)).toBe(c);
  });
  it("keeps all 5 UTMs", () => {
    const r = decodeTracking("t47__Meta__cpc__campanha_teste__anuncio_01__feed_ig", null);
    expect(r).toMatchObject({ utm_source: "Meta", utm_medium: "cpc", utm_campaign: "campanha_teste", utm_content: "anuncio_01", utm_term: "feed_ig" });
  });
});

import { ebookForAmount as _eb } from "@/lib/stripe-delivery";
describe("sanctuary subscription", () => {
  it("t19 tag maps to the Sanctuary welcome, in any currency", () => {
    expect(decodeTier("t19__Meta__cpc__camp__ad__term")).toBe(1900);
    expect(_eb(1900)?.sanctuary).toBe(true);
  });
});
