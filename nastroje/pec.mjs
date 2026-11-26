// Upeče ze shaderů textury metaliky a betonu a záložní obrázek úvodu B.
// Fotky typů podlah a realizací jsou ilustrace z assets/gen/ (převod: nastroje/fotky.mjs).
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/pec.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets/img');

const GRAFIT = { a: '#211b1e', b: '#bdb8b8' };
const base = { pour: 1, bare: 0, t: 12 };

const jobs = [
  // textury pro řez podlahou
  ['tex-metalika', 700, 700, { top: 1, ...GRAFIT, pattern: 1, gloss: .6, scale: 2.6, seed: 3 }],
  ['tex-beton', 700, 700, { top: 1, bare: 1, gloss: 0, scale: 2.2 }],
  // záložní obrázek úvodu ve variantě B (bez WebGL / bez JS); varianta A má jako zálohu přímo fotku
  ['hero-b', 1920, 1100, { uvod: 1, pour: 1, bare: 1, light: .62, front: .47, dir: 0 }],
  ['hero-b-m', 800, 1500, { uvod: 1, pour: 1, bare: 1, light: .62, front: .29, dir: 1 }],
];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text()));
await page.goto(pathToFileURL(path.join(root, 'nastroje/render.html')).href);
for (const [name, w, h, o] of jobs) {
  const url = await page.evaluate(a => a.uvod ? window.pecUvod(a) : window.pec(a), { w, h, ...base, ...o });
  if (!url) { console.error('WebGL není k dispozici'); process.exit(1); }
  const buf = Buffer.from(url.split(',')[1], 'base64');
  await sharp(buf).webp({ quality: 82 }).toFile(path.join(out, name + '.webp'));
  console.log(name, w + 'x' + h);
}
await browser.close();
