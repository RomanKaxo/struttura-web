// Vyrobí assets/img/og.jpg (1200 × 630) z nastroje/og.html.
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/og.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.join(root, 'nastroje/og.html')).href);
await page.waitForSelector('html[data-hotovo]');
await page.waitForTimeout(300);
const png = await page.screenshot();
await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(root, 'assets/img/og.jpg'));
await browser.close();
console.log('assets/img/og.jpg');
