// Prepara las fotos de los datos de ejemplo de la demo (Más > Datos de ejemplo) y docs/FUENTES.md.
// Toma fotos con Unsplash License del set de prueba (test/fotos/libres/, se baja con `npm run fotos-prueba`),
// las achica a 1080 px de lado mayor en WebP y las deja en public/ejemplo/, que sí se publica.
// Uso: `node scripts/generar-ejemplo.mjs`.

import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const fuentes = JSON.parse(readFileSync(new URL('test/fuentes-fotos.json', raiz), 'utf8'));

// Número de foto en test/fuentes-fotos.json → archivo publicado.
const ELEGIDAS = [
  [2, 'jean'],
  [7, 'remera'],
  [9, 'conjunto-bebe'],
  [12, 'campera'],
  [20, 'vestido'],
  [22, 'zapatillas'],
];

mkdirSync(new URL('public/ejemplo/', raiz), { recursive: true });
const creditos = [];
for (const [n, nombre] of ELEGIDAS) {
  const f = fuentes[n - 1];
  const entrada = ruta(new URL(`test/fotos/libres/${String(n).padStart(2, '0')}-${f.categoria}.jpg`, raiz));
  await sharp(entrada)
    .rotate()
    .resize(1080, 1080, { fit: 'inside' })
    .webp({ quality: 80 })
    .toFile(ruta(new URL(`public/ejemplo/${nombre}.webp`, raiz)));
  creditos.push({ archivo: `${nombre}.webp`, autor: f.autor, pagina: f.pagina, descripcion: f.descripcion });
}

writeFileSync(
  new URL('src/ejemplo/creditos.js', raiz),
  `// Generado por scripts/generar-ejemplo.mjs. Fotos de la demo (Unsplash License).\nexport const CREDITOS = ${JSON.stringify(creditos, null, 2)};\n`,
);

const filaDemo = (c) => `| \`public/ejemplo/${c.archivo}\` | ${c.descripcion} | ${c.autor} | [Unsplash](${c.pagina}) | Unsplash License |`;
const filaPrueba = (f, i) =>
  `| ${String(i + 1).padStart(2, '0')} | ${f.descripcion} | ${f.autor} | [Unsplash](${f.pagina}) | Unsplash License |`;

writeFileSync(
  new URL('docs/FUENTES.md', raiz),
  `# Fuentes de las fotos

Todas las fotos son de [Unsplash](https://unsplash.com) y se usan bajo la [Unsplash License](https://unsplash.com/license):
uso libre, gratis, sin necesidad de permiso. El crédito se da igual, como reconocimiento a cada autor.

## Fotos de la demo

Se publican con la app y se cargan desde Más > Datos de ejemplo.

| Archivo | Contenido | Autor | Enlace | Licencia |
|---|---|---|---|---|
${creditos.map(filaDemo).join('\n')}

## Fotos de prueba

Set usado para calibrar el control de calidad y medir la lectura de etiquetas (\`test/\`). No se suben al repositorio:
se bajan con \`npm run fotos-prueba\`.

| N.º | Contenido | Autor | Enlace | Licencia |
|---|---|---|---|---|
${fuentes.map(filaPrueba).join('\n')}
`,
);
console.log(`${creditos.length} fotos de ejemplo en public/ejemplo/ y docs/FUENTES.md listo.`);
