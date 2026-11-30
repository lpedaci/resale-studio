// Datos del negocio para Inicio y el panel de contexto, calculados con lo guardado en el dispositivo.

import { todos } from './db.js';
import { resumenTiempos } from './tiempo.js';

const inicioDeMes = (d = new Date(), mesesAtras = 0) => {
  const x = new Date(d.getFullYear(), d.getMonth() - mesesAtras, 1);
  x.setHours(0, 0, 0, 0);
  return x;
};
const enRango = (fecha, desde, hasta) => {
  const t = new Date(fecha).getTime();
  return t >= desde.getTime() && t < hasta.getTime();
};
const normal = (s) => String(s ?? '').trim().toLocaleLowerCase('es');

/** Todo lo que necesita la pantalla de Inicio, en una sola lectura. */
export async function resumenNegocio() {
  const [prendas, ventas, consultas, contactos, tiempos] = await Promise.all([
    todos('prendas'), todos('ventas'), todos('consultas'), todos('contactos'), resumenTiempos(),
  ]);
  const ahora = new Date();
  const mes = inicioDeMes(ahora);
  const mesSig = inicioDeMes(ahora, -1);
  const mesAnt = inicioDeMes(ahora, 1);

  const ventasMes = ventas.filter((v) => enRango(v.fecha, mes, mesSig));
  const ventasAnt = ventas.filter((v) => enRango(v.fecha, mesAnt, mes));
  const total = (lista) => lista.reduce((s, v) => s + (Number(v.precioFinal) || 0), 0);
  const consultasMes = consultas.filter((q) => enRango(q.fecha, mes, mesSig));
  const consultasAnt = consultas.filter((q) => enRango(q.fecha, mesAnt, mes));

  // Ventas por semana: las últimas 8 semanas (lunes a domingo), la última es la actual.
  const lunes = new Date(ahora);
  lunes.setHours(0, 0, 0, 0);
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  const semanas = Array.from({ length: 8 }, (_, i) => {
    const desde = new Date(lunes.getTime() - (7 - i) * 7 * 864e5);
    const hasta = new Date(desde.getTime() + 7 * 864e5);
    return { desde, total: total(ventas.filter((v) => enRango(v.fecha, desde, hasta))) };
  });


  // Conversión: todo sale de lo registrado, sin estimaciones.
  // Una consulta "terminó en compra" si quedó como compró o si esa persona compró esa prenda.
  const compro = (q) => q.estado === 'compro' || ventas.some((v) => v.contactoId === q.contactoId && v.prendaId === q.prendaId);
  const tasa = (lista) => (lista.length ? lista.filter(compro).length / lista.length : null);
  const porCanal = ['instagram', 'whatsapp'].map((canal) => {
    const de = consultasMes.filter((q) => q.canal === canal);
    return { canal, consultas: de.length, compras: de.filter(compro).length };
  });
  // Días entre la consulta y la venta, para las ventas que tienen su consulta registrada.
  const dias = ventas
    .map((v) => {
      const q = consultas.find((x) => x.contactoId === v.contactoId && x.prendaId === v.prendaId);
      return q ? (new Date(v.fecha) - new Date(q.fecha)) / 864e5 : null;
    })
    .filter((d) => d != null && d >= 0);
  // Embudo del mes, todo sobre las mismas consultas: consultaron → reservaron (o compraron) → compraron.
  const reservas = consultasMes.filter((q) => q.estado === 'reservo' || compro(q)).length;
  const embudo = { consultas: consultasMes.length, reservas, ventas: consultasMes.filter(compro).length };
  const conversion = {
    tasa: tasa(consultasMes),
    tasaAnt: tasa(consultasAnt),
    ticket: ventasMes.length ? Math.round(total(ventasMes) / ventasMes.length) : null,
    diasAVenta: dias.length ? Math.round((dias.reduce((s, d) => s + d, 0) / dias.length) * 10) / 10 : null,
    // Consultas que siguen en "consultó" hace más de 3 días: conviene volver a escribirles.
    sinAvanzar: consultas.filter((q) => q.estado === 'consulto' && Date.now() - new Date(q.fecha).getTime() > 3 * 864e5).length,
    noSiguieron: consultasMes.filter((q) => q.estado === 'no_siguio').length,
    porCanal,
  };

  // Actividad reciente: consultas y ventas, las más nuevas primero.
  const porId = (lista) => new Map(lista.map((x) => [x.id, x]));
  const prendasId = porId(prendas);
  const contactosId = porId(contactos);
  const actividad = [
    ...consultas.map((q) => ({ tipo: q.estado === 'reservo' ? 'reserva' : 'consulta', fecha: q.fecha, canal: q.canal, contacto: contactosId.get(q.contactoId), prenda: prendasId.get(q.prendaId) })),
    ...ventas.map((v) => ({ tipo: 'venta', fecha: v.fecha, precio: v.precioFinal, pagado: v.pagado, contacto: contactosId.get(v.contactoId), prenda: prendasId.get(v.prendaId) })),
  ]
    .filter((a) => a.contacto && a.prenda)
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
    .slice(0, 3);

  // La prenda disponible con más consultas.
  const conteo = new Map();
  for (const q of consultas) conteo.set(q.prendaId, (conteo.get(q.prendaId) ?? 0) + 1);
  const masConsultada = prendas
    .filter((p) => ['publicada', 'reservada', 'lista'].includes(p.estado) && conteo.get(p.id))
    .sort((a, b) => conteo.get(b.id) - conteo.get(a.id))[0];

  return {
    ventasMes: total(ventasMes),
    ventasAnt: total(ventasAnt),
    vendidasMes: ventasMes.length,
    vendidasAnt: ventasAnt.length,
    consultasMes: consultasMes.length,
    consultasAnt: consultasAnt.length,
    minutosPorPrenda: tiempos.promedio,
    semanas,
    embudo,
    conversion,
    actividad,
    masConsultada: masConsultada ? { prenda: masConsultada, consultas: conteo.get(masConsultada.id) } : null,
    coincidencias: coincidencias(prendas, contactos),
  };
}

/**
 * Personas que buscan algo que hay disponible: misma categoría y mismo talle
 * (y tipo de prenda, si lo indicaron). Brief, sección 4.4.
 */
export function coincidencias(prendas, contactos) {
  const disponibles = prendas.filter((p) => ['lista', 'publicada'].includes(p.estado));
  const out = [];
  for (const c of contactos) {
    for (const b of c.busca ?? []) {
      const p = disponibles.find(
        (x) =>
          x.categoria === b.categoria &&
          normal(x.talle) === normal(b.talle) &&
          (!b.tipo || normal(x.nombre).includes(normal(b.tipo).replace(/s$/, ''))),
      );
      if (p) {
        out.push({ contacto: c, prenda: p });
        break;
      }
    }
  }
  return out;
}

/** Consultas abiertas (sin compra ni cierre), para el contador de la navegación. */
export async function consultasAbiertas() {
  return (await todos('consultas')).filter((q) => q.estado === 'consulto' || q.estado === 'reservo').length;
}
