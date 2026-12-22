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
interface Product { title: string; url?: string; kind: 'front' | 'plan' | 'sanctuary' | 'seals' }
const fronts = [ebook50, ebook100, ebook150, ebook200];
/** Stable plan IDs choose delivery; prices, currency and lang metadata never choose files. */
export const ES_DELIVERY_PRODUCTS: Readonly<Record<string, Product>> = Object.fromEntries([
  ...Object.values(ES_FRONT_TIERS).map((tier, index) => [tier.planId, { title: tier.title, url: fronts[index]!.url, kind: 'front' as const }]),
  ...Object.values(ES_UPSELL_PLANS).map((up) => [up.plan, up.tier === '19'
    ? { title: 'Tu Santuario Diario', kind: 'sanctuary' as const }
    : up.tier === '347' ? { title: 'Escudo Celestial — Los 7 Sellos Sagrados', url: seals.url, kind: 'seals' as const }
      : { title: 'El Plan de Activación Sagrada de 90 Días', url: activation.url, kind: 'plan' as const }]),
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
const abs = (path: string) => new URL(path, SITE_URL).href;

function esBumpsSection(bumps: readonly { id: string; name: string; copy?: string }[]): string {
  if (!bumps.length) return '';
  const packages = bumps.map((b) => {
    const files = ES_BUMP_FILES[b.id] ?? [];
    const rows = (kind: OrderBumpFile['kind']) => files.filter((f) => f.kind === kind).map((f) =>
      `<tr><td style="padding:12px 0;border-bottom:1px solid #e6d3a3;word-break:break-word"><p style="margin:0 0 8px;font-size:15px;line-height:1.5;color:#2b2112"><strong>${esc(f.label)}</strong></p><a href="${esc(abs(f.url))}" style="display:inline-block;color:#8a6a1f;font-size:14px;font-weight:bold;line-height:1.6">${kind === 'PDF' ? 'Abrir / Descargar guía en PDF' : 'Escuchar / Descargar audio (MP3)'} &rarr;</a></td></tr>`,
    ).join('');
    const pdfRows = rows('PDF');
    const audioRows = rows('MP3');
    const description = b.copy ?? ES_ORDER_BUMPS.find((item) => item.id === b.id)?.copy ?? '';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #c9a24a;border-radius:6px;background:#fffaf0"><tr><td style="padding:20px">
<p style="margin:0 0 8px;font-size:12px;font-weight:bold;color:#8a6a1f">COMPLEMENTO ADQUIRIDO</p>
<h2 style="margin:0 0 12px;font-size:21px;line-height:1.4;color:#2b2112;word-break:break-word">${esc(b.name)}</h2>
${description ? `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5a492b">${esc(description)}</p>` : ''}
${pdfRows ? `<h3 style="margin:18px 0 4px;font-size:16px;color:#8a6a1f">Tu guía en PDF</h3><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pdfRows}</table>` : ''}
${audioRows ? `<h3 style="margin:22px 0 4px;font-size:16px;color:#8a6a1f">Tus audios de oración</h3><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${audioRows}</table>` : ''}
</td></tr></table>`;
  }).join('');
  return `<h2 style="margin:32px 0 8px;padding-top:24px;border-top:2px solid #c9a24a;font-size:22px;color:#8a6a1f">Tus complementos adquiridos</h2>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5a492b">Cada paquete incluye su propia guía en PDF y sus audios de oración. Abre tus archivos directamente desde este correo — no necesitas ninguna cuenta adicional.</p>
${packages}`;
}

function esFrontEmailHtml(first: string | undefined, title: string, url: string, members: string, bumps: readonly { id: string; name: string; copy?: string }[]): string {
  const hi = first ? `Hola ${esc(first)},` : 'Hola,';
  const mainHeading = bumps.length ? `<h2 style="margin:24px 0 12px;font-size:20px;color:#8a6a1f">Tu compra principal — e-book</h2>` : '';
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f6f1e7;font-family:Georgia,serif;color:#2b2112">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffaf0;border:1px solid #e6d3a3">
<h1 style="color:#8a6a1f;font-size:24px;margin:0 0 16px">Tu Semilla de Fe ha sido plantada 🌱</h1>
<p>${hi}</p>
${mainHeading}<p>Gracias por tu compra. Tu e-book <strong>${esc(title)}</strong> está listo.</p>
<p style="text-align:center;margin:28px 0"><a href="${esc(url)}" style="background:#b8902f;color:#fff;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold;display:inline-block">Descargar mi e-book</a></p>
<p style="text-align:center;margin:0 0 28px"><a href="${esc(members)}" style="background:#141a2e;color:#f3d98b;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold;display:inline-block">Abrir mi Área de Miembros</a></p>
<p style="font-size:13px">Si el botón no funciona, copia este enlace:<br><a href="${esc(url)}">${esc(url)}</a></p>
${esBumpsSection(bumps)}
<p style="font-size:13px;color:#6b5a3a">¿Tienes dudas? Responde a este correo o escribe a support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#9a8a6a">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

function esPlanEmailHtml(first: string | undefined, title: string, url: string, members: string): string {
  const hi = first ? `Querido(a) ${esc(first)},` : 'Querido(a) amigo(a),';
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0b1020;font-family:Georgia,serif;color:#e9e2cf">
<div style="max-width:560px;margin:0 auto;padding:36px 26px;background:#121a33;border:1px solid #c9a24a">
<p style="text-align:center;color:#c9a24a;letter-spacing:3px;font-size:12px;margin:0 0 10px">LAS 3 OLAS DE LA ABUNDANCIA</p>
<h1 style="color:#f3d98b;font-size:26px;text-align:center;margin:0 0 20px">Tu Activación de 90 Días ha comenzado ✨</h1>
<p>${hi}</p>
<p>Gracias de todo corazón por confiar en este camino. Tu decisión de hoy es una semilla de fe — y el Cielo nunca olvida una semilla sembrada con fe.</p>
<p>Durante los próximos 90 días, tres olas de bendición recorrerán tu vida: <strong>Abundancia</strong>, <strong>Salud</strong> y <strong>Amor</strong>. Cada día trae un versículo, un decreto matutino, una acción sencilla y una oración nocturna.</p>
<p style="font-style:italic;color:#f3d98b;border-left:3px solid #c9a24a;padding-left:12px">«El Señor te bendiga y te guarde; el Señor haga resplandecer su rostro sobre ti y tenga de ti misericordia.» — Números 6:24-25</p>
<p style="text-align:center;margin:28px 0 14px"><a href="${esc(url)}" style="background:#c9a24a;color:#0b1020;text-decoration:none;padding:14px 26px;border-radius:6px;font-weight:bold;display:inline-block">Descargar ${esc(title)}</a></p>
<p style="text-align:center;margin:0 0 26px"><a href="${esc(members)}" style="border:1px solid #c9a24a;color:#f3d98b;text-decoration:none;padding:13px 24px;border-radius:6px;font-weight:bold;display:inline-block">Abrir mi Área de Miembros</a></p>
<p>Que la prosperidad rebose en tu hogar, que la paz guarde a tu familia y que cada puerta cerrada se abra en Su nombre.</p>
<p>Con bendiciones,<br>El equipo de Time to Prosperity</p>
<p style="font-size:13px;color:#a99f86">¿El enlace no funciona? Copia este: <a style="color:#f3d98b" href="${esc(url)}">${esc(url)}</a><br>¿Tienes dudas? Responde a este correo o escribe a support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#7d7560">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

function esSanctuaryEmailHtml(first: string | undefined, members: string): string {
  const safe = esc(first || 'Amado(a)');
  const item = (t: string, d: string) => `<tr><td style="padding:10px 0;border-bottom:1px solid #3a2c1d"><b style="color:#e9b84f">${t}</b><br><span style="color:#bda98b;font-size:14px">${d}</span></td></tr>`;
  return `<!doctype html><html lang="es"><body style="margin:0;background:#130c06;font-family:Georgia,serif;color:#e9dcc6">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#130c06;padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#1c130b;border:1px solid #e9b84f;border-radius:16px;padding:32px">
<tr><td align="center" style="font-size:34px">☀️</td></tr>
<tr><td align="center"><h1 style="color:#fff;font-size:28px;margin:10px 0">Bienvenido a tu Santuario Diario, ${safe}</h1>
<p style="color:#bda98b;font-size:16px;line-height:1.6">Tus 7 días gratis han comenzado. Cada mañana, un lugar tranquilo con Dios te espera.</p></td></tr>
<tr><td><table width="100%">${item('🌅 Palabra del Amanecer', 'Un nuevo versículo y reflexión cada mañana.')}${item('🕊️ SOS del Santuario', 'Oraciones para los momentos difíciles, cuando las necesites.')}${item('📖 Diario de Oraciones Respondidas', 'Escribe tus oraciones y recuerda cada respuesta.')}${item('🎧 Tu Bóveda Privada', 'Audios de oración para la paz, la familia y la provisión.')}</table></td></tr>
<tr><td align="center" style="padding:26px 0 10px"><a href="${esc(members)}" style="background:#e9b84f;color:#1a1006;text-decoration:none;font-weight:bold;padding:15px 30px;border-radius:10px;display:inline-block;font-family:Arial,sans-serif">Entrar en mi Santuario</a></td></tr>
<tr><td align="center" style="color:#e9b84f;font-style:italic;font-size:15px;padding-top:14px">«Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.» — Mateo 11:28</td></tr>
<tr><td align="center" style="color:#8d7b62;font-size:12px;padding-top:20px;font-family:Arial,sans-serif">0 USD hoy y después 19 USD al mes. Puedes cancelar en cualquier momento antes del día 7 sin pagar nada. ¿Tienes dudas? Responde a este correo o escribe a support@timetoprosperity.com.</td></tr>
</table></td></tr></table></body></html>`;
}

function esSealsEmailHtml(first: string | undefined, url: string, members: string): string {
  const hi = first ? `Querido(a) ${esc(first)},` : 'Querido(a) amado(a),';
  return `<!doctype html><html lang="es"><body style="margin:0;background:#130c06;font-family:Georgia,serif;color:#e9dcc6">
<div style="max-width:560px;margin:0 auto;padding:36px 26px;background:#1c130b;border:1px solid #e9b84f;border-radius:16px">
<p style="text-align:center;font-size:34px;margin:0">🛡️</p>
<p style="text-align:center;color:#e9b84f;letter-spacing:3px;font-size:12px;margin:8px 0">ESCUDO CELESTIAL</p>
<h1 style="color:#fff;font-size:26px;text-align:center;margin:0 0 20px">Tus 7 Sellos Sagrados ya están activados</h1>
<p>${hi}</p>
<p>Gracias por tu fe. A partir de hoy, los 7 Sellos Sagrados de Protección Divina están sobre ti, tu hogar y tu familia.</p>
<p style="font-style:italic;color:#e9b84f;border-left:3px solid #e9b84f;padding-left:12px">«Con sus plumas te cubrirá, y debajo de sus alas estarás seguro; escudo y adarga es su verdad.» — Salmo 91:4</p>
<p style="text-align:center;margin:28px 0 14px"><a href="${esc(url)}" style="background:#e9b84f;color:#1a1006;text-decoration:none;padding:14px 26px;border-radius:8px;font-weight:bold;display:inline-block">Descargar Los 7 Sellos Sagrados</a></p>
<p style="text-align:center;margin:0 0 26px"><a href="${esc(members)}" style="border:1px solid #e9b84f;color:#e9b84f;text-decoration:none;padding:13px 24px;border-radius:8px;font-weight:bold;display:inline-block">Entrar en mi Santuario</a></p>
<p>Que cada sello guarde tus pasos, que ninguna arma forjada contra ti prospere y que Su paz descanse sobre tu casa.</p>
<p>Con bendiciones,<br>El equipo de Time to Prosperity</p>
<p style="font-size:13px;color:#8d7b62">¿El enlace no funciona? Copia este: <a style="color:#e9b84f" href="${esc(url)}">${esc(url)}</a><br>¿Tienes dudas? Responde a este correo o escribe a support@timetoprosperity.com.</p>
<p style="font-size:12px;color:#7d7560">JARIK.CO · timetoprosperity.com</p>
</div></body></html>`;
}

export function esDelivery(planId: string, name: string | null, bumps: readonly { id: string; name: string; copy?: string }[] = []) {
  const product = ES_DELIVERY_PRODUCTS[planId];
  if (!product) return null;
  const first = (name ?? '').trim().split(/\s+/)[0];
  const members = abs(ES_CHECKOUT_PATHS.members);
  if (product.kind === 'sanctuary') {
    return { title: product.title, subject: 'Bienvenido a tu Santuario Diario ☀️', html: esSanctuaryEmailHtml(first, members) };
  }
  const url = abs(product.url!);
  if (product.kind === 'plan') {
    return { title: product.title, subject: 'Tu Plan de Activación de 90 Días está listo 🙏', html: esPlanEmailHtml(first, product.title, url, members) };
  }
  if (product.kind === 'seals') {
    return { title: product.title, subject: 'Tu Escudo Celestial está activado — Los 7 Sellos Sagrados 🛡️', html: esSealsEmailHtml(first, url, members) };
  }
  return { title: product.title, subject: `Tu e-book está listo: ${product.title}`, html: esFrontEmailHtml(first, product.title, url, members, bumps) };
}
