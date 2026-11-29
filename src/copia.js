// Copia de seguridad: un ZIP con `datos.json` y las carpetas `fotos/` y `piezas/`.
// La importación valida la copia antes de tocar nada, y después reemplaza o combina.

import {
  abrirDB, ALMACENES_DATOS, ALMACENES_BLOB, TODOS_LOS_ALMACENES, VERSION_ESQUEMA,
  guardarMeta, leerMeta,
} from './db.js';

export const APP = 'resale-studio';
const DIAS_RECORDATORIO = 30;

const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };
const extension = (tipo) => EXT[tipo] ?? 'bin';
const claveDe = (almacen) => (almacen === 'ajustes' || almacen === 'meta' ? 'clave' : 'id');

export class ErrorCopia extends Error {}

// JSZip se carga solo cuando se usa la copia (no pesa en el arranque).
const cargarZip = async () => (await import('jszip')).default;

/** Arma el ZIP con todos los datos. `progreso(hechos, total)` informa el avance. */
export async function exportarCopia(progreso = () => {}) {
  const db = await abrirDB();
  const JSZip = await cargarZip();
  const zip = new JSZip();
  const datos = { app: APP, version: VERSION_ESQUEMA, exportadoEl: new Date().toISOString(), almacenes: {} };

  for (const a of ALMACENES_DATOS) {
    datos.almacenes[a] = (await db.getAll(a)).filter((r) => !(a === 'meta' && r.clave === 'ultimaCopia'));
  }

  // Cada campo con un Blob (la foto y su miniatura) va como archivo aparte dentro del ZIP.
  const conBlob = [];
  for (const a of ALMACENES_BLOB) {
    const registros = await db.getAll(a);
    datos.almacenes[a] = registros.map((r) => {
      const plano = {};
      const archivos = {};
      for (const [campo, valor] of Object.entries(r)) {
        if (valor instanceof Blob) {
          const archivo = `${a}/${r.id}${campo === 'blob' ? '' : '-' + campo}.${extension(valor.type)}`;
          conBlob.push([archivo, valor]);
          archivos[campo] = { archivo, tipo: valor.type };
        } else plano[campo] = valor;
      }
      return { ...plano, archivos };
    });
  }

  const total = conBlob.length + 1;
  conBlob.forEach(([archivo, blob], i) => {
    zip.file(archivo, blob, { binary: true });
    progreso(i + 1, total);
  });
  zip.file('datos.json', JSON.stringify(datos, null, 2));

  // Las fotos ya están comprimidas: se guardan sin volver a comprimir.
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE', mimeType: 'application/zip' });
  progreso(total, total);
  return { blob, nombre: `resale-studio-copia-${new Date().toISOString().slice(0, 10)}.zip`, resumen: resumir(datos) };
}

export async function marcarCopiaHecha() {
  await guardarMeta('ultimaCopia', new Date().toISOString());
}

/** Devuelve true si conviene recordar la copia: hay datos y pasaron más de 30 días (o nunca se hizo). */
export async function hayQueRecordarCopia() {
  const db = await abrirDB();
  if ((await db.count('prendas')) + (await db.count('contactos')) === 0) return false;
  const ultima = await leerMeta('ultimaCopia');
  if (!ultima) return true;
  return Date.now() - new Date(ultima).getTime() > DIAS_RECORDATORIO * 864e5;
}

function resumir(datos) {
  const n = (a) => datos.almacenes[a]?.length ?? 0;
  return { prendas: n('prendas'), fotos: n('fotos'), piezas: n('piezas'), contactos: n('contactos'), tandas: n('tandas'), ventas: n('ventas'), consultas: n('consultas') };
}

/**
 * Lee y valida un ZIP. No modifica nada.
 * Devuelve { resumen, exportadoEl, aplicar(modo) } con modo 'reemplazar' | 'combinar'.
 */
