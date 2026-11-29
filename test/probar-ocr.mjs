// Informe de acierto del OCR de etiquetas (brief, sección 6.3).
// 1. Genera etiquetas sintéticas con marca y talle conocidos (tipografías, tamaños y ángulos distintos)
//    en test/fotos/etiquetas-sinteticas/.
// 2. Lee esas etiquetas y las fotos reales de etiquetas de test/fotos/libres/ con Tesseract.js
//    (mismos idiomas y modelos que la app) y la extracción de src/ocr/extraer.js.
// 3. Escribe test/ocr.md con el porcentaje de marcas y talles bien sugeridos y las sugerencias erróneas.
// Uso: `node scripts/copiar-tesseract.mjs && node test/probar-ocr.mjs`

import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { extraerDeEtiqueta, normalizar } from '../src/ocr/extraer.js';
import { prepararParaOcr } from '../src/ocr/preparar.js';
import { leerEtiqueta } from '../src/ocr/leer.js';

const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const fotos = new URL('./fotos/', import.meta.url);
const dirSint = new URL('etiquetas-sinteticas/', fotos);
rmSync(dirSint, { recursive: true, force: true });
mkdirSync(dirSint, { recursive: true });

// ---------- 1. Etiquetas sintéticas ----------
const CASOS = [
  ['ZARA', 'M', 'EUR M  MEX 28  USA S'], ['AYRES', '40', 'TALLE 40'], ['RAPSODIA', 'S', 'TALLE S'],
  ['JAZMÍN CHEBAR', '1', 'TALLE 1'], ['KOSIUKO', 'L', 'SIZE L'], ['CHEEKY', '8 años', '8 AÑOS'],
  ['MANGO', '38', 'EUR 38'], ['UMA', 'XS', 'TALLE XS'], ['GRISINO', '4 años', '4 AÑOS'],
  ['LEVI’S', '32', 'W 32 L 34  SIZE 32'], ['NIKE', 'XL', 'SIZE XL'], ['ADIDAS', 'M', 'TALLE M'],
  ['VER', '2', 'T. 2'], ['MIMO & CO', '6 años', '6 AÑOS'], ['AKIABARA', '36', 'ARG 36'],
  ['PRÜNE', 'Único', 'ÚNICO'], ['TRY ME', '10', 'TALLE 10'], ['FOREVER 21', 'S', 'SIZE S'],
  ['H&M', '42', 'EUR 42'], ['GAP', 'M', 'SIZE M'], ['UNIQLO', 'L', 'SIZE L'], ['MARÍA CHER', '2', 'TALLE 2'],
  ['WANAMA', 'XL', 'TALLE XL'], ['TOPPER', '40', 'ARG 40'],
];
const FUENTES = ['Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana', 'Trebuchet MS'];
const FONDOS = [['#ffffff', '#111111'], ['#111111', '#f2f2f2'], ['#f4efe6', '#3a2a1a'], ['#1f2a44', '#ffffff']];

