import { SITE_URL } from "../stripe-delivery";
import {
  PROSPERER_BUMP_PLANS,
  PROSPERER_FRONT_PLANS,
  PROSPERER_PATHS,
  PROSPERER_UPSELL_PLANS,
  isProspererPlan,
} from "./config";
import type { OrderBumpFile } from "../order-bump-delivery";

export const PROSPERER_EMAIL_TAG = "offer-prosperer-fr";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const abs = (path: string) => new URL(path, SITE_URL).href;

export const PROSPERER_FILES = {
  graine: "/prosperer/downloads/Graine-50-Prieres-Sacrees-FR.pdf",
  racines: "/prosperer/downloads/Racines-100-Prieres-Sacrees-FR.pdf",
  moisson: "/prosperer/downloads/Moisson-150-Prieres-Sacrees-FR.pdf",
  heritage: "/prosperer/downloads/Heritage-200-Prieres-Sacrees-FR.pdf",
  plan: "/prosperer/downloads/Plan-Activation-Sacree-90-Jours-FR.pdf",
  seals: "/prosperer/downloads/Les-7-Sceaux-Sacres-FR.pdf",
  chains: "/prosperer/downloads/Chaines-Brisees-Eaux-Paisibles-FR.pdf",
  hearts: "/prosperer/downloads/Coeurs-Restaures-21-Prieres-FR.pdf",
} as const;

export const PROSPERER_BUMP_FILES: Readonly<Record<string, readonly OrderBumpFile[]>> = {
  chains_broken: [
    { label: "Guide de prière de 14 jours", url: PROSPERER_FILES.chains, kind: "PDF" },
  ],
  restored_hearts: [
    { label: "21 prières pour la réconciliation familiale", url: PROSPERER_FILES.hearts, kind: "PDF" },
  ],
};

export function prospererPaymentBumps(planIds: readonly string[]) {
  return Object.values(PROSPERER_BUMP_PLANS).filter((b) => planIds.includes(b.planId));
}

interface Product {
  title: string;
  kind: "front" | "plan" | "sanctuary" | "seals" | "vip";
  url?: string;
}

const PRODUCTS: Readonly<Record<string, Product>> = {
  [PROSPERER_FRONT_PLANS.graine.planId]: {
    title: PROSPERER_FRONT_PLANS.graine.title,
    kind: "front",
    url: PROSPERER_FILES.graine,
  },
  [PROSPERER_FRONT_PLANS.racines.planId]: {
    title: PROSPERER_FRONT_PLANS.racines.title,
    kind: "front",
    url: PROSPERER_FILES.racines,
  },
  [PROSPERER_FRONT_PLANS.moisson.planId]: {
    title: PROSPERER_FRONT_PLANS.moisson.title,
    kind: "front",
    url: PROSPERER_FILES.moisson,
  },
  [PROSPERER_FRONT_PLANS.heritage.planId]: {
    title: PROSPERER_FRONT_PLANS.heritage.title,
    kind: "front",
    url: PROSPERER_FILES.heritage,
  },
  [PROSPERER_UPSELL_PLANS["97"].planId]: {
    title: "Le Plan d'Activation Sacrée de 90 Jours",
    kind: "plan",
    url: PROSPERER_FILES.plan,
  },
  [PROSPERER_UPSELL_PLANS["147"].planId]: {
    title: "Le Plan d'Activation Sacrée de 90 Jours",
    kind: "plan",
    url: PROSPERER_FILES.plan,
  },
  [PROSPERER_UPSELL_PLANS.sanctuary.planId]: {
    title: "Le Sanctuaire Quotidien — Abonnement mensuel (7 jours gratuits)",
    kind: "sanctuary",
  },
  [PROSPERER_UPSELL_PLANS.seals.planId]: {
    title: "Bouclier Céleste — Les 7 Sceaux Sacrés de Protection Divine",
    kind: "seals",
    url: PROSPERER_FILES.seals,
  },
  [PROSPERER_UPSELL_PLANS["vip-147"].planId]: {
    title: "Le Sanctuaire Audio de Percée — 40 Jours",
    kind: "vip",
  },
  [PROSPERER_UPSELL_PLANS["vip-197"].planId]: {
    title: "L'Alliance Royale de 365 Jours et le Coffre Familial",
    kind: "vip",
  },
  [PROSPERER_UPSELL_PLANS["vip-297"].planId]: {
    title: "Le Cercle Intérieur (Bénédiction VIP d'un an)",
    kind: "vip",
  },
};

