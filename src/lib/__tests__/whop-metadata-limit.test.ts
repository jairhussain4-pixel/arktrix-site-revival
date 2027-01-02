import { afterEach, describe, expect, it, vi } from "vitest";
import { esUpsellCheckoutUrl } from "../es-whop-checkout";
import { offer2UpsellCheckoutUrl } from "../offer-2-checkout";
import { offer3UpsellCheckoutUrl } from "../offer-3-checkout";
import { offer4UpsellCheckoutUrl } from "../offer-4-checkout";
import { sacredCheckoutUrl } from "../sacred-test-checkout";
import { sacredUpsellCheckoutUrl } from "@/routes/sacred-test.checkout.$seed";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));

const long = { utm_source: "FB", utm_content: "c".repeat(900) };

const builders: [string, (fetchImpl: typeof fetch) => Promise<unknown>][] = [
  ["Spanish", (f) => esUpsellCheckoutUrl("97", "t", long, {}, f, 0)],
  ["offer 2", (f) => offer2UpsellCheckoutUrl("97", "t", long, {}, f, 0)],
  ["offer 3", (f) => offer3UpsellCheckoutUrl("97", "t", long, {}, f, 0)],
  ["offer 4", (f) => offer4UpsellCheckoutUrl("97", "t", long, {}, f, 0)],
  ["Sacred Test", (f) => sacredCheckoutUrl("27", long, {}, "Ana", f)],
  ["Sacred Test upsell", (f) => sacredUpsellCheckoutUrl("97", long, {}, "Ana", f)],
];

describe("Whop's 500-character metadata limit", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(builders)("shortens long ad values on the %s checkout", async (_name, build) => {
    vi.stubEnv("WHOP_API_KEY", "test-key");
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_ok/" })));
    await build(fetchImpl);
    const body = JSON.parse(String((fetchImpl.mock.calls[0]?.[1] as RequestInit).body)) as {
      metadata: Record<string, string>;
    };
    expect(body.metadata["utm_content"]).toBe("c".repeat(500));
    expect(body.metadata["utm_source"]).toBe("FB");
  });
});
