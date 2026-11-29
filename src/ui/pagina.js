// Piezas de layout comunes a todas las pantallas.

import { esc, boton, filaAcciones } from './componentes.js';
import { icono } from './iconos.js';
import { abrirDialogo } from './dialogo.js';

/**
 * Barra superior con título. `volver`: href para el botón Atrás.
 * `soloAngosto`: el botón Atrás se oculta en expanded (lista y detalle lado a lado).
 * `nivel`: 1 para el título de la pantalla; 2 para el título del panel de detalle.
 * `foco`: marca el título que recibe el foco al navegar (por ejemplo, el del detalle).
 */
export function encabezado({ titulo, subtitulo, volver, soloAngosto = false, acciones = '', nivel = 1, id, foco = false }) {
  const h = `h${nivel}`;
  return `<header class="encabezado">
    ${
      volver
        ? `<a class="btn-icono btn-icono--estandar${soloAngosto ? ' solo-angosto' : ''}" href="${esc(volver)}" aria-label="Volver" title="Volver">${icono('arrow_back')}</a>`
        : ''
    }
    <div class="encabezado__textos">
      <${h} class="encabezado__titulo"${id ? ` id="${esc(id)}"` : ''}${foco ? ' data-foco' : ''}>${esc(titulo)}</${h}>
      ${subtitulo ? `<p class="encabezado__subtitulo">${esc(subtitulo)}</p>` : ''}
    </div>
    ${acciones}
  </header>`;
}

/** Acción "Me consultaron": siempre a mano en Inventario y Contactos. */
export const botonMeConsultaron = (variante = 'relleno') =>
  boton({ texto: 'Me consultaron', icono: 'add_comment', variante, tam: 'm', accion: 'me-consultaron' });

export function barraMeConsultaron() {
  return filaAcciones([botonMeConsultaron()], { fija: true, etiqueta: 'Acciones de la pantalla' });
}

/** Registro rápido de consultas: se construye en la etapa 5 (CRM). */
export function abrirMeConsultaron() {
  return abrirDialogo({
    titulo: 'Registrar una consulta',
    icono: 'add_comment',
    contenido: `<p>Desde acá vas a anotar en segundos quién preguntó por qué prenda, con su usuario de Instagram o su número.</p>
      <p>Esta función se suma en la etapa 5, junto con los contactos y los avisos de coincidencia.</p>`,
    acciones: [{ texto: 'Entendido', valor: 'ok', variante: 'relleno', autofocus: true }],
  });
}
