// Carga de prenda en pasos cortos (brief, sección 4.1): foto principal, etiqueta, fotos extra, datos y revisión.
// Cada paso se guarda solo; si se cierra la app, al volver sigue donde estaba.

import { boton, botonIcono, filaAcciones, campo, grupoConectado, chip, esc, estadoVacio, indicadorCarga, etiquetaEstado } from '../ui/componentes.js';
import { encabezado } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { avisar } from '../ui/snackbar.js';
import { confirmar } from '../ui/dialogo.js';
import { obtener, borrar, guardar } from '../db.js';
import { leerAjustes, formatearPrecio } from '../ajustes.js';
import { procesarFoto } from '../fotos/procesar.js';
import { leerMarcaYTalle } from '../ocr/ocr.js';
import { sugerenciasDeDatos, sugerirDestacados } from '../sugerencias.js';
import { medirPrenda } from '../tiempo.js';
import { refrescar } from '../app.js';
import {
  PASOS, CATEGORIAS, crearPrenda, actualizarPrenda, fotosDePrenda, guardarFoto, borrarPrenda, recordarCarga,
  cargaEnCurso, faltantes, tituloPrenda, siguientePendiente,
} from '../prendas.js';

const ROLES_EXTRA = { detalle: 'Detalle', espalda: 'Espalda', puesta: 'Puesta' };
const MAX_DESTACADOS = 2;
/** Selector a enfocar después del próximo dibujo (por ejemplo, el resultado de la foto). */
let focoPendiente = null;
/** Lecturas de etiqueta en curso (por prenda), para no lanzar dos a la vez. */
const leyendo = new Set();

export async function pantallaCargar(main, id, paso, consulta = {}) {
  // Sin prenda: si había una carga a medias, se sigue esa; si no, empieza una nueva.
  if (!id) {
    const c = await cargaEnCurso();
    if (c?.prendaId && (await obtener('prendas', c.prendaId))) {
      location.replace(`#/cargar/${c.prendaId}/${c.paso ?? 'foto'}`);
      return;
    }
    return dibujar(main, { prenda: null, paso: 'foto', fotos: [], consulta });
  }

  const prenda = await obtener('prendas', id);
  if (!prenda) {
    await recordarCarga(null);
    main.innerHTML = `<div class="pantalla">${encabezado({ titulo: 'Cargar prenda', volver: '#/tanda' })}
      <div class="pagina">${estadoVacio({ icono: 'error', titulo: 'No encontramos esta prenda', texto: 'Puede que se haya borrado. Volvé a la tanda para ver las demás.' })}</div></div>`;
    return;
  }
  await recordarCarga(id, paso);
  const fotos = await fotosDePrenda(id);
  const detener = medirPrenda(id);
  const liberar = await dibujar(main, { prenda, paso, fotos, consulta });
  return () => {
    detener();
    liberar?.();
  };
}

// ---------- Marco común ----------

