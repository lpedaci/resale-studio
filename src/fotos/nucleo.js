// Procesamiento de una foto: orientación EXIF, control de calidad, ajuste automático,
// compresión (lado mayor 2160 px, WebP o JPEG a 0,85) y miniatura.
// Corre en el worker (OffscreenCanvas) o, si no hay soporte, en el hilo principal.

import { LADO_ANALISIS, medir, evaluar, calcularAjuste, aplicarAjuste } from './analisis.js';

export const LADO_FOTO = 2160;
export const LADO_MINIATURA = 480;
export const CALIDAD = 0.85;

/**
 * `lienzo(ancho, alto)` crea un canvas (OffscreenCanvas en el worker, <canvas> en la página).
 * Devuelve { foto, miniatura, ancho, alto, medidas, calidad }.
 */
export async function procesarImagen(blob, { ajusteAutomatico = true } = {}, lienzo) {
  // imageOrientation: 'from-image' endereza la foto según la orientación EXIF de la cámara.
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const dibujar = (lado, fuente = bmp, fw = bmp.width, fh = bmp.height) => {
    const f = Math.min(1, lado / Math.max(fw, fh));
    const w = Math.max(1, Math.round(fw * f));
    const h = Math.max(1, Math.round(fh * f));
    const c = lienzo(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fuente, 0, 0, w, h);
    return { c, ctx, w, h };
  };

  // Control de calidad sobre la versión chica, antes de cualquier ajuste.
  const chica = dibujar(LADO_ANALISIS);
  const datosChica = chica.ctx.getImageData(0, 0, chica.w, chica.h);
  const medidas = medir(datosChica.data, chica.w, chica.h);
  const calidad = evaluar(medidas);

  const grande = dibujar(LADO_FOTO);
  if (ajusteAutomatico) {
    const ajuste = calcularAjuste(datosChica.data, chica.w, chica.h);
    const img = grande.ctx.getImageData(0, 0, grande.w, grande.h);
    aplicarAjuste(img.data, ajuste);
    grande.ctx.putImageData(img, 0, 0);
  }
  const foto = await exportar(grande.c, CALIDAD);
  const mini = dibujar(LADO_MINIATURA, grande.c, grande.w, grande.h);
  const miniatura = await exportar(mini.c, 0.8);
  bmp.close?.();

  return { foto, miniatura, ancho: grande.w, alto: grande.h, medidas, calidad };
}

/** WebP si el navegador lo genera; si no, JPEG. */
async function exportar(canvas, quality) {
  const aBlob = (type) =>
    canvas.convertToBlob ? canvas.convertToBlob({ type, quality }) : new Promise((ok) => canvas.toBlob(ok, type, quality));
  const webp = await aBlob('image/webp');
  if (webp && webp.type === 'image/webp') return webp;
  return aBlob('image/jpeg');
}
