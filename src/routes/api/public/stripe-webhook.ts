import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SITE_URL, deliveryEmailHtml, sanctuaryEmailHtml, sealsEmailHtml, ebookForAmount, verifyStripeSignature } from "@/lib/stripe-delivery";
import { capiMetaIdentifiers } from "@/lib/checkout-tracking";

/**
 * Stripe webhook → sends the purchased e-book by email via Brevo.
 * Only signed `checkout.session.completed` events with status "paid" are processed.
 */
const sessionSchema = z.object({
  id: z.string(),
  amount_total: z.number().nullable().optional(),
  payment_status: z.string().optional(),
  customer_details: z
    .object({ email: z.string().email().nullable().optional(), name: z.string().max(200).nullable().optional() })
    .nullable()
    .optional(),
  customer_email: z.string().email().nullable().optional(),
  currency: z.string().length(3).nullable().optional(),
  created: z.number().optional(),
  client_reference_id: z.string().max(200).nullable().optional(),
  payment_link: z.string().max(200).nullable().optional(),
  metadata: z.record(z.string(), z.string()).nullable().optional(),
});

const PIXEL_ID = "1407757031166700";

const UTM_KEYS = ["src", "sck", "utm_source", "utm_campaign", "utm_medium", "utm_content", "utm_term"] as const;

const COMPACT_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

/** Formato compacto: t27__source__medium__campaign__content__term. */
function parseCompact(ref: string | null | undefined): { tier: number; utm: Record<string, string> } | null {
  const m = ref?.match(/^t(27|47|77|100|97|147|19|347)__/);
  if (!ref || !m) return null;
  const parts = ref.split("__").slice(1);
  const utm: Record<string, string> = {};
  COMPACT_KEYS.forEach((k, i) => { if (parts[i]) utm[k] = parts[i]; });
  return { tier: Number(m[1]), utm };
}

function parseLegacy(ref: string | null | undefined): Record<string, string> {
  if (!ref || !ref.startsWith("u")) return {};
  try { return JSON.parse(decodeURIComponent(escape(atob(ref.slice(1).replace(/-/g, "+").replace(/_/g, "/"))))); } catch { return {}; }
}

/** Lê o tier (27/47/77/100) — funciona em qualquer moeda. */
export function decodeTier(ref: string | null | undefined): number | null {
  const c = parseCompact(ref);
  if (c) return c.tier * 100;
  const t = Number(parseLegacy(ref)["tier"]);
  return [27, 47, 77, 100, 97, 147, 19, 347].includes(t) ? t * 100 : null;
}

/** Lê as UTMs do client_reference_id (compacto ou antigo) ou dos metadados. */
export function decodeTracking(ref: string | null | undefined, meta: Record<string, string> | null | undefined) {
  const data: Record<string, string> = parseCompact(ref)?.utm ?? parseLegacy(ref);
  const out: Record<string, string | null> = {};
  for (const k of UTM_KEYS) out[k] = (typeof data[k] === "string" && data[k] ? data[k] : meta?.[k]) ?? null;
  return out;
}

/**
 * Isolamento entre funis da mesma conta Stripe.
 * - client_reference_id com prefixo "aov_" → pertence ao outro projeto.
 * - Se OWN_PAYMENT_LINK_IDS (plink_..., separados por vírgula) estiver definido,
 *   qualquer payment_link fora dessa lista é ignorado.
 */
/**
 * Leads recuperados por e-mail com link direto da Stripe (sem etiqueta t...__).
 * E-mail do checkout → tier entregue. O valor real pago (ex.: $40) vai para CAPI/UTMify.
 */
export const RECOVERY_LEADS: Record<string, number> = {
  "esgdaillee@gmail.com": 10000, // 60% off no pacote de $100 (PROSPERITY60)
};

export function recoveryTier(email: string | null | undefined): number | null {
  return (email && RECOVERY_LEADS[email.trim().toLowerCase()]) || null;
}

export function isOtherFunnel(
  s: { client_reference_id?: string | null | undefined; payment_link?: string | null | undefined; customer_details?: { email?: string | null | undefined } | null | undefined; customer_email?: string | null | undefined },
  ownLinks: string[] = (process.env["OWN_PAYMENT_LINK_IDS"] ?? "").split(",").map((x) => x.trim()).filter(Boolean),
): boolean {
  const ref = s.client_reference_id ?? "";
  if (/aov_/i.test(ref)) return true;
  // Estrito: só compras com a assinatura deste funil (t27, t47, t77, t100, t97, t147, t19, t347).
  if (decodeTier(ref) === null) return recoveryTier(s.customer_details?.email ?? s.customer_email) === null;
  if (ownLinks.length && s.payment_link && !ownLinks.includes(s.payment_link)) return true;
  return false;
}

const fmt = (sec: number) => new Date(sec * 1000).toISOString().replace("T", " ").slice(0, 19);

async function sendUtmifyOrder(s: z.infer<typeof sessionSchema>, email: string, title: string, tierCents: number | null) {
  const token = process.env["UTMIFY_API_TOKEN"];
  if (!token) return;
  const cents = s.amount_total ?? 0;
  const now = Math.floor(Date.now() / 1000);
  try {
    const res = await fetch("https://api.utmify.com.br/api-credentials/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-token": token },
      body: JSON.stringify({
        orderId: s.id,
        platform: "Stripe",
        paymentMethod: "credit_card",
        status: "paid",
        createdAt: fmt(s.created ?? now),
        approvedDate: fmt(now),
        refundedAt: null,
        customer: { name: s.customer_details?.name ?? email, email, phone: null, document: null },
        products: [{ id: `seed_${tierCents ?? cents}`, name: title, planId: null, planName: null, quantity: 1, priceInCents: cents }],
        trackingParameters: decodeTracking(s.client_reference_id, s.metadata),
        commission: { totalPriceInCents: cents, gatewayFeeInCents: 0, userCommissionInCents: cents, currency: (s.currency ?? "usd").toUpperCase() },
        isTest: false,
      }),
    });
    if (!res.ok) console.error("UTMify order failed", res.status, await res.text());
  } catch (e) {
    console.error("UTMify order error", e);
  }
}

