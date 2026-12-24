import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { saveSacredTestLead } from "@/lib/sacred-test-lead-store";

const bodySchema = z.object({
  email: z.string().trim().email().max(255),
  name: z.string().trim().min(1).max(120).optional(),
  first_name: z.string().trim().min(1).max(120).optional(),
});

/**
 * Isolated public endpoint for The Sacred Test (/sacred-test & /sacred-test/seed).
 * Saves the buyer's latest quiz first_name keyed by lowercase email so the Whop
 * delivery webhook can personalize their Script PDF even when Whop does not forward
 * query string parameters on fixed checkout links.
 */
export const Route = createFileRoute("/api/public/sacred-test-lead")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        const parsed = bodySchema.safeParse(json);
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });

        const rawName = parsed.data.name ?? parsed.data.first_name ?? "";
        const result = await saveSacredTestLead(parsed.data.email, rawName);
        if (!result.ok) return Response.json({ error: "invalid_name" }, { status: 400 });
        return Response.json({ status: "ok" }, { status: 200 });
      },
    },
  },
});
