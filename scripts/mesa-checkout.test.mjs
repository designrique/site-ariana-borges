import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import create from '../.server/api/create-checkout.js';
import verify from '../.server/api/verify-payment.js';

// Only the upstream network is mocked. These are synthetic fixtures, not a payment.
const dir = await mkdtemp(path.resolve('.mesa-test-'));
process.env.MESA_ORDERS_DIR = dir;
process.env.MESA_PUBLIC_ORIGIN = 'https://previa-mesa.arianaborges.com';
process.env.MESA_CHECKOUT_ENABLED = '1';
process.env.BREVO_API_KEY = 'mock-not-a-secret';
const groupUrl = 'https://chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV?s=sh&p=a&iam=2';
process.env.MESA_WHATSAPP_GROUP_URL = groupUrl;
let calls = [];
let paid = false, success = true, amount = 69800, providerFails = false, badUrl = false, emailTimeout = false;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body);
  calls.push({ url: String(url), body });
  if (providerFails) return new Response('{}', { status: 503 });
  if (String(url).endsWith('/links')) return Response.json({ url: badUrl ? 'https://evil.example/checkout' : `https://checkout.infinitepay.io/institutoarianaborges/${body.order_nsu}` });
  if (String(url).endsWith('/payment_check')) return Response.json({ success, paid, amount, paid_amount: amount + 300, installments: 1 });
  if (String(url).includes('brevo.com')) { if (emailTimeout) throw new TypeError('Simulated upstream timeout'); return Response.json({ messageId: 'mock-message' }); }
  assert.fail('Unexpected outbound URL: ' + url);
};
async function call(handler, body, method = 'POST') {
  const res = { code: 200, status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, headers: { origin: process.env.MESA_PUBLIC_ORIGIN, 'content-type': 'application/json' } }, res);
  return res;
}
const customer = { name: 'Cliente de teste', email: 'fixture@example.invalid' };
const product = 'mesa-salomao-2026';

