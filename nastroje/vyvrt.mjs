// Vygeneruje SVG jádrového vývrtu (sekce Skladba) a vloží ho do index.html mezi značky vyvrt:start / vyvrt:end.
// Kamenivo a posyp jsou rozmístěné pseudonáhodně s pevným semínkem, takže výstup je pořád stejný.
// Spuštění: node nastroje/vyvrt.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let seed = 20261126;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const f = n => (+n.toFixed(1)).toString();

const CX = 280, RX = 210, RY = 60, X0 = CX - RX, X1 = CX + RX;
// vrstvy odspodu: [id, spodek, vršek]
const V = { beton: [620, 370], posyp: [370, 348], podklad: [348, 334], metal: [334, 304], lak: [304, 294] };
const bok = (b, t) => `M${X0},${t} A${RX} ${RY} 0 0 0 ${X1},${t} L${X1},${b} A${RX} ${RY} 0 0 1 ${X0},${b} Z`;
const vrch = (t, extra = '') => `<ellipse cx="${CX}" cy="${t}" rx="${RX}" ry="${RY}"${extra}/>`;

// kamenivo v řezu betonem
let kameny = '';
for (let i = 0; i < 64; i++) {
  const rx = r(4, 17), ry = rx * r(.55, .95);
  kameny += `<ellipse cx="${f(r(X0, X1))}" cy="${f(r(380, 676))}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(r(0, 180))} 0 0)" fill="${pick(['#9a9693', '#aaa5a0', '#77726f', '#bdb7b0', '#86817d', '#6a6563'])}" style="transform-box:fill-box;transform-origin:center"/>`;
}
let pory = '';
for (let i = 0; i < 90; i++) pory += `<circle cx="${f(r(X0, X1))}" cy="${f(r(374, 678))}" r="${f(r(.6, 1.7))}" fill="${pick(['#4d494a', '#5c5758', '#3f3b3c'])}"/>`;
// broušený vršek betonu: zploštělé kamenivo
let kamenyVrch = '';
for (let i = 0; i < 44; i++) {
  const a = r(0, Math.PI * 2), d = Math.sqrt(rnd()) * .94, rx = r(5, 16);
  kamenyVrch += `<ellipse cx="${f(CX + Math.cos(a) * d * RX)}" cy="${f(370 + Math.sin(a) * d * RY)}" rx="${f(rx)}" ry="${f(rx * .29 * r(.7, 1))}" fill="${pick(['#a6a19d', '#b7b1ab', '#827d7a', '#c2bcb5'])}"/>`;
}
// křemičitý posyp: zrnka na boku i na vršku
let zrnaBok = '', zrnaVrch = '';
for (let i = 0; i < 110; i++) zrnaBok += `<circle cx="${f(r(X0, X1))}" cy="${f(r(350, 430))}" r="${f(r(.7, 1.7))}" fill="${pick(['#e9e3da', '#8f867c', '#d6cdc1', '#a39a8f'])}"/>`;
for (let i = 0; i < 190; i++) {
  const a = r(0, Math.PI * 2), d = Math.sqrt(rnd()) * .98;
  zrnaVrch += `<ellipse cx="${f(CX + Math.cos(a) * d * RX)}" cy="${f(348 + Math.sin(a) * d * RY)}" rx="${f(r(.8, 2))}" ry="${f(r(.4, .9))}" fill="${pick(['#ece6dd', '#8f867c', '#d6cdc1', '#a39a8f', '#f4efe8'])}"/>`;
}
const stin = (b, t) => `<path d="${bok(b, t)}" fill="url(#vv-valec)"/>`;
const foto = (t, id) => `<image href="assets/img/tex-vyvrt-metal.webp" x="${X0}" y="${t - RY}" width="${RX * 2}" height="${RY * 2}" preserveAspectRatio="none" clip-path="url(#${id})"/>`;

const svg = `<svg viewBox="0 150 560 540" role="img" aria-labelledby="vyvrt-popis">
  <title id="vyvrt-popis">Jádrový vývrt metalickou podlahou: odspodu beton, penetrace s posypem, tmavá podkladní vrstva, metalická vrstva a uzavírací lak</title>
  <defs>
    <linearGradient id="vv-valec" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity=".07"/><stop offset=".56" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".56"/></linearGradient>
    <clipPath id="vv-c-beton"><path d="${bok(...V.beton)}"/></clipPath>
    <clipPath id="vv-c-beton-v">${vrch(370)}</clipPath>
    <clipPath id="vv-c-posyp"><path d="${bok(...V.posyp)}"/></clipPath>
    <clipPath id="vv-c-posyp-v">${vrch(348)}</clipPath>
    <clipPath id="vv-c-metal-v">${vrch(304, ' class="vv-rozliti"')}</clipPath>
    <clipPath id="vv-c-lak-v">${vrch(294)}</clipPath>
  </defs>
  <ellipse cx="${CX}" cy="628" rx="236" ry="66" fill="#141112"/>
  <g class="vr" data-vrstva="1">
    <path d="${bok(...V.beton)}" fill="#8b8785"/>
    <g clip-path="url(#vv-c-beton)">${kameny}${pory}</g>
    ${stin(...V.beton)}
    ${vrch(370, ' fill="#95918f"')}
    <g clip-path="url(#vv-c-beton-v)">${kamenyVrch}</g>
  </g>
  <g class="vr" data-vrstva="2">
    <path d="${bok(...V.posyp)}" fill="#b4aba1"/>
    <g clip-path="url(#vv-c-posyp)">${zrnaBok}</g>
    ${stin(...V.posyp)}
    ${vrch(348, ' fill="#bcb3a9"')}
    <g clip-path="url(#vv-c-posyp-v)">${zrnaVrch}</g>
  </g>
  <g class="vr" data-vrstva="3">
    <path d="${bok(...V.podklad)}" fill="#1b1719"/>
    ${stin(...V.podklad)}
    ${vrch(334, ' fill="#231e20"')}
  </g>
  <g class="vr" data-vrstva="4">
    <path d="${bok(...V.metal)}" fill="#4d4549"/>
    <path d="M${X0},304 A${RX} ${RY} 0 0 0 ${X1},304" fill="none" stroke="#a39b9e" stroke-width="1.5"/>
    ${stin(...V.metal)}
    ${vrch(304, ' fill="#2a2427"')}
    ${foto(304, 'vv-c-metal-v')}
  </g>
  <g class="vr" data-vrstva="5">
    <path d="${bok(...V.lak)}" fill="#dfe3e8" fill-opacity=".62"/>
    ${stin(...V.lak)}
    ${foto(294, 'vv-c-lak-v')}
    ${vrch(294, ' fill="#fff" fill-opacity=".07"')}
    <g clip-path="url(#vv-c-lak-v)"><rect class="vv-lesk" x="150" y="224" width="120" height="140" fill="#fff" fill-opacity=".2" transform="translate(560 0) skewX(-28)"/></g>
    <path d="M${X0},294 A${RX} ${RY} 0 0 0 ${X1},294" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>
  </g>
</svg>`;

const soubor = path.join(root, 'index.html');
const html = fs.readFileSync(soubor, 'utf8');
const a = '<!-- vyvrt:start -->', b = '<!-- vyvrt:end -->';
if (!html.includes(a) || !html.includes(b)) { console.error('V index.html chybí značky vyvrt:start / vyvrt:end.'); process.exit(1); }
fs.writeFileSync(soubor, html.slice(0, html.indexOf(a) + a.length) + '\n' + svg + '\n        ' + html.slice(html.indexOf(b)));
console.log('SVG vývrtu vloženo, ' + Math.round(svg.length / 1024) + ' kB');
