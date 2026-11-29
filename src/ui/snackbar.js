// Snackbar M3 con acción opcional ("Deshacer"). Uno por vez; el nuevo reemplaza al anterior.
// El texto se anuncia por una región aria-live que existe desde el inicio.

import { esc } from './componentes.js';

let actual = null;

export function avisar(texto, { accion, duracion } = {}) {
  const region = document.getElementById('avisos');
  actual?.cerrar(true);

  const el = document.createElement('div');
  el.className = 'snackbar';
  el.innerHTML = `<p class="snackbar__texto">${esc(texto)}</p>${
    accion ? `<button type="button" class="btn btn--texto btn--s snackbar__accion"><span class="btn__texto">${esc(accion.texto)}</span></button>` : ''
  }`;
  region.append(el);

  // Con acción, más tiempo para alcanzarla (WCAG 2.2.1). Se pausa con el foco o el puntero encima.
  const ms = duracion ?? (accion ? 8000 : 4000);
  let timer = setTimeout(() => yo.cerrar(), ms);
  const pausar = () => clearTimeout(timer);
  const seguir = () => {
    clearTimeout(timer);
    timer = setTimeout(() => yo.cerrar(), 3000);
  };
  el.addEventListener('pointerenter', pausar);
  el.addEventListener('pointerleave', seguir);
  el.addEventListener('focusin', pausar);
  el.addEventListener('focusout', seguir);

  const yo = {
    cerrar(inmediato = false) {
      clearTimeout(timer);
      if (actual === yo) actual = null;
      if (inmediato) return el.remove();
      el.classList.add('snackbar--saliendo');
      setTimeout(() => el.remove(), 160);
    },
  };
  el.querySelector('.snackbar__accion')?.addEventListener('click', () => {
    accion.fn();
    yo.cerrar();
  });
  actual = yo;
  return yo;
}
