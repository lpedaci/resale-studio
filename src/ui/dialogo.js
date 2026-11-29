// Diálogos M3 sobre <dialog> nativo (foco atrapado, Escape y fondo inerte).
// Básico en medium y más; en compact, `pantallaCompleta` ocupa toda la pantalla.

import { boton, esc } from './componentes.js';
import { icono } from './iconos.js';
import { botonIcono } from './componentes.js';

/**
 * Abre un diálogo y resuelve con el `valor` de la acción elegida (null si se cierra).
 * acciones: [{ texto, valor, variante }] en orden secundario → primario.
 * Una acción destructiva usa variante 'peligro' y va última (a la derecha).
 * `alAbrir(el)` permite enganchar comportamiento al contenido.
 * `leerValor(el, valor)` permite devolver datos del formulario junto con la acción.
 */
export function abrirDialogo({ titulo, contenido = '', acciones, icono: ic, pantallaCompleta = false, alAbrir, leerValor }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = `dialogo${pantallaCompleta ? ' dialogo--completo' : ''}`;
    const idTitulo = `dlg-${crypto.randomUUID().slice(0, 8)}`;
    d.setAttribute('aria-labelledby', idTitulo);

    const botones = acciones
      .map((a, i) =>
        boton({
          texto: a.texto,
          variante: a.variante ?? (i === acciones.length - 1 ? 'relleno' : 'texto'),
          'data-valor': a.valor,
          autofocus: a.autofocus ? true : null,
        }),
      )
      .join('');

    d.innerHTML = pantallaCompleta
      ? `<form method="dialog" class="dialogo__marco">
          <header class="dialogo__barra">
            ${botonIcono({ icono: 'close', etiqueta: 'Cerrar', 'data-valor': '' })}
            <h2 class="dialogo__titulo" id="${idTitulo}">${esc(titulo)}</h2>
          </header>
          <div class="dialogo__contenido">${contenido}</div>
          <div class="acciones acciones--dialogo" data-cantidad="${acciones.length}">${botones}</div>
        </form>`
      : `<form method="dialog" class="dialogo__marco">
          ${ic ? `<span class="dialogo__icono">${icono(ic)}</span>` : ''}
          <h2 class="dialogo__titulo" id="${idTitulo}">${esc(titulo)}</h2>
          <div class="dialogo__contenido">${contenido}</div>
          <div class="acciones acciones--dialogo" data-cantidad="${acciones.length}">${botones}</div>
        </form>`;

    let resultado = null;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-valor]');
      if (b && d.contains(b)) {
        e.preventDefault();
        const valor = b.dataset.valor || null;
        resultado = leerValor && valor ? leerValor(d, valor) : valor;
        cerrar();
      } else if (e.target === d) {
        cerrar(); // clic en el fondo
      }
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      cerrar();
    });

    const anterior = document.activeElement;
    function cerrar() {
      d.classList.add('dialogo--saliendo');
      const fin = () => {
        d.close();
        d.remove();
        anterior?.focus?.();
        resolve(resultado);
      };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) fin();
      else setTimeout(fin, 160);
    }

    document.body.append(d);
    alAbrir?.(d);
    d.showModal();
  });
}

/** Confirmación para acciones irreversibles. Resuelve true o false. */
export async function confirmar({ titulo, texto, confirmar: textoConfirmar, peligro = false, icono: ic }) {
  const r = await abrirDialogo({
    titulo,
    icono: ic ?? (peligro ? 'warning' : undefined),
    contenido: `<p>${esc(texto)}</p>`,
    acciones: [
      { texto: 'Cancelar', valor: 'no', variante: 'texto', autofocus: true },
      { texto: textoConfirmar, valor: 'si', variante: peligro ? 'peligro' : 'relleno' },
    ],
  });
  return r === 'si';
}
