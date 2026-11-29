// Extracción de marca y talle a partir del texto leído en una etiqueta (OCR).
// Funciones puras: las usan la app y el informe de acierto (test/probar-ocr.mjs).
// Regla del brief: si una lectura no es confiable, no se sugiere nada.

/** Marcas frecuentes en Argentina (lista inicial; se suman las que ella ya usó). */
export const MARCAS_INICIALES = [
  'ZARA', 'H&M', 'MANGO', 'AYRES', 'RAPSODIA', 'JAZMÍN CHEBAR', 'MARÍA CHER', 'KOSIUKO', 'AKIABARA', 'PRÜNE',
  'VER', 'WANAMA', 'VITAMINA', 'PORTSAID', 'GRISINO', 'MIMO & CO', 'CHEEKY', "PAULA CAHEN D'ANVERS", 'UMA',
  'TRY ME', 'TUCCI', 'FOREVER 21', 'DOLL STORE', 'MATERIA', 'LEVI’S', 'NIKE', 'ADIDAS', 'PUMA', 'REEBOK', 'VANS',
  'CONVERSE', 'TOPPER', 'BENSIMON', 'LACOSTE', 'TOMMY HILFIGER', 'GAP', 'OLD NAVY', 'UNIQLO', 'SARKANY',
  'LAS PEPAS', 'YAGMOUR', 'MISHKA', 'CUESTA BLANCA', 'MOSQUITO', 'OWOKO', 'ETIQUETA NEGRA', 'KEVINGSTON',
  'LEGACY', 'BOWEN', 'AWADA', 'NARROW', 'TAVERNITI', 'COMO QUIERES QUE TE QUIERA', 'DESIGUAL', 'BENETTON',
  'GRIMOLDI', "CARTER'S", 'OSHKOSH', 'GYMBOREE', 'PIOPPA', 'GAMEXA', 'COTTON ON', 'BÉSAME', 'NAÍMA', 'SIBYL VANE',
  'LA MARTINA', 'HUSH PUPPIES', 'PRÜNE', 'TASCANI', 'AMBERES', 'FÁBRICA DE PASTAS', 'ACQUA DI CORIA',
];

/** Mayúsculas sin tildes ni signos, para comparar. */
export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[’'`´]/g, '')
    .replace(/[^A-Z0-9&]+/g, ' ')
    .trim();

function levenshtein(a, b) {
  if (a === b) return 0;
  const v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = v[0];
    v[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = v[j];
      v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return v[b.length];
}
const similitud = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length);

/**
 * Busca la marca más parecida a algún tramo del texto leído.
 * Compara cada marca con todas las secuencias de palabras de su mismo largo (y la versión sin espacios).
 * Devuelve { valor, confianza } o null. Marcas de 1 o 2 letras solo cuentan con coincidencia exacta.
 */
export function buscarMarca(texto, marcas) {
  const palabras = normalizar(texto).split(' ').filter(Boolean);
  if (!palabras.length) return null;
  let mejor = null;
  const vistas = new Set();
  for (const original of marcas) {
    const m = normalizar(original);
    if (!m || vistas.has(m)) continue;
    vistas.add(m);
    const n = m.split(' ').length;
    const compacta = m.replace(/ /g, '');
    // Se prueban tramos de n-1 a n+1 palabras: el OCR a veces parte o junta palabras ("FORE VER").
    for (let largo = Math.max(1, n - 1); largo <= n + 1; largo++) {
      for (let i = 0; i + largo <= palabras.length; i++) {
        const tramo = palabras.slice(i, i + largo).join(' ');
        let s = largo === n ? similitud(m, tramo) : 0;
        s = Math.max(s, similitud(compacta, tramo.replace(/ /g, '')));
        // Marcas de 3 letras o menos: solo con coincidencia exacta de una palabra.
        if (compacta.length <= 3 && !(largo === 1 && tramo === compacta)) s = 0;
        // Por debajo de 0,8 la lectura no es confiable.
        if (s < 0.8) continue;
        // Entre las coincidencias confiables gana la marca más larga (evita "VER" dentro de "FOREVER 21").
        if (!mejor || compacta.length > mejor.largo || (compacta.length === mejor.largo && s > mejor.confianza)) {
          mejor = { valor: original, confianza: s, largo: compacta.length };
        }
      }
    }
  }
  return mejor ? { valor: mejor.valor, confianza: +mejor.confianza.toFixed(2) } : null;
}

const LETRAS = ['XXXL', 'XXL', 'XL', 'XS', 'XXS', 'S', 'M', 'L'];

/**
 * Busca el talle. Prioridad:
 * 1) con contexto explícito ("TALLE M", "SIZE 40", "T.40", "ARG 40", "EUR 40");
 * 2) talles infantiles ("8 AÑOS", "8A", "8Y", "8 YEARS");
 * 3) letras solas (XS a XXL) en el texto, solo si aparecen una única vez (más confianza si son de 2 o más letras).
 * Devuelve { valor, confianza } o null.
 */
export function buscarTalle(texto) {
  const t = normalizar(texto);
  // 1. Con contexto. "T." solo con punto (se busca en el texto original): una T suelta es ruido frecuente.
  const conPunto = String(texto ?? '').toUpperCase().match(/\bT\.\s*(XXXL|XXL|XL|XS|XXS|S|M|L|\d{1,2})\b/);
  const conContexto = t.match(/\b(?:TALLE|TALLA|SIZE|TAILLE|TAGLIA|ARG|EUR)\s*(XXXL|XXL|XL|XS|XXS|S|M|L|\d{1,2})\b/) ?? conPunto;
  if (conContexto) {
    // Un "5" con contexto de talle suele ser una "S" mal leída: queda como dudoso y no se sugiere.
    const v = conContexto[1];
    return { valor: v, confianza: v === '5' ? 0.7 : 0.9 };
  }
  // Talle único.
  if (/\b(?:UNICO|ONE SIZE)\b/.test(t)) return { valor: 'Único', confianza: 0.85 };
  // 2. Infantil: "8 AÑOS", "8 YEARS" o pegado, "8A", "8Y". Sin ceros adelante.
  const anios = t.match(/\b([1-9]\d?)\s*(?:ANOS|ANO|YEARS|YRS)\b/) ?? t.match(/\b([1-9]\d?)(?:A|Y)\b/);
  if (anios && Number(anios[1]) <= 16) return { valor: `${anios[1]} años`, confianza: 0.8 };
  const meses = t.match(/\b([1-9]\d?)\s*MESES\b/) ?? t.match(/\b([1-9]\d?)M\b/);
  if (meses && Number(meses[1]) <= 36) return { valor: `${meses[1]} meses`, confianza: 0.8 };
  // 3. Letras sueltas.
  const tokens = t.split(' ');
  const encontrados = [...new Set(tokens.filter((x) => LETRAS.includes(x)))];
  if (encontrados.length === 1) {
    const v = encontrados[0];
    return { valor: v, confianza: v.length >= 2 ? 0.8 : 0.6 };
  }
  return null;
}

/** Une ambas búsquedas. Solo devuelve sugerencias con confianza de 0,8 o más. */
export function extraerDeEtiqueta(texto, marcasConocidas = []) {
  const marca = buscarMarca(texto, [...marcasConocidas, ...MARCAS_INICIALES]);
  const talle = buscarTalle(texto);
  return {
    marca: marca && marca.confianza >= 0.8 ? marca : null,
    talle: talle && talle.confianza >= 0.8 ? talle : null,
  };
}
