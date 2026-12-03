const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '../..');

const FRANK = /api\.frankfurter\.dev/, ERAPI = /open\.er-api\.com/;
const kurs = (ctx, rate = 40) => ctx.route(FRANK, r => r.fulfill({ json: { base: 'EUR', date: '2026-12-02', rates: { THB: rate } } }));
const bereit = p => p.evaluate(async () => {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
});

test('EUR -> THB', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  for (const [ein, aus] of [['250', '10.000'], ['1.000', '40.000'], ['1.000,50', '40.020'], ['2,5', '100'], ['2.5', '100'], ['1234567', '49.382.680'], ['', '']]) {
    await page.fill('#EUR', ein);
    await expect(page.locator('#THB'), `Eingabe "${ein}"`).toHaveValue(aus);
  }
});

test('THB -> EUR, Tausch-Knopf und Schnellbeträge', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  await page.fill('#THB', '1.000');
  await expect(page.locator('#EUR')).toHaveValue('25,00');
  await page.click('#quick button:has-text("5.000 ฿")');
  await expect(page.locator('#EUR')).toHaveValue('125,00');
  await page.click('#tausch');
  await expect(page.locator('#EUR')).toHaveValue('5.000');
  await expect(page.locator('#THB')).toHaveValue('200.000');
  await page.click('#quick button:has-text("50 €")');
  await expect(page.locator('#THB')).toHaveValue('2.000');
});

test('Wechselstube: schlechter Kurs ist in beiden Richtungen ein Verlust', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  await page.fill('#EUR', '100'); await page.fill('#stube', '38');
  await expect(page.locator('#stube-diff')).toHaveText('200 ฿ weniger als zum Mittelkurs (5,0 %)');
  await expect(page.locator('#stube-diff')).toHaveClass('loss');
  await page.fill('#THB', '3800');
  await expect(page.locator('#stube-diff')).toHaveText('5,00 € mehr als zum Mittelkurs (5,3 %)');
  await expect(page.locator('#stube-diff')).toHaveClass('loss');
});

test('Englisch: Trennzeichen und Wert bleiben richtig', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  await page.fill('#EUR', '1.000,50'); await page.click('#l-en');
  await expect(page.locator('#EUR')).toHaveValue('1,000.5');
  await expect(page.locator('#THB')).toHaveValue('40,020');
  await page.fill('#EUR', '2,000');
  await expect(page.locator('#THB')).toHaveValue('80,000');
});

test('Offline: Seite lädt, gespeicherter Kurs und Stand bleiben', async ({ page, context }) => {
  await kurs(context, 41.5); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 41,50 ฿');
  await expect(page.locator('#stand')).toHaveText(/^Stand 02\.12\.2026 · geladen \d\d\.\d\d\.\d{4}, \d\d:\d\d Uhr$/);
  await bereit(page);
  await context.unroute(FRANK);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#kurs')).toHaveText('1 € = 41,50 ฿');
  await expect(page.locator('#stand')).toHaveText(/^Stand 02\.12\.2026 · geladen .* Uhr · offline, gespeicherter Kurs$/);
  await page.fill('#EUR', '100');
  await expect(page.locator('#THB')).toHaveValue('4.150');
  await page.fill('#THB', '415');
  await expect(page.locator('#EUR')).toHaveValue('10,00');
});

test('Ersatzquelle springt ein; ganz ohne Kurs gekennzeichneter Richtwert', async ({ page, context }) => {
  await context.route(FRANK, r => r.abort());
  await context.route(ERAPI, r => r.fulfill({ json: { time_last_update_unix: 1796256151, rates: { THB: 39 } } }));
  await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 39,00 ฿');
  await page.evaluate(() => localStorage.clear());
  await context.unroute(ERAPI); await context.route(ERAPI, r => r.abort());
  await page.reload();
  await expect(page.locator('#stand')).toHaveText('Richtwert vom 02.12.2026 · noch kein Kurs geladen');
});

