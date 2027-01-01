import { useEffect } from "react";
import { Check, Flame, Sparkles, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { MILESTONES, missionsOfDay, verseOfDay } from "@/lib/members-content-fr";
import { checkIn, dayKey, EMPTY_PROSPERITY, EMPTY_STREAK, missionsToday, submitMissions, submittedToday, toggleMission, type ProsperityState, type StreakState } from "@/lib/members-streak";
import { useLocalState } from "./use-local-state";

export function HomeTab({ onOpenCounsel }: { onOpenCounsel?: () => void }) {
  const [state, setState, ready] = useLocalState<StreakState>("ttpfr_streak", EMPTY_STREAK);
  const [pros, setPros, prosReady] = useLocalState<ProsperityState>("ttpfr_prosperity", EMPTY_PROSPERITY);
  const today = ready ? dayKey(new Date()) : "";

  useEffect(() => {
    if (!ready || !prosReady) return;
    const next = checkIn(state, today);
    if (next !== state) setState(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, today]);

  if (!ready || !prosReady) return <div className="h-96 animate-pulse rounded-3xl bg-card" aria-busy="true" />;

  const verse = verseOfDay(today);
  const missions = missionsOfDay(today);
  const done = missionsToday(state, today);
  const nextGoal = MILESTONES.find((m) => m > state.streak) ?? state.streak + 30;
  const allDone = done.length === missions.length;
  const submitted = submittedToday(pros, today);
  const pending = done.filter((id) => !submitted.includes(id));

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border-2 border-primary bg-card p-5 shadow-glow" aria-label="Progression de la prospérité">
        <div className="flex items-end justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary"><Sparkles className="h-4 w-4 animate-pulse" aria-hidden /> Votre prospérité</p>
            <p className="mt-1 text-sm text-muted-foreground">{pros.value >= 100 ? "Terminé ! Gardez votre foi vivante chaque jour." : `Plus que ${100 - pros.value} % pour accomplir votre prospérité`}</p>
          </div>
          <p className="font-display text-5xl font-bold tabular-nums text-primary">{pros.value}%</p>
        </div>
        <div className="mt-4 h-6 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pros.value}>
          <div className="relative h-full rounded-full bg-gold transition-all duration-1000 ease-out" style={{ width: `${pros.value}%` }}>
            <div className="absolute inset-0 animate-pulse bg-primary-foreground/10" />
          </div>
        </div>
        {pros.value < 100 && missions.length - submitted.length > 0 && (
          <a href="#missions" className="mt-4 block rounded-2xl bg-gold py-3 text-center font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            🔥 Terminez les {missions.length - submitted.length} mission{missions.length - submitted.length > 1 ? "s" : ""} du jour → +{(missions.length - submitted.length) * 2} %
          </a>
        )}
        {pros.value < 100 && missions.length === submitted.length && <p className="mt-3 text-center text-sm font-semibold text-primary">✅ Terminé pour aujourd'hui ! 3 nouvelles missions demain.</p>}
        {pros.value >= 100 && <p className="mt-3 text-center text-sm font-semibold text-primary">🙌 Prospérité accomplie !</p>}
      </section>

      {onOpenCounsel && (
        <button type="button" onClick={onOpenCounsel} className="flex w-full items-center gap-3 rounded-3xl border border-primary/40 bg-primary/10 p-4 text-left transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="text-3xl" aria-hidden>🕊️</span>
          <span><span className="block font-display text-xl font-semibold text-primary">Comment va votre cœur aujourd'hui ?</span><span className="block text-xs text-muted-foreground">Dites à notre guide de foi ce que vous ressentez et recevez un verset, une prière et un audio.</span></span>
        </button>
      )}
      <section className="rounded-3xl bg-gold p-5 text-primary-foreground shadow-glow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold opacity-80">Jours d'affilée</p>
            <p className="text-6xl font-extrabold leading-none tabular-nums">{state.streak}</p>
          </div>
          <Flame className="h-14 w-14" aria-hidden />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary-foreground/20">
          <div className="h-full rounded-full bg-primary-foreground" style={{ width: `${Math.min(100, (state.streak / nextGoal) * 100)}%` }} />
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs font-semibold"><Trophy className="h-3.5 w-3.5" aria-hidden /> Prochain objectif : {nextGoal} jours · Record : {state.best}</p>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Verset du jour</p>
        <blockquote className="mt-3 font-display text-2xl leading-snug">“{verse.text}”</blockquote>
        <p className="mt-3 text-sm font-semibold text-muted-foreground">{verse.ref}</p>
      </section>

      <section id="missions" className="scroll-mt-24 rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl font-semibold">Missions du jour</h2>
        <p className="text-xs text-muted-foreground">De nouvelles missions chaque jour</p>
        <ul className="mt-3 space-y-2">
          {missions.map((m) => {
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
                    <span className="block text-xs text-muted-foreground">{submitted.includes(m.id) ? "✓ Envoyée · +2 % de prospérité" : m.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={pending.length === 0} onClick={() => setPros(submitMissions(pros, today, pending))}
          className="mt-4 w-full rounded-2xl bg-gold py-3 font-bold text-primary-foreground shadow-glow transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {pending.length > 0 ? `Envoyer ${pending.length} mission${pending.length > 1 ? "s" : ""} (+${pending.length * 2} %)` : "Sélectionnez les missions accomplies"}
        </button>
        {allDone && submitted.length === missions.length && <div role="status" className="mt-4 rounded-2xl border border-primary/40 bg-primary/15 p-4 text-center text-primary"><p className="font-display text-xl font-semibold">🙏 Toutes les missions sont accomplies !</p><p className="mt-1 text-sm">Revenez demain — <strong>3 nouvelles missions</strong> vous attendront pour continuer à faire grandir votre prospérité.</p></div>}
      </section>
    </div>
  );
}
