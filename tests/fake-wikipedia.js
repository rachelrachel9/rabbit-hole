// A fake Wikipedia so tests never depend on the live site.
// Titles carry their 30-day view count, e.g. "Topic 5000" has 5,000 views.
const COUNTS = [40, 400, 4000, 40000, 400000];
let n = 0;
const titleFor = (views) => `Topic ${views + (n++ % 7)}`;
const viewsOf = (t) => { const m = /(\d+)$/.exec(t); return m ? +m[1] : 0; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

async function install(page, { delay = 0, fail = false, brokenImages = false, allPhotos = false, log } = {}) {
  const wait = () => (delay ? new Promise((r) => setTimeout(r, delay)) : null);
  await page.route('https://en.wikipedia.org/w/api.php**', async (route) => {
    await wait();
    if (fail) return route.abort('internetdisconnected');
    const q = new URL(route.request().url()).searchParams;
    if (log) log.push(Object.fromEntries(q));
    let body;
    if (q.get('list') === 'random') {
      body = { query: { random: Array.from({ length: 20 }, (_, i) => ({ title: titleFor(COUNTS[i % 2]) })) } };
    } else if ((q.get('prop') || '').includes('pageviews')) {
      const pages = q.get('titles').split('|').map((t) => {
        const v = viewsOf(t);
        return { title: t, ns: 0, pageviews: { '2026-11-01': Math.floor(v / 2), '2026-11-02': v - Math.floor(v / 2) } };
      });
      body = { query: { pages } };
    } else if (q.get('prop') === 'links') {
      body = { query: { pages: [{ title: q.get('titles'), links: Array.from({ length: 30 }, (_, i) => ({ title: titleFor(COUNTS[2 + (i % 2)]) })) }] } };
    } else {
      const t = q.get('titles');
      const withPhoto = allPhotos || viewsOf(t) % 2 === 0;
      body = { query: { pages: [{ title: t, description: `Description of ${t}`, extract: `${t} is a made-up article used in tests.`,
        ...(withPhoto ? { thumbnail: { source: 'https://upload.wikimedia.org/test/photo.png?' + encodeURIComponent(t) } } : {}) }] } };
    }
    return route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('https://wikimedia.org/api/rest_v1/**', async (route) => {
    await wait();
    if (fail) return route.abort('internetdisconnected');
    return route.fulfill({ json: { items: [{ articles: [{ article: 'Main_Page' }, ...Array.from({ length: 30 }, (_, i) => ({ article: `Topic_${400000 + i}` }))] }] }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.route('https://upload.wikimedia.org/**', (route) =>
    brokenImages ? route.fulfill({ status: 404, body: '' }) : route.fulfill({ body: PNG, contentType: 'image/png' }));
}
module.exports = { install, viewsOf };
