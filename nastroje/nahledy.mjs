// Screenshoty prototypu do nahledy/v3/. Předpokládá běžící server (python3 -m http.server 4174).
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules nice -n 19 ionice -c3 node nastroje/nahledy.mjs [url] [jen]
// „jen“: desktop | mobil | tablet | klid | uvod (pořídí jen tu část)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'nahledy/v3');
fs.mkdirSync(out, { recursive: true });
const url = process.argv[2] || 'http://localhost:4174/';
const jen = process.argv[3];
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: gl });
const chyby = [];
const f = (n) => path.join(out, n);

async function otevri(name, viewport, o = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: o.dpr || 1, reducedMotion: o.klid ? 'reduce' : 'no-preference', isMobile: !!o.mobil, hasTouch: !!o.mobil });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000); // softwarové WebGL kreslí vzorník pomalu
  page.on('console', m => { if (m.type() === 'error') chyby.push(name + ': ' + m.text()); });
  page.on('pageerror', e => chyby.push(name + ': ' + e.message));
  page.on('requestfailed', r => chyby.push(name + ': nenačteno ' + r.url()));
  return { ctx, page };
}
const skoc = (page, y) => page.evaluate(v => { window.scrollTo({ top: v, behavior: 'instant' }); return window.scrollY; }, y);
const vrch = (page, sel, posun = 0) => page.evaluate(([s, p]) => { const e = document.querySelector(s); const y = e.getBoundingClientRect().top + window.scrollY + p * window.innerHeight; window.scrollTo({ top: y, behavior: 'instant' }); }, [sel, posun]);

// Celá stránka po oknech (softwarové GL neumí snímek vyšší než 8192 px). Připnuté scény se v ní proto opakují po fázích.
async function cela(page, soubor, okno, dpr) {
  const styl = await page.addStyleTag({ content: '.hlava,.lista{display:none!important}' });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const dily = [];
  for (let y = 0; y < h; y += okno.height) {
    const top = await skoc(page, y);
    await page.waitForTimeout(350);
    dily.push({ input: await page.screenshot(), left: 0, top: Math.round(top * dpr) });
  }
  await sharp({ create: { width: Math.round(okno.width * dpr), height: Math.round(h * dpr), channels: 3, background: '#1c1819' }, limitInputPixels: false }).composite(dily).jpeg({ quality: 84 }).toFile(soubor);
  await styl.evaluate(e => e.remove());
  await skoc(page, 0);
}

async function projdi(name, viewport, o = {}) {
  const { ctx, page } = await otevri(name, viewport, o);
  await page.goto(url, { waitUntil: 'commit' });
  if (o.nabeh) { // úvodní choreografie po snímcích
    for (const ms of [350, 800, 1300]) { await page.waitForTimeout(ms === 350 ? 350 : ms - (ms === 800 ? 350 : 800)); await page.screenshot({ path: f(`${name}-uvod-nabeh-${ms}.png`) }); }
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: f(name + '-uvod.png') });
  // pomalý průjezd, aby se spustily nástupy a líně načítané obrázky
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += Math.round(viewport.height * 0.5)) { await skoc(page, y); await page.waitForTimeout(220); }
  await page.waitForTimeout(700);
  // přechod úvod → výrok: hrana přitéká a rovná se
  for (const [i, k] of [0.3, 0.62, 0.95].entries()) { await skoc(page, Math.round(viewport.height * k)); await page.waitForTimeout(500); await page.screenshot({ path: f(`${name}-prechod-${i + 1}.png`) }); }
  for (const [id, posun] of [['bez-spar', 0], ['podlahy', 0], ['vzornik', 0], ['postup', 0], ['realizace', 0], ['kontakt', 0]]) {
    await vrch(page, '#' + id, posun); await page.waitForTimeout(id === 'vzornik' ? 4200 : 900);
    await page.screenshot({ path: f(`${name}-${id}.png`) });
  }
  // typy: druhá a třetí položka
  if (!o.mobil && viewport.width > 860) {
    for (const n of [1, 2]) { await page.evaluate(i => { const e = document.querySelectorAll('.typ')[i], r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight * 0.46, behavior: 'instant' }); }, n); await page.waitForTimeout(1300); await page.screenshot({ path: f(`${name}-podlahy-${n + 1}.png`) }); }
    for (const n of [0, 2, 4]) { await page.evaluate(i => { const e = document.querySelectorAll('.kroky li')[i], r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight * 0.52, behavior: 'instant' }); }, n); await page.waitForTimeout(1300); await page.screenshot({ path: f(`${name}-postup-krok-${n + 1}.png`) }); }
    await vrch(page, '#realizace', 0.9); await page.waitForTimeout(900); await page.screenshot({ path: f(`${name}-realizace-2.png`) });
    await vrch(page, '#realizace', 1.8); await page.waitForTimeout(900); await page.screenshot({ path: f(`${name}-realizace-3.png`) });
  }
  // skladba: vývrt v pěti fázích scrollu
  for (const [i, k] of [0, 1.1, 2.1, 3.5, 4].entries()) {
    await page.evaluate(k => { const e = document.getElementById('vyvrt'), r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + Math.max(0, r.height - innerHeight) * k / 4, behavior: 'instant' }); }, k);
    await page.waitForTimeout(700);
    if (o.klid && i) break;
    await page.screenshot({ path: f(`${name}-skladba-${i + 1}.png`) });
  }
  // patička
  await skoc(page, 1e7); await page.waitForTimeout(900); await page.screenshot({ path: f(name + '-pata.png') });
  if (o.navic) await o.navic(page, name);
  await skoc(page, 0); await page.waitForTimeout(400);
  await cela(page, f(name + '-cela.jpg'), viewport, o.dpr || 1);
  const mereni = await page.evaluate(() => ({
    preteceni: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    nadpisy: [...document.querySelectorAll('h1,h2')].filter(e => !e.closest('.pata')).map(e => { const lh = parseFloat(getComputedStyle(e).lineHeight); return e.textContent.trim().slice(0, 22) + ': ' + Math.round(e.getBoundingClientRect().height / lh) + ' ř.'; }),
    obrazky: [...document.images].filter(i => getComputedStyle(i).display !== 'none' && i.offsetParent && (!i.complete || !i.naturalWidth)).map(i => i.src),
    webgl: !!document.querySelector('#plocha') && document.querySelector('#plocha').width > 300
  }));
  console.log(name, JSON.stringify(mereni));
  await ctx.close();
}

