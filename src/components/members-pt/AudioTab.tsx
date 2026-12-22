import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { AUDIO_PRAYERS_PT } from "@/lib/members-content-pt";
import { AUDIO_SRC as SRC } from "./audio-sources";

function fmt(s: number) {
  if (!isFinite(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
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
      if (el.paused) void el.play();
      else el.pause();
      return;
    }
    el.src = SRC[id] ?? "";
    setCurrent(id);
    setTime(0);
    void el.play();
  };
  const active = AUDIO_PRAYERS_PT.find((p) => p.id === current);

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
      <h2 className="font-display text-3xl font-semibold">Áudios de oração</h2>
      <p className="text-sm text-muted-foreground">Coloca os auscultadores, fecha os olhos e reza junto.</p>
      {AUDIO_PRAYERS_PT.map((p) => {
        const isCur = current === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => toggle(p.id)}
            className={cn(
              "flex w-full items-center gap-4 rounded-3xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCur ? "border-primary bg-primary/10" : "border-border bg-card",
            )}
            aria-label={`${isCur && playing ? "Pausar" : "Ouvir"} ${p.title}`}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow">
              {isCur && playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="ml-0.5 h-5 w-5" aria-hidden />}
            </span>
            <span>
              <span className="block font-semibold">{p.title}</span>
              <span className="block text-xs text-muted-foreground">{p.subtitle}</span>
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
              aria-label="Avançar no áudio"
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
