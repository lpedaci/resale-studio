// Preparación de la foto de etiqueta para el OCR: escala de grises, estiramiento de contraste
// y tamaño de trabajo de hasta 1600 px de lado mayor. Función pura sobre RGBA; la usan la app y el test.

export const LADO_OCR = 1600;

/** Devuelve { data, ancho, alto } en RGBA gris, reescalado (vecino más cercano) a `lado` como máximo. */
export function prepararParaOcr(data, ancho, alto, lado = LADO_OCR) {
  const f = Math.min(1, lado / Math.max(ancho, alto));
  const w = Math.round(ancho * f);
  const h = Math.round(alto * f);
  const gris = new Uint8ClampedArray(w * h);
  const hist = new Uint32Array(256);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(alto - 1, Math.floor(y / f));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(ancho - 1, Math.floor(x / f));
      const i = (sy * ancho + sx) * 4;
      const v = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      gris[y * w + x] = v;
      hist[v]++;
    }
  }
  // Estiramiento de contraste entre los percentiles 2 y 98.
  const total = w * h;
  let acc = 0;
  let bajo = 0;
  let alto2 = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc <= total * 0.02) bajo = v;
    if (acc >= total * 0.98) {
      alto2 = v;
      break;
    }
  }
  const escala = 255 / Math.max(1, alto2 - bajo);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const v = (gris[p] - bajo) * escala;
    out[p * 4] = out[p * 4 + 1] = out[p * 4 + 2] = v;
    out[p * 4 + 3] = 255;
  }
  return { data: out, ancho: w, alto: h };
}
