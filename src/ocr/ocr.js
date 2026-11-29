// OCR de etiquetas en el dispositivo (Tesseract.js, español e inglés). Nada sale del celular.
// Tesseract se carga recién cuando hace falta, desde los archivos de la app (public/tesseract/),
// y el service worker lo guarda para usarlo sin conexión.

import { prepararParaOcr, LADO_OCR } from './preparar.js';
import { leerEtiqueta } from './leer.js';
import { extraerDeEtiqueta } from './extraer.js';

let workerPromesa = null;
let temporizador = null;
const BASE = import.meta.env.BASE_URL;
const INACTIVO_MS = 2 * 60 * 1000;

async function obtenerWorker() {
  workerPromesa ??= (async () => {
    const { createWorker } = await import('tesseract.js');
    return createWorker(['spa', 'eng'], 1, {
      workerPath: `${BASE}tesseract/worker.min.js`,
      corePath: `${BASE}tesseract/core`,
      langPath: `${BASE}tesseract/lang`,
      gzip: true,
      // Los idiomas quedan guardados en IndexedDB del navegador para la próxima vez.
      cacheMethod: 'write',
    });
  })().catch((err) => {
    workerPromesa = null;
    throw err;
  });
  return workerPromesa;
}

/** Libera la memoria del OCR después de un rato sin usarlo. */
function programarCierre() {
  clearTimeout(temporizador);
  temporizador = setTimeout(async () => {
    const p = workerPromesa;
    workerPromesa = null;
    (await p)?.terminate();
  }, INACTIVO_MS);
}

async function lienzoGris(blob, lado) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const f = Math.min(1, LADO_OCR / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * f);
  const h = Math.round(bmp.height * f);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const prep = prepararParaOcr(ctx.getImageData(0, 0, w, h).data, w, h, lado);
  const salida = Object.assign(document.createElement('canvas'), { width: prep.ancho, height: prep.alto });
  salida.getContext('2d').putImageData(new ImageData(prep.data, prep.ancho, prep.alto), 0, 0);
  return salida;
}

/**
 * Lee marca y talle de la foto de la etiqueta.
 * Devuelve { marca: {valor, confianza} | null, talle: {valor, confianza} | null }.
 * Si algo falla, devuelve nada sugerido (sin mensajes de error: brief, sección 6.2).
 */
export async function leerMarcaYTalle(blob, marcasConocidas = []) {
  try {
    const worker = await obtenerWorker();
    const imagenes = [await lienzoGris(blob, 1600), await lienzoGris(blob, 800)];
    const texto = await leerEtiqueta(worker, imagenes);
    programarCierre();
    return extraerDeEtiqueta(texto, marcasConocidas);
  } catch (err) {
    console.warn('OCR no disponible:', err);
    return { marca: null, talle: null };
  }
}
