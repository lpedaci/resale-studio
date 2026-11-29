// Calibra los umbrales del control de calidad con test/fotos/variantes/ y escribe test/calibracion.md.
// Usa las mismas funciones que la app (src/fotos/analisis.js).
// Objetivo del brief: detectar al menos el 90% de las variantes malas con no más de 10% de falsas alarmas.
// Uso: `node test/calibrar.mjs` (después de `node test/generar-variantes.js`).

import sharp from 'sharp';
import { readdirSync, writeFileSync, existsSync } from 'node:fs';
import { medir, evaluar, LADO_ANALISIS, UMBRALES } from '../src/fotos/analisis.js';

const dir = new URL('./fotos/variantes/', import.meta.url);
const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');

const muestras = [];
for (const archivo of readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort()) {
  const m = archivo.match(/-(original(?:-\w+)?|movida|desenfocada|oscura|quemada|torcida|cortada)-esperado-(pasa|falla)\.jpg$/);
  const { data, info } = await sharp(ruta(new URL(archivo, dir)))
    .resize(LADO_ANALISIS, LADO_ANALISIS, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  muestras.push({ archivo, tipo: m[1], esperado: m[2], medidas: medir(data, info.width, info.height) });
}

// Capturas reales de la vendedora (privado/fotos-vendedora/, fuera del repositorio): fotos buenas sobre su
// tela rayada, con carteles. Se suman a las buenas porque su fondo habitual es justamente el caso difícil
// (rayas blancas). Si la carpeta no está (por ejemplo, en un clon del repositorio), se calibra sin ellas.
const dirVendedora = new URL('../privado/fotos-vendedora/', import.meta.url);
const fotosVendedora = existsSync(dirVendedora) ? readdirSync(dirVendedora).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort() : [];
for (const [i, archivo] of fotosVendedora.entries()) {
  const { data, info } = await sharp(ruta(new URL(archivo, dirVendedora)))
    .resize(LADO_ANALISIS, LADO_ANALISIS, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  muestras.push({ archivo: `vendedora-${i + 1}`, tipo: 'original', esperado: 'pasa', medidas: medir(data, info.width, info.height) });
}
const buenas = muestras.filter((s) => s.esperado === 'pasa');
const de = (...tipos) => muestras.filter((s) => tipos.includes(s.tipo));
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// ---- Búsqueda de umbrales ----
// Para cada control se arman candidatos (umbral, fotos malas detectadas, fotos buenas que fallan).
// Después se elige la combinación con más detección total cuyas falsas alarmas COMBINADAS
// (la unión de las tres listas) no pasen del 10% de las fotos buenas.
const FA_MAX = 0.1;
const rango = (a, b, paso) => Array.from({ length: Math.floor((b - a) / paso) + 1 }, (_, i) => +(a + i * paso).toFixed(4));

function candidatos(malas, combos, falla) {
  // Se queda, por cada conjunto de falsas alarmas, con el candidato que más detecta (frente de Pareto simple).
  const porFA = new Map();
  for (const params of combos) {
    const fa = buenas.filter((s) => falla(s, params)).map((s) => s.archivo).sort();
    if (fa.length / buenas.length > FA_MAX) continue;
    const det = malas.filter((s) => falla(s, params)).length;
    const clave = fa.join('|');
    const previo = porFA.get(clave);
    if (!previo || det > previo.det) porFA.set(clave, { params, det, fa });
  }
  return [...porFA.values()];
}
const producto = (...listas) => listas.reduce((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]]);

const malasNit = de('movida', 'desenfocada', 'original-movida');
const candNit = candidatos(
  malasNit,
  producto(rango(20, 1500, 10), rango(0, 0.6, 0.02), rango(0, 6000, 250)),
  (s, [t, d, tope]) => s.medidas.nitidez < t || (s.medidas.direccion < d && s.medidas.nitidez < tope),
);
const candOsc = candidatos(
  de('oscura'),
  producto(rango(20, 120, 1), rango(0.2, 0.95, 0.05)),
  (s, [b, o]) => s.medidas.brillo < b || s.medidas.oscuros > o,
);
const candQue = candidatos(
  de('quemada'),
  producto(rango(150, 250, 2), rango(0.05, 0.9, 0.05), rango(100, 220, 10)),
  (s, [b, q, bq]) => s.medidas.brillo > b || (s.medidas.quemados > q && s.medidas.brillo > bq),
);

const combinaciones = [];
for (const n of candNit)
  for (const o of candOsc)
    for (const q of candQue) {
      const fa = new Set([...n.fa, ...o.fa, ...q.fa]).size;
      if (fa / buenas.length <= FA_MAX) combinaciones.push({ n, o, q, det: n.det + o.det + q.det, fa });
    }
// Margen para fotos reales: entre las combinaciones que detectan casi lo mismo que la mejor
// (hasta 1% menos), se elige la de menos falsas alarmas.
const maxDet = Math.max(...combinaciones.map((c) => c.det));
const mejor = combinaciones
  .filter((c) => c.det >= maxDet * 0.99)
  .sort((x, y) => x.fa - y.fa || y.det - x.det)[0];

const elegidos = {
  nitidezMin: mejor.n.params[0],
  direccionMin: mejor.n.params[1],
  direccionNitidezMax: mejor.n.params[2],
  brilloMin: mejor.o.params[0],
  oscurosMax: mejor.o.params[1],
  brilloMax: mejor.q.params[0],
  quemadosMax: mejor.q.params[1],
  quemadosBrilloMin: mejor.q.params[2],
};
const FA_OBJETIVO = FA_MAX;

// ---- Evaluación con la regla completa de la app (evaluar) ----
const ev = (s, u) => evaluar(s.medidas, u);
const tabla = (u) => {
  const filas = [];
  for (const tipo of ['movida', 'desenfocada', 'oscura', 'quemada', 'torcida', 'cortada']) {
    const g = de(tipo);
    const det = g.filter((s) => !ev(s, u).ok).length;
    filas.push(`| ${tipo} | ${g.length} | ${det} | ${pct(det, g.length)}% |`);
  }
  const origenMala = de('original-movida');
  const detOrigen = origenMala.filter((s) => !ev(s, u).ok).length;
  filas.push(`| mala de origen (desenfocada) | ${origenMala.length} | ${detOrigen} | ${pct(detOrigen, origenMala.length)}% |`);
  const fa = buenas.filter((s) => !ev(s, u).ok);
  const malasObl = de('movida', 'desenfocada', 'oscura', 'quemada', 'original-movida');
  const detObl = malasObl.filter((s) => !ev(s, u).ok).length;
  return { filas, fa, detObl, totalObl: malasObl.length };
};
const r = tabla(elegidos);
const anterior = tabla(UMBRALES);

const f2 = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');
const informe = `# Calibración del control de calidad de fotos

Generado por \`node test/calibrar.mjs\` el ${new Date().toISOString().slice(0, 10)}.

## Set

- ${buenas.length} fotos buenas: prendas reales de Unsplash (sobre superficies lisas y rayadas, en percha, puestas, calzado, ropa de niños) y ${fotosVendedora.length} capturas reales de la vendedora sobre su tela rayada de fondo, con carteles (no se versionan).
- ${muestras.length - buenas.length} fotos malas: variantes generadas por \`test/generar-variantes.js\` (movida, fuera de foco, oscura, quemada, torcida y cortada) y 1 foto mala de origen (la 13, desenfocada).
- Todas se miden a ${LADO_ANALISIS} px de lado mayor, con las mismas funciones que corren en la app (\`src/fotos/analisis.js\`).

## Umbrales elegidos

Criterio: entre las combinaciones de umbrales cuyas falsas alarmas combinadas (una foto buena que falla por cualquier control) no pasan del ${FA_OBJETIVO * 100}% (brief, sección 6.3), y que detectan hasta un 1% menos que la mejor, se elige la de menos falsas alarmas. Así queda margen para fotos reales.

| Control | Regla | Umbral |
|---|---|---|
| Movida o fuera de foco | nitidez (varianza del laplaciano en el 10% de bloques más nítidos) menor que; o direccionalidad del detalle menor que, si la nitidez es menor que | ${f2(elegidos.nitidezMin)}; ${f2(elegidos.direccionMin)} si nitidez < ${f2(elegidos.direccionNitidezMax)} |
| Oscura | brillo medio menor que, o fracción de píxeles casi negros mayor que | ${f2(elegidos.brilloMin)} / ${f2(elegidos.oscurosMax)} |
| Quemada | brillo medio mayor que; o fracción de píxeles casi blancos mayor que, si el brillo medio es mayor que | ${f2(elegidos.brilloMax)}; ${f2(elegidos.quemadosMax)} si brillo > ${f2(elegidos.quemadosBrilloMin)} |

## Resultado con estos umbrales

| Variante | Fotos | Detectadas | Detección |
|---|---|---|---|
${r.filas.join('\n')}

- **Detección total de los controles del MVP** (movida, fuera de foco, oscura, quemada): ${r.detObl} de ${r.totalObl} (**${pct(r.detObl, r.totalObl)}%**). Objetivo: 90% o más.
- **Falsas alarmas en fotos buenas:** ${r.fa.length} de ${buenas.length} (**${pct(r.fa.length, buenas.length)}%**). Objetivo: 10% o menos.${
  r.fa.length ? `\n  - ${r.fa.map((s) => `\`${s.archivo}\`: ${ev(s, elegidos).problemas.map((p) => p.tipo).join(', ')} (nitidez ${f2(s.medidas.nitidez)}, brillo ${f2(s.medidas.brillo)})`).join('\n  - ')}` : ''
}
- **Torcida y cortada** son opcionales en el MVP (sección 6.1) y no tienen un control propio: la tabla muestra cuántas caen igual por otro control. Quedan anotadas como mejora futura.

## Medidas de las fotos buenas

| Foto | Nitidez | Direccionalidad | Brillo | Casi negros | Casi blancos |
|---|---|---|---|---|---|
${buenas.map((s) => `| ${s.archivo.replace('-original-esperado-pasa.jpg', '').replace('Screenshot ', '')} | ${f2(s.medidas.nitidez)} | ${f2(s.medidas.direccion)} | ${f2(s.medidas.brillo)} | ${f2(s.medidas.oscuros)} | ${f2(s.medidas.quemados)} |`).join('\n')}

## Fotos de etiqueta

Una etiqueta de cerca no es una prenda: los renglones de texto tienen detalle en una sola dirección (como las rayas)
y una etiqueta blanca o negra llena la foto de píxeles muy claros u oscuros. Para el rol "etiqueta", la app usa solo
la nitidez general y el brillo medio (sin direccionalidad ni fracción de píxeles extremos). Ver \`src/prendas.js\`.

## Umbrales que tiene hoy la app (\`src/fotos/analisis.js\`)

Detección ${pct(anterior.detObl, anterior.totalObl)}%, falsas alarmas ${pct(anterior.fa.length, buenas.length)}%. Si estos números no coinciden con los de arriba, hay que copiar los umbrales elegidos a \`UMBRALES\`.
`;
writeFileSync(new URL('./calibracion.md', import.meta.url), informe);
console.log(JSON.stringify(elegidos), `detección ${pct(r.detObl, r.totalObl)}%`, `falsas alarmas ${pct(r.fa.length, buenas.length)}%`);
console.log(r.filas.join('\n'));
