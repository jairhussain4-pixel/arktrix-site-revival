import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { normalizeEmail, signMember } from "@/lib/member-session.server";

const requestSchema = z.object({ email: z.string().trim().email().max(255) });

/** Email-only member sign-in (owner's choice): returns the session and saved progress for that email. */
export const Route = createFileRoute("/api/public/member-login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const req = requestSchema.safeParse(await request.json().catch(() => null));
        if (!req.success) return Response.json({ error: "Please enter a valid email." }, { status: 400 });
        const email = normalizeEmail(req.data.email);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row, error } = await supabaseAdmin.from("member_progress").select("data").eq("email", email).maybeSingle();
        if (error) { console.error("member-login select", error); return Response.json({ error: "Try again." }, { status: 500 }); }
        if (!row) {
          const ins = await supabaseAdmin.from("member_progress").insert({ email });
          if (ins.error && ins.error.code !== "23505") { console.error("member-login insert", ins.error); return Response.json({ error: "Try again." }, { status: 500 }); }
        }
        return Response.json({ email, token: await signMember(email), data: row?.data ?? {} });
      },
    },
  },
});
