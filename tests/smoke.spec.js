// Smoke tests: the page loads, picks a race, and nothing errors.
const { test, expect } = require('@playwright/test');
const { install } = require('./fake-wikipedia');

test('loads, picks a start and a target, no console errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await install(page);
  await page.goto('/');
  await expect(page).toHaveTitle(/Rabbit Hole/);
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  await expect(page.locator('#note')).toBeEmpty();
  const hrefs = await page.locator('.card a.go').evaluateAll((as) => as.map((a) => a.href));
  for (const h of hrefs) expect(h).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
  await expect(page.locator('#spin')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('site files are served: favicon, share image, robots, sitemap, 404', async ({ request }) => {
  for (const f of ['/favicon.svg', '/og.png', '/apple-touch-icon.png', '/robots.txt', '/sitemap.xml', '/fonts/arimo.woff2', '/fonts/tinos-400.woff2', '/fonts/tinos-700.woff2']) {
    expect((await request.get(f)).status(), f).toBe(200);
  }
  const missing = await request.get('/no-such-page');
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain('Too far down the hole');
});
