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
});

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
        return new Response("sent", { status: 200 });
      },
    },
  },
});
