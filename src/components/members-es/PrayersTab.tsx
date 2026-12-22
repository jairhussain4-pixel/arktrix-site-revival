import { useState } from "react";
import { cn } from "@/lib/utils";
import { PRAYER_CATEGORIES } from "@/lib/members-prayers-es";

export function PrayersTab() {
  const first = PRAYER_CATEGORIES[0];
  const [catId, setCatId] = useState<string>(first?.id ?? "finance");
  const cat = PRAYER_CATEGORIES.find((category) => category.id === catId) ?? first;
  if (!cat) return null;
  return (
    <div className="space-y-4">
      <h2 className="font-display text-3xl font-semibold">Oraciones para cada área</h2>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categorías de oración">
        {PRAYER_CATEGORIES.map((category) => (
          <button
            key={category.id}
            role="tab"
            aria-selected={category.id === catId}
            onClick={() => setCatId(category.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              category.id === catId ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {category.icon} {category.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{cat.intro}</p>
      {cat.prayers.map((prayer) => (
        <details key={prayer.title} className="group rounded-3xl border border-border bg-card p-5 open:border-primary">
          <summary className="cursor-pointer list-none font-display text-xl font-semibold">
            {prayer.title}
            <span className="float-right text-primary transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 leading-relaxed text-card-foreground/90">{prayer.text}</p>
        </details>
      ))}
    </div>
  );
}
