import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { toSafeChatInput } from "@/lib/chat-input";

/**
 * Public AI support chat for the offer page.
 * Stateless: the browser sends the conversation (capped) on every call.
 */
const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(30),
});

const INSTRUCTIONS = `You are the friendly customer support assistant for Time to Prosperity (timetoprosperity.com), operated by JARIK.CO, Lisbon, Portugal.
The offer is the "Seed of Faith": a spiritual offering where visitors choose one of four amounts ($27, $47, $77 or $100), paid securely by card through Stripe.
Help with: how the offer works, payment questions, access after purchase, refunds (see the Refund Policy page at /refund), privacy (/privacy), terms (/terms).
For anything you cannot solve (order problems, refund requests, missing access), ask the person to email support@timetoprosperity.com with their purchase email.
Rules: reply in the same language the user writes in; be warm, short (max ~120 words) and clear; never invent order details, prices or guarantees not listed here; never ask for card numbers or passwords. Write plain text only: no markdown, no asterisks, no links syntax.`;

export const Route = createFileRoute("/api/public/support-chat")({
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

        try {
          const { generateResponse } = await import("@lovable.dev/ai-gateway");
          const res = await generateResponse({
            model: "openai/gpt-6-astra",
            instructions: INSTRUCTIONS,
            input: toSafeChatInput(parsed.data.messages),
          });
          let text = "";
          for (const item of res.output ?? []) {
            if (item.type === "message") {
              for (const c of item.content ?? []) if (c.type === "output_text") text += c.text;
            }
          }
          return Response.json({ reply: text.replace(/\*\*?|__/g, "").trim() || "Sorry, please try again." });
        } catch (err) {
          console.error("support-chat error", err);
          return Response.json(
            { error: "ai_unavailable", reply: "Our assistant is unavailable right now. Please email support@timetoprosperity.com." },
            { status: 502 },
          );
        }
      },
    },
  },
});
