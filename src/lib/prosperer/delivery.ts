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
    { label: "01. Prière pour briser les dettes", url: "/prosperer/downloads/bumps/01-Priere-brisement-dettes-FR.mp3", kind: "MP3" },
    { label: "02. Fréquence 888 Hz d'abondance", url: "/prosperer/downloads/bumps/02-Frequence-888Hz-abondance-FR.mp3", kind: "MP3" },
    { label: "03. Eaux paisibles — psaumes contre l'anxiété", url: "/prosperer/downloads/bumps/03-Eaux-paisibles-psaumes-FR.mp3", kind: "MP3" },
    { label: "04. Fréquence 528 Hz pour le sommeil", url: "/prosperer/downloads/bumps/04-Frequence-528Hz-sommeil-FR.mp3", kind: "MP3" },
    { label: "05. Reset d'urgence de 3 minutes", url: "/prosperer/downloads/bumps/05-Reset-urgence-3-minutes-FR.mp3", kind: "MP3" },
  ],
  restored_hearts: [
    { label: "21 prières pour la réconciliation familiale", url: PROSPERER_FILES.hearts, kind: "PDF" },
    { label: "01. Prière pour l'enfant qui s'est éloigné", url: "/prosperer/downloads/bumps/01-Priere-enfant-prodigue-FR.mp3", kind: "MP3" },
    { label: "02. Paix du mariage", url: "/prosperer/downloads/bumps/02-Paix-du-mariage-FR.mp3", kind: "MP3" },
    { label: "03. Guérison des blessures familiales", url: "/prosperer/downloads/bumps/03-Guerison-blessures-familiales-FR.mp3", kind: "MP3" },
    { label: "04. Fréquence 432 Hz pour la maison", url: "/prosperer/downloads/bumps/04-Frequence-432Hz-maison-FR.mp3", kind: "MP3" },
  ],
};

