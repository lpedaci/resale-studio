// Más: resumen, ajustes, copia de seguridad, almacenamiento y ayuda.
// En expanded, la lista de secciones queda a la izquierda y la sección elegida a la derecha.

import { esc, boton, filaAcciones, grupoConectado, itemLista, estadoVacio, progresoLineal, indicadorCarga } from '../ui/componentes.js';
import { encabezado } from '../ui/pagina.js';
import { SECCIONES_MAS } from '../secciones-mas.js';
import { icono } from '../ui/iconos.js';
import { abrirDialogo, confirmar } from '../ui/dialogo.js';
import { avisar } from '../ui/snackbar.js';
import { leerAjustes, cambiarAjustes, olvidarAjustes, aplicarApariencia, formatearPrecio, formatearBytes, formatearFecha } from '../ajustes.js';
import { exportarCopia, leerCopia, marcarCopiaHecha, ErrorCopia } from '../copia.js';
import { todos, contar, leerMeta, estadoAlmacenamiento, pedirPersistencia, vaciarTodo } from '../db.js';
import { refrescar } from '../app.js';
import { resumenTiempos, tiemposCSV } from '../tiempo.js';
import { nombreTanda } from '../prendas.js';
import { cargarDatosEjemplo, borrarDatosEjemplo, hayDatosDeEjemplo } from '../ejemplo/cargar.js';
import { CREDITOS } from '../ejemplo/creditos.js';

const SECCIONES = SECCIONES_MAS;

export async function pantallaMas(main, id) {
  const sec = SECCIONES.find((s) => s.id === id);

  if (!sec) {
    const ultimaCopia = await leerMeta('ultimaCopia');
    const est = await estadoAlmacenamiento();
    const vieja = !ultimaCopia || Date.now() - new Date(ultimaCopia).getTime() > 30 * 864e5;
    const nPrendas = await contar('prendas');
    const nFotos = await contar('fotos');
    main.innerHTML = `<div class="pantalla">
      ${encabezado({ titulo: 'Más' })}
      <div class="pagina">
        <section class="panel" aria-labelledby="tit-datos">
          <div class="fila-ficha"><span class="ficha ficha--info">${icono('mobile')}</span><div>
            <h2 class="panel__titulo" id="tit-datos">Tus datos están en este dispositivo</h2>
            <p class="panel__sub">${nPrendas} prendas · ${nFotos} fotos · ${esc(formatearBytes(est.usado))}</p></div></div>
          <div class="aviso-linea${vieja ? ' aviso-linea--atencion' : ''}">
            <span>${icono(vieja ? 'warning' : 'check_circle', { relleno: true })}${esc(ultimaCopia ? `Última copia: ${formatearFecha(ultimaCopia)}` : 'Todavía no hiciste ninguna copia')}</span>
            ${filaAcciones([boton({ texto: 'Hacer copia', variante: 'oscuro', href: '#/mas/copia' })], { etiqueta: 'Copia de seguridad' })}
          </div>
        </section>
        <section class="panel panel--lista solo-celular-lista" aria-label="Secciones">
          <ul class="lista lista--plana" role="list">
            ${SECCIONES.map(
              (s) => `<li><a class="item-lista" href="#/mas/${s.id}"><span class="ficha ficha--${s.familia}">${icono(s.icono)}</span>
                <span class="item-lista__textos"><span class="item-lista__titulo">${esc(s.titulo)}</span><span class="item-lista__detalle">${esc(s.detalle)}</span></span>${icono('chevron_right', { clase: 'item-lista__chevron' })}</a></li>`,
            ).join('')}
          </ul>
        </section>
      </div>
    </div>`;
    return;
  }

  main.innerHTML = `<div class="pantalla">
    ${encabezado({ titulo: sec.titulo, subtitulo: 'Más', volver: '#/mas' })}
    <div class="pagina" id="seccion-mas"><p class="cargando">${indicadorCarga()}<span>Cargando…</span></p></div>
  </div>`;
  const cont = main.querySelector('#seccion-mas');
  await { resumen, ajustes, copia, ejemplo, almacenamiento, ayuda }[sec.id](cont);
}

// ---------- Resumen ----------

