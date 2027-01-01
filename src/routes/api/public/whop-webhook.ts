import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SITE_URL, deliveryEmailHtml, sanctuaryEmailHtml, sealsEmailHtml, ebookForAmount, withOrderBumpsEmailHtml, type OrderBumpDelivery } from "@/lib/stripe-delivery";
import { vipEmailForTier } from "@/lib/vip-delivery";
import { orderBumpFiles } from "@/lib/order-bump-delivery";
import { recoveryProduct, recoveryUrl, isFirstFailure, recoveryEmailHtml, RECOVERY_SUBJECT } from "@/lib/payment-recovery";
import { isOffer3Plan, isSacredTestUpsellPlan, OFFER4_BUMP_PLANS, OFFER4_FRONT_PLANS, OFFER4_UPSELL_PLANS, OFFER4_VIP_PLANS, tierFromPlan, verifyWhopSignature } from "@/lib/whop";
import { ES_EMAIL_TAG, esDelivery, esProductPlan, esPaymentBumps } from "@/lib/es-delivery";
import { OFFER3_EMAIL_TAG, offer3Delivery } from "@/lib/offer-3-delivery";
import { SACRED_TEST_EMAIL_TAG, SACRED_TEST_SENDER, sacredProductPlan, sacredTestDelivery } from "@/lib/sacred-test-delivery";
import { PROSPERER_BUMP_FILES, PROSPERER_EMAIL_TAG, prospererDelivery, prospererPaymentBumps, prospererProductPlan } from "@/lib/prosperer/delivery";
import { PROSPERER_BUMP_PLANS, PROSPERER_FRONT_PLANS, PROSPERER_UPSELL_PLANS } from "@/lib/prosperer/config";
import { prosperEnDelivery, prosperEnPaymentBumps, prosperEnProductPlan } from "@/lib/prosper-en/delivery";
import { PROSPER_EN_BUMP_PLANS, PROSPER_EN_FRONT_PLANS, PROSPER_EN_UPSELL_PLANS, prosperEnPlanIdFromMetadata } from "@/lib/prosper-en/config";
import { findSacredTestLeadName } from "@/lib/sacred-test-lead-store";
import { cleanSacredName } from "@/lib/sacred-test-script-pdf";
import { FRONT_TIERS, ORDER_BUMPS, normalizeTier } from "@/lib/checkout-test-config";
import { decodeTier, decodeTracking } from "@/routes/api/public/stripe-webhook";
import { capiMetaIdentifiers, whopTracking } from "@/lib/checkout-tracking";
import { paymentSite } from "@/lib/payment-origin";
import { eventTimeFrom, hasTracking, sendCapiPurchase, sendCapiPurchaseReliable, sendUtmifyOrder, type UtmifyProduct } from "@/lib/purchase-tracking";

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
  status: z.string().max(100).nullable().optional(),
  substatus: z.string().max(100).nullable().optional(),
  first_name: z.string().max(200).nullable().optional(),
  member_id: z.string().max(200).nullable().optional(),
  variant_id: z.string().nullable().optional(),
  plan: z.object({ id: z.string() }).nullable().optional(),
  checkout_session: z.object({ metadata: z.record(z.string(), z.unknown()).nullable().optional() }).nullable().optional(),
  custom_field_responses: z.array(z.object({
    label: z.string().optional(),
    field_name: z.string().optional(),
    value: z.unknown().optional(),
    response: z.unknown().optional(),
  })).nullable().optional(),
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

const AUX_TIMEOUT_MS = 1500;

