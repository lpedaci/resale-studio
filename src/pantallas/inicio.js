// Inicio: un vistazo al negocio. Métricas del mes con tendencia, avance de la tanda, ventas por semana,
// embudo de consulta a venta, actividad reciente, prenda más consultada y avisos de coincidencia.

import { boton, filaAcciones, esc } from '../ui/componentes.js';
import { encabezado, abrirMeConsultaron } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { avatar } from '../ui/contexto.js';
import { formatearPrecio } from '../ajustes.js';
import { resumenNegocio } from '../resumen.js';
import { tandaEnCurso, prendasDeTanda, conDatosDeFotos, faltantes, miniaturas, nombreTanda, tituloPrenda } from '../prendas.js';

const saludo = () => {
  const h = new Date().getHours();
  return h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
};

/** Diferencia con el mes anterior, como texto corto ("↗ 18%", "↘ 2"). Null si no hay con qué comparar. */
function tendencia(actual, anterior, { porcentaje = true, menosEsMejor = false } = {}) {
  if (!anterior) return null;
  const dif = actual - anterior;
  if (!dif) return { texto: 'igual que el mes pasado', bien: true };
  const sube = dif > 0;
  const valor = porcentaje ? `${Math.round((Math.abs(dif) / anterior) * 100)}%` : Math.abs(dif);
  return { texto: `${sube ? '↗' : '↘'} ${valor}`, bien: menosEsMejor ? !sube : sube, sr: `${sube ? 'sube' : 'baja'} ${valor} frente al mes pasado` };
}

const metrica = ({ icono: ic, familia, valor, texto, tend }) => `<li class="metrica-k">
  <span class="ficha ficha--${familia}">${icono(ic)}</span>
  <span class="metrica-k__valor">${esc(valor)}</span>
  <span class="metrica-k__texto">${esc(texto)}${
    tend ? ` <span class="tendencia${tend.bien ? '' : ' tendencia--mal'}">${esc(tend.texto)}${tend.sr ? `<span class="sr">, ${esc(tend.sr)}</span>` : ''}</span>` : ''
  }</span>
</li>`;

/** Medidor punteado (arco de 225°) con el avance de la tanda. */
export function medidor(pct, texto) {
  const r = 52, cx = 70, cy = 70;
  const ang = (t) => -Math.PI * 1.125 + t * Math.PI * 1.25;
  const p = (t) => [cx + r * Math.cos(ang(t)), cy + r * Math.sin(ang(t))].map((v) => v.toFixed(1));
  const [x0, y0] = p(0), [x1, y1] = p(1), [xp, yp] = p(Math.max(0.001, pct));
  return `<svg class="medidor" viewBox="0 0 140 118" role="img" aria-label="${esc(texto)}">
    <g fill="none" stroke-linecap="round" stroke-width="8" stroke-dasharray="1 10">
      <path d="M${x0} ${y0} A${r} ${r} 0 1 1 ${x1} ${y1}" stroke="var(--md-sys-color-outline-variant)"/>
      ${pct > 0 ? `<path d="M${x0} ${y0} A${r} ${r} 0 ${pct > 0.8 ? 1 : 0} 1 ${xp} ${yp}" stroke="var(--md-sys-color-grafico)"/>` : ''}
    </g>
    ${pct > 0 ? `<circle cx="${xp}" cy="${yp}" r="6" fill="var(--md-sys-color-tarjeta)" stroke="var(--md-sys-color-grafico-punto)" stroke-width="3"/>` : ''}
    <text x="70" y="76" text-anchor="middle" class="medidor__valor">${Math.round(pct * 100)}%</text>
  </svg>`;
}

/**
 * Área con las ventas de las últimas 8 semanas. El SVG se estira al alto y al ancho de la tarjeta
 * (sin espacio vacío en ninguna vista); el punto de la semana actual y los rótulos son HTML para no deformarse.
 */
