// Genera los íconos de la PWA en public/iconos/ a partir de un SVG provisorio.
// Monograma "RS" de Resale Studio.
// Uso: `npm run iconos`.

import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const ROSA = '#F5ABB9';
const BORDO = '#4A1F24';
const CREMA = '#FFF6EE';

// safe = true deja el contenido dentro del círculo central (80%) para íconos "maskable".
const svg = (safe) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" ${safe ? '' : 'rx="112"'} fill="${ROSA}"/>
  <circle cx="256" cy="256" r="${safe ? 150 : 186}" fill="${CREMA}" stroke="${BORDO}" stroke-width="${safe ? 8 : 10}"/>
  <text x="256" y="${safe ? 284 : 292}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif"
        font-weight="700" font-size="${safe ? 92 : 112}" fill="${BORDO}" letter-spacing="2">RS</text>
</svg>`;

const dir = new URL('../public/iconos/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('icono.svg', dir), svg(false).trim());

const salidas = [
  ['icono-192.png', 192, false],
  ['icono-512.png', 512, false],
  ['icono-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
];
for (const [nombre, lado, safe] of salidas) {
  await sharp(Buffer.from(svg(safe))).resize(lado, lado).png().toFile(new URL(nombre, dir).pathname.replace(/^\/([A-Z]:)/, '$1'));
}
console.log('Íconos de la PWA generados en public/iconos/.');
