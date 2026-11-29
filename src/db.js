// Base de datos local (IndexedDB con `idb`). Todo queda en el dispositivo.
// Las fotos y las piezas se guardan como Blob en almacenes aparte, para que
// listar prendas no cargue imágenes en memoria.

import { openDB } from 'idb';

export const NOMBRE_DB = 'resale-studio';
/** Versión del esquema. Subirla junto con una migración en `upgrade`. */
export const VERSION_ESQUEMA = 1;

/** Almacenes con datos (sin blobs) que entran en `datos.json` de la copia. */
export const ALMACENES_DATOS = ['tandas', 'prendas', 'contactos', 'consultas', 'ventas', 'metricas', 'ajustes', 'meta'];
/** Almacenes con un Blob en el campo `blob`. En la copia van como archivos. */
export const ALMACENES_BLOB = ['fotos', 'piezas'];
export const TODOS_LOS_ALMACENES = [...ALMACENES_DATOS, ...ALMACENES_BLOB];

let dbPromise;

export function abrirDB() {
  dbPromise ??= openDB(NOMBRE_DB, VERSION_ESQUEMA, {
    upgrade(db, versionAnterior) {
      if (versionAnterior < 1) {
        const tandas = db.createObjectStore('tandas', { keyPath: 'id' });
        tandas.createIndex('inicio', 'inicio');

        const prendas = db.createObjectStore('prendas', { keyPath: 'id' });
        prendas.createIndex('tandaId', 'tandaId');
        prendas.createIndex('estado', 'estado');
        prendas.createIndex('creadaEl', 'creadaEl');

        const fotos = db.createObjectStore('fotos', { keyPath: 'id' });
        fotos.createIndex('prendaId', 'prendaId');

        const piezas = db.createObjectStore('piezas', { keyPath: 'id' });
        piezas.createIndex('prendaId', 'prendaId');

        db.createObjectStore('contactos', { keyPath: 'id' });

        const consultas = db.createObjectStore('consultas', { keyPath: 'id' });
        consultas.createIndex('contactoId', 'contactoId');
        consultas.createIndex('prendaId', 'prendaId');

        const ventas = db.createObjectStore('ventas', { keyPath: 'id' });
        ventas.createIndex('prendaId', 'prendaId');
        ventas.createIndex('contactoId', 'contactoId');

        const metricas = db.createObjectStore('metricas', { keyPath: 'id' });
        metricas.createIndex('prendaId', 'prendaId');

        // Ajustes: un solo documento con clave 'ajustes'.
        db.createObjectStore('ajustes', { keyPath: 'clave' });
        // Meta: pares clave/valor internos (fecha de la última copia, etc.).
        db.createObjectStore('meta', { keyPath: 'clave' });
      }
    },
    blocked() {
      console.warn('La base de datos está abierta en otra pestaña con una versión anterior.');
    },
  });
  return dbPromise;
}

export const nuevoId = () => crypto.randomUUID();

export async function todos(almacen) {
  return (await abrirDB()).getAll(almacen);
}
export async function porIndice(almacen, indice, valor) {
  return (await abrirDB()).getAllFromIndex(almacen, indice, valor);
}
export async function obtener(almacen, id) {
  return (await abrirDB()).get(almacen, id);
}
export async function guardar(almacen, valor) {
  await (await abrirDB()).put(almacen, valor);
  return valor;
}
export async function borrar(almacen, id) {
  return (await abrirDB()).delete(almacen, id);
}
export async function contar(almacen) {
  return (await abrirDB()).count(almacen);
}

export async function leerMeta(clave, porDefecto = null) {
  const r = await obtener('meta', clave);
  return r ? r.valor : porDefecto;
}
export async function guardarMeta(clave, valor) {
  return guardar('meta', { clave, valor });
}

/** Borra todos los almacenes en una sola transacción. */
export async function vaciarTodo() {
  const db = await abrirDB();
  const tx = db.transaction(TODOS_LOS_ALMACENES, 'readwrite');
  await Promise.all([...TODOS_LOS_ALMACENES.map((a) => tx.objectStore(a).clear()), tx.done]);
}

// ---------- Almacenamiento del navegador ----------

/** Pide que el navegador no borre los datos si le falta espacio. Devuelve true si quedó persistente. */
export async function pedirPersistencia() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function estadoAlmacenamiento() {
  const persistente = navigator.storage?.persisted ? await navigator.storage.persisted() : false;
  const est = navigator.storage?.estimate ? await navigator.storage.estimate() : {};
  return { persistente, usado: est.usage ?? null, disponible: est.quota ?? null };
}
