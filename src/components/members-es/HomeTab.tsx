import { useEffect, useState } from "react";
import { Check, Flame, Sparkles, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { MILESTONES, missionsOfDay, verseOfDay } from "@/lib/members-content-es";
import { MEMBER_ES_PROSPERITY_KEY, MEMBER_ES_STREAK_KEY } from "@/lib/members-content-es";
import {
  checkIn,
  dayKey,
  EMPTY_PROSPERITY,
  EMPTY_STREAK,
  isProsperityState,
  isStreakState,
  missionsToday,
  submitMissions,
  submittedToday,
  toggleMission,
  type ProsperityState,
  type StreakState,
} from "@/lib/members-streak-es";
import { useLocalState } from "./use-local-state";

export function HomeTab({ onOpenCounsel }: { onOpenCounsel?: () => void }) {
  const [state, setState, ready] = useLocalState<StreakState>(MEMBER_ES_STREAK_KEY, EMPTY_STREAK, isStreakState);
  const [pros, setPros, prosReady] = useLocalState<ProsperityState>(
    MEMBER_ES_PROSPERITY_KEY,
    EMPTY_PROSPERITY,
    isProsperityState,
  );
  const [today, setToday] = useState("");

  useEffect(() => {
    if (!ready) return;
    setToday(dayKey(new Date()));
  }, [ready]);

  useEffect(() => {
    if (!ready || !today) return;
    const next = checkIn(state, today);
    if (next !== state) setState(next);
  }, [ready, setState, state, today]);

  if (!ready || !prosReady || !today) return <div className="h-96 animate-pulse rounded-3xl bg-card" aria-busy="true" />;

  const verse = verseOfDay(today);
  const missions = missionsOfDay(today);
  const done = missionsToday(state, today);
  const nextGoal = MILESTONES.find((milestone) => milestone > state.streak) ?? state.streak + 30;
  const allDone = done.length === missions.length;
  const submitted = submittedToday(pros, today);
  const pending = done.filter((id) => !submitted.includes(id));
  const remaining = missions.length - submitted.length;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border-2 border-primary bg-card p-5 shadow-glow" aria-label="Progreso de prosperidad">
        <div className="flex items-end justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Sparkles className="h-4 w-4 animate-pulse" aria-hidden /> Tu prosperidad
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pros.value >= 100
                ? "¡Completo! Mantén viva tu fe cada día."
                : `Te falta solo un ${100 - pros.value}% para completar tu prosperidad`}
            </p>
          </div>
          <p className="font-display text-5xl font-bold tabular-nums text-primary">{pros.value}%</p>
        </div>
        <div
          className="mt-4 h-6 overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pros.value}
        >
          <div className="relative h-full rounded-full bg-gold transition-all duration-1000 ease-out" style={{ width: `${pros.value}%` }}>
            <div className="absolute inset-0 animate-pulse bg-primary-foreground/10" />
          </div>
        </div>
        {pros.value < 100 && remaining > 0 && (
          <a
            href="#missions"
            className="mt-4 block rounded-2xl bg-gold py-3 text-center font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            🔥 Completa {remaining === 1 ? "la misión de hoy" : `las ${remaining} misiones de hoy`} → +{remaining * 2}%
          </a>
        )}
        {pros.value < 100 && remaining === 0 && (
          <p className="mt-3 text-center text-sm font-semibold text-primary">✅ ¡Listo por hoy! Mañana habrá 3 misiones nuevas.</p>
        )}
        {pros.value >= 100 && <p className="mt-3 text-center text-sm font-semibold text-primary">🙌 ¡Prosperidad completa!</p>}
      </section>

      {onOpenCounsel && (
        <button
          type="button"
          onClick={onOpenCounsel}
          className="flex w-full items-center gap-3 rounded-3xl border border-primary/40 bg-primary/10 p-4 text-left transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-3xl" aria-hidden>
            🕊️
          </span>
          <span>
            <span className="block font-display text-xl font-semibold text-primary">¿Cómo está tu corazón hoy?</span>
            <span className="block text-xs text-muted-foreground">
              Cuéntale a nuestra guía de fe lo que sientes y recibe un versículo, una oración y un audio.
            </span>
          </span>
        </button>
      )}
      <section className="rounded-3xl bg-gold p-5 text-primary-foreground shadow-glow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold opacity-80">Días seguidos</p>
            <p className="text-6xl font-extrabold leading-none tabular-nums">{state.streak}</p>
          </div>
          <Flame className="h-14 w-14" aria-hidden />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary-foreground/20">
          <div
            className="h-full rounded-full bg-primary-foreground"
            style={{ width: `${Math.min(100, (state.streak / nextGoal) * 100)}%` }}
          />
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs font-semibold">
          <Trophy className="h-3.5 w-3.5" aria-hidden /> Próxima meta: {nextGoal} días · Mejor: {state.best}
        </p>
      </section>

      <section className="rounded-3xl border border-border bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Versículo del día</p>
        <blockquote className="mt-3 font-display text-2xl leading-snug">“{verse.text}”</blockquote>
        <p className="mt-3 text-sm font-semibold text-muted-foreground">{verse.ref}</p>
      </section>

      <section id="missions" className="scroll-mt-24 rounded-3xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl font-semibold">Misiones de hoy</h2>
        <p className="text-xs text-muted-foreground">Misiones nuevas cada día</p>
        <ul className="mt-3 space-y-2">
          {missions.map((mission) => {
            const isDone = done.includes(mission.id);
            const isSubmitted = submitted.includes(mission.id);
            return (
              <li key={mission.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isSubmitted) setState(toggleMission(state, today, mission.id));
                  }}
                  disabled={isSubmitted}
                  aria-pressed={isDone}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isDone ? "border-primary bg-primary/10" : "border-border bg-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                      isDone ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground",
                    )}
                  >
                    {isDone && <Check className="h-4 w-4" aria-hidden />}
                  </span>
                  <span>
                    <span className="block font-semibold">{mission.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {isSubmitted ? "✓ Enviada · +2% de prosperidad" : mission.hint}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          disabled={pending.length === 0}
          onClick={() => setPros(submitMissions(pros, today, pending))}
          className="mt-4 w-full rounded-2xl bg-gold py-3 font-bold text-primary-foreground shadow-glow transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {pending.length > 0
            ? `Enviar ${pending.length} ${pending.length > 1 ? "misiones" : "misión"} (+${pending.length * 2}%)`
            : "Selecciona las misiones que completaste"}
        </button>
        {allDone && submitted.length === missions.length && (
          <div role="status" className="mt-4 rounded-2xl border border-primary/40 bg-primary/15 p-4 text-center text-primary">
            <p className="font-display text-xl font-semibold">🙏 ¡Todas las misiones completas!</p>
            <p className="mt-1 text-sm">
              Vuelve mañana: te esperarán <strong>3 misiones nuevas</strong> para seguir creciendo en tu prosperidad.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
