import { VIP_EBOOKS } from "./vip-delivery";
import type { OrderBumpFile } from "./order-bump-delivery";

/** Pure helpers for the Stripe → e-book delivery webhook (testable, no I/O). */

export const SITE_URL = "https://timetoprosperity.com";

/** Amount paid (in cents) → e-book delivered. */
export const EBOOKS: Record<number, { title: string; file: string; plan?: boolean; sanctuary?: boolean; seals?: boolean; vip?: boolean }> = {
  2700: { title: "Seed of Faith — 50 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_50_Prayers_f9e871d1a599.pdf" },
  4700: { title: "Seed of Faith — 100 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_100_Prayers_7c806620bf71.pdf" },
  7700: { title: "Seed of Faith — 150 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_150_Prayers_e08e95d800db.pdf" },
  10000: { title: "Seed of Faith — 200 Prayers & Bible Verses", file: "/downloads/Seed_of_Faith_200_Prayers_dbf31a147222.pdf" },
  // Upsell $97 (t97) e downsell $47 com 50% (t147): plano de 90 dias.
  9700: { title: "The 90-Day Sacred Activation Plan", file: "/downloads/The_90_Day_Sacred_Activation_Plan_a91c4e7d2b60.pdf", plan: true },
  // Upsell 2 — Sanctuary (t19): 7 dias grátis e depois $19/mês. Sem PDF: acesso na área de membros.
  1900: { title: "The Daily Sanctuary — Monthly Membership (7-Day Free Trial)", file: "/members", sanctuary: true },
  // Upsell 3 — Heavenly Shield (t347): 7 Holy Seals, $47.
  34700: { title: "Heavenly Shield — The 7 Holy Seals of Divine Protection", file: "/downloads/The_7_Holy_Seals_c3f1a8e5d920.pdf", seals: true },
  14700: { title: "The 90-Day Sacred Activation Plan", file: "/downloads/The_90_Day_Sacred_Activation_Plan_a91c4e7d2b60.pdf", plan: true },
  ...VIP_EBOOKS,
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

export interface OrderBumpDelivery {
  title: string;
  description: string;
  files?: readonly OrderBumpFile[];
}

/** Groups each purchased package separately; no-bump deliveries remain unchanged. */
export function withOrderBumpsEmailHtml(baseHtml: string, bumps: OrderBumpDelivery[]): string {
  if (!bumps.length) return baseHtml;
  const packages = bumps.map((b) => {
    const files = b.files ?? [];
    const fileRows = (kind: OrderBumpFile["kind"]) => files.filter((file) => file.kind === kind).map((file) =>
      `<tr><td style="padding:12px 0;border-bottom:1px solid #e6d3a3;word-break:break-word"><p style="margin:0 0 8px;font-size:15px;line-height:1.5;color:#2b2112"><strong>${esc(file.label)}</strong></p><a href="${esc(new URL(file.url, SITE_URL).href)}" style="display:inline-block;color:#8a6a1f;font-size:14px;font-weight:bold;line-height:1.6">${kind === "PDF" ? "Open / Download PDF guide" : "Listen / Download audio (MP3)"} &rarr;</a></td></tr>`,
    ).join("");
    const pdfRows = fileRows("PDF");
    const audioRows = fileRows("MP3");
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #c9a24a;border-radius:6px;background:#fffaf0"><tr><td style="padding:20px">
<p style="margin:0 0 8px;font-size:12px;font-weight:bold;color:#8a6a1f">PURCHASED ADD-ON</p>
<h2 style="margin:0 0 12px;font-size:21px;line-height:1.4;color:#2b2112;word-break:break-word">${esc(b.title)}</h2>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5a492b">${esc(b.description)}</p>
${pdfRows ? `<h3 style="margin:18px 0 4px;font-size:16px;color:#8a6a1f">Your PDF guide</h3><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pdfRows}</table>` : ""}
${audioRows ? `<h3 style="margin:22px 0 4px;font-size:16px;color:#8a6a1f">Your prayer audios</h3><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${audioRows}</table>` : ""}
</td></tr></table>`;
  }).join("");
  const section = `<h2 style="margin:32px 0 8px;padding-top:24px;border-top:2px solid #c9a24a;font-size:22px;color:#8a6a1f">Your purchased add-ons</h2>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5a492b">Each package below contains its own PDF guide and prayer audios. Open your files directly from this email — no additional account is needed.</p>
${packages}`;
  // Keep the principal download and its fallback together above all add-ons.
  const mainHeading = `<h2 style="margin:24px 0 12px;font-size:20px;color:#8a6a1f">Your main purchase — e-book</h2>`;
  const organized = baseHtml.replace("<p>Thank you for your purchase.", `${mainHeading}<p>Thank you for your purchase.`);
  const anchor = `<p style="font-size:13px;color:#6b5a3a">Questions?`;
  return organized.includes(anchor) ? organized.replace(anchor, `${section}\n${anchor}`) : organized.replace("</div></body>", `${section}</div></body>`);
}

export function deliveryEmailHtml(name: string | null, title: string, url: string, plan = false, membersPath = "/members"): string {
  if (plan) return planEmailHtml(name, title, url, membersPath);
  const hi = name ? `Hi ${esc(name.split(" ")[0] ?? name)},` : "Hi,";
  return `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">Your Seed of Faith has been planted 🌱</h1>
<p>${hi}</p>
<p>Thank you for your purchase. Your e-book <strong>${esc(title)}</strong> is ready.</p>
<p style="text-align:center;margin:28px 0"><a href="${esc(url)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Download your e-book</a></p>
<p style="text-align:center;margin:0 0 28px"><a href="${SITE_URL}${membersPath}" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Open your Members Area</a></p>
<p style="font-size:13px">If the button doesn't work, copy this link:<br><a href="${esc(url)}">${esc(url)}</a></p>
<p style="font-size:13px;color:#6b5a3a">Questions? Reply to this email or write to support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#9a8a6a">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

/** E-mail de agradecimento e bênção do plano de 90 dias (upsell/downsell). */
export function planEmailHtml(name: string | null, title: string, url: string, membersPath = "/members"): string {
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
<p style="text-align:center;margin:0 0 26px"><a href="${SITE_URL}${membersPath}" style="border:1px solid #c9a24a;color:#f3d98b;text-decoration:none;padding:13px 24px;border-radius:6px;font-weight:bold">Open your Members Area</a></p>
<p>May prosperity overflow in your home, may peace guard your family, and may every door that was closed open in His name.</p>
<p>With blessings,<br>The Time to Prosperity team</p>
<p style="font-size:13px;color:#a99f86">Link not working? Copy this: <a style="color:#f3d98b" href="${esc(url)}">${esc(url)}</a><br>Questions? Reply to this email or write to support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#7d7560">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

/** Welcome email for the Sanctuary subscription (dark + gold). */
export function sanctuaryEmailHtml(name: string | null, membersPath = "/members"): string {
  const first = (name ?? "").trim().split(/\s+/)[0] || "Beloved";
  const safe = first.replace(/[<>&"]/g, "");
  const item = (t: string, d: string) => `<tr><td style="padding:10px 0;border-bottom:1px solid #3a2c1d"><b style="color:#e9b84f">${t}</b><br><span style="color:#bda98b;font-size:14px">${d}</span></td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#130c06;font-family:Georgia,serif;color:#e9dcc6">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#130c06;padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#1c130b;border:1px solid #e9b84f;border-radius:16px;padding:32px">
<tr><td align="center" style="font-size:34px">☀️</td></tr>
<tr><td align="center"><h1 style="color:#fff;font-size:28px;margin:10px 0">Welcome to your Daily Sanctuary, ${safe}</h1>
<p style="color:#bda98b;font-size:16px;line-height:1.6">Your 7 free days have begun. Every morning, a quiet place with God is waiting for you.</p></td></tr>
<tr><td><table width="100%">${item("🌅 Sunrise Word", "A new verse and reflection every morning.")}${item("🕊️ Sanctuary SOS", "Prayers for the hard moments, whenever you need them.")}${item("📖 Answered-Prayer Journal", "Write your prayers and remember every answer.")}${item("🎧 Your Private Vault", "Prayer audios for peace, family and provision.")}</table></td></tr>
<tr><td align="center" style="padding:26px 0 10px"><a href="${SITE_URL}${membersPath}" style="background:#e9b84f;color:#1a1006;text-decoration:none;font-weight:bold;padding:15px 30px;border-radius:10px;display:inline-block;font-family:Arial,sans-serif">Enter my Sanctuary</a></td></tr>
<tr><td align="center" style="color:#e9b84f;font-style:italic;font-size:15px;padding-top:14px">"Come to me, all you who are weary and burdened, and I will give you rest." — Matthew 11:28</td></tr>
<tr><td align="center" style="color:#8d7b62;font-size:12px;padding-top:20px;font-family:Arial,sans-serif">$0 today, then $19/month. Cancel anytime before day 7 and pay nothing. Questions? Reply to this email or write to support@timetoprosperity.com.</td></tr>
</table></td></tr></table></body></html>`;
}

/** E-mail de bênção e proteção do Upsell 3 (7 Holy Seals). */
export function sealsEmailHtml(name: string | null, url: string, membersPath = "/members"): string {
  const hi = name ? `Dear ${esc(name.split(" ")[0] ?? name)},` : "Dear beloved,";
  return `<!doctype html><html><body style="margin:0;background:#130c06;font-family:Georgia,serif;color:#e9dcc6">
<div style="max-width:560px;margin:0 auto;padding:36px 26px;background:#1c130b;border:1px solid #e9b84f;border-radius:16px">
<p style="text-align:center;font-size:34px;margin:0">🛡️</p>
<p style="text-align:center;color:#e9b84f;letter-spacing:3px;font-size:12px;margin:8px 0">HEAVENLY SHIELD</p>
<h1 style="color:#fff;font-size:26px;text-align:center;margin:0 0 20px">Your 7 Holy Seals are now activated</h1>
<p>${hi}</p>
<p>Thank you for your faith. From today, the 7 Holy Seals of Divine Protection stand over you, your home and your family.</p>
<p style="font-style:italic;color:#e9b84f;border-left:3px solid #e9b84f;padding-left:12px">"He will cover you with His feathers, and under His wings you will find refuge; His faithfulness will be your shield." — Psalm 91:4</p>
<p style="text-align:center;margin:28px 0 14px"><a href="${esc(url)}" style="background:#e9b84f;color:#1a1006;text-decoration:none;padding:14px 26px;border-radius:8px;font-weight:bold">Download The 7 Holy Seals</a></p>
<p style="text-align:center;margin:0 0 26px"><a href="${SITE_URL}${membersPath}" style="border:1px solid #e9b84f;color:#e9b84f;text-decoration:none;padding:13px 24px;border-radius:8px;font-weight:bold">Enter my Sanctuary</a></p>
<p>May every seal guard your steps, may no weapon formed against you prosper, and may His peace rest upon your house.</p>
<p>With blessings,<br>The Time to Prosperity team</p>
<p style="font-size:13px;color:#8d7b62">Link not working? Copy this: <a style="color:#e9b84f" href="${esc(url)}">${esc(url)}</a><br>Questions? Reply to this email or write to support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#7d7560">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}