async function dibujar(main, ctx) {
  const { prenda, paso, consulta } = ctx;
  const indice = PASOS.findIndex((p) => p.id === paso);
  const urls = [];
  const url = (blob) => {
    const u = URL.createObjectURL(blob);
    urls.push(u);
    return u;
  };
  ctx.url = url;
  ctx.enlace = (p) => (prenda ? `#/cargar/${prenda.id}/${p}${consulta.pendientes ? '?pendientes=1' : ''}` : '#/cargar');

  const contenido = await { foto: pasoCaptura, etiqueta: pasoCaptura, extras: pasoExtras, datos: pasoDatos, revision: pasoRevision }[paso](ctx);

  main.innerHTML = `<div class="pantalla carga">
    ${encabezado({
      titulo: prenda && tituloPrenda(prenda) !== 'Prenda sin nombre' ? tituloPrenda(prenda) : 'Cargar prenda',
      subtitulo: `Paso ${indice + 1} de ${PASOS.length}: ${PASOS[indice].titulo}`,
      volver: '#/tanda',
      acciones: contenido.barra,
    }).replace('aria-label="Volver" title="Volver"', 'aria-label="Salir. Lo cargado queda guardado" title="Salir. Lo cargado queda guardado"')}
    <nav class="pasos" aria-label="Pasos de la carga">
      <ol>
        ${PASOS.map((p, i) => {
          const actual = i === indice;
          const hecho = i < indice;
          const interior = `<span class="pasos__numero" aria-hidden="true">${hecho ? icono('check') : i + 1}</span><span class="pasos__texto">${esc(p.titulo)}</span>`;
          return `<li class="pasos__item${actual ? ' pasos__item--actual' : ''}${hecho ? ' pasos__item--hecho' : ''}">${
            prenda && !actual ? `<a href="${ctx.enlace(p.id)}">${interior}</a>` : `<span${actual ? ' aria-current="step"' : ''}>${interior}</span>`
          }</li>`;
        }).join('')}
      </ol>
    </nav>
    <div class="pagina">${contenido.html}</div>
  </div>`;

  const raiz = main.firstElementChild;
  contenido.enganchar?.(raiz);
  if (focoPendiente) {
    raiz.querySelector(focoPendiente)?.focus();
    focoPendiente = null;
  }
  return () => urls.forEach((u) => URL.revokeObjectURL(u));
}

const botonesNavegacion = (ctx, { atras, siguiente, textoSiguiente = 'Siguiente', accionSiguiente }) =>
  filaAcciones(
    [
      atras
        ? boton({ texto: 'Atrás', variante: 'delineado', tam: 'm', href: ctx.enlace(atras) })
        : boton({ texto: 'Terminar después', variante: 'delineado', tam: 'm', href: '#/tanda' }),
      accionSiguiente
        ? boton({ texto: textoSiguiente, variante: 'relleno', tam: 'm', accion: accionSiguiente })
        : boton({ texto: textoSiguiente, variante: 'relleno', tam: 'm', href: ctx.enlace(siguiente) }),
    ],
    { fija: true, etiqueta: 'Acciones del paso' },
  );

const entradasDeArchivo = (multiple = false) => `
  <input type="file" accept="image/*" capture="environment" hidden data-entrada="camara">
  <input type="file" accept="image/*" hidden data-entrada="galeria"${multiple ? ' multiple' : ''}>`;

const botonesCaptura = (textoCamara = 'Sacar foto') =>
  filaAcciones(
    [
      boton({ texto: 'Elegir de la galería', icono: 'upload', variante: 'delineado', accion: 'galeria' }),
      boton({ texto: textoCamara, icono: 'photo_camera', variante: 'relleno', accion: 'camara' }),
    ],
    { etiqueta: 'Agregar foto' },
  );

/** Procesa una foto elegida, mostrando el avance. Devuelve el resultado o null si falló. */
async function procesarConAviso(raiz, archivo, texto = 'Revisando la foto…') {
  const zona = raiz.querySelector('[data-zona-captura]');
  // El resultado y la vista previa de la foto anterior ya no valen mientras se revisa la nueva.
  raiz.querySelectorAll('[data-resultado], .vista-foto, .estado--info').forEach((el) => el.remove());
  if (zona) zona.innerHTML = `<p class="cargando" role="status">${indicadorCarga()}<span>${esc(texto)}</span></p>`;
  try {
    const { ajusteAutomaticoFotos } = await leerAjustes();
    return await procesarFoto(archivo, { ajusteAutomatico: ajusteAutomaticoFotos });
  } catch (err) {
    console.error(err);
    avisar('No se pudo abrir la foto. Probá con otra o sacala de nuevo.');
    refrescar();
    return null;
  }
}

function engancharEntradas(raiz, alElegir) {
  raiz.addEventListener('click', (e) => {
    const a = e.target.closest('[data-accion]')?.dataset.accion;
    if (a === 'camara' || a === 'galeria') raiz.querySelector(`[data-entrada="${a}"]`).click();
  });
  raiz.querySelectorAll('[data-entrada]').forEach((input) =>
    input.addEventListener('change', async () => {
      const archivos = [...(input.files ?? [])];
      input.value = '';
      if (archivos.length) await alElegir(archivos);
    }),
  );
}

