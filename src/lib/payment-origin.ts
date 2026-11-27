import { WHOP_PLAN_ALIASES } from "@/lib/whop";

/** Explicit origin wins; campaign evidence precedes plan defaults for older checkouts. */
export function paymentSite(
  metadata: Record<string, unknown> | null | undefined,
  planId: string | null | undefined,
  ref: string | null | undefined,
): "ttp" | "showcase" {
  const site = metadata?.["site"];
  if (typeof site === "string") {
    const normalized = site.toLowerCase();
    if (normalized === "showcase" || normalized === "ttp") return normalized;
  }
  const values = [ref, ...Object.values(metadata ?? {})].filter((value): value is string => typeof value === "string");
  if (values.some((value) => /\b5260\d{8,}\b/.test(value))) return "showcase";
  if (values.some((value) => /\b120251\d+\b/.test(value))) return "ttp";
  if (planId && Object.hasOwn(WHOP_PLAN_ALIASES, planId)) return "showcase";
  return "ttp";
}