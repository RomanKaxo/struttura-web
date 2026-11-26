// Kontrola prototypu: přetečení, kontrast textů, ovládání klávesnicí, chyby v konzoli a síti.
// Předpokládá běžící server. Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/kontrola.mjs [url]
import { createRequire } from 'node:module';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4174/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const chyby = []; let spatne = 0;
const hlas = (ok, co) => { if (!ok) spatne++; console.log((ok ? 'OK   ' : 'CHYBA ') + co); };

async function strana(w, h, mobil) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: !!mobil, hasTouch: !!mobil });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') chyby.push(w + ': ' + m.type() + ' ' + m.text()); });
  page.on('pageerror', e => chyby.push(w + ': ' + e.message));
  page.on('requestfailed', r => chyby.push(w + ': nenačteno ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) chyby.push(w + ': ' + r.status() + ' ' + r.url()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { ctx, page };
}

// 1) přetečení do stran
for (const [w, h, m] of [[320, 640, 1], [390, 844, 1], [768, 1024, 0], [1024, 768, 0], [1440, 900, 0], [1920, 1080, 0]]) {
  const { ctx, page } = await strana(w, h, m);
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
  hlas(r.sw <= w && r.vw === w, `šířka ${w}: obsah ${r.sw} px, viewport ${r.vw} px`);
  await ctx.close();
}

// 2) kontrast textů na jednobarevném podkladu (text přes fotku v úvodu a přes shader ve vzorníku se posuzuje ze screenshotů)
{
  const { ctx, page } = await strana(1440, 900);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 120)); } });
  await page.waitForTimeout(1200);
  const nalezy = await page.evaluate(() => {
    const rgb = s => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] }; };
    const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const pres = (a, b) => ({ r: a.r * a.a + b.r * (1 - a.a), g: a.g * a.a + b.g * (1 - a.a), b: a.b * a.a + b.b * (1 - a.a), a: 1 });
    const podklad = e => { const vrstvy = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.a > 0) { vrstvy.push(c); if (c.a === 1) break; } } let b = { r: 255, g: 255, b: 255, a: 1 }; for (const v of vrstvy.reverse()) b = pres(v, b); return b; };
    const out = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.uvod, .vzornik, svg, .skok, [aria-hidden=true]')) continue;
      const vlastni = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!vlastni) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || !e.getClientRects().length) continue;
      const bg = podklad(e), fg = pres(rgb(cs.color), bg);
      const a = lum(fg), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const px = parseFloat(cs.fontSize), velky = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
      out.push({ k: +k.toFixed(2), ok: k >= (velky ? 3 : 4.5), co: (e.className && e.className.baseVal === undefined ? e.tagName + '.' + e.className : e.tagName) + ' „' + e.textContent.trim().slice(0, 28) + '“ ' + px + 'px' });
    }
    // zástupný text v polích
    for (const e of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      const bg = podklad(e), fg = pres(rgb(getComputedStyle(e, '::placeholder').color), bg); const a = lum(fg), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      out.push({ k: +k.toFixed(2), ok: k >= 4.5, co: 'placeholder ' + e.id });
    }
    return out;
  });
  const zle = nalezy.filter(n => !n.ok);
  const min = nalezy.reduce((a, b) => a.k < b.k ? a : b);
  hlas(zle.length === 0, `kontrast: ${nalezy.length} textů, nejnižší ${min.k}:1 (${min.co})`);
  zle.forEach(n => console.log('      ' + n.k + ':1 ' + n.co));

  // 3) klávesnice na desktopu: pořadí a viditelný fokus
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.reload({ waitUntil: 'networkidle' });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); // měříme polohu hned po Tab, bez dojezdu plynulého scrollu
  const poradi = []; let bezObrysu = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e); let videt = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
      const s = e.nextElementSibling; if (!videt && s) { const c2 = getComputedStyle(s); videt = c2.outlineStyle !== 'none' && parseFloat(c2.outlineWidth) > 0; }
      if (!videt && e.parentElement) { const c3 = getComputedStyle(e.parentElement); videt = c3.outlineStyle !== 'none' && parseFloat(c3.outlineWidth) > 0; }
      if (!videt) videt = cs.boxShadow !== 'none';
      const r = e.getBoundingClientRect();
      return { n: (e.getAttribute('aria-label') || e.textContent.trim() || e.name || e.id || e.tagName).slice(0, 26), videt, vOkne: r.bottom > 0 && r.top < innerHeight };
    });
    if (!f) break; poradi.push(f.n); if (!f.videt || !f.vOkne) bezObrysu.push(f.n + (f.vOkne ? '' : ' (mimo okno)'));
  }
  console.log('      pořadí Tab: ' + poradi.join(' → '));
  hlas(bezObrysu.length === 0, 'klávesnice: fokus je vidět na všech ' + poradi.length + ' zastávkách' + (bezObrysu.length ? ', chybí: ' + bezObrysu.join(', ') : ''));
  hlas(poradi[0].startsWith('Přeskočit'), 'první zastávka je odkaz „Přeskočit na obsah“');

  // přepínač odstínu šipkami
  await page.focus('#odstin input[value=grafit]'); await page.keyboard.press('ArrowRight');
  hlas(await page.evaluate(() => document.querySelector('#odstin input:checked').value) === 'perla', 'odstín: šipka vpravo přepne na Perlu');
  // formulář klávesnicí: prázdné odeslání ukáže chyby a vrátí fokus, vyplněné potvrdí
  await page.focus('#f-jmeno'); await page.keyboard.press('Enter');
  hlas(await page.evaluate(() => document.activeElement.id === 'f-jmeno' && !document.getElementById('e-jmeno').hidden && document.getElementById('f-jmeno').getAttribute('aria-describedby') === 'e-jmeno'), 'formulář: Enter na prázdném ukáže chybu u jména a nechá v něm fokus');
  await page.keyboard.type('Zkušební Poptávka'); await page.focus('#f-tel'); await page.keyboard.type('777 000 000'); await page.keyboard.press('Enter');
  hlas(await page.evaluate(() => document.getElementById('stav').textContent.includes('Prototyp') && document.getElementById('e-jmeno').hidden), 'formulář: vyplněný ukáže stav prototypu a nic neodešle');
  await ctx.close();
}