// ---------- Pasos 1 y 2: foto principal y etiqueta ----------

async function pasoCaptura(ctx) {
  const { prenda, paso, fotos } = ctx;
  const rol = paso === 'foto' ? 'principal' : 'etiqueta';
  const foto = fotos.find((f) => f.rol === rol);
  const siguiente = paso === 'foto' ? 'etiqueta' : 'extras';
  const atras = paso === 'foto' ? null : 'foto';
  const pendienteDecidir = foto && !foto.calidad?.ok && !foto.calidad?.aceptada;

  const textos =
    rol === 'principal'
      ? { titulo: 'Sacá la foto principal', ayuda: 'La prenda entera, sobre la tela de siempre y con buena luz. Con esta foto alcanza para guardarla: el resto lo completás después.' }
      : { titulo: 'Foto de la etiqueta (opcional)', ayuda: 'La etiqueta de marca y talle, de frente y cerca. La app intenta leerlas y te las propone en Datos para que las confirmes.' };

  let html;
  if (!foto) {
    html = `<section class="captura" data-zona-captura>
        <div class="captura__forma" aria-hidden="true">${icono(rol === 'principal' ? 'add_a_photo' : 'sell')}</div>
        <h2 class="captura__titulo">${esc(textos.titulo)}</h2>
        <p class="captura__ayuda">${esc(textos.ayuda)}</p>
        ${botonesCaptura()}
        <p class="campo__error" id="error-paso" role="alert" hidden></p>
      </section>${entradasDeArchivo()}`;
  } else {
    const p = foto.calidad?.problemas?.[0];
    const resultado = foto.calidad?.ok
      ? `<p class="estado estado--ok" tabindex="-1" data-resultado>${icono('check_circle', { relleno: true })}<span>La foto se ve bien.</span></p>`
      : pendienteDecidir
        ? `<section class="tarjeta tarjeta--aviso" role="alert" tabindex="-1" data-resultado aria-labelledby="titulo-calidad">
             <span class="tarjeta__icono">${icono('warning')}</span>
             <div class="tarjeta__cuerpo"><h2 class="tarjeta__titulo" id="titulo-calidad">${esc(p?.mensaje ?? 'Revisá la foto.')}</h2>
             <p>Podés sacar otra o usar esta igual.</p></div>
           </section>`
        : `<p class="estado estado--atencion" tabindex="-1" data-resultado>${icono('warning', { relleno: true })}<span>Usás esta foto aunque ${esc((p?.mensaje ?? '').toLowerCase().replace(/\. .*$/, '').replace(/\.$/, ''))}.</span></p>`;

    let lectura = '';
    if (rol === 'etiqueta' && !pendienteDecidir) {
      const l = prenda.lecturaEtiqueta;
      if (!l || l.estado === 'leyendo') {
        lectura = `<p class="cargando" role="status">${indicadorCarga()}<span>Leyendo la etiqueta…</span></p>`;
      } else if (l.marca || l.talle) {
        lectura = `<p class="estado estado--info" role="status">${icono('info', { relleno: true })}<span>Leído en la etiqueta: ${esc([l.marca?.valor, l.talle && 'talle ' + l.talle.valor].filter(Boolean).join(', '))}. Lo confirmás en Datos.</span></p>`;
      }
    }

    // El resultado va antes de la foto: así se ve sin bajar, aunque la foto sea alta.
    html = `${resultado}
      ${lectura}
      <figure class="vista-foto"><img src="${ctx.url(foto.blob)}" alt="${rol === 'principal' ? 'Foto principal de la prenda' : 'Foto de la etiqueta'}"></figure>
      <section data-zona-captura>${pendienteDecidir ? '' : botonesCaptura('Sacar otra')}</section>
      ${entradasDeArchivo()}`;
  }

  const barra = pendienteDecidir
    ? filaAcciones(
        [
          boton({ texto: 'Sacar otra', icono: 'photo_camera', variante: 'delineado', tam: 'm', accion: 'camara' }),
          boton({ texto: 'Usar igual', variante: 'relleno', tam: 'm', accion: 'usar-igual' }),
        ],
        { fija: true, etiqueta: 'Qué hacer con esta foto' },
      )
    : botonesNavegacion(ctx, { atras, siguiente, accionSiguiente: rol === 'principal' && !foto ? 'falta-foto' : null });

  return {
    html,
    barra,
    enganchar(raiz) {
      engancharEntradas(raiz, async ([archivo]) => {
        const r = await procesarConAviso(raiz, archivo);
        if (!r) return;
        let p = prenda;
        if (!p) p = await crearPrenda();
        const guardada = await guardarFoto(p.id, rol, r);
        if (rol === 'etiqueta') await actualizarPrenda(p.id, { lecturaEtiqueta: null });
        focoPendiente = '[data-resultado]';
        if (guardada.calidad.ok && rol === 'etiqueta') leerEtiquetaEnFondo(p.id, guardada.blob);
        if (!prenda) location.replace(`#/cargar/${p.id}/foto`);
        else refrescar();
      });
      raiz.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-accion]')?.dataset.accion;
        if (a === 'usar-igual' && foto) {
          await guardar('fotos', { ...foto, calidad: { ...foto.calidad, aceptada: true } });
          if (rol === 'etiqueta') leerEtiquetaEnFondo(prenda.id, foto.blob);
          focoPendiente = '[data-resultado]';
          refrescar();
        } else if (a === 'falta-foto') {
          const err = raiz.querySelector('#error-paso');
          err.hidden = false;
          err.innerHTML = `${icono('error')}<span>Primero sacá o elegí la foto principal.</span>`;
        }
      });
    },
  };
}

