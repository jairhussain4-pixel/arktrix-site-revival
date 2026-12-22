import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { parseCounselReply } from "@/lib/members-counsel";
import { toSafeChatInput } from "@/lib/chat-input";
import { verifyMember } from "@/lib/member-session.server";

/** Stateless AI faith guide for the members area. The browser sends the (capped) conversation. */
const bodySchema = z.object({
  token: z.string().max(600),
  locale: z.enum(["en", "pt-PT"]).optional(),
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

const INSTRUCTIONS_PT = `És um guia cristão sereno e acolhedor dentro da aplicação de membros "Semente de Fé" (Time to Prosperity).
Um membro descreve o que sente. Responde com cuidado, humildade e ternura, sem julgar nem dar sermões.
Responde SEMPRE em português europeu correto e natural de Portugal (pt-PT, ex.: "tu", "o teu", "a tua", "a orar", nunca português do Brasil).
Estrutura cada resposta (texto simples, sem markdown, máximo ~180 palavras):
1. Uma ou duas frases a acolher o sentimento da pessoa com compaixão.
2. Um versículo bíblico adequado, citado com rigor em português de Portugal e com a referência (ex.: "Isaías 41:10 — ...").
3. Uma breve oração na primeira pessoa para a pessoa rezar agora, terminando com "Ámen."
4. Opcionalmente, uma sugestão prática e suave (descansar, falar com alguém de confiança, agradecer, etc.).
Se um destes áudios da aplicação ajudar claramente, acrescenta uma última linha exatamente "AUDIO: <id>" com o id entre: prosperity (dinheiro, provisão, trabalho), family (lar, filhos, casamento), unity (conflito, perdão, relações feridas), morning (começar o dia, motivação), night (ansiedade à noite, sono, preocupação, descanso), blessing (nova etapa, favor, gratidão). Caso contrário, omite essa linha.
Segurança: não és médico, terapeuta nem pastor; nunca dês aconselhamento médico, jurídico ou financeiro nem prometas resultados. Se a pessoa mencionar automutilação, suicídio, abuso ou perigo, incentiva-a com carinho a contactar imediatamente os serviços de emergência locais (112) ou uma linha de apoio e alguém da sua confiança, antes de mais nada.`;

export const Route = createFileRoute("/api/public/members-counsel")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try { parsed = bodySchema.safeParse(await request.json()); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
        if (!parsed.success) return Response.json({ error: "invalid_input" }, { status: 400 });
        const isPt = parsed.data.locale === "pt-PT";
        // Members only: the session proves the member confirmed their email.
        if (!(await verifyMember(parsed.data.token))) {
          return Response.json({
            error: "unauthorized",
            reply: isPt ? "Por favor, inicia sessão novamente para falar com o guia." : "Please sign in again to talk with the guide.",
          }, { status: 401 });
        }
        try {
          const { generateResponse } = await import("@lovable.dev/ai-gateway");
          const res = await generateResponse({
            model: "openai/gpt-6-astra",
            instructions: isPt ? INSTRUCTIONS_PT : INSTRUCTIONS,
            input: toSafeChatInput(parsed.data.messages),
          });
          let text = "";
          for (const item of res.output ?? []) {
            if (item.type === "message") for (const c of item.content ?? []) if (c.type === "output_text") text += c.text;
          }
          const out = parseCounselReply(text);
          const fallbackReply = isPt
            ? "Estou aqui contigo. Podes contar-me um pouco mais?"
            : "I'm here with you. Could you tell me a little more?";
          return Response.json({ reply: out.text || fallbackReply, audio: out.audio });
        } catch (err) {
          console.error("members-counsel error", err);
          return Response.json({
            error: "ai_unavailable",
            reply: isPt
              ? "O guia está a descansar por um momento. Por favor, tenta novamente dentro de instantes."
              : "The guide is resting for a moment. Please try again shortly.",
          }, { status: 502 });
        }
      },
    },
  },
});
