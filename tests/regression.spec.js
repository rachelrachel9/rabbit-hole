// Regression tests: core behavior plus the site's design rules, so they can't quietly break.
const { test, expect } = require('@playwright/test');
const { install, viewsOf } = require('./fake-wikipedia');

const ready = (page, n = 2) => expect(page.locator('.card:not(.loading)')).toHaveCount(n);
const titles = (page) => page.locator('.card h3').allInnerTexts();

test.describe('picking', () => {
  test('sliders pick from the right popularity band', async ({ page }) => {
    await install(page); await page.goto('/'); await ready(page);
    await page.locator('#lvS').fill('0'); await page.locator('#lvS').dispatchEvent('change');
    await page.locator('#lvT').fill('4'); await page.locator('#lvT').dispatchEvent('change');
    await ready(page);
    const [s, t] = await titles(page);
    expect(viewsOf(s)).toBeLessThan(100);
    expect(viewsOf(t)).toBeGreaterThanOrEqual(100000);
    await expect(page.locator('.card .views').first()).toContainText('views in the last 30 days');
  });
  test('each slider only re-picks its own side', async ({ page }) => {
    await install(page); await page.goto('/'); await ready(page);
    const [s1, t1] = await titles(page);
    await page.locator('#lvT').fill('4'); await page.locator('#lvT').dispatchEvent('change');
    await ready(page);
    const [s2, t2] = await titles(page);
    expect(s2).toBe(s1); expect(t2).not.toBe(t1);
    await page.locator('#lvS').fill('0'); await page.locator('#lvS').dispatchEvent('change');
    await ready(page);
    const [s3, t3] = await titles(page);
    expect(t3).toBe(t2); expect(s3).not.toBe(s2);
  });
  test('the round ↻ button re-picks only its own card', async ({ page }) => {
    await install(page); await page.goto('/'); await ready(page);
    const [s1, t1] = await titles(page);
    await page.getByRole('button', { name: 'Randomize target' }).click();
    await ready(page);
    const [s2, t2] = await titles(page);
    expect(s2).toBe(s1); expect(t2).not.toBe(t1);
  });
  test('changing a slider mid-pick does not leave a stale or stuck result', async ({ page }) => {
    await install(page, { delay: 300 }); await page.goto('/');
    await page.locator('#lvS').fill('0'); await page.locator('#lvS').dispatchEvent('change');
    await page.locator('#lvS').fill('4'); await page.locator('#lvS').dispatchEvent('change');
    await ready(page);
    expect(viewsOf((await titles(page))[0])).toBeGreaterThanOrEqual(100000);
    await expect(page.locator('#spin')).toBeEnabled();
  });
});

test.describe('fallbacks and states', () => {
  test('when Wikipedia is unreachable it uses the built-in list and says so', async ({ page }) => {
    await install(page, { fail: true }); await page.goto('/'); await ready(page);
    await expect(page.locator('#note')).toContainText("couldn't be reached");
    await expect(page.locator('.card .fig.none figcaption').first()).toHaveText('No photo retrieved');
    await expect(page.locator('#lvS')).toBeDisabled();
  });
  test('article without a photo shows the rabbit hole, never a broken image', async ({ page }) => {
    await install(page, { brokenImages: true }); await page.goto('/'); await ready(page);
    await expect(page.locator('.card .fig img')).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('.card .fig.none')).toHaveCount(2);
  });
  test('loading state shows "Picking…" while waiting', async ({ page }) => {
    await install(page, { delay: 800 }); await page.goto('/');
    await expect(page.locator('.card.loading h3').first()).toHaveText('Picking…');
    await expect(page.locator('#spin')).toBeDisabled();
    await expect(page.locator('.card:not(.loading)')).toHaveCount(2, { timeout: 25_000 });
  });
});

test.describe('race clock', () => {
  test('start, stop, resume, reset', async ({ page }) => {
    await page.clock.install();
    await install(page); await page.goto('/'); await ready(page);
    const race = page.locator('#race');
    await race.click(); await expect(race).toHaveText('Stop');
    await page.clock.runFor(65_000);
    await expect(page.locator('#clock')).toHaveText('1:05');
    await race.click(); await expect(race).toHaveText('Resume');
    await page.clock.runFor(10_000);
    await expect(page.locator('#clock')).toHaveText('1:05');
    await page.locator('#reset').click();
    await expect(page.locator('#clock')).toHaveText('0:00');
    await expect(race).toHaveText('Start race');
  });
});

