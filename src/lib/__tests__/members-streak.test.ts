import { describe, it, expect } from "vitest";
import { checkIn, toggleMission, missionsToday, EMPTY_STREAK } from "../members-streak";
import { verseOfDay } from "../members-content";

describe("daily streak", () => {
  it("first visit starts at 1", () => { expect(checkIn(EMPTY_STREAK, "2026-11-11").streak).toBe(1); });
  it("same day does not increase", () => {
    const a = checkIn(EMPTY_STREAK, "2026-11-11");
    expect(checkIn(a, "2026-11-11").streak).toBe(1);
  });
  it("consecutive day increases, across month end", () => {
    const a = checkIn(EMPTY_STREAK, "2026-11-30");
    expect(checkIn(a, "2026-12-01").streak).toBe(2);
  });
  it("missing a day restarts at 1 but keeps best", () => {
    let s = checkIn(EMPTY_STREAK, "2026-11-10");
    s = checkIn(s, "2026-11-11");
    s = checkIn(s, "2026-11-13");
    expect(s.streak).toBe(1);
    expect(s.best).toBe(2);
  });
  it("missions reset on a new day", () => {
    const s = toggleMission(EMPTY_STREAK, "2026-11-11", "pray");
    expect(missionsToday(s, "2026-11-11")).toEqual(["pray"]);
    expect(missionsToday(s, "2026-11-12")).toEqual([]);
  });
});

describe("verse of the day", () => {
  it("is stable within a day and changes between days", () => {
    expect(verseOfDay("2026-11-11")).toEqual(verseOfDay("2026-11-11"));
    expect(verseOfDay("2026-11-11").ref).not.toBe(verseOfDay("2026-11-12").ref);
  });
});
