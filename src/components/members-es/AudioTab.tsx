import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { AUDIO_PRAYERS } from "@/lib/members-prayers-es";
import { audioSrcFor } from "./audio-sources";
import { pauseMembersAudio } from "./pause-members-audio";

function fmt(seconds: number) {
  if (!isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function AudioTab() {
  const audio = useRef<HTMLAudioElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  const toggle = (id: string) => {
    const el = audio.current;
    if (!el) return;
    if (current === id) {
      if (el.paused) {
        pauseMembersAudio(el);
        void el.play().catch(() => setPlaying(false));
      } else el.pause();
      return;
    }
    pauseMembersAudio(el);
    el.src = audioSrcFor(id);
    setCurrent(id);
    setTime(0);
    void el.play().catch(() => setPlaying(false));
  };
  const active = AUDIO_PRAYERS.find((prayer) => prayer.id === current);

  return (
    <div className="space-y-3 pb-24">
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
      />
      <h2 className="font-display text-3xl font-semibold">Audios de oración</h2>
      <p className="text-sm text-muted-foreground">Ponte los audífonos, cierra los ojos y ora junto con la oración.</p>
      {AUDIO_PRAYERS.map((prayer) => {
        const isCur = current === prayer.id;
        return (
          <button
            key={prayer.id}
            type="button"
            onClick={() => toggle(prayer.id)}
            className={cn(
              "flex w-full items-center gap-4 rounded-3xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCur ? "border-primary bg-primary/10" : "border-border bg-card",
            )}
            aria-label={`${isCur && playing ? "Pausar" : "Reproducir"} ${prayer.title}`}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow">
              {isCur && playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="ml-0.5 h-5 w-5" aria-hidden />}
            </span>
            <span>
              <span className="block font-semibold">{prayer.title}</span>
              <span className="block text-xs text-muted-foreground">{prayer.subtitle}</span>
            </span>
          </button>
        );
      })}
      {active && (
        <div className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-glow">
            <p className="truncate text-sm font-semibold">{active.title}</p>
            <input
              type="range"
              min={0}
              max={dur || 0}
              step={0.1}
              value={time}
              aria-label="Buscar"
              onChange={(e) => {
                if (audio.current) audio.current.currentTime = Number(e.target.value);
              }}
              className="mt-2 w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{fmt(time)}</span>
              <span>{fmt(dur)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
