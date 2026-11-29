# Acierto del OCR de etiquetas

Generado por `node test/probar-ocr.mjs` el 2026-11-29. Tesseract.js con español e inglés (modelos `best_int`), la misma preparación de imagen (`src/ocr/preparar.js`) y la misma extracción (`src/ocr/extraer.js`) que la app. Solo se sugiere lo que tiene confianza de 0,8 o más; si no, la app no muestra nada.

## Etiquetas sintéticas (24, texto conocido)

- **Marca bien sugerida:** 23 de 24 (**96%**). Sugerencias de marca equivocadas: 0.
- **Talle bien sugerido:** 21 de 24 (**88%**). Sugerencias de talle equivocadas: 0.

| Etiqueta | Tipografía, tamaño, ángulo | Marca esperada | Sugerida | Talle esperado | Sugerido |
|---|---|---|---|---|---|
| 01-ZARA.jpg | Arial, 64 px, 0° | ZARA | ZARA | M | M |
| 02-AYRES.jpg | Times New Roman, 80 px, 4° | AYRES | AYRES | 40 | 40 |
| 03-RAPSODIA.jpg | Courier New, 56 px, -6° | RAPSODIA | RAPSODIA | S | (nada) |
| 04-JAZMIN_CHEBAR.jpg | Georgia, 96 px, 8° | JAZMÍN CHEBAR | (nada) | 1 | 1 |
| 05-KOSIUKO.jpg | Verdana, 64 px, -3° | KOSIUKO | KOSIUKO | L | L |
| 06-CHEEKY.jpg | Trebuchet MS, 80 px, 10° | CHEEKY | CHEEKY | 8 años | 8 años |
| 07-MANGO.jpg | Arial, 56 px, 0° | MANGO | MANGO | 38 | 38 |
| 08-UMA.jpg | Times New Roman, 96 px, 4° | UMA | UMA | XS | XS |
| 09-GRISINO.jpg | Courier New, 64 px, -6° | GRISINO | GRISINO | 4 años | 4 años |
| 10-LEVIS.jpg | Georgia, 80 px, 8° | LEVI’S | LEVI’S | 32 | 32 |
| 11-NIKE.jpg | Verdana, 56 px, -3° | NIKE | NIKE | XL | XL |
| 12-ADIDAS.jpg | Trebuchet MS, 96 px, 10° | ADIDAS | ADIDAS | M | M |
| 13-VER.jpg | Arial, 64 px, 0° | VER | VER | 2 | 2 |
| 14-MIMO_&_CO.jpg | Times New Roman, 80 px, 4° | MIMO & CO | MIMO & CO | 6 años | 6 años |
| 15-AKIABARA.jpg | Courier New, 56 px, -6° | AKIABARA | AKIABARA | 36 | 36 |
| 16-PRUNE.jpg | Georgia, 96 px, 8° | PRÜNE | PRÜNE | Único | Único |
| 17-TRY_ME.jpg | Verdana, 64 px, -3° | TRY ME | TRY ME | 10 | 10 |
| 18-FOREVER_21.jpg | Trebuchet MS, 80 px, 10° | FOREVER 21 | FOREVER 21 | S | (nada) |
| 19-H&M.jpg | Arial, 56 px, 0° | H&M | H&M | 42 | 42 |
| 20-GAP.jpg | Times New Roman, 96 px, 4° | GAP | GAP | M | M |
| 21-UNIQLO.jpg | Courier New, 64 px, -6° | UNIQLO | UNIQLO | L | L |
| 22-MARIA_CHER.jpg | Georgia, 80 px, 8° | MARÍA CHER | MARÍA CHER | 2 | (nada) |
| 23-WANAMA.jpg | Verdana, 56 px, -3° | WANAMA | WANAMA | XL | XL |
| 24-TOPPER.jpg | Trebuchet MS, 96 px, 10° | TOPPER | TOPPER | 40 | 40 |

## Etiquetas reales (11 fotos de Unsplash)

Lo correcto es sugerir la marca solo si está en la lista de marcas (las que ella usó más la lista inicial de marcas frecuentes en Argentina) y no sugerir nada en las etiquetas ilegibles.

- **Resultado correcto:** 9 de 11.
- **Sugerencias equivocadas:** 0.

| Foto | Contenido | Legible | Esperado | Sugerido |
|---|---|---|---|---|
| libres/30-etiqueta.jpg | Etiqueta Gap en sweater | sí | GAP | (nada) |
| libres/31-etiqueta.jpg | Etiqueta Maison Kitsuné | sí | (nada) | (nada) |
| libres/32-etiqueta.jpg | Etiqueta C.P. Company en cuello | sí | (nada) | (nada) |
| libres/33-etiqueta.jpg | Etiqueta Zara | sí | ZARA, 40 | (nada) |
| libres/34-etiqueta.jpg | Etiqueta 6su sobre tela oscura | sí | (nada) | (nada) |
| libres/35-etiqueta.jpg | Remera Moncler con etiquetas colgando | sí | (nada) | (nada) |
| libres/36-etiqueta.jpg | Etiqueta con texto, sin marca conocida | sí | (nada) | (nada) |
| libres/37-etiqueta.jpg | Etiqueta blanca colgando de tela roja | no | (nada) | (nada) |
| libres/38-etiqueta.jpg | Buzo rojo con etiqueta blanca | no | (nada) | (nada) |
| libres/39-etiqueta.jpg | Etiqueta con instrucciones de lavado | no | (nada) | (nada) |
| libres/40-etiqueta.jpg | Etiqueta en camisa, primer plano | no | (nada) | (nada) |
