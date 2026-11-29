// Lectura de una etiqueta con un worker de Tesseract ya creado (sirve en el navegador y en Node).
// Se lee dos veces (tamaño de trabajo y la mitad): Tesseract a veces saltea líneas de letras muy grandes
// en una escala y las encuentra en la otra. Solo se usan las palabras con buena confianza,
// así la textura de la tela no se convierte en "texto".

/** Confianza mínima (0 a 100) de una palabra para tenerla en cuenta. */
export const CONFIANZA_PALABRA = 70;

function textoConfiable(data) {
  const lineas = [];
  for (const b of data.blocks ?? [])
    for (const p of b.paragraphs ?? [])
      for (const l of p.lines ?? []) {
        const palabras = (l.words ?? []).filter((w) => w.confidence >= CONFIANZA_PALABRA && /[\p{L}\p{N}]/u.test(w.text));
        if (palabras.length) lineas.push(palabras.map((w) => w.text).join(' '));
      }
  return lineas.join('\n');
}

/** `imagenes`: lista de fuentes aceptadas por Tesseract (canvas, Blob, Buffer PNG...). Devuelve el texto confiable. */
export async function leerEtiqueta(worker, imagenes) {
  // Resolución fija: evita que Tesseract la estime (y que lo avise por la consola de errores).
  await worker.setParameters({ user_defined_dpi: '300' });
  const textos = [];
  for (const img of imagenes) {
    const r = await worker.recognize(img, {}, { blocks: true, text: false });
    textos.push(textoConfiable(r.data));
  }
  // Pasada extra en modo "texto disperso" (PSM 11) sobre la imagen más chica: encuentra palabras
  // sueltas y grandes (una marca corta como "UMA" o "GAP") que el modo de página completa descarta.
  await worker.setParameters({ tessedit_pageseg_mode: '11' });
  try {
    const r = await worker.recognize(imagenes[imagenes.length - 1], {}, { blocks: true, text: false });
    textos.push(textoConfiable(r.data));
  } finally {
    await worker.setParameters({ tessedit_pageseg_mode: '3' });
  }
  return textos.filter(Boolean).join('\n');
}