async function withAuxTimeout<T>(label: string, task: () => Promise<T>, fallback: T): Promise<T> {
  const started = Date.now();
  const timeoutSignal = AbortSignal.timeout(AUX_TIMEOUT_MS);
  let onAbort: (() => void) | undefined;
  try {
    const timeoutPromise = new Promise<T>((resolve) => {
      onAbort = () => {
        console.error(`${label} timed out`, { ms: Date.now() - started });
        resolve(fallback);
      };
      if (timeoutSignal.aborted) onAbort();
      else timeoutSignal.addEventListener("abort", onAbort, { once: true });
    });
    return await Promise.race([
      task().catch((error: unknown) => {
        console.error(`${label} failed`, { ms: Date.now() - started, error });
        return fallback;
      }),
      timeoutPromise,
    ]);
  } finally {
    if (onAbort) timeoutSignal.removeEventListener("abort", onAbort);
  }
}

/** E-mail e nome do comprador (o evento de membership não traz o e-mail). */
async function fetchMember(memberId: string): Promise<{ email: string | null; name: string | null } | null> {
  const key = process.env["WHOP_API_KEY"];
  if (!key || !/^mber_[A-Za-z0-9]+$/.test(memberId)) return null;
  const started = Date.now();
  try {
    const r = await fetch(`https://api.whop.com/api/v1/members/${memberId}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(AUX_TIMEOUT_MS),
    });
    if (!r.ok) { console.error("Whop member fetch failed", { status: r.status, ms: Date.now() - started }); return null; }
    const j = (await r.json()) as { email?: string | null; name?: string | null };
    return { email: j.email ?? null, name: j.name ?? null };
  } catch (e) { console.error("Whop member fetch error", { ms: Date.now() - started, error: e }); return null; }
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

const OFFER4_PLAN_IDS: ReadonlySet<string> = new Set([
  ...Object.values(OFFER4_FRONT_PLANS),
  ...Object.values(OFFER4_BUMP_PLANS),
  ...Object.values(OFFER4_UPSELL_PLANS),
  ...Object.values(OFFER4_VIP_PLANS),
]);

function isOffer4Payment(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">): boolean {
  if (p.metadata?.["offer"] === "4") return true;
  return collectPaymentPlanIds(p).some((id) => OFFER4_PLAN_IDS.has(id));
}

function paymentOrderBumps(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">) {
  const planIds = collectPaymentPlanIds(p);
  const offer4 = isOffer4Payment(p);
  return ORDER_BUMPS.flatMap((b) => {
    const offer4Plan = OFFER4_BUMP_PLANS[b.id];
    const matchedOffer4 = Boolean(offer4Plan && planIds.includes(offer4Plan));
    const matchedOffer1 = planIds.includes(b.planId);
    if (!matchedOffer4 && !matchedOffer1 && p.metadata?.[b.metadataKey] !== "true") return [];
    // Keep offer 1/2 UTMify plan IDs unchanged; offer 4 reports the plan that was actually charged.
    const planId = matchedOffer4 || (offer4 && !matchedOffer1) ? (offer4Plan ?? b.planId) : b.planId;
    return [{ ...b, planId }];
  });
}

const deliveredSacredPayments = new Set<string>();
function rememberSacredDelivered(paymentId: string) {
  if (deliveredSacredPayments.size > 2000) deliveredSacredPayments.clear();
  deliveredSacredPayments.add(paymentId);
}

function sacredCheckoutFirstName(p: Payment): string {
  const customMatch = (p.custom_field_responses ?? []).find((item) =>
    /first.?name|flourish.?name/i.test(`${item.field_name ?? ""} ${item.label ?? ""}`),
  );
  const candidates = [
    p.metadata?.["first_name"],
    p.metadata?.["flourish_name"],
    p.first_name,
    p.checkout_session?.metadata?.["first_name"],
    p.checkout_session?.metadata?.["flourish_name"],
    customMatch?.value,
    customMatch?.response,
  ];
  for (const c of candidates) {
    const cleaned = cleanSacredName(c);
    if (cleaned) return cleaned;
  }
  return "";
}

export function whopTier(p: Pick<Payment, "variant_id" | "plan" | "line_items" | "metadata">): number | null {
  let bumpTier: number | null = null;
  for (const id of collectPaymentPlanIds(p)) {
    const resolved = tierFromPlan(id);
    if (resolved === null) continue;
    // Offer 4 bump plans decode to 1700/1400; prefer a deliverable product tier on mixed carts.
    if (ebookForAmount(resolved)) return resolved;
    if (bumpTier === null) bumpTier = resolved;
  }
  if (bumpTier !== null) return bumpTier;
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

/** Whop product id for /prosperer and /prosper-en UTMify orders. Other offers keep seed_<cents>. */
function localizedUtmifyProductId(frPlan: string | undefined, enPlan: string | undefined, planIds: readonly string[]): string | null {
  if (frPlan) {
    if (frPlan !== "bump-only") {
      const product = [...Object.values(PROSPERER_FRONT_PLANS), ...Object.values(PROSPERER_UPSELL_PLANS)].find((item) => item.planId === frPlan);
      if (product) return product.productId;
    }
    return prospererPaymentBumps(planIds)[0]?.productId ?? PROSPERER_BUMP_PLANS.chains_broken.productId;
  }
  if (enPlan) {
    if (enPlan !== "bump-only") {
      const product = [...Object.values(PROSPER_EN_FRONT_PLANS), ...Object.values(PROSPER_EN_UPSELL_PLANS)].find((item) => item.planId === enPlan);
      if (product) return product.productId;
    }
    return prosperEnPaymentBumps(planIds)[0]?.productId ?? PROSPER_EN_BUMP_PLANS.bump9.productId;
  }
  return null;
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
        if (p.substatus === "failed" || p.status === "failed") return Response.json({ status: "ignored_failed_payment" }, { status: 200 });
        const planId = p.variant_id ?? p.plan?.id ?? p.line_items?.[0]?.variant_id ?? null;
        const ref = typeof p.metadata?.["ref"] === "string" ? p.metadata["ref"] : null;
        if (paymentSite(p.metadata, planId, ref) === "showcase") return Response.json({ status: "ignored_other_site" });
        const collectedPlanIds = collectPaymentPlanIds(p);
        const metaPlan = prosperEnPlanIdFromMetadata(p.metadata);
        const planIds = metaPlan && !collectedPlanIds.includes(metaPlan) ? [...collectedPlanIds, metaPlan] : collectedPlanIds;
        const frPlan = prospererProductPlan(planIds) ?? (prospererPaymentBumps(planIds)[0] ? "bump-only" : undefined);
        const enPlan = prosperEnProductPlan(planIds) ?? (prosperEnPaymentBumps(planIds)[0] ? "bump-only" : undefined);
        const tierCents = whopTier(p);
        // Isolamento: só planos deste funil.
        if (tierCents === null && !frPlan && !enPlan) return Response.json({ status: "ignored_other_funnel" }, { status: 200 });

        const email = p.customer_email ?? p.user?.email ?? null;
        const name = p.user?.name ?? p.billing_address?.name ?? null;
        const ebook = frPlan ? { title: "prosperer", file: "/prosperer/members", sanctuary: planIds.includes(PROSPERER_UPSELL_PLANS.sanctuary.planId) } : enPlan ? { title: "prosper-en", file: "/members" } : ebookForAmount(tierCents);
        if (!ebook) { console.error("Cannot deliver", { payment: p.id }); return new Response("ignored", { status: 200 }); }

        // Offer 3 (Portugal) is recognised only by its own plans: Portuguese files and email, never for other offers.
        const pt = !frPlan && !enPlan && tierCents !== null && planIds.some(isOffer3Plan) ? offer3Delivery(tierCents, name) : null;
        const esPlan = esProductPlan(planIds);
        const sacredPlanId = !pt && !esPlan ? sacredProductPlan(planIds) : undefined;
        if (sacredPlanId && !isTrialStart && deliveredSacredPayments.has(p.id)) {
          return Response.json({ status: "duplicate_ignored" }, { status: 200 });
        }

        const brevoKey = process.env["BREVO_API_KEY"];

        let sacredFirstName = "";
        if (sacredPlanId) {
          sacredFirstName = sacredCheckoutFirstName(p);
          if (!sacredFirstName && email) {
            sacredFirstName = await withAuxTimeout("findSacredTestLeadName", () => findSacredTestLeadName(email), "");
          }
          if (!sacredFirstName) {
            const accountName = p.user?.name ?? p.billing_address?.name ?? (p.member_id ? (await fetchMember(p.member_id))?.name ?? null : null);
            sacredFirstName = cleanSacredName(accountName);
          }
        }
        const sacred = sacredPlanId ? sacredTestDelivery(sacredPlanId, sacredFirstName) : null;
        const fr = frPlan === "bump-only"
          ? { title: "Compléments", subject: "Vos compléments sont prêts", html: `<!doctype html><html lang="fr"><body><p>Merci pour votre achat. Vos compléments sont ci-dessous.</p><p><a href="${SITE_URL}/prosperer/members">Ouvrir mon espace membres</a></p></body></html>` }
          : frPlan ? prospererDelivery(frPlan, name) : null;
        const en = !fr && enPlan ? prosperEnDelivery(planIds, name) : null;

        const url = SITE_URL + ebook.file;
        const membersPath = fr ? "/prosperer/members" : isOffer4Payment(p) ? "/offer-4/members" : "/members";
        const vipEmail = !sacred && !fr && !en && tierCents !== null && "vip" in ebook && ebook.vip ? vipEmailForTier(tierCents, name, SITE_URL, membersPath) : null;
        const frBumps = fr ? prospererPaymentBumps(planIds) : [];
        const bumps = pt || sacred || fr || en ? [] : esPlan ? esPaymentBumps(planIds, p.metadata) : paymentOrderBumps(p);
        const es = esPlan ? esDelivery(esPlan, name, esPaymentBumps(planIds, p.metadata)) : null;
        const productTitle = en?.title ?? fr?.title ?? sacred?.title ?? es?.title ?? pt?.title ?? ebook.title;
        const bumpDeliveries: OrderBumpDelivery[] = bumps.map((b) => ({ title: b.title.replace(/^Yes! Add /, "").replace(/ — Only \$\d+$/, ""), description: b.copy, files: orderBumpFiles(b.id) }));
        const subject = en ? en.subject : fr ? fr.subject : sacred ? sacred.subject : es ? es.subject : pt ? pt.subject : vipEmail ? vipEmail.subject : "seals" in ebook && ebook.seals ? "Your Heavenly Shield is activated — The 7 Holy Seals 🛡️" : ebook.sanctuary ? "Welcome to your Daily Sanctuary ☀️" : "plan" in ebook && ebook.plan ? "Your 90-Day Activation Plan is ready 🙏" : `Your e-book is ready: ${ebook.title}`;
        const baseHtml = en ? en.html : fr ? fr.html : sacred ? sacred.html : es ? es.html : pt ? pt.html : vipEmail ? vipEmail.html : "seals" in ebook && ebook.seals ? sealsEmailHtml(name, url, membersPath) : ebook.sanctuary ? sanctuaryEmailHtml(name, membersPath) : deliveryEmailHtml(name, ebook.title, url, "plan" in ebook ? ebook.plan : undefined, membersPath);
        const isSacredUpsell = !pt && !esPlan && !sacredPlanId && !fr && !en && planIds.some(isSacredTestUpsellPlan);
        const frBumpHtml = frBumps.length
          ? `<h2 style="margin:32px 0 8px;padding-top:24px;border-top:2px solid #c9a24a;font-size:22px;color:#8a6a1f">Vos compléments</h2>${frBumps.map((b) => {
              const files = PROSPERER_BUMP_FILES[b.id] ?? [];
              const links = files.map((f) => `<p><a href="${new URL(f.url, SITE_URL).href}">${f.label}</a></p>`).join("");
              return `<p><strong>${b.name}</strong></p>${links}`;
            }).join("")}`
          : "";
        const rawHtmlContent = en
          ? baseHtml
          : fr
          ? `${baseHtml}${frBumpHtml}`
          : sacred || vipEmail || pt || es
            ? baseHtml
            : withOrderBumpsEmailHtml(baseHtml, bumpDeliveries);
        const htmlContent = isSacredUpsell ? rawHtmlContent.replaceAll(`${SITE_URL}/members`, `${SITE_URL}/sacred-test/members/`) : rawHtmlContent;
        // Renovações pagas do Sanctuary ($19/mês): o e-mail de boas-vindas já saiu no início do trial.
        const skipEmail = !sacred && Boolean(ebook.sanctuary) && !isTrialStart;
        const sendEmail = async () => {
          if (skipEmail || !email || !brevoKey) return;
          const sender = sacred ? SACRED_TEST_SENDER : { name: "Time to Prosperity", email: "jairhussain4@gmail.com" };
          const replyTo = sacred
            ? { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" }
            : { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" };
          const recipientName = sacred ? (sacred.cleanName || name || undefined) : (name || undefined);
          const bodyPayload: Record<string, unknown> = {
            sender,
            replyTo,
            to: [{ email, ...(recipientName ? { name: recipientName } : {}) }],
            subject,
            htmlContent,
            tags: [en ? "ebook-delivery" : fr ? PROSPERER_EMAIL_TAG : sacred ? SACRED_TEST_EMAIL_TAG : es ? ES_EMAIL_TAG : pt ? OFFER3_EMAIL_TAG : vipEmail ? "vip-blessing-delivery" : ebook.sanctuary ? "sanctuary-welcome" : "ebook-delivery"],
          };
          const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "Content-Type": "application/json", "api-key": brevoKey, "Idempotency-Key": p.id },
            body: JSON.stringify(bodyPayload),
          });
          if (!res.ok) { console.error(`Brevo failed [${res.status}]: ${await res.text()}`); throw new Error("Email failed"); }
          if (sacred) rememberSacredDelivered(p.id);
        };

        const { cents, currency } = amountOf(p);
        const created = p.created_at ? new Date(p.created_at) : new Date();
        const utmToken = process.env["UTMIFY_API_TOKEN"];
        const capiToken = process.env["META_CAPI_TOKEN"];
        const tracking = whopTracking(p.metadata, decodeTracking(ref, null));
        if (!hasTracking(tracking)) console.error("UNTRACKED_SALE", { paymentId: p.id, planId, site: "ttp" });
        if (!email) console.error("UTMify skipped: missing email", { paymentId: p.id });

        const bumpProducts: UtmifyProduct[] = (fr ? frBumps.map((b) => ({ id: `bump_${b.id}`, name: b.name, planId: b.planId, cents: b.euros * 100 })) : bumps.map((b) => ({
          id: `bump_${b.id}`,
          name: b.title.replace(/^Yes! Add /, "").replace(/ — Only \$\d+$/, ""),
          planId: b.planId,
          cents: b.price * 100,
        })));
        const bumpCentsTotal = bumpProducts.reduce((sum, b) => sum + b.cents, 0);
        const utmifyProducts: UtmifyProduct[] | undefined = bumpProducts.length
          ? [{ id: `seed_${tierCents}`, name: productTitle, planId: planId, cents: Math.max(0, cents - bumpCentsTotal) }, ...bumpProducts]
          : undefined;
        const allPlanIds = bumps.length || frBumps.length
          ? [...new Set([...collectPaymentPlanIds(p), ...bumps.map((b) => b.planId), ...frBumps.map((b) => b.planId)])]
          : undefined;

        const markCheckoutLeadPurchased = email
          ? withAuxTimeout("checkout_leads update", async () => {
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { error } = await supabaseAdmin.from("checkout_leads").update({ purchased_at: new Date().toISOString() }).eq("email", email.toLowerCase()).is("purchased_at", null);
              if (error) console.error("checkout_leads purchase mark failed", error);
            }, undefined)
          : undefined;

        // /prosperer and /prosper-en only: wait for Meta CAPI (8s + one retry). Other offers keep the 1.5s aux timeout below.
        if (frPlan || enPlan) {
          const enBumps = en ? prosperEnPaymentBumps(planIds) : [];
          const localizedBumps = fr ? frBumps : enBumps;
          const localizedPlanIds = [...new Set([...collectPaymentPlanIds(p), ...localizedBumps.map((b) => b.planId)])];
          const localizedNumItems = Math.max(1, localizedPlanIds.length);
          const localizedProductId = localizedUtmifyProductId(frPlan, enPlan, planIds) ?? `seed_${tierCents}`;
          const localizedBumpProducts: UtmifyProduct[] = fr
            ? bumpProducts
            : enBumps.map((b) => ({ id: `bump_${b.slug}`, name: b.name, planId: b.planId, cents: b.usd * 100 }));
          const localizedBumpCents = localizedBumpProducts.reduce((sum, b) => sum + b.cents, 0);
          const localizedUtmifyProducts: UtmifyProduct[] | undefined = localizedBumpProducts.length
            ? [{ id: localizedProductId, name: productTitle, planId: planId, cents: Math.max(0, cents - localizedBumpCents) }, ...localizedBumpProducts]
            : undefined;
          const [emailResult] = await Promise.allSettled([
            sendEmail(),
            markCheckoutLeadPurchased,
            utmToken && email && withAuxTimeout("UTMify", () => sendUtmifyOrder({
              token: utmToken, orderId: p.id, createdAt: fmt(created), email, name,
              productId: localizedProductId, productName: productTitle, cents, currency, trackingParameters: tracking,
              ...(localizedUtmifyProducts ? { products: localizedUtmifyProducts } : {}),
            }), undefined),
            capiToken && sendCapiPurchaseReliable({
              token: capiToken, paymentId: p.id, eventName: isTrialStart ? "StartTrial" : "Purchase",
              eventTime: eventTimeFrom(p.created_at), email, name, metadata: p.metadata, cents, currency, planId,
              memberId: p.member_id ?? p.user?.id ?? null,
              billingCountry: p.billing_address?.country ?? null, billingCity: p.billing_address?.city ?? null,
              planIds: localizedPlanIds, numItems: localizedNumItems,
            }),
          ]);
          if (emailResult.status === "rejected") return new Response("Email failed", { status: 502 });
          return new Response("sent", { status: 200 });
        }

        const [emailResult] = await Promise.allSettled([
          sendEmail(),
          markCheckoutLeadPurchased,
          utmToken && email && withAuxTimeout("UTMify", () => sendUtmifyOrder({
            token: utmToken, orderId: p.id, createdAt: fmt(created), email, name,
            productId: `seed_${tierCents}`, productName: productTitle, cents, currency, trackingParameters: tracking,
            ...(utmifyProducts ? { products: utmifyProducts } : {}),
          }), undefined),
          capiToken && withAuxTimeout("Meta CAPI", () => sendCapiPurchase({
            token: capiToken, paymentId: p.id, eventName: isTrialStart ? "StartTrial" : "Purchase",
            eventTime: eventTimeFrom(p.created_at), email, name, metadata: p.metadata, cents, currency, planId,
            memberId: p.member_id ?? p.user?.id ?? null,
            billingCountry: p.billing_address?.country ?? null, billingCity: p.billing_address?.city ?? null,
            ...(allPlanIds ? { planIds: allPlanIds, numItems: 1 + bumps.length } : {}),
          }), ""),
        ]);
        // Preserve delivery retries, but only after both tracking destinations have settled.
        if (emailResult.status === "rejected") return new Response("Email failed", { status: 502 });
        return new Response("sent", { status: 200 });
      },
    },
  },
});
