# Rabbit Hole

**A wiki racing generator.** Press Randomize to get a random Wikipedia article to start on and a target article to reach. Then race from one to the other using only the links inside Wikipedia.

**Play:** https://rachelrachel9.github.io/rabbit-hole/

- **Obscure ↔ Popular sliders** let you choose how well-known the start and target are, based on how many people viewed each article in the last 30 days.
- **↻ on each card** re-picks just that article.
- **Optional race clock** at the bottom.

New to wiki racing? [Here's what it is.](https://en.wikipedia.org/wiki/Wikiracing)

## When Wikipedia can't be reached

Rabbit Hole gets its articles live from Wikipedia each time you press Randomize. If that doesn't work, the page still works instead of breaking:

- It picks from a small built-in list of well-known articles (Moon, Pizza, Titanic and so on).
- A "Notice" box with a warning sign appears under the Randomize button, saying Wikipedia couldn't be reached and the sliders are off (there are no view counts to sort by).
- Cards show a drawing of the moon captioned "No photo retrieved" in place of a picture.

This can happen if Wikipedia is down, the network blocks it, or the page is opened somewhere that blocks outside connections, such as an embedded preview. On the real site it should be rare. Articles that simply have no photo on Wikipedia get the same moon drawing.

## Privacy

No accounts, no cookies, no tracking. Your browser talks only to this site and to Wikipedia.

## What's under the hood

Rabbit Hole looks simple, but picking a *good* race takes more than grabbing two random pages.

- **Popularity you can dial in.** Each slider maps to a band of real traffic: under 100, 100–1k, 1k–10k, 10k–100k, or 100k+ views in the last 30 days. Every candidate's views are looked up live from Wikimedia's pageview data, so "obscure" and "popular" mean something measurable, not a guess.
- **A different sampling strategy per band.** Truly random Wikipedia pages are almost always obscure (most of Wikipedia's 6+ million articles get very little traffic), so random sampling alone can't find a popular target. Rabbit Hole:
  - samples Wikipedia's own random-article feature for the obscure bands,
  - for the middle bands, samples pages linked from currently most-viewed articles, where popularity clusters,
  - and draws the most popular band straight from last month's top-viewed list.
- **Closest match, not a dead end.** It tries up to six batches. If none land exactly in the band, it picks the article *closest* to the band on a log scale, since a page with 90 views is "nearer" to 100 than one with 9.
- **Clean picks.** Disambiguation pages, "List of…" pages and non-article namespaces are filtered out, and start and target are never the same.
- **Pageview data done right.** The pageview API returns results in pages and only some titles per request, so it loops through continuation tokens until every candidate has a count. (Wikipedia's `mostviewed` list is empty on English Wikipedia, so the top list comes from the Wikimedia REST pageviews endpoint instead.)
- **Fair randomness.** Final picks and shuffles use an unbiased Fisher-Yates shuffle and uniform selection.
- **No race conditions.** Each randomize gets a generation number, so if you move a slider mid-pick, an older, slower request can never overwrite the newer result. Each slider re-picks only its own side.
- **Never breaks.** If Wikipedia can't be reached, it falls back to a built-in list and says so, and articles without a photo get a placeholder drawing.
- **Small and private.** No framework, no build step, no backend, no tracking, no cookies. The whole site is about 80 KB, fonts are self-hosted, and your browser talks only to this site and Wikipedia.
- **Tested.** 50 automated tests run against a fake Wikipedia (so they're stable) on desktop and phone sizes, covering the sampling bands, slider behavior, fallbacks, the race clock, accessibility (WCAG 2.1 AA via axe) and slow networks.

## How it was built

Rabbit Hole was made by one person working with [Claude Code](https://claude.com/claude-code) as a design and engineering partner. The product direction, look and every design call were human decisions. Claude Code did the heavy lifting in between:

- **Research.** It worked out which Wikipedia and Wikimedia APIs could answer "how popular is this page?" and found the quirks the hard way, like the `mostviewed` list returning nothing on English Wikipedia and pageview results needing to be paged through.
- **Design exploration.** It mocked up many visual directions side by side as interactive prototypes, then revised them comment by comment until one stuck: the black-and-white encyclopedia look.
- **Engineering.** It wrote the app, the sampling logic and the fallbacks as a single dependency-free file.
- **Quality.** It wrote the unit, smoke, regression, accessibility and slow-network tests, ran Lighthouse and an axe audit, and fixed what they found. It also caught and fixed a bug where moving one slider re-picked both articles.
- **Launch readiness.** It went through a full launch checklist (CI/CD, SEO, link previews, 404 page, privacy, rollback plan), built what applied, and documented why the rest doesn't apply to a static site.

The result is a small site with the testing and polish usually reserved for much bigger projects.

---

## For developers

Everything is in `index.html` (HTML, CSS and JavaScript). No build step, no framework, no backend. It calls the public Wikipedia API straight from the browser.

### Files

| File | What |
|---|---|
| `index.html` | the whole app |
| `404.html` | "not found" page |
| `favicon.svg`, `apple-touch-icon.png`, `og.png` | tab icon, home-screen icon, link preview image |
| `robots.txt`, `sitemap.xml` | for search engines |
| `fonts/` | the two fonts (open source) and their license |
| `tests/` | automated tests, using a fake Wikipedia so they're stable |
| `.github/workflows/` | CI/CD (test, then deploy) and an uptime check every 6 hours |

### Design rules

- The accent color is set by `--acc`, `--acc-hover` and `--on-acc` at the top of the CSS. Peek at target and Reset clock never use it.
- The look is a black-and-white old encyclopedia: Tinos for reading text, Arimo for buttons and labels, and article photos shown in grayscale.
- Red (`--acc`) appears only on Randomize and the notice icon. Everything else is black on paper.

### Run it locally

```sh
npm install
npm run serve           # http://localhost:4173
npx playwright install  # first time only
npm test
```

If Playwright can't download browsers, point it at an installed Chrome: `CHROME_PATH=/path/to/chrome npm test` (runs desktop + phone sizes; CI also runs Firefox, iPhone and iPad).

### Tests

- **Unit:** escaping, Wikipedia URLs, popularity bands, clock formatting
- **Smoke:** page loads, picks two articles, no console errors; all site files and the 404 are served
- **Regression:** sliders hit the right band, each slider re-picks only its side, per-card ↻, slider change mid-pick, offline fallback, no-photo/broken-image fallback, loading state, clock start/stop/resume/reset, wording, color rules, grayscale photos, fonts, SEO tags
- **Devices / accessibility / network:** no sideways scroll, 44px tap targets, axe WCAG 2.1 AA, keyboard only, slow connection

Tests never call the real Wikipedia, so they're stable. The uptime workflow checks the real API separately.

### Deploying and rolling back

- Push to `main` → CI runs → if green, it deploys to GitHub Pages and checks the live page loads.
- **Roll back:** in GitHub → Actions → CI/CD, open the last good run and press **Re-run all jobs** (it redeploys that exact commit). Or `git revert <bad commit>` and push.
- Staging: open a pull request. Tests run on it; nothing deploys until it's merged.

### Changing the URL

If the repo isn't called `rabbit-hole` or you add a custom domain, update the URL in: `index.html` (canonical, og:url, og:image, JSON-LD), `robots.txt`, `sitemap.xml`, `404.html` (`/rabbit-hole/` paths), `.github/workflows/uptime.yml`.
