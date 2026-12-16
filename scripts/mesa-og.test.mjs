import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

const title = 'Mesa de Salomão | 21 dias com Ariana Borges';
const description = 'Uma jornada de 21 dias de autoconhecimento e expansão com Ariana Borges, com acompanhamento diário. De 21/12/2026 a 10/01/2027.';
const canonical = 'https://arianaborges.com/mesa-de-salomao';
const image = 'https://arianaborges.com/og-mesa-de-salomao.jpg';
const meta = (html, key) => [...html.matchAll(new RegExp(`<meta\\b[^>]*(?:property|name)="${key}"[^>]*content="([^"]*)"`, 'g'))].map(m => m[1]);

test('Mesa OG: crawler sem JS recebe capa e descrição específicas, sem mudar outras rotas', async () => {
  const server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: '4197', MESA_PREVIEW_ONLY: '1', MESA_CHECKOUT_ENABLED: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const stopped = once(server, 'exit');
  let errors = '';
  server.stderr.on('data', chunk => errors += chunk);
  try {
    await Promise.race([once(server.stdout, 'data'), stopped.then(() => { throw Error('Server exited: ' + errors); }), new Promise((_, reject) => { const timer = setTimeout(() => reject(Error('Server startup timeout')), 15000); timer.unref(); })]);
    const origin = 'http://127.0.0.1:4197';
    for (const route of ['/mesa-de-salomao', '/mesa-de-salomao/', '/mesa-de-salomao?utm_source=whatsapp']) {
      const response = await fetch(origin + route, { headers: { 'User-Agent': 'facebookexternalhit/1.1' } });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
      const html = await response.text();
      assert.equal(html.match(/<title[^>]*>(.*?)<\/title>/)?.[1], title);
      for (const key of ['description', 'og:description', 'twitter:description']) assert.deepEqual(meta(html, key), [description]);
      for (const key of ['og:title', 'twitter:title']) assert.deepEqual(meta(html, key), [title]);
      for (const key of ['og:image', 'og:image:secure_url', 'twitter:image']) assert.deepEqual(meta(html, key), [image]);
      assert.deepEqual(meta(html, 'og:url'), [canonical]);
      assert.deepEqual(meta(html, 'og:image:width'), ['1200']);
      assert.deepEqual(meta(html, 'og:image:height'), ['630']);
      assert.deepEqual(meta(html, 'og:image:type'), ['image/jpeg']);
      assert.deepEqual(meta(html, 'og:locale'), ['pt_BR']);
      assert.deepEqual(meta(html, 'twitter:card'), ['summary_large_image']);
      assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
      assert.ok(!html.includes('chat.whatsapp.com/'));
      assert.ok(!html.includes('Instituto Ariana Borges | Terapias e Formações'));
    }
    const asset = await fetch(origin + '/og-mesa-de-salomao.jpg');
    assert.equal(asset.headers.get('content-type'), 'image/jpeg');
    const bytes = Buffer.from(await asset.arrayBuffer());
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.deepEqual(bytes, await readFile('public/og-mesa-de-salomao.jpg'));
    for (const [route, file] of [['/', 'index.html'], ['/kundalini-natal', 'kundalininatal.html'], ['/mesa-de-salomao/obrigado', 'index.html']]) {
      const response = await fetch(origin + route);
      assert.equal(await response.text(), await readFile('dist/' + file, 'utf8'), `unrelated route changed: ${route}`);
    }
  } finally {
    server.kill();
    await stopped;
  }
});
