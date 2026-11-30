// Inventario: reparto por categoría, filtro por estado, buscador y lista de prendas; detalle de una prenda.
// Las categorías viven en el panel de contexto (desde 900 px) y llegan como ?cat=mujer.

import { esc, grupoConectado, estadoVacio, etiquetaEstado, campo, verMas } from '../ui/componentes.js';
import { encabezado, barraMeConsultaron, abrirMeConsultaron } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { avatar } from '../ui/contexto.js';
import { todos, porIndice } from '../db.js';
import { formatearPrecio, formatearFecha } from '../ajustes.js';
import { miniaturas, tituloPrenda, CATEGORIAS } from '../prendas.js';

const FILTROS = {
  todas: () => true,
  disponibles: (p) => p.estado === 'publicada' || p.estado === 'lista',
  reservadas: (p) => p.estado === 'reservada',
  vendidas: (p) => p.estado === 'vendida',
};
const FAMILIA = { lista: 'disponible', publicada: 'disponible', reservada: 'reservada', vendida: 'vendida', retirada: 'info', borrador: 'atencion' };
const estadoFiltro = { estado: 'todas', texto: '' };

const coincide = (p, texto) => {
  if (!texto) return true;
  const t = texto.toLocaleLowerCase('es');
  return [p.nombre, p.marca, p.talle, CATEGORIAS[p.categoria]].some((v) => String(v ?? '').toLocaleLowerCase('es').includes(t));
};

/** Barras apiladas por categoría: disponibles, reservadas y vendidas. */
function porCategoria(prendas) {
  const cats = Object.entries(CATEGORIAS);
  const datos = cats.map(([c, t]) => {
    const de = prendas.filter((p) => p.categoria === c);
    return { t, disp: de.filter(FILTROS.disponibles).length, res: de.filter(FILTROS.reservadas).length, ven: de.filter(FILTROS.vendidas).length };
  });
  const max = Math.max(1, ...datos.map((d) => d.disp + d.res + d.ven));
  const descripcion = datos.map((d) => `${d.t}: ${d.disp} disponibles, ${d.res} reservadas, ${d.ven} vendidas`).join('. ');
  const barras = datos
    .map((d, i) => {
      const x = 30 + i * 80;
      let y = 100;
      return [
        ['disp', 'disponible'],
        ['res', 'reservada'],
        ['ven', 'vendida'],
      ]
        .map(([k, fam]) => {
          const h = (d[k] / max) * 80;
          if (!h) return '';
          y -= h;
          return `<rect x="${x}" y="${y.toFixed(1)}" width="40" height="${Math.max(2, h - 2).toFixed(1)}" rx="6" class="barra barra--${fam}"/>`;
        })
        .join('') + `<text x="${x + 20}" y="116" text-anchor="middle" class="grafico__eje">${esc(d.t)}</text>`;
    })
    .join('');
  return `<svg class="grafico grafico--barras" viewBox="0 0 260 122" role="img" aria-label="${esc(descripcion)}">
      <g stroke="var(--md-sys-color-outline-variant)" stroke-dasharray="2 4"><line x1="0" y1="20" x2="260" y2="20"/><line x1="0" y1="60" x2="260" y2="60"/><line x1="0" y1="100" x2="260" y2="100"/></g>${barras}</svg>
    <ul class="leyenda" role="list"><li><span class="punto punto--disponible"></span>Disponible</li><li><span class="punto punto--reservada"></span>Reservada</li><li><span class="punto punto--vendida"></span>Vendida</li></ul>`;
}

