/**
 * Resgate de pagamentos recusados (Whop payment.failed).
 * Funções puras: o webhook decide se envia e com que link/texto.
 */
export const RECOVERY_PRODUCTS: Record<number, { title: string; slug: string; price: string }> = {
  2700: { title: "Seed of Faith — 50 Prayers & Bible Verses", slug: "27", price: "$27" },
  4700: { title: "100 Prayers & Bible Verses", slug: "47", price: "$47" },
  7700: { title: "150 Prayers & Bible Verses", slug: "77", price: "$77" },
  10000: { title: "200 Prayers & Bible Verses", slug: "100", price: "$100" },
  9700: { title: "The 90-Day Sacred Activation Plan", slug: "97", price: "$97" },
  14700: { title: "The 90-Day Sacred Activation Plan (50% off)", slug: "147", price: "$47" },
  34700: { title: "The 7 Holy Seals", slug: "seals", price: "$47" },
};

/** Produto a resgatar pelo tier (em cêntimos). Sanctuary (trial) e planos desconhecidos → null. */
export function recoveryProduct(tierCents: number | null) {
  return tierCents === null ? null : RECOVERY_PRODUCTS[tierCents] ?? null;
}

export function recoveryUrl(site: string, slug: string): string {
  return `${site}/checkout/${slug}?utm_source=recovery&utm_medium=email&utm_campaign=failed_payment`;
}

/**
 * Anti-duplicação: só envia se não houver outra falha do mesmo e-mail + produto
 * nas 24h anteriores a esta tentativa (3 tentativas seguidas → 1 e-mail).
 */
export function isFirstFailure(
  current: { id: string; createdAt: number },
  previous: { id: string; createdAt: number; failed: boolean }[],
  windowMs = 24 * 3600 * 1000,
): boolean {
  return !previous.some((p) => p.id !== current.id && p.failed && p.createdAt < current.createdAt && current.createdAt - p.createdAt <= windowMs);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

export type RecoveryFailureReason = {
  failure_message?: string | null | undefined;
  decline_code?: string | null | undefined;
  substatus?: string | null | undefined;
};

function recoveryTip(reason: RecoveryFailureReason): string {
  const detail = `${reason.failure_message ?? ""} ${reason.decline_code ?? ""} ${reason.substatus ?? ""}`.toLowerCase();
  if (/(?:incorrect|invalid)[_ -]cvc\b|\bcvc[_ -](?:incorrect|invalid)\b|security code.*(?:incorrect|invalid)|(?:incorrect|invalid).*security code/.test(detail)) {
    return "Check the 3-digit security code on the back of your card and try again.";
  }
  if (/insufficient[_ -]funds|insufficient funds/.test(detail)) {
    return "Try another card or ensure the account has sufficient funds.";
  }
  return "";
}

/** Assunto do e-mail de resgate — copy centralizada num só sítio. */
export const RECOVERY_SUBJECT = "A gentle message was waiting for you 🕊️";

/**
 * Corpo do e-mail de resgate. `name` e `price` continuam na assinatura para não
 * alterar a chamada do webhook; o texto aprovado saúda "Dear friend," e o botão
 * mostra só "Receive My Blessing", sem preço.
 */
export function recoveryEmailHtml(name: string | null, title: string, price: string, url: string, reason: RecoveryFailureReason = {}): string {
  const tip = recoveryTip(reason);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="font-family:Georgia,serif;line-height:1.6;color:#2d2a24;max-width:600px;margin:0 auto;padding:20px;">
<div style="background:#fdfbf7;border:1px solid #d4af37;padding:25px;border-radius:8px;">
<h2 style="color:#8b6b23;margin-top:0;">Dear friend,</h2>
<p>Sometimes, right before a blessing arrives, there's a small pause. Your payment didn't go through, and nothing was charged — but your <strong>${esc(title)}</strong> is still here, held for you.</p>
<p><em>&ldquo;Do not be afraid, for I have heard your prayer.&rdquo;</em> An angel spoke these words long ago, and they are still true for you today. What you were looking for when you reached out hasn't gone anywhere.</p>
${tip ? `<p>${tip}</p>` : ""}
<div style="text-align:center;margin:30px 0;"><a href="${esc(url)}" style="background:#b8912a;color:#ffffff;text-decoration:none;padding:14px 28px;font-weight:bold;border-radius:6px;display:inline-block;">Receive My Blessing &rarr;</a></div>
<p>If anything got in the way, just reply to this email and we'll help you personally.</p>
<hr style="border:none;border-top:1px solid #e5d8b5;margin:25px 0;"/>
<p style="font-size:13px;color:#777;margin:0;">With love and prayers,<br><strong>Time to Prosperity</strong><br>support@timetoprosperity.com</p>
</div></body></html>`;
}
