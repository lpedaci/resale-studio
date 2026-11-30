// Panel de contexto (desde 900 px): al lado del riel, la lista de la sección en la que se está.
// Tanda e Inicio: las prendas de la tanda y atajos. Inventario: categorías. Contactos: las personas.
// Más: las secciones. En pantallas más chicas no se muestra (el contenido principal ya tiene lo mismo).

import { esc, verMas } from './componentes.js';
import { icono } from './iconos.js';
import { todos } from '../db.js';
import { formatearPrecio } from '../ajustes.js';
import { CATEGORIAS, tandaEnCurso, prendasDeTanda, conDatosDeFotos, faltantes, miniaturas, tituloPrenda } from '../prendas.js';
import { consultasAbiertas } from '../resumen.js';
import { SECCIONES_MAS } from '../secciones-mas.js';

let liberarAnterior = null;
const panel = () => document.getElementById('contexto');
const anchoEscritorio = () => matchMedia('(min-width: 900px)').matches;

const enlace = ({ href, icono: ic, texto, detalle, contador, actual, extra = '', clase = '' }) => `<li><a class="ctx-it${clase ? ' ' + clase : ''}" href="${esc(href)}"${actual ? ' aria-current="true"' : ''}>
  ${extra || (ic ? `<span class="ctx-it__icono">${icono(ic)}</span>` : '')}
  <span class="ctx-it__textos"><span class="ctx-it__titulo">${esc(texto)}</span>${detalle ? `<span class="ctx-it__detalle">${esc(detalle)}</span>` : ''}</span>
  ${contador != null ? `<span class="contador">${esc(contador)}</span>` : ''}
</a></li>`;

const seccion = (titulo, items, extra = '', verMasDe = '') =>
  `<section class="ctx-sec"><h3 class="ctx-sec__titulo">${esc(titulo)}${extra}</h3><ul class="ctx-lista" role="list"${verMasDe ? ` data-ver-mas="8" data-nombre="${esc(verMasDe)}"` : ''}>${items}</ul></section>`;

async function contextoTanda() {
  const tanda = await tandaEnCurso();
  const prendas = tanda ? await conDatosDeFotos(await prendasDeTanda(tanda)) : [];
  const { urls, liberar } = await miniaturas(prendas);
  const listas = prendas.filter((p) => !faltantes(p).length).length;
  const pendientes = prendas.length - listas;
  const items = prendas
    .map((p) => {
      const f = faltantes(p);
      const url = urls.get(p.id);
      return enlace({
        href: `#/cargar/${p.id}/${f[0] === 'foto' ? 'foto' : 'datos'}`,
        texto: tituloPrenda(p),
        detalle: p.precio ? formatearPrecio(p.precio) : f.length ? `Falta: ${f.join(', ')}` : '',
        extra: `<span class="ctx-it__foto">${url ? `<img src="${url}" alt="">` : icono('photo_camera')}</span>`,
        contador: null,
      }).replace('</a></li>', `${f.length ? `<span class="ctx-it__estado ctx-it__estado--atencion">${icono('warning')}<span class="sr">Le falta información</span></span>` : `<span class="ctx-it__estado ctx-it__estado--ok">${icono('check')}<span class="sr">Lista</span></span>`}</a></li>`);
    })
    .join('');
  const html = `<h2 class="ctx__titulo">${tanda ? 'Tanda en curso' : 'Tanda'}</h2>
    ${prendas.length ? seccion('Prendas de la tanda', items, `<span class="ctx-sec__meta">${listas} de ${prendas.length} listas</span>`, 'prendas') : `<p class="ctx__vacio">Todavía no hay prendas en la tanda.</p>`}
    ${seccion(
      'Atajos',
      enlace({ href: '#/cargar', icono: 'add_a_photo', texto: 'Cargar prenda' }) +
        (pendientes ? enlace({ href: '#/pendientes', icono: 'edit', texto: 'Completar pendientes', contador: pendientes, clase: 'ctx-it--atencion' }) : ''),
    )}`;
  return { html, liberar };
}

