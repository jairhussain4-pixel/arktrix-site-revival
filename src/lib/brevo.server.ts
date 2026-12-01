/** Server-only Brevo sender using the owner's direct provider API key. */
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
  const brevoKey = process.env["BREVO_API_KEY"];
  if (!brevoKey) throw new Error("Email not configured");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": brevoKey,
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
