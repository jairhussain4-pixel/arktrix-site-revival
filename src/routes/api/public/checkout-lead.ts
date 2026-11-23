import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Public: captures the visitor's email right before the Whop checkout,
 * so abandoned checkouts can be recovered. Saves the contact in the Brevo
 * "Checkout Leads" list. Never blocks the purchase: the page always proceeds.
 */
const BREVO_LIST_ID = 5;
const bodySchema = z.object({
  email: z.string().trim().email().max(255),
  amount: z.enum(["27", "47", "77", "100"]),
  name: z.string().trim().max(100).optional(),
});

export const Route = createFileRoute("/api/public/checkout-lead")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try { parsed = bodySchema.safeParse(await request.json()); }
        catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        const lk = process.env["LOVABLE_API_KEY"], bk = process.env["BREVO_API_KEY"];
        if (!lk || !bk) return Response.json({ error: "not_configured" }, { status: 500 });
        const { email, amount, name } = parsed.data;
        const r = await fetch("https://connector-gateway.lovable.dev/brevo/v3/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": bk },
          body: JSON.stringify({
            email: email.toLowerCase(),
            listIds: [BREVO_LIST_ID],
            updateEnabled: true,
            attributes: { ...(name ? { NOME: name } : {}), OFFER: `$${amount}` },
          }),
        });
        if (!r.ok) {
          const body = await r.text();
          console.error(`Brevo lead failed [${r.status}]: ${body}`);
          return Response.json({ error: "brevo_failed", status: r.status }, { status: 502 });
        }
        return Response.json({ status: "ok" });
      },
    },
  },
});