function graficoVentas(semanas) {
  const max = Math.max(...semanas.map((s) => s.total));
  if (!max) return `<p class="vacio-chico">${icono('monitoring')}<span>Cuando registres ventas, acá vas a ver cómo van semana a semana.</span></p>`;
  const x = (i) => (i / 7) * 100;
  const y = (v) => 96 - (v / max) * 88;
  const pts = semanas.map((s, i) => `${x(i).toFixed(2)} ${y(s.total).toFixed(2)}`);
  const ult = semanas[7];
  const suma = semanas.reduce((a, s) => a + s.total, 0);
  const mejor = semanas.reduce((m, s) => (s.total > m.total ? s : m));
  const fecha = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
  const descripcion = `Ventas de las últimas 8 semanas. Esta semana: ${formatearPrecio(ult.total) || '$0'}. Total: ${formatearPrecio(suma)}. Mejor semana: la del ${fecha(mejor.desde)}, ${formatearPrecio(mejor.total)}.`;
  return `<div class="grafico-flex">
      <div class="grafico-flex__area" role="img" aria-label="${esc(descripcion)}">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <g class="grafico-flex__guias"><line x1="0" y1="8" x2="100" y2="8"/><line x1="0" y1="52" x2="100" y2="52"/><line x1="0" y1="96" x2="100" y2="96"/></g>
          <path d="M${pts.join(' L')} L100 100 L0 100Z" fill="var(--md-sys-color-grafico-area)"/>
          <path d="M${pts.join(' L')}" class="grafico-flex__linea"/>
        </svg>
        <span class="grafico-flex__punto" style="left:100%;top:${y(ult.total).toFixed(2)}%"></span>
        <span class="grafico-flex__max" aria-hidden="true">${esc(formatearPrecio(max))}</span>
      </div>
      <ol class="grafico-flex__ejes" aria-hidden="true">${semanas.map((s, i) => `<li${i % 2 ? ' class="grafico-flex__eje-par"' : ''}>${i === 7 ? 'Esta' : fecha(s.desde)}</li>`).join('')}</ol>
    </div>
    <dl class="datos-mini">
      <div><dt>Total 8 semanas</dt><dd>${esc(formatearPrecio(suma))}</dd></div>
      <div><dt>Promedio semanal</dt><dd>${esc(formatearPrecio(Math.round(suma / 8)))}</dd></div>
      <div><dt>Mejor semana</dt><dd>${esc(fecha(mejor.desde))}</dd></div>
    </dl>`;
}

/** Embudo de consulta a venta: barras proporcionales con el porcentaje de paso entre etapas. */
function embudo({ consultas, reservas, ventas }) {
  const base = Math.max(consultas, reservas, ventas, 1);
  const fila = (ic, texto, n, familia) => `<li class="emb-fila"><span class="emb-et">${icono(ic)}${esc(texto)}</span>
    <span class="emb-barra"><span class="emb-relleno emb-relleno--${familia}" style="width:${Math.round((n / base) * 100)}%"></span></span><b>${n}</b></li>`;
  const paso = (a, b, texto) => (a ? `<li class="emb-paso" aria-hidden="true">${icono('arrow_downward')}${Math.round((b / a) * 100)}% ${texto}</li>` : '');
  return `<ul class="embudo" role="list" aria-label="Este mes: ${consultas} consultas, ${reservas} llegaron a reservar y ${ventas} terminaron en compra">
    ${fila('forum', 'Consultas', consultas, 'consultas')}${paso(consultas, reservas, 'reservó')}
    ${fila('hourglass_top', 'Reservas', reservas, 'reservada')}${paso(reservas, ventas, 'compró')}
    ${fila('shopping_bag', 'Compraron', ventas, 'vendida')}
  </ul>`;
}

/** Tarjeta de conversión: tasa, embudo, por canal, ticket, tiempo hasta la venta y consultas para retomar. */
function tarjetaConversion(e, c) {
  const cab = `<div class="panel__cab"><div><h2 class="panel__titulo" id="tit-embudo">De consulta a venta</h2><p class="panel__sub">Conversión de este mes</p></div></div>`;
  if (!e.consultas)
    return `<section class="panel panel--conversion" aria-labelledby="tit-embudo">${cab}<p class="vacio-chico">${icono('forum')}<span>Registrá las consultas con "Me consultaron" para ver cuántas terminan en venta, por qué canal y en cuánto tiempo.</span></p></section>`;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const tend =
    c.tasa != null && c.tasaAnt != null && c.tasa !== c.tasaAnt
      ? ` <span class="tendencia${c.tasa > c.tasaAnt ? '' : ' tendencia--mal'}">${c.tasa > c.tasaAnt ? '↗' : '↘'} ${Math.abs(Math.round((c.tasa - c.tasaAnt) * 100))} pts<span class="sr"> frente al mes pasado</span></span>`
      : '';
  const tasa = c.tasa != null ? `<p class="conv-tasa"><span class="conv-tasa__valor">${pct(c.tasa)}</span><span class="conv-tasa__texto">de las consultas terminó en compra${tend}</span></p>` : '';
  const nombreCanal = { instagram: ['Instagram', 'chat'], whatsapp: ['WhatsApp', 'call'] };
  const canales = c.porCanal.filter((k) => k.consultas);
  const bloqueCanales = canales.length
    ? `<div><h3 class="conv-bloque__titulo">Por canal</h3><ul class="conv-canales" role="list">${canales
        .map(
          (k) =>
            `<li><span class="pastilla">${icono(nombreCanal[k.canal][1])}${nombreCanal[k.canal][0]}</span><span>${k.consultas} ${k.consultas === 1 ? 'consulta' : 'consultas'} · <b>${k.compras} ${k.compras === 1 ? 'compra' : 'compras'}</b> (${pct(k.compras / k.consultas)})</span></li>`,
        )
        .join('')}</ul></div>`
    : '';
  const datos = [
    ['Ticket promedio', c.ticket != null ? formatearPrecio(c.ticket) : '—'],
    ['Consulta a venta', c.diasAVenta != null ? `${String(c.diasAVenta).replace('.', ',')} ${c.diasAVenta === 1 ? 'día' : 'días'}` : '—'],
    ['No siguieron', String(c.noSiguieron)],
  ];
  const retomar = c.sinAvanzar
    ? `<a class="conv-retomar" href="#/contactos">${icono('notifications_active')}<span>${c.sinAvanzar === 1 ? '1 consulta lleva' : `${c.sinAvanzar} consultas llevan`} más de 3 días sin avanzar. Escribiles de nuevo.</span>${icono('chevron_right')}</a>`
    : '';
  return `<section class="panel panel--conversion" aria-labelledby="tit-embudo">
    ${cab}
    <div class="conv-cuerpo">
      <div class="conv-col">${tasa}${embudo(e)}</div>
      <div class="conv-col">
        <dl class="datos-mini">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${bloqueCanales}
        ${retomar}
      </div>
    </div>
  </section>`;
}

