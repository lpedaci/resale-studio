// Medición del tiempo activo por prenda (brief, sección 4.5), para comparar con la línea de base.
// Cuenta los segundos con la app visible en la carga de una prenda, sin contar pausas de más de 2 minutos
// (si no hubo toques ni teclas en 2 minutos, ese rato no suma). Se puede desactivar en Ajustes.

import { obtener, guardar, todos } from './db.js';
import { leerAjustes } from './ajustes.js';

const PASO_MS = 5000;
const PAUSA_MS = 2 * 60 * 1000;

/** Empieza a medir para una prenda. Devuelve una función para detener (guarda lo acumulado). */
export function medirPrenda(prendaId) {
  let ultimaActividad = Date.now();
  let acumulado = 0;
  let activo = true;
  const actividad = () => (ultimaActividad = Date.now());
  const eventos = ['pointerdown', 'keydown', 'input', 'scroll'];
  eventos.forEach((e) => window.addEventListener(e, actividad, { passive: true, capture: true }));

  const intervalo = setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - ultimaActividad < PAUSA_MS) acumulado += PASO_MS;
    if (acumulado >= 30000) volcar();
  }, PASO_MS);

  async function volcar() {
    const segundos = Math.round(acumulado / 1000);
    acumulado = 0;
    if (!segundos) return;
    const ajustes = await leerAjustes();
    if (!ajustes.medirTiempo) return;
    const actual = (await obtener('metricas', prendaId)) ?? { id: prendaId, prendaId, segundos: 0, sesiones: 0, primeraCarga: new Date().toISOString() };
    await guardar('metricas', { ...actual, segundos: actual.segundos + segundos, ultimaActividad: new Date().toISOString() });
  }

  const alOcultar = () => document.visibilityState === 'hidden' && volcar();
  document.addEventListener('visibilitychange', alOcultar);

  // Cuenta la sesión.
  (async () => {
    const ajustes = await leerAjustes();
    if (!ajustes.medirTiempo) return;
    const actual = (await obtener('metricas', prendaId)) ?? { id: prendaId, prendaId, segundos: 0, sesiones: 0, primeraCarga: new Date().toISOString() };
    await guardar('metricas', { ...actual, sesiones: (actual.sesiones ?? 0) + 1 });
  })();

  return () => {
    if (!activo) return;
    activo = false;
    clearInterval(intervalo);
    eventos.forEach((e) => window.removeEventListener(e, actividad, { capture: true }));
    document.removeEventListener('visibilitychange', alOcultar);
    volcar();
  };
}

/** Resumen para Más > Resumen: promedio de minutos por prenda, por tanda y días entre la primera carga y la publicación. */
export async function resumenTiempos() {
  const metricas = await todos('metricas');
  const prendas = new Map((await todos('prendas')).map((p) => [p.id, p]));
  const tandas = await todos('tandas');
  const conDatos = metricas.filter((m) => m.segundos > 0 && prendas.has(m.prendaId));
  const minutos = (s) => Math.round((s / 60) * 10) / 10;
  const porTanda = tandas
    .map((t) => {
      const ms = conDatos.filter((m) => prendas.get(m.prendaId)?.tandaId === t.id);
      if (!ms.length) return null;
      const primera = ms.map((m) => m.primeraCarga).sort()[0];
      return {
        tanda: t,
        prendas: ms.length,
        promedio: minutos(ms.reduce((a, m) => a + m.segundos, 0) / ms.length),
        dias: t.publicadaEl ? Math.round((new Date(t.publicadaEl) - new Date(primera)) / 864e5) : null,
      };
    })
    .filter(Boolean);
  return {
    prendas: conDatos.length,
    promedio: conDatos.length ? minutos(conDatos.reduce((a, m) => a + m.segundos, 0) / conDatos.length) : null,
    porTanda,
    filas: conDatos,
  };
}

/** CSV con una fila por prenda (separador ";" para que Excel en español lo abra en columnas). */
export async function tiemposCSV() {
  const prendas = new Map((await todos('prendas')).map((p) => [p.id, p]));
  const tandas = new Map((await todos('tandas')).map((t) => [t.id, t]));
  const filas = [['prenda', 'tanda', 'minutos_activos', 'sesiones', 'primera_carga', 'publicada_el']];
  for (const m of await todos('metricas')) {
    const p = prendas.get(m.prendaId);
    if (!p) continue;
    const t = tandas.get(p.tandaId);
    filas.push([
      [p.nombre, p.marca].filter(Boolean).join(' ') || 'Sin nombre',
      t?.publicacion?.slice(0, 10) ?? '',
      String(Math.round((m.segundos / 60) * 10) / 10).replace('.', ','),
      m.sesiones ?? '',
      m.primeraCarga?.slice(0, 10) ?? '',
      t?.publicadaEl?.slice(0, 10) ?? '',
    ]);
  }
  const celda = (v) => `"${String(v).replace(/"/g, '""')}"`;
  return '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
}