async function resumen(cont) {
  const prendas = await todos('prendas');
  const ventas = await todos('ventas');
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);
  const delMes = ventas.filter((v) => new Date(v.fecha) >= inicioMes);
  const total = delMes.reduce((s, v) => s + (Number(v.precioFinal) || 0), 0);
  const disponibles = prendas.filter((p) => p.estado === 'publicada');
  const viejas = disponibles.filter((p) => Date.now() - new Date(p.creadaEl).getTime() > 30 * 864e5);

  cont.innerHTML = `
    <ul class="metricas-k" role="list">
      <li class="metrica-k"><span class="metrica-k__valor">${delMes.length}</span><span class="metrica-k__texto">vendidas este mes</span></li>
      <li class="metrica-k"><span class="metrica-k__valor">${esc(formatearPrecio(total))}</span><span class="metrica-k__texto">total vendido este mes</span></li>
      <li class="metrica-k"><span class="metrica-k__valor">${disponibles.length}</span><span class="metrica-k__texto">disponibles</span></li>
      <li class="metrica-k"><span class="metrica-k__valor">${viejas.length}</span><span class="metrica-k__texto">disponibles hace más de 30 días</span></li>
    </ul>
    <div id="resumen-tiempo"></div>`;
  await resumenTiempo(cont.querySelector('#resumen-tiempo'));
}

/** Tiempo activo por prenda (brief, sección 4.5): solo para comparar con la línea de base. */
async function resumenTiempo(cont) {
  const t = await resumenTiempos();
  const { medirTiempo } = await leerAjustes();
  cont.innerHTML = `<div class="seccion">
    <h2 class="titulo-seccion">Tiempo por prenda</h2>
    ${
      t.prendas
        ? `<ul class="metricas-k" role="list">
            <li class="metrica-k"><span class="metrica-k__valor">${String(t.promedio).replace('.', ',')}</span><span class="metrica-k__texto">minutos activos por prenda, en promedio</span></li>
            <li class="metrica-k"><span class="metrica-k__valor">${t.prendas}</span><span class="metrica-k__texto">prendas medidas</span></li>
          </ul>
          <dl class="datos">${t.porTanda
            .map(
              (x) => `<div class="datos__fila"><dt>${esc(nombreTanda(x.tanda))}</dt><dd>${x.prendas} prendas, ${String(x.promedio).replace('.', ',')} minutos en promedio${
                x.dias != null ? `, ${x.dias} ${x.dias === 1 ? 'día' : 'días'} de la primera carga a la publicación` : ', todavía sin publicar'
              }</dd></div>`,
            )
            .join('')}</dl>`
        : `<p>Todavía no hay prendas medidas. El tiempo se cuenta solo mientras cargás una prenda, sin contar pausas de más de 2 minutos.</p>`
    }
    ${medirTiempo ? '' : `<p class="nota">${icono('info')}<span>La medición está desactivada en Ajustes.</span></p>`}
    ${t.prendas ? filaAcciones([boton({ texto: 'Exportar CSV', icono: 'download', variante: 'relleno', accion: 'exportar-csv' })], { fija: true, etiqueta: 'Exportar tiempos' }) : ''}
  </div>`;
  cont.querySelector('[data-accion="exportar-csv"]')?.addEventListener('click', async () => {
    descargar(new Blob([await tiemposCSV()], { type: 'text/csv;charset=utf-8' }), `resale-studio-tiempos-${new Date().toISOString().slice(0, 10)}.csv`);
    avisar('CSV descargado.');
  });
}

// ---------- Ajustes ----------

async function ajustes(cont) {
  const a = await leerAjustes();
  cont.innerHTML = `<form class="formulario" id="form-ajustes" onsubmit="return false">
    ${grupoConectado({
      nombre: 'tema',
      etiqueta: 'Tema',
      valor: a.tema,
      opciones: [
        { valor: 'sistema', texto: 'Sistema', icono: 'brightness_auto' },
        { valor: 'claro', texto: 'Claro', icono: 'light_mode' },
        { valor: 'oscuro', texto: 'Oscuro', icono: 'dark_mode' },
      ],
    })}
    ${grupoConectado({
      nombre: 'contraste',
      etiqueta: 'Contraste',
      valor: a.contraste,
      opciones: [
        { valor: 'standard', texto: 'Estándar' },
        { valor: 'medium', texto: 'Medio' },
        { valor: 'high', texto: 'Alto' },
      ],
    })}
    ${grupoConectado({
      nombre: 'formatoPrecio',
      etiqueta: 'Formato de precio',
      valor: a.formatoPrecio,
      opciones: [
        { valor: 'simple', texto: '$25000' },
        { valor: 'puntos', texto: '$25.000' },
      ],
    })}
    ${grupoConectado({
      nombre: 'ajusteAutomaticoFotos',
      etiqueta: 'Ajuste automático de fotos (brillo, contraste y blancos)',
      valor: a.ajusteAutomaticoFotos ? 'si' : 'no',
      opciones: [
        { valor: 'si', texto: 'Activado' },
        { valor: 'no', texto: 'Desactivado' },
      ],
    })}
    ${grupoConectado({
      nombre: 'medirTiempo',
      etiqueta: 'Medir el tiempo por prenda',
      valor: a.medirTiempo ? 'si' : 'no',
      opciones: [
        { valor: 'si', texto: 'Activado' },
        { valor: 'no', texto: 'Desactivado' },
      ],
    })}
    <p class="nota">${icono('info')}<span>Los cambios se guardan solos. Los colores y las tipografías de las piezas se configuran en la etapa 3.</span></p>
  </form>`;
  cont.querySelector('#form-ajustes').addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (['tema', 'contraste', 'formatoPrecio'].includes(name)) cambiarAjustes({ [name]: value });
    if (['ajusteAutomaticoFotos', 'medirTiempo'].includes(name)) cambiarAjustes({ [name]: value === 'si' });
  });
}

