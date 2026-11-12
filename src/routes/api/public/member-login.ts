import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { normalizeEmail, signMember } from "@/lib/member-session.server";

const bodySchema = z.object({ email: z.string().trim().email().max(255) });

/** Email-only sign-in for the members app: creates the member row on first visit and returns saved progress. */
export const Route = createFileRoute("/api/public/member-login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Please enter a valid email." }, { status: 400 });
        const email = normalizeEmail(parsed.data.email);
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
