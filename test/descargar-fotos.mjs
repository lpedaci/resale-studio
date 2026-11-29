// Descarga el set de fotos libres (Unsplash License) listado en test/fuentes-fotos.json
// a test/fotos/libres/ y escribe test/fotos/FUENTES.md con autor, enlace y licencia.
// test/fotos/ está en .gitignore: estas fotos nunca se suben ni se usan en la app publicada.
// Uso: `node test/descargar-fotos.mjs` (solo descarga lo que falta).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const raiz = new URL('./', import.meta.url);
const fuentes = JSON.parse(readFileSync(new URL('fuentes-fotos.json', raiz), 'utf8'));
const dir = new URL('fotos/libres/', raiz);
mkdirSync(dir, { recursive: true });

const filas = [];
for (const [i, f] of fuentes.entries()) {
  const nombre = `${String(i + 1).padStart(2, '0')}-${f.categoria}.jpg`;
  const destino = new URL(nombre, dir);
  if (!existsSync(destino)) {
    const r = await fetch(`${f.imagen}?w=1600&q=80&fm=jpg`);
    if (!r.ok) {
      console.error(`No se pudo bajar ${f.imagen}: ${r.status}`);
      continue;
    }
    writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  }
  f.archivo = `libres/${nombre}`;
  filas.push(`| \`libres/${nombre}\` | ${f.descripcion} | ${f.autor} | [Unsplash](${f.pagina}) | Unsplash License |`);
}

writeFileSync(
  new URL('fotos/FUENTES.md', raiz),
  `# Fuentes de las fotos de prueba

Fotos con licencia libre de uso (Unsplash License: https://unsplash.com/license). Solo para probar y calibrar la app.
No se suben al repositorio, no se usan en la app publicada ni en capturas públicas.

| Archivo | Contenido | Autor | Enlace | Licencia |
|---|---|---|---|---|
${filas.join('\n')}
`,
);
writeFileSync(new URL('fotos/libres/indice.json', raiz), JSON.stringify(fuentes, null, 2));
console.log(`${filas.length} fotos listas en test/fotos/libres/.`);
