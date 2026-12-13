import { Check } from "lucide-react";
import type { OrderBumpSpec } from "@/lib/checkout-test-config";

export interface OrderBumpCardProps {
  bump: OrderBumpSpec;
  checked: boolean;
  formattedPrice: string;
  formattedOriginal: string;
  onToggle: () => void;
}

/**
 * Toggleable one-time order bump card showing the localized price, square product
 * thumbnail, and accessible checkbox aligned cleanly down to 375px viewports.
 */
export function OrderBumpCard({
  bump,
  checked,
  formattedPrice,
  formattedOriginal,
  onToggle,
}: OrderBumpCardProps) {
  return (
    <label
      className={
        checked
          ? "block cursor-pointer rounded-2xl border-2 border-dashed border-[#f3c34e] bg-[#fbf7ee] p-3.5 text-[#1d140a] shadow-[0_0_24px_rgba(243,195,78,0.28)] transition-all sm:p-4"
          : "block cursor-pointer rounded-2xl border-2 border-dashed border-amber-400/50 bg-[#fdfaf2] p-3.5 text-[#1d140a] transition-all hover:border-[#f3c34e] sm:p-4"
      }
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 sm:px-2.5 sm:tracking-widest">
          {bump.badge}
        </span>
        <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-stone-500">
          Reg. <s className="text-stone-400">{formattedOriginal}</s>{" "}
          <strong className="text-sm font-extrabold text-amber-800">+{formattedPrice}</strong>
        </span>
      </div>

      <div className="flex items-start gap-2.5 sm:gap-3.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="sr-only"
          aria-label={bump.title}
        />
        <span
          aria-hidden
          className={
            checked
              ? "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700 bg-amber-600 text-white"
              : "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-amber-700/60 bg-white"
          }
        >
          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </span>

        <img
          src={bump.imageUrl}
          alt={bump.imageAlt}
          width={64}
          height={64}
          decoding="async"
          className="h-14 w-14 shrink-0 rounded-lg border border-amber-400/30 object-cover shadow-sm sm:h-16 sm:w-16"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-snug text-[#1a1206] sm:text-base">
            Yes! Add {bump.name} —{" "}
            <span className="whitespace-nowrap">Only {formattedPrice}</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-700 sm:text-sm">{bump.copy}</p>
        </div>
      </div>
    </label>
  );
}