// ---------- Copia de seguridad ----------

async function copia(cont) {
  const ultima = await leerMeta('ultimaCopia');
  const nPrendas = await contar('prendas');
  const nFotos = await contar('fotos');
  const nContactos = await contar('contactos');

  cont.innerHTML = `<div class="seccion">
    <p>La copia es un archivo ZIP con todos tus datos y fotos. Guardala fuera del celular (en Drive, en la computadora o mandátela por mail) para no perder nada si cambiás de teléfono.</p>
    <dl class="datos">
      <div class="datos__fila"><dt>Última copia</dt><dd>${ultima ? esc(formatearFecha(ultima)) : 'Todavía no hiciste ninguna'}</dd></div>
      <div class="datos__fila"><dt>En este dispositivo</dt><dd>${nPrendas} prendas, ${nFotos} fotos y ${nContactos} contactos</dd></div>
    </dl>
    <div id="progreso-copia" class="progreso-copia" hidden></div>
    ${filaAcciones(
      [
        boton({ texto: 'Importar copia', icono: 'upload', variante: 'delineado', accion: 'importar' }),
        boton({ texto: 'Hacer copia', icono: 'download', variante: 'relleno', accion: 'exportar' }),
      ],
      { fija: true, etiqueta: 'Acciones de la copia' },
    )}
    <input type="file" id="archivo-copia" accept=".zip,application/zip" hidden>
  </div>`;
  // Los oyentes van en el envoltorio, que se reemplaza en cada dibujo (sin duplicarse).
  const raiz = cont.firstElementChild;

  const prog = cont.querySelector('#progreso-copia');
  const mostrarProgreso = (texto, valor) => {
    prog.hidden = false;
    prog.innerHTML = `<p class="cargando">${indicadorCarga()}<span>${esc(texto)}</span></p>${progresoLineal({ valor, etiqueta: texto })}`;
  };
  const ocultarProgreso = () => {
    prog.hidden = true;
    prog.innerHTML = '';
  };
  const ocupado = (si) => cont.querySelectorAll('[data-accion]').forEach((b) => (b.disabled = si));

  raiz.addEventListener('click', async (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'exportar') {
      ocupado(true);
      try {
        mostrarProgreso('Armando la copia…', 0);
        const { blob, nombre } = await exportarCopia((h, t) => mostrarProgreso(`Armando la copia: ${h} de ${t}`, h / t));
        descargar(blob, nombre);
        await marcarCopiaHecha();
        avisar(`Copia descargada: ${nombre}`);
        await copia(cont);
      } catch (err) {
        console.error(err);
        ocultarProgreso();
        avisar('No se pudo armar la copia. Probá de nuevo; si sigue fallando, liberá espacio en el celular.');
      } finally {
        ocupado(false);
      }
    } else if (accion === 'importar') {
      cont.querySelector('#archivo-copia').click();
    }
  });

  cont.querySelector('#archivo-copia').addEventListener('change', async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    ocupado(true);
    try {
      mostrarProgreso('Revisando la copia…');
      const c = await leerCopia(archivo);
      ocultarProgreso();
      const modo = await elegirModo(c);
      if (!modo) return;
      if (modo === 'reemplazar') {
        const ok = await confirmar({
          titulo: '¿Reemplazar todos los datos?',
          texto: 'Se borran las prendas, fotos, contactos y ventas de este dispositivo y quedan solo los de la copia. No se puede deshacer.',
          confirmar: 'Reemplazar',
          peligro: true,
        });
        if (!ok) return;
      }
      const { agregados } = await c.aplicar(modo, (h, t) => mostrarProgreso(`Importando: ${h} de ${t}`, h / t));
      olvidarAjustes();
      aplicarApariencia(await leerAjustes());
      avisar(modo === 'reemplazar' ? 'Listo. Los datos se reemplazaron por los de la copia.' : `Listo. Se agregaron ${agregados} registros de la copia.`);
      refrescar();
    } catch (err) {
      ocultarProgreso();
      if (err instanceof ErrorCopia) avisar(err.message, { duracion: 10000 });
      else {
        console.error(err);
        avisar('No se pudo importar la copia. Probá de nuevo con el mismo archivo.');
      }
    } finally {
      ocultarProgreso();
      ocupado(false);
    }
  });
}