export async function pantallaInventario(main, id, consulta = {}) {
  const todasLasPrendas = (await todos('prendas')).filter((p) => p.estado !== 'borrador');
  todasLasPrendas.sort((a, b) => String(b.creadaEl).localeCompare(String(a.creadaEl)));
  const cat = consulta.cat ?? '';
  const revisar = consulta.revisar === '1';
  const prendas = todasLasPrendas.filter(
    (p) => (!cat || p.categoria === cat) && (!revisar || (p.estado === 'publicada' && Date.now() - new Date(p.creadaEl).getTime() > 30 * 864e5)),
  );
  const consultas = await todos('consultas');
  const contactos = new Map((await todos('contactos')).map((c) => [c.id, c]));
  const { urls, liberar } = await miniaturas(id ? todasLasPrendas.filter((p) => p.id === id) : prendas);

  if (id) {
    const p = todasLasPrendas.find((x) => x.id === id);
    main.innerHTML = `<div class="pantalla">${p ? await detalle(p, urls.get(p.id), consultas.filter((q) => q.prendaId === p.id), contactos) : noEncontrada()}</div>`;
    for (const ul of main.querySelectorAll('[data-ver-mas]')) verMas(ul, { paso: +ul.dataset.verMas, nombre: ul.dataset.nombre });
    main.firstElementChild.addEventListener('click', (e) => {
      if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
    });
    return liberar;
  }

  const subtitulo = revisar ? 'Disponibles hace más de 30 días' : cat ? CATEGORIAS[cat] : `${todasLasPrendas.length} prendas`;
  main.innerHTML = `<div class="pantalla">
    ${encabezado({ titulo: 'Inventario', subtitulo, acciones: barraMeConsultaron() })}
    <div class="pagina">
      ${
        todasLasPrendas.length
          ? `<div class="rejilla rejilla--inventario">
              <section class="panel" aria-labelledby="tit-categoria"><div class="panel__cab"><div><h2 class="panel__titulo" id="tit-categoria">Por categoría</h2><p class="panel__sub">Cómo está repartido tu stock</p></div></div>${porCategoria(todasLasPrendas)}</section>
              <section class="panel" aria-labelledby="tit-lista">
                <h2 class="sr" id="tit-lista">Prendas</h2>
                <div class="filtros">
                  ${grupoConectado({
                    nombre: 'filtro-estado',
                    etiqueta: 'Mostrar',
                    valor: estadoFiltro.estado,
                    opciones: [
                      { valor: 'todas', texto: 'Todas' },
                      { valor: 'disponibles', texto: 'Disponibles' },
                      { valor: 'reservadas', texto: 'Reservadas' },
                      { valor: 'vendidas', texto: 'Vendidas' },
                    ],
                  })}
                  ${campo({ id: 'buscar-prenda', etiqueta: 'Buscar por nombre, marca o talle', tipo: 'search', valor: estadoFiltro.texto, autocomplete: 'off' })}
                </div>
                <p class="conteo" id="conteo-inventario" role="status"></p>
                <ul class="filas" role="list" id="grilla-inventario">
                  ${prendas
                    .map((p) => {
                      const qs = consultas.filter((q) => q.prendaId === p.id);
                      const personas = [...new Set(qs.map((q) => q.contactoId))].map((c) => contactos.get(c)).filter(Boolean);
                      return `<li data-id="${esc(p.id)}"><a class="fila-prenda" href="#/inventario/${esc(p.id)}">
                        <span class="fila-prenda__foto">${urls.get(p.id) ? `<img src="${urls.get(p.id)}" alt="" loading="lazy">` : icono('photo_camera')}</span>
                        <span class="fila-prenda__textos"><span class="fila-prenda__nombre">${esc(tituloPrenda(p))}</span><span class="fila-prenda__meta">${esc([p.talle && 'Talle ' + p.talle, CATEGORIAS[p.categoria]].filter(Boolean).join(' · '))}</span></span>
                        <span class="fila-prenda__precio">${esc(formatearPrecio(p.precio))}</span>
                        <span class="fila-prenda__estado">${etiquetaEstado(p.estado)}</span>
                        <span class="fila-prenda__consultas">${personas.length ? `<span class="pila" aria-label="${personas.length} ${personas.length === 1 ? 'persona consultó' : 'personas consultaron'}">${personas.slice(0, 3).map((c) => avatar(c, 'chico')).join('')}</span>` : ''}</span>
                      </a></li>`;
                    })
                    .join('')}
                </ul>
              </section>
            </div>`
          : estadoVacio({ icono: 'checkroom', titulo: 'Todavía no hay prendas en el inventario', texto: 'Las prendas aparecen acá cuando las cargás en la tanda y quedan listas.' })
      }
    </div>
  </div>`;

  const grilla = main.querySelector('#grilla-inventario');
  const conteo = main.querySelector('#conteo-inventario');
  const recortar = grilla ? verMas(grilla, { paso: 10, nombre: 'prendas' }) : null;
  const aplicar = () => {
    if (!grilla) return;
    let visibles = 0;
    for (const li of grilla.children) {
      const p = prendas.find((x) => x.id === li.dataset.id);
      const ver = FILTROS[estadoFiltro.estado](p) && coincide(p, estadoFiltro.texto);
      li.hidden = !ver;
      if (ver) visibles++;
    }
    conteo.textContent = visibles === prendas.length ? `${visibles} ${visibles === 1 ? 'prenda' : 'prendas'}` : `${visibles} de ${prendas.length} prendas`;
    recortar(true);
  };
  aplicar();
  const raiz = main.firstElementChild;
  raiz.addEventListener('input', (e) => {
    if (e.target.id === 'buscar-prenda') {
      estadoFiltro.texto = e.target.value.trim();
      aplicar();
    }
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.name === 'filtro-estado') {
      estadoFiltro.estado = e.target.value;
      aplicar();
    }
  });
  raiz.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
  });
  return liberar;
}

