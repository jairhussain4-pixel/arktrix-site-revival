import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SITE_URL, deliveryEmailHtml, sanctuaryEmailHtml, sealsEmailHtml, ebookForAmount } from "@/lib/stripe-delivery";
import { recoveryProduct, recoveryUrl, isFirstFailure, recoveryEmailHtml } from "@/lib/payment-recovery";
import { tierFromPlan, verifyWhopSignature } from "@/lib/whop";
import { decodeTier, decodeTracking } from "@/routes/api/public/stripe-webhook";
import { capiMetaIdentifiers, whopTracking } from "@/lib/checkout-tracking";
import { paymentSite } from "@/lib/payment-origin";

/**
 * Whop webhook → same pipeline as Stripe: Brevo e-book, UTMify order, Meta CAPI Purchase.
 * Only signed `payment.succeeded` events for plans of THIS funnel are processed.
 */
const money = z.object({ amount: z.union([z.string(), z.number()]), currency: z.string() }).nullable().optional();
const paymentSchema = z.object({
  id: z.string(),
  created_at: z.string().optional(),
  currency: z.string().optional(),
  customer_email: z.string().email().nullable().optional(),
  failure_message: z.string().max(1000).nullable().optional(),
  decline_code: z.string().max(200).nullable().optional(),
  substatus: z.string().max(100).nullable().optional(),
  variant_id: z.string().nullable().optional(),
  plan: z.object({ id: z.string() }).nullable().optional(),
  line_items: z.array(z.object({ variant_id: z.string().nullable().optional() })).nullable().optional(),
  total: money,
  presentment_total: money,
  usd_total: money,
  user: z.object({ email: z.string().email().nullable().optional(), name: z.string().max(200).nullable().optional() }).nullable().optional(),
  billing_address: z.object({ name: z.string().max(200).nullable().optional() }).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});
type Payment = z.infer<typeof paymentSchema>;

const PIXEL_ID = "1407757031166700";

const membershipSchema = z.object({
  id: z.string(), created_at: z.string().optional(), status: z.string(), variant_id: z.string(),
  member_id: z.string().nullable().optional(), metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});

