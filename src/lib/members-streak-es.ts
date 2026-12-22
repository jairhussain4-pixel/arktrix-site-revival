/** Local streak, mission and prosperity helpers for the members area. Browser-safe. */

export interface StreakState {
  streak: number;
  best: number;
  lastDay: string;
  missions: Record<string, string[]>;
}

export interface ProsperityState {
  value: number;
  submitted: Record<string, string[]>;
}

export const EMPTY_STREAK: StreakState = {
  streak: 0,
  best: 0,
  lastDay: "",
  missions: {},
};

/** New members start close to completing prosperity, matching the members home screen. */
export const EMPTY_PROSPERITY: ProsperityState = {
  value: 76,
  submitted: {},
};

export const MISSION_PROSPERITY_STEP = 2;

export function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function previousDayKey(key: string): string {
  const [yearText, monthText, dayText] = key.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return dayKey(date);
}

export function checkIn(state: StreakState, today: string): StreakState {
  if (!today || state.lastDay === today) return state;
  const streak = state.lastDay === previousDayKey(today) ? state.streak + 1 : 1;
  return {
    ...state,
    streak,
    best: Math.max(state.best, streak),
    lastDay: today,
  };
}

export function missionsToday(state: StreakState, today: string): string[] {
  return state.missions[today] ?? [];
}

export function submittedToday(pros: ProsperityState, today: string): string[] {
  return pros.submitted[today] ?? [];
}

export function toggleMission(state: StreakState, today: string, id: string): StreakState {
  const current = missionsToday(state, today);
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  return {
    ...state,
    missions: { ...state.missions, [today]: next },
  };
}

export function submitMissions(pros: ProsperityState, today: string, pending: string[]): ProsperityState {
  if (pending.length === 0) return pros;
  const already = submittedToday(pros, today);
  const added = pending.filter((id) => !already.includes(id));
  if (added.length === 0) return pros;
  return {
    value: Math.min(100, pros.value + added.length * MISSION_PROSPERITY_STEP),
    submitted: { ...pros.submitted, [today]: [...already, ...added] },
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isStringArrayRecord(value: unknown): value is Record<string, string[]> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value).every(isStringArray);
}

export function isStreakState(value: unknown): value is StreakState {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  if (!("streak" in value) || !("best" in value) || !("lastDay" in value) || !("missions" in value)) {
    return false;
  }
  return (
    typeof value.streak === "number" &&
    typeof value.best === "number" &&
    typeof value.lastDay === "string" &&
    isStringArrayRecord(value.missions)
  );
}

export function isProsperityState(value: unknown): value is ProsperityState {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  if (!("value" in value) || !("submitted" in value)) return false;
  return typeof value.value === "number" && isStringArrayRecord(value.submitted);
}