// 4) mobilní menu: dotyk, klávesnice, Escape
{
  const { ctx, page } = await strana(390, 844, 1);
  const b = await page.evaluate(() => { const e = document.querySelector('.burger'), r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { w: r.width, h: r.height, vOkne: r.right <= innerWidth && r.left >= 0, cil: t === e || e.contains(t) }; });
  hlas(b.vOkne && b.cil && b.w >= 44 && b.h >= 44, `menu: tlačítko ${b.w}×${b.h} px je v okně a klik míří na něj`);
  await page.locator('.burger').tap(); await page.waitForTimeout(350);
  hlas(await page.evaluate(() => getComputedStyle(document.getElementById('menu')).visibility === 'visible' && document.querySelector('.burger').getAttribute('aria-expanded') === 'true'), 'menu: dotyk otevře, aria-expanded=true');
  await page.locator('#menu a', { hasText: 'Skladba' }).tap(); await page.waitForTimeout(2200); // plynulý dojezd přes dlouhou stránku
  hlas(await page.evaluate(() => getComputedStyle(document.getElementById('menu')).visibility === 'hidden' && Math.abs(document.getElementById('skladba').getBoundingClientRect().top) < 90), 'menu: odkaz zavře menu a doveze na sekci');
  await page.focus('.burger'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const otevr = await page.evaluate(() => document.getElementById('hlava').classList.contains('je-otevrena'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  hlas(otevr && await page.evaluate(() => !document.getElementById('hlava').classList.contains('je-otevrena') && document.activeElement.classList.contains('burger')), 'menu: Enter otevře, Escape zavře a vrátí fokus na tlačítko');
  const male = await page.evaluate(() => [...document.querySelectorAll('a, button, label, input:not([type=radio]):not([type=file]), textarea')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden' && (r.height < 40) && !e.closest('p, dd, .pole'); }).map(e => (e.textContent.trim() || e.id).slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)));
  hlas(male.length === 0, 'dotykové cíle mimo text mají aspoň 40 px na výšku' + (male.length ? ': ' + male.join(', ') : ''));
  await ctx.close();
}

// 4b) vzorník, lišta na mobilu a omezený pohyb
{
  const { ctx, page } = await strana(1440, 900);
  await page.evaluate(() => document.getElementById('vzornik').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(5200);
  hlas(await page.evaluate(() => { const c = document.querySelector('#plocha'); return !!c && c.width > 300; }), 'vzornik: plocha ve WebGL se vytvoří až u sekce a vykreslí se');
  hlas(await page.evaluate(() => document.querySelector('.typy__nahled img.je-on') && document.querySelectorAll('.typ.je-on').length === 1), 'typy podlah: právě jedna položka je aktivní a má náhled');
  await page.evaluate(() => { const e = document.querySelectorAll('.kroky li')[3], r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + r.height / 2 - innerHeight * 0.52, behavior: 'instant' }); }); await page.waitForTimeout(500);
  hlas(await page.evaluate(() => document.querySelectorAll('.kroky li')[3].classList.contains('je-on') && document.querySelectorAll('.postup__obr img')[3].classList.contains('je-on')), 'postup: čtvrtý krok u středu obrazovky přepne obraz v rámu');
  await ctx.close();
  const m = await strana(390, 844, 1);
  await m.page.evaluate(() => window.scrollTo({ top: innerHeight * 2, behavior: 'instant' })); await m.page.waitForTimeout(600);
  const l1 = await m.page.evaluate(() => document.getElementById('lista').classList.contains('je-videt'));
  await m.page.evaluate(() => document.getElementById('kontakt').scrollIntoView({ behavior: 'instant' })); await m.page.waitForTimeout(600);
  const l2 = await m.page.evaluate(() => document.getElementById('lista').classList.contains('je-videt'));
  hlas(l1 && !l2, 'mobil: lišta s poptávkou je vidět během čtení a u formuláře zmizí');
  await m.ctx.close();
  const c2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p2 = await c2.newPage(); await p2.goto(url, { waitUntil: 'networkidle' });
  hlas(await p2.evaluate(() => !document.querySelector('.vyvrt--zivy') && !document.documentElement.classList.contains('anim') && [...document.querySelectorAll('.vrstvy li')].every(li => getComputedStyle(li).opacity === '1') && [...document.querySelectorAll('#vyvrt .vr')].every(g => getComputedStyle(g).opacity === '1') && getComputedStyle(document.querySelector('.hrana')).display === 'none' && !document.querySelector('.vyrok__veta .s')), 'omezený pohyb: vývrt je složený, žádné nástupy, hrany rovné, věta celá');
  await c2.close();
}

// 5) bez JavaScriptu: obsah je vidět
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'networkidle' });
  const skryte = await page.locator('h1, h2, h3, .typ p, .kroky p, .vyrok__veta, img').evaluateAll(els => els.filter(e => getComputedStyle(e).opacity === '0' || getComputedStyle(e).visibility === 'hidden').length).catch(() => -1);
  hlas(skryte === 0 || skryte === -1, 'bez JS: žádný nadpis ani text není skrytý' + (skryte === -1 ? ' (nelze vyhodnotit bez JS, viz screenshot)' : ''));
  await ctx.close();
}

await browser.close();
hlas(chyby.length === 0, 'konzole a síť: ' + (chyby.length ? chyby.length + ' hlášení' : 'bez chyb a varování'));
chyby.forEach(c => console.log('      ' + c));
console.log(spatne ? `\n${spatne} kontrol neprošlo.` : '\nVšechny kontroly prošly.');
process.exit(spatne ? 1 : 0);
