import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dueStep, abandonEmail } from "@/lib/abandon-recovery";
import { SITE_URL } from "@/lib/stripe-delivery";

/** Agendado de hora a hora: envia o próximo e-mail (1h/12h/24h) a quem deixou o e-mail e não comprou. */
export const Route = createFileRoute("/api/public/jobs/abandon-recovery")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const lk = process.env["LOVABLE_API_KEY"], bk = process.env["BREVO_API_KEY"];
        if (!lk || !bk) return Response.json({ error: "not_configured" }, { status: 500 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const since = new Date(Date.now() - 3 * 24 * 3600_000).toISOString();
        const { data: leads, error } = await supabaseAdmin.from("checkout_leads")
          .select("id,email,name,amount,step_sent,created_at,purchased_at")
          .is("purchased_at", null).lt("step_sent", 3).gte("created_at", since).limit(200);
        if (error) return Response.json({ error: error.message }, { status: 500 });
        let sent = 0;
        for (const l of leads ?? []) {
          const step = dueStep(l);
          if (!step) continue;
          // Já comprou noutro lead com o mesmo e-mail? Pára.
          const { count } = await supabaseAdmin.from("checkout_leads").select("id", { count: "exact", head: true }).eq("email", l.email).not("purchased_at", "is", null);
          if (count) { await supabaseAdmin.from("checkout_leads").update({ step_sent: 3 }).eq("id", l.id); continue; }
          const url = `${SITE_URL}/checkout/${l.amount}?utm_source=recovery&utm_medium=email&utm_campaign=abandon_${step}`;
          const { subject, html } = abandonEmail(step, l.name, url);
          const r = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": bk, "Idempotency-Key": `abandon_${l.id}_${step}` },
            body: JSON.stringify({
              sender: { name: "Time to Prosperity", email: "support@timetoprosperity.com" },
              replyTo: { email: "support@timetoprosperity.com", name: "Time to Prosperity Support" },
              to: [{ email: l.email, ...(l.name ? { name: l.name } : {}) }],
              subject, htmlContent: html, tags: [`abandon-recovery-${step}`],
            }),
          });
          if (!r.ok) { console.error(`Brevo abandon failed [${r.status}]: ${await r.text()}`); continue; }
          await supabaseAdmin.from("checkout_leads").update({ step_sent: step, updated_at: new Date().toISOString() }).eq("id", l.id);
          sent++;
        }
        return Response.json({ success: true, sent });
      },
    },
  },
});
