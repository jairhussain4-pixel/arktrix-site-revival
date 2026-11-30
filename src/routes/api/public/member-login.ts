import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { generateLoginCode, normalizeEmail, signLoginChallenge, signMember, verifyLoginChallenge } from "@/lib/member-session.server";

const requestSchema = z.object({ email: z.string().trim().email().max(255) });
const verifySchema = requestSchema.extend({
  code: z.string().trim().regex(/^\d{6}$/),
  challenge: z.string().max(200),
});

/**
 * Two-step member sign-in. Step 1 ({email}) emails a 6-digit code and returns a signed challenge.
 * Step 2 ({email, code, challenge}) proves control of the email, then returns the session and saved progress.
 */
export const Route = createFileRoute("/api/public/member-login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body: unknown = await request.json().catch(() => null);
        const verify = verifySchema.safeParse(body);
        if (verify.success) {
          const email = normalizeEmail(verify.data.email);
          if (!(await verifyLoginChallenge(email, verify.data.code, verify.data.challenge))) {
            return Response.json({ error: "That code is wrong or expired. Please request a new one." }, { status: 401 });
          }
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: row, error } = await supabaseAdmin.from("member_progress").select("data").eq("email", email).maybeSingle();
          if (error) { console.error("member-login select", error); return Response.json({ error: "Try again." }, { status: 500 }); }
          if (!row) {
            const ins = await supabaseAdmin.from("member_progress").insert({ email });
            if (ins.error && ins.error.code !== "23505") { console.error("member-login insert", ins.error); return Response.json({ error: "Try again." }, { status: 500 }); }
          }
          return Response.json({ email, token: await signMember(email), data: row?.data ?? {} });
        }
        const req = requestSchema.safeParse(body);
        if (!req.success) return Response.json({ error: "Please enter a valid email." }, { status: 400 });
        const email = normalizeEmail(req.data.email);
        const code = generateLoginCode();
        try {
          const { sendBrevoEmail } = await import("@/lib/brevo.server");
          await sendBrevoEmail({
            to: email,
            subject: `Your Sanctuary code: ${code}`,
            html: `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;border:1px solid #d4af37;border-radius:12px;"><p>Dear friend,</p><p>Your code to enter the Seed of Faith Sanctuary is:</p><p style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#8b6b23;text-align:center;">${code}</p><p>It expires in 15 minutes. If you didn't ask for it, you can ignore this email.</p><p>With love and prayers,<br>Time to Prosperity</p></div>`,
          });
        } catch (err) {
          console.error("member-login code email", err);
          return Response.json({ error: "We couldn't send your code. Please try again." }, { status: 502 });
        }
        return Response.json({ step: "code", challenge: await signLoginChallenge(email, code) });
      },
    },
  },
});