/** Lee la etiqueta sin bloquear: la carga puede seguir mientras tanto. */
async function leerEtiquetaEnFondo(prendaId, blob) {
  if (leyendo.has(prendaId)) return;
  leyendo.add(prendaId);
  try {
    await actualizarPrenda(prendaId, { lecturaEtiqueta: { estado: 'leyendo' } });
    const { marcasUsadas } = await sugerenciasDeDatos(prendaId);
    const r = await leerMarcaYTalle(blob, marcasUsadas);
    await actualizarPrenda(prendaId, { lecturaEtiqueta: { estado: 'lista', marca: r.marca, talle: r.talle, leidaEl: new Date().toISOString() } });
  } finally {
    leyendo.delete(prendaId);
  }
  // Si sigue en el paso de la etiqueta o en Datos, se muestra el resultado.
  if (location.hash.includes(`/cargar/${prendaId}/etiqueta`) || location.hash.includes(`/cargar/${prendaId}/datos`)) {
    if (!document.querySelector('#form-datos :focus')) refrescar();
  }
}

// ---------- Paso 3: fotos extra ----------

async function pasoExtras(ctx) {
  const { prenda, fotos } = ctx;
  const extras = fotos.filter((f) => f.rol !== 'principal' && f.rol !== 'etiqueta');
  const html = `<p>Opcional: un detalle, la espalda o la prenda puesta. Sirven para el carrusel del feed.</p>
    ${
      extras.length
        ? `<ul class="extras" role="list">${extras
            .map(
              (f) => `<li class="extra">
                <img class="extra__foto" src="${ctx.url(f.miniatura ?? f.blob)}" alt="Foto extra: ${esc(ROLES_EXTRA[f.rol] ?? 'detalle')}">
                <div class="extra__datos">
                  <div class="chips" role="group" aria-label="Qué muestra esta foto">
                    ${Object.entries(ROLES_EXTRA).map(([v, t]) => chip({ texto: t, seleccionado: f.rol === v, accion: 'rol', valor: `${f.id}:${v}` })).join('')}
                  </div>
                  ${f.calidad?.ok ? '' : `<p class="falta">${icono('warning', { relleno: true })}<span>${esc(f.calidad?.problemas?.[0]?.mensaje ?? '')}</span></p>`}
                </div>
                ${botonIcono({ icono: 'delete', etiqueta: `Borrar foto extra (${ROLES_EXTRA[f.rol] ?? 'detalle'})`, accion: 'borrar-foto', 'data-id': f.id })}
              </li>`,
            )
            .join('')}</ul>`
        : ''
    }
    <section data-zona-captura>${botonesCaptura(extras.length ? 'Sacar otra' : 'Sacar foto')}</section>
    ${entradasDeArchivo(true)}`;
  return {
    html,
    barra: botonesNavegacion(ctx, { atras: 'etiqueta', siguiente: 'datos' }),
    enganchar(raiz) {
      engancharEntradas(raiz, async (archivos) => {
        for (const [i, archivo] of archivos.entries()) {
          const r = await procesarConAviso(raiz, archivo, archivos.length > 1 ? `Revisando la foto ${i + 1} de ${archivos.length}…` : 'Revisando la foto…');
          if (r) await guardarFoto(prenda.id, 'detalle', r);
        }
        refrescar();
      });
      raiz.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-accion]');
        if (b?.dataset.accion === 'rol') {
          const [fid, rol] = b.dataset.valor.split(':');
          const f = extras.find((x) => x.id === fid);
          await guardar('fotos', { ...f, rol });
          focoPendiente = `[data-valor="${fid}:${rol}"]`;
          refrescar();
        } else if (b?.dataset.accion === 'borrar-foto') {
          const ok = await confirmar({ titulo: '¿Borrar esta foto?', texto: 'Se saca de la prenda. No se puede deshacer.', confirmar: 'Borrar', peligro: true });
          if (!ok) return;
          await borrar('fotos', b.dataset.id);
          avisar('Foto borrada.');
          refrescar();
        }
      });
    },
  };
}

