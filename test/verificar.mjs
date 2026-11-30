// Verificación de la sección 11 del brief, sobre el build de producción (`vite preview`):
// - capturas en 360, 390, 768, 1024 y 1440 px, en modo claro y oscuro;
// - axe-core sin errores serios ni críticos;
// - botón primario a la derecha y secundario a la izquierda en toda fila de acciones;
// - textos que usan todo el ancho de su contenedor;
// - sin errores en la consola y sin scroll horizontal;
// - copia de seguridad: importar, exportar, borrar y volver a importar sin perder datos ni fotos;
// - funcionamiento sin conexión.
// Uso: `npm run build && npm run verificar`. Deja las capturas y un informe en test/capturas/.

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import JSZip from 'jszip';
import { crearCopiaPrueba } from './datos-prueba.mjs';
import { crearChequeos } from './chequeos.mjs';

const RAIZ = new URL('../', import.meta.url);
const SALIDA = new URL('capturas/', import.meta.url);
const ruta = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const URL_APP = 'http://localhost:4173/resale-studio/';
const ANCHOS = [360, 390, 768, 1024, 1440];
const MODOS = ['light', 'dark'];

rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA, { recursive: true });

const fallas = [];
const avisos = [];
const falla = (ctx, msg) => fallas.push(`[${ctx}] ${msg}`);

// ---------- Servidor ----------
const servidor = spawn(process.execPath, [ruta(new URL('node_modules/vite/bin/vite.js', RAIZ)), 'preview'], { cwd: ruta(RAIZ), stdio: 'pipe' });
await new Promise((ok, mal) => {
  const t = setTimeout(() => mal(new Error('vite preview no arrancó')), 20000);
  servidor.stdout.on('data', (d) => String(d).includes('4173') && (clearTimeout(t), ok()));
  servidor.stderr.on('data', (d) => process.stderr.write(d));
});

const copia = await crearCopiaPrueba();
const archivoCopia = ruta(new URL('copia-prueba.zip', SALIDA));
writeFileSync(archivoCopia, copia.buffer);

const navegador = await chromium.launch();

const chequeosDePagina = crearChequeos(falla, avisos);

async function ir(page, hash) {
  await page.goto(URL_APP + hash);
  await page.locator('.encabezado__titulo:visible').first().waitFor();
  await page.waitForFunction(() => !document.querySelector('.seccion-cargando, #seccion-mas .cargando'));
  await page.evaluate(() => document.fonts.ready);
}

async function importarCopia(page, archivo, modo = 'combinar') {
  await ir(page, '#/mas/copia');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-accion="importar"]')]);
  await chooser.setFiles(archivo);
  await page.waitForSelector('dialog[open] input[name="modo"]');
  await page.check(`dialog[open] input[value="${modo}"]`);
  await page.click('dialog[open] button[data-valor="importar"]');
  if (modo === 'reemplazar') {
    await page.waitForSelector('dialog[open] button[data-valor="si"]');
    await page.click('dialog[open] button[data-valor="si"]');
  }
  await page.waitForSelector('.snackbar:has-text("Listo")');
}

const PANTALLAS = [
  ['tanda-vacia', '#/tanda'],
  ['inicio', '#/inicio'],
  ['tanda', '#/tanda'],
  ['cargar', '#/cargar'],
  ['inventario', '#/inventario'],
  ['inventario-detalle', '#/inventario/p5'],
  ['contactos', '#/contactos'],
  ['contactos-detalle', '#/contactos/c1'],
  ['mas', '#/mas'],
  ['mas-ajustes', '#/mas/ajustes'],
  ['mas-copia', '#/mas/copia'],
  ['mas-almacenamiento', '#/mas/almacenamiento'],
  ['mas-ejemplo', '#/mas/ejemplo'],
  ['dialogo-consulta', '#/inventario', async (p) => (await p.click('[data-accion="me-consultaron"]'), p.waitForSelector('dialog[open]'))],
  ['dialogo-borrar', '#/mas/almacenamiento', async (p) => (await p.click('[data-accion="borrar-todo"]'), p.waitForSelector('dialog[open]'))],
];

