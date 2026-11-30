// Componentes M3 Expressive propios, como funciones que devuelven HTML.
// Los estilos están en css/app.css. El comportamiento se engancha por delegación
// de eventos en cada pantalla.

import { icono } from './iconos.js';

const MAPA_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapa texto para insertarlo en HTML. Todo dato de la usuaria pasa por acá. */
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => MAPA_ESC[c]);

const attrs = (obj = {}) =>
  Object.entries(obj)
    .filter(([, v]) => v !== false && v != null)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join('');

/**
 * Botón M3. variante: relleno | tonal | delineado | texto | peligro.
 * tam: s (40 px) | m (56 px). Con `href` se dibuja como enlace.
 */
export function boton({ texto, icono: ic, variante = 'relleno', tam = 's', href, accion, tipo = 'button', ...resto }) {
  const clase = `btn btn--${variante} btn--${tam}${resto.class ? ' ' + resto.class : ''}`;
  delete resto.class;
  const interior = `${ic ? icono(ic) : ''}<span class="btn__texto">${esc(texto)}</span>`;
  const comunes = { class: clase, 'data-accion': accion, ...resto };
  return href
    ? `<a${attrs({ ...comunes, href })}>${interior}</a>`
    : `<button${attrs({ ...comunes, type: tipo })}>${interior}</button>`;
}

/**
 * "Ver más": deja a la vista los primeros `paso` elementos visibles de una lista y agrega un botón para ver los siguientes.
 * Respeta los filtros (los <li hidden> no cuentan). Devuelve `actualizar(reiniciar)` para llamarla después de filtrar.
 */
export function verMas(ul, { paso = 10, nombre = 'más' } = {}) {
  let limite = paso;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--tonal btn--s ver-mas';
  ul.after(btn);
  const visibles = () => [...ul.children].filter((li) => !li.hidden);
  const actualizar = (reiniciar = false) => {
    if (reiniciar) limite = paso;
    const v = visibles();
    v.forEach((li, i) => li.classList.toggle('recortado', i >= limite));
    const resto = v.length - limite;
    btn.hidden = resto <= 0;
    btn.innerHTML = `${icono('expand_circle_down')}<span class="btn__texto">Ver ${Math.min(resto, paso)} ${esc(nombre)} más</span><span class="sr"> (quedan ${resto})</span>`;
  };
  btn.addEventListener('click', () => {
    const desde = limite;
    limite += paso;
    actualizar();
    // El foco pasa al primer elemento nuevo, para seguir leyendo desde ahí.
    visibles()[desde]?.querySelector('a, button')?.focus();
  });
  actualizar();
  return actualizar;
}

/** Botón de ícono con nombre accesible obligatorio. */
export function botonIcono({ icono: ic, etiqueta, accion, variante = 'estandar', ...resto }) {
  return `<button${attrs({ type: 'button', class: `btn-icono btn-icono--${variante}`, 'aria-label': etiqueta, title: etiqueta, 'data-accion': accion, ...resto })}>${icono(ic)}</button>`;
}

/**
 * Fila de acciones. Recibe [secundario, primario] (o solo el primario).
 * El orden del DOM coincide con el visual: secundario a la izquierda, primario a la derecha.
 * `fija`: en compact queda fija abajo, sobre la barra de navegación.
 */
export function filaAcciones(botones, { fija = false, etiqueta = 'Acciones', clase = '' } = {}) {
  const lista = botones.filter(Boolean);
  return `<div class="acciones${fija ? ' acciones--fija' : ''}${clase ? ' ' + clase : ''}" role="group" aria-label="${esc(etiqueta)}" data-cantidad="${lista.length}">${lista.join('')}</div>`;
}

/** Campo de texto delineado de 56 px con etiqueta visible, ayuda y error asociados. */
export function campo({ id, etiqueta, valor = '', tipo = 'text', ayuda, error, multilinea = false, ...resto }) {
  const desc = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || null;
  const a = attrs({ id, name: id, 'aria-describedby': desc, 'aria-invalid': error ? 'true' : null, ...resto });
  const control = multilinea
    ? `<textarea class="campo__control"${a} rows="3">${esc(valor)}</textarea>`
    : `<input class="campo__control" type="${tipo}"${a} value="${esc(valor)}">`;
  return `<div class="campo${error ? ' campo--error' : ''}">
    <label class="campo__etiqueta" for="${id}">${esc(etiqueta)}</label>
    ${control}
    ${ayuda ? `<p class="campo__ayuda" id="${id}-ayuda">${esc(ayuda)}</p>` : ''}
    ${error ? `<p class="campo__error" id="${id}-error">${icono('error')}<span>${esc(error)}</span></p>` : ''}
  </div>`;
}

