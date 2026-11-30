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
        // Guarda para a sequência automática de recuperação (1h/12h/24h). Falha não bloqueia.
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.from("checkout_leads").insert({ email: email.toLowerCase(), amount, name: name ?? null });
          if (error) console.error("checkout_leads insert failed", error.message);
        } catch (e) { console.error("checkout_leads insert error", e); }
        const r = await fetch("https://connector-gateway.lovable.dev/brevo/v3/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": bk },
          body: JSON.stringify({
            email: email.toLowerCase(),
            listIds: [BREVO_LIST_ID],
            // Never overwrite an existing contact from this public form.
            updateEnabled: false,
            attributes: { ...(name ? { NOME: name } : {}), OFFER: `$${amount}` },
          }),
        });
        if (!r.ok) {
          const body = await r.text();
          // Contact already exists: leave it untouched.
          if (r.status === 400 && body.includes("duplicate_parameter")) return Response.json({ status: "ok" });
          console.error(`Brevo lead failed [${r.status}]: ${body}`);
          return Response.json({ error: "brevo_failed", status: r.status }, { status: 502 });
        }
        return Response.json({ status: "ok" });
      },
    },
  },
});
