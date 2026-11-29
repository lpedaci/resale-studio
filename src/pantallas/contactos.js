// Contactos: lista con búsqueda y ficha. Crear, editar y escribirles llega en la etapa 5.

import { esc, estadoVacio, campo, itemLista } from '../ui/componentes.js';
import { encabezado, barraMeConsultaron, abrirMeConsultaron } from '../ui/pagina.js';
import { todos, porIndice } from '../db.js';
import { CATEGORIAS } from '../prendas.js';

let textoBusqueda = '';

const resumenBusca = (c) =>
  (c.busca ?? []).map((b) => [CATEGORIAS[b.categoria], b.talle && `talle ${b.talle}`, b.tipo].filter(Boolean).join(', ')).join(' · ');

export async function pantallaContactos(main, id) {
  const contactos = await todos('contactos');
  contactos.sort((a, b) => (a.nombre || a.instagram || '').localeCompare(b.nombre || b.instagram || '', 'es'));
  const sel = id ? contactos.find((c) => c.id === id) : null;
  const consultas = sel ? await porIndice('consultas', 'contactoId', sel.id) : [];
  const ventas = sel ? await porIndice('ventas', 'contactoId', sel.id) : [];

  main.innerHTML = `<div class="lista-detalle${id ? ' lista-detalle--con-detalle' : ''}">
    <section class="lista-detalle__lista" aria-labelledby="titulo-contactos">
      ${encabezado({ titulo: 'Contactos', id: 'titulo-contactos', acciones: barraMeConsultaron() })}
      <div class="pagina">
        ${
          contactos.length
            ? `${campo({ id: 'buscar-contacto', etiqueta: 'Buscar por nombre o usuario', tipo: 'search', valor: textoBusqueda, autocomplete: 'off' })}
               <p class="conteo" id="conteo-contactos" role="status"></p>
               <ul class="lista" role="list" id="lista-contactos">
                 ${contactos
                   .map((c) =>
                     itemLista({
                       icono: 'person_search',
                       titulo: c.nombre || '@' + c.instagram,
                       detalle: [c.instagram && '@' + c.instagram, resumenBusca(c) && 'Busca: ' + resumenBusca(c)].filter(Boolean).join(' · '),
                       href: `#/contactos/${c.id}`,
                       actual: c.id === id,
                     }).replace('<li>', `<li data-id="${esc(c.id)}">`),
                   )
                   .join('')}
               </ul>`
            : estadoVacio({
                icono: 'group',
                titulo: 'Todavía no tenés contactos',
                texto: 'Se crean solos cuando registrás una consulta con "Me consultaron".',
              })
        }
      </div>
    </section>
    <section class="lista-detalle__detalle" aria-label="Ficha del contacto">
      ${sel ? ficha(sel, consultas, ventas) : id ? noEncontrado() : sinSeleccion(contactos.length)}
    </section>
  </div>`;

  const lista = main.querySelector('#lista-contactos');
  const conteo = main.querySelector('#conteo-contactos');
  const aplicar = () => {
    if (!lista) return;
    const t = textoBusqueda.toLocaleLowerCase('es');
    let n = 0;
    for (const li of lista.children) {
      const c = contactos.find((x) => x.id === li.dataset.id);
      const ver = !t || [c.nombre, c.instagram, c.whatsapp, c.zona].some((v) => String(v ?? '').toLocaleLowerCase('es').includes(t));
      li.hidden = !ver;
      if (ver) n++;
    }
    conteo.textContent = n === contactos.length ? `${n} contactos` : `${n} de ${contactos.length} contactos`;
  };
  aplicar();

  const raiz = main.firstElementChild;
  raiz.addEventListener('input', (e) => {
    if (e.target.id === 'buscar-contacto') {
      textoBusqueda = e.target.value.trim();
      aplicar();
    }
  });
  raiz.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
  });
}

function ficha(c, consultas, ventas) {
  const filas = [
    ['Instagram', c.instagram && '@' + c.instagram],
    ['WhatsApp', c.whatsapp],
    ['Zona', c.zona],
    ['Busca', resumenBusca(c)],
    ['Notas', c.notas],
  ].filter(([, v]) => v);
  return `${encabezado({ titulo: c.nombre || '@' + c.instagram, volver: '#/contactos', soloAngosto: true, nivel: 2, foco: true })}
    <div class="pagina">
      <dl class="datos">${filas.map(([k, v]) => `<div class="datos__fila"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <h2 class="titulo-seccion">Historial</h2>
      <p>${consultas.length} ${consultas.length === 1 ? 'consulta' : 'consultas'} y ${ventas.length} ${ventas.length === 1 ? 'compra' : 'compras'}.</p>
    </div>`;
}

const sinSeleccion = (hay) =>
  `<div class="pagina pagina--centro">${estadoVacio({
    icono: 'person_search',
    titulo: hay ? 'Elegí un contacto' : 'Sin contactos para mostrar',
    texto: hay ? 'Tocá un contacto para ver qué busca, sus consultas y sus compras.' : '',
  })}</div>`;

const noEncontrado = () =>
  `${encabezado({ titulo: 'Contacto no encontrado', volver: '#/contactos', soloAngosto: true, nivel: 2, foco: true })}
  <div class="pagina">${estadoVacio({ icono: 'error', titulo: 'No encontramos este contacto', texto: 'Puede que se haya borrado.' })}</div>`;

