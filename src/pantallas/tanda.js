// Tanda de la semana: tarjeta principal con el avance y "Cargar prenda", métricas y prendas.
// En compact, "Completar pendientes" va en la barra fija; desde medium, como acceso rápido en la tarjeta.

import { boton, filaAcciones, estadoVacio, esc, progresoLineal, etiquetaEstado } from '../ui/componentes.js';
import { encabezado, abrirMeConsultaron } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { todos } from '../db.js';
import { formatearPrecio } from '../ajustes.js';
import { hayQueRecordarCopia } from '../copia.js';
import {
  tandaEnCurso, prendasDeTanda, nombreTanda, resumenTanda, faltantes, miniaturas, conDatosDeFotos, tituloPrenda,
} from '../prendas.js';

async function metricasInventario() {
  const prendas = await todos('prendas');
  const ventas = await todos('ventas');
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);
  const disponibles = prendas.filter((p) => p.estado === 'publicada');
  return [
    ['Disponibles', disponibles.length],
    ['Reservadas', prendas.filter((p) => p.estado === 'reservada').length],
    ['Vendidas este mes', ventas.filter((v) => new Date(v.fecha) >= inicioMes).length],
    ['Disponibles hace más de 30 días', disponibles.filter((p) => Date.now() - new Date(p.creadaEl).getTime() > 30 * 864e5).length],
  ];
}

const acceso = ({ texto, icono: ic, href, accion }) =>
  `<li>${
    href
      ? `<a class="acceso" href="${esc(href)}">`
      : `<button type="button" class="acceso" data-accion="${esc(accion)}">`
  }<span class="acceso__circulo">${icono(ic)}</span><span>${esc(texto)}</span>${href ? '</a>' : '</button>'}</li>`;

export async function pantallaTanda(main) {
  const tanda = await tandaEnCurso();
  const prendas = tanda ? await conDatosDeFotos(await prendasDeTanda(tanda)) : [];
  const recordar = await hayQueRecordarCopia();
  const metricas = await metricasInventario();
  const { urls, liberar } = await miniaturas(prendas);

  const listas = prendas.filter((p) => faltantes(p).length === 0).length;
  const pendientes = prendas.length - listas;

  // Compact: la barra fija solo lleva lo que no está en la tarjeta principal.
  const barra = pendientes
    ? filaAcciones([boton({ texto: 'Completar pendientes', icono: 'edit_note', variante: 'relleno', tam: 'm', href: '#/pendientes' })], {
        fija: true,
        etiqueta: 'Acciones de la tanda',
        clase: 'solo-compact',
      })
    : '';

  const hero = `<section class="hero" aria-labelledby="hero-titulo">
    <p class="hero__contexto">${esc(tanda ? nombreTanda(tanda) : 'Tanda de esta semana')}</p>
    <h2 class="hero__titulo" id="hero-titulo">${
      prendas.length ? `${prendas.length} ${prendas.length === 1 ? 'prenda' : 'prendas'}` : 'Empezá la tanda'
    }</h2>
    <p class="hero__detalle">${
      prendas.length ? esc(resumenTanda(prendas)) : 'Con la foto principal alcanza: el resto lo completás después, cuando tengas un rato.'
    }</p>
    ${prendas.length ? progresoLineal({ valor: listas / prendas.length, etiqueta: `${listas} de ${prendas.length} prendas listas` }) : ''}
    <div class="hero__pie">
      ${boton({ texto: 'Cargar prenda', icono: 'add_a_photo', variante: 'sobre-hero', tam: 'm', href: '#/cargar' })}
      <ul class="accesos" aria-label="Accesos rápidos">
        ${pendientes ? acceso({ texto: 'Completar pendientes', icono: 'edit_note', href: '#/pendientes' }) : ''}
        ${acceso({ texto: 'Me consultaron', icono: 'add_comment', accion: 'me-consultaron' })}
      </ul>
    </div>
  </section>`;

  const aviso = recordar
    ? `<section class="tarjeta tarjeta--aviso" aria-labelledby="aviso-copia">
        <span class="tarjeta__icono">${icono('backup')}</span>
        <div class="tarjeta__cuerpo">
          <h2 class="tarjeta__titulo" id="aviso-copia">Hacé una copia de seguridad</h2>
          <p>Pasaron más de 30 días desde la última copia. Guardala fuera del celular para no perder fotos ni datos.</p>
          ${filaAcciones([boton({ texto: 'Hacer copia', variante: 'relleno', href: '#/mas/copia' })])}
        </div>
      </section>`
    : '';

  const tarjetasMetricas = `<section aria-labelledby="titulo-inventario-resumen">
      <h2 class="titulo-seccion" id="titulo-inventario-resumen">Inventario</h2>
      <ul class="metricas metricas--tanda" role="list">
        ${metricas.map(([t, v]) => `<li class="metrica"><span class="metrica__valor">${v}</span><span class="metrica__texto">${esc(t)}</span></li>`).join('')}
      </ul>
    </section>`;

  const grilla = prendas.length
    ? `<section aria-labelledby="titulo-prendas">
        <h2 class="titulo-seccion" id="titulo-prendas">Prendas de la tanda</h2>
        <ul class="grilla" role="list">
          ${prendas
            .map((p) => {
              const f = faltantes(p);
              const url = urls.get(p.id);
              // Tocar una prenda abre su carga: en la foto si le falta, si no en los datos.
              const destino = `#/cargar/${p.id}/${f[0] === 'foto' ? 'foto' : 'datos'}`;
              return `<li class="tarjeta-prenda">
                <a class="tarjeta-prenda__enlace" href="${destino}">
                  <div class="tarjeta-prenda__foto">${url ? `<img src="${url}" alt="" loading="lazy">` : icono('photo_camera')}</div>
                  <div class="tarjeta-prenda__textos">
                    <h3 class="tarjeta-prenda__titulo">${esc(tituloPrenda(p))}</h3>
                    <p class="tarjeta-prenda__detalle">${[p.talle && 'Talle ' + esc(p.talle), esc(formatearPrecio(p.precio))].filter(Boolean).join(' · ')}</p>
                    ${f.length ? `<p class="falta">${icono('warning', { relleno: true })}<span>Falta: ${esc(f.join(', '))}</span></p>` : etiquetaEstado('lista')}
                  </div>
                </a>
              </li>`;
            })
            .join('')}
        </ul>
      </section>`
    : estadoVacio({
        icono: 'photo_camera',
        titulo: 'Todavía no cargaste prendas esta semana',
        texto: 'Empezá con una foto. Las prendas que cargues van a aparecer acá, con lo que les falte marcado.',
      });

  main.innerHTML = `<div class="pantalla">
    ${encabezado({ titulo: 'Tanda', acciones: barra })}
    <div class="pagina">
      ${hero}
      ${aviso}
      ${tarjetasMetricas}
      ${grilla}
    </div>
  </div>`;

  main.firstElementChild.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
  });
  return liberar;
}