async function sha256(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v.trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendMetaPurchase(p: { sessionId: string; email: string | null | undefined; name: string | null; value: number; currency: string; eventName?: string; metadata?: Record<string, string> | null | undefined }) {
  const token = process.env["META_CAPI_TOKEN"];
  if (!token) return;
  const [first, ...rest] = (p.name ?? "").trim().split(/\s+/);
  const user_data: Record<string, string | string[]> = { ...capiMetaIdentifiers(p.metadata) };
  if (p.email) user_data["em"] = [await sha256(p.email)];
  if (first) user_data["fn"] = [await sha256(first)];
  if (rest.length) user_data["ln"] = [await sha256(rest.join(" "))];
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [{
          event_name: p.eventName ?? "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: `purchase_${p.sessionId}`,
          action_source: "website",
          event_source_url: `${SITE_URL}/offer`,
          user_data,
          custom_data: { value: p.value, currency: p.currency, order_id: p.sessionId },
        }],
        partner_agent: "lovable",
      }),
    });
    if (!res.ok) console.error("Meta Purchase failed", res.status, await res.text());
  } catch (e) {
    console.error("Meta Purchase error", e);
  }
}

export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!secret) {
          console.error("STRIPE_WEBHOOK_SECRET missing");
          return new Response("Not configured", { status: 500 });
        }
        const raw = await request.text();
        const ok = await verifyStripeSignature(raw, request.headers.get("stripe-signature"), secret);
        if (!ok) return new Response("Invalid signature", { status: 400 });

        let event: { type?: string; data?: { object?: unknown } };
        try {
          event = JSON.parse(raw);
        } catch {
          return new Response("Bad JSON", { status: 400 });
        }
        if (event.type !== "checkout.session.completed") return new Response("ignored", { status: 200 });

        const parsed = sessionSchema.safeParse(event.data?.object);
        if (!parsed.success) return new Response("ignored", { status: 200 });
        const s = parsed.data;
        // Guarda: compras de outros funis → sem Brevo, sem CAPI, sem UTMify.
        if (isOtherFunnel(s)) {
          return Response.json({ status: "ignored_other_funnel" }, { status: 200 });
        }
        // Assinatura com teste grátis chega como "no_payment_required" (valor 0).
        if (s.payment_status && s.payment_status !== "paid" && s.payment_status !== "no_payment_required") return new Response("not paid", { status: 200 });

        const email = s.customer_details?.email ?? s.customer_email;
        const tierCents = decodeTier(s.client_reference_id) ?? recoveryTier(email);
        const ebook = ebookForAmount(tierCents);
        if (!ebook) {
          console.error("Cannot deliver", { session: s.id, amount: s.amount_total, hasEmail: !!email });
          return new Response("ignored", { status: 200 });
        }

        const lovableKey = process.env["LOVABLE_API_KEY"];
        const brevoKey = process.env["BREVO_API_KEY"];

        const url = SITE_URL + ebook.file;
        const subject = ebook.seals ? "Your Heavenly Shield is activated — The 7 Holy Seals 🛡️" : ebook.sanctuary ? "Welcome to your Daily Sanctuary ☀️" : ebook.plan ? `Your 90-Day Activation Plan is ready 🙏` : `Your e-book is ready: ${ebook.title}`;
        const htmlContent = ebook.seals ? sealsEmailHtml(s.customer_details?.name ?? null, url) : ebook.sanctuary ? sanctuaryEmailHtml(s.customer_details?.name ?? null) : deliveryEmailHtml(s.customer_details?.name ?? null, ebook.title, url, ebook.plan);
        const sendEmail = async () => {
          if (!email || !lovableKey || !brevoKey) return;
          const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${lovableKey}`,
            "X-Connection-Api-Key": brevoKey,
            // Idempotency: Stripe may resend the same event.
            "Idempotency-Key": s.id,
          },
          body: JSON.stringify({
            sender: { name: "Time to Prosperity", email: "jairhussain4@gmail.com" },
            replyTo: { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" },
            to: [{ email, ...(s.customer_details?.name ? { name: s.customer_details.name } : {}) }],
            subject,
            htmlContent,
            tags: [ebook.sanctuary ? "sanctuary-welcome" : "ebook-delivery"],
          }),
        });
        if (!res.ok) {
          const body = await res.text();
          console.error(`Brevo failed [${res.status}]: ${body}`);
          throw new Error("Email failed");
        }
        };
        // Meta CAPI Purchase: event_id = id da sessão Stripe → sem duplicados em reenvios.
        const results = await Promise.allSettled([
          email && sendUtmifyOrder(s, email, ebook.title, tierCents),
          sendMetaPurchase({
            sessionId: s.id,
            email,
            name: s.customer_details?.name ?? null,
            value: (s.amount_total ?? 0) / 100,
            currency: (s.currency ?? "usd").toUpperCase(),
            metadata: s.metadata,
            ...(ebook.sanctuary ? { eventName: "StartTrial" } : {}),
          }),
          sendEmail(),
        ]);
        // Stripe may retry delivery; tracking has already run with stable event/order IDs.
        if (results[2]?.status === "rejected") return new Response("Email failed", { status: 502 });
        return new Response("sent", { status: 200 });
      },
    },
  },
});
