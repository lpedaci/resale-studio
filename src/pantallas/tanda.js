// Tanda de la semana: avance con medidor, filtro por estado y grilla de prendas con el estado sobre la foto.

import { boton, filaAcciones, estadoVacio, esc, grupoConectado } from '../ui/componentes.js';
import { encabezado } from '../ui/pagina.js';
import { icono } from '../ui/iconos.js';
import { formatearPrecio } from '../ajustes.js';
import { hayQueRecordarCopia } from '../copia.js';
import { medidor } from './inicio.js';
import { tandaEnCurso, prendasDeTanda, nombreTanda, faltantes, miniaturas, conDatosDeFotos, tituloPrenda } from '../prendas.js';

let filtro = 'todas';

export async function pantallaTanda(main) {
  const tanda = await tandaEnCurso();
  const prendas = tanda ? await conDatosDeFotos(await prendasDeTanda(tanda)) : [];
  const recordar = await hayQueRecordarCopia();
  const { urls, liberar } = await miniaturas(prendas);
  const listas = prendas.filter((p) => !faltantes(p).length).length;
  const pendientes = prendas.length - listas;

  const acciones = filaAcciones(
    [
      pendientes ? boton({ texto: 'Completar pendientes', icono: 'edit', variante: 'delineado', tam: 'm', href: '#/pendientes' }) : null,
      boton({ texto: 'Cargar prenda', icono: 'add_a_photo', variante: 'relleno', tam: 'm', href: '#/cargar' }),
    ],
    { fija: true, etiqueta: 'Acciones de la tanda' },
  );

  const aviso = recordar
    ? `<section class="aviso-coincidencia" aria-labelledby="aviso-copia"><span class="ficha ficha--atencion">${icono('file_save')}</span><div>
        <h2 class="aviso-coincidencia__titulo" id="aviso-copia">Hacé una copia de seguridad</h2>
        <p>Pasaron más de 30 días desde la última. Guardala fuera del celular para no perder fotos ni datos.</p>
        ${filaAcciones([boton({ texto: 'Hacer copia', variante: 'oscuro', href: '#/mas/copia' })])}</div></section>`
    : '';

  if (!prendas.length) {
    main.innerHTML = `<div class="pantalla">${encabezado({ titulo: 'Tanda', subtitulo: tanda ? nombreTanda(tanda) : 'Tanda de esta semana', acciones })}
      <div class="pagina">${aviso}${estadoVacio({
        icono: 'add_a_photo',
        titulo: 'Todavía no cargaste prendas esta semana',
        texto: 'Empezá con una foto. Con la foto principal alcanza: el resto lo completás después, cuando tengas un rato.',
      })}</div></div>`;
    return liberar;
  }

  const tarjeta = (p) => {
    const f = faltantes(p);
    const url = urls.get(p.id);
    const destino = `#/cargar/${p.id}/${f[0] === 'foto' ? 'foto' : 'datos'}`;
    return `<li class="tarjeta-prenda" data-estado="${f.length ? 'pendientes' : 'listas'}">
      <a class="tarjeta-prenda__enlace" href="${destino}">
        <div class="tarjeta-prenda__foto">${url ? `<img src="${url}" alt="" loading="lazy">` : icono('photo_camera')}
          ${f.length
            ? `<span class="etiqueta etiqueta--sobre ficha--atencion">${icono('warning', { relleno: true })}Falta ${esc(f[0])}</span>`
            : `<span class="etiqueta etiqueta--sobre ficha--disponible">${icono('check_circle', { relleno: true })}Lista</span>`}
        </div>
        <div class="tarjeta-prenda__textos">
          <h3 class="tarjeta-prenda__titulo">${esc(tituloPrenda(p))}</h3>
          <p class="tarjeta-prenda__detalle">${p.talle ? 'Talle ' + esc(p.talle) : 'Sin talle'}</p>
          <p class="tarjeta-prenda__precio">${esc(formatearPrecio(p.precio)) || 'Sin precio'}</p>
          ${f.length ? `<p class="falta">${icono('edit')}<span>Completar: ${esc(f.join(', '))}</span></p>` : ''}
        </div>
      </a>
    </li>`;
  };

  main.innerHTML = `<div class="pantalla">
    ${encabezado({ titulo: 'Tanda', subtitulo: nombreTanda(tanda), acciones })}
    <div class="pagina">
      ${aviso}
      <section class="panel panel--tanda" aria-labelledby="tit-avance">
        ${medidor(listas / prendas.length, `${listas} de ${prendas.length} prendas listas`)}
        <div class="panel-tanda__textos">
          <h2 class="panel__titulo" id="tit-avance">${listas} de ${prendas.length} prendas listas</h2>
          <p class="panel__sub">${pendientes ? `Completá ${pendientes === 1 ? 'la prenda que falta' : `las ${pendientes} que faltan`} para publicar el domingo.` : 'Todo listo para publicar.'}</p>
          ${grupoConectado({
            nombre: 'filtro-tanda',
            etiqueta: 'Mostrar',
            valor: filtro,
            opciones: [
              { valor: 'todas', texto: `Todas ${prendas.length}` },
              { valor: 'listas', texto: `Listas ${listas}` },
              { valor: 'pendientes', texto: `Pendientes ${pendientes}` },
            ],
          })}
        </div>
      </section>
      <ul class="grilla grilla--prendas" role="list" id="grilla-tanda">
        ${prendas.map(tarjeta).join('')}
        <li class="tarjeta-prenda tarjeta-prenda--nueva"><a class="tarjeta-prenda__enlace" href="#/cargar"><span class="ficha ficha--vendida">${icono('add_a_photo')}</span><span class="tarjeta-prenda__titulo">Cargar otra prenda</span><span class="tarjeta-prenda__detalle">Con la foto alcanza</span></a></li>
      </ul>
    </div>
  </div>`;

  const grilla = main.querySelector('#grilla-tanda');
  const aplicar = () => {
    for (const li of grilla.querySelectorAll('[data-estado]')) li.hidden = filtro !== 'todas' && li.dataset.estado !== filtro;
  };
  aplicar();
  main.firstElementChild.addEventListener('change', (e) => {
    if (e.target.name === 'filtro-tanda') {
      filtro = e.target.value;
      aplicar();
    }
  });
  return liberar;
}
