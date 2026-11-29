// Copia a public/tesseract/ lo que Tesseract.js necesita para leer etiquetas sin internet:
// el worker, el motor (variantes LSTM; cada dispositivo baja una sola) y los idiomas español e inglés
// (modelos "best_int": precisos y livianos). Corre solo antes de `dev` y `build`.

import { cpSync, mkdirSync, existsSync } from 'node:fs';

const nm = new URL('../node_modules/', import.meta.url);
const dest = new URL('../public/tesseract/', import.meta.url);
mkdirSync(new URL('core/', dest), { recursive: true });
mkdirSync(new URL('lang/', dest), { recursive: true });

const copias = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'core/tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'core/tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'core/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz', 'lang/spa.traineddata.gz'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'lang/eng.traineddata.gz'],
];
for (const [de, a] of copias) {
  const destino = new URL(a, dest);
  if (!existsSync(destino)) cpSync(new URL(de, nm), destino);
}
console.log('Tesseract listo en public/tesseract/.');
