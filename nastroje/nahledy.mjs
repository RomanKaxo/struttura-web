// Screenshoty prototypu do nahledy/. Předpokládá běžící server (python3 -m http.server 4173).
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/nahledy.mjs [url]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'nahledy');
const url = process.argv[2] || 'http://localhost:4173/';
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: gl });
const chyby = [];

// Celá stránka: softwarové GL neumí jeden snímek vyšší než 8192 px, proto se skládá
// ze snímků okna po krocích. Pevná hlavička se na tu dobu připne na začátek stránky.
async function cela(page, soubor, okno, dpr) {
  const styl = await page.addStyleTag({ content: '.hlava{position:absolute!important}.poptavka__uvod{position:static!important}html{scroll-behavior:auto!important}' });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const dily = [];
  for (let y = 0; y < h; y += okno.height) {
    const top = await page.evaluate(v => { window.scrollTo(0, v); return window.scrollY; }, y);
    await page.waitForTimeout(250);
    dily.push({ input: await page.screenshot(), left: 0, top: Math.round(top * dpr) });
  }
  await sharp({ create: { width: Math.round(okno.width * dpr), height: Math.round(h * dpr), channels: 3, background: '#1c1819' } }).composite(dily).png({ compressionLevel: 9 }).toFile(soubor);
  await styl.evaluate(e => e.remove());
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
}

async function projdi(name, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: opts.dpr || 1, reducedMotion: opts.klid ? 'reduce' : 'no-preference', isMobile: !!opts.mobil, hasTouch: !!opts.mobil });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000); // softwarové WebGL kreslí úvod pomalu, snímek si na něj počká
  page.on('console', m => { if (m.type() === 'error') chyby.push(name + ': ' + m.text()); });
  page.on('pageerror', e => chyby.push(name + ': ' + e.message));
  page.on('requestfailed', r => chyby.push(name + ': nenačteno ' + r.url()));
  await page.goto(url, { waitUntil: 'networkidle' });
  if (opts.liti) { await page.waitForTimeout(1300); await page.screenshot({ path: path.join(out, name + '-liti.png') }); }
  await page.waitForTimeout(3600);
  await page.screenshot({ path: path.join(out, name + '-uvod.png') });
  // pomalý průjezd, aby se spustily nástupy a lazy obrázky
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += Math.round(viewport.height * 0.5)) { await page.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(260); }
  await page.waitForTimeout(900);
  for (const id of opts.sekce || []) {
    await page.evaluate(i => { const e = document.getElementById(i); window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY, behavior: 'instant' }); }, id);
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(out, name + '-' + id + '.png') });
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(500);
  await cela(page, path.join(out, name + '-cela.png'), viewport, opts.dpr || 1);
  const mereni = await page.evaluate(() => ({
    preteceni: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    nadpisy: [...document.querySelectorAll('h1,h2')].map(e => { const lh = parseFloat(getComputedStyle(e).lineHeight); return e.textContent.trim().slice(0, 24) + ': ' + Math.round(e.getBoundingClientRect().height / lh) + ' ř.'; }),
    obrazky: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src),
    webgl: !!document.querySelector('#podlaha') && document.querySelector('#podlaha').width > 300
  }));
  console.log(name, JSON.stringify(mereni));
  if (opts.navic) await opts.navic(page, name);
  await ctx.close();
}

