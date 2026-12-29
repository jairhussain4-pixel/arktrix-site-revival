import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MEMBER_O4_SESSION_KEY, MEMBER_O4_SYNC_KEYS, MEMBER_SESSION_KEY, MEMBER_SYNC_KEYS } from "../member-sync-keys";
import { TTP_PIXEL_ID } from "../purchase-tracking";
import { deliveryEmailHtml, sanctuaryEmailHtml, sealsEmailHtml } from "../stripe-delivery";
import { vipEmailForTier } from "../vip-delivery";

vi.mock("@tanstack/react-start", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-start")>("@tanstack/react-start");
  return {
    ...actual,
    useServerFn: () => async () => ({ purchased: false }),
  };
});

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    createFileRoute: () => (opts: { component?: unknown; head?: unknown; server?: unknown }) => ({
      ...opts,
      options: opts,
    }),
  };
});

describe("offer 4 members isolation", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = () => {};
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("keeps Offer 4 progress keys separate from Offer 1 members keys", () => {
    expect(MEMBER_O4_SYNC_KEYS).toEqual(["ttp4_streak", "ttp4_prosperity", "ttp4_counsel_history", "ttp4_fav_verses"]);
    expect(MEMBER_O4_SESSION_KEY).toBe("ttp4_member");
    for (const key of MEMBER_O4_SYNC_KEYS) expect(MEMBER_SYNC_KEYS).not.toContain(key);
    expect(MEMBER_SESSION_KEY).toBe("ttp_member");
  });

  it("renders /offer-4/members with a VIP link to /offer-4/vip-blessing and ttp4 progress", async () => {
    localStorage.setItem("ttp_prosperity", JSON.stringify({ value: 88, day: "2026-12-22", submitted: [], updatedAt: null }));
    localStorage.setItem("ttp4_prosperity", JSON.stringify({ value: 41, day: "2026-12-22", submitted: [], updatedAt: null }));
    localStorage.setItem(MEMBER_O4_SESSION_KEY, JSON.stringify({ email: "o4@example.test", token: "tok_o4" }));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const { Route } = await import("@/routes/offer-4.members");
    const Comp = (Route as unknown as { component: () => ReactNode }).component;
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <Comp />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Seed of Faith")).toBeInTheDocument();
    const vipLinks = screen.getAllByRole("link", { name: /VIP Blessing/i });
    expect(vipLinks.length).toBeGreaterThan(0);
    for (const link of vipLinks) expect(link).toHaveAttribute("href", "/offer-4/vip-blessing");
    expect(vipLinks.some((link) => link.getAttribute("href") === "/vip-blessing")).toBe(false);
    expect(JSON.parse(localStorage.getItem("ttp_prosperity") ?? "{}").value).toBe(88);
    expect(readFileSync("src/routes/offer-4.members.tsx", "utf8")).toContain("ttp4_prosperity");
    expect(readFileSync("src/components/members-4/Offer4MembersTracking.tsx", "utf8")).toContain("TTP_PIXEL_ID");
    expect(readFileSync("src/components/members-4/Offer4MembersTracking.tsx", "utf8")).toContain("DJad/hWfwLzPQUXAUO2");
    expect(TTP_PIXEL_ID).toBe("1212348984451105");
  });

  it("leaves /members pointing at Offer 1 VIP Blessing", () => {
    const members = readFileSync("src/routes/members.tsx", "utf8");
    expect(members).toContain('href="/vip-blessing"');
    expect(members).not.toContain("offer-4");
    expect(members).not.toContain("ttp4_");
  });

  it("keeps Offer 1 delivery emails on /members and Offer 4 emails on /offer-4/members", () => {
    expect(deliveryEmailHtml(null, "Seed", "https://timetoprosperity.com/downloads/x.pdf")).toContain("https://timetoprosperity.com/members");
    expect(deliveryEmailHtml(null, "Seed", "https://timetoprosperity.com/downloads/x.pdf", false, "/offer-4/members")).toContain("https://timetoprosperity.com/offer-4/members");
    expect(sanctuaryEmailHtml(null)).toContain("https://timetoprosperity.com/members");
    expect(sanctuaryEmailHtml(null, "/offer-4/members")).toContain("https://timetoprosperity.com/offer-4/members");
    expect(sealsEmailHtml(null, "https://timetoprosperity.com/downloads/seals.pdf")).toContain("https://timetoprosperity.com/members");
    expect(sealsEmailHtml(null, "https://timetoprosperity.com/downloads/seals.pdf", "/offer-4/members")).toContain("https://timetoprosperity.com/offer-4/members");
    expect(vipEmailForTier(114700, null, "https://timetoprosperity.com")?.html).toContain("https://timetoprosperity.com/members");
    expect(vipEmailForTier(114700, null, "https://timetoprosperity.com", "/offer-4/members")?.html).toContain("https://timetoprosperity.com/offer-4/members");
  });
});