/** E-mail e nome do comprador (o evento de membership não traz o e-mail). */
async function fetchMember(memberId: string): Promise<{ email: string | null; name: string | null } | null> {
  const key = process.env["WHOP_API_KEY"];
  if (!key || !/^mber_[A-Za-z0-9]+$/.test(memberId)) return null;
  try {
    const r = await fetch(`https://api.whop.com/api/v1/members/${memberId}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) { console.error("Whop member fetch failed", r.status); return null; }
    const j = (await r.json()) as { email?: string | null; name?: string | null };
    return { email: j.email ?? null, name: j.name ?? null };
  } catch (e) { console.error("Whop member fetch error", e); return null; }
}

export function whopTier(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">): number | null {
  const plan = p.variant_id ?? p.plan?.id ?? p.line_items?.[0]?.variant_id ?? null;
  const ref = typeof p.metadata?.["ref"] === "string" ? (p.metadata["ref"] as string) : null;
  return tierFromPlan(plan) ?? decodeTier(ref);
}

function amountOf(p: Payment): { cents: number; currency: string } {
  const m = p.presentment_total ?? p.total ?? p.usd_total;
  const n = Number(m?.amount ?? 0);
  return { cents: Math.round((Number.isFinite(n) ? n : 0) * 100), currency: (m?.currency ?? p.currency ?? "usd").toUpperCase() };
}

const fmt = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

async function sha256(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v.trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Histórico do mesmo comprador neste produto: anti-duplicação e compra já concluída. */
async function priorFailures(email: string, planId: string | null): Promise<{ id: string; createdAt: number; failed: boolean; successful: boolean }[]> {
  const key = process.env["WHOP_API_KEY"];
  if (!key || !planId) return [];
  try {
    const q = new URLSearchParams({ query: email, first: "20", variant_id: planId });
    const r = await fetch(`https://api.whop.com/api/v1/payments?${q}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) { console.error("Whop payments lookup failed", r.status); return []; }
    const j = (await r.json()) as { data?: { id: string; created_at?: string; substatus?: string; status?: string }[] };
    return (j.data ?? []).map((x) => ({
      id: x.id,
      createdAt: Date.parse(x.created_at ?? "") || 0,
      failed: x.substatus === "failed",
      successful: x.substatus === "succeeded" || ["succeeded", "paid", "successful"].includes(x.status ?? ""),
    }));
  } catch (e) { console.error("Whop payments lookup error", e); return []; }
}

/** Uma assinatura ativa/concluída/em trial no mesmo plano também comprova a compra. */
async function hasSuccessfulMembership(email: string, planId: string | null): Promise<boolean> {
  const key = process.env["WHOP_API_KEY"];
  if (!key || !planId) return false;
  try {
    const q = new URLSearchParams({ query: email, first: "20", variant_id: planId });
    const r = await fetch(`https://api.whop.com/api/v1/memberships?${q}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) { console.error("Whop memberships lookup failed", r.status); return false; }
    const j = (await r.json()) as { data?: { status?: string; variant_id?: string; plan?: { id?: string } }[] };
    return (j.data ?? []).some((m) =>
      (m.variant_id ?? m.plan?.id) === planId && ["active", "completed", "trialing"].includes(m.status ?? ""));
  } catch (e) { console.error("Whop memberships lookup error", e); return false; }
}

export const Route = createFileRoute("/api/public/whop-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["WHOP_WEBHOOK_SECRET"];
        if (!secret) return new Response("Not configured", { status: 500 });
        const raw = await request.text();
        const ok = await verifyWhopSignature(raw, {
          id: request.headers.get("webhook-id"),
          timestamp: request.headers.get("webhook-timestamp"),
          signature: request.headers.get("webhook-signature"),
        }, secret);
        if (!ok) return new Response("Invalid signature", { status: 400 });

        let event: { type?: string; data?: unknown };
        try { event = JSON.parse(raw); } catch { return new Response("Bad JSON", { status: 400 }); }
        let data: unknown = event.data;
        let isTrialStart = false;
        if (event.type === "payment.failed") {
          // Resgate automático: e-mail acolhedor com link de nova tentativa (1 por comprador/produto em 24h).
          const fp = paymentSchema.safeParse(event.data);
          if (!fp.success) return new Response("ignored", { status: 200 });
          const planId = fp.data.variant_id ?? fp.data.plan?.id ?? fp.data.line_items?.[0]?.variant_id ?? null;
          const ref = typeof fp.data.metadata?.["ref"] === "string" ? fp.data.metadata["ref"] : null;
          if (paymentSite(fp.data.metadata, planId, ref) === "showcase") return Response.json({ status: "ignored_other_site" });
          const prod = recoveryProduct(whopTier(fp.data));
          if (!prod) return Response.json({ status: "ignored_other_funnel" }, { status: 200 });
          const femail = fp.data.customer_email ?? fp.data.user?.email ?? null;
          if (!femail) return new Response("ignored", { status: 200 });
          const createdAt = Date.parse(fp.data.created_at ?? "") || Date.now();
          const history = await priorFailures(femail, planId);
          if (history.some((p) => p.id !== fp.data.id && p.successful) || await hasSuccessfulMembership(femail, planId)) {
            return Response.json({ status: "recovery_skipped_already_purchased" });
          }
          if (!isFirstFailure({ id: fp.data.id, createdAt }, history)) return Response.json({ status: "recovery_already_sent" });
          const lk = process.env["LOVABLE_API_KEY"], bk = process.env["BREVO_API_KEY"];
          if (!lk || !bk) return new Response("Email not configured", { status: 500 });
          const fname = fp.data.user?.name ?? fp.data.billing_address?.name ?? null;
          const r = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": bk, "Idempotency-Key": `failed_${fp.data.id}` },
            body: JSON.stringify({
              sender: { name: "Time to Prosperity", email: "support@timetoprosperity.com" },
              replyTo: { email: "support@timetoprosperity.com", name: "JARIK.CO Support" },
              to: [{ email: femail, ...(fname ? { name: fname } : {}) }],
              bcc: [{ email: "jairhussain4@gmail.com" }],
              subject: "Your blessing is reserved — important note about your order",
              htmlContent: recoveryEmailHtml(fname, prod.title, prod.price, recoveryUrl(SITE_URL, prod.slug), {
                failure_message: fp.data.failure_message,
                decline_code: fp.data.decline_code,
                substatus: fp.data.substatus,
              }),
              tags: ["failed-payment-recovery"],
            }),
          });
          if (!r.ok) { console.error(`Brevo recovery failed [${r.status}]: ${await r.text()}`); return new Response("Email failed", { status: 502 }); }
          return Response.json({ status: "recovery_sent" });
        }
        if (event.type === "membership.activated") {
          // Sanctuary: 7 dias grátis → a Whop não cria pagamento; o início do trial chega como membership.activated.
          const m = membershipSchema.safeParse(event.data);
          if (!m.success) return new Response("ignored", { status: 200 });
          const ref = typeof m.data.metadata?.["ref"] === "string" ? m.data.metadata["ref"] : null;
          if (paymentSite(m.data.metadata, m.data.variant_id, ref) === "showcase") return Response.json({ status: "ignored_other_site" });
          if (tierFromPlan(m.data.variant_id) !== 1900 || m.data.status !== "trialing") return new Response("ignored", { status: 200 });
          const member = m.data.member_id ? await fetchMember(m.data.member_id) : null;
          data = { id: m.data.id, created_at: m.data.created_at, variant_id: m.data.variant_id, metadata: m.data.metadata ?? null,
            customer_email: member?.email ?? null, user: { email: member?.email ?? null, name: member?.name ?? null },
            total: { amount: 0, currency: "usd" } };
          isTrialStart = true;
        } else if (event.type !== "payment.succeeded") return new Response("ignored", { status: 200 });

        const parsed = paymentSchema.safeParse(data);
        if (!parsed.success) { console.error("Whop payload", parsed.error.message); return new Response("ignored", { status: 200 }); }
        const p = parsed.data;
        const planId = p.variant_id ?? p.plan?.id ?? p.line_items?.[0]?.variant_id ?? null;
        const ref = typeof p.metadata?.["ref"] === "string" ? p.metadata["ref"] : null;
        if (paymentSite(p.metadata, planId, ref) === "showcase") return Response.json({ status: "ignored_other_site" });
        const tierCents = whopTier(p);
        // Isolamento: só planos deste funil.
        if (tierCents === null) return Response.json({ status: "ignored_other_funnel" }, { status: 200 });

        const email = p.customer_email ?? p.user?.email ?? null;
        const name = p.user?.name ?? p.billing_address?.name ?? null;
        const ebook = ebookForAmount(tierCents);
        if (!ebook) { console.error("Cannot deliver", { payment: p.id }); return new Response("ignored", { status: 200 }); }

        // Comprou → pára a sequência de recuperação de checkout abandonado.
        if (email) try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin.from("checkout_leads").update({ purchased_at: new Date().toISOString() }).eq("email", email.toLowerCase()).is("purchased_at", null);
        } catch (e) { console.error("checkout_leads purchase mark failed", e); }

        const lovableKey = process.env["LOVABLE_API_KEY"];
        const brevoKey = process.env["BREVO_API_KEY"];

        const url = SITE_URL + ebook.file;
        const subject = ebook.seals ? "Your Heavenly Shield is activated — The 7 Holy Seals 🛡️" : ebook.sanctuary ? "Welcome to your Daily Sanctuary ☀️" : ebook.plan ? "Your 90-Day Activation Plan is ready 🙏" : `Your e-book is ready: ${ebook.title}`;
        const htmlContent = ebook.seals ? sealsEmailHtml(name, url) : ebook.sanctuary ? sanctuaryEmailHtml(name) : deliveryEmailHtml(name, ebook.title, url, ebook.plan);
        // Renovações pagas do Sanctuary ($19/mês): o e-mail de boas-vindas já saiu no início do trial.
        const skipEmail = Boolean(ebook.sanctuary) && !isTrialStart;
        const sendEmail = async () => {
          if (skipEmail || !email || !lovableKey || !brevoKey) return;
          const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": brevoKey, "Idempotency-Key": p.id },
          body: JSON.stringify({
            sender: { name: "Time to Prosperity", email: "jairhussain4@gmail.com" },
            replyTo: { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" },
            to: [{ email, ...(name ? { name } : {}) }],
            subject, htmlContent,
            tags: [ebook.sanctuary ? "sanctuary-welcome" : "ebook-delivery"],
          }),
        });
          if (!res.ok) { console.error(`Brevo failed [${res.status}]: ${await res.text()}`); throw new Error("Email failed"); }
        };

        const { cents, currency } = amountOf(p);
        const created = p.created_at ? new Date(p.created_at) : new Date();
        const utmToken = process.env["UTMIFY_API_TOKEN"];
        const capiToken = process.env["META_CAPI_TOKEN"];
        const results = await Promise.allSettled([
          utmToken && email && fetch("https://api.utmify.com.br/api-credentials/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-token": utmToken },
            body: JSON.stringify({
              orderId: p.id, platform: "Whop", paymentMethod: "credit_card", status: "paid",
              createdAt: fmt(created), approvedDate: fmt(new Date()), refundedAt: null,
              customer: { name: name ?? email, email, phone: null, document: null },
              products: [{ id: `seed_${tierCents}`, name: ebook.title, planId: null, planName: null, quantity: 1, priceInCents: cents }],
              trackingParameters: whopTracking(p.metadata, decodeTracking(ref, null)),
              commission: { totalPriceInCents: cents, gatewayFeeInCents: 0, userCommissionInCents: cents, currency },
              isTest: false,
            }),
          }).then(async (r) => { if (!r.ok) console.error("UTMify failed", r.status, await r.text()); }),
          capiToken && (async () => {
            const [first, ...rest] = (name ?? "").trim().split(/\s+/);
            const user_data: Record<string, string | string[]> = { ...capiMetaIdentifiers(p.metadata) };
            if (email) user_data["em"] = [await sha256(email)];
            if (first) user_data["fn"] = [await sha256(first)];
            if (rest.length) user_data["ln"] = [await sha256(rest.join(" "))];
            const r = await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(capiToken)}`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ data: [{
                event_name: isTrialStart ? "StartTrial" : "Purchase",
                event_time: Math.floor(Date.now() / 1000),
                event_id: `purchase_${p.id}`, // único por pagamento → sem duplicados em reenvios
                action_source: "website", event_source_url: `${SITE_URL}/offer`, user_data,
                custom_data: { value: cents / 100, currency, order_id: p.id },
              }], partner_agent: "lovable" }),
            });
            if (!r.ok) console.error("Meta Purchase failed", r.status, await r.text());
          })(),
          sendEmail(),
        ]);
        // Preserve delivery retries, but only after both tracking destinations have settled.
        if (results[2]?.status === "rejected") return new Response("Email failed", { status: 502 });
        return new Response("sent", { status: 200 });
      },
    },
  },
});
