import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import create from '../.server/api/create-checkout.js';
import * as verification from '../.server/api/verify-payment.js';

const originalFetch = globalThis.fetch;
const jobsKey = Symbol.for('ariana.mesa.sheet.jobs');
async function waitFor(predicate) {
  for (let i = 0; i < 200; i++) { if (await predicate()) return; await delay(10); }
  assert.fail('asynchronous sheet synchronization did not finish');
}
function resetTimers() {
  for (const timer of globalThis[jobsKey]?.values() || []) if (timer) clearTimeout(timer);
  globalThis[jobsKey]?.clear();
}
async function call(handler, body) {
  const res = { code: 200, status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method: 'POST', body, headers: { origin: 'https://arianaborges.com' } }, res);
  return res;
}

test('Sheets: only verified payments, asynchronous failure isolation, deduplication and recovery', async () => {
  assert.equal(typeof verification.resumeMesaSheets, 'function', 'startup recovery is missing');
  const dir = await mkdtemp(path.resolve('.mesa-test-sheets-'));
  Object.assign(process.env, { MESA_ORDERS_DIR: dir, MESA_PUBLIC_ORIGIN: 'https://arianaborges.com', MESA_CHECKOUT_ENABLED: '1', MESA_SHEETS_URL: 'http://100.101.198.46:9148/mesa-paid', MESA_SHEETS_TOKEN: 'fixture-private-token-12345678901234567890', BREVO_API_KEY: '' });
  let paid = false, success = true, amount = 69800, failSheet = false, failEmail = false;
  const calls = [];
  let releaseSheet, sheetGate;
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (url.endsWith('/links')) return Response.json({ url: 'https://checkout.infinitepay.io/institutoarianaborges/' + body.order_nsu });
    if (url.endsWith('/payment_check')) return Response.json({ success, paid, amount });
    if (url.includes('brevo.com')) return new Response('{}', { status: failEmail ? 503 : 201 });
    assert.equal(url, process.env.MESA_SHEETS_URL, 'unexpected outbound request');
    assert.equal(opts.headers.Authorization, 'Bearer fixture-private-token-12345678901234567890');
    calls.push(body);
    if (sheetGate) await sheetGate;
    if (failSheet) throw new TypeError('simulated relay timeout');
    return Response.json({ synced: true, order_id: body.id });
  };
  const customer = { name: 'Cliente de teste', email: 'fixture@example.invalid' };
  const make = async () => {
    const created = await call(create, { product: 'mesa-salomao-2026', customer });
    assert.equal(created.code, 200);
    const id = created.data.order_nsu;
    return { product: 'mesa-salomao-2026', order_nsu: id, slug: id, transaction_nsu: 'transaction-fixture' };
  };
  const record = async p => JSON.parse(await readFile(path.join(dir, p.order_nsu + '.json'), 'utf8'));
  try {
    const p = await make();
    const pending = await call(verification.default, { ...p, paid: true, customer: { email: 'forged@example.invalid' } });
    assert.equal(pending.data.paid, false);
    await delay(30);
    assert.equal(calls.length, 0);
    paid = true; success = false;
    assert.equal((await call(verification.default, p)).data.paid, false);
    success = true; amount = 100;
    assert.equal((await call(verification.default, p)).code, 400);
    await delay(30); assert.equal(calls.length, 0);
    amount = 69800;
    assert.equal((await call(verification.default, { ...p, customer: { email: 'forged@example.invalid' } })).data.paid, true);
    await waitFor(async () => (await record(p)).sheetSync === 'synced');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].customer.email, customer.email);
    assert.equal(calls[0].paid, true);
    assert.equal(calls[0].amount, 69800);
    await call(verification.default, p);
    await verification.resumeMesaSheets();
    await delay(50); assert.equal(calls.length, 1);
    failSheet = true;
    const q = await make();
    const result = await call(verification.default, q);
    assert.equal(result.code, 200); assert.equal(result.data.paid, true);
    await waitFor(async () => (await record(q)).sheetSync === 'pending');
    assert.equal((await record(q)).paid, true);
    failSheet = false;
    resetTimers(); // Model process restart; the durable order must recover.
    await verification.resumeMesaSheets();
    await waitFor(async () => (await record(q)).sheetSync === 'synced');
    assert.equal(calls.filter(x => x.id === q.order_nsu).length, 2);
    process.env.BREVO_API_KEY = 'fixture'; failEmail = true;
    const e = await make();
    assert.equal((await call(verification.default, e)).code, 502);
    await waitFor(async () => (await record(e)).sheetSync === 'synced');
    assert.equal(calls.find(x => x.id === e.order_nsu).notification, 'failed');
    process.env.BREVO_API_KEY = '';
    sheetGate = new Promise(resolve => { releaseSheet = resolve; });
    const concurrent = await make();
    assert.equal((await call(verification.default, concurrent)).code, 200);
    await waitFor(() => calls.some(x => x.id === concurrent.order_nsu));
    assert.equal((await call(verification.default, concurrent)).code, 200, 'Slow Sheets must not lock payment verification');
    releaseSheet(); sheetGate = undefined;
    await waitFor(async () => (await record(concurrent)).sheetSync === 'synced');
    console.log('SHEETS_PRODUCER_OK pending=0 wrong-value=0 replay=1 retry=recovered email-failure=preserved');
  } finally {
    resetTimers(); globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});
