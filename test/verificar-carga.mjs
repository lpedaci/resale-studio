// Verificación de la etapa 2 (carga de prenda) sobre el build de producción, con fotos reales del set de prueba.
// Recorre el flujo completo en compact (390 px) y en expanded (1024 px), claro y oscuro, y corre en cada paso
// los mismos controles de diseño y accesibilidad que la etapa 1 (test/chequeos.mjs).
// Además comprueba: carga rápida, reanudación al reabrir, control de calidad en el navegador,
// "Usar igual", lectura de etiqueta (OCR), autoguardado, validación del precio, "Completar pendientes",
// compresión de las fotos y la copia de seguridad con fotos nuevas.
// Uso: `npm run build && node test/verificar-carga.mjs`. Deja capturas e informe en test/capturas-carga/.

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright';
import JSZip from 'jszip';
import { crearChequeos } from './chequeos.mjs';

const RAIZ = new URL('../', import.meta.url);
const SALIDA = new URL('capturas-carga/', import.meta.url);
const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const URL_APP = 'http://localhost:4173/resale-studio/';
const FOTOS = new URL('fotos/', import.meta.url);
const foto = (rel) => ruta(new URL(rel, FOTOS));

if (!existsSync(foto('libres/01-plano-liso.jpg'))) {
  console.error('Falta el set de fotos: corré `node test/descargar-fotos.mjs` y `node test/generar-variantes.js`.');
  process.exit(1);
}

rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA, { recursive: true });
const fallas = [];
const avisos = [];
const notas = [];
const falla = (ctx, msg) => fallas.push(`[${ctx}] ${msg}`);
const chequeos = crearChequeos(falla, avisos);

const servidor = spawn(process.execPath, [ruta(new URL('node_modules/vite/bin/vite.js', RAIZ)), 'preview'], { cwd: ruta(RAIZ), stdio: 'pipe' });
await new Promise((ok, mal) => {
  const t = setTimeout(() => mal(new Error('vite preview no arrancó')), 20000);
  servidor.stdout.on('data', (d) => String(d).includes('4173') && (clearTimeout(t), ok()));
});
const navegador = await chromium.launch();

async function esperarPantalla(page) {
  await page.locator('.encabezado__titulo:visible').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}
async function captura(page, nombre, ctx) {
  await page.evaluate(() => document.querySelectorAll('.snackbar').forEach((s) => s.remove()));
  await chequeos(page, ctx);
  await page.screenshot({ path: ruta(new URL(`${ctx}-${nombre}.png`, SALIDA)) });
}
async function subir(page, entrada, archivos) {
  await page.setInputFiles(`[data-entrada="${entrada}"]`, archivos);
}
async function resultadoCalidad(page) {
  await page.locator('[data-resultado]').waitFor({ timeout: 20000 });
  return (await page.locator('[data-resultado]').innerText()).trim();
}
const leerDB = (page, almacen) =>
  page.evaluate(
    (a) =>
      new Promise((ok) => {
        const r = indexedDB.open('resale-studio');
        r.onsuccess = () => {
          const q = r.result.transaction(a).objectStore(a).getAll();
          q.onsuccess = () => {
            ok(q.result.map((x) => ({ ...x, blob: x.blob ? { size: x.blob.size, type: x.blob.type } : null, miniatura: x.miniatura ? { size: x.miniatura.size, type: x.miniatura.type } : null })));
            r.result.close();
          };
        };
      }),
    almacen,
  );

