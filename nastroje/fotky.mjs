// Převede ilustrační fotky z assets/gen/*.png do webp ve dvou šířkách.
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/fotky.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const sharp = require('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// [zdroj, cíl, šířka, výška, menší šířka (0 = bez menší verze), kvalita]
const jobs = [
  ['hero-siroky', 'hero', 1672, 941, 0, 84],
  ['hero-vyska', 'hero-m', 941, 1672, 0, 80],
  ['detail-metalika', 'detail-metalika', 1122, 1402, 640, 80],
  ['postup-1-mereni', 'postup-1', 1024, 1280, 640, 78],
  ['postup-2-vzorky', 'postup-2', 1024, 1280, 640, 78],
  ['postup-3-brouseni', 'postup-3', 1024, 1280, 640, 78],
  ['postup-4-liti', 'postup-4', 1024, 1280, 640, 78],
  ['postup-5-predani', 'postup-5', 1024, 1280, 640, 78],
  ['typ-epoxid', 'typ-epoxid', 960, 1200, 560, 78],
  ['typ-polyuretan', 'typ-polyuretan', 960, 1200, 560, 78],
  ['typ-metalika', 'typ-metalika', 960, 1200, 560, 78],
  ['ukazka-obyvak', 'ukazka-obyvak', 1536, 1024, 800, 78],
  ['ukazka-garaz', 'ukazka-garaz', 1280, 960, 520, 78],
  ['ukazka-showroom', 'ukazka-showroom', 1280, 960, 520, 78],
  ['ukazka-kancelar', 'ukazka-kancelar', 1280, 960, 520, 78],
  ['ukazka-recepce', 'ukazka-recepce', 1280, 960, 520, 78],
];
for (const [src, dst, w, h, m, q] of jobs) {
  const vstup = path.join(root, 'assets/gen', src + '.png');
  await sharp(vstup).resize(w, h, { fit: 'cover' }).webp({ quality: q }).toFile(path.join(root, 'assets/img', dst + '.webp'));
  if (m) await sharp(vstup).resize(m, Math.round(m * h / w), { fit: 'cover' }).webp({ quality: q - 2 }).toFile(path.join(root, 'assets/img', dst + '-m.webp'));
  console.log(dst, w + 'x' + h, m ? '+ ' + m : '');
}