async function contextoInventario(params) {
  const prendas = (await todos('prendas')).filter((p) => p.estado !== 'borrador');
  const cat = params?.[1]?.cat ?? '';
  const n = (c) => prendas.filter((p) => !c || p.categoria === c).length;
  const hace30 = prendas.filter((p) => p.estado === 'publicada' && Date.now() - new Date(p.creadaEl).getTime() > 30 * 864e5).length;
  const iconos = { '': 'grid_view', mujer: 'woman', hombre: 'man', ninos: 'child_care' };
  const items = [['', 'Todas'], ...Object.entries(CATEGORIAS)]
    .map(([c, t]) => enlace({ href: c ? `#/inventario?cat=${c}` : '#/inventario', icono: iconos[c], texto: t, contador: n(c), actual: cat === c }))
    .join('');
  return {
    html: `<h2 class="ctx__titulo">Inventario</h2>${seccion('Categorías', items)}
      ${seccion('Para revisar', enlace({ href: '#/inventario?revisar=1', icono: 'history', texto: 'Disponibles hace más de 30 días', contador: hace30, clase: 'ctx-it--atencion' }))}`,
  };
}

async function contextoContactos(params) {
  const contactos = await todos('contactos');
  contactos.sort((a, b) => (a.nombre || a.instagram || '').localeCompare(b.nombre || b.instagram || '', 'es'));
  const consultas = await todos('consultas');
  const id = params?.[0];
  const items = contactos
    .map((c, i) => {
      const abiertas = consultas.filter((q) => q.contactoId === c.id && (q.estado === 'consulto' || q.estado === 'reservo')).length;
      return enlace({
        href: `#/contactos/${c.id}`,
        texto: c.nombre || '@' + c.instagram,
        detalle: c.instagram ? '@' + c.instagram : c.whatsapp,
        extra: avatar(c),
        contador: abiertas || null,
        actual: id ? id === c.id : i === 0,
      });
    })
    .join('');
  return {
    html: `<h2 class="ctx__titulo">Contactos</h2>${contactos.length ? seccion('Personas', items, '', 'contactos') : `<p class="ctx__vacio">Los contactos se crean solos cuando registrás una consulta.</p>`}`,
  };
}

function contextoMas(params) {
  const id = params?.[0] ?? '';
  const items = SECCIONES_MAS.map((s) => enlace({ href: `#/mas/${s.id}`, extra: `<span class="ficha ficha--${s.familia}">${icono(s.icono)}</span>`, texto: s.titulo, actual: id === s.id })).join('');
  return { html: `<h2 class="ctx__titulo">Más</h2><ul class="ctx-lista" role="list">${items}</ul>` };
}

/** Iniciales con un color estable por persona (de las familias de color). */
export function avatar(c, tam = '') {
  const familias = ['consultas', 'disponible', 'reservada', 'vendida', 'info'];
  const base = String(c.nombre || c.instagram || '?');
  let h = 0;
  for (const ch of base) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const ini = base.replace('@', '').trim().slice(0, 2).toUpperCase();
  return `<span class="avatar ficha--${familias[h % familias.length]}${tam ? ' avatar--' + tam : ''}" aria-hidden="true">${esc(ini)}</span>`;
}

export async function dibujarContexto(destino, params) {
  // Contador de consultas abiertas en Contactos (riel y barra del celular).
  const n = await consultasAbiertas();
  const cont = document.getElementById('contador-consultas');
  if (cont) {
    cont.hidden = !n;
    cont.textContent = n;
    cont.setAttribute('aria-label', `${n} ${n === 1 ? 'consulta abierta' : 'consultas abiertas'}`);
  }
  const el = panel();
  if (!el) return;
  liberarAnterior?.();
  liberarAnterior = null;
  if (!anchoEscritorio()) {
    el.innerHTML = '';
    return;
  }
  const r =
    destino === 'inventario' ? await contextoInventario(params)
    : destino === 'contactos' ? await contextoContactos(params)
    : destino === 'mas' ? contextoMas(params)
    : await contextoTanda();
  el.innerHTML = r.html;
  for (const ul of el.querySelectorAll('[data-ver-mas]')) verMas(ul, { paso: +ul.dataset.verMas, nombre: ul.dataset.nombre });
  liberarAnterior = r.liberar ?? null;
}

// Si cambia el ancho (girar la tablet, achicar la ventana), se vuelve a dibujar la pantalla.
matchMedia('(min-width: 900px)').addEventListener('change', () => window.dispatchEvent(new HashChangeEvent('hashchange')));
