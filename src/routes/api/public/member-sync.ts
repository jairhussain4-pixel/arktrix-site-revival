import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { verifyMember } from "@/lib/member-session.server";
import { MEMBER_FR_SYNC_KEYS, MEMBER_O4_SYNC_KEYS, MEMBER_PT_SYNC_KEYS, MEMBER_SYNC_KEYS } from "@/lib/member-sync-keys";

const bodySchema = z.object({
  token: z.string().max(600),
  data: z.record(z.string(), z.unknown()),
});

const ALLOWED_SYNC_KEYS = [...MEMBER_SYNC_KEYS, ...MEMBER_PT_SYNC_KEYS, ...MEMBER_O4_SYNC_KEYS, ...MEMBER_FR_SYNC_KEYS] as const;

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
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: existing } = await supabaseAdmin.from("member_progress").select("data").eq("email", email).maybeSingle();
        const prev = existing?.data && typeof existing.data === "object" && !Array.isArray(existing.data)
          ? (existing.data as Record<string, unknown>)
          : {};
        const data: Record<string, unknown> = {};
        for (const k of ALLOWED_SYNC_KEYS) {
          if (k in parsed.data.data) data[k] = parsed.data.data[k];
          else if (k in prev) data[k] = prev[k];
        }
        const { error } = await supabaseAdmin.from("member_progress")
          .upsert({ email, data: data as never, updated_at: new Date().toISOString() });
        if (error) { console.error("member-sync", error); return Response.json({ error: "Try again." }, { status: 500 }); }
        return Response.json({ ok: true });
      },
    },
  },
});
