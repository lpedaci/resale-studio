// Punto de entrada: estilos, ajustes, almacenamiento persistente, service worker y rutas.

import '../css/fuentes.css';
import '../css/tokens.css';
import '../css/app.css';

import { leerAjustes, aplicarApariencia } from './ajustes.js';
import { abrirDB, pedirPersistencia } from './db.js';
import { iniciarApp } from './app.js';
import { avisar } from './ui/snackbar.js';

async function arrancar() {
  try {
    await abrirDB();
  } catch (err) {
    console.error(err);
    document.getElementById('contenido').innerHTML =
      '<p class="error-app">No se pudo abrir el almacenamiento del navegador. Si estás en una ventana privada, abrí la app en una ventana normal.</p>';
    return;
  }
  aplicarApariencia(await leerAjustes());
  iniciarApp();
  // Pedir que el navegador no borre los datos. Chrome lo concede solo, sin preguntar, a las apps instaladas.
  pedirPersistencia();
  registrarServiceWorker();
}

function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  import('virtual:pwa-register').then(({ registerSW }) => {
    const actualizar = registerSW({
      onNeedRefresh() {
        avisar('Hay una versión nueva de la app.', { accion: { texto: 'Actualizar', fn: () => actualizar(true) }, duracion: 15000 });
      },
      onOfflineReady() {
        avisar('La app ya funciona sin conexión.');
      },
    });
  });
}

arrancar();
