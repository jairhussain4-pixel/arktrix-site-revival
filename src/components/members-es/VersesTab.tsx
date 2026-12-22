import { useMemo, useState } from "react";
import { Copy, Heart, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { VERSES, VERSE_TAGS, type VerseTag } from "@/lib/members-content-es";
import { MEMBER_ES_FAVORITES_KEY } from "@/lib/members-content-es";
import { isStringArray, useLocalState } from "./use-local-state";

const EMPTY_FAVORITES: string[] = [];

export function VersesTab() {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<VerseTag | "all" | "fav">("all");
  const [favs, setFavs] = useLocalState<string[]>(MEMBER_ES_FAVORITES_KEY, EMPTY_FAVORITES, isStringArray);
  const list = useMemo(() => {
    const search = q.trim().toLowerCase();
    return VERSES.filter(
      (verse) =>
        (tag === "all" || (tag === "fav" ? favs.includes(verse.ref) : verse.tag === tag)) &&
        (!search || verse.text.toLowerCase().includes(search) || verse.ref.toLowerCase().includes(search)),
    );
  }, [q, tag, favs]);
  const chips: { id: typeof tag; label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "fav", label: "❤ Guardados" },
    ...VERSE_TAGS,
  ];

  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl font-semibold">Versículos bíblicos</h2>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca una palabra o un libro…"
          className="rounded-full pl-9"
          aria-label="Buscar versículos"
        />
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {chips.map((chip) => (
          <button
            key={chip.id}
            onClick={() => setTag(chip.id)}
            aria-pressed={tag === chip.id}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
              tag === chip.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No se encontraron versículos.</p>}
      {list.map((verse) => {
        const fav = favs.includes(verse.ref);
        return (
          <article key={verse.ref} className="rounded-3xl border border-border bg-card p-5">
            <p className="font-display text-xl leading-snug">“{verse.text}”</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-primary">{verse.ref}</span>
              <div className="flex gap-1">
                <button
                  aria-label="Copiar versículo"
                  className="rounded-full p-2 hover:bg-accent"
                  onClick={() => {
                    void navigator.clipboard?.writeText(`"${verse.text}" — ${verse.ref}`).then(
                      () => toast.success("Versículo copiado"),
                      () => toast.error("No se pudo copiar el versículo"),
                    );
                  }}
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  aria-label={fav ? "Quitar de guardados" : "Guardar versículo"}
                  aria-pressed={fav}
                  className="rounded-full p-2 hover:bg-accent"
                  onClick={() => setFavs(fav ? favs.filter((item) => item !== verse.ref) : [...favs, verse.ref])}
                >
                  <Heart className={cn("h-4 w-4", fav && "fill-primary text-primary")} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
