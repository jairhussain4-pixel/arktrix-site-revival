import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches isolated pages for /quiz-4 and /offer-4", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/quiz-4").at(-1)?.routeId).toBe("/quiz-4");
    expect(router.matchRoutes("/offer-4").at(-1)?.routeId).toBe("/offer-4");
  });

  it("matches Offer 4 checkout and cloned upsell pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/checkout-4").at(-1)?.routeId).toBe("/checkout-4/");
    expect(router.matchRoutes("/checkout-4/97").at(-1)?.routeId).toBe("/checkout-4/$tier");
    expect(router.matchRoutes("/offer-4/upsell").at(-1)?.routeId).toBe("/offer-4/upsell");
    expect(router.matchRoutes("/offer-4/upsell-2").at(-1)?.routeId).toBe("/offer-4/upsell-2");
    expect(router.matchRoutes("/offer-4/upsell-3").at(-1)?.routeId).toBe("/offer-4/upsell-3");
    expect(router.matchRoutes("/offer-4/vip-blessing").at(-1)?.routeId).toBe(
      "/offer-4/vip-blessing",
    );
    expect(router.matchRoutes("/offer-4/members").at(-1)?.routeId).toBe("/offer-4/members");
    expect(router.matchRoutes("/members").at(-1)?.routeId).toBe("/members");
  });

  it("matches isolated pages for /prosperer", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/prosperer").at(-1)?.routeId).toBe("/prosperer");
    expect(router.matchRoutes("/prosperer/upsell").at(-1)?.routeId).toBe("/prosperer/upsell");
    expect(router.matchRoutes("/prosperer/upsell-2").at(-1)?.routeId).toBe("/prosperer/upsell-2");
    expect(router.matchRoutes("/prosperer/upsell-3").at(-1)?.routeId).toBe("/prosperer/upsell-3");
    expect(router.matchRoutes("/prosperer/vip-blessing").at(-1)?.routeId).toBe("/prosperer/vip-blessing");
    expect(router.matchRoutes("/prosperer/members").at(-1)?.routeId).toBe("/prosperer/members");
    expect(router.matchRoutes("/prosperer/checkout/graine").at(-1)?.routeId).toBe("/prosperer/checkout/$tier");
    expect(router.matchRoutes("/").at(-1)?.routeId).not.toBe("/prosperer");
    expect(router.matchRoutes("/upsell").at(-1)?.routeId).toBe("/upsell");
  });

  it("matches isolated pages for /prosper-en", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/prosper-en").at(-1)?.routeId).toBe("/prosper-en");
    expect(router.matchRoutes("/prosper-en/upsell").at(-1)?.routeId).toBe("/prosper-en/upsell");
    expect(router.matchRoutes("/prosper-en/upsell-2").at(-1)?.routeId).toBe("/prosper-en/upsell-2");
    expect(router.matchRoutes("/prosper-en/upsell-3").at(-1)?.routeId).toBe("/prosper-en/upsell-3");
    expect(router.matchRoutes("/prosper-en/bundle").at(-1)?.routeId).toBe("/prosper-en/bundle");
    expect(router.matchRoutes("/prosper-en/members").at(-1)?.routeId).toBe("/prosper-en/members");
    expect(router.matchRoutes("/prosper-en/checkout/seed").at(-1)?.routeId).toBe("/prosper-en/checkout/$tier");
    expect(router.matchRoutes("/").at(-1)?.routeId).not.toBe("/prosper-en");
    expect(router.matchRoutes("/upsell").at(-1)?.routeId).toBe("/upsell");
    expect(router.matchRoutes("/members").at(-1)?.routeId).toBe("/members");
  });
});
