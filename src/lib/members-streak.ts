/** Pure streak logic for the members area. Day keys are local "YYYY-MM-DD". */
export interface StreakState { last: string | null; streak: number; best: number; doneDay: string | null; done: string[] }

export const EMPTY_STREAK: StreakState = { last: null, streak: 0, best: 0, doneDay: null, done: [] };

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function prevDay(key: string): string {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/** Register a visit: same day = unchanged, next day = +1, gap = restart at 1. */
export function checkIn(s: StreakState, today: string): StreakState {
  if (s.last === today) return s;
  const streak = s.last === prevDay(today) ? s.streak + 1 : 1;
  return { ...s, last: today, streak, best: Math.max(s.best, streak) };
}

/** Toggle a daily mission; the list resets each new day. */
export function toggleMission(s: StreakState, today: string, id: string): StreakState {
  const done = s.doneDay === today ? s.done : [];
  const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
  return { ...s, doneDay: today, done: next };
}

export function missionsToday(s: StreakState, today: string): string[] {
  return s.doneDay === today ? s.done : [];
}
