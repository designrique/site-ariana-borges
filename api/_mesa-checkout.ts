import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mesaCheckoutUrl } from '../src/lib/mesaCheckoutUrl';

export const MESA_PRODUCT = 'mesa-salomao-2026';
export const MESA_PREFIX = `${MESA_PRODUCT}-`;
const HANDLE = 'institutoarianaborges';
const PRICE = 69800;
const DESCRIPTION = 'Mesa de Salomão - Jornada Completa de 21 Dias';
const API = 'https://api.checkout.infinitepay.io';
const ORDER_RE = /^mesa-salomao-2026-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
class MesaError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function directory(): string {
  const dir = process.env.MESA_ORDERS_DIR;
  // Handlers are bundled under .server/api; static files live at the project dist, not process.cwd().
  const publicDir = path.resolve(fileURLToPath(new URL('../../dist/', import.meta.url)));
  if (!dir || !path.isAbsolute(dir) || path.resolve(dir) === publicDir || path.resolve(dir).startsWith(publicDir + path.sep)) {
    throw new MesaError(503, 'Persistência da Mesa não configurada.');
  }
  return dir;
}
function orderPath(id: string): string {
  if (!ORDER_RE.test(id)) throw new MesaError(400, 'Pedido da Mesa inválido.');
  return path.join(directory(), id + '.json');
}
async function load(id: string): Promise<any> {
  try { return JSON.parse(await readFile(orderPath(id), 'utf8')); }
  catch (error: any) {
    if (error.code === 'ENOENT') throw new MesaError(404, 'Pedido não encontrado.');
    throw error;
  }
}
async function save(order: any) {
  const file = orderPath(order.id);
  const temp = file + '.' + randomUUID();
  await writeFile(temp, JSON.stringify(order), { mode: 0o600, flag: 'wx' });
  await rename(temp, file);
}
async function provider(endpoint: string, payload: any) {
  try {
    const response = await fetch(API + endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Upstream refused request');
    return await response.json();
  } catch { throw new MesaError(502, 'Não foi possível consultar a InfinitePay. Tente novamente.'); }
}
function customerInput(input: any) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (name.length < 2 || name.length > 120 || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    throw new MesaError(400, 'Informe nome e e-mail válidos.');
  }
  return { name, email };
}
export async function mesaCreate(body: any, req: any) {
  if (process.env.MESA_CHECKOUT_ENABLED !== '1') throw new MesaError(503, 'Checkout da Mesa ainda não habilitado.');
  const origin = process.env.MESA_PUBLIC_ORIGIN;
  if (!['https://arianaborges.com', 'https://mesa.arianaborges.com', 'https://previa-mesa.arianaborges.com'].includes(origin || '')) {
    throw new MesaError(503, 'Origem pública da Mesa não configurada.');
  }
  if (req.headers?.origin && ![origin, 'https://arianaborges.com', 'https://mesa.arianaborges.com'].includes(req.headers.origin)) throw new MesaError(403, 'Origem não permitida.');
  const customer = customerInput(body.customer);
  // ponytail: global 20/min creation cap per process; use edge per-client limits when traffic grows.
  const bucketKey = Symbol.for('ariana.mesa.checkout.rate');
  const shared = globalThis as any;
  const now = Date.now();
  const recent = (shared[bucketKey] || []).filter((time: number) => now - time < 60000);
  if (recent.length >= 20) throw new MesaError(429, 'Muitas solicitações. Aguarde um minuto e tente novamente.');
  shared[bucketKey] = [...recent, now];
  const id = MESA_PREFIX + randomUUID();
  const dir = directory();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const order: any = { id, product: MESA_PRODUCT, amount: PRICE, customer, createdAt: new Date().toISOString(), paid: false };
  // Persist before the request: a provider timeout must not erase the order reference.
  await writeFile(orderPath(id), JSON.stringify(order), { flag: 'wx', mode: 0o600 });
  const data = await provider('/links', {
    handle: HANDLE, order_nsu: id, items: [{ description: DESCRIPTION, price: PRICE, quantity: 1 }],
    redirect_url: origin + '/mesa-de-salomao/obrigado', webhook_url: origin + '/api/mesa-webhook', customer,
  });
  let url: URL;
  try { url = mesaCheckoutUrl(data.url || data.checkout_url); }
  catch { throw new MesaError(502, 'Destino de checkout inválido.'); }
  // Encrypted links expose no invoice slug; bind it only after payment_check succeeds.
  const slug = url.pathname.match(/^\/institutoarianaborges\/([a-zA-Z0-9_-]{1,160})\/?$/)?.[1];
  if (slug) order.slug = slug;
  order.checkout_url = url.href;
  await save(order);
  return { checkout_url: order.checkout_url, order_nsu: id };
}
function mesaGroupUrl(): string | undefined {
  const raw = process.env.MESA_WHATSAPP_GROUP_URL;
  if (!raw || raw !== raw.trim()) return;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && url.hostname === 'chat.whatsapp.com' && !url.username && !url.password && !url.port && /^\/[A-Za-z0-9]{22}$/.test(url.pathname)) return raw;
  } catch { /* Invalid configuration must not release an arbitrary destination. */ }
}
async function notify(order: any) {
  const key = process.env.BREVO_API_KEY;
  const groupUrl = mesaGroupUrl();
  if (!key || ['sent', 'sending', 'uncertain'].includes(order.notification)) return;
  // ponytail: durable claim avoids duplicate emails on replay; crash in sending needs manual reconciliation.
  order.notification = 'sending';
  await save(order);
  try {
    const result = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'api-key': key },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        sender: { name: 'Instituto Ariana Borges', email: 'nao-responda@arianaborges.com' },
        to: [order.customer], subject: 'Pagamento confirmado: Mesa de Salomão',
        textContent: 'Seu pagamento da Mesa de Salomão, Jornada Completa de 21 Dias, foi confirmado. Período: 21/12/2026 a 10/01/2027. Para orientações de acesso, fale com o Instituto Ariana Borges: https://wa.me/558199878407 . Pedido: ' + order.id + (groupUrl ? '\n\nEntre no grupo de WhatsApp da Mesa de Salomão: ' + groupUrl : ''),
      }),
    });
    if (!result.ok) { order.notification = 'failed'; throw new Error('Email provider refused'); }
    order.notification = 'sent';
  } catch {
    // Timeout may mean delivered: do not resend an ambiguous email automatically.
    if (order.notification !== 'failed') order.notification = 'uncertain';
  }
  await save(order);
  if (order.notification === 'failed') throw new MesaError(502, 'Pagamento confirmado; notificação pendente de reenvio.');
}
const sheetJobsKey = Symbol.for('ariana.mesa.sheet.jobs');
function sheetsConfigured() {
  return process.env.MESA_SHEETS_URL === 'http://100.101.198.46:9148/mesa-paid' && (process.env.MESA_SHEETS_TOKEN || '').length >= 32;
}
function scheduleMesaSheet(id: string, delay = 0) {
  if (!sheetsConfigured() || !ORDER_RE.test(id)) return;
  const shared = globalThis as any;
  const jobs: Map<string, ReturnType<typeof setTimeout> | null> = shared[sheetJobsKey] ||= new Map();
  if (jobs.has(id)) return;
  const timer = setTimeout(async () => {
    jobs.set(id, null);
    let locked = false, retry = false, order: any;
    let lock: string | undefined;
    try {
      lock = orderPath(id) + '.lock';
      await mkdir(lock); locked = true;
      order = await load(id);
      if (order.paid !== true || order.product !== MESA_PRODUCT || order.amount !== PRICE || order.sheetSync === 'synced') return;
      order.sheetSync = 'pending';
      await save(order);
      await rm(lock, { recursive: true, force: true }); locked = false;
      const response = await fetch(process.env.MESA_SHEETS_URL!, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.MESA_SHEETS_TOKEN },
        body: JSON.stringify({ id: order.id, product: order.product, paid: order.paid, amount: order.amount, customer: order.customer, createdAt: order.createdAt, transaction: order.transaction, slug: order.slug, notification: order.notification }),
      });
      if (!response.ok) throw new Error('Sheet relay unavailable');
      const result = await response.json();
      if (result.synced !== true || result.order_id !== id) throw new Error('Sheet acknowledgment mismatch');
      // Keep network IO outside the payment lock; re-read before updating sync metadata.
      await mkdir(lock); locked = true;
      order = await load(id);
      order.sheetSync = 'synced';
      order.sheetSyncedAt = new Date().toISOString();
      await save(order);
    } catch (error: any) {
      retry = !(error instanceof MesaError && error.status === 404);
      if (order && locked) {
        order.sheetSync = 'pending';
        try { await save(order); } catch { /* paid remains durable; startup recovery retries without a marker. */ }
      }
      if (error.code !== 'EEXIST') console.error('Mesa sheet sync pending', id, error.name);
    } finally {
      if (locked && lock) { try { await rm(lock, { recursive: true, force: true }); } catch { console.error('Mesa sheet lock cleanup pending', id); } }
      jobs.delete(id);
      // ponytail: durable paid orders + one timer per ID; retry only failed events, never poll payments.
      if (retry) scheduleMesaSheet(id, 30000);
    }
  }, delay);
  timer.unref();
  jobs.set(id, timer);
}
export async function resumeMesaSheets() {
  if (!sheetsConfigured()) return;
  let files: string[];
  try { files = await (await import('node:fs/promises')).readdir(directory()); }
  catch (error: any) { if (error.code === 'ENOENT') return; throw error; }
  for (const file of files) {
    const id = file.replace(/\.json$/, '');
    if (!file.endsWith('.json') || !ORDER_RE.test(id)) continue;
    try {
      const order = await load(id);
      if (order.paid === true && order.product === MESA_PRODUCT && order.amount === PRICE && order.sheetSync !== 'synced') scheduleMesaSheet(id);
    } catch { console.error('Mesa sheet recovery skipped an unreadable order', id); }
  }
}
export async function mesaVerify(body: any) {
  const id = body.order_nsu;
  const slug = body.slug ?? body.invoice_slug;
  const transaction = body.transaction_nsu;
  if (typeof id !== 'string' || typeof slug !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(slug) || typeof transaction !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(transaction)) {
    throw new MesaError(400, 'Dados de confirmação inválidos.');
  }
  const order = await load(id);
  if (order.product !== MESA_PRODUCT || order.amount !== PRICE || (order.slug && order.slug !== slug) || (!order.slug && !order.checkout_url) || (order.transaction && order.transaction !== transaction)) {
    throw new MesaError(400, 'Fatura não corresponde ao pedido da Mesa.');
  }
  const lock = orderPath(id) + '.lock';
  try { await mkdir(lock); }
  catch (error: any) {
    if (error.code === 'EEXIST') throw new MesaError(409, 'Confirmação em andamento. Tente novamente.');
    throw error;
  }
  let queueSheet = false;
  try {
    const current = await load(id);
    if ((current.slug && current.slug !== slug) || (current.transaction && current.transaction !== transaction)) throw new MesaError(400, 'Transação não corresponde ao pedido.');
    // Webhooks have no signature. Never trust a paid/status flag from the request.
    const checked = await provider('/payment_check', { handle: HANDLE, order_nsu: id, transaction_nsu: transaction, slug });
    if (checked.success !== true || checked.paid !== true) return { success: false, paid: false, product: MESA_PRODUCT };
    if (checked.amount !== PRICE) throw new MesaError(400, 'Valor confirmado não corresponde à jornada.');
    current.paid = true;
    current.slug = slug;
    current.transaction = transaction;
    await save(current);
    queueSheet = true;
    await notify(current);
    const groupUrl = mesaGroupUrl();
    return { success: true, paid: true, product: MESA_PRODUCT, amount: PRICE, notification: current.notification || 'not_configured', ...(groupUrl ? { group_url: groupUrl } : {}) };
  } finally {
    await rm(lock, { recursive: true, force: true });
    if (queueSheet) scheduleMesaSheet(id);
  }
}
export async function mesaResponse(res: any, task: () => Promise<any>) {
  try { return res.status(200).json(await task()); }
  catch (error: any) {
    return res.status(error instanceof MesaError ? error.status : 500).json({ error: error instanceof MesaError ? error.message : 'Erro interno ao processar a Mesa.' });
  }
}
export async function mesaWebhook(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  return mesaResponse(res, async () => {
    let body;
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
    catch { throw new MesaError(400, 'JSON inválido.'); }
    if (!body || typeof body !== 'object') throw new MesaError(400, 'Payload inválido.');
    const checked = await mesaVerify(body);
    if (!checked.paid) throw new MesaError(503, 'Pagamento ainda não confirmado. Tente novamente.');
    return checked;
  });
}