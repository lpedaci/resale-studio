// Contactos: lista (en el celular) o panel de contexto (desde 900 px) y ficha de la persona:
// qué busca, su historial y sus consultas, con el botón para escribirle (la app no envía nada sola).

import { esc, estadoVacio, campo, boton, filaAcciones, verMas } from '../ui/componentes.js';
import { encabezado, barraMeConsultaron, abrirMeConsultaron } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { avatar } from '../ui/contexto.js';
import { todos } from '../db.js';
import { formatearPrecio } from '../ajustes.js';
import { CATEGORIAS, miniaturas, tituloPrenda } from '../prendas.js';

let textoBusqueda = '';

const busca = (b) => [CATEGORIAS[b.categoria], b.talle && `talle ${b.talle}`, b.tipo].filter(Boolean).join(', ');
const nombre = (c) => c.nombre || '@' + c.instagram;

export async function pantallaContactos(main, id) {
  const contactos = await todos('contactos');
  contactos.sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'));
  const consultas = await todos('consultas');
  const ventas = await todos('ventas');
  const prendas = new Map((await todos('prendas')).map((p) => [p.id, p]));

  if (!contactos.length) {
    main.innerHTML = `<div class="pantalla">${encabezado({ titulo: 'Contactos', acciones: barraMeConsultaron() })}
      <div class="pagina">${estadoVacio({ icono: 'contacts', titulo: 'Todavía no tenés contactos', texto: 'Se crean solos cuando registrás una consulta con "Me consultaron".' })}</div></div>`;
    engancharMeConsultaron(main);
    return;
  }

  // Sin id: en el celular se ve la lista; desde 900 px, la ficha de la primera persona (la lista está en el panel).
  const sel = id ? contactos.find((c) => c.id === id) : contactos[0];
  const deSel = sel ? consultas.filter((q) => q.contactoId === sel.id) : [];
  const { urls, liberar } = await miniaturas(deSel.map((q) => prendas.get(q.prendaId)).filter(Boolean));

  const lista = `<section class="${id ? 'oculto' : 'solo-celular'}" aria-labelledby="tit-personas">
      <h2 class="sr" id="tit-personas">Personas</h2>
      ${campo({ id: 'buscar-contacto', etiqueta: 'Buscar por nombre o usuario', tipo: 'search', valor: textoBusqueda, autocomplete: 'off' })}
      <p class="conteo" id="conteo-contactos" role="status"></p>
      <ul class="lista" role="list" id="lista-contactos">
        ${contactos
          .map((c) => {
            const abiertas = consultas.filter((q) => q.contactoId === c.id && (q.estado === 'consulto' || q.estado === 'reservo')).length;
            return `<li data-id="${esc(c.id)}"><a class="item-lista" href="#/contactos/${esc(c.id)}">${avatar(c)}
              <span class="item-lista__textos"><span class="item-lista__titulo">${esc(nombre(c))}</span><span class="item-lista__detalle">${esc([c.instagram && '@' + c.instagram, (c.busca ?? []).length ? 'Busca: ' + (c.busca ?? []).map(busca).join(' · ') : ''].filter(Boolean).join(' · '))}</span></span>
              ${abiertas ? `<span class="contador">${abiertas}</span>` : ''}${icono('chevron_right', { clase: 'item-lista__chevron' })}</a></li>`;
          })
          .join('')}
      </ul>
    </section>`;

  main.innerHTML = `<div class="pantalla">
    ${id ? encabezado({ titulo: nombre(sel ?? {}), subtitulo: 'Contactos', volver: '#/contactos', acciones: barraMeConsultaron() }) : encabezado({ titulo: 'Contactos', acciones: barraMeConsultaron() })}
    <div class="pagina">
      ${lista}
      ${sel ? `<div class="${id ? '' : 'solo-escritorio'}">${ficha(sel, deSel, ventas.filter((v) => v.contactoId === sel.id), prendas, urls)}</div>` : estadoVacio({ icono: 'error', titulo: 'No encontramos este contacto', texto: 'Puede que se haya borrado.' })}
    </div>
  </div>`;

  const ul = main.querySelector('#lista-contactos');
  const conteo = main.querySelector('#conteo-contactos');
  const recortar = ul ? verMas(ul, { paso: 10, nombre: 'contactos' }) : null;
  for (const f of main.querySelectorAll('[data-ver-mas]')) verMas(f, { paso: +f.dataset.verMas, nombre: f.dataset.nombre });
  const aplicar = () => {
    if (!ul) return;
    const t = textoBusqueda.toLocaleLowerCase('es');
    let n = 0;
    for (const li of ul.children) {
      const c = contactos.find((x) => x.id === li.dataset.id);
      const ver = !t || [c.nombre, c.instagram, c.whatsapp, c.zona].some((v) => String(v ?? '').toLocaleLowerCase('es').includes(t));
      li.hidden = !ver;
      if (ver) n++;
    }
    conteo.textContent = n === contactos.length ? `${n} contactos` : `${n} de ${contactos.length} contactos`;
    recortar(true);
  };
  aplicar();
  main.firstElementChild.addEventListener('input', (e) => {
    if (e.target.id === 'buscar-contacto') {
      textoBusqueda = e.target.value.trim();
      aplicar();
    }
  });
  engancharMeConsultaron(main);
  return liberar;
}

