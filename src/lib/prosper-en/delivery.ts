import {
  EBOOKS,
  SITE_URL,
  deliveryEmailHtml,
  planEmailHtml,
  sanctuaryEmailHtml,
  sealsEmailHtml,
} from "../stripe-delivery";
import {
  PROSPER_EN_BUMP_PLANS,
  PROSPER_EN_FRONT_PLANS,
  PROSPER_EN_UPSELL_PLANS,
  isProsperEnBumpPlan,
  isProsperEnPlan,
} from "./config";

/** Oferta 1 members app. /prosper-en/members redirects here. */
export const PROSPER_EN_MEMBERS_PATH = "/members";

/**
 * Decoding-only cents so webhook isolation recognises the 11 plans.
 * Values map onto Oferta 1 delivery tiers where the product is the same.
 * Front keys avoid colliding with offer 1 amounts and with each other.
 */
export const PROSPER_EN_DECODE_CENTS: Readonly<Record<string, number>> = {
  [PROSPER_EN_FRONT_PLANS.seed.planId]: 2700,
  [PROSPER_EN_FRONT_PLANS.roots.planId]: 4700,
  [PROSPER_EN_FRONT_PLANS.harvest.planId]: 7700,
  [PROSPER_EN_FRONT_PLANS.legacy.planId]: 10000,
  [PROSPER_EN_UPSELL_PLANS["97"].planId]: 9700,
  [PROSPER_EN_UPSELL_PLANS.sanctuary.planId]: 3200,
  [PROSPER_EN_UPSELL_PLANS.seals.planId]: 34700,
  [PROSPER_EN_UPSELL_PLANS.bundle.planId]: 12700,
  [PROSPER_EN_BUMP_PLANS.bump9.planId]: 900,
  [PROSPER_EN_BUMP_PLANS.bump12.planId]: 1200,
  [PROSPER_EN_BUMP_PLANS.bump15.planId]: 1500,
};

export function prosperEnPaymentBumps(planIds: readonly string[]) {
  return Object.values(PROSPER_EN_BUMP_PLANS).filter((b) => planIds.includes(b.planId));
}

export function prosperEnProductPlan(planIds: readonly string[]): string | undefined {
  return planIds.find((id) => isProsperEnPlan(id) && !isProsperEnBumpPlan(id));
}

function abs(path: string) {
  return new URL(path, SITE_URL).href;
}

function membersButton(): string {
  return `<p style="text-align:center;margin:0 0 28px"><a href="${SITE_URL}${PROSPER_EN_MEMBERS_PATH}" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Open your Members Area</a></p>`;
}

function bumpOnlyEmail(name: string | null, bumps: ReturnType<typeof prosperEnPaymentBumps>) {
  const first = (name ?? "").trim().split(/\s+/)[0];
  const hi = first ? `Hi ${first},` : "Hi,";
  const list = bumps.map((b) => `<li>${b.name}</li>`).join("");
  return {
    title: bumps[0]?.name ?? "Add-on",
    subject: "Your add-on is ready",
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">Your add-on is ready</h1>
<p>${hi}</p>
<p>Thank you for your purchase. Your add-on is now available in your Members Area.</p>
<ul>${list}</ul>
${membersButton()}
<p style="font-size:13px;color:#6b5a3a">Questions? Reply to this email or write to support@timetoprosperity.com.</p>
</div></body></html>`,
  };
}

function bundleEmail(name: string | null) {
  const plan = EBOOKS[9700]!;
  const seals = EBOOKS[34700]!;
  const hi = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  return {
    title: "The Complete Treasure",
    subject: "Your Complete Treasure is ready",
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">Your Complete Treasure is ready</h1>
<p>${hi}</p>
<p>Thank you for your purchase. The 90-Day Activation Plan, Daily Sanctuary, and 7 Holy Seals are ready.</p>
<p style="text-align:center;margin:28px 0"><a href="${abs(plan.file)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Download the 90-Day Plan</a></p>
<p style="text-align:center;margin:0 0 28px"><a href="${abs(seals.file)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Download The 7 Holy Seals</a></p>
${membersButton()}
<p style="font-size:13px;color:#6b5a3a">Questions? Reply to this email or write to support@timetoprosperity.com.</p>
</div></body></html>`,
  };
}

/** Oferta 1 English delivery for /prosper-en buyers. Never used by other offers. */
export function prosperEnDelivery(planIds: readonly string[], name: string | null) {
  const product = prosperEnProductPlan(planIds);
  const bumps = prosperEnPaymentBumps(planIds);
  if (!product) return bumps.length ? bumpOnlyEmail(name, bumps) : null;

  if (product === PROSPER_EN_UPSELL_PLANS.bundle.planId) return bundleEmail(name);

  if (product === PROSPER_EN_UPSELL_PLANS.sanctuary.planId) {
    return {
      title: "Daily Sanctuary of Faith",
      subject: "Welcome to your Daily Sanctuary ☀️",
      html: sanctuaryEmailHtml(name, PROSPER_EN_MEMBERS_PATH).replace(
        "$0 today, then $19/month. Cancel anytime before day 7 and pay nothing. Questions?",
        "One-time payment. Questions?",
      ).replace(
        "Your 7 free days have begun. Every morning, a quiet place with God is waiting for you.",
        "Every morning, a quiet place with God is waiting for you.",
      ),
    };
  }

  if (product === PROSPER_EN_UPSELL_PLANS.seals.planId) {
    const ebook = EBOOKS[34700]!;
    return {
      title: ebook.title,
      subject: "Your Heavenly Shield is activated — The 7 Holy Seals 🛡️",
      html: sealsEmailHtml(name, abs(ebook.file), PROSPER_EN_MEMBERS_PATH),
    };
  }

  if (product === PROSPER_EN_UPSELL_PLANS["97"].planId) {
    const ebook = EBOOKS[9700]!;
    return {
      title: ebook.title,
      subject: "Your 90-Day Activation Plan is ready 🙏",
      html: planEmailHtml(name, ebook.title, abs(ebook.file), PROSPER_EN_MEMBERS_PATH),
    };
  }

  const cents = PROSPER_EN_DECODE_CENTS[product];
  const ebook = typeof cents === "number" ? EBOOKS[cents] : undefined;
  if (!ebook) return null;
  return {
    title: ebook.title,
    subject: `Your e-book is ready: ${ebook.title}`,
    html: deliveryEmailHtml(name, ebook.title, abs(ebook.file), false, PROSPER_EN_MEMBERS_PATH),
  };
}
