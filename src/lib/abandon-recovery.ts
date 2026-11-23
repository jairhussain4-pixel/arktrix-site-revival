/**
 * Recuperação de checkout abandonado: sequência 1h / 12h / 24h após o lead.
 * Funções puras — a rota agendada decide o envio.
 */
export const STEP_DELAYS_H = [1, 12, 24] as const;

/** Próximo passo a enviar (1..3) ou null se nada está devido. */
export function dueStep(lead: { step_sent: number; created_at: string; purchased_at: string | null }, now = Date.now()): number | null {
  if (lead.purchased_at || lead.step_sent >= STEP_DELAYS_H.length) return null;
  const delay = STEP_DELAYS_H[lead.step_sent];
  if (delay === undefined) return null;
  const age = now - Date.parse(lead.created_at);
  return age >= delay * 3600_000 ? lead.step_sent + 1 : null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const COPY: Record<number, { subject: string; body: string; cta: string }> = {
  1: { subject: "Your devotional is still waiting for you 🙏", body: "You were just one step away from receiving your Seed of Faith devotional. We saved your place — it only takes a minute to complete.", cta: "Complete My Order" },
  2: { subject: "A word of faith for you today", body: "\"Faith is the substance of things hoped for.\" (Hebrews 11:1). Many readers tell us this devotional arrived exactly when they needed it. Your copy is still reserved.", cta: "Receive My Devotional" },
  3: { subject: "Last reminder: your reserved copy", body: "This is our final reminder. After today your reserved copy will be released. If you feel called, you can still receive it now.", cta: "Claim It Now" },
};

export function abandonEmail(step: number, name: string | null, url: string): { subject: string; html: string } {
  const c = COPY[step] ?? COPY[1]!;
  const first = name?.trim().split(/\s+/)[0];
  return { subject: c.subject, html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="font-family:Georgia,serif;line-height:1.6;color:#2d2a24;max-width:600px;margin:0 auto;padding:20px;">
<div style="background:#fdfbf7;border:1px solid #d4af37;padding:25px;border-radius:8px;">
<h2 style="color:#8b6b23;margin-top:0;">Dear ${first ? esc(first) : "Friend"},</h2>
<p>${esc(c.body)}</p>
<div style="text-align:center;margin:30px 0;"><a href="${esc(url)}" style="background:#b8912a;color:#ffffff;text-decoration:none;padding:14px 28px;font-weight:bold;border-radius:6px;display:inline-block;">${esc(c.cta)} &rarr;</a></div>
<p>If you have any question, simply reply to this email.</p>
<p style="font-size:13px;color:#777;">With faith and gratitude,<br><strong>Time to Prosperity</strong></p>
</div></body></html>` };
}
