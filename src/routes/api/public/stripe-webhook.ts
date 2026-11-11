import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SITE_URL, deliveryEmailHtml, ebookForAmount, verifyStripeSignature } from "@/lib/stripe-delivery";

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
});

const UTMIFY_WEBHOOK = "https://api.utmify.com.br/webhooks/stripe-sale?id=6af3d2fc73ab2f99c62ab753";
const PIXEL_ID = "1606784743715714";

async function sha256(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v.trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendMetaPurchase(p: { sessionId: string; email: string; name: string | null; value: number; currency: string }) {
  const token = process.env["META_CAPI_TOKEN"];
  if (!token) return;
  const [first, ...rest] = (p.name ?? "").trim().split(/\s+/);
  const user_data: Record<string, string[]> = { em: [await sha256(p.email)] };
  if (first) user_data.fn = [await sha256(first)];
  if (rest.length) user_data.ln = [await sha256(rest.join(" "))];
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [{
          event_name: "Purchase",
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
        // Repasse de TODOS os eventos assinados para a UTMify (atribuição de campanha).
        const forwardUtmify = fetch(UTMIFY_WEBHOOK, {
          method: "POST",
          headers: { "Content-Type": "application/json", "stripe-signature": request.headers.get("stripe-signature") ?? "" },
          body: raw,
        })
          .then(async (r) => { if (!r.ok) console.error("UTMify forward failed", r.status, await r.text()); })
          .catch((e) => console.error("UTMify forward error", e));

        if (event.type !== "checkout.session.completed") {
          await forwardUtmify;
          return new Response("ignored", { status: 200 });
        }
        if (false) return new Response("ignored", { status: 200 });

        const parsed = sessionSchema.safeParse(event.data?.object);
        if (!parsed.success) return new Response("ignored", { status: 200 });
        const s = parsed.data;
        if (s.payment_status && s.payment_status !== "paid") return new Response("not paid", { status: 200 });

        const email = s.customer_details?.email ?? s.customer_email;
        const ebook = ebookForAmount(s.amount_total);
        if (!email || !ebook) {
          console.error("Cannot deliver", { session: s.id, amount: s.amount_total, hasEmail: !!email });
          return new Response("ignored", { status: 200 });
        }

        const lovableKey = process.env["LOVABLE_API_KEY"];
        const brevoKey = process.env["BREVO_API_KEY"];
        if (!lovableKey || !brevoKey) return new Response("Email not configured", { status: 500 });

        const url = SITE_URL + ebook.file;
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
            subject: `Your e-book is ready: ${ebook.title}`,
            htmlContent: deliveryEmailHtml(s.customer_details?.name ?? null, ebook.title, url),
            tags: ["ebook-delivery"],
          }),
        });
        if (!res.ok) {
          const body = await res.text();
          console.error(`Brevo failed [${res.status}]: ${body}`);
          return new Response("Email failed", { status: 502 }); // Stripe retries
        }
        // Meta CAPI Purchase: event_id = id da sessão Stripe → sem duplicados em reenvios.
        await Promise.allSettled([
          forwardUtmify,
          sendMetaPurchase({
            sessionId: s.id,
            email,
            name: s.customer_details?.name ?? null,
            value: (s.amount_total ?? 0) / 100,
            currency: (s.currency ?? "usd").toUpperCase(),
          }),
        ]);
        return new Response("sent", { status: 200 });
      },
    },
  },
});
