// Genera css/tokens.css con los tokens de Material 3 Expressive.
// Solo se usa en desarrollo: `npm run tokens`.
// Color: @material/material-color-utilities (esquema Tonal Spot, spec 2021: contenedores claros y calmos) con paletas propias:
//   - primario: ciruela, derivado del rosa de la marca de la vendedora (acciones principales y tarjeta principal);
//   - secundario: rosa de la marca (selección e indicadores);
//   - neutros: grises sin tinte y superficies blancas;
//   - error: bermellón, bien distinto del rosa de la marca;
//   - colores extra de estado: atención (amarillo), información (azul) y éxito (verde).
// Modos claro y oscuro, con contraste estándar, medio y alto.
// Movimiento: springs de M3 Expressive convertidos a curvas CSS linear().

import { writeFileSync } from 'node:fs';
import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeTonalSpot,
  MaterialDynamicColors,
  TonalPalette,
} from '@material/material-color-utilities';

const PRIMARIO = '#8B4773'; // ciruela (tono HCT 345): de la familia del rosa de la marca, lejos del verde de éxito y del bermellón de error
const MARCA = '#F5ABB9'; // rosa del logo de la vendedora (tono HCT 6)
const ERROR = '#C2410C'; // bermellón (tono HCT 37)
const ESTADOS = {
  warning: '#7A5A00', // atención (ámbar)
  info: '#1A5294', // información
  success: '#246B2D', // éxito
};
const CONTRASTES = { standard: 0, medium: 0.5, high: 1 };

const kebab = (s) => s.replace(/_/g, '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const paleta = (hex, croma) => {
  const h = Hct.fromInt(argbFromHex(hex));
  return TonalPalette.fromHueAndChroma(h.hue, croma ?? h.chroma);
};

function colores(isDark, contrast) {
  const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(PRIMARIO)), isDark, contrast, '2021', 'phone');
  const fijar = (k, v) => Object.defineProperty(scheme, k, { value: v, configurable: true });
  fijar('primaryPalette', paleta(PRIMARIO, 42));
  fijar('secondaryPalette', paleta(MARCA, 34));
  fijar('tertiaryPalette', paleta(MARCA, 48));
  fijar('neutralPalette', TonalPalette.fromHueAndChroma(0, 0));
  fijar('neutralVariantPalette', TonalPalette.fromHueAndChroma(0, 0));
  fijar('errorPalette', paleta(ERROR, 64));

  const mdc = new MaterialDynamicColors();
  const out = {};
  for (const dc of mdc.allColors) {
    if (!dc || dc.name.endsWith('_palette_key_color')) continue;
    out[kebab(dc.name)] = hexFromArgb(dc.getArgb(scheme));
  }

  // Superficies blancas en modo claro (blanco apropiado para web, sin tinte).
  if (!isDark) for (const k of ['background', 'surface', 'surface-bright', 'surface-container-lowest']) out[k] = '#ffffff';

  // Colores de estado extra, con tonos que suben el contraste según el nivel elegido.
  const n = contrast >= 1 ? 2 : contrast >= 0.5 ? 1 : 0;
  const tonos = isDark
    ? { color: [80, 85, 90][n], on: [20, 15, 10][n], cont: [30, 25, 20][n], onCont: [90, 94, 98][n] }
    : { color: [40, 35, 30][n], on: 100, cont: [92, 90, 88][n], onCont: [25, 18, 10][n] };
  for (const [nombre, hex] of Object.entries(ESTADOS)) {
    // Color pleno con su croma; contenedores con croma bajo para que no hagan ruido.
    const p = paleta(hex);
    const suave = paleta(hex, 16);
    out[nombre] = hexFromArgb(p.tone(tonos.color));
    out[`on-${nombre}`] = hexFromArgb(p.tone(tonos.on));
    out[`${nombre}-container`] = hexFromArgb(suave.tone(tonos.cont));
    out[`on-${nombre}-container`] = hexFromArgb(p.tone(tonos.onCont));
  }
  // Estilo de la app: fondo de la app gris muy claro con tarjetas blancas (claro) o grafito (oscuro),
  // y una tarjeta principal en ciruela con texto blanco.
  const neutro = TonalPalette.fromHueAndChroma(0, 0);
  const prim = paleta(PRIMARIO, 42);
  out['fondo'] = hexFromArgb(neutro.tone(isDark ? 6 : 96));
  out['tarjeta'] = isDark ? hexFromArgb(neutro.tone([12, 14, 16][n])) : '#ffffff';
  out['tarjeta-alta'] = hexFromArgb(neutro.tone(isDark ? [17, 20, 22][n] : 93));
  out['hero'] = hexFromArgb(prim.tone(isDark ? [40, 35, 30][n] : [30, 25, 20][n]));
  out['on-hero'] = '#ffffff';
  out['hero-acento'] = hexFromArgb(paleta(MARCA, 34).tone(90));
  return out;
}

