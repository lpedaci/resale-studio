// Genera src/ui/iconos.js con los Material Symbols Rounded que usa la app, en peso 300
// (acompaña al texto en Plus Jakarta Sans 500 sin verse pesado).
// Solo se incluyen los íconos de la lista, como trazados SVG (sin fuentes de íconos).
// Uso: `npm run simbolos`. Para sumar un ícono, agregalo a NOMBRES y volvé a correrlo.

import { readFileSync, writeFileSync } from 'node:fs';

const NOMBRES = [
  'expand_circle_down', 'checkroom', 'inventory_2', 'group', 'more_horiz', 'add_a_photo', 'add_comment',
  'settings', 'download', 'upload', 'delete', 'close', 'arrow_back', 'check',
  'check_circle', 'error', 'info', 'light_mode', 'dark_mode', 'contrast', 'search',
  'sell', 'bookmark', 'photo_camera', 'storage', 'schedule', 'help', 'menu',
  'menu_open', 'chevron_right', 'warning', 'undo', 'backup', 'person_search',
  'brightness_auto', 'edit_note', 'local_shipping', 'visibility_off', 'bar_chart',
  'chat', 'call', 'payments', 'draft', 'task_alt', 'inventory',
  // Rediseño con riel de navegación.
  'space_dashboard', 'stacks', 'contacts', 'hourglass_top', 'shopping_bag', 'history',
  'forum', 'notifications_active', 'file_save', 'tune', 'science', 'monitoring', 'mobile',
  'local_fire_department', 'arrow_downward', 'edit', 'share', 'calendar_month', 'woman',
  'man', 'child_care', 'grid_view', 'trending_up', 'trending_down',
];

const dir = new URL('../node_modules/@material-symbols/svg-300/rounded/', import.meta.url);
const trazado = (archivo) => {
  const svg = readFileSync(new URL(archivo, dir), 'utf8');
  return [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' ');
};

const mapa = {};
for (const n of NOMBRES) {
  mapa[n] = { o: trazado(`${n}.svg`), f: trazado(`${n}-fill.svg`) };
}

const js = `// Generado por scripts/generar-simbolos.mjs. No editar a mano.
// Material Symbols Rounded (Apache 2.0, Google).
const T = ${JSON.stringify(mapa)};

/** Devuelve el SVG de un ícono. Es decorativo (aria-hidden): el texto visible o aria-label da el nombre. */
export function icono(nombre, { relleno = false, clase = '' } = {}) {
  const t = T[nombre];
  if (!t) throw new Error('Ícono desconocido: ' + nombre);
  return \`<svg class="icono \${clase}" viewBox="0 -960 960 960" aria-hidden="true" focusable="false"><path d="\${relleno ? t.f : t.o}"/></svg>\`;
}
`;
writeFileSync(new URL('../src/ui/iconos.js', import.meta.url), js);
console.log(`src/ui/iconos.js: ${NOMBRES.length} íconos.`);
