// "Completar pendientes": lleva directo al próximo dato que falta, prenda por prenda (brief, sección 4.1).

import { siguientePendiente } from '../prendas.js';
import { avisar } from '../ui/snackbar.js';

export async function pantallaPendientes() {
  const s = await siguientePendiente();
  if (!s) {
    avisar('No quedan prendas con datos pendientes.');
    location.replace('#/tanda');
    return;
  }
  location.replace(`#/cargar/${s.prenda.id}/${s.paso}?pendientes=1&campo=${encodeURIComponent(s.campo)}`);
}