async function detalle(p, url, consultas, contactos) {
  const filas = [
    ['Categoría', CATEGORIAS[p.categoria]],
    ['Talle', p.talle],
    ['Precio', formatearPrecio(p.precio)],
    ['Condición', p.condicion === 'nueva' ? 'Nueva' : 'Usada'],
    ['Destacados', (p.destacados ?? []).filter(Boolean).join(', ')],
    ['Cargada el', p.creadaEl && formatearFecha(p.creadaEl)],
  ].filter(([, v]) => v);
  const fotos = await porIndice('fotos', 'prendaId', p.id);
  return `${encabezado({ titulo: tituloPrenda(p), subtitulo: 'Inventario', volver: '#/inventario', acciones: barraMeConsultaron() })}
    <div class="pagina">
      <div class="rejilla rejilla--detalle">
        <div class="detalle-foto">${url ? `<img src="${url}" alt="${esc(tituloPrenda(p))}">` : icono('photo_camera')}</div>
        <section class="panel" aria-labelledby="tit-datos">
          <div class="panel__cab"><h2 class="panel__titulo" id="tit-datos">Datos</h2>${etiquetaEstado(p.estado)}</div>
          <dl class="datos">${filas.map(([k, v]) => `<div class="datos__fila"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <p class="nota">${icono('photo_camera')}<span>${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}</span></p>
          <h2 class="titulo-seccion">Consultas</h2>
          ${
            consultas.length
              ? `<ul class="feed" role="list" data-ver-mas="5" data-nombre="consultas">${consultas
                  .map((q) => {
                    const c = contactos.get(q.contactoId);
                    return c ? `<li class="evento"><div class="evento__cab">${avatar(c)}<span class="evento__quien">${esc(c.nombre || '@' + c.instagram)}</span><span class="etiqueta ficha--${q.estado === 'reservo' ? 'reservada' : 'consultas'}">${q.estado === 'reservo' ? 'Reservó' : 'Consultó'}</span></div></li>` : '';
                  })
                  .join('')}</ul>`
              : '<p>Todavía nadie consultó por esta prenda.</p>'
          }
        </section>
      </div>
    </div>`;
}

const noEncontrada = () =>
  `${encabezado({ titulo: 'Prenda no encontrada', volver: '#/inventario' })}
  <div class="pagina">${estadoVacio({ icono: 'error', titulo: 'No encontramos esta prenda', texto: 'Puede que se haya borrado. Volvé al inventario para ver las demás.' })}</div>`;

export { FAMILIA };