test.describe('design rules', () => {
  test('wording', async ({ page }) => {
    await install(page); await page.goto('/'); await ready(page);
    await expect(page.locator('h1')).toContainText('Rabbit Hole');
    await expect(page.locator('#spin')).toHaveText('Randomize');
    await expect(page.getByRole('link', { name: 'What is wiki racing?' })).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Wikiracing');
    await expect(page.locator('.card:not(.target) a.go')).toContainText('Start on Wikipedia');
    await expect(page.locator('.card.target a.peek')).toContainText('Peek at target');
    await expect(page.locator('h1')).toContainText('a wiki racing generator');
    await expect(page.getByText('Different starting points')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/players?\b/i);
  });
  test('Peek at target and Reset clock are never filled with the accent', async ({ page }) => {
    await install(page); await page.goto('/'); await ready(page);
    const acc = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--acc').trim());
    const bg = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor);
    const toRgb = await page.evaluate((c) => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const r = getComputedStyle(d).color; d.remove(); return r; }, acc);
    expect(await bg('.card.target a.peek')).not.toBe(toRgb);
    expect(await bg('#reset')).not.toBe(toRgb);
  });
  test('article photos are shown in black and white', async ({ page }) => {
    await install(page, { allPhotos: true }); await page.goto('/'); await ready(page);
    const img = page.locator('.card .fig img').first();
    await expect(img).toBeVisible();
    expect(await img.evaluate((e) => getComputedStyle(e).filter)).toContain('grayscale(1)');
    await expect(page.locator('.card .fig figcaption').first()).toHaveText(/^Fig\. \d$/);
  });
  test('wide images (like logos) are shown whole; tall photos fill the frame from the top', async ({ page }) => {
    const wide = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAB4AAAAKCAAAAACGHLHzAAAAEklEQVR4nGNsYMAHmPDKjlhpAKfSAJRXZzOeAAAAAElFTkSuQmCC', 'base64'), tall = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAeCAAAAAAwHtDsAAAAEklEQVR4nGNsYIABJoZRJgVMAMx2ALzQlbbjAAAAAElFTkSuQmCC', 'base64');
    await install(page, { allPhotos: true });
    let i = 0;
    await page.route('https://upload.wikimedia.org/**', (r) => r.fulfill({ body: i++ % 2 ? tall : wide, contentType: 'image/png' }));
    await page.goto('/'); await ready(page);
    const imgs = page.locator('.card .fig img');
    await expect.poll(() => imgs.evaluateAll((els) => els.map((e) => e.complete && e.naturalWidth > 0))).toEqual([true, true]);
    const fits = await imgs.evaluateAll((els) => els.map((e) => [e.naturalWidth > e.naturalHeight, getComputedStyle(e).objectFit]));
    expect(fits.map((f) => f[0]).sort()).toEqual([false, true]); // one wide, one tall
    for (const [isWide, fit] of fits) expect(fit).toBe(isWide ? 'contain' : 'cover');
  });
  test('only open-source fonts (Tinos, Arimo) are used, served from this site', async ({ page }) => {
    const hosts = new Set();
    page.on('request', (r) => hosts.add(new URL(r.url()).host));
    await install(page); await page.goto('/'); await ready(page);
    await page.evaluate(() => document.fonts.ready);
    const fams = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
    expect(new Set(fams)).toEqual(new Set(['Arimo', 'Tinos']));
    expect([...hosts].some((h) => /fonts\.(googleapis|gstatic)/.test(h))).toBe(false);
  });
});

test.describe('SEO and sharing', () => {
  test('title, description, canonical, Open Graph and structured data are present', async ({ page }) => {
    await install(page); await page.goto('/');
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /.{50,160}/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /^https:\/\//);
    for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) await expect(page.locator(`meta[property="${p}"]`)).toHaveAttribute('content', /.+/);
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(ld['@type']).toBe('WebApplication');
    expect(ld.name).toBe('Rabbit Hole');
  });
});
