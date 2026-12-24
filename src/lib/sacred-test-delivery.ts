import { SACRED_TEST_PLANS } from "./whop";
import { SITE_URL } from "./stripe-delivery";
import { cleanSacredName, possessiveName } from "./sacred-test-script-pdf";

export const SACRED_TEST_EMAIL_TAG = "sacred-test-delivery";
export const SACRED_TEST_SENDER = {
  name: "Time to Prosperity",
  // Same Brevo-verified sender as every other offer in this project.
  email: "jairhussain4@gmail.com",
} as const;

export const SACRED_NEUTRAL_SCRIPT_URL =
  `${SITE_URL}/sacred-test/members/script/Divine-Manifestation-Script-neutral-no-name.pdf`;

/** Link to the buyer's Script PDF, built on demand so the payment webhook never generates files. */
export function sacredScriptPdfUrl(cleanName: string): string {
  return cleanName
    ? `${SITE_URL}/api/public/sacred-test-script?first_name=${encodeURIComponent(cleanName)}`
    : SACRED_NEUTRAL_SCRIPT_URL;
}

export const SACRED_BLUEPRINT_URL =
  `${SITE_URL}/sacred-test/members/files/05-Faith-and-Abundance-Blueprint-ALL-SEEDS-Complete-Treasury-of-200-Sacred-Prayers-EN.pdf`;

export const SACRED_BONUSES: ReadonlyArray<{ title: string; subtitle: string; url: string }> = [
  {
    title: "Bonus #1 — The 7-Minute Morning Ritual",
    subtitle: "Step-by-step morning guide to speak your Script in faith",
    url: `${SITE_URL}/sacred-test/members/files/Bonus-1-The-7-Minute-Morning-Ritual-EN.pdf`,
  },
  {
    title: "Bonus #2 — Blessing of the Home and Family",
    subtitle: "Dedicated prayers for peace, protection, and harmony over your household",
    url: `${SITE_URL}/sacred-test/members/files/Bonus-2-Blessing-of-the-Home-and-Family-EN.pdf`,
  },
  {
    title: "Bonus #3 — 90-Day Abundance Declarations",
    subtitle: "Daily spoken faith declarations for provision and open doors",
    url: `${SITE_URL}/sacred-test/members/files/Bonus-3-90-Day-Abundance-Declarations-EN.pdf`,
  },
];

export const SACRED_SEED_GUIDES: Readonly<Record<"27" | "47" | "77" | "100", { seedName: string; title: string; url: string }>> = {
  "27": {
    seedName: "First Seed ($27)",
    title: "First Seed — 50 Sacred Prayers & Bible Verses for Divine Abundance",
    url: `${SITE_URL}/sacred-test/members/files/01-First-Seed-27-50-Sacred-Prayers-and-Bible-Verses-for-Divine-Abundance-EN.pdf`,
  },
  "47": {
    seedName: "Seed of Faith ($47)",
    title: "Seed of Faith — 100 Sacred Prayers & Bible Verses for Wealth & Generational Blessing",
    url: `${SITE_URL}/sacred-test/members/files/02-Seed-of-Faith-47-100-Sacred-Prayers-and-Bible-Verses-for-Wealth-and-Generational-Blessing-EN.pdf`,
  },
  "77": {
    seedName: "Harvest Seed ($77)",
    title: "Harvest Seed — 150 Sacred Prayers & Bible Verses of Authority & Divine Favor",
    url: `${SITE_URL}/sacred-test/members/files/03-Harvest-Seed-77-150-Sacred-Prayers-and-Bible-Verses-of-Authority-and-Divine-Favor-EN.pdf`,
  },
  "100": {
    seedName: "Legacy Seed ($100)",
    title: "Legacy Seed — The Complete Treasury of 200 Sacred Prayers",
    url: `${SITE_URL}/sacred-test/members/files/04-Legacy-Seed-100-The-Complete-Treasury-of-200-Sacred-Prayers-EN.pdf`,
  },
};

