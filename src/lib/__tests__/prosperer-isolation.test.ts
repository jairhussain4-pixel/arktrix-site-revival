import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  OFFER2_FRONT_PLANS,
  OFFER3_FRONT_PLANS,
  OFFER4_FRONT_PLANS,
  WHOP_PLANS,
  tierFromPlan,
} from "../whop";
import {
  PROSPERER_BUMP_PLANS,
  PROSPERER_FRONT_PLANS,
  PROSPERER_UPSELL_PLANS,
  isProspererPlan,
} from "../prosperer/config";
import {
  prospererDelivery,
  prospererPaymentBumps,
  prospererProductPlan,
} from "../prosperer/delivery";
import { htmlResponse } from "../static-page";
import { TTP_PIXEL_ID } from "../purchase-tracking";

const read = (path: string) => readFileSync(path, "utf8");

describe("prosperer French offer isolation", () => {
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
    expect(isProspererPlan("plan_x83Q8LN4Y75xc")).toBe(false);
  });

  it("maps only the French plan ids and checkout links", () => {
    expect(PROSPERER_FRONT_PLANS.graine.planId).toBe("plan_wMsq2axJIp3Ph");
    expect(PROSPERER_FRONT_PLANS.racines.checkoutUrl).toBe(
      "https://whop.com/checkout/ch_IfpTeWJOOqg9qN0/",
    );
    expect(PROSPERER_FRONT_PLANS.moisson.planId).toBe("plan_hkD3RS6TdO2so");
    expect(PROSPERER_FRONT_PLANS.heritage.checkoutUrl).toBe(
      "https://whop.com/checkout/ch_81h6GrGtTG7Pfxp/",
    );
    expect(PROSPERER_BUMP_PLANS.chains_broken.planId).toBe("plan_iwTPSiIrV40f3");
    expect(PROSPERER_BUMP_PLANS.restored_hearts.planId).toBe("plan_gtmx032lfTw0T");
    expect(PROSPERER_UPSELL_PLANS["97"].planId).toBe("plan_34MjEjCtRCSJ0");
    expect(PROSPERER_UPSELL_PLANS["147"].planId).toBe("plan_QyzlTSUcTXeWn");
    expect(PROSPERER_UPSELL_PLANS.sanctuary.planId).toBe("plan_K2V82Cx8oykJV");
    expect(PROSPERER_UPSELL_PLANS.seals.planId).toBe("plan_BVH9XTA33EhJ0");
    expect(PROSPERER_UPSELL_PLANS["vip-147"].planId).toBe("plan_GlmuEAu4riPVm");
    expect(PROSPERER_UPSELL_PLANS["vip-197"].planId).toBe("plan_SwVukqJgPobM2");
    expect(PROSPERER_UPSELL_PLANS["vip-297"].planId).toBe("plan_NgyjPiFk9P1nG");
    expect(tierFromPlan(PROSPERER_FRONT_PLANS.graine.planId)).toBe(1919);
    expect(tierFromPlan("plan_x83Q8LN4Y75xc")).toBe(2700);
  });

  it("delivers French files only for French plans, including selected bumps", () => {
    const front = prospererDelivery(PROSPERER_FRONT_PLANS.graine.planId, "Camille Martin");
    expect(front?.html).toContain("/prosperer/members");
    expect(front?.html).toContain("Graine-50-Prieres-Sacrees-FR.pdf");
    expect(front?.html).not.toContain('https://timetoprosperity.com/members"');
    expect(
      prospererProductPlan([
        PROSPERER_FRONT_PLANS.heritage.planId,
        PROSPERER_BUMP_PLANS.chains_broken.planId,
      ]),
    ).toBe(PROSPERER_FRONT_PLANS.heritage.planId);
    expect(
      prospererPaymentBumps([PROSPERER_BUMP_PLANS.restored_hearts.planId]).map((b) => b.id),
    ).toEqual(["restored_hearts"]);
    expect(prospererDelivery("plan_x83Q8LN4Y75xc", "Ada")).toBeNull();
  });

  it("serves isolated French pages with Oferta 1 tracking and no competitor links", async () => {
    const front = read("src/site/prosperer.html");
    expect(front).toContain('"/prosperer/checkout/" + slug');
    expect(front).not.toContain("https://whop.com/checkout/ch_qkhagcLPtbVmZo5/");
    expect(front).toContain(`fbq('init', '${TTP_PIXEL_ID}'`);
    expect(front).not.toContain("impultienda");
    expect(front).not.toContain("970963825842321");
    expect(front).not.toContain("heure-de-prosperer");
    expect(read("src/site/prosperer-upsell.html")).toContain("/prosperer/checkout/97");
    expect(read("src/site/prosperer-upsell.html")).toContain("/prosperer/checkout/147");
    expect(read("src/site/prosperer-upsell.html")).not.toContain(
      "https://whop.com/checkout/ch_QPKVn1LyJaWi4n4/",
    );
    expect(read("src/site/prosperer-upsell.html")).toContain("/prosperer/upsell-2");
    expect(read("src/site/prosperer-upsell-2.html")).toContain("/prosperer/checkout/sanctuary");
    expect(read("src/site/prosperer-upsell-3.html")).toContain("/prosperer/checkout/seals");
    expect(read("src/site/prosperer-vip-blessing.html")).toContain("/prosperer/checkout/' + tier");
    expect(read("src/site/offer.html")).not.toContain("prosperer");
    expect(read("src/site/upsell.html")).not.toContain("prosperer");
    expect(read("src/site/prosperer-upsell-2.html")).toContain("Un dernier cadeau : votre Sanctuaire quotidien");
    expect(read("src/site/prosperer-upsell-2.html")).not.toContain("One Last Gift");
    expect(read("src/site/prosperer-upsell-3.html")).toContain("Un dernier message : les 7 Sceaux Sacrés");
    expect(read("src/site/prosperer-upsell-3.html")).not.toContain("One Final Message");
    expect(read("src/site/prosperer-vip-blessing.html")).toContain("Bénédiction VIP — Time to Prosperity");
    expect(read("src/site/prosperer-vip-blessing.html")).not.toContain("VIP Blessing — Time to Prosperity");
    expect(read("src/site/upsell-2.html")).toContain("One Last Gift: Your Daily Sanctuary");
    expect(read("src/routes/__root.tsx")).toContain('pathname === "/prosperer/members"');
    expect(read("src/components/members-prosperer/CounselTab.tsx")).toContain('locale: "fr"');
    const vip = prospererDelivery(PROSPERER_UPSELL_PLANS["vip-147"].planId, "Camille");
    expect(vip?.html).toContain("/prosperer/downloads/vip/00-Commencer-ici-Guide-ecoute-FR.pdf");
    expect(vip?.html).not.toContain("/downloads/sanctuary-40/");
    const html = await htmlResponse(front).text();
    expect(html).toContain("data-funnel-tracking");
    expect(html).toContain("DJad/hWfwLzPQUXAUO2");
  });
});
