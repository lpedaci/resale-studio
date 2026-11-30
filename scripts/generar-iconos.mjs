// Genera el logo y los íconos de la PWA en public/iconos/.
// Marca de Resale Studio: una percha cuyo gancho se cierra en una flecha circular (la prenda vuelve a circular).
// Solo formas, sin tipografía, para que se vea igual en cualquier dispositivo.
// Uso: `npm run iconos`.

import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const POP = '#F2A7C3'; // rosa suave de la paleta (token pop)
const RIEL = '#0C1D33'; // azul más oscuro (token riel)

/** Dibujo de la marca en un lienzo de 512 × 512. `escala` lo achica hacia el centro (zona segura de maskable). */
export const marca = (color, escala = 1) => `
  <g transform="translate(256 256) scale(${escala}) translate(-256 -270)" fill="none" stroke="${color}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
    <path d="M256 236 L106 350 Q90 364 112 372 H400 Q422 364 406 350 Z"/>
    <path d="M256 236 V226 A56 56 0 1 0 204 190"/>
    <path d="M176 182 L208 204 L220 168"/>
  </g>`;

// safe = true deja el dibujo dentro del círculo central (80 %) para íconos "maskable".
const svg = (safe) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" ${safe ? '' : 'rx="128"'} fill="${POP}"/>${marca(RIEL, safe ? 0.78 : 1)}
</svg>`;

const dir = new URL('../public/iconos/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('icono.svg', dir), svg(false));

const salidas = [
  ['icono-192.png', 192, false],
  ['icono-512.png', 512, false],
  ['icono-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
];
for (const [nombre, lado, safe] of salidas) {
  await sharp(Buffer.from(svg(safe))).resize(lado, lado).png().toFile(new URL(nombre, dir).pathname.replace(/^\/([A-Z]:)/, '$1'));
}
console.log('Logo e íconos de la PWA generados en public/iconos/.');