// ---------- Paso 4: datos ----------

async function pasoDatos(ctx) {
  const { prenda, consulta } = ctx;
  const sug = await sugerenciasDeDatos(prenda.id);
  const destacadosSug = await sugerirDestacados(prenda);
  const lectura = prenda.lecturaEtiqueta?.estado === 'lista' ? prenda.lecturaEtiqueta : null;
  const leyendoEtiqueta = prenda.lecturaEtiqueta?.estado === 'leyendo';

  const chipsSugerencia = (lista, accion, actual) =>
    lista
      .filter((v) => v && v.toLocaleLowerCase('es') !== String(actual ?? '').toLocaleLowerCase('es'))
      .slice(0, 6)
      .map((v) => chip({ texto: v, tipo: 'sugerencia', accion, valor: v }))
      .join('');
  const chipEtiqueta = (valor, accion, actual) =>
    valor && String(actual ?? '').toLocaleLowerCase('es') !== valor.toLocaleLowerCase('es')
      ? `<button type="button" class="chip chip--sugerencia chip--etiqueta" data-accion="${accion}" data-valor="${esc(valor)}">${icono('sell')}<span>Leído en la etiqueta: <strong>${esc(valor)}</strong></span></button>`
      : '';

  const destacados = prenda.destacados ?? [];
  const opcionesDestacados = [...new Set([...destacados, ...destacadosSug])];

  const html = `<form class="formulario" id="form-datos" novalidate>
    ${leyendoEtiqueta ? `<p class="cargando" role="status">${indicadorCarga()}<span>Leyendo la etiqueta… Podés ir completando.</span></p>` : ''}
    <div class="grupo-campo">
      ${campo({ id: 'nombre', etiqueta: 'Nombre de la prenda', valor: prenda.nombre, autocomplete: 'off', autocapitalize: 'sentences', ayuda: 'Por ejemplo: Short, Bermuda de lino, Trench.' })}
      <div class="chips" role="group" aria-label="Nombres que usaste">${chipsSugerencia(sug.nombres, 'poner-nombre', prenda.nombre)}</div>
    </div>
    <div class="grupo-campo">
      ${campo({ id: 'marca', etiqueta: 'Marca (opcional)', valor: prenda.marca, autocomplete: 'off', autocapitalize: 'characters' })}
      <div class="chips" role="group" aria-label="Sugerencias de marca">${chipEtiqueta(lectura?.marca?.valor, 'poner-marca', prenda.marca)}${chipsSugerencia(sug.marcas, 'poner-marca', prenda.marca)}</div>
    </div>
    ${grupoConectado({ nombre: 'categoria', etiqueta: 'Categoría', valor: prenda.categoria, opciones: Object.entries(CATEGORIAS).map(([valor, texto]) => ({ valor, texto })) })}
    <div class="fila-campos">
      <div class="grupo-campo">
        ${campo({ id: 'talle', etiqueta: 'Talle', valor: prenda.talle, autocomplete: 'off', autocapitalize: 'characters', ayuda: 'M, 40, 1, 8 años…' })}
        <div class="chips" role="group" aria-label="Sugerencia de talle">${chipEtiqueta(lectura?.talle?.valor, 'poner-talle', prenda.talle)}</div>
      </div>
      <div class="grupo-campo">
        ${campo({ id: 'precio', etiqueta: 'Precio en pesos', valor: prenda.precio ?? '', inputmode: 'numeric', autocomplete: 'off', ayuda: 'Solo números, por ejemplo 25000.' })}
      </div>
    </div>
    ${grupoConectado({ nombre: 'condicion', etiqueta: 'Condición', valor: prenda.condicion ?? 'usada', opciones: [{ valor: 'usada', texto: 'Usada' }, { valor: 'nueva', texto: 'Nueva' }] })}
    <fieldset class="destacados">
      <legend class="grupo-conectado__leyenda">Destacados (hasta ${MAX_DESTACADOS})</legend>
      <div class="chips" role="group" aria-label="Destacados">
        ${opcionesDestacados.map((d) => chip({ texto: d, seleccionado: destacados.includes(d), accion: 'destacado', valor: d })).join('')}
      </div>
      <div class="fila-agregar">
        ${campo({ id: 'nuevo-destacado', etiqueta: 'Otro destacado', autocomplete: 'off', maxlength: 32 })}
        ${boton({ texto: 'Agregar', variante: 'tonal', accion: 'agregar-destacado' })}
      </div>
    </fieldset>
    <p class="nota" role="status" id="estado-guardado">${icono('check')}<span>Se guarda solo, mientras escribís.</span></p>
  </form>`;

  return {
    html,
    barra: botonesNavegacion(ctx, { atras: 'extras', siguiente: 'revision' }),
    enganchar(raiz) {
      const form = raiz.querySelector('#form-datos');
      const estado = raiz.querySelector('#estado-guardado span');
      let actual = { ...prenda };
      let timer = null;
      let pendiente = {};

      // Las escrituras van en fila: cada una lee la prenda recién guardada por la anterior
      // (si no, dos guardados simultáneos se pisan con datos viejos).
      let cola = Promise.resolve();
      const guardarCambios = (cambios) => {
        actual = { ...actual, ...cambios };
        cola = cola.then(() => actualizarPrenda(prenda.id, cambios)).then(() => {
          estado.textContent = 'Guardado.';
        });
        return cola;
      };
      const programar = (cambios) => {
        clearTimeout(timer);
        pendiente = { ...pendiente, ...cambios };
        estado.textContent = 'Guardando…';
        timer = setTimeout(vaciar, 400);
      };
      // Guarda ya lo que estaba esperando (antes de redibujar o de salir del paso).
      function vaciar() {
        clearTimeout(timer);
        const c = pendiente;
        pendiente = {};
        return Object.keys(c).length ? guardarCambios(c) : cola;
      }
      raiz.addEventListener('click', (e) => {
        if (e.target.closest('a[href], [data-accion]')) vaciar();
      }, true);
      // Al salir de un campo también se guarda enseguida.
      form.addEventListener('focusout', vaciar);

      const validarPrecio = (input) => {
        const limpio = input.value.replace(/[$.\s]/g, '');
        const cont = input.closest('.campo');
        const valido = /^\d*$/.test(limpio);
        cont.classList.toggle('campo--error', !valido);
        input.setAttribute('aria-invalid', valido ? 'false' : 'true');
        let err = cont.querySelector('.campo__error');
        if (!valido) {
          if (!err) {
            err = document.createElement('p');
            err.className = 'campo__error';
            err.id = 'precio-error';
            cont.append(err);
            input.setAttribute('aria-describedby', 'precio-ayuda precio-error');
          }
          err.innerHTML = `${icono('error')}<span>Escribí solo números, por ejemplo 25000.</span>`;
          return null;
        }
        err?.remove();
        input.setAttribute('aria-describedby', 'precio-ayuda');
        return limpio ? Number(limpio) : null;
      };

      form.addEventListener('input', (e) => {
        const t = e.target;
        if (['nombre', 'marca', 'talle'].includes(t.id)) programar({ [t.id]: t.value.trim() });
        if (t.id === 'precio') {
          const v = validarPrecio(t);
          if (v !== null || t.value.trim() === '') programar({ precio: v });
        }
      });
      form.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'categoria' || t.name === 'condicion') guardarCambios({ [t.name]: t.value });
        // Al salir del precio, se muestra sin puntos para que quede como lo escribe ella.
        if (t.id === 'precio' && validarPrecio(t) !== null) t.value = t.value.replace(/[$.\s]/g, '');
      });
      form.addEventListener('submit', (e) => e.preventDefault());

      const poner = (idCampo, valor) => {
        const input = form.querySelector('#' + idCampo);
        input.value = valor;
        guardarCambios({ [idCampo]: valor });
        input.focus();
      };

      form.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-accion]');
        if (!b) return;
        const { accion, valor } = b.dataset;
        if (accion === 'poner-nombre') poner('nombre', valor);
        else if (accion === 'poner-marca') poner('marca', valor);
        else if (accion === 'poner-talle') poner('talle', valor);
        else if (accion === 'destacado') {
          const lista = actual.destacados ?? [];
          if (lista.includes(valor)) {
            await guardarCambios({ destacados: lista.filter((d) => d !== valor) });
            b.setAttribute('aria-pressed', 'false');
            b.querySelector('.icono')?.remove();
          } else if (lista.length >= MAX_DESTACADOS) {
            avisar(`Elegí hasta ${MAX_DESTACADOS} destacados. Sacá uno para sumar otro.`);
          } else {
            await vaciar();
            await guardarCambios({ destacados: [...lista, valor] });
            focoPendiente = `[data-accion="destacado"][data-valor="${CSS.escape(valor)}"]`;
            refrescar();
          }
        } else if (accion === 'agregar-destacado') {
          const input = form.querySelector('#nuevo-destacado');
          const texto = input.value.trim();
          if (!texto) return input.focus();
          const lista = actual.destacados ?? [];
          if (lista.length >= MAX_DESTACADOS) return avisar(`Elegí hasta ${MAX_DESTACADOS} destacados. Sacá uno para sumar otro.`);
          await vaciar();
          if (!lista.includes(texto)) await guardarCambios({ destacados: [...lista, texto] });
          focoPendiente = '#nuevo-destacado';
          refrescar();
        }
      });

      // Enter en "Otro destacado" lo agrega.
      form.querySelector('#nuevo-destacado').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          form.querySelector('[data-accion="agregar-destacado"]').click();
        }
      });

      // "Completar pendientes": lleva directo al dato que falta.
      const mapa = { nombre: 'nombre', talle: 'talle', precio: 'precio', 'categoría': 'categoria' };
      const idFoco = mapa[consulta.campo];
      if (idFoco && !focoPendiente) {
        focoPendiente = idFoco === 'categoria' ? 'input[name="categoria"]' : '#' + idFoco;
      }
    },
  };
}