const bloque = (sel, isDark, contrast, indent = '') => {
  const c = colores(isDark, contrast);
  const lines = Object.entries(c).map(([k, v]) => `${indent}  --md-sys-color-${k}: ${v};`);
  return `${indent}${sel} {\n${indent}  color-scheme: ${isDark ? 'dark' : 'light'};\n${lines.join('\n')}\n${indent}}`;
};

// ---------- Springs → linear() ----------
// x'' = -k (x - 1) - c x', masa 1. c = 2 * damping * sqrt(k).
function spring(stiffness, damping, maxMs = 1000) {
  const c = 2 * damping * Math.sqrt(stiffness);
  let x = 0, v = 0;
  const dt = 1 / 2000;
  const samples = [];
  let t = 0, settled = 0;
  while (t < maxMs / 1000) {
    const a = -stiffness * (x - 1) - c * v;
    v += a * dt;
    x += v * dt;
    t += dt;
    samples.push([t, x]);
    if (Math.abs(x - 1) < 0.002 && Math.abs(v) < 0.05) { settled = t; break; }
  }
  const dur = Math.round((settled || t) * 1000);
  const n = 24;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const target = (i / n) * (settled || t);
    const s = samples.find(([ts]) => ts >= target) || samples[samples.length - 1];
    pts.push(i === n ? 1 : +s[1].toFixed(4));
  }
  pts[0] = 0;
  return { dur, easing: `linear(${pts.join(', ')})` };
}

// M3 Expressive: espacial (con rebote leve) y de efectos (sin rebote).
const MOVIMIENTO = {
  'spatial-fast': spring(1400, 0.6),
  'spatial-default': spring(700, 0.8),
  'spatial-slow': spring(300, 0.8),
  'effects-fast': spring(3800, 1),
  'effects-default': spring(1600, 1),
  'effects-slow': spring(800, 1),
};

// ---------- Tipografía (escala M3, en rem para respetar el tamaño del sistema) ----------
const TIPO = {
  'display-large': [57, 64, 400, -0.25],
  'display-medium': [45, 52, 400, 0],
  'display-small': [36, 44, 400, 0],
  'headline-large': [32, 40, 400, 0],
  'headline-medium': [28, 36, 400, 0],
  'headline-small': [24, 32, 400, 0],
  'title-large': [22, 28, 400, 0],
  'title-medium': [16, 24, 500, 0.15],
  'title-small': [14, 20, 500, 0.1],
  'body-large': [16, 24, 400, 0.5],
  'body-medium': [14, 20, 400, 0.25],
  'body-small': [12, 16, 400, 0.4],
  'label-large': [14, 20, 500, 0.1],
  'label-medium': [12, 16, 500, 0.5],
  'label-small': [12, 16, 500, 0.5],
};
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;
const tipo = Object.entries(TIPO)
  .flatMap(([k, [size, lh, w, ls]]) => [
    `  --md-sys-typescale-${k}-size: ${rem(size)};`,
    `  --md-sys-typescale-${k}-line-height: ${rem(lh)};`,
    `  --md-sys-typescale-${k}-weight: ${w};`,
    `  --md-sys-typescale-${k}-weight-emphasized: ${w >= 500 ? 700 : 600};`,
    `  --md-sys-typescale-${k}-tracking: ${ls / 16}rem;`,
  ])
  .join('\n');

