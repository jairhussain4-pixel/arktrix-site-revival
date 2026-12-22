import ebook50 from "@/assets/offer-3-ebooks/Semente-de-Fe-50-Oracoes-PT.pdf.asset.json";
import ebook100 from "@/assets/offer-3-ebooks/Semente-de-Fe-100-Oracoes-PT.pdf.asset.json";
import ebook150 from "@/assets/offer-3-ebooks/Semente-de-Fe-150-Oracoes-PT.pdf.asset.json";
import ebook200 from "@/assets/offer-3-ebooks/Semente-de-Fe-200-Oracoes-PT.pdf.asset.json";
import activationPlan from "@/assets/offer-3-ebooks/Plano-Ativacao-Sagrada-90-Dias-PT.pdf.asset.json";
import sacredSeals from "@/assets/offer-3-ebooks/Os-7-Selos-Sagrados-PT.pdf.asset.json";
import { EBOOKS, SITE_URL } from "./stripe-delivery";
import { OFFER3_PATHS } from "./offer-3";

/**
 * Portuguese (pt-PT) delivery for offer 3 only. The webhook reaches this module solely for
 * offer 3's own plans, so these files and emails can never be sent to buyers of the other offers.
 */
export const OFFER3_EMAIL_TAG = "offer-3-pt";

/** Front tier (same identifiers as the other offers) → the owner's Portuguese e-book. */
export const OFFER3_EBOOKS: Readonly<Record<number, { title: string; url: string }>> = {
  2700: { title: "Semente de Fé — 50 Orações Sagradas & Versículos Bíblicos", url: ebook50.url },
  4700: { title: "Semente de Fé — 100 Orações Sagradas & Versículos Bíblicos", url: ebook100.url },
  7700: { title: "Semente de Fé — 150 Orações Sagradas & Versículos Bíblicos", url: ebook150.url },
  10000: { title: "Semente de Fé — O Tesouro Completo de 200 Orações Sagradas & Versículos Bíblicos", url: ebook200.url },
};

export interface Offer3Delivery {
  title: string;
  subject: string;
  html: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const absolute = (path: string) => new URL(path, SITE_URL).href;

interface EmailParts {
  heading: string;
  name: string | null;
  paragraphs: readonly string[];
  cta: string;
  url: string;
  showLink: boolean;
  note?: string;
}

function emailHtml({ heading, name, paragraphs, cta, url, showLink, note }: EmailParts): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  const hi = first ? `Olá ${esc(first)},` : "Olá,";
  const members = absolute(OFFER3_PATHS.members);
  const membersButton = url === members ? "" : `<p style="text-align:center;margin:0 0 28px"><a href="${members}" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">Abrir a Área de Membros</a></p>`;
  return `<!doctype html><html lang="pt-PT"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">${esc(heading)}</h1>
<p>${hi}</p>
${paragraphs.map((p) => `<p>${p}</p>`).join("\n")}
<p style="text-align:center;margin:28px 0"><a href="${esc(url)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold">${esc(cta)}</a></p>
${membersButton}
${showLink ? `<p style="font-size:13px">Se o botão não funcionar, copie esta ligação:<br><a href="${esc(url)}">${esc(url)}</a></p>` : ""}
${note ? `<p style="font-size:13px;color:#6b5a3a">${esc(note)}</p>` : ""}
<p style="font-size:13px;color:#6b5a3a">Tem dúvidas? Responda a este e-mail ou escreva para support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#9a8a6a">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

/** Portuguese email for an offer 3 purchase, or null when the tier has nothing to deliver. */
export function offer3Delivery(tierCents: number, name: string | null): Offer3Delivery | null {
  const front = OFFER3_EBOOKS[tierCents];
  if (front) {
    const url = absolute(front.url);
    return {
      title: front.title,
      subject: `O seu e-book está pronto: ${front.title}`,
      html: emailHtml({
        heading: "A sua Semente de Fé foi plantada 🌱", name, url, showLink: true, cta: "Descarregar o meu e-book",
        paragraphs: [`Obrigado pela sua compra. O seu e-book <strong>${esc(front.title)}</strong> está pronto.`],
      }),
    };
  }
  const upsell = EBOOKS[tierCents];
  if (!upsell || upsell.vip) return null;
  if (upsell.sanctuary) {
    return {
      title: "O Santuário Diário — Subscrição Mensal (7 dias grátis)",
      subject: "Bem-vindo ao seu Santuário Diário ☀️",
      html: emailHtml({
        heading: "Bem-vindo ao seu Santuário Diário ☀️", name, url: absolute(OFFER3_PATHS.members), showLink: false, cta: "Entrar no meu Santuário",
        paragraphs: [
          "Os seus 7 dias grátis já começaram. Todas as manhãs, um lugar tranquilo com Deus espera por si.",
          "<strong>Palavra do Amanhecer</strong> · <strong>SOS do Santuário</strong> · <strong>Diário de Orações Respondidas</strong> · <strong>O Seu Cofre Privado</strong>",
        ],
        note: "0 € hoje e depois 19 €/mês. Pode cancelar em qualquer altura antes do 7.º dia sem pagar nada.",
      }),
    };
  }
  const url = absolute(upsell.seals ? sacredSeals.url : activationPlan.url);
  if (upsell.seals) {
    return {
      title: "Heavenly Shield — Os 7 Selos Sagrados de Proteção Divina",
      subject: "O seu Heavenly Shield está ativado — Os 7 Selos Sagrados 🛡️",
      html: emailHtml({
        heading: "Os seus 7 Selos Sagrados estão ativados 🛡️", name, url, showLink: true, cta: "Descarregar Os 7 Selos Sagrados",
        paragraphs: [
          "Obrigado pela sua fé. A partir de hoje, os 7 Selos Sagrados de Proteção Divina estão sobre si, a sua casa e a sua família.",
          "<em>«Ele te cobrirá com as suas penas, e debaixo das suas asas encontrarás refúgio.» — Salmo 91:4</em>",
        ],
      }),
    };
  }
  return {
    title: "O Plano de Ativação Sagrada de 90 Dias",
    subject: "O seu Plano de Ativação de 90 Dias está pronto 🙏",
    html: emailHtml({
      heading: "A sua Ativação de 90 Dias começou ✨", name, url, showLink: true, cta: "Descarregar o Plano de 90 Dias",
      paragraphs: [
        "Obrigado por confiar nesta caminhada. Ao longo dos próximos 90 dias, três ondas vão acompanhar os seus dias: <strong>Abundância</strong>, <strong>Vitalidade</strong> e <strong>Amor</strong>.",
        "Cada dia traz um versículo, uma declaração da manhã, uma pequena ação e uma oração ao anoitecer.",
      ],
    }),
  };
}
