// Genera una copia de seguridad de prueba (ZIP) con datos ficticios e imágenes sintéticas.
// Sirve para verificar la importación y para ver las pantallas con contenido.
// Las imágenes son siluetas dibujadas, no fotos reales.

import JSZip from 'jszip';
import sharp from 'sharp';

const FONDOS = ['#e9e4df', '#dfe6ea', '#efe3e3', '#e6e9df'];

/** Silueta simple de una prenda sobre una tela rayada, 1080 x 1350. */
async function imagenPrenda(color, tipo, i) {
  const rayas = Array.from({ length: 30 }, (_, k) =>
    `<rect x="0" y="${k * 48}" width="1080" height="20" fill="${k % 5 === 0 ? '#b33' : '#555'}" opacity="0.18"/>`,
  ).join('');
  const formas = {
    remera: 'M300 300 L430 240 Q540 300 650 240 L780 300 L900 470 L790 530 L760 470 L760 1080 L320 1080 L320 470 L290 530 L180 470 Z',
    short: 'M330 380 L750 380 L800 900 L580 900 L540 620 L500 900 L280 900 Z',
    pantalon: 'M360 260 L720 260 L760 1160 L590 1160 L540 560 L490 1160 L320 1160 Z',
    vestido: 'M440 220 L640 220 L660 420 L840 1120 L240 1120 L420 420 Z',
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350">
    <rect width="1080" height="1350" fill="${FONDOS[i % FONDOS.length]}"/>${rayas}
    <path d="${formas[tipo]}" fill="${color}" stroke="rgba(0,0,0,.25)" stroke-width="6"/>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

const hoy = new Date();
const dias = (n) => new Date(hoy.getTime() - n * 864e5).toISOString();
const domingo = (() => {
  const d = new Date(hoy);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d.toISOString();
})();

export async function crearCopiaPrueba() {
  const tanda = { id: 'tanda-1', inicio: dias(4), publicacion: domingo, orden: [], publicadaEl: null };
  const base = [
    // En la tanda de esta semana
    { id: 'p1', nombre: 'Short', marca: 'ZARA', categoria: 'mujer', talle: 'M', precio: 25000, estado: 'lista', tipo: 'short', color: '#2f4d7a', tandaId: 'tanda-1' },
    { id: 'p2', nombre: 'Bermuda de lino', marca: 'AYRES', categoria: 'mujer', talle: '40', precio: 32000, estado: 'lista', tipo: 'short', color: '#c9b79c', tandaId: 'tanda-1' },
    { id: 'p3', nombre: 'Remera', marca: 'Cheeky', categoria: 'ninos', talle: '8 años', precio: null, estado: 'borrador', tipo: 'remera', color: '#e2a03f', tandaId: 'tanda-1' },
    { id: 'p4', nombre: 'Pantalón cargo', marca: '', categoria: 'hombre', talle: '', precio: 28000, estado: 'borrador', tipo: 'pantalon', color: '#556b2f', tandaId: 'tanda-1' },
    { id: 'p5', nombre: 'Vestido largo con estampa floral y breteles cruzados', marca: 'JAZMÍN CHEBAR', categoria: 'mujer', talle: 'S', precio: 45000, estado: 'lista', tipo: 'vestido', color: '#8a3b52', tandaId: 'tanda-1' },
    // Ya publicadas (inventario)
    { id: 'p6', nombre: 'Trench', marca: 'UMA', categoria: 'mujer', talle: '1', precio: 25000, estado: 'publicada', tipo: 'vestido', color: '#c0392b', tandaId: 'tanda-0', dias: 40 },
    { id: 'p7', nombre: 'Campera', marca: 'TRY ME', categoria: 'ninos', talle: '10', precio: 30000, estado: 'reservada', tipo: 'remera', color: '#6d4c41', tandaId: 'tanda-0', dias: 12 },
    { id: 'p8', nombre: 'Blazer', marca: 'TUCCI', categoria: 'mujer', talle: 'M', precio: 38000, estado: 'vendida', tipo: 'remera', color: '#222', tandaId: 'tanda-0', dias: 12 },
    { id: 'p9', nombre: 'Jean', marca: 'Levi’s', categoria: 'hombre', talle: '42', precio: 27000, estado: 'publicada', tipo: 'pantalon', color: '#3b5b92', tandaId: 'tanda-0', dias: 8 },
  ];
  const prendas = base.map(({ tipo, color, dias: d = 2, ...p }, i) => ({
    ...p,
    condicion: i % 3 === 0 ? 'nueva' : 'usada',
    destacados: i === 0 ? ['Cintura elastizada'] : [],
    creadaEl: dias(d + i * 0.1),
    piezas: [],
    ajustesDeDiseno: {},
  }));
  tanda.orden = prendas.filter((p) => p.tandaId === 'tanda-1').map((p) => p.id);
  const tanda0 = { id: 'tanda-0', inicio: dias(45), publicacion: dias(40), orden: [], publicadaEl: dias(40) };

  const zip = new JSZip();
  const fotos = [];
  for (const [i, b] of base.entries()) {
    if (b.id === 'p4') continue; // una prenda sin foto, para ver el aviso de "falta"
    const archivo = `fotos/f-${b.id}.jpg`;
    zip.file(archivo, await imagenPrenda(b.color, b.tipo, i));
    fotos.push({ id: `f-${b.id}`, prendaId: b.id, rol: 'principal', calidad: { ok: true }, archivo, tipoArchivo: 'image/jpeg' });
  }

  const contactos = [
    { id: 'c1', nombre: 'Lucía', instagram: 'lucia.prueba', whatsapp: '5491155550001', zona: 'Villa Devoto', notas: 'Prefiere retirar los sábados.', busca: [{ categoria: 'mujer', talle: 'M', tipo: 'shorts' }] },
    { id: 'c2', nombre: 'Carla', instagram: 'carla.ejemplo', whatsapp: '', zona: 'Villa del Parque', notas: '', busca: [{ categoria: 'ninos', talle: '8 años' }] },
    { id: 'c3', nombre: '', instagram: 'mariana.ejemplo', whatsapp: '5491155550003', zona: '', notas: '', busca: [] },
  ];
  const consultas = [
    { id: 'q1', contactoId: 'c1', prendaId: 'p6', fecha: dias(3), canal: 'instagram', estado: 'consulto' },
    { id: 'q2', contactoId: 'c2', prendaId: 'p7', fecha: dias(2), canal: 'whatsapp', estado: 'reservo' },
  ];
  const ventas = [{ id: 'v1', prendaId: 'p8', contactoId: 'c3', fecha: dias(1), precioFinal: 36000, entrega: 'Villa Devoto', pagado: true }];

  const datos = {
    app: 'resale-studio',
    version: 1,
    exportadoEl: new Date().toISOString(),
    almacenes: { tandas: [tanda0, tanda], prendas, contactos, consultas, ventas, metricas: [], ajustes: [], meta: [], fotos, piezas: [] },
  };
  zip.file('datos.json', JSON.stringify(datos, null, 2));
  return { buffer: await zip.generateAsync({ type: 'nodebuffer' }), datos };
}
