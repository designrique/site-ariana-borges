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
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(await heading.evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(112);
    await expect(page.getByRole('status')).toContainText('Prévia histórica');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    for (const name of ['A Estrutura da Transformação', 'Quebra de Maldição', 'Abre Caminho', 'Investimento em Você', 'Ciclo Individual', 'Jornada Completa']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByText('R$333,00', { exact: true })).toBeVisible();
    await expect(page.getByText('R$555,00', { exact: true })).toBeVisible();
    expect(await page.locator('iframe[src*="infinitepay"], a[href*="infinitepay"], form[action]').count()).toBe(0);
    await page.getByRole('button', { name: 'Garantir Minha Vaga' }).first().click();
    expect(context.pages()).toHaveLength(1);
    await expect(page).toHaveURL(/\/mesa-de-salomao$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await page.reload())?.status()).toBe(200);
    await expect(heading).toBeVisible();
    expect(errors).toEqual([]);
    for (const section of ['Quem guia sua Jornada?', 'A Estrutura da Transformação', 'Investimento em Você', 'Histórias de Libertação']) {
      await page.getByRole('heading', { name: section }).scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200); // Wait for the historical ScrollReveal transition.
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `docs/evidence/mesa-original-${width}.png`, fullPage: true });
  });
}