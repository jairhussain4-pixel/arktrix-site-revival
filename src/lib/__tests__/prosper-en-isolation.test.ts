import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  OFFER2_FRONT_PLANS,
  OFFER3_FRONT_PLANS,
  OFFER4_FRONT_PLANS,
  WHOP_PLANS,
  tierFromPlan,
  whopPlanForTier,
} from "../whop";
import {
  PROSPER_EN_BUMP_PLANS,
  PROSPER_EN_CHECKOUT_PLANS,
  PROSPER_EN_FRONT_PLANS,
  PROSPER_EN_PLAN_IDS,
  PROSPER_EN_UPSELL_PLANS,
  isProsperEnPlan,
} from "../prosper-en/config";
import { whopCheckoutUrl } from "../whop-checkout";
import { prosperEnDelivery } from "../prosper-en/delivery";
import { htmlResponse } from "../static-page";
import { TTP_PIXEL_ID } from "../purchase-tracking";
import { isProspererPlan } from "../prosperer/config";

const read = (path: string) => readFileSync(path, "utf8");

describe("prosper-en English offer isolation", () => {
  it("keeps Oferta 1 plan mapping unchanged", () => {
    expect(WHOP_PLANS["27"]?.plan).toBe("plan_x83Q8LN4Y75xc");
    expect(WHOP_PLANS["47"]?.plan).toBe("plan_CJZVd9Ig6KuKC");
    expect(WHOP_PLANS["77"]?.plan).toBe("plan_UUrKDwJGB27W7");
    expect(WHOP_PLANS["100"]?.plan).toBe("plan_ii5pyyspH5Q9U");
    expect(WHOP_PLANS["27"]?.redirect).toBe("/upsell");
    expect(tierFromPlan("plan_x83Q8LN4Y75xc")).toBe(2700);
    expect(tierFromPlan(OFFER2_FRONT_PLANS["27"])).toBe(2700);
    expect(tierFromPlan(OFFER3_FRONT_PLANS["27"])).toBe(2700);
    expect(tierFromPlan(OFFER4_FRONT_PLANS["27"])).toBe(2700);
    expect(isProsperEnPlan("plan_x83Q8LN4Y75xc")).toBe(false);
    expect(isProspererPlan(PROSPER_EN_FRONT_PLANS.seed.planId)).toBe(false);
  });

  it("maps only the 11 prosper-en plan ids and exact checkout links", () => {
    expect(PROSPER_EN_PLAN_IDS).toHaveLength(11);
    expect(PROSPER_EN_FRONT_PLANS.seed.checkoutUrl).toBe("https://whop.com/checkout/ch_Y2pTQRoRZgYg9yH/");
    expect(PROSPER_EN_FRONT_PLANS.roots.checkoutUrl).toBe("https://whop.com/checkout/ch_Td7NVW01J7i6ErR/");
    expect(PROSPER_EN_FRONT_PLANS.harvest.checkoutUrl).toBe("https://whop.com/checkout/ch_x9jARwdUI5gPZxz/");
    expect(PROSPER_EN_FRONT_PLANS.legacy.checkoutUrl).toBe("https://whop.com/checkout/ch_Pk1B389iG32whzB/");
    expect(PROSPER_EN_FRONT_PLANS.seed.usd).toBe(27);
    expect(PROSPER_EN_FRONT_PLANS.roots.usd).toBe(47);
    expect(PROSPER_EN_FRONT_PLANS.harvest.usd).toBe(77);
    expect(PROSPER_EN_FRONT_PLANS.legacy.usd).toBe(100);
    expect(PROSPER_EN_FRONT_PLANS.seed.planId).toBe("plan_fpZr4PK0Spyos");
    expect(PROSPER_EN_FRONT_PLANS.roots.planId).toBe("plan_3lcxeTe7SA4vs");
    expect(PROSPER_EN_FRONT_PLANS.harvest.planId).toBe("plan_rCNUrjgXUKx0L");
    expect(PROSPER_EN_FRONT_PLANS.legacy.planId).toBe("plan_YdfrCBNNJDAyr");
    expect(PROSPER_EN_BUMP_PLANS.bump9.checkoutUrl).toBe("https://whop.com/checkout/ch_y28bXBBJopjQnB4/");
    expect(PROSPER_EN_BUMP_PLANS.bump12.checkoutUrl).toBe("https://whop.com/checkout/ch_FI6LyNzojHBh3FS/");
    expect(PROSPER_EN_BUMP_PLANS.bump15.checkoutUrl).toBe("https://whop.com/checkout/ch_if7dlIxyjpxVfkP/");
    expect(PROSPER_EN_UPSELL_PLANS["97"].checkoutUrl).toBe("https://whop.com/checkout/ch_olpCutYyZHYSaKd/");
    expect(PROSPER_EN_UPSELL_PLANS.sanctuary.checkoutUrl).toBe("https://whop.com/checkout/ch_v31kBun6IYgPl88/");
    expect(PROSPER_EN_UPSELL_PLANS.seals.checkoutUrl).toBe("https://whop.com/checkout/ch_lA6adZ0Lg9rpb7j/");
    expect(PROSPER_EN_UPSELL_PLANS.bundle.checkoutUrl).toBe("https://whop.com/checkout/ch_vdsvnMJwPWqAoD4/");
    expect(tierFromPlan(PROSPER_EN_FRONT_PLANS.seed.planId)).toBe(2700);
    expect(tierFromPlan(PROSPER_EN_FRONT_PLANS.legacy.planId)).toBe(10000);
    expect(tierFromPlan(PROSPER_EN_UPSELL_PLANS["97"].planId)).toBe(9700);
    expect(tierFromPlan("plan_x83Q8LN4Y75xc")).toBe(2700);
    expect(whopPlanForTier("97")).toEqual({ plan: "plan_WXcf2OYijLKtU", redirect: "/upsell-2" });
    expect(whopPlanForTier("pe-seed")).toEqual({ plan: "plan_fpZr4PK0Spyos", redirect: "/prosper-en/upsell" });
    expect(whopPlanForTier("pe-97")?.redirect).toBe("/prosper-en/upsell-2");
    expect(whopPlanForTier("pe-sanctuary")?.redirect).toBe("/prosper-en/upsell-3");
    expect(whopPlanForTier("pe-seals")?.redirect).toBe("/prosper-en/members");
    expect(whopPlanForTier("pe-bundle")?.redirect).toBe("/prosper-en/members");
    expect(Object.keys(PROSPER_EN_CHECKOUT_PLANS)).toHaveLength(11);
  });

  it("delivers Oferta 1 English files and members access for prosper-en plans only", () => {
    const front = prosperEnDelivery([PROSPER_EN_FRONT_PLANS.seed.planId], "Ada Lovelace");
    expect(front?.html).toContain("/members");
    expect(front?.html).toContain("Seed_of_Faith_50_Prayers");
    expect(front?.html).not.toContain("/prosperer/members");
    const plan = prosperEnDelivery([PROSPER_EN_UPSELL_PLANS["97"].planId], "Ada");
    expect(plan?.html).toContain("The_90_Day_Sacred_Activation_Plan");
    const seals = prosperEnDelivery([PROSPER_EN_UPSELL_PLANS.seals.planId], "Ada");
    expect(seals?.html).toContain("The_7_Holy_Seals");
    expect(prosperEnDelivery(["plan_x83Q8LN4Y75xc"], "Ada")).toBeNull();
  });

  it("serves isolated English pages with Oferta 1 tracking, VSLs, and no competitor links", async () => {
    const front = read("src/site/prosper-en.html");
    expect(front).toContain('html lang="en"');
    expect(front).toContain("/checkout/pe-seed");
    expect(front).toContain("/checkout/pe-legacy");
    expect(front).toContain("I choose to begin – $27");
    expect(front).toContain("I choose to grow – $47");
    expect(front).toContain("I choose to prosper – $77");
    expect(front).toContain("I choose the complete blessing – $100");
    expect(front).toContain("v:27");
    expect(front).toContain("v:47");
    expect(front).toContain("v:77");
    expect(front).toContain("v:100");
    expect(front).not.toContain("I choose to begin – $17");
    expect(front).not.toContain("I choose the complete blessing – $97");
    expect(front).not.toContain("https://whop.com/checkout/ch_");
    expect(front).toContain("https://durable-seashell-newt-78.hostingersite.com/media/prosper-en/vsl.mp4");
    expect(front).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
    expect(front).toContain("InitiateCheckout");
    expect(front).not.toContain("impultienda");
    expect(front).not.toContain("Purchase");
    const upsell = read("src/site/prosper-en-upsell.html");
    expect(upsell).toContain("/__l5e/assets-v1/0c229ad4-0b86-4e33-9ee4-2f913ecc95e1/upsell_vsl.mp4");
    expect(upsell).toContain("/checkout/pe-97");
    expect(upsell).not.toContain("https://whop.com/checkout/ch_");
    expect(read("src/site/prosper-en-upsell-2.html")).toContain("/checkout/pe-sanctuary");
    expect(read("src/site/prosper-en-upsell-3.html")).toContain("/checkout/pe-seals");
    expect(read("src/site/prosper-en-bundle.html")).toContain("/checkout/pe-bundle");
    expect(upsell).toContain("/prosper-en/upsell-2");
    expect(upsell).toContain("/prosper-en/bundle");
    expect(read("src/site/prosper-en-upsell-2.html")).toContain(
      "/__l5e/assets-v1/6af5dc87-247b-4cd7-aa0f-feb6978a432a/upsell2_vsl.mp4",
    );
    expect(read("src/site/prosper-en-upsell-3.html")).toContain(
      "/__l5e/assets-v1/89acda71-9464-41d6-9745-c980ce0573e5/upsell3_vsl.mp4",
    );
    expect(read("src/site/offer.html")).not.toContain("prosper-en");
    expect(read("src/site/upsell.html")).not.toContain("prosper-en");
    const html = await htmlResponse(front).text();
    expect(html).toContain("data-funnel-tracking");
    expect(html).toContain("DJad/hWfwLzPQUXAUO2");
  });

  it("creates a fresh checkout configuration with prosper-en metadata and the next-step redirect", async () => {
    const fetchMock = async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        variant_id?: string;
        redirect_url?: string;
        metadata?: Record<string, string>;
      };
      expect(body.variant_id).toBe("plan_fpZr4PK0Spyos");
      expect(body.metadata?.["funnel"]).toBe("prosper-en");
      expect(body.metadata?.["lang"]).toBe("en");
      expect(body.metadata?.["stage"]).toBe("front");
      expect(body.metadata?.["tier"]).toBe("seed");
      expect(body.metadata?.["utm_source"]).toBe("FB");
      expect(body.metadata?.["fbp"]).toBe("fb.1.test");
      expect(body.redirect_url).toContain("https://timetoprosperity.com/prosper-en/upsell");
      return new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_fresh_seed/" }), { status: 200 });
    };
    const previous = process.env["WHOP_API_KEY"];
    process.env["WHOP_API_KEY"] = "test-whop-key";
    try {
      const result = await whopCheckoutUrl(
        "pe-seed",
        "t27__FB",
        { utm_source: "FB", sck: "pf_testsession" },
        { fbp: "fb.1.test", fbc: "fb.1.click" },
        fetchMock as typeof fetch,
        0,
      );
      expect(result).toEqual({ url: "https://whop.com/checkout/ch_fresh_seed/?utm_source=FB&sck=pf_testsession" });
    } finally {
      if (previous === undefined) delete process.env["WHOP_API_KEY"];
      else process.env["WHOP_API_KEY"] = previous;
    }
  });

  it("keeps Oferta 1 checkout metadata free of prosper-en fields", async () => {
    const fetchMock = async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as { metadata?: Record<string, string>; redirect_url?: string };
      expect(body.metadata?.["funnel"]).toBeUndefined();
      expect(body.metadata?.["tier"]).toBe("27");
      expect(body.redirect_url).toContain("/upsell");
      expect(body.redirect_url).not.toContain("prosper-en");
      return new Response(JSON.stringify({ purchase_url: "https://whop.com/checkout/ch_offer1/" }), { status: 200 });
    };
    const previous = process.env["WHOP_API_KEY"];
    process.env["WHOP_API_KEY"] = "test-whop-key";
    try {
      await whopCheckoutUrl("27", "t27__FB", { utm_source: "FB" }, {}, fetchMock as typeof fetch, 0);
    } finally {
      if (previous === undefined) delete process.env["WHOP_API_KEY"];
      else process.env["WHOP_API_KEY"] = previous;
    }
  });
});
