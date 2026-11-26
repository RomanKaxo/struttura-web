// Převede ilustrační fotky z assets/gen/*.png do webp ve dvou šířkách.
// Spuštění: NODE_PATH=~/Projects/prezentace/node_modules node nastroje/fotky.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const sharp = require('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// [zdroj, cíl, šířka, výška, menší šířka]
const jobs = [
  ['typ-epoxid', 'typ-epoxid', 960, 1200, 560],
  ['typ-polyuretan', 'typ-polyuretan', 960, 1200, 560],
  ['typ-metalika', 'typ-metalika', 960, 1200, 560],
  ['ukazka-obyvak', 'ukazka-obyvak', 1536, 1024, 800],
  ['ukazka-garaz', 'ukazka-garaz', 960, 720, 520],
  ['ukazka-showroom', 'ukazka-showroom', 960, 720, 520],
  ['ukazka-kancelar', 'ukazka-kancelar', 960, 720, 520],
  ['ukazka-recepce', 'ukazka-recepce', 960, 720, 520],
];
for (const [src, dst, w, h, m] of jobs) {
  const vstup = path.join(root, 'assets/gen', src + '.png');
  await sharp(vstup).resize(w, h, { fit: 'cover' }).webp({ quality: 76 }).toFile(path.join(root, 'assets/img', dst + '.webp'));
  await sharp(vstup).resize(m, Math.round(m * h / w), { fit: 'cover' }).webp({ quality: 74 }).toFile(path.join(root, 'assets/img', dst + '-m.webp'));
  console.log(dst, w + 'x' + h, '+', m);
}
