import { expect, test } from '@playwright/test';

const pages = ['/', '/features', '/how-it-works', '/docs', '/download'];

test('public routes load directly with usable layouts and search metadata', async ({ page, request }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const canonicals: string[] = [];
    for (const path of pages) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
        if (!canonical) throw new Error('Missing canonical URL for ' + path);
        const url = new URL(canonical);
        expect(url.pathname).toBe(path);
        canonicals.push(url.href);
    }
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    for (const url of canonicals) expect(xml).toContain('<loc>' + url + '</loc>');
    expect(xml).not.toContain('/dashboard');
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain(new URL('/sitemap.xml', canonicals[0]).href);
    expect((await request.get('/missing-sentinel-page')).status()).toBe(404);
    expect(errors).toEqual([]);
});

test('visitor can review, apply and undo a sample move, then open setup', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Try the demo' }).click();
    await page.getByRole('checkbox', { name: 'Move May invoice.pdf' }).uncheck();
    await page.getByRole('checkbox', { name: 'Move Coastline.jpg' }).uncheck();
    await expect(page.getByRole('button', { name: 'Apply 0 moves' })).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Move Project notes.txt' }).check();
    await page.getByRole('button', { name: 'Apply 1 move' }).click();
    await expect(page.getByRole('status')).toHaveText('1 sample file moved');
    await expect(page.getByText('Moved to Notes')).toBeVisible();
    await page.getByRole('button', { name: 'Undo moves' }).click();
    await expect(page.getByRole('status')).toHaveText('1 of 3 selected');
    await page.locator('header.site-header').getByRole('link', { name: 'Get Sentinel' }).click();
    await expect(page).toHaveURL(/\/download\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('dashboard opens at the token gate and opts out of indexing', async ({ page }) => {
    expect((await page.goto('/dashboard'))?.status()).toBe(200);
    await expect(page.getByLabel('Local access token')).toBeVisible();
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
});