// Dvě varianty úvodu k výběru: hero-A (interiér), hero-B (pohled shora), vždy i během lití a po přelití na Perlu.
async function hero(v, viewport, name, mobil) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobil ? 2 : 1, isMobile: !!mobil, hasTouch: !!mobil });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  page.on('console', m => { if (m.type() === 'error') chyby.push(name + ': ' + m.text()); });
  page.on('pageerror', e => chyby.push(name + ': ' + e.message));
  await page.goto(url + (v === 'b' ? '?hero=b' : ''), { waitUntil: 'networkidle' });
  if (!mobil) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(out, name + '-liti.png') }); }
  await page.waitForTimeout(4500);
  await page.screenshot({ path: path.join(out, name + '.png') });
  if (!mobil) {
    await page.locator('#odstin label', { hasText: 'Perla' }).click();
    await page.waitForTimeout(1300); await page.screenshot({ path: path.join(out, name + '-perla-liti.png') });
    await page.waitForTimeout(3000); await page.screenshot({ path: path.join(out, name + '-perla.png') });
  }
  await ctx.close();
}
// Skladba: vývrt v pěti fázích scrollu (1 = jen beton … 5 = hotová podlaha s lakem).
async function skladba(viewport, name, mobil) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobil ? 2 : 1, isMobile: !!mobil, hasTouch: !!mobil });
  const page = await ctx.newPage(); page.setDefaultTimeout(120000);
  await page.goto(url, { waitUntil: 'networkidle' });
  for (const [i, k] of [0, 1.1, 2.1, 3.5, 4].entries()) {
    await page.evaluate(k => { const e = document.getElementById('vyvrt'), hv = document.getElementById('hlava').offsetHeight, r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - hv + (r.height - (innerHeight - hv)) * k / 4, behavior: 'instant' }); }, k);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, name + '-' + (i + 1) + '.png') });
  }
  await ctx.close();
}

const sekce = ['podlahy', 'skladba', 'postup', 'realizace', 'kontakt'];
const jen = process.argv[3]; // "hero" nebo "skladba" pořídí jen tu část
if (!jen || jen === 'hero') {
  await hero('a', { width: 1440, height: 900 }, 'hero-A'); await hero('a', { width: 390, height: 844 }, 'hero-A-mobil', true);
  await hero('b', { width: 1440, height: 900 }, 'hero-B'); await hero('b', { width: 390, height: 844 }, 'hero-B-mobil', true);
}
if (!jen || jen === 'skladba') { await skladba({ width: 1440, height: 900 }, 'skladba-1440'); await skladba({ width: 390, height: 844 }, 'skladba-390', true); }
if (jen) { await browser.close(); console.log(chyby.length ? 'CHYBY:\n' + chyby.join('\n') : 'Bez chyb v konzoli.'); process.exit(0); }
await projdi('desktop-1440', { width: 1440, height: 900 }, { sekce, liti: true, navic: async (page, name) => {
  // živá věc: přelití odstínu
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('#odstin label', { hasText: 'Perla' }).click();
  await page.waitForTimeout(1100); await page.screenshot({ path: path.join(out, name + '-odstin-perla-liti.png') });
  await page.waitForTimeout(2200); await page.screenshot({ path: path.join(out, name + '-odstin-perla.png') });
  await page.locator('#odstin label', { hasText: 'Kouř' }).click();
  await page.waitForTimeout(3200); await page.screenshot({ path: path.join(out, name + '-odstin-kour.png') });
  // formulář: chyby a potvrzení
  await page.evaluate(() => document.querySelector('#formular button[type=submit]').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(500);
  await page.locator('#formular button[type=submit]').click(); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, name + '-formular-chyby.png') });
  await page.fill('#f-jmeno', 'Zkušební Poptávka'); await page.fill('#f-tel', '+420 777 000 000');
  await page.locator('#formular button[type=submit]').click(); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, name + '-formular-ok.png') });
} });
await projdi('mobil-390', { width: 390, height: 844 }, { sekce, dpr: 2, mobil: true, navic: async (page, name) => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('.burger').click(); await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(out, name + '-menu.png') });
} });
await projdi('tablet-768', { width: 768, height: 1024 }, { sekce });
await projdi('desktop-1440-klid', { width: 1440, height: 900 }, { klid: true, sekce: ['skladba'] });
await browser.close();
console.log(chyby.length ? 'CHYBY:\n' + chyby.join('\n') : 'Bez chyb v konzoli a síti.');