function elegirModo(c) {
  const r = c.resumen;
  return abrirDialogo({
    titulo: 'Importar copia',
    icono: 'upload',
    contenido: `<p>Copia del ${esc(c.exportadoEl ? formatearFecha(c.exportadoEl) : 'fecha desconocida')}: ${r.prendas} prendas, ${r.fotos} fotos, ${r.contactos} contactos y ${r.ventas} ventas.</p>
      <fieldset class="opciones-radio">
        <legend>¿Qué hacemos con los datos de este dispositivo?</legend>
        <label class="opcion-radio"><input type="radio" name="modo" value="combinar" checked>
          <span><strong>Combinar</strong><span class="opcion-radio__detalle">Suma lo que falta y no toca lo que ya tenés.</span></span></label>
        <label class="opcion-radio"><input type="radio" name="modo" value="reemplazar">
          <span><strong>Reemplazar</strong><span class="opcion-radio__detalle">Borra todo lo de este dispositivo y deja solo la copia.</span></span></label>
      </fieldset>`,
    acciones: [
      { texto: 'Cancelar', valor: 'cancelar', variante: 'texto' },
      { texto: 'Importar', valor: 'importar', variante: 'relleno' },
    ],
    leerValor: (d, valor) => (valor === 'importar' ? d.querySelector('input[name="modo"]:checked').value : null),
  });
}

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---------- Datos de ejemplo ----------

async function ejemplo(cont) {
  const hay = await hayDatosDeEjemplo();
  cont.innerHTML = `<div class="seccion">
    <p>Carga 6 prendas, 3 contactos, algunas consultas y una venta, todos inventados, para recorrer la app con contenido. Quedan marcados como ejemplo: los podés borrar cuando quieras sin tocar lo que cargaste vos.</p>
    <div id="progreso-ejemplo" class="progreso-copia" hidden></div>
    <h2 class="titulo-seccion">Fotos</h2>
    <p>Fotos de <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>, de uso libre (Unsplash License):</p>
    <ul class="creditos">${CREDITOS.map(
      (c) => `<li><a href="${esc(c.pagina)}" target="_blank" rel="noopener">${esc(c.descripcion)}</a>, de ${esc(c.autor)}</li>`,
    ).join('')}</ul>
    ${filaAcciones(
      hay
        ? [
            boton({ texto: 'Borrar datos de ejemplo', icono: 'delete', variante: 'delineado', accion: 'borrar-ejemplo' }),
            boton({ texto: 'Ver la tanda', variante: 'relleno', href: '#/tanda' }),
          ]
        : [boton({ texto: 'Cargar datos de ejemplo', icono: 'download', variante: 'relleno', accion: 'cargar-ejemplo' })],
      { fija: true, etiqueta: 'Datos de ejemplo' },
    )}
  </div>`;
  const raiz = cont.firstElementChild;
  const prog = raiz.querySelector('#progreso-ejemplo');
  raiz.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-accion]');
    if (!b) return;
    if (b.dataset.accion === 'cargar-ejemplo') {
      b.disabled = true;
      try {
        await cargarDatosEjemplo((h, t) => {
          prog.hidden = false;
          prog.innerHTML = `<p class="cargando" role="status">${indicadorCarga()}<span>Cargando datos de ejemplo: ${h} de ${t}</span></p>${progresoLineal({ valor: h / t, etiqueta: 'Cargando datos de ejemplo' })}`;
        });
        avisar('Listo: se cargaron los datos de ejemplo.');
      } catch (err) {
        console.error(err);
        avisar('No se pudieron cargar los datos de ejemplo. Revisá la conexión y probá de nuevo.');
      }
      refrescar();
    } else if (b.dataset.accion === 'borrar-ejemplo') {
      const ok = await confirmar({
        titulo: '¿Borrar los datos de ejemplo?',
        texto: 'Se borran las prendas, fotos, contactos, consultas y ventas de ejemplo. Lo que cargaste vos no se toca.',
        confirmar: 'Borrar',
        peligro: true,
      });
      if (!ok) return;
      await borrarDatosEjemplo();
      avisar('Se borraron los datos de ejemplo.');
      refrescar();
    }
  });
}