test('Mesa: preço fixo, identidade persistida, validação, isolamento e idempotência', async () => {
  try {
    const initialCwd = process.cwd();
    const publicStorage = path.join(initialCwd, 'dist', path.basename(dir) + '-storage-review');
    try {
      process.chdir(dir);
      process.env.MESA_ORDERS_DIR = publicStorage;
      assert.equal((await call(create, { product, customer })).code, 503, 'public storage must be rejected independently of cwd');
    } finally {
      process.chdir(initialCwd);
      process.env.MESA_ORDERS_DIR = dir;
      await rm(publicStorage, { recursive: true, force: true });
    }
    const created = await call(create, { product, customer, items: [{ price: 1 }], webhookUrl: 'https://evil.example' });
    assert.equal(created.code, 200);
    assert.equal(created.data.group_url, undefined, 'creation must not disclose the group');
    assert.equal(calls[0].url, 'https://api.checkout.infinitepay.io/links');
    assert.deepEqual(calls[0].body.items, [{ description: 'Mesa de Salomão - Jornada Completa de 21 Dias', price: 69800, quantity: 1 }]);
    assert.equal(calls[0].body.webhook_url, `${process.env.MESA_PUBLIC_ORIGIN}/api/mesa-webhook`);
    assert.equal(calls[0].body.redirect_url, `${process.env.MESA_PUBLIC_ORIGIN}/mesa-de-salomao/obrigado`);
    const id = created.data.order_nsu;
    assert.match(id, /^mesa-salomao-2026-[a-f0-9-]{36}$/);
    const record = JSON.parse(await readFile(path.join(dir, id + '.json'), 'utf8'));
    assert.equal(record.product, product);
    assert.equal(record.customer.email, customer.email);
    const params = { product, order_nsu: id, slug: id, transaction_nsu: 'transaction-fixture-1' };
    const webhook = (await import('../.server/api/mesa-webhook.js')).default;
    const shared = (await import('../.server/api/webhook-infinitepay.js')).default;
    const pending = (await call(verify, params)).data;
    assert.equal(pending.paid, false);
    assert.equal(pending.group_url, undefined, 'pending must not disclose the group');
    assert.equal(calls.filter(c => c.url.includes('brevo')).length, 0);
    assert.equal((await call(webhook, { ...params, invoice_slug: id, paid: true, status: 'approved' })).code, 503);
    paid = true;
    success = false;
    assert.equal((await call(verify, params)).data.paid, false);
    success = true;
    amount = 29800;
    assert.equal((await call(webhook, { ...params, invoice_slug: id, paid: true })).code, 400);
    amount = 69800;
    assert.equal((await call(verify, { ...params, slug: 'other-invoice' })).code, 400);
    assert.equal((await call(webhook, { ...params, order_nsu: '../bad' })).code, 400);
    const unknown = id.slice(0, -1) + (id.endsWith('a') ? 'b' : 'a');
    assert.equal((await call(verify, { ...params, order_nsu: unknown })).code, 404);
    assert.equal((await call(verify, { ...params, transaction_nsu: '' })).code, 400);
    // Forged status/customer never chooses the recipient or product.
    const good = await call(shared, { ...params, invoice_slug: id, status: 'approved', customer: { email: 'attacker@example.invalid' } });
    assert.equal(good.code, 200);
    assert.equal(good.data.group_url, groupUrl, 'only verified payment receives the server group');
    const emails = calls.filter(c => c.url.includes('brevo'));
    assert.equal(emails.length, 1);
    assert.equal(emails[0].body.to[0].email, customer.email);
    assert.equal(emails[0].body.sender.email, 'nao-responda@arianaborges.com');
    assert.match(emails[0].body.subject, /Mesa de Salomão/);
    assert.ok(emails[0].body.textContent.includes(groupUrl));
    for (const invalid of ['', 'https://evil.example/group', 'javascript:alert(1)', 'https://chat.whatsapp.com.evil.example/ABCDEFGHIJKLMNOPQRSTUV', 'https://user:pass@chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV', 'https://chat.whatsapp.com:444/ABCDEFGHIJKLMNOPQRSTUV', 'https://chat.whatsapp.com/short', groupUrl + '\n']) {
      process.env.MESA_WHATSAPP_GROUP_URL = invalid;
      assert.equal((await call(verify, params)).data.group_url, undefined, 'invalid group config must fail closed');
    }
    process.env.MESA_WHATSAPP_GROUP_URL = groupUrl;
    assert.doesNotMatch(JSON.stringify(emails), /Clube do Livro|EAEoS3N7tCWKMO81NY9Uv8|Ger8AXq6rUyGxic3ijbXlf/);
    await call(webhook, { ...params, invoice_slug: id });
    assert.equal((await call(verify, params)).data.paid, true);
    assert.equal(calls.filter(c => c.url.includes('brevo')).length, 1);
    const parallel = await Promise.all([call(webhook, { ...params, invoice_slug: id }), call(webhook, { ...params, invoice_slug: id })]);
    assert.ok(parallel.every(r => [200, 409].includes(r.code)));
    assert.equal(calls.filter(c => c.url.includes('brevo')).length, 1);
    const second = await call(create, { product, customer });
    emailTimeout = true;
    const secondParams = { product, order_nsu: second.data.order_nsu, slug: second.data.order_nsu, transaction_nsu: 'transaction-fixture-2' };
    const uncertain = await call(verify, secondParams);
    assert.equal(uncertain.data.notification, 'uncertain');
    const afterTimeout = calls.filter(c => c.url.includes('brevo')).length;
    await call(verify, secondParams);
    assert.equal(calls.filter(c => c.url.includes('brevo')).length, afterTimeout);
    emailTimeout = false;
    assert.equal((await call(verify, '{')).code, 400);
    const legacy = await call(create, { items: [{ price: 29800, description: 'legacy fixture', quantity: 1 }], order_nsu: 'legacy-fixture', redirectUrl: 'https://arianaborges.com/obrigado' });
    assert.equal(legacy.code, 200);
    assert.equal(calls.at(-1).url, 'https://api.infinitepay.io/invoices/public/checkout/links');
    assert.equal(calls.at(-1).body.order_nsu, 'legacy-fixture');
    assert.equal((await call(shared, { _test: true, amount: 29800 })).data.test_mode, true);
    providerFails = true;
    assert.equal((await call(create, { product, customer })).code, 502);
    providerFails = false;
    badUrl = true;
    assert.equal((await call(create, { product, customer })).code, 502);
    badUrl = false;
    assert.equal((await call(create, { product, customer: { email: '' } })).code, 400);
    assert.equal((await call(create, '{')).code, 400);
    assert.equal((await call(create, { product }, 'GET')).code, 405);
    let limited = false;
    for (let n = 0; n < 25; n++) {
      const attempt = await call(create, { product, customer });
      if (attempt.code === 429) { limited = true; break; }
    }
    assert.equal(limited, true, 'creation must have a server-side rate cap');
    const reloaded = (await import('../.server/api/create-checkout.js?reload=fixture')).default;
    assert.equal((await call(reloaded, { product, customer })).code, 429, 'rate cap must survive the server hot-import pattern');
    process.env.MESA_CHECKOUT_ENABLED = '0';
    const before = calls.length;
    assert.equal((await call(create, { product, customer })).code, 503);
    assert.equal(calls.length, before);
    console.log('Verified fixture orders:', (await readdir(dir)).filter(n => n.endsWith('.json')).length);
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});
