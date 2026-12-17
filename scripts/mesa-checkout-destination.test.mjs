import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import create from '../.server/api/create-checkout.js';
import verify from '../.server/api/verify-payment.js';

// Synthetic provider replies only: no links, payments, emails or Sheets calls.
test('lenc checkout persists and binds invoice only after provider-confirmed payment', async () => {
  const dir = await mkdtemp(path.resolve('.mesa-destination-test-'));
  Object.assign(process.env, { MESA_ORDERS_DIR: dir, MESA_PUBLIC_ORIGIN: 'https://mesa.arianaborges.com', MESA_CHECKOUT_ENABLED: '1' });
  delete process.env.BREVO_API_KEY;
  delete process.env.MESA_SHEETS_URL;
  const originalFetch = globalThis.fetch;
  let checkout = 'https://checkout.infinitepay.io/institutoarianaborges?lenc=synthetic-token.v1.signature';
  let checked = { success: true, paid: false, amount: 69800 };
  let checks = 0;
  globalThis.fetch = async (url, opts) => {
    if (String(url).endsWith('/links')) return Response.json({ url: checkout });
    assert.equal(String(url), 'https://api.checkout.infinitepay.io/payment_check');
    assert.equal(JSON.parse(opts.body).handle, 'institutoarianaborges');
    checks++;
    return Response.json(checked);
  };
  const call = async (handler, body) => {
    const res = { code: 200, status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
    await handler({ method: 'POST', headers: { origin: process.env.MESA_PUBLIC_ORIGIN }, body }, res);
    return res;
  };
  const createOrder = () => call(create, { product: 'mesa-salomao-2026', customer: { name: 'Synthetic fixture', email: 'fixture@example.invalid' } });
  try {
    const created = await createOrder();
    assert.equal(created.code, 200, JSON.stringify(created.data));
    assert.equal(created.data.checkout_url, checkout);
    const record = () => readFile(path.join(dir, created.data.order_nsu + '.json'), 'utf8').then(JSON.parse);
    assert.equal((await record()).slug, undefined, 'handle is not invoice_slug');
    const params = { product: 'mesa-salomao-2026', order_nsu: created.data.order_nsu, slug: 'invoice-from-return', transaction_nsu: 'transaction-fixture' };
    assert.equal((await call(verify, params)).data.paid, false);
    assert.equal((await record()).slug, undefined);
    checked = { success: false, paid: true, amount: 69800 };
    assert.equal((await call(verify, params)).data.paid, false);
    checked = { success: true, paid: true, amount: 29800 };
    assert.equal((await call(verify, params)).code, 400);
    assert.equal((await record()).slug, undefined);
    checked = { success: true, paid: true, amount: 69800 };
    assert.equal((await call(verify, { ...params, slug: '' })).code, 400);
    assert.equal((await call(verify, params)).data.paid, true);
    assert.equal((await record()).slug, params.slug);
    const before = checks;
    assert.equal((await call(verify, { ...params, slug: 'other-invoice' })).code, 400);
    assert.equal((await call(verify, { ...params, transaction_nsu: 'other-transaction' })).code, 400);
    assert.equal(checks, before, 'bound identity rejects mismatches before upstream');
    assert.equal((await call(verify, params)).data.paid, true, 'replay remains idempotent');
    for (const invalid of [
      'http://checkout.infinitepay.io/institutoarianaborges?lenc=x',
      'https://checkout.infinitepay.io.evil.example/institutoarianaborges?lenc=x',
      'https://user:pass@checkout.infinitepay.io/institutoarianaborges?lenc=x',
      'https://checkout.infinitepay.io:444/institutoarianaborges?lenc=x',
      'https://checkout.infinitepay.io/other-account?lenc=x',
      'https://checkout.infinitepay.io/institutoarianaborges',
      'https://checkout.infinitepay.io/institutoarianaborges?lenc=',
      'https://checkout.infinitepay.io/institutoarianaborges-evil?lenc=x',
      'https://checkout.infinitepay.io/institutoarianaborges/a/b',
    ]) {
      checkout = invalid;
      globalThis[Symbol.for('ariana.mesa.checkout.rate')] = [];
      assert.equal((await createOrder()).code, 502, invalid);
    }
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});
