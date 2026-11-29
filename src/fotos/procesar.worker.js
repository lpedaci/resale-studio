// Worker de fotos: procesa fuera del hilo principal para que la pantalla no se trabe.

import { procesarImagen } from './nucleo.js';

self.onmessage = async ({ data: { id, blob, opciones } }) => {
  try {
    const r = await procesarImagen(blob, opciones, (w, h) => new OffscreenCanvas(w, h));
    self.postMessage({ id, ok: true, r });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message ?? err) });
  }
};
