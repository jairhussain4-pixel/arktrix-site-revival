import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SITE_URL, deliveryEmailHtml, sanctuaryEmailHtml, sealsEmailHtml, ebookForAmount, withOrderBumpsEmailHtml, type OrderBumpDelivery } from "@/lib/stripe-delivery";
import { vipEmailForTier } from "@/lib/vip-delivery";
import { orderBumpFiles } from "@/lib/order-bump-delivery";
import { recoveryProduct, recoveryUrl, isFirstFailure, recoveryEmailHtml, RECOVERY_SUBJECT } from "@/lib/payment-recovery";
import { isOffer3Plan, tierFromPlan, verifyWhopSignature } from "@/lib/whop";
import { ES_EMAIL_TAG, esDelivery, esProductPlan, esPaymentBumps } from "@/lib/es-delivery";
import { OFFER3_EMAIL_TAG, offer3Delivery } from "@/lib/offer-3-delivery";
import { FRONT_TIERS, ORDER_BUMPS, normalizeTier } from "@/lib/checkout-test-config";
import { decodeTier, decodeTracking } from "@/routes/api/public/stripe-webhook";
import { capiMetaIdentifiers, whopTracking } from "@/lib/checkout-tracking";
import { paymentSite } from "@/lib/payment-origin";
import { eventTimeFrom, hasTracking, sendCapiPurchase, sendUtmifyOrder, type UtmifyProduct } from "@/lib/purchase-tracking";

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
  member_id: z.string().max(200).nullable().optional(),
  variant_id: z.string().nullable().optional(),
  plan: z.object({ id: z.string() }).nullable().optional(),
  line_items: z.array(z.object({
    variant_id: z.string().nullable().optional(),
    plan_id: z.string().nullable().optional(),
    plan: z.object({ id: z.string().nullable().optional() }).nullable().optional(),
  })).nullable().optional(),
  total: money,
  presentment_total: money,
  usd_total: money,
  user: z.object({ id: z.string().max(200).nullable().optional(), email: z.string().email().nullable().optional(), name: z.string().max(200).nullable().optional() }).nullable().optional(),
  billing_address: z.object({
    name: z.string().max(200).nullable().optional(),
    country: z.string().max(100).nullable().optional(),
    city: z.string().max(200).nullable().optional(),
  }).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});
type Payment = z.infer<typeof paymentSchema>;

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

function collectPaymentPlanIds(p: Pick<Payment, "variant_id" | "plan" | "line_items">): string[] {
  const seen = new Set<string>();
  const add = (id: string | null | undefined) => { if (typeof id === "string" && id) seen.add(id); };
  add(p.variant_id);
  add(p.plan?.id);
  for (const li of p.line_items ?? []) {
    add(li.variant_id);
    add(li.plan_id);
    add(li.plan?.id);
  }
  return [...seen];
}

function paymentOrderBumps(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">) {
  const planIds = collectPaymentPlanIds(p);
  return ORDER_BUMPS.filter((b) => planIds.includes(b.planId) || p.metadata?.[b.metadataKey] === "true");
}

export function whopTier(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">): number | null {
  for (const id of collectPaymentPlanIds(p)) {
    const resolved = tierFromPlan(id);
    if (resolved !== null) return resolved;
  }
  const ref = typeof p.metadata?.["ref"] === "string" ? (p.metadata["ref"] as string) : null;
  const fromRef = decodeTier(ref);
  if (fromRef !== null) return fromRef;
  if (p.metadata?.["funnel"] === "ttp-v2" && typeof p.metadata["tier"] === "string") {
    return FRONT_TIERS[normalizeTier(p.metadata["tier"])].price * 100;
  }
  return null;
}

function amountOf(p: Payment): { cents: number; currency: string } {
  const m = p.presentment_total ?? p.total ?? p.usd_total;
  const n = Number(m?.amount ?? 0);
  return { cents: Math.round((Number.isFinite(n) ? n : 0) * 100), currency: (m?.currency ?? p.currency ?? "usd").toUpperCase() };
}

