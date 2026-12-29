import { useMemo, useState } from "react";
import { Copy, Heart, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { VERSES, VERSE_TAGS, type VerseTag } from "@/lib/members-content";
import { useLocalState } from "./use-local-state";

export function VersesTab() {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<VerseTag | "all" | "fav">("all");
  const [favs, setFavs] = useLocalState<string[]>("ttp4_fav_verses", []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return VERSES.filter((v) => (tag === "all" || (tag === "fav" ? favs.includes(v.ref) : v.tag === tag)) && (!s || v.text.toLowerCase().includes(s) || v.ref.toLowerCase().includes(s)));
  }, [q, tag, favs]);
  const chips: { id: typeof tag; label: string }[] = [{ id: "all", label: "All" }, { id: "fav", label: "❤ Saved" }, ...VERSE_TAGS];

  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl font-semibold">Bible verses</h2>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a word or book…" className="rounded-full pl-9" aria-label="Search verses" />
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {chips.map((c) => (
          <button key={c.id} onClick={() => setTag(c.id)} aria-pressed={tag === c.id}
            className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", tag === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>{c.label}</button>
        ))}
      </div>
      {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No verses found.</p>}
      {list.map((v) => {
        const fav = favs.includes(v.ref);
        return (
          <article key={v.ref} className="rounded-3xl border border-border bg-card p-5">
            <p className="font-display text-xl leading-snug">“{v.text}”</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-primary">{v.ref}</span>
              <div className="flex gap-1">
                <button aria-label="Copy verse" className="rounded-full p-2 hover:bg-accent" onClick={() => { void navigator.clipboard?.writeText(`"${v.text}" — ${v.ref}`); toast.success("Verse copied"); }}><Copy className="h-4 w-4" /></button>
                <button aria-label={fav ? "Remove from saved" : "Save verse"} aria-pressed={fav} className="rounded-full p-2 hover:bg-accent" onClick={() => setFavs(fav ? favs.filter((x) => x !== v.ref) : [...favs, v.ref])}>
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
