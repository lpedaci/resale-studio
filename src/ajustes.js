// Ajustes de la app. Se guardan en IndexedDB (entran en la copia de seguridad).
// El tema y el contraste también se copian a localStorage para aplicarlos
// antes del primer pintado y evitar un destello de color al abrir.

import { obtener, guardar } from './db.js';

export const AJUSTES_POR_DEFECTO = {
  clave: 'ajustes',
  tema: 'sistema', // sistema | claro | oscuro
  contraste: 'standard', // standard | medium | high
  formatoPrecio: 'simple', // simple: $25000 | puntos: $25.000
  plantillaPosteo: '{nombre} {marca}, Talle {talle}.\n${precio}',
  firmaPosteo: '',
  barrios: ['Villa Devoto', 'Villa del Parque', 'Villa Pueyrredón', 'Villa Ballester', 'Villa Bosch'],
  medirTiempo: true,
  ajusteAutomaticoFotos: true,
};

let cache = null;
const oyentes = new Set();

export async function leerAjustes() {
  if (!cache) {
    const guardados = await obtener('ajustes', 'ajustes');
    cache = { ...AJUSTES_POR_DEFECTO, ...guardados };
  }
  return cache;
}

export async function cambiarAjustes(cambios) {
  cache = { ...(await leerAjustes()), ...cambios, clave: 'ajustes' };
  await guardar('ajustes', cache);
  aplicarApariencia(cache);
  oyentes.forEach((fn) => fn(cache));
  return cache;
}

/** Se llama después de importar una copia: obliga a releer de la base. */
export function olvidarAjustes() {
  cache = null;
}

export function alCambiarAjustes(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export function aplicarApariencia({ tema, contraste }) {
  const raiz = document.documentElement;
  if (tema === 'claro') raiz.dataset.theme = 'light';
  else if (tema === 'oscuro') raiz.dataset.theme = 'dark';
  else delete raiz.dataset.theme;
  if (contraste && contraste !== 'standard') raiz.dataset.contrast = contraste;
  else delete raiz.dataset.contrast;
  try {
    localStorage.setItem('resale-apariencia', JSON.stringify({ tema, contraste }));
  } catch {
    /* sin localStorage: se aplica igual al cargar los ajustes */
  }
  // Color de la barra del sistema en Android.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(raiz).getPropertyValue('--md-sys-color-surface').trim() || meta.content;
}

// ---------- Formatos ----------

export function formatearPrecio(valor, formato = cache?.formatoPrecio ?? 'simple') {
  if (valor == null || valor === '' || Number.isNaN(Number(valor))) return '';
  const n = Math.round(Number(valor));
  return formato === 'puntos' ? '$' + n.toLocaleString('es-AR', { maximumFractionDigits: 0 }) : '$' + n;
}

export function formatearBytes(bytes) {
  if (bytes == null) return 'sin dato';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString('es-AR', { maximumFractionDigits: i > 1 ? 1 : 0 })} ${u[i]}`;
}

const fechaLarga = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
const fechaCorta = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
export const formatearFechaLarga = (d) => fechaLarga.format(new Date(d));
export const formatearFecha = (d) => fechaCorta.format(new Date(d));
