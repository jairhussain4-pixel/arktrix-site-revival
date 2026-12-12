import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as whopRoute } from "@/routes/api/public/whop-webhook";
import { decodeTier } from "@/routes/api/public/stripe-webhook";
import { SLUG_TIERS, tierFromPlan, VIP_WHOP_PLANS, whopPlanForTier } from "../whop";
import { whopCheckoutUrl } from "../whop-checkout";
import { VIP_PACKAGES, vipEmailForTier } from "../vip-delivery";
import { ebookForAmount } from "../stripe-delivery";
import { htmlResponse } from "../static-page";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("../whop", async (importOriginal) => ({
  ...await importOriginal<typeof import("../whop")>(),
  verifyWhopSignature: vi.fn().mockResolvedValue(true),
}));
vi.mock("../purchase-tracking", async (importOriginal) => ({
  ...await importOriginal<typeof import("../purchase-tracking")>(),
  sendCapiPurchase: vi.fn().mockResolvedValue(undefined),
  sendUtmifyOrder: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }) },
}));

interface WebhookOptions {
  server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
}
const postWebhook = (whopRoute as unknown as WebhookOptions).server.handlers.POST;

const MAX_STATIC_BYTES = 25 * 1024 * 1024;

describe("VIP Blessing deliverables & checkout flow", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("WHOP_WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("META_CAPI_TOKEN", "test-meta-token");
    vi.stubEnv("UTMIFY_API_TOKEN", "test-utm-token");
    vi.stubEnv("WHOP_API_KEY", "test-whop-key");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_session_123/" }), { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("hosts the mini VSL and every PDF/MP3 under public/ within Cloudflare's 25 MiB limit", () => {
    expect(existsSync("public/media/vip-vsl.mp4")).toBe(true);
    expect(statSync("public/media/vip-vsl.mp4").size).toBeLessThan(MAX_STATIC_BYTES);
    for (const img of ["vip-147.jpg", "vip-197.jpg", "vip-297.jpg"]) {
      expect(existsSync(`public/media/${img}`)).toBe(true);
      expect(statSync(`public/media/${img}`).size).toBeLessThan(MAX_STATIC_BYTES);
    }

    const paths = new Set<string>();
    for (const pkg of Object.values(VIP_PACKAGES)) {
      for (const group of pkg.groups) {
        for (const item of group.items) paths.add(item.path);
      }
    }
    expect(paths.size).toBe(41);
    for (const p of paths) {
      const diskPath = `public${p}`;
      expect(existsSync(diskPath)).toBe(true);
      expect(statSync(diskPath).size).toBeLessThan(MAX_STATIC_BYTES);
    }
  });

  it.each([
    ["vip-147", "1147", "plan_9k9neLyKigznZ", 114700, 14700],
    ["vip-197", "1197", "plan_H22jsHm2Lym3z", 119700, 19700],
    ["vip-297", "1297", "plan_1F3JsnhP74RYA", 129700, 29700],
  ] as const)("maps %s → tier %s (%s) and redirects back to /members", async (slug, tierKey, planId, tierCents, paidCents) => {
    expect(SLUG_TIERS[slug]).toBe(tierKey);
    expect(whopPlanForTier(tierKey)).toEqual({ plan: planId, redirect: "/members" });
    expect(tierFromPlan(planId)).toBe(tierCents);
    expect(decodeTier(`t${tierKey}__FB__cpc`)).toBe(tierCents);
    expect(ebookForAmount(tierCents)?.vip).toBe(true);

    const tracking = { utm_source: "FB", utm_campaign: "VIP|123", sck: "pf_vip_sess_1" };
    await whopCheckoutUrl(tierKey, `t${tierKey}__FB`, tracking, { fbp: "fb.1.test" }, fetchMock);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      variant_id: string;
      redirect_url: string;
      metadata: Record<string, string>;
    };
    expect(body.variant_id).toBe(planId);
    expect(body.redirect_url).toBe("https://timetoprosperity.com/members?sck=pf_vip_sess_1");
    expect(body.redirect_url.length).toBeLessThanOrEqual(512);
    expect(body.metadata).toMatchObject({ ...tracking, tier: tierKey, site: "ttp", fbp: "fb.1.test" });

    expect(VIP_WHOP_PLANS[tierKey]?.plan).toBe(planId);
    expect(vipEmailForTier(tierCents, "Sarah", "https://timetoprosperity.com")?.html).toContain("Dear Sarah");
    expect(paidCents).toBeGreaterThan(0);
  });

  it("delivers cumulative organized Brevo emails + fires tracking on Whop webhook", async () => {
    const scenarios = [
      { planId: "plan_9k9neLyKigznZ", cents: 147, mustHave: ["00-Start-Here-Listening-Guide.pdf", "01-Welcome-and-Consecration.mp3", "Bonus-3-The-Midnight-Watch"], mustNotHave: ["365-Day Royal Covenant"] },
      { planId: "plan_H22jsHm2Lym3z", cents: 197, mustHave: ["00-Start-Here-Royal-Covenant-Vault-Guide.pdf", "The-365-Day-Royal-Covenant-Devotional-and-Prayer-Book.pdf", "Bonus-2-01-The-Morning-Armor-Prayer.mp3", "01-Welcome-and-Consecration.mp3"], mustNotHave: ["12 Monthly Prophetic Blessing"] },
      { planId: "plan_1F3JsnhP74RYA", cents: 297, mustHave: ["The-12-Monthly-Prophetic-Blessing-and-Prayer-Letters.pdf", "Bonus-1-12-December-Blessing-Emmanuel-God-With-Us.mp3", "Bonus-5-Lifetime-VIP-Access-Pass.pdf", "The-365-Day-Royal-Covenant-Devotional-and-Prayer-Book.pdf", "01-Welcome-and-Consecration.mp3"], mustNotHave: [] },
    ];

    for (const s of scenarios) {
      fetchMock.mockClear();
      fetchMock.mockResolvedValueOnce(new Response("{}", { status: 201 }));
      const req = new Request("https://timetoprosperity.com/api/public/whop-webhook", {
        method: "POST",
        body: JSON.stringify({
          type: "payment.succeeded",
          data: {
            id: `pay_vip_${s.cents}`,
            variant_id: s.planId,
            customer_email: "vipbuyer@example.test",
            presentment_total: { amount: s.cents, currency: "usd" },
            metadata: { utm_source: "FB", utm_campaign: "vip_camp", sck: "pf_vip" },
          },
        }),
      });
      const res = await postWebhook({ request: req });
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const emailBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { htmlContent: string; tags: string[] };
      expect(emailBody.tags).toEqual(["vip-blessing-delivery"]);
      for (const fragment of s.mustHave) expect(emailBody.htmlContent).toContain(fragment);
      for (const absent of s.mustNotHave) expect(emailBody.htmlContent).not.toContain(absent);
    }
  });

  it("renders VIP Blessing page with Pixel, UTMify, Mini VSL, and all 3 checkouts", async () => {
    const raw = readFileSync("src/site/vip-blessing.html", "utf8");
    expect(raw).toContain("fbq('init', '1212348984451105'");
    expect(raw).toContain("DJad/hWfwLzPQUXAUO2");
    expect(raw).toContain("/media/vip-vsl.mp4");
    expect(raw).toContain("vip-147");
    expect(raw).toContain("vip-197");
    expect(raw).toContain("vip-297");
    expect(raw).toContain("/media/vip-147.jpg");
    expect(raw).toContain("/media/vip-197.jpg");
    expect(raw).toContain("/media/vip-297.jpg");
    expect(raw).toContain("checkout-btn");
    expect(raw).toContain("REVEAL_SECONDS=55");
    expect(raw).toContain("Most Complete");
    expect(raw).toContain('id="back-members" class="back-link" style="display:none"');
    expect(raw).toContain("if(v.currentTime>=REVEAL_SECONDS) reveal(true);");

    const served = await htmlResponse(raw).text();
    expect(served).toContain("data-meta-automation");
    expect(served).toContain("data-funnel-tracking");

    // Verify in real DOM that #next, #back-members and #foot-members stay hidden until 55s pitch
    localStorage.clear();
    document.documentElement.innerHTML = raw;
    const video = document.getElementById("vsl-video") as HTMLVideoElement & { play: () => Promise<void> };
    video.play = vi.fn().mockResolvedValue(undefined);
    const scripts = [...document.querySelectorAll("body script")];
    for (const s of scripts) window.eval(s.textContent ?? "");

    const next = document.getElementById("next")!;
    const backTop = document.getElementById("back-members")!;
    const backFoot = document.getElementById("foot-members")!;
    expect(next.style.display).not.toBe("block");
    expect(backTop.style.display).toBe("none");
    expect(backFoot.style.display).toBe("none");

    Object.defineProperty(video, "currentTime", { value: 55, configurable: true });
    video.dispatchEvent(new Event("timeupdate"));
    expect(next.style.display).toBe("block");
    expect(backTop.style.display).toBe("inline-flex");
    expect(backFoot.style.display).toBe("inline");
    expect(localStorage.getItem("ttp_vip_blessing_seen")).toBe("1");

    // Verify returning after seeing the video reveals checkouts immediately
    document.documentElement.innerHTML = raw;
    const video2 = document.getElementById("vsl-video") as HTMLVideoElement & { play: () => Promise<void> };
    video2.play = vi.fn().mockResolvedValue(undefined);
    for (const s of document.querySelectorAll("body script")) window.eval(s.textContent ?? "");
    expect(document.getElementById("next")!.style.display).toBe("block");
    expect(document.getElementById("back-members")!.style.display).toBe("inline-flex");
    expect(document.getElementById("foot-members")!.style.display).toBe("inline");
    localStorage.clear();
  });
});
