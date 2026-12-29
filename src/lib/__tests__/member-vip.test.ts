import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmedMemberVip } from "../member-vip.server";
import { signMember } from "../member-session.server";
import { OFFER4_VIP_PLANS, VIP_WHOP_PLANS } from "../whop";

const fetchMock = vi.fn<typeof fetch>();
const email = "vip@example.test";
const payment = (planId: string, overrides: Record<string, unknown> = {}) => ({
  variant_id: planId, customer_email: email, status: "paid", substatus: "succeeded", ...overrides,
});
const respond = (data: unknown[], cursor?: string) => new Response(JSON.stringify({ data, page_info: cursor ? { end_cursor: cursor } : {} }));
beforeEach(() => {
  vi.stubEnv("MEMBER_SESSION_SECRET", "test-secret");
  vi.stubEnv("WHOP_API_KEY", "test-key");
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); fetchMock.mockReset(); });

describe("VIP purchase confirmation", () => {
  it.each([...Object.values(VIP_WHOP_PLANS).map(({ plan }) => plan), ...Object.values(OFFER4_VIP_PLANS)])("confirms a paid VIP plan %s", async (plan) => {
    fetchMock.mockResolvedValue(respond([payment(plan)]));
    expect(await confirmedMemberVip(await signMember(email))).toEqual({ purchased: true });
  });
  it.each([
    { status: "open", substatus: "failed" },
    { status: "refunded", substatus: "refunded" },
    { customer_email: "someoneelse@example.test" },
    { customer_email: null },
    { variant_id: "plan_front" },
  ])("does not confirm an unrelated or unpaid purchase: %j", async (overrides) => {
    fetchMock.mockResolvedValue(respond([payment("plan_9k9neLyKigznZ", overrides)]));
    expect(await confirmedMemberVip(await signMember(email))).toEqual({ purchased: false });
  });
  it("rejects a forged session before contacting Whop", async () => {
    await expect(confirmedMemberVip("forged.invalid")).rejects.toThrow("Unauthorized");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("checks later pages and matches emails case-insensitively", async () => {
    fetchMock.mockResolvedValueOnce(respond([], "next-page"));
    fetchMock.mockResolvedValueOnce(respond([payment("plan_9k9neLyKigznZ", { customer_email: "VIP@example.test" })]));
    expect(await confirmedMemberVip(await signMember(email))).toEqual({ purchased: true });
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get("after")).toBe("next-page");
  });
  it("treats provider failure as unknown, not unpurchased", async () => {
    fetchMock.mockResolvedValue(new Response("Unavailable", { status: 503 }));
    await expect(confirmedMemberVip(await signMember(email))).rejects.toThrow("unavailable");
  });
  it("recognizes a VIP plan in the purchased line items", async () => {
    fetchMock.mockResolvedValue(respond([payment("plan_front", { line_items: [{ variant_id: "plan_9k9neLyKigznZ" }] })]));
    expect(await confirmedMemberVip(await signMember(email))).toEqual({ purchased: true });
  });
  it("does not grant VIP for another customer's VIP line item", async () => {
    fetchMock.mockResolvedValue(respond([payment("plan_front", { customer_email: "other@example.test", line_items: [{ variant_id: "plan_9k9neLyKigznZ" }] })]));
    expect(await confirmedMemberVip(await signMember(email))).toEqual({ purchased: false });
  });
  it("treats incomplete history as unknown", async () => {
    fetchMock.mockImplementation(async () => respond([], "more"));
    await expect(confirmedMemberVip(await signMember(email))).rejects.toThrow("incomplete");
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});