const VIP_FILES: Readonly<Record<string, readonly OrderBumpFile[]>> = {
  "vip-147": [
    { label: "Commencer ici — guide d'écoute", url: "/prosperer/downloads/vip/00-Commencer-ici-Guide-ecoute-FR.pdf", kind: "PDF" },
    { label: "01. Accueil et consécration", url: "/prosperer/downloads/vip/01-Welcome-and-Consecration-FR.mp3", kind: "MP3" },
    { label: "02. Semaine 1 — paix et abandon", url: "/prosperer/downloads/vip/02-Week-1-Peace-and-Surrender-FR.mp3", kind: "MP3" },
    { label: "03. Semaine 2 — provision et portes ouvertes", url: "/prosperer/downloads/vip/03-Week-2-Provision-and-Open-Doors-FR.mp3", kind: "MP3" },
    { label: "04. Semaine 3 — protection de la famille", url: "/prosperer/downloads/vip/04-Week-3-Family-Protection-FR.mp3", kind: "MP3" },
    { label: "05. Semaine 4 — gratitude et abondance", url: "/prosperer/downloads/vip/05-Week-4-Gratitude-and-Abundance-FR.mp3", kind: "MP3" },
    { label: "06. Jours 29 à 40 — la percée", url: "/prosperer/downloads/vip/06-Days-29-to-40-The-Breakthrough-FR.mp3", kind: "MP3" },
    { label: "07. Ancre du matin", url: "/prosperer/downloads/vip/07-Morning-Anchor-FR.mp3", kind: "MP3" },
    { label: "08. Ancre du soir", url: "/prosperer/downloads/vip/08-Evening-Anchor-FR.mp3", kind: "MP3" },
    { label: "09. Prière du souffle pour les moments d'angoisse", url: "/prosperer/downloads/vip/09-Breath-Prayer-for-Anxious-Moments-FR.mp3", kind: "MP3" },
    { label: "10. Jour 40 — prière de scellement", url: "/prosperer/downloads/vip/10-Day-40-Sealing-Prayer-and-Commissioning-FR.mp3", kind: "MP3" },
    { label: "Journal compagnon de 40 jours", url: "/prosperer/downloads/vip/Bonus-1-Journal-compagnon-40-jours-FR.pdf", kind: "PDF" },
    { label: "7 cartes bibliques d'urgence", url: "/prosperer/downloads/vip/Bonus-2-Cartes-paix-provision-FR.pdf", kind: "PDF" },
    { label: "Veille de minuit", url: "/prosperer/downloads/vip/Bonus-3-The-Midnight-Watch-Sleep-and-Peace-Blessing-FR.mp3", kind: "MP3" },
  ],
  "vip-197": [
    { label: "Commencer ici — coffre de l'Alliance Royale", url: "/prosperer/downloads/vip/00-Commencer-ici-Coffre-Alliance-Royale-FR.pdf", kind: "PDF" },
    { label: "Alliance Royale de 365 jours", url: "/prosperer/downloads/vip/Alliance-Royale-365-Jours-FR.pdf", kind: "PDF" },
    { label: "Cahier des décrets", url: "/prosperer/downloads/vip/Bonus-1-Cahier-decrets-famille-FR.pdf", kind: "PDF" },
    { label: "Prière de l'armure du matin", url: "/prosperer/downloads/vip/Bonus-2-01-The-Morning-Armor-Prayer-FR.mp3", kind: "MP3" },
    { label: "Bénédiction du lever du soleil sur la maison", url: "/prosperer/downloads/vip/Bonus-2-02-Sunrise-Blessing-over-Your-Home-FR.mp3", kind: "MP3" },
    { label: "Réflexion de gratitude du soir", url: "/prosperer/downloads/vip/Bonus-2-03-Evening-Gratitude-Reflection-FR.mp3", kind: "MP3" },
    { label: "Couverture de la nuit — Psaume 91", url: "/prosperer/downloads/vip/Bonus-2-04-Night-Covering-Psalm-91-FR.mp3", kind: "MP3" },
    { label: "Certificat de l'alliance familiale", url: "/prosperer/downloads/vip/Bonus-3-Certificat-alliance-familiale-FR.pdf", kind: "PDF" },
    { label: "Guide de recentrage en 7 jours", url: "/prosperer/downloads/vip/Bonus-4-Recentrage-7-jours-FR.pdf", kind: "PDF" },
  ],
  "vip-297": [
    { label: "Commencer ici — Cercle Intérieur", url: "/prosperer/downloads/vip/00-Commencer-ici-Cercle-Interieur-FR.pdf", kind: "PDF" },
    { label: "12 lettres mensuelles", url: "/prosperer/downloads/vip/12-Lettres-benediction-FR.pdf", kind: "PDF" },
    { label: "Bénédiction de janvier", url: "/prosperer/downloads/vip/Bonus-1-01-Janvier-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de février", url: "/prosperer/downloads/vip/Bonus-1-02-Février-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de mars", url: "/prosperer/downloads/vip/Bonus-1-03-Mars-FR.mp3", kind: "MP3" },
    { label: "Bénédiction d'avril", url: "/prosperer/downloads/vip/Bonus-1-04-Avril-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de mai", url: "/prosperer/downloads/vip/Bonus-1-05-Mai-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de juin", url: "/prosperer/downloads/vip/Bonus-1-06-Juin-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de juillet", url: "/prosperer/downloads/vip/Bonus-1-07-Juillet-FR.mp3", kind: "MP3" },
    { label: "Bénédiction d'août", url: "/prosperer/downloads/vip/Bonus-1-08-Août-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de septembre", url: "/prosperer/downloads/vip/Bonus-1-09-Septembre-FR.mp3", kind: "MP3" },
    { label: "Bénédiction d'octobre", url: "/prosperer/downloads/vip/Bonus-1-10-Octobre-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de novembre", url: "/prosperer/downloads/vip/Bonus-1-11-Novembre-FR.mp3", kind: "MP3" },
    { label: "Bénédiction de décembre", url: "/prosperer/downloads/vip/Bonus-1-12-Décembre-FR.mp3", kind: "MP3" },
    { label: "Livre héritage de prière familiale", url: "/prosperer/downloads/vip/Bonus-2-Livre-heritage-priere-FR.pdf", kind: "PDF" },
    { label: "Accueil VIP", url: "/prosperer/downloads/vip/Bonus-3-Accueil-VIP-FR.pdf", kind: "PDF" },
    { label: "Art mural biblique", url: "/prosperer/downloads/vip/Bonus-4-Art-mural-biblique-FR.pdf", kind: "PDF" },
    { label: "Laissez-passer VIP", url: "/prosperer/downloads/vip/Bonus-5-Laissez-passer-VIP-FR.pdf", kind: "PDF" },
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

function vipLinks(planId: string): string {
  const slug = planId === PROSPERER_UPSELL_PLANS["vip-297"].planId ? "vip-297" : planId === PROSPERER_UPSELL_PLANS["vip-197"].planId ? "vip-197" : "vip-147";
  const own = VIP_FILES[slug] ?? [];
  const included = slug === "vip-297" ? [...(VIP_FILES["vip-147"] ?? []), ...(VIP_FILES["vip-197"] ?? []), ...own] : slug === "vip-197" ? [...(VIP_FILES["vip-147"] ?? []), ...own] : own;
  return included.map((f) => `<p><a href="${esc(abs(f.url))}">${esc(f.label)}</a></p>`).join("");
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
${vipLinks(planId)}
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
