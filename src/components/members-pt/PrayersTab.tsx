import { useState } from "react";
import { cn } from "@/lib/utils";
import { PRAYER_CATEGORIES_PT } from "@/lib/members-content-pt";

export function PrayersTab() {
  const [catId, setCatId] = useState<string>(PRAYER_CATEGORIES_PT[0]!.id);
  const cat = PRAYER_CATEGORIES_PT.find((c) => c.id === catId) ?? PRAYER_CATEGORIES_PT[0]!;
  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl font-semibold">Orações para cada área</h2>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categorias de oração">
        {PRAYER_CATEGORIES_PT.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={c.id === catId}
            onClick={() => setCatId(c.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              c.id === catId ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{cat.intro}</p>
      {cat.prayers.map((p) => (
        <details key={p.title} className="group rounded-3xl border border-border bg-card p-5 open:border-primary">
          <summary className="cursor-pointer list-none font-display text-xl font-semibold">
            {p.title}
            <span className="float-right text-primary transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 leading-relaxed text-card-foreground/90">{p.text}</p>
        </details>
      ))}
    </div>
  );
}
