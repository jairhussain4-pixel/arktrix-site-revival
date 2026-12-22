import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { Route } from '@/routes/api/public/whop-webhook';
import { ES_DELIVERY_PRODUCTS, ES_BUMP_FILES, ES_EMAIL_TAG, esDelivery } from '../es-delivery';
import { ES_FRONT_TIERS, ES_UPSELL_PLANS, ES_ORDER_BUMPS } from '../es-checkout';
import { WHOP_PLANS, OFFER2_FRONT_PLANS, OFFER3_FRONT_PLANS, OFFER3_UPSELL_PLANS } from '../whop';
import { EBOOKS, SITE_URL } from '../stripe-delivery';
import { OFFER3_EBOOKS } from '../offer-3-delivery';
import { AUDIO_SRC } from '@/components/members-es/audio-sources';
import audio from '@/assets/es-delivery/01-oracion-prosperidad-ES.mp3.asset.json';

vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (o: unknown) => o }));
vi.mock('../whop', async (original) => ({ ...await original<typeof import('../whop')>(), verifyWhopSignature: vi.fn().mockResolvedValue(true) }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: () => ({ update: () => ({ eq: () => ({ is: vi.fn().mockResolvedValue({}) }) }) }) } }));
const post = (Route as unknown as { server: { handlers: { POST: (a: { request: Request }) => Promise<Response> } } }).server.handlers.POST;
const send = (type: string, data: Record<string, unknown>) => post({ request: new Request('https://timetoprosperity.com/api/public/whop-webhook', { method: 'POST', body: JSON.stringify({ type, data }) }) });
const fetchMock = vi.fn<typeof fetch>();
const emails = () => fetchMock.mock.calls.filter(([u]) => String(u).includes('api.brevo.com')).map(([, i]) => JSON.parse(String(i?.body)) as { subject: string; htmlContent: string; tags: string[] });
const pay = (plan: string, extra: Record<string, unknown> = {}) => send('payment.succeeded', { id: 'pay_es_test', variant_id: plan, customer_email: 'buyer@example.test', user: { name: 'Lucía Pérez' }, total: { amount: 47, currency: 'eur' }, metadata: { site: 'ttp', lang: 'es', utm_source: 'FB' }, ...extra });
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  for (const key of ['WHOP_WEBHOOK_SECRET','BREVO_API_KEY','WHOP_API_KEY','META_CAPI_TOKEN','UTMIFY_API_TOKEN']) vi.stubEnv(key, 'test-key');
  fetchMock.mockImplementation(async (url) => new Response(JSON.stringify(String(url).includes('/members/') ? { email: 'buyer@example.test', name: 'Lucía' } : {}), { status: 201 }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('Spanish delivery by purchased plan, not price or language flag', () => {
  it.each(Object.values(ES_FRONT_TIERS))('delivers $key front with its Spanish PDF even if charged 47 EUR', async (tier) => {
    expect((await pay(tier.planId)).status).toBe(200);
    const mail = emails(); expect(mail).toHaveLength(1);
    expect(mail[0]?.tags).toEqual([ES_EMAIL_TAG]);
    expect(mail[0]?.htmlContent).toContain(ES_DELIVERY_PRODUCTS[tier.planId]?.url);
    expect(mail[0]?.subject).toContain(tier.title);
    expect(mail[0]?.htmlContent).toContain('Hola Lucía,');
    expect(mail[0]?.htmlContent).toContain(`${SITE_URL}/es/members`);
    expect(mail[0]?.htmlContent).not.toContain(`${SITE_URL}/members"`);
    expect(mail[0]?.htmlContent).toContain('background:#fffaf0;border:1px solid #e6d3a3');
    expect(mail[0]?.htmlContent).toContain('background:#b8902f');
    expect(mail[0]?.htmlContent).toContain('Si el botón no funciona, copia este enlace:');
    for (const e of Object.values(EBOOKS)) expect(mail[0]?.htmlContent).not.toContain(`${SITE_URL}${e.file}"`);
    for (const e of Object.values(OFFER3_EBOOKS)) expect(mail[0]?.htmlContent).not.toContain(e.url);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('graph.facebook.com'))).toHaveLength(1);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('utmify.com.br'))).toHaveLength(1);
  });
  it.each(['97','147','seals'])('delivers Spanish upsell %s without looking at charged amount', async (slug) => {
    const up = ES_UPSELL_PLANS[slug]; if (!up) throw new Error('Missing plan');
    expect((await pay(up.plan)).status).toBe(200);
    expect(emails()[0]?.tags).toEqual([ES_EMAIL_TAG]);
    expect(emails()[0]?.htmlContent).toContain(ES_DELIVERY_PRODUCTS[up.plan]?.url);
    expect(emails()[0]?.htmlContent).toContain(`${SITE_URL}/es/members`);
  });
  it.each([[false,false],[true,false],[false,true],[true,true]])('delivers only selected Spanish bumps %s/%s from line item plans', async (one, two) => {
    const selected = ES_ORDER_BUMPS.filter((_b, index) => index === 0 ? one : two);
    expect((await pay(ES_FRONT_TIERS.starter.planId, { metadata: { site: 'ttp' }, line_items: selected.map((b) => ({ plan_id: b.planId })) })).status).toBe(200);
    const mail = emails(); expect(mail).toHaveLength(1);
    for (const b of ES_ORDER_BUMPS) for (const f of ES_BUMP_FILES[b.id] ?? []) {
      if (selected.includes(b)) expect(mail[0]?.htmlContent).toContain(f.url);
      else expect(mail[0]?.htmlContent).not.toContain(f.url);
    }
    if (selected.length) {
      expect(mail[0]?.htmlContent).toContain('Tu compra principal — e-book');
      expect(mail[0]?.htmlContent).toContain('Tus complementos adquiridos');
      expect(mail[0]?.htmlContent).toContain('COMPLEMENTO ADQUIRIDO');
    } else {
      expect(mail[0]?.htmlContent).not.toContain('Tus complementos adquiridos');
    }
  });
  it('supports front plan in line items and legacy selected bump metadata', async () => {
    expect((await pay(ES_ORDER_BUMPS[0].planId, { line_items: [{ plan: { id: ES_FRONT_TIERS.core.planId } }], metadata: { site: 'ttp', bump_chains_broken: 'true' } })).status).toBe(200);
    expect(emails()[0]?.htmlContent).toContain(ES_DELIVERY_PRODUCTS[ES_FRONT_TIERS.core.planId]?.url);
    expect(emails()[0]?.htmlContent).toContain(ES_BUMP_FILES['chains_broken']?.[0]?.url);
  });
  it.each([WHOP_PLANS['27']?.plan, OFFER2_FRONT_PLANS['27'], OFFER3_FRONT_PLANS['27'], WHOP_PLANS['97']?.plan, OFFER3_UPSELL_PLANS['97']])('keeps existing delivery for %s even with Spanish metadata', async (plan) => {
    if (!plan) throw new Error('Missing plan');
    expect(esDelivery(plan, null)).toBeNull();
    expect((await pay(plan)).status).toBe(200);
    expect(emails()).toHaveLength(1);
    expect(emails()[0]?.tags).not.toContain(ES_EMAIL_TAG);
    for (const p of Object.values(ES_DELIVERY_PRODUCTS)) if (p.url) expect(emails()[0]?.htmlContent).not.toContain(p.url);
  });
  it('welcomes Sanctuary at trial start only and preserves StartTrial tracking', async () => {
    const plan = ES_UPSELL_PLANS['sanctuary']?.plan; if (!plan) throw new Error('Missing plan');
    expect((await send('membership.activated', { id: 'mem_es', status: 'trialing', variant_id: plan, member_id: 'mber_test123', metadata: { site: 'ttp', lang: 'es' } })).status).toBe(200);
    expect(emails()).toHaveLength(1);
    expect(emails()[0]?.subject).toBe('Bienvenido a tu Santuario Diario ☀️');
    expect(emails()[0]?.htmlContent).toContain('19 USD al mes');
    const capi = fetchMock.mock.calls.filter(([u]) => String(u).includes('graph.facebook.com'));
    expect(JSON.parse(String(capi[0]?.[1]?.body))).toMatchObject({ data: [{ event_name: 'StartTrial' }] });
    fetchMock.mockClear(); await pay(plan); expect(emails()).toHaveLength(0);
  });
  it('keeps payment tracking even when Spanish email fails and returns a retryable failure', async () => {
    fetchMock.mockImplementation(async (u) => new Response('{}', { status: String(u).includes('api.brevo.com') ? 500 : 200 }));
    expect((await pay(ES_FRONT_TIERS.starter.planId)).status).toBe(502);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('graph.facebook.com'))).toHaveLength(1);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('utmify.com.br'))).toHaveLength(1);
  });
  it('does not send delivery for unknown plans based on lang alone', async () => {
    expect((await pay('plan_unknown', { metadata: { lang: 'es' } })).status).toBe(200);
    expect(emails()).toHaveLength(0);
  });
  it('uses owner supplied Spanish member audio', () => { expect(AUDIO_SRC.prosperity).toBe(audio.url); });
});
