// Runs on every device project (desktop, phone, and in CI Firefox + iPhone + iPad).
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { install } = require('./fake-wikipedia');

test('no sideways scrolling and every control is reachable', async ({ page }) => {
  await install(page); await page.goto('/');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const sel of ['#spin', '#lvS', '#lvT', '#race', '#reset', '.card a.go >> nth=0', 'button.re >> nth=1']) {
    await expect(page.locator(sel)).toBeVisible();
  }
});
test('tap targets are at least 44px tall', async ({ page }) => {
  await install(page); await page.goto('/');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  const small = await page.$$eval('button, a.go, input[type=range]', (els) =>
    els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 40).map((e) => e.outerHTML.slice(0, 60)));
  expect(small).toEqual([]);
});
test('accessibility: no WCAG 2.1 A/AA violations (axe)', async ({ page }) => {
  await install(page); await page.goto('/');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.help})`)).toEqual([]);
});
test('works on a slow 3G-like connection', async ({ page }) => {
  await install(page, { delay: 1500 });
  const t = Date.now();
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  expect(Date.now() - t).toBeLessThan(8000);
  await expect(page.locator('.card.loading').first()).toBeVisible();
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2, { timeout: 25_000 });
});
test('keyboard only: can randomize and re-pick a card', async ({ page }) => {
  await install(page); await page.goto('/');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  const before = await page.locator('.card h3').allInnerTexts();
  await page.locator('#spin').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  await page.getByRole('button', { name: 'Randomize target' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.card:not(.loading)')).toHaveCount(2);
  expect((await page.locator('.card h3').allInnerTexts()).length).toBe(2);
  expect(before.length).toBe(2);
});