// ---------- Recorrido por anchos y modos ----------
for (const modo of MODOS) {
  const contexto = await navegador.newContext({ colorScheme: modo, viewport: { width: 360, height: 800 }, deviceScaleFactor: 1 });
  const page = await contexto.newPage();
  page.on('console', (m) => m.type() === 'error' && falla(`${modo}`, 'consola: ' + m.text()));
  page.on('pageerror', (e) => falla(`${modo}`, 'error JS: ' + e.message));

  for (const ancho of ANCHOS) {
    await page.setViewportSize({ width: ancho, height: ancho < 600 ? 800 : ancho < 1200 ? 900 : 1000 });
    for (const [nombre, hash, accion] of PANTALLAS) {
      // "tanda-vacia" se captura antes de importar los datos de prueba.
      if (nombre === 'tanda-vacia') {
        // Se borra la base desde un archivo del mismo origen sin la app abierta (si no, el borrado queda bloqueado).
        await page.goto(URL_APP + 'manifest.webmanifest');
        await page.evaluate(() => new Promise((ok, mal) => { const r = indexedDB.deleteDatabase('resale-studio'); r.onsuccess = () => ok(); r.onerror = () => mal(r.error); }));
      }
      if (nombre === 'tanda') await importarCopia(page, archivoCopia);
      await ir(page, hash);
      await page.evaluate(() => document.querySelectorAll('.snackbar').forEach((s) => s.remove()));
      if (accion) await accion(page);
      await page.waitForTimeout(350); // fin de las animaciones de entrada
      const ctx = `${ancho}-${modo}-${nombre}`;
      await chequeosDePagina(page, ctx);
      await page.screenshot({ path: ruta(new URL(`${ctx}.png`, SALIDA)) });
      if (accion) await page.keyboard.press('Escape');
    }
  }
  await contexto.close();
}

// ---------- Contraste alto (muestra) ----------
{
  const contexto = await navegador.newContext({ colorScheme: 'light', viewport: { width: 390, height: 800 } });
  const page = await contexto.newPage();
  await page.goto(URL_APP);
  await importarCopia(page, archivoCopia);
  for (const nivel of ['medium', 'high']) {
    await ir(page, '#/mas/ajustes');
    await page.click(`label:has(input[name="contraste"][value="${nivel}"])`);
    await ir(page, '#/inventario');
    await chequeosDePagina(page, `390-light-contraste-${nivel}`);
    await page.screenshot({ path: ruta(new URL(`390-light-contraste-${nivel}-inventario.png`, SALIDA)) });
  }
  await contexto.close();
}

