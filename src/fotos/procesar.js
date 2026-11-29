// Entrada única para procesar fotos desde la interfaz.
// Usa el worker si el navegador tiene OffscreenCanvas; si no, procesa en la página.

import { procesarImagen } from './nucleo.js';

let worker = null;
let siguiente = 0;
const pendientes = new Map();

function obtenerWorker() {
  if (worker !== null) return worker;
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return (worker = false);
  try {
    worker = new Worker(new URL('./procesar.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const p = pendientes.get(data.id);
      if (!p) return;
      pendientes.delete(data.id);
      data.ok ? p.ok(data.r) : p.mal(new Error(data.error));
    };
  } catch {
    worker = false;
  }
  return worker;
}

/** Procesa la foto elegida. Devuelve { foto, miniatura, ancho, alto, medidas, calidad }. */
export function procesarFoto(archivo, opciones = {}) {
  const w = obtenerWorker();
  if (!w) {
    return procesarImagen(archivo, opciones, (ancho, alto) => Object.assign(document.createElement('canvas'), { width: ancho, height: alto }));
  }
  return new Promise((ok, mal) => {
    const id = ++siguiente;
    pendientes.set(id, { ok, mal });
    w.postMessage({ id, blob: archivo, opciones });
  });
}