const fmt = (d: Date) => d.toISOString().replace("T", " ").slice(0, 19);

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
          // Recuperação de pagamento falhado desligada neste projeto: os e-mails de resgate
          // (tag Brevo "failed-payment-recovery") passam a ser enviados por automação externa.
          // A assinatura já foi validada acima; aqui apenas confirmamos a receção do evento.
          return Response.json({ status: "recovery_disabled_external" });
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
            member_id: m.data.member_id ?? null, customer_email: member?.email ?? null,
            user: { email: member?.email ?? null, name: member?.name ?? null }, total: { amount: 0, currency: "usd" } };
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

        const brevoKey = process.env["BREVO_API_KEY"];

        const url = SITE_URL + ebook.file;
        const vipEmail = ebook.vip ? vipEmailForTier(tierCents, name, SITE_URL) : null;
        // Offer 3 (Portugal) is recognised only by its own plans: Portuguese files and email, never for other offers.
        const pt = collectPaymentPlanIds(p).some(isOffer3Plan) ? offer3Delivery(tierCents, name) : null;
        const esPlan = esProductPlan(collectPaymentPlanIds(p));
        const bumps = pt ? [] : esPlan ? esPaymentBumps(collectPaymentPlanIds(p), p.metadata) : paymentOrderBumps(p);
        const es = esPlan ? esDelivery(esPlan, name, esPaymentBumps(collectPaymentPlanIds(p), p.metadata)) : null;
        const productTitle = es?.title ?? pt?.title ?? ebook.title;
        const bumpDeliveries: OrderBumpDelivery[] = bumps.map((b) => ({ title: b.title.replace(/^Yes! Add /, "").replace(/ — Only \$\d+$/, ""), description: b.copy, files: orderBumpFiles(b.id) }));
        const subject = es ? es.subject : pt ? pt.subject : vipEmail ? vipEmail.subject : ebook.seals ? "Your Heavenly Shield is activated — The 7 Holy Seals 🛡️" : ebook.sanctuary ? "Welcome to your Daily Sanctuary ☀️" : ebook.plan ? "Your 90-Day Activation Plan is ready 🙏" : `Your e-book is ready: ${ebook.title}`;
        const baseHtml = es ? es.html : pt ? pt.html : vipEmail ? vipEmail.html : ebook.seals ? sealsEmailHtml(name, url) : ebook.sanctuary ? sanctuaryEmailHtml(name) : deliveryEmailHtml(name, ebook.title, url, ebook.plan);
        const htmlContent = vipEmail || pt || es ? baseHtml : withOrderBumpsEmailHtml(baseHtml, bumpDeliveries);
        // Renovações pagas do Sanctuary ($19/mês): o e-mail de boas-vindas já saiu no início do trial.
        const skipEmail = Boolean(ebook.sanctuary) && !isTrialStart;
        const sendEmail = async () => {
          if (skipEmail || !email || !brevoKey) return;
          const res = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "Content-Type": "application/json", "api-key": brevoKey, "Idempotency-Key": p.id },
          body: JSON.stringify({
            sender: { name: "Time to Prosperity", email: "jairhussain4@gmail.com" },
            replyTo: { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" },
            to: [{ email, ...(name ? { name } : {}) }],
            subject, htmlContent,
            tags: [es ? ES_EMAIL_TAG : pt ? OFFER3_EMAIL_TAG : vipEmail ? "vip-blessing-delivery" : ebook.sanctuary ? "sanctuary-welcome" : "ebook-delivery"],
          }),
        });
          if (!res.ok) { console.error(`Brevo failed [${res.status}]: ${await res.text()}`); throw new Error("Email failed"); }
        };

        const { cents, currency } = amountOf(p);
        const created = p.created_at ? new Date(p.created_at) : new Date();
        const utmToken = process.env["UTMIFY_API_TOKEN"];
        const capiToken = process.env["META_CAPI_TOKEN"];
        const tracking = whopTracking(p.metadata, decodeTracking(ref, null));
        if (!hasTracking(tracking)) console.error("UNTRACKED_SALE", { paymentId: p.id, planId, site: "ttp" });
        if (!email) console.error("UTMify skipped: missing email", { paymentId: p.id });

        const bumpProducts: UtmifyProduct[] = bumps.map((b) => ({
          id: `bump_${b.id}`,
          name: b.title.replace(/^Yes! Add /, "").replace(/ — Only \$\d+$/, ""),
          planId: b.planId,
          cents: b.price * 100,
        }));
        const bumpCentsTotal = bumpProducts.reduce((sum, b) => sum + b.cents, 0);
        const utmifyProducts: UtmifyProduct[] | undefined = bumpProducts.length
          ? [{ id: `seed_${tierCents}`, name: productTitle, planId: planId, cents: Math.max(0, cents - bumpCentsTotal) }, ...bumpProducts]
          : undefined;
        const allPlanIds = bumps.length
          ? [...new Set([...collectPaymentPlanIds(p), ...bumps.map((b) => b.planId)])]
          : undefined;

        const results = await Promise.allSettled([
          utmToken && email && sendUtmifyOrder({
            token: utmToken, orderId: p.id, createdAt: fmt(created), email, name,
            productId: `seed_${tierCents}`, productName: productTitle, cents, currency, trackingParameters: tracking,
            ...(utmifyProducts ? { products: utmifyProducts } : {}),
          }).catch(() => undefined),
          capiToken && sendCapiPurchase({
            token: capiToken, paymentId: p.id, eventName: isTrialStart ? "StartTrial" : "Purchase",
            eventTime: eventTimeFrom(p.created_at), email, name, metadata: p.metadata, cents, currency, planId,
            memberId: p.member_id ?? p.user?.id ?? null,
            billingCountry: p.billing_address?.country ?? null, billingCity: p.billing_address?.city ?? null,
            ...(allPlanIds ? { planIds: allPlanIds, numItems: 1 + bumps.length } : {}),
          }).catch(() => undefined),
          sendEmail(),
        ]);
        // Preserve delivery retries, but only after both tracking destinations have settled.
        if (results[2]?.status === "rejected") return new Response("Email failed", { status: 502 });
        return new Response("sent", { status: 200 });
      },
    },
  },
});
