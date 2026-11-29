// Control de calidad de fotos: funciones puras sobre píxeles RGBA.
// Las usa el worker de la app y también el script de calibración (test/calibrar.mjs),
// así los umbrales calibrados son exactamente los que corren en el celular.

/** Lado mayor de la versión chica sobre la que se calcula todo (brief, sección 6.1). */
export const LADO_ANALISIS = 512;

/**
 * Umbrales calibrados con el set de test/fotos (ver test/calibracion.md).
 * Resultado: 98% de las variantes malas detectadas, 6% de falsas alarmas en fotos buenas.
 * nitidezMin, direccionMin y direccionNitidezMax: foto movida o fuera de foco.
 * brilloMin / oscurosMax: foto oscura. brilloMax, quemadosMax y quemadosBrilloMin: foto quemada.
 */
export const UMBRALES = {
  nitidezMin: 380,
  direccionMin: 0.28,
  direccionNitidezMax: 1750,
  brilloMin: 56,
  oscurosMax: 0.4,
  brilloMax: 216,
  quemadosMax: 0.1,
  quemadosBrilloMin: 120,
};

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * Mide la foto. `data` es RGBA de `ancho` x `alto` (lado mayor ~512).
 * - nitidez: varianza del laplaciano en las zonas con más detalle (promedio del 10% de bloques
 *   más nítidos). Así un fondo liso no hace parecer movida una foto nítida.
 * - brillo: luminancia media (0 a 255).
 * - direccion: relación entre el detalle horizontal y el vertical en esas mismas zonas (0 a 1).
 *   Una foto movida pierde detalle en la dirección del movimiento y queda cerca de 0.
 * - oscuros / quemados: fracción de píxeles casi negros (< 20) o casi blancos (> 245).
 */
export function medir(data, ancho, alto) {
  const n = ancho * alto;
  const gris = new Float32Array(n);
  let suma = 0;
  let oscuros = 0;
  let quemados = 0;
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const y = luma(data[i], data[i + 1], data[i + 2]);
    gris[p] = y;
    suma += y;
    if (y < 20) oscuros++;
    else if (y > 245) quemados++;
  }

  // Laplaciano de 4 vecinos, acumulado por bloques de 32 x 32.
  const B = 32;
  const bx = Math.ceil(ancho / B);
  const by = Math.ceil(alto / B);
  const s1 = new Float64Array(bx * by);
  const s2 = new Float64Array(bx * by);
  const ex = new Float64Array(bx * by);
  const ey = new Float64Array(bx * by);
  const cnt = new Uint32Array(bx * by);
  for (let y = 1; y < alto - 1; y++) {
    for (let x = 1; x < ancho - 1; x++) {
      const p = y * ancho + x;
      const l = gris[p - 1] + gris[p + 1] + gris[p - ancho] + gris[p + ancho] - 4 * gris[p];
      const b = Math.floor(y / B) * bx + Math.floor(x / B);
      s1[b] += l;
      s2[b] += l * l;
      const dx = gris[p + 1] - gris[p - 1];
      const dy = gris[p + ancho] - gris[p - ancho];
      ex[b] += dx * dx;
      ey[b] += dy * dy;
      cnt[b]++;
    }
  }
  const bloques = [];
  for (let b = 0; b < s1.length; b++) {
    if (cnt[b] < 64) continue;
    const m = s1[b] / cnt[b];
    bloques.push({ v: s2[b] / cnt[b] - m * m, ex: ex[b], ey: ey[b] });
  }
  bloques.sort((a, b) => b.v - a.v);
  const top = bloques.slice(0, Math.max(1, Math.round(bloques.length * 0.1)));
  const nitidez = top.reduce((a, x) => a + x.v, 0) / top.length;
  const sx = top.reduce((a, x) => a + x.ex, 0);
  const sy = top.reduce((a, x) => a + x.ey, 0);
  const direccion = Math.min(sx, sy) / Math.max(1e-9, Math.max(sx, sy));

  return { nitidez, direccion, brillo: suma / n, oscuros: oscuros / n, quemados: quemados / n };
}

/**
 * Evalúa las medidas contra los umbrales. Devuelve { ok, problemas: [{ tipo, mensaje }] }.
 * Los mensajes dicen qué pasó y qué hacer, sin culpa (brief, sección 7).
 */
export function evaluar(m, u = UMBRALES) {
  const problemas = [];
  if (m.brillo < u.brilloMin || m.oscuros > u.oscurosMax) {
    problemas.push({ tipo: 'oscura', mensaje: 'Está oscura. Probá con más luz.' });
  } else if (m.brillo > u.brilloMax || (m.quemados > u.quemadosMax && m.brillo > u.quemadosBrilloMin)) {
    // Los píxeles casi blancos solo cuentan si la foto es clara en general: las rayas blancas
    // de una tela de fondo no son una foto quemada.
    problemas.push({ tipo: 'quemada', mensaje: 'Está muy clara o quemada. Probá con menos luz directa.' });
  }
  // Una foto muy oscura o quemada también pierde detalle: no se suma "movida" en ese caso.
  // La direccionalidad baja solo cuenta si la nitidez general no es alta: una tela rayada
  // (como la que usa la vendedora de fondo) también tiene detalle en una sola dirección y está nítida.
  const movida = m.nitidez < u.nitidezMin || (m.direccion < u.direccionMin && m.nitidez < u.direccionNitidezMax);
  if (!problemas.length && movida) {
    problemas.push({ tipo: 'movida', mensaje: 'Parece movida. ¿Sacás otra?' });
  }
  return { ok: problemas.length === 0, problemas };
}

/**
 * Ajuste automático suave: niveles por percentiles de luminancia (1% y 99%) y balance de blancos
 * de "mundo gris" limitado. Devuelve una función que transforma un pixel RGBA en el lugar.
 * Se calcula sobre la versión chica y se aplica a la grande.
 */
export function calcularAjuste(data, ancho, alto) {
  const hist = new Uint32Array(256);
  let r = 0;
  let g = 0;
  let b = 0;
  const n = ancho * alto;
  for (let i = 0; i < data.length; i += 4) {
    hist[Math.round(luma(data[i], data[i + 1], data[i + 2]))]++;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  const percentil = (q) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= q * n) return v;
    }
    return 255;
  };
  // Estiramiento suave: como mucho lleva el 1% más oscuro a 0 y el 1% más claro a 255,
  // limitado a la mitad del recorrido para no exagerar el contraste.
  const bajo = Math.min(percentil(0.01), 40) * 0.5;
  const alto2 = 255 - (255 - Math.max(percentil(0.99), 215)) * 0.5;
  const escala = 255 / Math.max(1, alto2 - bajo);

  // Balance de blancos: ganancias por canal hacia el gris medio, limitadas a ±8%.
  const media = (r + g + b) / (3 * n);
  const lim = (x) => Math.min(1.08, Math.max(0.92, x));
  const gr = lim(media / Math.max(1, r / n));
  const gg = lim(media / Math.max(1, g / n));
  const gb = lim(media / Math.max(1, b / n));

  const lut = (ganancia) => {
    const t = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) t[v] = (v * ganancia - bajo) * escala;
    return t;
  };
  return { R: lut(gr), G: lut(gg), B: lut(gb) };
}

export function aplicarAjuste(data, { R, G, B }) {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = R[data[i]];
    data[i + 1] = G[data[i + 1]];
    data[i + 2] = B[data[i + 2]];
  }
}
