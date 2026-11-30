// Enrutamiento por hash (funciona en GitHub Pages sin configurar el servidor) y marco de la app.

import { icono } from './ui/iconos.js';
import { pantallaInicio } from './pantallas/inicio.js';
import { pantallaTanda } from './pantallas/tanda.js';
import { dibujarContexto } from './ui/contexto.js';
import { pantallaCargar } from './pantallas/cargar.js';
import { pantallaInventario } from './pantallas/inventario.js';
import { pantallaContactos } from './pantallas/contactos.js';
import { pantallaMas } from './pantallas/mas.js';
import { pantallaPendientes } from './pantallas/pendientes.js';
import { cargaEnCurso } from './prendas.js';
import { obtener } from './db.js';

const RUTAS = [
  { patron: /^\/inicio$/, destino: 'inicio', pantalla: pantallaInicio },
  { patron: /^\/tanda$/, destino: 'tanda', pantalla: pantallaTanda },
  { patron: /^\/cargar(?:\/([\w-]+)\/(foto|etiqueta|extras|datos|revision))?$/, destino: 'tanda', pantalla: pantallaCargar },
  { patron: /^\/pendientes$/, destino: 'tanda', pantalla: pantallaPendientes },
  { patron: /^\/inventario(?:\/([\w-]+))?$/, destino: 'inventario', pantalla: pantallaInventario },
  { patron: /^\/contactos(?:\/([\w-]+))?$/, destino: 'contactos', pantalla: pantallaContactos },
  { patron: /^\/mas(?:\/([\w-]+))?$/, destino: 'mas', pantalla: pantallaMas },
];
const RUTA_INICIAL = '/inicio';

const main = () => document.getElementById('contenido');
let limpiar = null;
let primera = true;
let pedido = 0;

export function iniciarApp() {
  // Íconos de la navegación (contorno; el destino activo usa el relleno por CSS).
  document.querySelectorAll('.nav__indicador[data-icono]').forEach((el) => {
    el.innerHTML = icono(el.dataset.icono) + icono(el.dataset.icono, { relleno: true, clase: 'icono--activo' });
  });

  // "Ir al contenido" no puede usar el hash (es la ruta): mueve el foco a mano.
  document.querySelector('[data-saltar]').addEventListener('click', (e) => {
    e.preventDefault();
    enfocarTitulo();
  });

  window.addEventListener('hashchange', () => mostrarRuta());
  reanudar().then(mostrarRuta);
}

/**
 * Si al abrir la app había una prenda a medio cargar, se sigue donde estaba (brief, sección 7).
 * Solo al abrir y solo si se entra por la pantalla de inicio.
 */
async function reanudar() {
  const ruta = rutaActual();
  if (ruta !== RUTA_INICIAL) return;
  const c = await cargaEnCurso();
  if (c?.prendaId && (await obtener('prendas', c.prendaId))) {
    history.replaceState(null, '', `#/cargar/${c.prendaId}/${c.paso ?? 'foto'}`);
  }
}

/** Ruta actual completa (con parámetros) y separada en camino y parámetros. */
export const rutaActual = () => location.hash.replace(/^#/, '') || RUTA_INICIAL;
const partir = (ruta) => {
  const [camino, consulta = ''] = ruta.split('?');
  return { camino, consulta: Object.fromEntries(new URLSearchParams(consulta)) };
};
export const irA = (ruta) => {
  if (rutaActual() === ruta) mostrarRuta();
  else location.hash = '#' + ruta;
};
/** Vuelve a dibujar la pantalla actual (por ejemplo, después de importar una copia). */
export const refrescar = () => mostrarRuta({ mantenerFoco: true });

async function mostrarRuta(opciones = {}) {
  const { camino, consulta } = partir(rutaActual());
  const r = RUTAS.find((x) => x.patron.test(camino));
  if (!r) {
    location.replace('#' + RUTA_INICIAL);
    return;
  }
  // Las pantallas reciben los grupos de la ruta y, al final, los parámetros de consulta (?campo=precio).
  const params = [...camino.match(r.patron).slice(1), consulta];
  const n = ++pedido;

  document.querySelectorAll('.nav__destino').forEach((a) => {
    if (a.dataset.destino === r.destino) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.body.dataset.destino = r.destino;

  try {
    limpiar?.();
  } catch (e) {
    console.error(e);
  }
  limpiar = null;

  const el = main();
  try {
    const resultado = await r.pantalla(el, ...params);
    if (n !== pedido) {
      // Llegó otra navegación mientras cargaba: se libera lo de esta pantalla.
      if (typeof resultado === 'function') resultado();
      return;
    }
    limpiar = typeof resultado === 'function' ? resultado : null;
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="pagina"><p class="error-app">No se pudo abrir esta pantalla. Volvé a intentar o andá a otra sección.</p></div>`;
  }

  // Panel de contexto (desde 900 px): la lista de la sección, al lado del riel.
  dibujarContexto(r.destino, params).catch((err) => console.error(err));
  const titulo = (el.querySelector('[data-foco]') ?? el.querySelector('h1'))?.textContent?.trim();
  document.title = titulo && titulo !== 'Resale Studio' ? `${titulo} | Resale Studio` : 'Resale Studio';
  // Si la pantalla ya puso el foco en algo a propósito (por ejemplo, el dato que falta), se respeta.
  const focoPropio = document.activeElement && document.activeElement !== el && el.contains(document.activeElement);
  if (!primera && !opciones.mantenerFoco && !focoPropio) enfocarTitulo();
  primera = false;
}

function enfocarTitulo() {
  const t = main().querySelector('[data-foco]') ?? main().querySelector('h1');
  if (t) {
    t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: false });
  } else {
    main().focus();
  }
}
