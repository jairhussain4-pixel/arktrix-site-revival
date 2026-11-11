import { describe, it, expect } from "vitest";
import { missionsOfDay } from "@/lib/members-content";
describe("missionsOfDay", () => {
  it("gives 3 stable missions per day", () => {
    expect(missionsOfDay("2026-11-11")).toEqual(missionsOfDay("2026-11-11"));
    expect(missionsOfDay("2026-11-11")).toHaveLength(3);
  });
  it("changes missions on a new day", () => {
    const a = missionsOfDay("2026-11-11").map((m) => m.id).join();
    const b = missionsOfDay("2026-11-12").map((m) => m.id).join();
    expect(a).not.toEqual(b);
  });
});
