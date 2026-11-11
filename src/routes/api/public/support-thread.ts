import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Public live-chat thread for a human-support ticket.
 * The ticket UUID (returned only to the visitor who created it) acts as the access key.
 * Customer messages are stored as replies prefixed with CLIENT_PREFIX.
 */
const CLIENT_PREFIX = "[C] ";
const idSchema = z.string().uuid();
const postSchema = z.object({ id: idSchema, body: z.string().trim().min(1).max(2000) });

export const Route = createFileRoute("/api/public/support-thread")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = idSchema.safeParse(new URL(request.url).searchParams.get("id"));
        if (!id.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("support_replies")
          .select("id,body,created_at")
          .eq("ticket_id", id.data)
          .order("created_at", { ascending: true })
          .limit(200);
        if (error) return Response.json({ error: "load_failed" }, { status: 500 });
        const replies = (data ?? []).map((r) => {
          const fromClient = r.body.startsWith(CLIENT_PREFIX);
          return {
            id: r.id,
            from: fromClient ? "client" : "admin",
            body: fromClient ? r.body.slice(CLIENT_PREFIX.length) : r.body,
            created_at: r.created_at,
          };
        });
        return Response.json({ replies }, { headers: { "Cache-Control": "no-store" } });
      },
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = postSchema.safeParse(await request.json());
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        const { id, body } = parsed.data;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: t } = await supabaseAdmin.from("support_tickets").select("id,email").eq("id", id).maybeSingle();
        if (!t) return Response.json({ error: "not_found" }, { status: 404 });
        const { data: row, error } = await supabaseAdmin
          .from("support_replies")
          .insert({ ticket_id: id, body: CLIENT_PREFIX + body })
          .select("id")
          .single();
        if (error || !row) return Response.json({ error: "save_failed" }, { status: 500 });
        await supabaseAdmin.from("support_tickets").update({ status: "open", updated_at: new Date().toISOString() }).eq("id", id);
        try {
          const { sendBrevoEmail, ADMIN_NOTIFY_EMAIL, escapeHtml } = await import("@/lib/brevo.server");
          await sendBrevoEmail({
            to: ADMIN_NOTIFY_EMAIL,
            replyTo: t.email,
            subject: `Nova mensagem no chat — ${t.email}`,
            html: `<p><b>${escapeHtml(t.email)}</b> escreveu:</p><blockquote style="white-space:pre-wrap">${escapeHtml(body)}</blockquote><p><a href="https://timetoprosperity.com/admin">Abrir painel</a></p>`,
          });
        } catch (err) {
          console.error("admin notify failed", err);
        }
        return Response.json({ ok: true, id: row.id });
      },
    },
  },
});
