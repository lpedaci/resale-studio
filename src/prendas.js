// Reglas de negocio de prendas y tandas que comparten varias pantallas.

import { todos, porIndice, obtener, guardar, borrar, nuevoId, leerMeta, guardarMeta, abrirDB } from './db.js';
import { formatearFechaLarga } from './ajustes.js';
import { evaluar, UMBRALES } from './fotos/analisis.js';

export const CATEGORIAS = { ninos: 'Niños', mujer: 'Mujer', hombre: 'Hombre' };

/** Lo que le falta a una prenda para estar lista, en el orden en que conviene completarlo. */
export function faltantes(p) {
  const f = [];
  if (!p.tieneFotoPrincipal) f.push('foto');
  if (!p.nombre?.trim()) f.push('nombre');
  if (!p.categoria) f.push('categoría');
  if (!p.talle?.toString().trim()) f.push('talle');
  if (!(Number(p.precio) > 0)) f.push('precio');
  return f;
}

/** Título de la prenda tal como aparece en las piezas: "Short ZARA". */
export const tituloPrenda = (p) => [p.nombre, p.marca].filter((x) => x?.trim()).join(' ') || 'Prenda sin nombre';

/** Domingo siguiente a una fecha (si ya es domingo, ese mismo día). */
export function proximoDomingo(desde = new Date()) {
  const d = new Date(desde);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return d;
}

export const nombreTanda = (t) => `Tanda del ${formatearFechaLarga(t.publicacion)}`;

/** La tanda en curso: la más reciente sin publicar. */
export async function tandaEnCurso() {
  const abiertas = (await todos('tandas')).filter((t) => !t.publicadaEl);
  abiertas.sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)));
  return abiertas[0] ?? null;
}

/** Prendas de una tanda en el orden guardado en la tanda. */
export async function prendasDeTanda(tanda) {
  const lista = await porIndice('prendas', 'tandaId', tanda.id);
  const orden = new Map((tanda.orden ?? []).map((id, i) => [id, i]));
  return lista.sort((a, b) => (orden.get(a.id) ?? 1e9) - (orden.get(b.id) ?? 1e9) || String(a.creadaEl).localeCompare(String(b.creadaEl)));
}

/**
 * URLs de miniaturas (foto principal) para una lista de prendas.
 * Devuelve { urls: Map(prendaId → url), liberar() } para revocar las URLs al salir.
 */
export async function miniaturas(prendas) {
  const urls = new Map();
  for (const p of prendas) {
    const fotos = await porIndice('fotos', 'prendaId', p.id);
    const principal = fotos.find((f) => f.rol === 'principal') ?? fotos[0];
    const img = principal?.miniatura ?? principal?.blob;
    if (img) urls.set(p.id, URL.createObjectURL(img));
  }
  return { urls, liberar: () => urls.forEach((u) => URL.revokeObjectURL(u)) };
}

/** Marca en cada prenda si tiene foto principal (dato derivado, no se guarda). */
export async function conDatosDeFotos(prendas) {
  const fotos = await todos('fotos');
  const conPrincipal = new Set(fotos.filter((f) => f.rol === 'principal').map((f) => f.prendaId));
  return prendas.map((p) => ({ ...p, tieneFotoPrincipal: conPrincipal.has(p.id) }));
}

/** Resumen corto de lo que falta en la tanda: "4 listas, 2 sin precio". */
export function resumenTanda(prendas) {
  const listas = prendas.filter((p) => faltantes(p).length === 0).length;
  const conteo = {};
  for (const p of prendas) for (const f of faltantes(p)) conteo[f] = (conteo[f] ?? 0) + 1;
  const partes = [`${listas} ${listas === 1 ? 'lista' : 'listas'}`];
  for (const [f, n] of Object.entries(conteo)) partes.push(`${n} sin ${f}`);
  return partes.join(', ');
}

// ---------- Carga de prendas ----------

/** Pasos de la carga, en orden. */
export const PASOS = [
  { id: 'foto', titulo: 'Foto principal' },
  { id: 'etiqueta', titulo: 'Etiqueta' },
  { id: 'extras', titulo: 'Fotos extra' },
  { id: 'datos', titulo: 'Datos' },
  { id: 'revision', titulo: 'Revisión' },
];

/** La tanda en curso; si no hay, la crea (publicación prevista: el domingo siguiente). */
export async function asegurarTanda() {
  const actual = await tandaEnCurso();
  if (actual) return actual;
  const ahora = new Date();
  // Desde mañana: si hoy es domingo (día de publicar), la tanda nueva es para el domingo que viene.
  const domingo = proximoDomingo(new Date(ahora.getTime() + 864e5));
  const tanda = { id: nuevoId(), inicio: ahora.toISOString(), publicacion: domingo.toISOString(), orden: [], publicadaEl: null, portada: null };
  return guardar('tandas', tanda);
}

