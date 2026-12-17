import { test, expect } from '@playwright/test';

const title = 'Liberte-se e Abra seus Caminhos com a Mesa de Salomão';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    return u.hostname === '127.0.0.1' && !u.pathname.startsWith('/api/') && !u.pathname.startsWith('/.netlify/') ? route.continue() : route.abort();
  });
});

for (const width of [320, 390, 768, 1440]) {
  test(`landing histórica recuperada em ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/');
    const refuseCookies = page.getByRole('button', { name: 'Recusar', exact: true });
    if (await refuseCookies.isVisible()) await refuseCookies.click();
    await page.getByRole('link', { name: 'Conhecer a Mesa de Salomão' }).click();
    await expect(page).toHaveURL(/\/mesa-de-salomao$/);
    const heading = page.getByRole('heading', { name: title });
    await expect(heading).toBeVisible();
    const heroImage = page.getByRole('img', { name: 'Mesa de Salomão com círculos e símbolos dourados' });
    await expect(heroImage).toHaveAttribute('src', '/mesa-de-salomao-mandala.jpeg');
    await expect.poll(() => heroImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1024);
    const arianaPhoto = page.getByRole('img', { name: 'Ariana Borges', exact: true });
    await expect(arianaPhoto).toHaveAttribute('src', '/perfil-ariana-borges.webp');
    await expect.poll(() => arianaPhoto.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1280);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(await heading.evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(112);
    await expect(page.getByRole('status')).toContainText('Prévia histórica');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    for (const name of ['A Estrutura da Transformação', 'Quebra de Maldição', 'Abre Caminho', 'Investimento em Você', 'Jornada Completa']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    await expect(page.locator('body')).not.toContainText('Elaine Ourives');
    await expect(page.locator('body')).not.toContainText('Max Tovar');
    await expect(page.locator('body')).not.toContainText('Minha promessa');
    await expect(page.locator('body')).toContainText('Minha proposta é guiar você');
    const investmentHeading = page.getByRole('heading', { name: 'Investimento em Você', exact: true });
    const investmentPeriod = page.getByText('Jornada de 21/12/2026 a 10/01/2027.', { exact: true });
    expect(await investmentHeading.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(width >= 768 ? 60 : 48);
    expect(await investmentHeading.evaluate(e => parseInt(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(700);
    expect(await investmentPeriod.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(width >= 768 ? 24 : 20);
    expect(await investmentPeriod.evaluate(e => parseInt(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(600);
    const durationLabel = page.getByText('Dias Totais', { exact: true });
    const durationNumber = durationLabel.locator('..').getByText('21', { exact: true });
    expect(await durationNumber.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(width >= 768 ? 96 : 72);
    expect(await durationNumber.evaluate(e => parseInt(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(700);
    expect(await durationLabel.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
    const benefit = page.getByText('Mantém sua vibração elevada durante as 24h', { exact: true });
    expect(await benefit.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(width >= 768 ? 24 : 20);
    expect(await benefit.evaluate(e => parseInt(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(600);
    await expect(page.getByRole('img', { name: 'Preview Aula', exact: true })).toHaveCount(0);
    await expect(page.getByText('Gravação exclusiva da sintonização enviada diariamente', { exact: true })).toBeVisible();
    await expect(page.locator('img[src*="picsum.photos"]')).toHaveCount(0);
    await expect(page.getByText('R$698,00', { exact: true }).filter({ visible: true })).toHaveCount(1);
    await expect(page).toHaveTitle(/Mesa de Salomão \| 21 dias com Ariana Borges/);
    await expect(page.locator('meta[property="og:image"]').last()).toHaveAttribute('content', 'https://arianaborges.com/og-mesa-de-salomao.jpg');
    await expect(page.locator('time[datetime="2026-12-21"]').first()).toHaveText('21/12/2026');
    await expect(page.locator('time[datetime="2027-01-10"]').first()).toHaveText('10/01/2027');
    for (const obsolete of ['R$333,00', 'R$555,00', 'R$111,00', '33 dias', '33 Dias', '12 dias', '11 de dezembro', '01 de janeiro', 'Ciclo Individual', 'MAIS ESCOLHIDO']) {
      await expect(page.locator('body')).not.toContainText(obsolete);
    }
    expect(await page.locator('iframe[src*="infinitepay"], a[href*="infinitepay"], form[action]').count()).toBe(0);
    await page.getByRole('button', { name: 'Garantir Minha Vaga' }).first().click();
    const checkoutDialog = page.getByRole('dialog', { name: 'Inscrição na Mesa de Salomão' });
    await expect(checkoutDialog).toBeVisible();
    const bounds = await checkoutDialog.boundingBox();
    expect(bounds!.y).toBeGreaterThanOrEqual(0);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(900);
    await expect(checkoutDialog.getByLabel('Nome completo')).toBeVisible();
    await expect(checkoutDialog.getByLabel('E-mail')).toBeVisible();
    if (width === 390) await checkoutDialog.screenshot({ path: 'docs/evidence/mesa-checkout-390.png' });
    await checkoutDialog.getByRole('button', { name: 'Fechar inscrição' }).click();
    expect(context.pages()).toHaveLength(1);
    await expect(page).toHaveURL(/\/mesa-de-salomao$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await page.reload())?.status()).toBe(200);
    await expect(heading).toBeVisible();
    expect(errors).toEqual([]);
    for (const section of ['Quem guia sua Jornada?', 'A Estrutura da Transformação', 'Investimento em Você']) {
      await page.getByRole('heading', { name: section }).scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200); // Wait for the historical ScrollReveal transition.
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `docs/evidence/mesa-original-${width}.png`, fullPage: true });
  });
}

test('CTAs abrem formulário e erro da API permite tentar novamente, sem rede financeira real', async ({ page }) => {
  await page.goto('/mesa-de-salomao');
  const dialog = page.getByRole('dialog', { name: 'Inscrição na Mesa de Salomão' });
  for (const name of ['Inscreva-se Agora', 'Garantir Minha Vaga', 'Garanta sua vaga na Mesa de Salomão']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
  }
  let requests = 0;
  await page.route('**/api/create-checkout', async route => {
    requests++;
    expect(route.request().postDataJSON()).toEqual({ product: 'mesa-salomao-2026', customer: { name: 'Cliente Teste', email: 'fixture@example.invalid' } });
    await route.fulfill({ status: 503, json: { error: 'Checkout em validação.' } });
  });
  await page.getByRole('button', { name: 'Inscreva-se Agora', exact: true }).click();
  await dialog.getByLabel('Nome completo').fill('Cliente Teste');
  await dialog.getByLabel('E-mail').fill('fixture@example.invalid');
  await dialog.getByRole('button', { name: 'Continuar para InfinitePay' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Checkout em validação.');
  await expect(dialog.getByRole('button', { name: 'Continuar para InfinitePay' })).toBeEnabled();
  expect(requests).toBe(1);
});

for (const scenario of ['pending', 'paid', 'error', 'wrong-product'] as const) {
  test(`retorno da Mesa: ${scenario}, provedor simulado`, async ({ page }) => {
    await page.route('**/api/verify-payment', route => route.fulfill({
      status: scenario === 'error' ? 502 : 200,
      json: { success: true, paid: scenario !== 'pending', product: scenario === 'wrong-product' ? 'clube' : 'mesa-salomao-2026', amount: 69800, group_url: 'https://chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV?s=sh&p=a&iam=2' },
    }));
    await page.goto('/mesa-de-salomao/obrigado?order_nsu=fixture&slug=fixture&transaction_nsu=fixture');
    const expectedTitle = scenario === 'paid' ? 'Pagamento da Mesa de Salomão confirmado' : scenario === 'error' ? 'Não foi possível verificar o pagamento' : 'Pagamento ainda não confirmado';
    await expect(page.getByRole('heading', { name: expectedTitle, exact: true })).toBeVisible();
    if (scenario !== 'paid') await expect(page.getByRole('heading', { name: 'Pagamento da Mesa de Salomão confirmado', exact: true })).toHaveCount(0);
    if (scenario === 'paid') {
      await expect(page.getByRole('link', { name: 'Entrar no grupo da Mesa de Salomão' })).toHaveAttribute('href', 'https://chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV?s=sh&p=a&iam=2');
    } else await expect(page.locator('a[href*="chat.whatsapp.com"]')).toHaveCount(0);
  });
}

test('retorno sem parâmetros não declara compra nem dispara consulta', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/verify-payment', route => { calls++; return route.abort(); });
  await page.goto('/mesa-de-salomao/obrigado');
  await expect(page.getByRole('heading', { name: 'Dados de pagamento não informados' })).toBeVisible();
  expect(calls).toBe(0);
  await expect(page.locator('a[href*="chat.whatsapp.com"]')).toHaveCount(0);
});

test('publicação remove aviso de prévia e permite indexação somente no domínio real', async ({ page, baseURL }) => {
  await page.route('https://arianaborges.com/**', async route => {
    const url = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: baseURL + url.pathname + url.search }) });
  });
  await page.goto('https://arianaborges.com/mesa-de-salomao');
  await expect(page.getByRole('heading', { name: /Mesa de Salomão/i }).first()).toBeVisible();
  await expect(page.getByText('Prévia histórica, ainda não publicada.', { exact: true })).toHaveCount(0);
  await expect(page).not.toHaveTitle(/Prévia/);
  await expect(page.locator('meta[name=robots]').last()).toHaveAttribute('content', 'index, follow');
});

test('destino com porta não autorizada é recusado no formulário', async ({ page }) => {
  await page.route('**/api/create-checkout', route => route.fulfill({ json: { checkout_url: 'https://checkout.infinitepay.io:444/institutoarianaborges/fixture' } }));
  await page.goto('/mesa-de-salomao');
  await page.getByRole('button', { name: 'Inscreva-se Agora', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Inscrição na Mesa de Salomão' });
  await dialog.getByLabel('Nome completo').fill('Cliente Teste');
  await dialog.getByLabel('E-mail').fill('fixture@example.invalid');
  await dialog.getByRole('button', { name: 'Continuar para InfinitePay' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Destino de pagamento inválido.');
  await expect(page).toHaveURL(/\/mesa-de-salomao$/);
});

for (const destination of ['institutoarianaborges/fixture-simulated-checkout', 'institutoarianaborges?lenc=synthetic-token.v1.signature']) {
test(`formulário navega ao checkout validado: ${destination}`, async ({ page }) => {
  const url = 'https://checkout.infinitepay.io/' + destination;
  await page.route('**/api/create-checkout', route => route.fulfill({ json: { checkout_url: url } }));
  await page.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<h1>Checkout simulado, sem cobrança</h1>' }));
  await page.goto('/mesa-de-salomao');
  await page.getByRole('button', { name: 'Inscreva-se Agora', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Inscrição na Mesa de Salomão' });
  await dialog.getByLabel('Nome completo').fill('Cliente Teste');
  await dialog.getByLabel('E-mail').fill('fixture@example.invalid');
  await dialog.getByRole('button', { name: 'Continuar para InfinitePay' }).click();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole('heading', { name: 'Checkout simulado, sem cobrança' })).toBeVisible();
});
}
