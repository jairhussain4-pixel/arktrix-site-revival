/** Server-only Brevo sender via the Lovable connector gateway. */
export const ADMIN_NOTIFY_EMAIL = "jairhussain4@gmail.com";
export const SENDER = { name: "Time to Prosperity", email: "jairhussain4@gmail.com" };

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendBrevoEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<void> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const brevoKey = process.env["BREVO_API_KEY"];
  if (!lovableKey || !brevoKey) throw new Error("Email not configured");
  const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": brevoKey,
    },
    body: JSON.stringify({
      sender: SENDER,
      to: [{ email: opts.to }],
      replyTo: { email: opts.replyTo ?? "support@timetoprosperity.com" },
      subject: opts.subject,
      htmlContent: opts.html,
    }),
  });
  if (!res.ok) throw new Error(`Brevo failed [${res.status}]: ${await res.text()}`);
}
