// Sugerencias para completar datos rápido: lo que se repite se recuerda (brief, sección 7).
// Todo se calcula con las prendas guardadas en el dispositivo, ordenado por frecuencia.

import { todos } from './db.js';

const NOMBRES_BASE = ['Remera', 'Short', 'Pantalón', 'Jean', 'Vestido', 'Campera', 'Buzo', 'Sweater', 'Camisa', 'Pollera', 'Zapatillas', 'Tapado'];
const DESTACADOS_BASE = ['Cintura elastizada', 'Nuevo con etiqueta', 'Tiro alto', 'Sin uso', 'Impecable', 'Muy abrigado'];

function porFrecuencia(valores, base = [], limite = 8) {
  const cuenta = new Map();
  for (const v of valores) {
    const t = String(v ?? '').trim();
    if (!t) continue;
    const k = t.toLocaleLowerCase('es');
    const prev = cuenta.get(k);
    cuenta.set(k, { texto: prev?.texto ?? t, n: (prev?.n ?? 0) + 1 });
  }
  const usados = [...cuenta.values()].sort((a, b) => b.n - a.n).map((x) => x.texto);
  const vistos = new Set(usados.map((x) => x.toLocaleLowerCase('es')));
  return [...usados, ...base.filter((b) => !vistos.has(b.toLocaleLowerCase('es')))].slice(0, limite);
}

/** Nombres, marcas y destacados que ella ya usó, más frecuentes primero (con una base inicial). */
export async function sugerenciasDeDatos(excluirId = null) {
  const prendas = (await todos('prendas')).filter((p) => p.id !== excluirId);
  return {
    nombres: porFrecuencia(prendas.map((p) => p.nombre), NOMBRES_BASE, 8),
    marcas: porFrecuencia(prendas.map((p) => p.marca), [], 6),
    destacados: porFrecuencia(prendas.flatMap((p) => p.destacados ?? []), DESTACADOS_BASE, 8),
    marcasUsadas: porFrecuencia(prendas.map((p) => p.marca), [], 500),
  };
}

/**
 * Punto de extensión para IA (brief, sección 6.4). No se construye todavía.
 * Hoy devuelve los destacados más usados para ese tipo de prenda (mismo nombre), y si no hay, los más usados en general.
 * Más adelante podría llamar a un modelo con la clave de la usuaria y la foto, sin cambiar quién la llama.
 * @param {object} prenda La prenda que se está cargando (se usa `nombre`).
 * @param {Blob} [foto] Foto principal (sin uso por ahora).
 * @returns {Promise<string[]>} Hasta 6 textos cortos.
 */
// eslint-disable-next-line no-unused-vars
export async function sugerirDestacados(prenda, foto) {
  const prendas = (await todos('prendas')).filter((p) => p.id !== prenda.id);
  const nombre = String(prenda.nombre ?? '').trim().toLocaleLowerCase('es');
  const mismoTipo = nombre ? prendas.filter((p) => String(p.nombre ?? '').trim().toLocaleLowerCase('es') === nombre) : [];
  const fuente = mismoTipo.some((p) => p.destacados?.length) ? mismoTipo : prendas;
  return porFrecuencia(fuente.flatMap((p) => p.destacados ?? []), DESTACADOS_BASE, 6);
}
