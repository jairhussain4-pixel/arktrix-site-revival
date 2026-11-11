import { useEffect } from "react";
import { Check, Flame, Sparkles, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { DAILY_MISSIONS, MILESTONES, verseOfDay } from "@/lib/members-content";
import { checkIn, dayKey, EMPTY_PROSPERITY, EMPTY_STREAK, missionsToday, submitMissions, submittedToday, toggleMission, type ProsperityState, type StreakState } from "@/lib/members-streak";
import { useLocalState } from "./use-local-state";

export function HomeTab({ onOpenCounsel }: { onOpenCounsel?: () => void }) {
  const [state, setState, ready] = useLocalState<StreakState>("ttp_streak", EMPTY_STREAK);
  const [pros, setPros, prosReady] = useLocalState<ProsperityState>("ttp_prosperity", EMPTY_PROSPERITY);
  const today = ready ? dayKey(new Date()) : "";

  useEffect(() => {
    if (!ready || !prosReady) return;
    const next = checkIn(state, today);
    if (next !== state) setState(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, today]);

  if (!ready || !prosReady) return <div className="h-96 animate-pulse rounded-3xl bg-card" aria-busy="true" />;

  const verse = verseOfDay(today);
  const done = missionsToday(state, today);
  const nextGoal = MILESTONES.find((m) => m > state.streak) ?? state.streak + 30;
  const allDone = done.length === DAILY_MISSIONS.length;
  const submitted = submittedToday(pros, today);
  const pending = done.filter((id) => !submitted.includes(id));

  return (
    <div className="space-y-5">
      {onOpenCounsel && (
        <button type="button" onClick={onOpenCounsel} className="flex w-full items-center gap-3 rounded-3xl border border-primary/40 bg-primary/10 p-4 text-left transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="text-3xl" aria-hidden>🕊️</span>
          <span><span className="block font-display text-xl font-semibold text-primary">How is your heart today?</span><span className="block text-xs text-muted-foreground">Tell our faith guide what you feel and receive a verse, a prayer and an audio.</span></span>
        </button>
      )}
      <section className="rounded-3xl bg-gold p-5 text-primary-foreground shadow-glow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold opacity-80">Days in a row</p>
            <p className="text-6xl font-extrabold leading-none tabular-nums">{state.streak}</p>
          </div>
          <Flame className="h-14 w-14" aria-hidden />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary-foreground/20">
          <div className="h-full rounded-full bg-primary-foreground" style={{ width: `${Math.min(100, (state.streak / nextGoal) * 100)}%` }} />
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs font-semibold"><Trophy className="h-3.5 w-3.5" aria-hidden /> Next goal: {nextGoal} days · Best: {state.best}</p>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Verse of the day</p>
        <blockquote className="mt-3 font-display text-2xl leading-snug">“{verse.text}”</blockquote>
        <p className="mt-3 text-sm font-semibold text-muted-foreground">{verse.ref}</p>
      </section>

      <section className="rounded-3xl border border-primary/40 bg-card p-5" aria-label="Prosperity progress">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary"><Sparkles className="h-4 w-4" aria-hidden /> Prosperity</p>
          <p className="text-3xl font-extrabold tabular-nums text-primary">{pros.value}%</p>
        </div>
        <div className="mt-3 h-4 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pros.value}>
          <div className="h-full rounded-full bg-gold shadow-glow transition-all duration-700 ease-out" style={{ width: `${pros.value}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{pros.value >= 100 ? "🙌 Prosperity complete! Keep your daily faith alive." : "Complete and submit your missions to grow your prosperity."}</p>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl font-semibold">Today's missions</h2>
        <ul className="mt-3 space-y-2">
          {DAILY_MISSIONS.map((m) => {
            const isDone = done.includes(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => { if (!submitted.includes(m.id)) setState(toggleMission(state, today, m.id)); }}
                  disabled={submitted.includes(m.id)}
                  aria-pressed={isDone}
                  className={cn("flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isDone ? "border-primary bg-primary/10" : "border-border bg-secondary")}
                >
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2", isDone ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground")}>
                    {isDone && <Check className="h-4 w-4" aria-hidden />}
                  </span>
                  <span>
                    <span className="block font-semibold">{m.label}</span>
                    <span className="block text-xs text-muted-foreground">{submitted.includes(m.id) ? "✓ Submitted · +2% prosperity" : m.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={pending.length === 0} onClick={() => setPros(submitMissions(pros, today, pending))}
          className="mt-4 w-full rounded-2xl bg-gold py-3 font-bold text-primary-foreground shadow-glow transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {pending.length > 0 ? `Submit ${pending.length} mission${pending.length > 1 ? "s" : ""} (+${pending.length * 2}%)` : "Select the missions you completed"}
        </button>
        {allDone && submitted.length === DAILY_MISSIONS.length && <p className="mt-4 rounded-2xl bg-primary/15 p-3 text-center text-sm font-semibold text-primary">🙏 All missions complete. God bless your day!</p>}
      </section>
    </div>
  );
}