// ---------- Copia de seguridad: ida y vuelta ----------
const informeCopia = [];
{
  const contexto = await navegador.newContext({ viewport: { width: 1024, height: 900 }, acceptDownloads: true });
  const page = await contexto.newPage();
  page.on('pageerror', (e) => falla('copia', 'error JS: ' + e.message));
  await page.goto(URL_APP);
  await importarCopia(page, archivoCopia);

  const resumenDB = () =>
    page.evaluate(async () => {
      const db = await new Promise((ok) => { const r = indexedDB.open('resale-studio'); r.onsuccess = () => ok(r.result); });
      const todos = (a) => new Promise((ok) => { const r = db.transaction(a).objectStore(a).getAll(); r.onsuccess = () => ok(r.result); });
      const out = {};
      for (const a of ['tandas', 'prendas', 'contactos', 'consultas', 'ventas', 'fotos']) out[a] = (await todos(a)).length;
      out.bytesFotos = (await todos('fotos')).reduce((s, f) => s + (f.blob?.size ?? 0), 0);
      out.tiposFotos = [...new Set((await todos('fotos')).map((f) => f.blob?.type))].join(',');
      db.close();
      return out;
    });

  const antes = await resumenDB();
  informeCopia.push(`Importada la copia de prueba: ${JSON.stringify(antes)}`);

  await ir(page, '#/mas/copia');
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.click('[data-accion="exportar"]')]);
  const exportada = ruta(new URL('copia-exportada.zip', SALIDA));
  await descarga.saveAs(exportada);
  const zip = await JSZip.loadAsync(readFileSync(exportada));
  const dj = JSON.parse(await zip.file('datos.json').async('string'));
  const archivosFotos = Object.keys(zip.files).filter((f) => f.startsWith('fotos/') && !zip.files[f].dir);
  informeCopia.push(`Exportada: ${descarga.suggestedFilename()}, ${dj.almacenes.prendas.length} prendas, ${archivosFotos.length} fotos en fotos/.`);
  if (archivosFotos.length !== antes.fotos) falla('copia', `exportó ${archivosFotos.length} fotos de ${antes.fotos}`);

  // Borrar todo con confirmación y volver a importar la copia exportada (reemplazar).
  await ir(page, '#/mas/almacenamiento');
  await page.click('[data-accion="borrar-todo"]');
  await page.click('dialog[open] button[data-valor="si"]');
  await page.waitForSelector('.snackbar:has-text("Se borraron")');
  const vacio = await resumenDB();
  if (vacio.prendas || vacio.fotos) falla('copia', 'después de borrar quedaron datos');
  await importarCopia(page, exportada, 'reemplazar');
  const despues = await resumenDB();
  informeCopia.push(`Reimportada (reemplazar): ${JSON.stringify(despues)}`);
  if (JSON.stringify(antes) !== JSON.stringify(despues)) falla('copia', `la ida y vuelta cambió los datos: ${JSON.stringify(antes)} → ${JSON.stringify(despues)}`);

  // Combinar la misma copia no duplica nada.
  await importarCopia(page, exportada, 'combinar');
  const combinada = await resumenDB();
  if (JSON.stringify(combinada) !== JSON.stringify(despues)) falla('copia', 'combinar la misma copia duplicó datos');
  else informeCopia.push('Combinar la misma copia no duplica registros.');

  // Copia inválida: mensaje claro, sin tocar los datos.
  const invalida = ruta(new URL('no-es-copia.zip', SALIDA));
  const z = new JSZip();
  z.file('hola.txt', 'hola');
  writeFileSync(invalida, await z.generateAsync({ type: 'nodebuffer' }));
  await ir(page, '#/mas/copia');
  await page.evaluate(() => document.querySelectorAll('.snackbar').forEach((s) => s.remove()));
  const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-accion="importar"]')]);
  await ch.setFiles(invalida);
  const msg = await page.waitForSelector('.snackbar:has-text("Elegí el ZIP")', { timeout: 5000 }).then((s) => s.textContent(), () => '');
  if (!msg) falla('copia', 'una copia inválida no mostró el mensaje de error esperado');
  informeCopia.push(`Copia inválida: "${msg.trim()}"`);
  if (JSON.stringify(await resumenDB()) !== JSON.stringify(despues)) falla('copia', 'una copia inválida modificó los datos');
  await contexto.close();
}

// ---------- PWA y sin conexión ----------
const informePWA = [];
{
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 800 } });
  const page = await contexto.newPage();
  await page.goto(URL_APP);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const manifiesto = await page.evaluate(async () => {
    const href = document.querySelector('link[rel="manifest"]')?.href;
    return href ? (await fetch(href)).json() : null;
  });
  if (!manifiesto) falla('pwa', 'no hay manifest enlazado');
  else informePWA.push(`Manifest: "${manifiesto.name}", display ${manifiesto.display}, ${manifiesto.icons.length} íconos (uno maskable: ${manifiesto.icons.some((i) => i.purpose === 'maskable')}).`);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await contexto.setOffline(true);
  await page.goto(URL_APP + '#/mas/ayuda');
  const ok = await page.waitForSelector('.encabezado__titulo:has-text("Ayuda")', { timeout: 5000 }).then(() => true, () => false);
  informePWA.push(ok ? 'Sin conexión: la app abre y navega desde la caché del service worker.' : 'Sin conexión: NO abrió.');
  if (!ok) falla('pwa', 'la app no abre sin conexión');
  await page.screenshot({ path: ruta(new URL('390-light-sin-conexion.png', SALIDA)) });
  await contexto.close();
}

await navegador.close();
servidor.kill();

const informe = `# Verificación de la etapa 1

Fecha: ${new Date().toISOString()}
Anchos: ${ANCHOS.join(', ')} px. Modos: claro y oscuro. Pantallas: ${PANTALLAS.length}.

## Resultado

${fallas.length ? `**${fallas.length} fallas:**\n\n${fallas.map((f) => '- ' + f).join('\n')}` : '**Sin fallas.**'}

## Avisos de axe (moderados o menores)

${avisos.length ? avisos.map((a) => '- ' + a).join('\n') : 'Ninguno.'}

## Copia de seguridad

${informeCopia.map((l) => '- ' + l).join('\n')}

## PWA

${informePWA.map((l) => '- ' + l).join('\n')}
`;
writeFileSync(new URL('informe.md', SALIDA), informe);
console.log(informe);
process.exit(fallas.length ? 1 : 0);
