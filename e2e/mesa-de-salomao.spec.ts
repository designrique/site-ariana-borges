import { test, expect } from '@playwright/test';

const paragraphs = [
  'Olá, Alma em Evolução,',
  'Você sente que, por mais que se esforce, existe uma barreira invisível travando os seus passos?',
  'Muitas pessoas vivem sob o peso de maldições instaladas, inveja acumulada ou laços espirituais que impedem qualquer tentativa de evolução. É o ciclo exaustivo de "nadar para morrer na praia".',
  'Se as portas se fecham sem explicação, isso não é falta de sorte. É um bloqueio frequencial que exige uma intervenção profunda.',
  'A Mesa de Salomão utiliza a sabedoria ancestral e a geometria sagrada para realizar uma limpeza de quebra de maldição, atuando em:',
  'Dissolução de pragas e demandas espirituais;',
  'Quebra de padrões de escassez hereditária;',
  'Abertura total de caminhos profissionais e pessoais.',
  'Você não nasceu para carregar fardos que não são seus. A abundância é o seu estado natural.',
];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== '127.0.0.1' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) return route.abort();
    return route.continue();
  });
});

for (const width of [320, 390, 768, 1440]) {
  test(`navegação e conteúdo em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Conhecer a Mesa de Salomão' });
    await expect(link).toHaveAttribute('href', '/mesa-de-salomao');
    expect(await page.getByRole('heading', { name: 'Nossas Frentes de Atuação' }).evaluate((el, node) => !!(el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING), await link.elementHandle())).toBe(true);
    await link.focus();
    await expect(link).toBeFocused();
    expect(await link.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('http://127.0.0.1:4184/mesa-de-salomao');
    await expect(page.getByRole('heading', { name: 'Sente que a sua vida foi "amarrada"?' })).toBeVisible();
    for (const paragraph of paragraphs) await expect(page.getByText(paragraph, { exact: true })).toBeVisible();
    await expect(page.locator('nav')).toBeVisible();
    expect(await page.getByRole('img', { name: 'Imagem da Mesa de Salomão' }).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await page.reload())?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Sente que a sua vida foi "amarrada"?' })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar para a home' }).click();
    await expect(page).toHaveURL('http://127.0.0.1:4184/');
    expect(errors).toEqual([]);
  });
}

for (const method of ['mouse', 'teclado'] as const) {
  test(`início da página fica visível após navegação por ${method}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/');
    const link = page.getByRole('link', { name: 'Conhecer a Mesa de Salomão' });
    await link.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (method === 'mouse') await link.click();
    else { await link.focus(); await page.keyboard.press('Enter'); }
    await expect(page).toHaveURL('http://127.0.0.1:4184/mesa-de-salomao');
    const heading = page.getByRole('heading', { name: 'Sente que a sua vida foi "amarrada"?' });
    await expect(heading).toBeVisible();
    await expect.poll(async () => heading.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(await page.locator('nav').evaluate(el => el.getBoundingClientRect().bottom));
    expect(context.pages()).toHaveLength(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('acesso direto e reload mantêm título e largura', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  expect((await page.goto('/mesa-de-salomao'))?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Sente que a sua vida foi "amarrada"?' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await page.reload())?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Sente que a sua vida foi "amarrada"?' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
