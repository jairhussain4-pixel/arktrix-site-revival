import { describe, it, expect } from "vitest";
import { dueStep } from "./abandon-recovery";
const t0 = Date.parse("2026-11-23T00:00:00Z");
const lead = (step_sent: number, purchased_at: string | null = null) => ({ step_sent, created_at: "2026-11-23T00:00:00Z", purchased_at });
describe("dueStep", () => {
  it("1st email after 1h", () => { expect(dueStep(lead(0), t0 + 59 * 60e3)).toBeNull(); expect(dueStep(lead(0), t0 + 3600e3)).toBe(1); });
  it("2nd email after 12h", () => { expect(dueStep(lead(1), t0 + 11 * 3600e3)).toBeNull(); expect(dueStep(lead(1), t0 + 12 * 3600e3)).toBe(2); });
  it("3rd email after 24h", () => { expect(dueStep(lead(2), t0 + 24 * 3600e3)).toBe(3); });
  it("stops after 3 emails", () => { expect(dueStep(lead(3), t0 + 99 * 3600e3)).toBeNull(); });
  it("stops after purchase", () => { expect(dueStep(lead(0, "2026-11-23T00:10:00Z"), t0 + 5 * 3600e3)).toBeNull(); });
});