/**
 * Grupo de botones conectados de selección única (M3 Expressive).
 * Se implementa con radios para tener teclado y lectores de pantalla nativos.
 */
export function grupoConectado({ nombre, etiqueta, opciones, valor }) {
  return `<fieldset class="grupo-conectado">
    <legend class="grupo-conectado__leyenda">${esc(etiqueta)}</legend>
    <div class="grupo-conectado__opciones">
      ${opciones
        .map(
          (o) => `<label class="grupo-conectado__opcion">
            <input type="radio" name="${esc(nombre)}" value="${esc(o.valor)}"${o.valor === valor ? ' checked' : ''}>
            <span class="grupo-conectado__cara">${icono('check', { clase: 'grupo-conectado__check' })}${o.icono ? icono(o.icono, { clase: 'grupo-conectado__icono' }) : ''}<span>${esc(o.texto)}</span></span>
          </label>`,
        )
        .join('')}
    </div>
  </fieldset>`;
}

/** Chip de filtro (toggle) o de sugerencia. */
export function chip({ texto, icono: ic, seleccionado, accion, valor, tipo = 'filtro' }) {
  const pressed = tipo === 'filtro' ? { 'aria-pressed': seleccionado ? 'true' : 'false' } : {};
  return `<button${attrs({ type: 'button', class: `chip chip--${tipo}`, 'data-accion': accion, 'data-valor': valor, ...pressed })}>${
    seleccionado && tipo === 'filtro' ? icono('check') : ic ? icono(ic) : ''
  }<span>${esc(texto)}</span></button>`;
}

/** Elemento de lista con ícono, texto principal y secundario. */
export function itemLista({ icono: ic, titulo, detalle, href, actual = false, extra = '' }) {
  return `<li><a class="item-lista" href="${esc(href)}"${actual ? ' aria-current="true"' : ''}>
    ${ic ? `<span class="item-lista__icono">${icono(ic)}</span>` : ''}
    <span class="item-lista__textos"><span class="item-lista__titulo">${esc(titulo)}</span>${
      detalle ? `<span class="item-lista__detalle">${esc(detalle)}</span>` : ''
    }</span>${extra}
    ${icono('chevron_right', { clase: 'item-lista__chevron' })}
  </a></li>`;
}

/** Estado vacío con una acción. */
export function estadoVacio({ icono: ic, titulo, texto, accion = '' }) {
  return `<div class="vacio">
    <div class="vacio__forma" aria-hidden="true">${icono(ic)}</div>
    <h2 class="vacio__titulo">${esc(titulo)}</h2>
    ${texto ? `<p class="vacio__texto">${esc(texto)}</p>` : ''}
    ${accion}
  </div>`;
}

/** Indicador de carga M3 Expressive (forma que cambia). Usar con un texto visible al lado. */
export const indicadorCarga = () => `<span class="indicador-carga" aria-hidden="true"><span></span></span>`;

/** Indicador de progreso lineal. valor entre 0 y 1; sin valor es indeterminado. */
export function progresoLineal({ valor, etiqueta }) {
  const det = valor != null;
  return `<div class="progreso${det ? '' : ' progreso--indeterminado'}" role="progressbar" aria-label="${esc(etiqueta)}"${
    det ? ` aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(valor * 100)}"` : ''
  }><span class="progreso__activo" style="--valor:${det ? valor : 0.3}"></span><span class="progreso__pista"></span></div>`;
}

/** Ícono y texto de estado: los estados nunca se comunican solo con color. */
const ESTADOS = {
  borrador: ['draft', 'Borrador'],
  lista: ['task_alt', 'Lista'],
  publicada: ['check_circle', 'Disponible'],
  reservada: ['bookmark', 'Reservada'],
  vendida: ['sell', 'Vendida'],
  retirada: ['visibility_off', 'Retirada'],
};
export function etiquetaEstado(estado) {
  const [ic, texto] = ESTADOS[estado] ?? ['info', estado];
  return `<span class="estado estado--${esc(estado)}">${icono(ic, { relleno: true })}<span>${esc(texto)}</span></span>`;
}
export const textoEstado = (estado) => ESTADOS[estado]?.[1] ?? estado;
