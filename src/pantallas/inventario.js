// Inventario: grilla de prendas con filtro de estado y buscador; detalle al lado en expanded.
// Los filtros completos (categoría, talle, orden) y las acciones de venta llegan en la etapa 5.

import { esc, grupoConectado, estadoVacio, etiquetaEstado, campo } from '../ui/componentes.js';
import { encabezado, barraMeConsultaron, abrirMeConsultaron } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { todos, porIndice } from '../db.js';
import { formatearPrecio, formatearFecha } from '../ajustes.js';
import { miniaturas, tituloPrenda, CATEGORIAS } from '../prendas.js';

const FILTROS = {
  todas: () => true,
  disponibles: (p) => p.estado === 'publicada' || p.estado === 'lista',
  reservadas: (p) => p.estado === 'reservada',
  vendidas: (p) => p.estado === 'vendida',
};
const estadoFiltro = { estado: 'todas', texto: '' };

const coincide = (p, texto) => {
  if (!texto) return true;
  const t = texto.toLocaleLowerCase('es');
  return [p.nombre, p.marca, p.talle, CATEGORIAS[p.categoria]].some((v) => String(v ?? '').toLocaleLowerCase('es').includes(t));
};

export async function pantallaInventario(main, id) {
  const prendas = (await todos('prendas')).filter((p) => p.estado !== 'borrador');
  prendas.sort((a, b) => String(b.creadaEl).localeCompare(String(a.creadaEl)));
  const { urls, liberar } = await miniaturas(prendas);
  const seleccionada = id ? prendas.find((p) => p.id === id) : null;
  const consultas = seleccionada ? await porIndice('consultas', 'prendaId', seleccionada.id) : [];

  main.innerHTML = `<div class="lista-detalle${id ? ' lista-detalle--con-detalle' : ''}">
      <section class="lista-detalle__lista" aria-labelledby="titulo-inventario">
        ${encabezado({ titulo: 'Inventario', id: 'titulo-inventario', acciones: barraMeConsultaron() })}
        <div class="pagina">
          ${
            prendas.length
              ? `<div class="filtros">
                  ${campo({ id: 'buscar-prenda', etiqueta: 'Buscar por nombre, marca o talle', tipo: 'search', valor: estadoFiltro.texto, autocomplete: 'off' })}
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
                </div>
                <p class="conteo" id="conteo-inventario" role="status"></p>
                <ul class="grilla" role="list" id="grilla-inventario">
                  ${prendas
                    .map(
                      (p) => `<li class="tarjeta-prenda" data-id="${esc(p.id)}">
                        <a class="tarjeta-prenda__enlace" href="#/inventario/${esc(p.id)}"${p.id === id ? ' aria-current="true"' : ''}>
                          <div class="tarjeta-prenda__foto">${urls.get(p.id) ? `<img src="${urls.get(p.id)}" alt="" loading="lazy">` : icono('photo_camera')}</div>
                          <div class="tarjeta-prenda__textos">
                            <h2 class="tarjeta-prenda__titulo">${esc(tituloPrenda(p))}</h2>
                            <p class="tarjeta-prenda__detalle">${[p.talle && 'Talle ' + esc(p.talle), esc(formatearPrecio(p.precio))].filter(Boolean).join(' · ')}</p>
                            ${etiquetaEstado(p.estado)}
                          </div>
                        </a>
                      </li>`,
                    )
                    .join('')}
                </ul>`
              : estadoVacio({
                  icono: 'inventory_2',
                  titulo: 'Todavía no hay prendas en el inventario',
                  texto: 'Las prendas aparecen acá cuando las cargás en la tanda y quedan listas.',
                })
          }
        </div>
      </section>
      <section class="lista-detalle__detalle" aria-label="Detalle de la prenda">
        ${seleccionada ? detalle(seleccionada, urls.get(seleccionada.id), consultas) : id ? noEncontrada() : sinSeleccion(prendas.length)}
      </section>
    </div>`;

  const grilla = main.querySelector('#grilla-inventario');
  const conteo = main.querySelector('#conteo-inventario');
  const aplicar = () => {
    if (!grilla) return;
    let visibles = 0;
    for (const li of grilla.children) {
      const p = prendas.find((x) => x.id === li.dataset.id);
      const ver = FILTROS[estadoFiltro.estado](p) && coincide(p, estadoFiltro.texto);
      li.hidden = !ver;
      if (ver) visibles++;
    }
    conteo.textContent = visibles === prendas.length ? `${visibles} prendas` : `${visibles} de ${prendas.length} prendas`;
  };
  aplicar();

  // Los oyentes van en el contenedor de la pantalla (que se reemplaza al navegar), no en <main>.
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

function detalle(p, url, consultas) {
  const filas = [
    ['Categoría', CATEGORIAS[p.categoria]],
    ['Talle', p.talle],
    ['Precio', formatearPrecio(p.precio)],
    ['Condición', p.condicion === 'nueva' ? 'Nueva' : 'Usada'],
    ['Destacados', (p.destacados ?? []).filter(Boolean).join(', ')],
    ['Cargada el', p.creadaEl && formatearFecha(p.creadaEl)],
  ].filter(([, v]) => v);
  return `${encabezado({ titulo: tituloPrenda(p), volver: '#/inventario', soloAngosto: true, nivel: 2, foco: true })}
    <div class="pagina">
      <div class="detalle-foto">${url ? `<img src="${url}" alt="${esc(tituloPrenda(p))}">` : icono('photo_camera')}</div>
      ${etiquetaEstado(p.estado)}
      <dl class="datos">${filas.map(([k, v]) => `<div class="datos__fila"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <h2 class="titulo-seccion">Consultas</h2>
      <p>${consultas.length ? `${consultas.length} ${consultas.length === 1 ? 'consulta registrada' : 'consultas registradas'}.` : 'Todavía nadie consultó por esta prenda.'}</p>
    </div>`;
}

const sinSeleccion = (hay) =>
  `<div class="pagina pagina--centro">${estadoVacio({
    icono: 'checkroom',
    titulo: hay ? 'Elegí una prenda' : 'Sin prendas para mostrar',
    texto: hay ? 'Tocá una prenda de la lista para ver sus datos y sus consultas.' : '',
  })}</div>`;

const noEncontrada = () =>
  `${encabezado({ titulo: 'Prenda no encontrada', volver: '#/inventario', soloAngosto: true, nivel: 2, foco: true })}
  <div class="pagina">${estadoVacio({ icono: 'error', titulo: 'No encontramos esta prenda', texto: 'Puede que se haya borrado. Volvé al inventario para ver las demás.' })}</div>`;