function engancharMeConsultaron(main) {
  main.firstElementChild.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
  });
}

function ficha(c, consultas, ventas, prendas, urls) {
  const canal = c.whatsapp ? 'whatsapp' : c.instagram ? 'instagram' : null;
  const enlaceChat = c.whatsapp ? `https://wa.me/${encodeURIComponent(c.whatsapp)}` : c.instagram ? `https://ig.me/m/${encodeURIComponent(c.instagram)}` : null;
  const ultimo = ventas.length ? 'Compró' : consultas.some((q) => q.estado === 'reservo') ? 'Reservó' : consultas.length ? 'Consultó' : 'Sin consultas';
  const avance = ventas.length ? 100 : consultas.some((q) => q.estado === 'reservo') ? 66 : consultas.length ? 33 : 0;
  return `<div class="rejilla rejilla--2">
    <section class="panel perfil" aria-labelledby="tit-perfil">
      <div class="perfil__fondo" aria-hidden="true"></div>
      ${avatar(c, 'grande')}
      <h2 class="perfil__nombre" id="tit-perfil">${esc(nombre(c))}</h2>
      <p class="perfil__usuario">${esc([c.instagram && '@' + c.instagram, c.zona].filter(Boolean).join(' · '))}</p>
      ${(c.busca ?? []).length ? `<h3 class="perfil__sec">${icono('search')}Busca</h3><div class="etiquetas">${c.busca.map((b, i) => `<span class="etiqueta ficha--${['consultas', 'info', 'vendida'][i % 3]}">${esc(busca(b))}</span>`).join('')}</div>` : ''}
      <h3 class="perfil__sec">${icono('history')}Historial</h3>
      <div class="perfil__historial"><span>${consultas.length} ${consultas.length === 1 ? 'consulta' : 'consultas'} · ${ventas.length} ${ventas.length === 1 ? 'compra' : 'compras'}</span><b>${ultimo}</b></div>
      <div class="barra-avance" role="img" aria-label="Avance: ${ultimo}"><span style="width:${avance}%"></span></div>
      ${c.notas ? `<p class="perfil__notas">${esc(c.notas)}</p>` : ''}
      ${enlaceChat ? filaAcciones([boton({ texto: `Escribir por ${canal === 'whatsapp' ? 'WhatsApp' : 'Instagram'}`, icono: canal === 'whatsapp' ? 'call' : 'chat', variante: 'relleno', href: enlaceChat, target: '_blank', rel: 'noopener' })], { etiqueta: 'Escribirle' }) : ''}
    </section>
    <section class="panel" aria-labelledby="tit-consultas">
      <div class="panel__cab"><div><h2 class="panel__titulo" id="tit-consultas">Consultas</h2><p class="panel__sub">De ${esc(nombre(c))}</p></div></div>
      ${
        consultas.length
          ? `<ul class="feed" role="list" data-ver-mas="4" data-nombre="consultas">${consultas
              .map((q) => {
                const p = prendas.get(q.prendaId);
                if (!p) return '';
                const reservo = q.estado === 'reservo';
                return `<li class="evento">
                  <span class="etiqueta ficha--${reservo ? 'reservada' : 'consultas'}">${icono(reservo ? 'hourglass_top' : 'forum')}${reservo ? 'Reservó' : 'Consultó'}</span>
                  <a class="evento__prenda" href="#/inventario/${esc(p.id)}">${urls.get(p.id) ? `<img src="${urls.get(p.id)}" alt="">` : ''}<span><span class="evento__quien">${esc(tituloPrenda(p))}</span><span class="fila-prenda__meta">${esc([p.talle && 'T. ' + p.talle, formatearPrecio(p.precio)].filter(Boolean).join(' · '))}</span></span></a>
                </li>`;
              })
              .join('')}</ul>`
          : '<p>Todavía no registraste consultas de esta persona.</p>'
      }
    </section>
  </div>`;
}