// ---------- Paso 5: revisión ----------

async function pasoRevision(ctx) {
  const { prenda, fotos, consulta } = ctx;
  const conFoto = { ...prenda, tieneFotoPrincipal: fotos.some((f) => f.rol === 'principal') };
  const falta = faltantes(conFoto);
  const principal = fotos.find((f) => f.rol === 'principal');
  const datos = [
    ['Categoría', CATEGORIAS[prenda.categoria]],
    ['Talle', prenda.talle],
    ['Precio', formatearPrecio(prenda.precio)],
    ['Condición', prenda.condicion === 'nueva' ? 'Nueva' : 'Usada'],
    ['Destacados', (prenda.destacados ?? []).join(', ')],
    ['Fotos', `${fotos.length} (${fotos.map((f) => ({ principal: 'principal', etiqueta: 'etiqueta' })[f.rol] ?? ROLES_EXTRA[f.rol]?.toLowerCase() ?? f.rol).join(', ')})`],
  ].filter(([, v]) => v);

  const html = `<section class="tarjeta revision" aria-labelledby="titulo-revision">
      <div class="revision__foto">${principal ? `<img src="${ctx.url(principal.miniatura ?? principal.blob)}" alt="">` : icono('photo_camera')}</div>
      <div class="tarjeta__cuerpo">
        <h2 class="tarjeta__titulo" id="titulo-revision">${esc(tituloPrenda(prenda))}</h2>
        ${falta.length ? `<p class="falta">${icono('warning', { relleno: true })}<span>Falta: ${esc(falta.join(', '))}. Se guarda como borrador y la completás cuando quieras.</span></p>` : etiquetaEstado('lista')}
        <dl class="datos">${datos.map(([k, v]) => `<div class="datos__fila"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
    </section>
    <p class="nota">${icono('info')}<span>Las historias, la portada del feed y el texto del posteo se arman en la etapa 3.</span></p>
    <h2 class="titulo-seccion">Borrar la prenda</h2>
    <p>Si no la vas a publicar, podés borrarla con sus fotos.</p>
    ${filaAcciones([boton({ texto: 'Borrar prenda', icono: 'delete', variante: 'texto', class: 'btn--texto-peligro', accion: 'borrar-prenda' })], { etiqueta: 'Borrar' })}`;

  return {
    html,
    barra: botonesNavegacion(ctx, { atras: 'datos', textoSiguiente: falta.length ? 'Guardar borrador' : 'Marcar como lista', accionSiguiente: 'terminar' }),
    enganchar(raiz) {
      raiz.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-accion]')?.dataset.accion;
        if (a === 'terminar') {
          await actualizarPrenda(prenda.id, { estado: falta.length ? 'borrador' : 'lista' });
          await recordarCarga(null);
          avisar(falta.length ? `Guardada como borrador. Falta: ${falta.join(', ')}.` : `Lista: ${tituloPrenda(prenda)}.`);
          if (consulta.pendientes) {
            const s = await siguientePendiente(prenda.id);
            if (s) return void (location.hash = `#/cargar/${s.prenda.id}/${s.paso}?pendientes=1&campo=${encodeURIComponent(s.campo)}`);
            avisar('No quedan prendas con datos pendientes.');
          }
          location.hash = '#/tanda';
        } else if (a === 'borrar-prenda') {
          const ok = await confirmar({
            titulo: '¿Borrar esta prenda?',
            texto: 'Se borran la prenda y sus fotos. No se puede deshacer.',
            confirmar: 'Borrar prenda',
            peligro: true,
          });
          if (!ok) return;
          await borrarPrenda(prenda.id);
          avisar('Prenda borrada.');
          location.hash = '#/tanda';
        }
      });
    },
  };
}
