import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { verifyMember } from "@/lib/member-session.server";
import { MEMBER_SYNC_KEYS } from "@/lib/member-sync-keys";

const bodySchema = z.object({
  token: z.string().max(600),
  data: z.record(z.string(), z.unknown()),
});

/** Saves the member's progress (streak, prosperity, guide chat, favourites). */
export const Route = createFileRoute("/api/public/member-sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 300_000) return Response.json({ error: "Too large" }, { status: 413 });
        let json: unknown = null;
        try { json = JSON.parse(raw); } catch { /* invalid */ }
        const parsed = bodySchema.safeParse(json);
        if (!parsed.success) return Response.json({ error: "Invalid" }, { status: 400 });
        const email = await verifyMember(parsed.data.token);
        if (!email) return Response.json({ error: "Unauthorized" }, { status: 401 });
        const data: Record<string, unknown> = {};
        for (const k of MEMBER_SYNC_KEYS) if (k in parsed.data.data) data[k] = parsed.data.data[k];
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("member_progress")
          .upsert({ email, data: data as never, updated_at: new Date().toISOString() });
        if (error) { console.error("member-sync", error); return Response.json({ error: "Try again." }, { status: 500 }); }
        return Response.json({ ok: true });
      },
    },
  },
});
