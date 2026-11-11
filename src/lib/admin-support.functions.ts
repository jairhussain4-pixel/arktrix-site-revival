import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Constant-time-ish comparison of the admin password (server only). */
function checkPassword(pw: string): void {
  const expected = process.env["ADMIN_PASSWORD"];
  if (!expected) throw new Error("Admin not configured");
  let diff = pw.length ^ expected.length;
  for (let i = 0; i < Math.max(pw.length, expected.length); i++) {
    diff |= (pw.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  }
  if (diff !== 0) throw new Error("Unauthorized");
}

export interface TicketDTO {
  id: string;
  email: string;
  message: string;
  transcript: string | null;
  status: "open" | "answered" | "closed";
  created_at: string;
  replies: { id: string; body: string; created_at: string }[];
}

export const listTickets = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<TicketDTO[]> => {
    checkPassword(data.password);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("support_tickets")
      .select("id,email,message,transcript,status,created_at,support_replies(id,body,created_at)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r) => ({
      id: r.id,
      email: r.email,
      message: r.message,
      transcript: r.transcript,
      status: r.status as TicketDTO["status"],
      created_at: r.created_at,
      replies: [...(r.support_replies ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    }));
  });

export const replyTicket = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ password: z.string().min(1).max(200), id: z.string().uuid(), body: z.string().trim().min(1).max(5000) }).parse(d),
  )
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: t, error } = await supabaseAdmin.from("support_tickets").select("email,message").eq("id", data.id).single();
    if (error || !t) throw new Error("Ticket not found");
    const { sendBrevoEmail, escapeHtml } = await import("@/lib/brevo.server");
    await sendBrevoEmail({
      to: t.email,
      subject: "Re: your support request — Time to Prosperity",
      html: `<div style="font-family:Georgia,serif;max-width:560px;color:#222">
<p style="white-space:pre-wrap">${escapeHtml(data.body)}</p>
<hr style="border:0;border-top:1px solid #ddd"><p style="color:#888;font-size:13px">Your message:<br><span style="white-space:pre-wrap">${escapeHtml(t.message)}</span></p>
<p style="color:#888;font-size:12px">Time to Prosperity · JARIK.CO · support@timetoprosperity.com</p></div>`,
    });
    await supabaseAdmin.from("support_replies").insert({ ticket_id: data.id, body: data.body });
    // Keep the conversation open so it stays in the admin inbox (live chat).
    await supabaseAdmin.from("support_tickets").update({ updated_at: new Date().toISOString() }).eq("id", data.id);
    return { ok: true };
  });

export const setTicketStatus = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ password: z.string().min(1).max(200), id: z.string().uuid(), status: z.enum(["open", "answered", "closed"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("support_tickets").update({ status: data.status, updated_at: new Date().toISOString() }).eq("id", data.id);
    return { ok: true };
  });
