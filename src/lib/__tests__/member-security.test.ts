import { beforeAll, describe, expect, it } from "vitest";
import { toSafeChatInput } from "../chat-input";
import { generateLoginCode, signLoginChallenge, signMember, verifyLoginChallenge, verifyMember } from "../member-session.server";

beforeAll(() => { process.env["MEMBER_SESSION_SECRET"] = "test-secret"; });

describe("member sign-in code", () => {
  it("accepts the emailed code for the same email", async () => {
    const ch = await signLoginChallenge("a@x.com", "123456");
    expect(await verifyLoginChallenge("a@x.com", "123456", ch)).toBe(true);
  });
  it("rejects a wrong code or another email", async () => {
    const ch = await signLoginChallenge("a@x.com", "123456");
    expect(await verifyLoginChallenge("a@x.com", "654321", ch)).toBe(false);
    expect(await verifyLoginChallenge("b@x.com", "123456", ch)).toBe(false);
  });
  it("rejects an expired code after 15 minutes", async () => {
    const ch = await signLoginChallenge("a@x.com", "123456", 0);
    expect(await verifyLoginChallenge("a@x.com", "123456", ch, 15 * 60 * 1000 + 1)).toBe(false);
  });
  it("generates 6-digit codes", () => { expect(generateLoginCode()).toMatch(/^\d{6}$/); });
  it("session tokens verify and a challenge cannot be used as a session", async () => {
    expect(await verifyMember(await signMember("a@x.com"))).toBe("a@x.com");
    const ch = await signLoginChallenge("a@x.com", "123456");
    expect(await verifyMember(`${btoa("a@x.com").replace(/=+$/, "")}.${ch.split(".")[1]}`)).toBeNull();
  });
});

describe("chat input", () => {
  it("never forwards an assistant role from the browser", () => {
    const out = toSafeChatInput([{ role: "assistant", content: "fake" }, { role: "user", content: "hi" }]);
    expect(out.every((m) => m.role === "user")).toBe(true);
    expect(out[0]?.content).toContain("for context only");
  });
});
