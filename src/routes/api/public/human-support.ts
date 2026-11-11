import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/** Public: a visitor asks for human support. Stores the ticket and alerts the owner. */
const bodySchema = z.object({
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(1).max(2000),
  transcript: z.string().max(20000).optional(),
});

export const Route = createFileRoute("/api/public/human-support")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = bodySchema.safeParse(await request.json());
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        const { email, message, transcript } = parsed.data;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("support_tickets")
          .insert({ email, message, transcript: transcript ?? null })
          .select("id")
          .single();
        if (error) {
          console.error("ticket insert failed", error);
          return Response.json({ error: "save_failed" }, { status: 500 });
        }

        try {
          const { sendBrevoEmail, ADMIN_NOTIFY_EMAIL, escapeHtml } = await import("@/lib/brevo.server");
          await sendBrevoEmail({
            to: ADMIN_NOTIFY_EMAIL,
            replyTo: email,
            subject: `Novo pedido de suporte humano — ${email}`,
            html: `<div style="font-family:system-ui,sans-serif;max-width:560px">
<h2 style="color:#b8892e">Novo pedido de suporte humano</h2>
<p><b>Cliente:</b> ${escapeHtml(email)}</p>
<p><b>Mensagem:</b></p><blockquote style="border-left:3px solid #d4a64a;padding-left:12px;white-space:pre-wrap">${escapeHtml(message)}</blockquote>
<p><a href="https://timetoprosperity.com/admin" style="display:inline-block;background:#d4a64a;color:#1b1b1b;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700">Abrir painel e responder</a></p>
<p style="color:#888;font-size:12px">Ticket ${data.id}</p></div>`,
          });
        } catch (err) {
          // Ticket is saved; notification failure must not block the visitor.
          console.error("admin notify failed", err);
        }
        return Response.json({ ok: true, id: data.id });
      },
    },
  },
});