if (!jen || jen === 'desktop' || jen === 'uvod') {
  if (jen === 'uvod') {
    const { ctx, page } = await otevri('uvod', { width: 1440, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(2600); await page.screenshot({ path: f('desktop-1440-uvod.png') });
    await ctx.close();
    const m = await otevri('uvod-m', { width: 390, height: 844 }, { dpr: 2, mobil: true });
    await m.page.goto(url, { waitUntil: 'networkidle' }); await m.page.waitForTimeout(2600); await m.page.screenshot({ path: f('mobil-390-uvod.png') });
    await m.ctx.close();
  } else await projdi('desktop-1440', { width: 1440, height: 900 }, { nabeh: true, navic: async (page, name) => {
    // živá věc: přelití odstínu ve vzorníku
    await vrch(page, '#vzornik'); await page.waitForTimeout(600);
    await page.locator('#odstin label', { hasText: 'Perla' }).click();
    await page.waitForTimeout(1200); await page.screenshot({ path: f(name + '-vzornik-perla-liti.png') });
    await page.waitForTimeout(2600); await page.screenshot({ path: f(name + '-vzornik-perla.png') });
    await page.locator('#odstin label', { hasText: 'Kouř' }).click();
    await page.waitForTimeout(3600); await page.screenshot({ path: f(name + '-vzornik-kour.png') });
    // formulář: chyby a potvrzení
    await page.evaluate(() => document.querySelector('#formular button[type=submit]').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(700);
    await page.locator('#formular button[type=submit]').click(); await page.waitForTimeout(400);
    await page.screenshot({ path: f(name + '-formular-chyby.png') });
    await page.fill('#f-jmeno', 'Zkušební Poptávka'); await page.fill('#f-tel', '+420 777 000 000');
    await page.locator('#formular button[type=submit]').click(); await page.waitForTimeout(400);
    await page.screenshot({ path: f(name + '-formular-ok.png') });
  } });
}
if (!jen || jen === 'mobil') await projdi('mobil-390', { width: 390, height: 844 }, { dpr: 2, mobil: true, navic: async (page, name) => {
  await skoc(page, 0); await page.waitForTimeout(400);
  await page.locator('.burger').click(); await page.waitForTimeout(450);
  await page.screenshot({ path: f(name + '-menu.png') });
  await page.locator('.burger').click(); await page.waitForTimeout(300);
} });
if (!jen || jen === 'tablet') await projdi('tablet-768', { width: 768, height: 1024 });
if (!jen || jen === 'klid') { await projdi('klid-1440', { width: 1440, height: 900 }, { klid: true }); await projdi('klid-390', { width: 390, height: 844 }, { klid: true, dpr: 2, mobil: true }); }
await browser.close();
console.log(chyby.length ? 'CHYBY:\n' + chyby.join('\n') : 'Bez chyb v konzoli a síti.');