export interface SacredDeliveryPayload {
  planId: string;
  seed: "27" | "47" | "77" | "100";
  title: string;
  subject: string;
  html: string;
  membersUrl: string;
  guideUrl: string;
  cleanName: string;
  scriptPdfUrl: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function sacredProductPlan(planIds: readonly string[]): string | undefined {
  return planIds.find((id) => Object.hasOwn(SACRED_TEST_PLANS, id));
}

export function sacredMembersUrl(seed: "27" | "47" | "77" | "100", cleanName: string): string {
  const q = new URLSearchParams();
  if (cleanName) q.set("first_name", cleanName);
  q.set("seed", seed);
  return `${SITE_URL}/sacred-test/members/?${q.toString()}`;
}

export function sacredTestDelivery(planId: string, rawFirstName: string | null | undefined): SacredDeliveryPayload | null {
  const plan = SACRED_TEST_PLANS[planId];
  if (!plan) return null;
  const guide = SACRED_SEED_GUIDES[plan.seed];
  const cleanName = cleanSacredName(rawFirstName);
  const membersUrl = sacredMembersUrl(plan.seed, cleanName);
  const scriptPdfUrl = sacredScriptPdfUrl(cleanName);

  const hi = cleanName ? `Dear ${esc(cleanName)},` : "Dear friend,";
  const scriptLabel = cleanName
    ? `${esc(possessiveName(cleanName))} Divine Manifestation Script`
    : "Your Divine Manifestation Script";
  const scriptNote = "Download your <strong>Divine Manifestation Script</strong> as a PDF with the button below. It is also ready to read or print anytime inside your Members Area under the <strong>My Script</strong> tab.";

  const bonusRows = SACRED_BONUSES.map(
    (b) => `<tr><td style="padding:12px 0;border-bottom:1px solid #e6d3a3">
<p style="margin:0 0 4px;font-size:15px;color:#2b2112"><strong>${esc(b.title)}</strong></p>
<p style="margin:0 0 8px;font-size:13px;color:#5a492b">${esc(b.subtitle)}</p>
<a href="${esc(b.url)}" style="display:inline-block;color:#8a6a1f;font-size:14px;font-weight:bold">Open / Download PDF &rarr;</a>
</td></tr>`,
  ).join("");

  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:580px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#8a6a1f">Time to Prosperity &middot; The Sacred Test</p>
<h1 style="color:#7a5612;font-size:26px;margin:0 0 16px">${scriptLabel} &amp; Sacred Guides Are Ready</h1>
<p style="font-size:16px;line-height:1.6">${hi}</p>
<p style="font-size:15px;line-height:1.6">Thank you for planting your <strong>${esc(guide.seedName)}</strong> in faith. Everything prepared for you is unlocked below.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #c9a24a;border-radius:8px;background:#fbf3df">
<tr><td style="padding:18px 20px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:1.2px;color:#8a6a1f">1. PERSONALIZED SCRIPT</p>
<p style="margin:0 0 10px;font-size:17px;font-weight:bold;color:#2b2112">${scriptLabel}</p>
<p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:#4a3510">${scriptNote}</p>
<a href="${esc(scriptPdfUrl)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold;font-size:14px;display:inline-block;margin:0 8px 8px 0">Download My Script (PDF) &rarr;</a>
<a href="${esc(`${membersUrl}#script`)}" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold;font-size:14px;display:inline-block">Open My Script in App &rarr;</a>
</td></tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #c9a24a;border-radius:8px;background:#fff">
<tr><td style="padding:18px 20px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:1.2px;color:#8a6a1f">2. YOUR SEED PRAYER GUIDE</p>
<p style="margin:0 0 14px;font-size:17px;font-weight:bold;color:#2b2112">${esc(guide.title)}</p>
<a href="${esc(guide.url)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold;font-size:14px;display:inline-block">Download Your Seed Guide (PDF) &rarr;</a>
</td></tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #e6d3a3;border-radius:8px;background:#fff">
<tr><td style="padding:18px 20px">
<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:1.2px;color:#8a6a1f">3. FAITH &amp; ABUNDANCE BLUEPRINT</p>
<p style="margin:0 0 14px;font-size:16px;font-weight:bold;color:#2b2112">The Complete Treasury of 200 Sacred Prayers &amp; Bible Verses</p>
<a href="${esc(SACRED_BLUEPRINT_URL)}" style="color:#8a6a1f;font-size:14px;font-weight:bold">Open / Download Faith &amp; Abundance Blueprint (PDF) &rarr;</a>
</td></tr>
</table>

<h2 style="margin:26px 0 6px;font-size:19px;color:#7a5612">4. Your 3 Included Bonus Guides</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${bonusRows}</table>

<div style="margin:28px 0;padding:22px;border-radius:10px;background:#141a2e;color:#f6f1e7;text-align:center">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#f3d98b">Your Sacred Library + 6 Prayer Audios</p>
<p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#e9e2cf">Access all your PDFs, your personalized Script, your 7-Minute Ritual tracker, and the 6 guided prayer audios anytime:</p>
<a href="${esc(membersUrl)}" style="background:#d4a74a;color:#141a2e;text-decoration:none;padding:14px 26px;border-radius:8px;font-weight:bold;font-size:15px;display:inline-block">Open Your Members Area</a>
<p style="margin:14px 0 0;font-size:12px;word-break:break-all"><a href="${esc(membersUrl)}" style="color:#f3d98b">${esc(membersUrl)}</a></p>
</div>

<p style="font-size:13px;color:#6b5a3a">Questions? Reply to this email or write to <a href="mailto:support@timetoprosperity.com" style="color:#8a6a1f">support@timetoprosperity.com</a>.</p>
<p style="font-size:12px;color:#9a8a6a">Time to Prosperity &middot; The Sacred Test &middot; timetoprosperity.com</p>
</div></body></html>`;

  const subject = cleanName
    ? `${cleanName}, your Divine Manifestation Script & ${guide.seedName} are ready`
    : `Your Divine Manifestation Script & ${guide.seedName} are ready`;

  return {
    planId,
    seed: plan.seed,
    title: guide.title,
    subject,
    html,
    membersUrl,
    guideUrl: guide.url,
    cleanName,
    scriptPdfUrl,
  };
}