export async function leerCopia(archivo) {
  let zip;
  try {
    const JSZip = await cargarZip();
    zip = await JSZip.loadAsync(archivo);
  } catch {
    throw new ErrorCopia('El archivo no es una copia de Resale Studio. Elegí el ZIP que descargaste desde "Hacer copia".');
  }
  const json = zip.file('datos.json');
  if (!json) throw new ErrorCopia('Al ZIP le falta datos.json. Elegí el ZIP que descargaste desde "Hacer copia".');

  let datos;
  try {
    datos = JSON.parse(await json.async('string'));
  } catch {
    throw new ErrorCopia('El archivo datos.json está dañado. Probá con otra copia.');
  }
  if (datos?.app !== APP || typeof datos.almacenes !== 'object') {
    throw new ErrorCopia('El archivo no es una copia de Resale Studio.');
  }
  if (!Number.isInteger(datos.version) || datos.version > VERSION_ESQUEMA) {
    throw new ErrorCopia('La copia es de una versión más nueva de la app. Actualizá la app y probá de nuevo.');
  }

  for (const a of TODOS_LOS_ALMACENES) {
    const lista = datos.almacenes[a] ?? [];
    if (!Array.isArray(lista) || lista.some((r) => !r || r[claveDe(a)] == null)) {
      throw new ErrorCopia(`La copia tiene datos inválidos en "${a}". Probá con otra copia.`);
    }
  }

  const faltantes = ALMACENES_BLOB.flatMap((a) => datos.almacenes[a] ?? [])
    .flatMap(archivosDe)
    .filter(({ archivo }) => !zip.file(archivo));
  if (faltantes.length) {
    throw new ErrorCopia(`A la copia le faltan ${faltantes.length} imágenes. Probá con otra copia.`);
  }

  return {
    resumen: resumir(datos),
    exportadoEl: datos.exportadoEl,
    aplicar: (modo, progreso) => aplicarCopia(zip, datos, modo, progreso),
  };
}

/** Archivos de un registro: formato actual ({ archivos: { campo: { archivo, tipo } } }) o el de la etapa 1 (archivo, tipoArchivo). */
function archivosDe(r) {
  if (r.archivos) return Object.entries(r.archivos).map(([campo, x]) => ({ campo, archivo: x.archivo, tipo: x.tipo }));
  return r.archivo ? [{ campo: 'blob', archivo: r.archivo, tipo: r.tipoArchivo }] : [];
}

async function aplicarCopia(zip, datos, modo, progreso = () => {}) {
  // Primero se leen todos los blobs (fuera de la transacción, que no admite esperas ajenas).
  const blobs = new Map();
  const conArchivo = ALMACENES_BLOB.flatMap((a) => (datos.almacenes[a] ?? []).flatMap(archivosDe));
  let hechos = 0;
  for (const { archivo, tipo } of conArchivo) {
    const data = await zip.file(archivo).async('blob');
    blobs.set(archivo, new Blob([data], { type: tipo || 'application/octet-stream' }));
    progreso(++hechos, conArchivo.length + 1);
  }

  const db = await abrirDB();
  const tx = db.transaction(TODOS_LOS_ALMACENES, 'readwrite');
  const ops = [];
  let agregados = 0;
  for (const a of TODOS_LOS_ALMACENES) {
    const store = tx.objectStore(a);
    const lista = datos.almacenes[a] ?? [];
    if (modo === 'reemplazar') {
      if (a === 'meta') continue; // la fecha de la última copia del dispositivo se conserva
      ops.push(store.clear());
    }
    // Al combinar, los ajustes actuales se conservan.
    if (modo === 'combinar' && a === 'ajustes') continue;
    for (const r of lista) {
      let valor = r;
      if (ALMACENES_BLOB.includes(a)) {
        const { archivo, tipoArchivo, archivos, ...resto } = r;
        valor = { ...resto, blob: null };
        for (const x of archivosDe(r)) valor[x.campo] = blobs.get(x.archivo);
      }
      if (modo === 'combinar') {
        // Combinar: se agrega lo que no existe; lo que ya está en el dispositivo no se pisa.
        ops.push(store.getKey(r[claveDe(a)]).then((k) => (k === undefined ? (agregados++, store.put(valor)) : null)));
      } else {
        agregados++;
        ops.push(store.put(valor));
      }
    }
  }
  await Promise.all([...ops, tx.done]);
  progreso(conArchivo.length + 1, conArchivo.length + 1);
  return { agregados };
}