test('Echte Kurs-API liefert einen Kurs (Frankfurter, sonst Ersatzquelle)', async ({ page }) => {
  // Angezeigt werden muss genau der Kurs der Quelle, die wirklich geantwortet hat
  const antwort = page.waitForResponse(r => (FRANK.test(r.url()) || ERAPI.test(r.url())) && r.ok());
  await page.goto('/app-neu/');
  const r = await antwort, j = await r.json();
  await expect(page.locator('#kurs')).toHaveText('1 € = ' + j.rates.THB.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ฿');
  await expect(page.locator('#stand')).toHaveText(/ Uhr$/);
  console.log('   ', new URL(r.url()).host, '|', await page.locator('#kurs').textContent(), '|', await page.locator('#stand').textContent());
});

test('412 px und 360 px ohne horizontales Scrollen, große Zahlen passen', async ({ page, context }) => {
  const fehler = []; page.on('pageerror', e => fehler.push(e.message));
  await kurs(context); await page.goto('/app-neu/');
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  for (const w of [412, 360]) {
    await page.setViewportSize({ width: w, height: 915 });
    for (const v of ['100', '12345678,90']) {
      await page.fill('#EUR', v);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      expect(iw).toBe(w); expect(sw).toBeLessThanOrEqual(w);
      for (const id of ['EUR', 'THB']) expect(await page.locator('#' + id).evaluate(e => e.scrollWidth <= e.clientWidth), `${id} "${v}" bei ${w}px`).toBe(true);
    }
  }
  await page.fill('#EUR', '100');
  expect(await page.locator('#THB').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(44);
  expect(fehler).toEqual([]);
});

test('Texte und Partner-Links', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/');
  const html = await page.content();
  expect(html).toContain('Udon Thani');
  expect(html).not.toMatch(/pattaya|100blend|smoothie|wise\b/i);
  const links = await page.locator('a[rel~=sponsored]').evaluateAll(a => a.map(x => x.href));
  expect(links).toEqual([
    'https://safetywing.com/?referenceID=26557404&utm_source=26557404&utm_medium=Ambassador',
    'https://go.nordvpn.net/aff_c?offer_id=15&aff_id=152036',
    'https://go.saily.site/aff_c?offer_id=101&aff_id=15794']);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://luxfox.net/app-neu/');
  for (const f of ['teilen.png', 'icon-192.png', 'icon-512.png', 'manifest.json']) expect((await page.request.get('/app-neu/' + f)).status(), f).toBe(200);
});

test('Alte und neue App nebeneinander: getrennte Scopes, Caches, Daten', async ({ page, context }) => {
  await kurs(context);
  await context.route(ERAPI, r => r.fulfill({ json: { rates: { THB: 37 } } }));
  // wie auf dem S24: alte App zuerst da
  await page.goto('/app.html'); await bereit(page);
  await expect(page.locator('#rate-text')).toHaveText('1 € = 37,00 ฿');
  const alt = await page.evaluate(() => localStorage.getItem('fx-eurthb'));
  await page.goto('/app-neu/');
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/\/app-neu\/sw\.js$/);
  await expect(page.locator('#kurs')).toHaveText('1 € = 40,00 ฿');
  const s = await page.evaluate(async () => ({
    scopes: (await navigator.serviceWorker.getRegistrations()).map(r => new URL(r.scope).pathname).sort(),
    caches: (await caches.keys()).sort(),
    altCache: (await (await caches.open('fx-app-v3')).keys()).map(r => new URL(r.url).pathname),
    kurs: localStorage.getItem('fx-eurthb')
  }));
  expect(s.scopes).toEqual(['/', '/app-neu/']);
  expect(s.caches).toEqual(['fx-app-v3', 'rechner-neu-v1']);
  expect(s.altCache).toContain('/app.html');
  expect(s.kurs).toBe(alt);
  const m = await (await page.request.get('/app-neu/manifest.json')).json();
  expect([m.id, m.scope, m.start_url]).toEqual(['/app-neu/', '/app-neu/', '/app-neu/']);
  // alte App läuft weiter unter ihrem eigenen Service Worker
  await page.goto('/app.html');
  expect(await page.evaluate(() => navigator.serviceWorker.controller.scriptURL)).toMatch(/^https?:\/\/[^/]+\/sw\.js$/);
  // Offline zeigt jede Adresse ihre eigene Fassung
  await context.setOffline(true);
  await page.goto('/app.html'); await expect(page.locator('#res-amt')).toBeVisible();
  await page.goto('/app-neu/'); await expect(page.locator('#f-EUR')).toBeVisible();
});

test('Gelöschter Cache wird beim nächsten Online-Besuch neu gefüllt', async ({ page, context }) => {
  await kurs(context); await page.goto('/app-neu/'); await bereit(page);
  await page.evaluate(() => caches.delete('rechner-neu-v1'));
  await page.reload();
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('rechner-neu-v1')).keys()).length)).toBe(4);
  await context.setOffline(true); await page.reload();
  await expect(page.locator('#f-EUR')).toBeVisible();
});

test('Dateien der alten App sind unverändert gegenüber dem Tag', () => {
  const diff = execFileSync('git', ['diff', '--stat', 'rechner-alt-2026-12-03', '--', 'app', 'app.html', 'sw.js', 'manifest.json', 'luxfox-logo.png', '.well-known'], { cwd: root, encoding: 'utf8' });
  expect(diff).toBe('');
});