for (const [ancho, alto, modo] of [
  [390, 800, 'light'],
  [1024, 900, 'dark'],
]) {
  const ctx = `${ancho}-${modo}`;
  const contexto = await navegador.newContext({ colorScheme: modo, viewport: { width: ancho, height: alto } });
  const page = await contexto.newPage();
  page.on('pageerror', (e) => falla(ctx, 'error JS: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && falla(ctx, 'consola: ' + m.text()));

  // 1. Carga rápida: solo la foto principal.
  await page.goto(URL_APP + '#/cargar');
  await esperarPantalla(page);
  await captura(page, '1-foto-vacia', ctx);
  // "Siguiente" sin foto: mensaje junto a la zona, no avanza.
  await page.locator('.acciones--fija [data-accion="falta-foto"]:visible, .encabezado [data-accion="falta-foto"]:visible').first().click();
  if (!(await page.locator('#error-paso:visible').count())) falla(ctx, 'sin foto, "Siguiente" no mostró el mensaje');

  await subir(page, 'camara', foto('libres/01-plano-liso.jpg'));
  const ok = await resultadoCalidad(page);
  if (!/se ve bien/.test(ok)) falla(ctx, `foto buena marcada como problema: "${ok}"`);
  await esperarPantalla(page);
  const idPrenda = page.url().match(/cargar\/([\w-]+)\//)?.[1];
  if (!idPrenda) falla(ctx, 'no se creó la prenda al subir la foto principal');
  await captura(page, '2-foto-ok', ctx);

  const fotos = await leerDB(page, 'fotos');
  const f = fotos[0];
  notas.push(`[${ctx}] Foto principal guardada: ${f?.ancho} x ${f?.alto} px, ${f?.blob?.type}, ${Math.round((f?.blob?.size ?? 0) / 1024)} KB; miniatura ${Math.round((f?.miniatura?.size ?? 0) / 1024)} KB.`);
  if (Math.max(f?.ancho ?? 0, f?.alto ?? 0) > 2160) falla(ctx, 'la foto supera 2160 px de lado mayor');
  if (!/image\/(webp|jpeg)/.test(f?.blob?.type ?? '')) falla(ctx, 'la foto no quedó en WebP ni JPEG');

  // 2. Reanudar: se recarga la app desde el inicio y debe volver a la carga.
  await page.goto(URL_APP + '#/tanda');
  await page.reload();
  await esperarPantalla(page);
  await page.goto(URL_APP);
  await page.waitForTimeout(800);
  if (!page.url().includes(`/cargar/${idPrenda}/`)) falla(ctx, `al reabrir no siguió con la carga (quedó en ${page.url()})`);
  else notas.push(`[${ctx}] Al reabrir la app, siguió en la carga de la prenda.`);

  // 3. Control de calidad en el navegador: foto movida y oscura (las mismas variantes de la calibración).
  await page.goto(URL_APP + `#/cargar/${idPrenda}/foto`);
  await esperarPantalla(page);
  for (const [archivo, esperado] of [
    ['variantes/01-plano-liso-movida-esperado-falla.jpg', /movida/],
    ['variantes/22-calzado-oscura-esperado-falla.jpg', /oscura/],
  ]) {
    await subir(page, 'camara', foto(archivo));
    const txt = await resultadoCalidad(page);
    if (!esperado.test(txt)) falla(ctx, `${archivo}: se esperaba ${esperado}, dijo "${txt}"`);
    else notas.push(`[${ctx}] ${archivo.split('/')[1]}: "${txt.split('\n')[0]}"`);
  }
  await esperarPantalla(page);
  await captura(page, '3-foto-oscura', ctx);
  await page.locator('[data-accion="usar-igual"]:visible').first().click();
  await page.locator('[data-resultado]:has-text("Usás esta foto")').waitFor({ timeout: 5000 }).catch(() => {});
  const usada = await resultadoCalidad(page);
  if (!/Usás esta foto/.test(usada)) falla(ctx, `"Usar igual" no dejó la foto aceptada: "${usada}"`);
  // Vuelve a la foto buena.
  await subir(page, 'camara', foto('libres/01-plano-liso.jpg'));
  await resultadoCalidad(page);

  // 4. Etiqueta con OCR.
  await page.goto(URL_APP + `#/cargar/${idPrenda}/etiqueta`);
  await esperarPantalla(page);
  await captura(page, '4-etiqueta-vacia', ctx);
  await subir(page, 'galeria', foto('etiquetas-sinteticas/01-ZARA.jpg'));
  const calEtiqueta = await resultadoCalidad(page);
  notas.push(`[${ctx}] Control de calidad de la etiqueta: "${calEtiqueta.split(String.fromCharCode(10))[0]}"`);
  if (await page.locator('[data-accion="usar-igual"]:visible').count()) await page.locator('[data-accion="usar-igual"]:visible').first().click();
  const t0 = Date.now();
  await page.locator('.estado--info:has-text("Leído en la etiqueta")').waitFor({ timeout: 90000 }).catch(() => falla(ctx, 'la lectura de la etiqueta no terminó o no leyó nada'));
  notas.push(`[${ctx}] Lectura de etiqueta en el navegador: ${((Date.now() - t0) / 1000).toFixed(1)} s (incluye la primera carga de Tesseract). Resultado: "${(await page.locator('.estado--info').innerText().catch(() => '')).trim()}"`);
  await esperarPantalla(page);
  await captura(page, '5-etiqueta-leida', ctx);

  // 5. Fotos extra.
  await page.goto(URL_APP + `#/cargar/${idPrenda}/extras`);
  await esperarPantalla(page);
  await subir(page, 'galeria', [foto('libres/02-plano-liso.jpg'), foto('libres/03-plano-liso.jpg')]);
  await page.locator('.extra').nth(1).waitFor({ timeout: 30000 });
  await page.locator('.extra').first().locator('[data-accion="rol"]', { hasText: 'Espalda' }).click();
  await page.waitForTimeout(400);
  await esperarPantalla(page);
  await captura(page, '6-extras', ctx);

  // 6. Datos: sugerencias de la etiqueta, autoguardado, validación del precio.
  await page.goto(URL_APP + `#/cargar/${idPrenda}/datos`);
  await esperarPantalla(page);
  await captura(page, '7-datos-vacios', ctx);
  const chipMarca = page.locator('.chip--etiqueta[data-accion="poner-marca"]');
  if (await chipMarca.count()) await chipMarca.click();
  else falla(ctx, 'no apareció la sugerencia de marca leída en la etiqueta');
  await page.fill('#nombre', 'Short');
  await page.click('label:has(input[name="categoria"][value="mujer"])');
  await page.fill('#precio', '25.000x');
  await page.waitForTimeout(200);
  if (!(await page.locator('#precio[aria-invalid="true"]').count())) falla(ctx, 'el precio con letras no marcó error');
  if (!(await page.locator('#precio-error:visible').count())) falla(ctx, 'el error del precio no se ve junto al campo');
  await captura(page, '8-datos-error-precio', ctx);
  await page.fill('#precio', '25.000');
  await page.locator('[data-accion="destacado"]').first().click();
  await page.waitForTimeout(900);
  await esperarPantalla(page);
  const precioEnPantalla = await page.inputValue('#precio');
  if (precioEnPantalla !== '25000') falla(ctx, `después de redibujar, el precio en pantalla es "${precioEnPantalla}" (se esperaba 25000)`);
  const p = (await leerDB(page, 'prendas')).find((x) => x.id === idPrenda);
  if (p?.precio !== 25000) falla(ctx, `el precio no se guardó como 25000 (quedó ${p?.precio})`);
  if (p?.nombre !== 'Short' || p?.categoria !== 'mujer') falla(ctx, 'el nombre o la categoría no se guardaron solos');
  notas.push(`[${ctx}] Autoguardado: ${JSON.stringify({ nombre: p?.nombre, marca: p?.marca, talle: p?.talle, precio: p?.precio, categoria: p?.categoria, destacados: p?.destacados })}`);
  await captura(page, '9-datos', ctx);

  // 7. Revisión y fin: falta el talle si la etiqueta no lo dio → borrador.
  await page.goto(URL_APP + `#/cargar/${idPrenda}/revision`);
  await esperarPantalla(page);
  await captura(page, '10-revision', ctx);
  await page.locator('[data-accion="terminar"]:visible').first().click();
  await page.waitForURL(/#\/tanda/);
  await esperarPantalla(page);
  await captura(page, '11-tanda', ctx);

  // 8. Segunda prenda solo con foto y "Completar pendientes".
  await page.goto(URL_APP + '#/cargar');
  await esperarPantalla(page);
  await subir(page, 'camara', foto('libres/12-percha.jpg'));
  await resultadoCalidad(page);
  await page.goto(URL_APP + '#/pendientes');
  await page.waitForURL(/pendientes=1/);
  await esperarPantalla(page);
  const enfocado = await page.evaluate(() => document.activeElement?.id || document.activeElement?.name);
  notas.push(`[${ctx}] "Completar pendientes" llevó a ${page.url().split('#')[1]} con el foco en "${enfocado}".`);
  if (!enfocado) falla(ctx, '"Completar pendientes" no puso el foco en el dato que falta');
  await captura(page, '12-pendientes', ctx);

  // 9. Copia de seguridad con fotos y miniaturas: ida y vuelta.
  await page.goto(URL_APP + '#/mas/copia');
  await esperarPantalla(page);
  const antes = { fotos: (await leerDB(page, 'fotos')).length, prendas: (await leerDB(page, 'prendas')).length };
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.locator('[data-accion="exportar"]:visible').first().click()]);
  const zipRuta = ruta(new URL(`${ctx}-copia.zip`, SALIDA));
  await descarga.saveAs(zipRuta);
  const zip = await JSZip.loadAsync(readFileSync(zipRuta));
  const archivos = Object.keys(zip.files).filter((x) => x.startsWith('fotos/') && !zip.files[x].dir);
  const miniaturas = archivos.filter((x) => x.includes('-miniatura')).length;
  if (archivos.length !== antes.fotos * 2 || miniaturas !== antes.fotos) falla(ctx, `la copia tiene ${archivos.length} archivos de fotos para ${antes.fotos} fotos (se esperaban foto y miniatura)`);
  notas.push(`[${ctx}] Copia: ${antes.prendas} prendas, ${antes.fotos} fotos, ${archivos.length} archivos en fotos/ (foto y miniatura).`);

  await contexto.close();
}

// ---------- Datos de ejemplo de la demo ----------
for (const [ancho, alto, modo] of [
  [1440, 1000, 'light'],
  [390, 800, 'dark'],
]) {
  const ctx = `${ancho}-${modo}-ejemplo`;
  const contexto = await navegador.newContext({ colorScheme: modo, viewport: { width: ancho, height: alto } });
  const page = await contexto.newPage();
  page.on('pageerror', (e) => falla(ctx, 'error JS: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && falla(ctx, 'consola: ' + m.text()));
  // Una prenda propia antes de cargar el ejemplo: no se tiene que tocar al borrar el ejemplo.
  await page.goto(URL_APP + '#/cargar');
  await esperarPantalla(page);
  await subir(page, 'camara', foto('libres/07-plano-liso.jpg'));
  await resultadoCalidad(page);

  await page.goto(URL_APP + '#/mas/ejemplo');
  await esperarPantalla(page);
  await captura(page, '1-mas-ejemplo', ctx);
  await page.locator('[data-accion="cargar-ejemplo"]:visible').first().click();
  await page.locator('.snackbar:has-text("se cargaron")').waitFor({ timeout: 60000 });
  const prendas = await leerDB(page, 'prendas');
  const fotosEj = await leerDB(page, 'fotos');
  const n = prendas.filter((p) => p.ejemplo).length;
  if (n !== 6) falla(ctx, `se cargaron ${n} prendas de ejemplo (se esperaban 6)`);
  if (fotosEj.length !== 7) falla(ctx, `hay ${fotosEj.length} fotos (se esperaban 6 de ejemplo y 1 propia)`);
  notas.push(`[${ctx}] Datos de ejemplo: ${n} prendas, ${(await leerDB(page, 'contactos')).length} contactos, ${(await leerDB(page, 'consultas')).length} consultas, ${(await leerDB(page, 'ventas')).length} venta.`);
  for (const [nombre, hash] of [['2-tanda', '#/tanda'], ['3-inventario', '#/inventario'], ['4-contactos', '#/contactos'], ['5-resumen', '#/mas/resumen']]) {
    await page.goto(URL_APP + hash);
    await esperarPantalla(page);
    await page.waitForTimeout(500);
    await captura(page, nombre, ctx);
  }
  await page.goto(URL_APP + '#/mas/ejemplo');
  await esperarPantalla(page);
  await page.locator('[data-accion="borrar-ejemplo"]:visible').first().click();
  await page.click('dialog[open] button[data-valor="si"]');
  await page.locator('.snackbar:has-text("Se borraron")').waitFor();
  const quedan = await leerDB(page, 'prendas');
  if (quedan.length !== 1 || quedan[0].ejemplo) falla(ctx, `después de borrar el ejemplo quedaron ${quedan.length} prendas (se esperaba solo la propia)`);
  if ((await leerDB(page, 'contactos')).length || (await leerDB(page, 'ventas')).length) falla(ctx, 'quedaron contactos o ventas de ejemplo');
  if ((await leerDB(page, 'fotos')).length !== 1) falla(ctx, 'quedaron fotos de ejemplo');
  else notas.push(`[${ctx}] Borrar el ejemplo dejó intacta la prenda propia.`);
  await contexto.close();
}

await navegador.close();
servidor.kill();

const informe = `# Verificación de la etapa 2: carga de prenda

Fecha: ${new Date().toISOString()}. Build de producción, 390 px claro y 1024 px oscuro.

## Resultado

${fallas.length ? `**${fallas.length} fallas:**\n\n${fallas.map((x) => '- ' + x).join('\n')}` : '**Sin fallas.**'}

## Avisos de axe (moderados o menores)

${avisos.length ? avisos.map((a) => '- ' + a).join('\n') : 'Ninguno.'}

## Observaciones

${notas.map((n) => '- ' + n).join('\n')}
`;
writeFileSync(new URL('informe.md', SALIDA), informe);
console.log(informe);
process.exit(fallas.length ? 1 : 0);