const hace = (fecha) => {
  const min = Math.round((Date.now() - new Date(fecha).getTime()) / 60000);
  if (min < 60) return `Hace ${Math.max(1, min)} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `Hace ${h} h`;
  const d = Math.round(h / 24);
  return `Hace ${d} ${d === 1 ? 'día' : 'días'}`;
};

function actividad(lista) {
  if (!lista.length) return `<p class="vacio-chico">${icono('history')}<span>Acá vas a ver las últimas consultas, reservas y ventas.</span></p>`;
  const tipos = { consulta: ['Consulta', 'consultas'], reserva: ['Reserva', 'reservada'], venta: ['Venta', 'vendida'] };
  const frase = (a) =>
    a.tipo === 'venta' ? `Compró <b>${esc(tituloPrenda(a.prenda))}</b> (${esc(formatearPrecio(a.precio))}${a.pagado ? ', pagado' : ''}).`
    : a.tipo === 'reserva' ? `Reservó <b>${esc(tituloPrenda(a.prenda))}</b>.`
    : `Consultó por <b>${esc(tituloPrenda(a.prenda))}</b>.`;
  return `<ul class="feed" role="list">${lista
    .map(
      (a) => `<li class="evento">
        <div class="evento__cab">${avatar(a.contacto)}<span class="evento__quien">${esc(a.contacto.nombre || '@' + a.contacto.instagram)}</span>
          <span class="etiqueta ficha--${tipos[a.tipo][1]}">${tipos[a.tipo][0]}</span></div>
        <p class="evento__texto">${frase(a)}</p>
        <div class="evento__meta">${a.canal ? `<span class="pastilla">${icono(a.canal === 'whatsapp' ? 'call' : 'chat')}${a.canal === 'whatsapp' ? 'WhatsApp' : 'Instagram'}</span>` : ''}<span class="pastilla">${esc(hace(a.fecha))}</span></div>
      </li>`,
    )
    .join('')}</ul>`;
}

export async function pantallaInicio(main) {
  const r = await resumenNegocio();
  const tanda = await tandaEnCurso();
  const prendas = tanda ? await conDatosDeFotos(await prendasDeTanda(tanda)) : [];
  const listas = prendas.filter((p) => !faltantes(p).length).length;
  const pendientes = prendas.length - listas;
  const destacada = r.masConsultada?.prenda;
  const { urls, liberar } = await miniaturas([...prendas.slice(0, 3), ...(destacada ? [destacada] : [])]);

  const acciones = filaAcciones(
    [
      boton({ texto: 'Me consultaron', icono: 'add_comment', variante: 'delineado', tam: 'm', accion: 'me-consultaron' }),
      boton({ texto: 'Cargar prenda', icono: 'add_a_photo', variante: 'relleno', tam: 'm', href: '#/cargar' }),
    ],
    { fija: true, etiqueta: 'Acciones de inicio' },
  );

  const tarjetaTanda = `<section class="panel panel--tanda" aria-labelledby="tit-tanda">
    ${medidor(prendas.length ? listas / prendas.length : 0, prendas.length ? `${listas} de ${prendas.length} prendas listas` : 'Tanda sin prendas')}
    <div class="panel-tanda__textos">
      <h2 class="panel__titulo" id="tit-tanda">${esc(tanda ? nombreTanda(tanda) : 'Tanda de esta semana')}</h2>
      <p class="panel__sub">${prendas.length ? `${listas} de ${prendas.length} listas${pendientes ? `, ${pendientes} con datos pendientes` : ''}` : 'Empezá con una foto: el resto lo completás después.'}</p>
      ${prendas.length ? `<div class="fotos-apiladas" aria-hidden="true">${prendas.slice(0, 3).map((p) => (urls.get(p.id) ? `<img src="${urls.get(p.id)}" alt="">` : '')).join('')}</div>` : ''}
      ${filaAcciones([pendientes ? boton({ texto: 'Completar pendientes', icono: 'edit', variante: 'oscuro', href: '#/pendientes' }) : boton({ texto: 'Ver la tanda', icono: 'stacks', variante: 'oscuro', href: '#/tanda' })], { etiqueta: 'Tanda' })}
    </div>
  </section>`;

  const metricas = [
    { icono: 'payments', familia: 'vendida', valor: formatearPrecio(r.ventasMes) || '$0', texto: 'Ventas del mes', tend: tendencia(r.ventasMes, r.ventasAnt) },
    { icono: 'shopping_bag', familia: 'disponible', valor: String(r.vendidasMes), texto: 'Prendas vendidas', tend: tendencia(r.vendidasMes, r.vendidasAnt, { porcentaje: false }) },
    { icono: 'forum', familia: 'consultas', valor: String(r.consultasMes), texto: 'Consultas', tend: tendencia(r.consultasMes, r.consultasAnt, { porcentaje: false }) },
    { icono: 'schedule', familia: 'atencion', valor: r.minutosPorPrenda != null ? `${String(r.minutosPorPrenda).replace('.', ',')} min` : '—', texto: 'Por prenda cargada' },
  ];

  main.innerHTML = `<div class="pantalla">
    ${encabezado({ titulo: saludo(), subtitulo: 'Así viene tu mes.', acciones })}
    <div class="pagina">
      <ul class="metricas-k" role="list">${metricas.map(metrica).join('')}</ul>
      <div class="rejilla rejilla--2 rejilla--parejas">
        ${tarjetaTanda}
        <section class="panel panel--ventas" aria-labelledby="tit-ventas"><div class="panel__cab"><div><h2 class="panel__titulo" id="tit-ventas">Ventas por semana</h2><p class="panel__sub">Últimas 8 semanas</p></div><b class="panel__dato">${esc(formatearPrecio(r.semanas[7].total) || '$0')}<span class="panel__dato-sub">esta semana</span></b></div>${graficoVentas(r.semanas)}</section>
      </div>
      ${tarjetaConversion(r.embudo, r.conversion)}
      <div class="rejilla rejilla--2">
        <section class="panel" aria-labelledby="tit-actividad"><div class="panel__cab"><div><h2 class="panel__titulo" id="tit-actividad">Actividad reciente</h2><p class="panel__sub">Consultas, reservas y ventas</p></div><a class="ver-todo" href="#/contactos">Ver contactos ${icono('chevron_right')}</a></div>${actividad(r.actividad)}</section>
        <div class="columna">
          ${
            destacada
              ? `<section class="panel panel--oscuro" aria-labelledby="tit-destacada">
                  <div class="panel__cab"><h2 class="panel__sub panel__sub--oscuro" id="tit-destacada">Prenda más consultada</h2>${icono('local_fire_department', { clase: 'icono--pop' })}</div>
                  <a class="destacada" href="#/inventario/${esc(destacada.id)}">${urls.get(destacada.id) ? `<img src="${urls.get(destacada.id)}" alt="">` : ''}<span><span class="destacada__nombre">${esc(tituloPrenda(destacada))}</span><span class="destacada__meta">${esc(['Talle ' + destacada.talle, formatearPrecio(destacada.precio)].filter(Boolean).join(' · '))}</span></span></a>
                  <p class="destacada__dato">${r.masConsultada.consultas} ${r.masConsultada.consultas === 1 ? 'consulta' : 'consultas'}</p>
                </section>`
              : ''
          }
          ${
            r.coincidencias.length
              ? `<section class="aviso-coincidencia" aria-labelledby="tit-coinc"><span class="ficha ficha--atencion">${icono('notifications_active')}</span><div>
                  <h2 class="aviso-coincidencia__titulo" id="tit-coinc">${r.coincidencias.length === 1 ? '1 persona busca' : `${r.coincidencias.length} personas buscan`} algo que tenés</h2>
                  <p>${r.coincidencias.slice(0, 2).map((c) => `${esc(c.contacto.nombre || '@' + c.contacto.instagram)}: ${esc(tituloPrenda(c.prenda))}`).join(' · ')}</p></div></section>`
              : ''
          }
        </div>
      </div>
    </div>
  </div>`;

  main.firstElementChild.addEventListener('click', (e) => {
    if (e.target.closest('[data-accion="me-consultaron"]')) abrirMeConsultaron();
  });
  return liberar;
}
