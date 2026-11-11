import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { listTickets, replyTicket, setTicketStatus, type TicketDTO } from "@/lib/admin-support.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Support inbox" },
      { name: "description", content: "Private support inbox." },
      { name: "robots", content: "noindex,nofollow" },
      { property: "og:title", content: "Admin — Support inbox" },
      { property: "og:description", content: "Private support inbox." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const PW_KEY = "ttp_admin_pw";
const CLIENT_PREFIX = "[C] ";
type Filter = "open" | "answered" | "closed" | "all";

function AdminPage() {
  const list = useServerFn(listTickets);
  const reply = useServerFn(replyTicket);
  const setStatus = useServerFn(setTicketStatus);
  const [pw, setPw] = useState<string | null>(null);
  const [pwInput, setPwInput] = useState("");
  const [tickets, setTickets] = useState<TicketDTO[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<Filter>("open");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sending, setSending] = useState<string | null>(null);

  const load = useCallback(
    async (password: string) => {
      setLoading(true);
      setError(null);
      try {
        setTickets(await list({ data: { password } }));
        setPw(password);
        sessionStorage.setItem(PW_KEY, password);
      } catch {
        setPw(null);
        sessionStorage.removeItem(PW_KEY);
        setError("Palavra-passe errada ou erro ao carregar.");
      } finally {
        setLoading(false);
      }
    },
    [list],
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(PW_KEY);
    if (saved) void load(saved);
  }, [load]);

  // Live inbox: refresh silently every 8s so new customer messages appear.
  useEffect(() => {
    if (!pw) return;
    const t = setInterval(() => {
      list({ data: { password: pw } }).then(setTickets).catch(() => undefined);
    }, 8000);
    return () => clearInterval(t);
  }, [pw, list]);

  const onLogin = (e: FormEvent) => {
    e.preventDefault();
    if (pwInput) void load(pwInput);
  };

  const onReply = async (id: string) => {
    const body = drafts[id]?.trim();
    if (!pw || !body) return;
    setSending(id);
    try {
      await reply({ data: { password: pw, id, body } });
      setDrafts((d) => ({ ...d, [id]: "" }));
      await load(pw);
    } catch {
      setError("Não foi possível enviar a resposta.");
    } finally {
      setSending(null);
    }
  };

  const onStatus = async (id: string, status: TicketDTO["status"]) => {
    if (!pw) return;
    await setStatus({ data: { password: pw, id, status } });
    await load(pw);
  };

  if (!pw) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <form onSubmit={onLogin} className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6">
          <h1 className="text-xl font-semibold text-foreground">Painel de suporte</h1>
          <Input type="password" placeholder="Palavra-passe de admin" value={pwInput} onChange={(e) => setPwInput(e.target.value)} aria-label="Palavra-passe" />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "A entrar…" : "Entrar"}</Button>
        </form>
      </main>
    );
  }

  const shown = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);
  const count = (s: Filter) => (s === "all" ? tickets.length : tickets.filter((t) => t.status === s).length);

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-foreground">Suporte humano</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void load(pw)} disabled={loading}>Atualizar</Button>
            <Button variant="ghost" size="sm" onClick={() => { sessionStorage.removeItem(PW_KEY); setPw(null); }}>Sair</Button>
          </div>
        </header>
        <nav className="flex flex-wrap gap-2" aria-label="Filtro">
          {(["open", "answered", "closed", "all"] as Filter[]).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
              {{ open: "Abertas", answered: "Respondidas", closed: "Fechadas", all: "Todas" }[f]} ({count(f)})
            </Button>
          ))}
        </nav>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {shown.length === 0 && <p className="text-muted-foreground">Sem conversas aqui.</p>}
        {shown.map((t) => (
          <article key={t.id} className="space-y-3 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a href={`mailto:${t.email}`} className="font-medium text-foreground underline">{t.email}</a>
              <div className="flex items-center gap-2">
                <Badge variant={t.status === "open" ? "default" : "secondary"}>{t.status}</Badge>
                <span className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString("pt-PT")}</span>
              </div>
            </div>
            <p className="whitespace-pre-wrap text-foreground">{t.message}</p>
            {t.transcript && (
              <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer">Conversa com a IA</summary>
                <pre className="mt-2 whitespace-pre-wrap font-sans">{t.transcript}</pre>
              </details>
            )}
            {t.replies.map((r) => {
              const fromClient = r.body.startsWith(CLIENT_PREFIX);
              return (
                <div key={r.id} className={cn("rounded-lg p-3 text-sm", fromClient ? "mr-8 border bg-background" : "ml-8 bg-muted")}>
                  <p className="whitespace-pre-wrap text-foreground">{fromClient ? r.body.slice(CLIENT_PREFIX.length) : r.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{fromClient ? "Cliente" : "Você"} · {new Date(r.created_at).toLocaleString("pt-PT")}</p>
                </div>
              );
            })}
            <Textarea
              placeholder="Escreva a resposta (aparece no chat do cliente e vai por e-mail)…"
              value={drafts[t.id] ?? ""}
              onChange={(e) => setDrafts((d) => ({ ...d, [t.id]: e.target.value }))}
              aria-label={`Resposta para ${t.email}`}
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void onReply(t.id)} disabled={sending === t.id || !drafts[t.id]?.trim()}>
                {sending === t.id ? "A enviar…" : "Enviar resposta"}
              </Button>
              {t.status !== "closed" ? (
                <Button size="sm" variant="outline" onClick={() => void onStatus(t.id, "closed")}>Fechar</Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => void onStatus(t.id, "open")}>Reabrir</Button>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