const FORMA = {
  none: '0px', 'extra-small': '4px', small: '8px', medium: '12px', large: '16px',
  'large-increased': '20px', 'extra-large': '28px', 'extra-large-increased': '32px',
  'extra-extra-large': '48px', full: '9999px',
};

const css = `/* Generado por scripts/generar-tokens.mjs. No editar a mano. */
/* Primario ${PRIMARIO}, marca ${MARCA}, error ${ERROR}; esquema Tonal Spot, spec 2021. */

${bloque(':root', false, CONTRASTES.standard)}
${bloque(':root[data-contrast="medium"]', false, CONTRASTES.medium)}
${bloque(':root[data-contrast="high"]', false, CONTRASTES.high)}

@media (prefers-color-scheme: dark) {
${bloque(':root:not([data-theme="light"])', true, CONTRASTES.standard, '  ')}
${bloque(':root:not([data-theme="light"])[data-contrast="medium"]', true, CONTRASTES.medium, '  ')}
${bloque(':root:not([data-theme="light"])[data-contrast="high"]', true, CONTRASTES.high, '  ')}
}

${bloque(':root[data-theme="dark"]', true, CONTRASTES.standard)}
${bloque(':root[data-theme="dark"][data-contrast="medium"]', true, CONTRASTES.medium)}
${bloque(':root[data-theme="dark"][data-contrast="high"]', true, CONTRASTES.high)}

:root {
  --md-ref-typeface-brand: 'Plus Jakarta Sans', system-ui, sans-serif;
  --md-ref-typeface-plain: 'Plus Jakarta Sans', system-ui, sans-serif;
${tipo}

${Object.entries(FORMA).map(([k, v]) => `  --md-sys-shape-corner-${k}: ${v};`).join('\n')}

${Object.entries(MOVIMIENTO).map(([k, { dur, easing }]) => `  --md-sys-motion-${k}-duration: ${dur}ms;\n  --md-sys-motion-${k}: ${easing};`).join('\n')}

  --md-sys-state-hover-opacity: 0.08;
  --md-sys-state-focus-opacity: 0.1;
  --md-sys-state-pressed-opacity: 0.1;
  --md-sys-state-dragged-opacity: 0.16;
  --md-sys-state-disabled-container-opacity: 0.1;
  --md-sys-state-disabled-content-opacity: 0.38;

  --md-sys-elevation-level0: none;
  --md-sys-elevation-level1: 0 1px 2px rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);
  --md-sys-elevation-level2: 0 1px 2px rgb(0 0 0 / 0.3), 0 2px 6px 2px rgb(0 0 0 / 0.15);
  --md-sys-elevation-level3: 0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15);
  --md-sys-elevation-level4: 0 2px 3px rgb(0 0 0 / 0.3), 0 6px 10px 4px rgb(0 0 0 / 0.15);
  --md-sys-elevation-level5: 0 4px 4px rgb(0 0 0 / 0.3), 0 8px 12px 6px rgb(0 0 0 / 0.15);
}

@media (prefers-reduced-motion: reduce) {
  :root {
${Object.keys(MOVIMIENTO).map((k) => `    --md-sys-motion-${k}-duration: 1ms;`).join('\n')}
  }
}
`;

writeFileSync(new URL('../css/tokens.css', import.meta.url), css);
console.log('css/tokens.css generado.', Object.fromEntries(Object.entries(MOVIMIENTO).map(([k, v]) => [k, v.dur])));
