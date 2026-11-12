/** Pure helpers for the Stripe → e-book delivery webhook (testable, no I/O). */

export const SITE_URL = "https://timetoprosperity.com";

/** Amount paid (in cents) → e-book delivered. */
export const EBOOKS: Record<number, { title: string; file: string; plan?: boolean }> = {
  2700: { title: "Seed of Faith — 50 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_50_Prayers_f9e871d1a599.pdf" },
  4700: { title: "Seed of Faith — 100 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_100_Prayers_7c806620bf71.pdf" },
  7700: { title: "Seed of Faith — 150 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_150_Prayers_e08e95d800db.pdf" },
  10000: { title: "Seed of Faith — 200 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_200_Prayers_dbf31a147222.pdf" },
  // Upsell $97 (t97) e downsell $47 com 50% (t147): plano de 90 dias.
  9700: { title: "The 90-Day Sacred Activation Plan", file: "/downloads/The_90_Day_Sacred_Activation_Plan_a91c4e7d2b60.pdf", plan: true },
  14700: { title: "The 90-Day Sacred Activation Plan", file: "/downloads/The_90_Day_Sacred_Activation_Plan_a91c4e7d2b60.pdf", plan: true },
};

export function ebookForAmount(amountCents: number | null | undefined) {
  if (typeof amountCents !== "number") return null;
  return EBOOKS[amountCents] ?? null;
}

const enc = new TextEncoder();

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Verifies a Stripe-Signature header (t=...,v1=...) with WebCrypto. */
export async function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || sigs.length === 0) return false;
  if (Math.abs(nowSec - Number(t)) > toleranceSec) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${payload}`)));
  return sigs.some((s) => safeEqual(s, expected));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function deliveryEmailHtml(name: string | null, title: string, url: string, plan = false): string {
  if (plan) return planEmailHtml(name, title, url);
  const hi = name ? `Hi ${esc(name.split(" ")[0] ?? name)},` : "Hi,";
  return `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">Your Seed of Faith has been planted 🌱</h1>
<p>${hi}</p>
<p>Thank you for your purchase. Your e-book <strong>${esc(title)}</strong> is ready.</p>
<p style="text-align:center;margin:28px 0"><a href="${esc(url)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Download your e-book</a></p>
<p style="text-align:center;margin:0 0 28px"><a href="${SITE_URL}/members" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Open your Members Area</a></p>
<p style="font-size:13px">If the button doesn't work, copy this link:<br><a href="${esc(url)}">${esc(url)}</a></p>
<p style="font-size:13px;color:#6b5a3a">Questions? Reply to this email or write to support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#9a8a6a">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

/** E-mail de agradecimento e bênção do plano de 90 dias (upsell/downsell). */
export function planEmailHtml(name: string | null, title: string, url: string): string {
  const hi = name ? `Dear ${esc(name.split(" ")[0] ?? name)},` : "Dear friend,";
  return `<!doctype html><html><body style="margin:0;background:#0b1020;font-family:Georgia,serif;color:#e9e2cf">
<div style="max-width:560px;margin:0 auto;padding:36px 26px;background:#121a33;border:1px solid #c9a24a">
<p style="text-align:center;color:#c9a24a;letter-spacing:3px;font-size:12px;margin:0 0 10px">THE 3 WAVES OF ABUNDANCE</p>
<h1 style="color:#f3d98b;font-size:26px;text-align:center;margin:0 0 20px">Your 90-Day Activation has begun ✨</h1>
<p>${hi}</p>
<p>Thank you from the bottom of our hearts for trusting this journey. Your decision today is a seed of faith — and Heaven never forgets a seed sown in faith.</p>
<p>Over the next 90 days, three waves of blessing will move through your life: <strong>Wealth</strong>, <strong>Health</strong> and <strong>Love</strong>. Each day brings a verse, a morning decree, a simple action and an evening prayer.</p>
<p style="font-style:italic;color:#f3d98b;border-left:3px solid #c9a24a;padding-left:12px">"The Lord bless you and keep you; the Lord make His face shine on you and be gracious to you." — Numbers 6:24-25</p>
<p style="text-align:center;margin:28px 0 14px"><a href="${esc(url)}" style="background:#c9a24a;color:#0b1020;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Download ${esc(title)}</a></p>
<p style="text-align:center;margin:0 0 26px"><a href="${SITE_URL}/members" style="border:1px solid #c9a24a;color:#f3d98b;text-decoration:none;padding:13px 24px;border-radius:6px;font-weight:bold">Open your Members Area</a></p>
<p>May prosperity overflow in your home, may peace guard your family, and may every door that was closed open in His name.</p>
<p>With blessings,<br>The Time to Prosperity team</p>
<p style="font-size:13px;color:#a99f86">Link not working? Copy this: <a style="color:#f3d98b" href="${esc(url)}">${esc(url)}</a><br>Questions? Reply to this email or write to support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#7d7560">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}