/** Crea una prenda en borrador dentro de la tanda en curso. */
export async function crearPrenda() {
  const tanda = await asegurarTanda();
  const prenda = {
    id: nuevoId(),
    tandaId: tanda.id,
    creadaEl: new Date().toISOString(),
    nombre: '',
    marca: '',
    categoria: null,
    talle: '',
    precio: null,
    condicion: 'usada',
    destacados: [],
    estado: 'borrador',
    piezas: [],
    ajustesDeDiseno: {},
    lecturaEtiqueta: null,
  };
  await guardar('prendas', prenda);
  tanda.orden = [...(tanda.orden ?? []), prenda.id];
  await guardar('tandas', tanda);
  return prenda;
}

/**
 * Aplica cambios a una prenda. Lee y escribe en la misma transacción: IndexedDB ordena las transacciones
 * de escritura, así dos actualizaciones a la vez (la usuaria escribiendo y la lectura de la etiqueta
 * en segundo plano) no se pisan con datos viejos.
 */
export async function actualizarPrenda(id, cambios) {
  const db = await abrirDB();
  const tx = db.transaction('prendas', 'readwrite');
  const p = await tx.store.get(id);
  if (!p) {
    await tx.done;
    return null;
  }
  const nueva = { ...p, ...cambios, actualizadaEl: new Date().toISOString() };
  await tx.store.put(nueva);
  await tx.done;
  return nueva;
}

export const fotosDePrenda = async (prendaId) =>
  (await porIndice('fotos', 'prendaId', prendaId)).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

/**
 * Guarda una foto procesada. Para los roles únicos (principal, etiqueta) reemplaza la anterior.
 * `procesada`: resultado de procesarFoto().
 */
export async function guardarFoto(prendaId, rol, procesada) {
  const existentes = await fotosDePrenda(prendaId);
  if (rol === 'principal' || rol === 'etiqueta') {
    for (const f of existentes.filter((x) => x.rol === rol)) await borrar('fotos', f.id);
  }
  // Una etiqueta de cerca es distinta de una prenda: los renglones de texto tienen detalle en una sola
  // dirección (como las rayas) y una etiqueta blanca o negra llena casi toda la foto de píxeles muy claros
  // u oscuros. Ahí solo se usan la nitidez general y el brillo medio.
  const UMBRALES_ETIQUETA = { ...UMBRALES, direccionMin: 0, quemadosMax: 1, oscurosMax: 1 };
  const calidad = rol === 'etiqueta' && procesada.medidas ? evaluar(procesada.medidas, UMBRALES_ETIQUETA) : procesada.calidad;
  const foto = {
    id: nuevoId(),
    prendaId,
    rol,
    orden: rol === 'principal' ? 0 : rol === 'etiqueta' ? 1 : 2 + existentes.filter((x) => x.rol !== 'principal' && x.rol !== 'etiqueta').length,
    blob: procesada.foto,
    miniatura: procesada.miniatura,
    ancho: procesada.ancho,
    alto: procesada.alto,
    calidad: { ...calidad, medidas: procesada.medidas, aceptada: calidad.ok },
    creadaEl: new Date().toISOString(),
  };
  return guardar('fotos', foto);
}

/** Borra una prenda con sus fotos, piezas y su lugar en la tanda. */
export async function borrarPrenda(id) {
  const p = await obtener('prendas', id);
  const db = await abrirDB();
  const tx = db.transaction(['prendas', 'fotos', 'piezas', 'tandas', 'metricas'], 'readwrite');
  for (const almacen of ['fotos', 'piezas']) {
    for (const k of await tx.objectStore(almacen).index('prendaId').getAllKeys(id)) await tx.objectStore(almacen).delete(k);
  }
  for (const k of await tx.objectStore('metricas').index('prendaId').getAllKeys(id)) await tx.objectStore('metricas').delete(k);
  if (p?.tandaId) {
    const t = await tx.objectStore('tandas').get(p.tandaId);
    if (t) await tx.objectStore('tandas').put({ ...t, orden: (t.orden ?? []).filter((x) => x !== id) });
  }
  await tx.objectStore('prendas').delete(id);
  await tx.done;
  const enCurso = await leerMeta('cargaEnCurso');
  if (enCurso?.prendaId === id) await guardarMeta('cargaEnCurso', null);
}

/** Recuerda dónde quedó la carga para seguir ahí si se cierra la app. */
export const recordarCarga = (prendaId, paso) => guardarMeta('cargaEnCurso', prendaId ? { prendaId, paso } : null);
export const cargaEnCurso = () => leerMeta('cargaEnCurso');

/** La prenda con datos pendientes que sigue, en el orden de la tanda, y el primer dato que le falta. */
export async function siguientePendiente(despuesDe = null) {
  const tanda = await tandaEnCurso();
  if (!tanda) return null;
  const prendas = await conDatosDeFotos(await prendasDeTanda(tanda));
  const desde = despuesDe ? prendas.findIndex((p) => p.id === despuesDe) + 1 : 0;
  const orden = [...prendas.slice(desde), ...prendas.slice(0, desde)];
  const p = orden.find((x) => x.id !== despuesDe && faltantes(x).length);
  if (!p) return null;
  const falta = faltantes(p)[0];
  return { prenda: p, paso: falta === 'foto' ? 'foto' : 'datos', campo: falta };
}
