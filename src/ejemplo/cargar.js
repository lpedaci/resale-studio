// Datos de ejemplo para la demo: prendas, contactos, consultas y una venta inventados,
// con fotos libres de Unsplash (ver docs/FUENTES.md). Todo queda marcado con `ejemplo: true`
// para poder borrarlo sin tocar lo que cargó la usuaria.

import { abrirDB, guardar, nuevoId, todos } from '../db.js';
import { procesarFoto } from '../fotos/procesar.js';
import { asegurarTanda, guardarFoto } from '../prendas.js';

const BASE = import.meta.env.BASE_URL;
const dias = (n) => new Date(Date.now() - n * 864e5).toISOString();

// Prendas inventadas. `tanda: true` = en la tanda de esta semana; si no, ya publicadas antes.
const PRENDAS = [
  { foto: 'jean', nombre: 'Jean tiro alto', marca: 'Levi’s', categoria: 'mujer', talle: '28', precio: 32000, condicion: 'usada', destacados: ['Tiro alto'], estado: 'lista', tanda: true },
  { foto: 'remera', nombre: 'Remera blanca', marca: 'Cheeky', categoria: 'ninos', talle: '4 años', precio: 9000, condicion: 'nueva', destacados: ['Nuevo con etiqueta'], estado: 'lista', tanda: true },
  { foto: 'conjunto-bebe', nombre: 'Conjunto de bebé', marca: '', categoria: 'ninos', talle: '6 meses', precio: null, condicion: 'usada', destacados: [], estado: 'borrador', tanda: true },
  { foto: 'campera', nombre: 'Campera bomber', marca: 'Zara', categoria: 'hombre', talle: 'L', precio: 45000, condicion: 'usada', destacados: ['Impecable'], estado: 'publicada', hace: 12 },
  { foto: 'vestido', nombre: 'Vestido floral', marca: 'Mango', categoria: 'mujer', talle: 'S', precio: 28000, condicion: 'usada', destacados: ['Sin uso'], estado: 'reservada', hace: 9 },
  { foto: 'zapatillas', nombre: 'Zapatillas urbanas', marca: 'Nike', categoria: 'hombre', talle: '42', precio: 60000, condicion: 'usada', destacados: [], estado: 'vendida', hace: 35 },
];

const CONTACTOS = [
  { nombre: 'Sofía', instagram: 'sofia.ejemplo', whatsapp: '5491100000001', zona: 'Palermo', notas: 'Retira los sábados.', busca: [{ categoria: 'mujer', talle: 'S', tipo: 'vestidos' }] },
  { nombre: 'Martina', instagram: 'martina.ejemplo', whatsapp: '', zona: 'Caballito', notas: '', busca: [{ categoria: 'ninos', talle: '6 meses' }] },
  { nombre: 'Tomás', instagram: 'tomas.ejemplo', whatsapp: '5491100000003', zona: 'Belgrano', notas: '', busca: [{ categoria: 'hombre', talle: 'L' }] },
];

export async function hayDatosDeEjemplo() {
  return (await todos('prendas')).some((p) => p.ejemplo);
}

/** Carga los datos de ejemplo. `progreso(hechos, total)` informa el avance. */
export async function cargarDatosEjemplo(progreso = () => {}) {
  const tanda = await asegurarTanda();
  const tandaAnterior = await guardar('tandas', {
    id: nuevoId(), inicio: dias(45), publicacion: dias(40), orden: [], publicadaEl: dias(40), portada: null, ejemplo: true,
  });

  const ids = {};
  for (const [i, p] of PRENDAS.entries()) {
    const { foto, tanda: enTanda, hace = 1, ...datos } = p;
    const prenda = {
      id: nuevoId(),
      ...datos,
      tandaId: enTanda ? tanda.id : tandaAnterior.id,
      creadaEl: dias(enTanda ? 1 + i * 0.1 : hace),
      piezas: [],
      ajustesDeDiseno: {},
      lecturaEtiqueta: null,
      ejemplo: true,
    };
    await guardar('prendas', prenda);
    const blob = await (await fetch(`${BASE}ejemplo/${foto}.webp`)).blob();
    await guardarFoto(prenda.id, 'principal', await procesarFoto(blob, { ajusteAutomatico: false }));
    (enTanda ? tanda : tandaAnterior).orden.push(prenda.id);
    ids[foto] = prenda.id;
    progreso(i + 1, PRENDAS.length + 1);
  }
  await guardar('tandas', { ...tanda, orden: [...tanda.orden] });
  await guardar('tandas', tandaAnterior);

  const contactos = [];
  for (const c of CONTACTOS) contactos.push(await guardar('contactos', { id: nuevoId(), ...c, ejemplo: true }));
  const [sofia, martina, tomas] = contactos;
  const db = await abrirDB();
  const tx = db.transaction(['consultas', 'ventas'], 'readwrite');
  await Promise.all([
    tx.objectStore('consultas').put({ id: nuevoId(), contactoId: sofia.id, prendaId: ids.vestido, fecha: dias(8), canal: 'instagram', estado: 'reservo', ejemplo: true }),
    tx.objectStore('consultas').put({ id: nuevoId(), contactoId: tomas.id, prendaId: ids.campera, fecha: dias(5), canal: 'whatsapp', estado: 'consulto', ejemplo: true }),
    tx.objectStore('consultas').put({ id: nuevoId(), contactoId: martina.id, prendaId: ids['conjunto-bebe'], fecha: dias(1), canal: 'instagram', estado: 'consulto', ejemplo: true }),
    tx.objectStore('ventas').put({ id: nuevoId(), prendaId: ids.zapatillas, contactoId: tomas.id, fecha: dias(2), precioFinal: 55000, entrega: 'Belgrano', pagado: true, ejemplo: true }),
    tx.done,
  ]);
  progreso(PRENDAS.length + 1, PRENDAS.length + 1);
}

/** Borra solo lo marcado como ejemplo (prendas con sus fotos, contactos, consultas, ventas y la tanda anterior). */
export async function borrarDatosEjemplo() {
  const db = await abrirDB();
  const almacenes = ['prendas', 'fotos', 'piezas', 'contactos', 'consultas', 'ventas', 'tandas', 'metricas'];
  const tx = db.transaction(almacenes, 'readwrite');
  const idsPrendas = new Set((await tx.objectStore('prendas').getAll()).filter((p) => p.ejemplo).map((p) => p.id));
  for (const a of ['prendas', 'contactos', 'consultas', 'ventas', 'tandas']) {
    for (const r of await tx.objectStore(a).getAll()) if (r.ejemplo) await tx.objectStore(a).delete(r.id);
  }
  for (const a of ['fotos', 'piezas', 'metricas']) {
    for (const r of await tx.objectStore(a).getAll()) if (idsPrendas.has(r.prendaId)) await tx.objectStore(a).delete(r.id);
  }
  // La tanda en curso queda, sin las prendas de ejemplo.
  for (const t of await tx.objectStore('tandas').getAll()) {
    const orden = (t.orden ?? []).filter((id) => !idsPrendas.has(id));
    if (orden.length !== (t.orden ?? []).length) await tx.objectStore('tandas').put({ ...t, orden });
  }
  await tx.done;
}
