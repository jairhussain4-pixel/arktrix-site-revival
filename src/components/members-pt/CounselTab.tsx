import { useEffect, useRef, useState, type FormEvent } from "react";
import { Pause, Play, RotateCcw, Send } from "lucide-react";
import { useLocalState } from "./use-local-state";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AUDIO_PRAYERS_PT } from "@/lib/members-content-pt";
import type { CounselAudioId } from "@/lib/members-counsel";
import { MEMBER_SESSION_KEY } from "@/lib/member-sync-keys";
import { AUDIO_SRC } from "./audio-sources";

function readMemberToken(): string {
  try {
    return (JSON.parse(localStorage.getItem(MEMBER_SESSION_KEY) ?? "null") as { token?: string } | null)?.token ?? "";
  } catch {
    return "";
  }
}

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  audio?: CounselAudioId | null;
}

const FEELINGS = [
  { emoji: "🕊️", label: "Ansioso e sobrecarregado", text: "Sinto-me ansioso e sobrecarregado, a minha mente não para." },
  { emoji: "💰", label: "Pressão financeira", text: "Estou preocupado com dinheiro e contas, sinto muita pressão." },
  { emoji: "💔", label: "Magoado", text: "Alguém magoou-me e o meu coração está pesado." },
  { emoji: "👨‍👩‍👧", label: "Conflito familiar", text: "Há conflitos na minha família e não sei o que fazer." },
  { emoji: "🌫️", label: "Sem rumo", text: "Sinto-me perdido e preciso de orientação para a minha vida." },
  { emoji: "🙏", label: "Grato", text: "Sinto-me grato e quero agradecer a Deus." },
];

function AudioChip({ id, playing, onToggle }: { id: CounselAudioId; playing: boolean; onToggle: () => void }) {
  const a = AUDIO_PRAYERS_PT.find((p) => p.id === id);
  if (!a) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-primary/40 bg-background/60 p-3 text-left"
      aria-label={`${playing ? "Pausar" : "Ouvir"} ${a.title}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow">
        {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="ml-0.5 h-4 w-4" aria-hidden />}
      </span>
      <span>
        <span className="block text-sm font-semibold">{a.title}</span>
        <span className="block text-xs text-muted-foreground">Áudio de oração recomendado</span>
      </span>
    </button>
  );
}

export function CounselTab() {
  const [msgs, setMsgs] = useLocalState<Msg[]>("ttp_pt_counsel_history", []);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [msgs, loading]);

  const toggleAudio = (msgId: string, id: CounselAudioId) => {
    const el = audio.current;
    if (!el) return;
    if (playingId === msgId) {
      el.pause();
      setPlayingId(null);
      return;
    }
    el.src = AUDIO_SRC[id] ?? "";
    void el.play();
    setPlayingId(msgId);
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const next: Msg[] = [...msgs, { id: crypto.randomUUID(), role: "user", content }].slice(-100) as Msg[];
    setMsgs(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/public/members-counsel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: readMemberToken(),
          locale: "pt-PT",
          messages: next.slice(-30).map(({ role, content: c }) => ({ role, content: c.slice(0, 2000) })),
        }),
      });
      const data = (await res.json()) as { reply?: string; audio?: CounselAudioId | null };
      setMsgs((m) => [
        ...m,
        { id: crypto.randomUUID(), role: "assistant", content: data.reply ?? "Por favor, tenta novamente.", audio: data.audio ?? null },
      ]);
    } catch {
      setMsgs((m) => [
        ...m,
        { id: crypto.randomUUID(), role: "assistant", content: "Ligação perdida. Por favor, tenta novamente." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  return (
    <div className="space-y-4 pb-32">
      <audio ref={audio} preload="none" onEnded={() => setPlayingId(null)} />
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-3xl font-semibold">Guia de Fé</h2>
          {msgs.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm("Começar uma nova conversa? A conversa atual será apagada.")) setMsgs([]);
              }}
            >
              <RotateCcw className="mr-1 h-4 w-4" aria-hidden />Nova
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">Partilha o que sentes. Vais receber um versículo, uma oração e, quando ajudar, um áudio.</p>
      </div>

      {msgs.length === 0 && (
        <div className="grid grid-cols-2 gap-2">
          {FEELINGS.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => void send(f.text)}
              className="rounded-2xl border border-border bg-card p-3 text-left text-sm font-semibold transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="mb-1 block text-2xl" aria-hidden>{f.emoji}</span>
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3" aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[88%] whitespace-pre-line rounded-3xl px-4 py-3 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-2",
                m.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-card",
              )}
            >
              {m.content}
              {m.audio && <AudioChip id={m.audio} playing={playingId === m.id} onToggle={() => toggleAudio(m.id, m.audio!)} />}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-busy="true">
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
            <span>A orar contigo…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={onSubmit}
        className="fixed inset-x-0 bottom-[68px] z-20 mx-auto flex max-w-md items-end gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Como te sentes hoje?"
          rows={1}
          maxLength={2000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          className="min-h-11 resize-none"
          aria-label="Descreve o que sentes"
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label="Enviar">
          <Send className="h-4 w-4" />
        </Button>
      </form>
      <p className="text-center text-[11px] text-muted-foreground">
        Este guia oferece encorajamento espiritual, não aconselhamento médico ou profissional.
      </p>
    </div>
  );
}
