import ebook50 from '@/assets/es-delivery/04-50-Oraciones-Sagradas-Abundancia-Divina-ES.pdf.asset.json';
import ebook100 from '@/assets/es-delivery/03-100-Oraciones-Sagradas-Riqueza-y-Bendicion-Generacional-ES.pdf.asset.json';
import ebook150 from '@/assets/es-delivery/02-150-Oraciones-Sagradas-Autoridad-y-Favor-Divino-ES.pdf.asset.json';
import ebook200 from '@/assets/es-delivery/01-Tesoro-Completo-200-Oraciones-Sagradas-ES.pdf.asset.json';
import activation from '@/assets/es-delivery/Upsell-1-El-Plan-de-Activacion-Sagrada-de-90-Dias-ES.pdf.asset.json';
import seals from '@/assets/es-delivery/Upsell-3-Escudo-Celestial-Los-7-Sellos-Sagrados-ES.pdf.asset.json';
import chains from '@/assets/es-delivery/OB1-Cadenas-Rotas-Aguas-Tranquilas-Guia-14-Dias-ES.pdf.asset.json';
import debt from '@/assets/es-delivery/01-Oracion-Romper-Deudas-Alivio-Financiero-ES.mp3.asset.json';
import abundance from '@/assets/es-delivery/02-Frecuencia-888Hz-Abundancia-Puertas-Abiertas-ES.mp3.asset.json';
import waters from '@/assets/es-delivery/03-Aguas-Tranquilas-Salmos-Contra-Ansiedad-ES.mp3.asset.json';
import sleep from '@/assets/es-delivery/04-Frecuencia-528Hz-Sueno-Profundo-Paz-Nocturna-ES.mp3.asset.json';
import emergency from '@/assets/es-delivery/05-Reinicio-Emergencia-3-Minutos-Calma-Provision-ES.mp3.asset.json';
import hearts from '@/assets/es-delivery/OB2-Corazones-Restaurados-21-Oraciones-Reconciliacion-Familiar-ES.pdf.asset.json';
import child from '@/assets/es-delivery/01-Oracion-Hijo-Alejado-Regrese-Casa-ES.mp3.asset.json';
import marriage from '@/assets/es-delivery/02-Paz-Matrimonio-Ablandar-Corazones-Endurecidos-ES.mp3.asset.json';
import healing from '@/assets/es-delivery/03-Sanacion-Heridas-Familiares-Soltar-Amargura-ES.mp3.asset.json';
import home from '@/assets/es-delivery/04-Frecuencia-432Hz-Armonia-Hogar-En-Paz-ES.mp3.asset.json';
import { ES_FRONT_TIERS, ES_UPSELL_PLANS, ES_ORDER_BUMPS, ES_CHECKOUT_PATHS } from './es-checkout';
import { SITE_URL } from './stripe-delivery';
import type { OrderBumpFile } from './order-bump-delivery';

export const ES_EMAIL_TAG = 'offer-es';
interface Product { title: string; url?: string; sanctuary?: boolean }
const fronts = [ebook50, ebook100, ebook150, ebook200];
/** Stable plan IDs choose delivery; prices, currency and lang metadata never choose files. */
export const ES_DELIVERY_PRODUCTS: Readonly<Record<string, Product>> = Object.fromEntries([
  ...Object.values(ES_FRONT_TIERS).map((tier, index) => [tier.planId, { title: tier.title, url: fronts[index]!.url }]),
  ...Object.values(ES_UPSELL_PLANS).map((up) => [up.plan, up.tier === '19'
    ? { title: 'Tu Santuario Diario', sanctuary: true }
    : up.tier === '347' ? { title: 'Escudo Celestial — Los 7 Sellos Sagrados', url: seals.url }
      : { title: 'El Plan de Activación Sagrada de 90 Días', url: activation.url }]),
]);
const file = (label: string, asset: { url: string }, kind: 'PDF' | 'MP3'): OrderBumpFile => ({ label, url: asset.url, kind });
export const ES_BUMP_FILES: Readonly<Record<string, readonly OrderBumpFile[]>> = {
  chains_broken: [file('Guía de Oración de 14 Días', chains, 'PDF'), file('Oración para Romper Deudas', debt, 'MP3'), file('Frecuencia 888Hz — Abundancia', abundance, 'MP3'), file('Aguas Tranquilas — Salmos contra la Ansiedad', waters, 'MP3'), file('Frecuencia 528Hz — Sueño Profundo', sleep, 'MP3'), file('Reinicio de Emergencia — Calma y Provisión', emergency, 'MP3')],
  restored_hearts: [file('21 Oraciones para la Reconciliación Familiar', hearts, 'PDF'), file('Oración por el Hijo Alejado', child, 'MP3'), file('Paz en el Matrimonio', marriage, 'MP3'), file('Sanación de Heridas Familiares', healing, 'MP3'), file('Frecuencia 432Hz — Armonía del Hogar', home, 'MP3')],
};
export function esProductPlan(planIds: readonly string[]): string | undefined {
  return planIds.find((id) => Object.hasOwn(ES_DELIVERY_PRODUCTS, id));
}
export function esPaymentBumps(planIds: readonly string[], metadata?: Record<string, unknown> | null) {
  return ES_ORDER_BUMPS.filter((b) => planIds.includes(b.planId) || metadata?.[b.metadataKey] === 'true');
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export function esDelivery(planId: string, name: string | null, bumps: readonly { id: string; name: string }[] = []) {
  const product = ES_DELIVERY_PRODUCTS[planId];
  if (!product) return null;
  const first = (name ?? '').trim().split(/\s+/)[0];
  const members = new URL(ES_CHECKOUT_PATHS.members, SITE_URL).href;
  const downloads = bumps.map((b) => `<section><h2>${esc(b.name)}</h2>${(ES_BUMP_FILES[b.id] ?? []).map((f) => `<p><a href="${esc(new URL(f.url, SITE_URL).href)}">${f.kind === 'PDF' ? 'Descargar PDF' : 'Escuchar / Descargar audio'} — ${esc(f.label)}</a></p>`).join('')}</section>`).join('');
  const subject = product.sanctuary ? 'Bienvenido a tu Santuario Diario ☀️' : `Tu contenido está listo: ${product.title}`;
  const text = product.sanctuary ? 'Tus 7 días gratis han comenzado. Accede a tu Santuario para descubrir las oraciones, reflexiones y tu diario personal. 0 USD hoy y después 19 USD al mes. Puedes cancelar antes de que termine el periodo gratuito sin pagar.' : 'Gracias por tu compra. Tu contenido en español está listo para descargar.';
  const html = `<!doctype html><html lang="es"><body style="background:#f6f1e7;color:#2b2112;font-family:Georgia,serif"><main style="max-width:560px;margin:auto;padding:24px"><h1>${esc(product.title)}</h1><p>${first ? `Hola ${esc(first)},` : 'Hola,'}</p><p>${text}</p>${product.url ? `<p><a href="${esc(new URL(product.url, SITE_URL).href)}">Descargar mi PDF</a></p>` : ''}${downloads}<p><a href="${members}">Abrir mi Área de Miembros</a></p><p>¿Necesitas ayuda? Responde a este correo o escribe a support@timetoprosperity.com.</p><p>Time to Prosperity · timetoprosperity.com</p></main></body></html>`;
  return { title: product.title, subject, html };
}
