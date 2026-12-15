// Unit tests for the page's small pure helpers (exposed read-only as window.RH).
const { test, expect } = require('@playwright/test');
const { install } = require('./fake-wikipedia');

test.beforeEach(async ({ page }) => { await install(page); await page.goto('/'); });

test('esc escapes HTML so article text cannot inject markup', async ({ page }) => {
  expect(await page.evaluate(() => RH.esc(`<img src=x onerror="a">&'`))).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
  expect(await page.evaluate(() => RH.esc(null))).toBe('');
});
test('url builds Wikipedia links with underscores and encoding', async ({ page }) => {
  expect(await page.evaluate(() => RH.url('Beyoncé Knowles'))).toBe('https://en.wikipedia.org/wiki/Beyonc%C3%A9_Knowles');
  expect(await page.evaluate(() => RH.url('AC/DC'))).toBe('https://en.wikipedia.org/wiki/AC%2FDC');
});
test('gap is zero inside a band and grows outside it', async ({ page }) => {
  const r = await page.evaluate(() => [RH.gap(500, RH.BANDS[1]), RH.gap(50, RH.BANDS[1]) > 0, RH.gap(5000, RH.BANDS[1]) > 0, RH.gap(10 ** 7, RH.BANDS[4])]);
  expect(r).toEqual([0, true, true, 0]);
});
test('bands cover every view count with no gaps or overlaps', async ({ page }) => {
  const b = await page.evaluate(() => RH.BANDS.map(([lo, hi]) => [lo, hi === Infinity ? 'inf' : hi]));
  expect(b[0][0]).toBe(0);
  for (let i = 1; i < b.length; i++) expect(b[i][0]).toBe(b[i - 1][1]);
  expect(b.at(-1)[1]).toBe('inf');
});
test('fmt shows minutes and seconds', async ({ page }) => {
  expect(await page.evaluate(() => [RH.fmt(0), RH.fmt(9_999), RH.fmt(61_000), RH.fmt(3_600_000)])).toEqual(['0:00', '0:09', '1:01', '60:00']);
});