export function prospererProductPlan(planIds: readonly string[]): string | undefined {
  return planIds.find((id) => isProspererPlan(id) && Object.hasOwn(PRODUCTS, id));
}

function emailShell(heading: string, name: string | null, body: string): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  const hi = first ? `Bonjour ${esc(first)},` : "Bonjour,";
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">${esc(heading)}</h1>
<p>${hi}</p>
${body}
<p style="font-size:13px;color:#6b5a3a">Une question ? Répondez à cet e-mail ou écrivez à support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#9a8a6a">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

function button(href: string, label: string, dark = false): string {
  const bg = dark ? "#141a2e" : "#b8902f";
  const color = dark ? "#f3d98b" : "#fff";
  return `<p style="text-align:center;margin:28px 0"><a href="${esc(href)}" style="background:${bg};color:${color};text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;
}

export function prospererDelivery(planId: string, name: string | null) {
  const product = PRODUCTS[planId];
  if (!product) return null;
  const members = abs(PROSPERER_PATHS.members);
  if (product.kind === "sanctuary") {
    return {
      title: product.title,
      subject: "Bienvenue dans votre Sanctuaire Quotidien ☀️",
      html: emailShell(
        "Bienvenue dans votre Sanctuaire Quotidien ☀️",
        name,
        `<p>Vos 7 jours gratuits ont commencé. Chaque matin, un lieu calme avec Dieu vous attend.</p>
${button(members, "Entrer dans mon Sanctuaire", true)}
<p style="font-size:13px">0 € aujourd'hui, puis 19 € tous les 30 jours. Vous pouvez annuler à tout moment avant le 7e jour sans rien payer.</p>`,
      ),
    };
  }
  if (product.kind === "vip") {
    return {
      title: product.title,
      subject: `Votre bénédiction VIP est prête : ${product.title}`,
      html: emailShell(
        "Votre Bénédiction VIP est activée ✨",
        name,
        `<p>Merci pour votre confiance. Votre collection <strong>${esc(product.title)}</strong> est prête dans votre espace membres.</p>
${planId === PROSPERER_UPSELL_PLANS["vip-197"].planId || planId === PROSPERER_UPSELL_PLANS["vip-297"].planId ? "<p>Cette formule débloque aussi le contenu de la collection à 147 €.</p>" : ""}
${planId === PROSPERER_UPSELL_PLANS["vip-297"].planId ? "<p>Elle débloque également le contenu de la collection à 197 €.</p>" : ""}
${button(members, "Ouvrir mon espace membres", true)}`,
      ),
    };
  }
  const url = abs(product.url!);
  if (product.kind === "plan") {
    return {
      title: product.title,
      subject: "Votre Plan d'Activation de 90 Jours est prêt 🙏",
      html: emailShell(
        "Votre Activation de 90 Jours a commencé ✨",
        name,
        `<p>Merci d'avoir fait confiance à ce chemin. Pendant 90 jours, trois vagues vous accompagnent : <strong>Abondance</strong>, <strong>Santé</strong> et <strong>Amour</strong>.</p>
${button(url, "Télécharger le Plan de 90 Jours")}
${button(members, "Ouvrir mon espace membres", true)}
<p style="font-size:13px">Si le bouton ne fonctionne pas, copiez ce lien :<br><a href="${esc(url)}">${esc(url)}</a></p>`,
      ),
    };
  }
  if (product.kind === "seals") {
    return {
      title: product.title,
      subject: "Votre Bouclier Céleste est activé — Les 7 Sceaux Sacrés 🛡️",
      html: emailShell(
        "Vos 7 Sceaux Sacrés sont activés 🛡️",
        name,
        `<p>Merci pour votre foi. Les 7 Sceaux Sacrés de Protection Divine sont désormais sur vous, votre maison et votre famille.</p>
${button(url, "Télécharger Les 7 Sceaux Sacrés")}
${button(members, "Ouvrir mon espace membres", true)}`,
      ),
    };
  }
  return {
    title: product.title,
    subject: `Votre e-book est prêt : ${product.title}`,
    html: emailShell(
      "Votre graine de foi a été plantée 🌱",
      name,
      `<p>Merci pour votre achat. Votre e-book <strong>${esc(product.title)}</strong> est prêt.</p>
${button(url, "Télécharger mon e-book")}
${button(members, "Ouvrir mon espace membres", true)}
<p style="font-size:13px">Si le bouton ne fonctionne pas, copiez ce lien :<br><a href="${esc(url)}">${esc(url)}</a></p>`,
    ),
  };
}