const sinteticas = [];
for (const [i, [marca, talle, lineaTalle]] of CASOS.entries()) {
  const fuente = FUENTES[i % FUENTES.length];
  const [fondo, tinta] = FONDOS[i % FONDOS.length];
  const angulo = [0, 4, -6, 8, -3, 10][i % 6];
  const tamMarca = [64, 80, 56, 96][i % 4];
  const esc = (s) => s.replace(/&/g, '&amp;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">
    <rect width="1200" height="900" fill="#8a8f98"/>
    ${Array.from({ length: 20 }, (_, k) => `<rect y="${k * 46}" width="1200" height="18" fill="#6f747c"/>`).join('')}
    <g transform="rotate(${angulo} 600 450)">
      <rect x="250" y="220" width="700" height="460" rx="16" fill="${fondo}"/>
      <text x="600" y="${360 + tamMarca / 3}" text-anchor="middle" font-family="${fuente}" font-weight="700" font-size="${tamMarca}" fill="${tinta}">${esc(marca)}</text>
      <text x="600" y="500" text-anchor="middle" font-family="${fuente}" font-size="40" fill="${tinta}">${esc(lineaTalle)}</text>
      <text x="600" y="580" text-anchor="middle" font-family="${fuente}" font-size="26" fill="${tinta}">100% ALGODÓN · INDUSTRIA ARGENTINA</text>
    </g></svg>`;
  const archivo = `${String(i + 1).padStart(2, '0')}-${normalizar(marca).replace(/ /g, '_')}.jpg`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toFile(ruta(new URL(archivo, dirSint)));
  sinteticas.push({ archivo, ruta: ruta(new URL(archivo, dirSint)), marca, talle, detalle: `${fuente}, ${tamMarca} px, ${angulo}°` });
}

// ---------- 2. Lectura ----------
const worker = await createWorker(['spa', 'eng'], 1, {
  langPath: ruta(new URL('../public/tesseract/lang/', import.meta.url)),
  gzip: true,
  cachePath: ruta(new URL('.cache-ocr/', fotos)),
});

async function leer(archivo) {
  const { data, info } = await sharp(archivo).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const imgs = [];
  for (const lado of [1600, 800]) {
    const prep = prepararParaOcr(data, info.width, info.height, lado);
    imgs.push(await sharp(Buffer.from(prep.data.buffer), { raw: { width: prep.ancho, height: prep.alto, channels: 4 } }).png().toBuffer());
  }
  return leerEtiqueta(worker, imgs);
}

const igualMarca = (a, b) => normalizar(a) === normalizar(b);
const igualTalle = (a, b) => normalizar(a).replace(/ANOS?$/, 'ANOS') === normalizar(b).replace(/ANOS?$/, 'ANOS');

const res = [];
for (const s of sinteticas) {
  const texto = await leer(s.ruta);
  const ext = extraerDeEtiqueta(texto);
  res.push({
    ...s,
    texto,
    marcaSug: ext.marca?.valor ?? null,
    talleSug: ext.talle?.valor ?? null,
    marcaOk: ext.marca ? igualMarca(ext.marca.valor, s.marca) : false,
    marcaMal: ext.marca ? !igualMarca(ext.marca.valor, s.marca) : false,
    talleOk: ext.talle ? igualTalle(ext.talle.valor, s.talle) : false,
    talleMal: ext.talle ? !igualTalle(ext.talle.valor, s.talle) : false,
  });
}

// Etiquetas reales (marca esperada solo si está en la lista inicial; si no, lo correcto es no sugerir nada).
const indice = JSON.parse(readFileSync(new URL('libres/indice.json', fotos), 'utf8')).filter((f) => f.categoria === 'etiqueta');
const ESPERADO_REAL = {
  'GAP': { marca: 'GAP' },
  'ZARA': { marca: 'ZARA', talle: '40' },
};
const reales = [];
const textosReales = [];
for (const f of indice) {
  const texto = await leer(ruta(new URL(f.archivo, fotos)));
  textosReales.push(texto);
  const ext = extraerDeEtiqueta(texto);
  const esperado = ESPERADO_REAL[f.marca] ?? {};
  reales.push({
    archivo: f.archivo,
    descripcion: f.descripcion,
    legible: f.legible,
    esperadoMarca: esperado.marca ?? null,
    esperadoTalle: esperado.talle ?? null,
    marcaSug: ext.marca?.valor ?? null,
    talleSug: ext.talle?.valor ?? null,
  });
}
await worker.terminate();

// ---------- 3. Informe ----------
const n = res.length;
const cuenta = (k) => res.filter((r) => r[k]).length;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const celda = (v) => (v == null ? '(nada)' : v);
const okReal = (r) =>
  (r.esperadoMarca ? r.marcaSug && igualMarca(r.marcaSug, r.esperadoMarca) : r.marcaSug == null) &&
  (r.esperadoTalle ? r.talleSug && igualTalle(r.talleSug, r.esperadoTalle) : r.talleSug == null);
const erroneasReales = reales.filter(
  (r) => (r.marcaSug && !(r.esperadoMarca && igualMarca(r.marcaSug, r.esperadoMarca))) || (r.talleSug && !(r.esperadoTalle && igualTalle(r.talleSug, r.esperadoTalle))),
);

const informe = `# Acierto del OCR de etiquetas

Generado por \`node test/probar-ocr.mjs\` el ${new Date().toISOString().slice(0, 10)}. Tesseract.js con español e inglés (modelos \`best_int\`), la misma preparación de imagen (\`src/ocr/preparar.js\`) y la misma extracción (\`src/ocr/extraer.js\`) que la app. Solo se sugiere lo que tiene confianza de 0,8 o más; si no, la app no muestra nada.

## Etiquetas sintéticas (${n}, texto conocido)

- **Marca bien sugerida:** ${cuenta('marcaOk')} de ${n} (**${pct(cuenta('marcaOk'), n)}%**). Sugerencias de marca equivocadas: ${cuenta('marcaMal')}.
- **Talle bien sugerido:** ${cuenta('talleOk')} de ${n} (**${pct(cuenta('talleOk'), n)}%**). Sugerencias de talle equivocadas: ${cuenta('talleMal')}.

| Etiqueta | Tipografía, tamaño, ángulo | Marca esperada | Sugerida | Talle esperado | Sugerido |
|---|---|---|---|---|---|
${res.map((r) => `| ${r.archivo} | ${r.detalle} | ${r.marca} | ${celda(r.marcaSug)}${r.marcaMal ? ' (error)' : ''} | ${r.talle} | ${celda(r.talleSug)}${r.talleMal ? ' (error)' : ''} |`).join('\n')}

## Etiquetas reales (${reales.length} fotos de Unsplash)

Lo correcto es sugerir la marca solo si está en la lista de marcas (las que ella usó más la lista inicial de marcas frecuentes en Argentina) y no sugerir nada en las etiquetas ilegibles.

- **Resultado correcto:** ${reales.filter(okReal).length} de ${reales.length}.
- **Sugerencias equivocadas:** ${erroneasReales.length}.

| Foto | Contenido | Legible | Esperado | Sugerido |
|---|---|---|---|---|
${reales.map((r) => `| ${r.archivo} | ${r.descripcion} | ${r.legible ? 'sí' : 'no'} | ${[r.esperadoMarca, r.esperadoTalle].filter(Boolean).join(', ') || '(nada)'} | ${[r.marcaSug, r.talleSug].filter(Boolean).join(', ') || '(nada)'} |`).join('\n')}
`;
writeFileSync(new URL('./ocr.md', import.meta.url), informe);
writeFileSync(new URL('fotos/ocr-textos.json', new URL('./', import.meta.url)), JSON.stringify([...res, ...reales.map((r, i) => ({ ...r, texto: textosReales[i] }))].map((r) => ({ archivo: r.archivo, texto: r.texto })), null, 2));
console.log(`Sintéticas: marca ${pct(cuenta('marcaOk'), n)}% (errores ${cuenta('marcaMal')}), talle ${pct(cuenta('talleOk'), n)}% (errores ${cuenta('talleMal')}). Reales: ${reales.filter(okReal).length}/${reales.length} correctas, ${erroneasReales.length} equivocadas.`);
