import { useEffect, useRef, useState, type FormEvent } from "react";
import { Pause, Play, RotateCcw, Send } from "lucide-react";
import { useLocalState } from "./use-local-state";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AUDIO_PRAYERS } from "@/lib/members-prayers-es";
import { counselForFeeling, isCounselAudioId, type CounselAudioId } from "@/lib/members-counsel-es";
import { MEMBER_ES_COUNSEL_KEY } from "@/lib/members-content-es";
import { audioSrcFor } from "./audio-sources";
import { pauseMembersAudio } from "./pause-members-audio";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  audio?: CounselAudioId | null;
}

const EMPTY_MESSAGES: Msg[] = [];

const FEELINGS = [
  { emoji: "🕊️", label: "Ansiedad y agobio", text: "Me siento ansioso y agobiado, mi mente no se detiene." },
  { emoji: "💰", label: "Presión financiera", text: "Me preocupan el dinero y las cuentas, siento mucha presión." },
  { emoji: "💔", label: "Dolor", text: "Alguien me hirió y mi corazón se siente pesado." },
  { emoji: "👨‍👩‍👧", label: "Dificultad familiar", text: "Hay conflicto en mi familia y no sé qué hacer." },
  { emoji: "🌫️", label: "Perdido", text: "Me siento perdido y necesito dirección para mi vida." },
  { emoji: "🙏", label: "Agradecido", text: "Me siento agradecido y quiero dar gracias a Dios." },
];

function isMsg(value: unknown): value is Msg {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  if (!("id" in value) || !("role" in value) || !("content" in value)) return false;
  if (typeof value.id !== "string" || typeof value.content !== "string") return false;
  if (value.role !== "user" && value.role !== "assistant") return false;
  if ("audio" in value && value.audio !== null && value.audio !== undefined && !isCounselAudioId(value.audio)) {
    return false;
  }
  return true;
}

function isMsgList(value: unknown): value is Msg[] {
  return Array.isArray(value) && value.every(isMsg);
}

function AudioChip({ id, playing, onToggle }: { id: CounselAudioId; playing: boolean; onToggle: () => void }) {
  const prayer = AUDIO_PRAYERS.find((item) => item.id === id);
  if (!prayer) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-primary/40 bg-background/60 p-3 text-left"
      aria-label={`${playing ? "Pausar" : "Reproducir"} ${prayer.title}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow">
        {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="ml-0.5 h-4 w-4" aria-hidden />}
      </span>
      <span>
        <span className="block text-sm font-semibold">{prayer.title}</span>
        <span className="block text-xs text-muted-foreground">Audio de oración recomendado</span>
      </span>
    </button>
  );
}

export function CounselTab() {
  const [msgs, setMsgs] = useLocalState<Msg[]>(MEMBER_ES_COUNSEL_KEY, EMPTY_MESSAGES, isMsgList);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (msgs.length === 0 && !loading) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, loading]);

  const toggleAudio = (msgId: string, id: CounselAudioId) => {
    const el = audio.current;
    if (!el) return;
    if (playingId === msgId) {
      el.pause();
      setPlayingId(null);
      return;
    }
    pauseMembersAudio(el);
    el.src = audioSrcFor(id);
    void el.play().catch(() => setPlayingId(null));
    setPlayingId(msgId);
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...msgs, { id: crypto.randomUUID(), role: "user" as const, content }].slice(-100);
    setMsgs(next);
    setInput("");
    setLoading(true);
    window.setTimeout(() => {
      const result = counselForFeeling(content);
      setMsgs((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: result.reply, audio: result.audio },
      ]);
      setLoading(false);
    }, 450);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <div className="space-y-4 pb-56">
      <audio ref={audio} preload="none" onEnded={() => setPlayingId(null)} />
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-3xl font-semibold">Guía de fe</h2>
          {msgs.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm("¿Empezar una conversación nueva? Se borrará la actual.")) setMsgs([]);
              }}
            >
              <RotateCcw className="mr-1 h-4 w-4" aria-hidden />
              Nueva
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Comparte lo que sientes. Recibirás un versículo, una oración y, cuando ayude, un audio.
        </p>
      </div>

      {msgs.length === 0 && (
        <div className="grid grid-cols-2 gap-2">
          {FEELINGS.map((feeling) => (
            <button
              key={feeling.label}
              type="button"
              onClick={() => send(feeling.text)}
              className="rounded-2xl border border-border bg-card p-3 text-left text-sm font-semibold transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="mb-1 block text-2xl" aria-hidden>
                {feeling.emoji}
              </span>
              {feeling.label}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3" aria-live="polite">
        {msgs.map((message) => (
          <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[88%] whitespace-pre-line rounded-3xl px-4 py-3 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-2",
                message.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-card",
              )}
            >
              {message.content}
              {message.audio && (
                <AudioChip
                  id={message.audio}
                  playing={playingId === message.id}
                  onToggle={() => toggleAudio(message.id, message.audio ?? "blessing")}
                />
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-busy="true">
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
            <span>Orando contigo…</span>
          </div>
        )}
        <div ref={endRef} className="h-8 scroll-mb-44" />
      </div>

      <form
        onSubmit={onSubmit}
        className="fixed inset-x-0 bottom-[68px] z-20 mx-auto flex max-w-md items-end gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="¿Cómo te sientes?"
          rows={1}
          maxLength={2000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          className="min-h-11 resize-none"
          aria-label="Describe lo que sientes"
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label="Enviar">
          <Send className="h-4 w-4" />
        </Button>
      </form>
      <p className="pb-2 text-center text-[11px] text-muted-foreground">
        Esta guía ofrece aliento espiritual, no consejo médico ni profesional.
      </p>
    </div>
  );
}