// ---------- Almacenamiento ----------

async function almacenamiento(cont) {
  const est = await estadoAlmacenamiento();
  const n = { prendas: await contar('prendas'), fotos: await contar('fotos'), piezas: await contar('piezas'), contactos: await contar('contactos') };
  const proporcion = est.usado != null && est.disponible ? est.usado / est.disponible : null;

  cont.innerHTML = `<div class="seccion">
    <dl class="datos">
      <div class="datos__fila"><dt>Espacio usado</dt><dd>${esc(formatearBytes(est.usado))}${est.disponible ? ` de ${esc(formatearBytes(est.disponible))} disponibles` : ''}</dd></div>
      <div class="datos__fila"><dt>Guardado</dt><dd>${n.prendas} prendas, ${n.fotos} fotos, ${n.piezas} piezas y ${n.contactos} contactos</dd></div>
      <div class="datos__fila"><dt>Protección</dt><dd>${
        est.persistente
          ? `<span class="estado estado--ok">${icono('check_circle', { relleno: true })}<span>El navegador no borra estos datos</span></span>`
          : `<span class="estado estado--atencion">${icono('warning', { relleno: true })}<span>El navegador podría borrar estos datos si se queda sin espacio</span></span>`
      }</dd></div>
    </dl>
    ${proporcion != null ? progresoLineal({ valor: Math.min(1, proporcion), etiqueta: 'Espacio usado' }) : ''}
    ${est.persistente ? '' : `<p>Instalá la app en el celular (menú de Chrome, "Agregar a la pantalla principal") para que el navegador proteja los datos. Igual, hacé copias de seguridad seguido.</p>`}
    <h2 class="titulo-seccion">Borrar datos</h2>
    <p>Borra todas las prendas, fotos, contactos y ventas de este dispositivo. Antes, hacé una copia de seguridad.</p>
    ${filaAcciones(
      [
        est.persistente ? null : boton({ texto: 'Proteger datos', icono: 'storage', variante: 'delineado', accion: 'persistir' }),
        boton({ texto: 'Borrar todo', icono: 'delete', variante: 'peligro', accion: 'borrar-todo' }),
      ],
      { fija: true, etiqueta: 'Acciones de almacenamiento' },
    )}
  </div>`;

  cont.firstElementChild.addEventListener('click', async (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'persistir') {
      const ok = await pedirPersistencia();
      avisar(ok ? 'Listo: el navegador no va a borrar estos datos.' : 'El navegador no lo permitió. Instalá la app y probá de nuevo.');
      await almacenamiento(cont);
    } else if (accion === 'borrar-todo') {
      const ok = await confirmar({
        titulo: '¿Borrar todos los datos?',
        texto: 'Se borran las prendas, fotos, piezas, contactos, consultas y ventas de este dispositivo. No se puede deshacer.',
        confirmar: 'Borrar todo',
        peligro: true,
      });
      if (!ok) return;
      await vaciarTodo();
      olvidarAjustes();
      aplicarApariencia(await leerAjustes());
      avisar('Se borraron todos los datos.');
      refrescar();
    }
  });
}

// ---------- Ayuda ----------

async function ayuda(cont) {
  cont.innerHTML = `
    <h2 class="titulo-seccion">Cómo se usa</h2>
    <p>Durante la semana cargás cada prenda cuando tenés un rato: con la foto principal alcanza. Después completás lo que falta, la app arma las historias, la portada y el texto, y el domingo las compartís en orden.</p>
    <h2 class="titulo-seccion">Tus datos</h2>
    <p>Todo queda en este dispositivo: no hay cuentas, servidores ni claves. Nada sale del celular salvo cuando compartís una pieza o exportás una copia de seguridad.</p>
    <h2 class="titulo-seccion">Sin conexión</h2>
    <p>Después de abrirla una vez, la app funciona sin internet. Para tenerla a mano, instalala desde el menú de Chrome con "Agregar a la pantalla principal".</p>
    <p class="nota">${icono('info')}<span>Versión ${esc(import.meta.env.VITE_VERSION ?? '0.1.0')}</span></p>`;
}
