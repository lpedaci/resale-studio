// Genera variantes malas de las fotos de prendas del set de prueba (brief, sección 6.3, punto 3).
// Entrada: test/fotos/libres/ (fotos de prendas, no las de etiquetas).
// Salida: test/fotos/variantes/<foto>-<tipo>-esperado-<pasa|falla>.jpg
// Uso: `node test/generar-variantes.js`

import sharp from 'sharp';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';

const raiz = new URL('./fotos/', import.meta.url);
const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const indice = JSON.parse(readFileSync(new URL('libres/indice.json', raiz), 'utf8'));
const salida = new URL('variantes/', raiz);
rmSync(salida, { recursive: true, force: true });
mkdirSync(salida, { recursive: true });

// Fotos que ya vienen con un problema de origen (revisadas a mano): se esperan como falla.
const MALAS_DE_ORIGEN = { '13-percha.jpg': 'movida' };

// Pseudoaleatorio determinístico, para que las variantes sean siempre las mismas.
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const entre = (a, b) => a + (b - a) * azar();

const prendas = indice.filter((f) => f.categoria !== 'etiqueta');
let total = 0;
for (const f of prendas) {
  const archivo = f.archivo.split('/').pop();
  const base = archivo.replace('.jpg', '');
  const entrada = ruta(new URL(f.archivo, raiz));
  const img = () => sharp(entrada).rotate();
  const { width, height } = await img().metadata();
  const guardar = (s, tipo, esperado) => {
    total++;
    return s.jpeg({ quality: 88 }).toFile(ruta(new URL(`${base}-${tipo}-esperado-${esperado}.jpg`, salida)));
  };

  const malaOrigen = MALAS_DE_ORIGEN[archivo];
  await guardar(img(), malaOrigen ? `original-${malaOrigen}` : 'original', malaOrigen ? 'falla' : 'pasa');

  // Movida: desenfoque de movimiento horizontal o vertical de 1,5% a 3% del ancho.
  const largo = Math.round((width * entre(0.015, 0.03)) / 2) * 2 + 1;
  const horizontal = azar() < 0.6;
  // sharp pide núcleos de al menos 3 x 3: se usa una sola fila (o columna) con unos y el resto en cero.
  const kernel = [];
  for (let y = 0; y < (horizontal ? 3 : largo); y++)
    for (let x = 0; x < (horizontal ? largo : 3); x++) kernel.push((horizontal ? y : x) === 1 ? 1 : 0);
  await guardar(
    img().convolve({ width: horizontal ? largo : 3, height: horizontal ? 3 : largo, kernel }),
    'movida',
    'falla',
  );
  // Fuera de foco: desenfoque gaussiano.
  await guardar(img().blur(entre(4, 8)), 'desenfocada', 'falla');
  // Oscura: subexpuesta.
  await guardar(img().linear(entre(0.18, 0.32), 0).gamma(1.2), 'oscura', 'falla');
  // Quemada: sobreexpuesta, con luces recortadas.
  await guardar(img().linear(entre(1.8, 2.4), entre(50, 80)), 'quemada', 'falla');
  // Torcida: rotada entre 5 y 15 grados (control opcional en el MVP).
  const angulo = entre(5, 15) * (azar() < 0.5 ? -1 : 1);
  // Se rota (el lienzo crece) y se recorta el centro al tamaño original, sin reescalar: así no se agrega desenfoque.
  const rotada = await img().rotate(angulo, { background: '#ffffff' }).toBuffer({ resolveWithObject: true });
  await guardar(
    sharp(rotada.data).extract({
      left: Math.round((rotada.info.width - width) / 2),
      top: Math.round((rotada.info.height - height) / 2),
      width,
      height,
    }),
    'torcida',
    'falla',
  );
  // Cortada: recorte central del 55%, la prenda toca los bordes (control opcional en el MVP).
  const w = Math.round(width * 0.55);
  const h = Math.round(height * 0.55);
  await guardar(img().extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) / 2), width: w, height: h }), 'cortada', 'falla');
}
console.log(`${total} imágenes en test/fotos/variantes/ (${prendas.length} originales y sus variantes).`);
