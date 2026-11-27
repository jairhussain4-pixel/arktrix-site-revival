import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ebookForAmount } from "@/lib/stripe-delivery";
import { decodeTracking } from "@/routes/api/public/stripe-webhook";
import { whopTracking } from "@/lib/checkout-tracking";
import { paymentSite } from "@/lib/payment-origin";
import { tierFromPlan } from "@/lib/whop";
import { TTP_PIXEL_ID, eventTimeFrom, fmtUtc, sendCapiPurchase, sendUtmifyOrder, sha256Hex } from "@/lib/purchase-tracking";

/**
 * Admin-only manual resend of a TTP purchase to UTMify + Meta CAPI.
 * Never emails anyone and never writes to the database.
 */
export const FALLBACK_RESEND_HASH = "3cb94756d84c81d2d7d72bab9d006f78d2cc30f3ca2409e4920b742b61cf50db";

const opt = z.string().max(500).optional();
const bodySchema = z.object({
  paymentId: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  trackingParameters: z.object({ src: opt, sck: opt, utm_source: opt, utm_medium: opt, utm_campaign: opt, utm_content: opt, utm_term: opt }).optional(),
  createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/).optional(),
  eventTime: z.number().int().positive().optional(),
  amount: z.number().nonnegative().optional(),
  currency: z.string().regex(/^[A-Za-z]{3}$/).optional(),
  email: z.string().email().optional(),
  name: z.string().max(200).optional(),
  skipCapi: z.boolean().optional(),
  skipUtmify: z.boolean().optional(),
});

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isAuthorized(request: Request): Promise<boolean> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : (request.headers.get("x-tracking-resend-key") ?? "").trim();
  if (!token) return false;
  const hash = await sha256Hex(token);
  const secret = process.env["TRACKING_RESEND_SECRET"];
  const allowed = [FALLBACK_RESEND_HASH, ...(secret ? [await sha256Hex(secret)] : [])];
  let ok = false;
  for (const h of allowed) ok = timingSafeEqualHex(hash, h) || ok; // no early exit
  return ok;
}

interface WhopPayment {
  created_at?: string; currency?: string; customer_email?: string | null; member_id?: string | null;
  variant_id?: string | null; plan?: { id?: string } | null; line_items?: { variant_id?: string | null }[] | null;
  total?: { amount?: string | number; currency?: string } | null; presentment_total?: { amount?: string | number; currency?: string } | null;
  usd_total?: { amount?: string | number; currency?: string } | null;
  user?: { id?: string | null; email?: string | null; name?: string | null } | null;
  billing_address?: { name?: string | null; country?: string | null; city?: string | null } | null;
  metadata?: Record<string, unknown> | null;
}

async function fetchPayment(id: string): Promise<WhopPayment | null> {
  const key = process.env["WHOP_API_KEY"];
  if (!key) return null;
  try {
    const r = await fetch(`https://api.whop.com/api/v1/payments/${id}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) { console.error("resend-tracking: Whop payment fetch failed", r.status); return null; }
    return (await r.json()) as WhopPayment;
  } catch (e) { console.error("resend-tracking: Whop payment fetch error", e); return null; }
}

type Dest = { ok: boolean; status: number | "skipped"; error?: string };

export const Route = createFileRoute("/api/admin/resend-tracking")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await isAuthorized(request))) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
        let raw: unknown;
        try { raw = await request.json(); } catch { return Response.json({ ok: false, error: "invalid_json" }, { status: 400 }); }
        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) return Response.json({ ok: false, error: "invalid_body", issues: parsed.error.issues }, { status: 400 });
        const b = parsed.data;

        const wp = await fetchPayment(b.paymentId);
        const metadata = wp?.metadata ?? null;
        const planId = wp?.variant_id ?? wp?.plan?.id ?? wp?.line_items?.[0]?.variant_id ?? null;
        const ref = typeof metadata?.["ref"] === "string" ? (metadata["ref"] as string) : null;
        const bodyTracking: Record<string, string> = Object.fromEntries(Object.entries(b.trackingParameters ?? {}).filter((e): e is [string, string] => typeof e[1] === "string"));
        // Site isolation: body UTMs count too, so a BMV campaign id in the request is refused.
        if (paymentSite({ ...(metadata ?? {}), ...bodyTracking }, planId, ref) === "showcase") {
          return Response.json({ ok: false, error: "wrong_site" }, { status: 409 });
        }

        const money = wp?.presentment_total ?? wp?.total ?? wp?.usd_total;
        const n = Number(money?.amount ?? NaN);
        const cents = b.amount !== undefined ? Math.round(b.amount * 100) : Math.round((Number.isFinite(n) ? n : 0) * 100);
        const currency = (b.currency ?? money?.currency ?? wp?.currency ?? "usd").toUpperCase();
        const email = b.email ?? wp?.customer_email ?? wp?.user?.email ?? null;
        const name = b.name ?? wp?.user?.name ?? wp?.billing_address?.name ?? null;
        const created = wp?.created_at ? new Date(wp.created_at) : null;
        const createdAt = b.createdAt ?? (created && !isNaN(created.getTime()) ? fmtUtc(created) : fmtUtc(new Date()));
        const eventTime = b.eventTime ?? eventTimeFrom(wp?.created_at);
        const tracking = { ...whopTracking(metadata, decodeTracking(ref, null)), ...bodyTracking };
        const tier = tierFromPlan(planId);
        const ebook = tier !== null ? ebookForAmount(tier) : null;
        const isTrial = cents === 0 && Boolean(ebook?.sanctuary);
        const event_id = `purchase_${b.paymentId}`;

        const utmToken = process.env["UTMIFY_API_TOKEN"];
        const capiToken = process.env["META_CAPI_TOKEN"];
        const [u, c] = await Promise.allSettled([
          b.skipUtmify ? Promise.resolve("skipped" as const)
            : !utmToken ? Promise.reject(new Error("token_missing"))
            : !email ? Promise.reject(new Error("email_missing"))
            : sendUtmifyOrder({ token: utmToken, orderId: b.paymentId, createdAt, email, name,
                productId: `seed_${tier ?? "unknown"}`, productName: ebook?.title ?? "Time to Prosperity", cents, currency, trackingParameters: tracking }),
          b.skipCapi ? Promise.resolve("skipped" as const)
            : !capiToken ? Promise.reject(new Error("token_missing"))
            : sendCapiPurchase({ token: capiToken, paymentId: b.paymentId, eventName: isTrial ? "StartTrial" : "Purchase",
                eventTime, email, name, metadata, cents, currency, planId,
                memberId: wp?.member_id ?? wp?.user?.id ?? null,
                billingCountry: wp?.billing_address?.country ?? null, billingCity: wp?.billing_address?.city ?? null }),
        ]);
        const toDest = (r: PromiseSettledResult<unknown>): Dest => {
          if (r.status === "fulfilled") return r.value === "skipped" ? { ok: true, status: "skipped" } : { ok: true, status: 200 };
          const msg = r.reason instanceof Error ? r.reason.message : "failed";
          if (msg === "token_missing") return { ok: false, status: 503, error: "token_missing" };
          if (msg === "email_missing") return { ok: false, status: 422, error: "email_missing" };
          const code = Number(msg.split("_")[1]);
          return { ok: false, status: Number.isFinite(code) ? code : 502, error: "upstream_failed" };
        };
        return Response.json({ ok: true, site: "ttp", pixel: TTP_PIXEL_ID, utmify: toDest(u), capi: toDest(c), event_id });
      },
    },
  },
});
