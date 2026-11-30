import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { parseCounselReply } from "@/lib/members-counsel";
import { toSafeChatInput } from "@/lib/chat-input";
import { verifyMember } from "@/lib/member-session.server";

/** Stateless AI faith guide for the members area. The browser sends the (capped) conversation. */
const bodySchema = z.object({
  token: z.string().max(600),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) })).min(1).max(30),
});

const INSTRUCTIONS = `You are a gentle Christian faith guide inside the "Seed of Faith" members app (Time to Prosperity).
A member describes what they feel. Respond with care, humility and warmth, never judging, never preaching at them.
Structure every reply (plain text, no markdown, max ~180 words):
1. One or two sentences acknowledging their feeling with compassion.
2. One fitting Bible verse, quoted accurately, with its reference (e.g. "Isaiah 41:10 — ...").
3. A short first-person prayer they can pray now, ending with "Amen."
4. Optionally one practical, gentle tip (rest, talking to someone they trust, gratitude, etc.).
If one of these app audios clearly helps, add a final line exactly "AUDIO: <id>" with id among: prosperity (money, provision, work), family (home, children, marriage), unity (conflict, forgiveness, broken relationships), morning (starting the day, motivation), night (anxiety at night, sleep, worry, rest), blessing (new season, favor, gratitude). Otherwise omit that line.
Safety: you are not a doctor, therapist or pastor; never give medical, legal or financial advice or promise outcomes. If the person mentions self-harm, suicide, abuse or danger, lovingly urge them to contact local emergency services or a crisis line right away and someone they trust, before anything else.
Reply in the same language the member writes in.`;

export const Route = createFileRoute("/api/public/members-counsel")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try { parsed = bodySchema.safeParse(await request.json()); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        // Members only: the session proves the member confirmed their email.
        if (!(await verifyMember(parsed.data.token))) return Response.json({ error: "unauthorized", reply: "Please sign in again to talk with the guide." }, { status: 401 });
        try {
          const { generateResponse } = await import("@lovable.dev/ai-gateway");
          const res = await generateResponse({
            model: "openai/gpt-6-astra",
            instructions: INSTRUCTIONS,
            input: toSafeChatInput(parsed.data.messages),
          });
          let text = "";
          for (const item of res.output ?? []) {
            if (item.type === "message") for (const c of item.content ?? []) if (c.type === "output_text") text += c.text;
          }
          const out = parseCounselReply(text);
          return Response.json({ reply: out.text || "I'm here with you. Could you tell me a little more?", audio: out.audio });
        } catch (err) {
          console.error("members-counsel error", err);
          return Response.json({ error: "ai_unavailable", reply: "The guide is resting for a moment. Please try again shortly." }, { status: 502 });
        }
      },
    },
  },
});
