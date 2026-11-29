# Calibración del control de calidad de fotos

Generado por `node test/calibrar.mjs` el 2026-11-29.

## Set

- 31 fotos buenas: prendas reales de Unsplash (sobre superficies lisas y rayadas, en percha, puestas, calzado, ropa de niños) y 3 capturas reales de la vendedora sobre su tela rayada de fondo, con carteles (no se versionan).
- 175 fotos malas: variantes generadas por `test/generar-variantes.js` (movida, fuera de foco, oscura, quemada, torcida y cortada) y 1 foto mala de origen (la 13, desenfocada).
- Todas se miden a 512 px de lado mayor, con las mismas funciones que corren en la app (`src/fotos/analisis.js`).

## Umbrales elegidos

Criterio: entre las combinaciones de umbrales cuyas falsas alarmas combinadas (una foto buena que falla por cualquier control) no pasan del 10% (brief, sección 6.3), y que detectan hasta un 1% menos que la mejor, se elige la de menos falsas alarmas. Así queda margen para fotos reales.

| Control | Regla | Umbral |
|---|---|---|
| Movida o fuera de foco | nitidez (varianza del laplaciano en el 10% de bloques más nítidos) menor que; o direccionalidad del detalle menor que, si la nitidez es menor que | 380; 0,28 si nitidez < 1750 |
| Oscura | brillo medio menor que, o fracción de píxeles casi negros mayor que | 56 / 0,4 |
| Quemada | brillo medio mayor que; o fracción de píxeles casi blancos mayor que, si el brillo medio es mayor que | 216; 0,1 si brillo > 120 |

## Resultado con estos umbrales

| Variante | Fotos | Detectadas | Detección |
|---|---|---|---|
| movida | 29 | 29 | 100% |
| desenfocada | 29 | 28 | 97% |
| oscura | 29 | 29 | 100% |
| quemada | 29 | 28 | 97% |
| torcida | 29 | 5 | 17% |
| cortada | 29 | 2 | 7% |
| mala de origen (desenfocada) | 1 | 1 | 100% |

- **Detección total de los controles del MVP** (movida, fuera de foco, oscura, quemada): 115 de 117 (**98%**). Objetivo: 90% o más.
- **Falsas alarmas en fotos buenas:** 2 de 31 (**6%**). Objetivo: 10% o menos.
  - `20-percha-original-esperado-pasa.jpg`: quemada (nitidez 2814,95, brillo 172,76)
  - `24-calzado-original-esperado-pasa.jpg`: oscura (nitidez 5453,54, brillo 52,48)
- **Torcida y cortada** son opcionales en el MVP (sección 6.1) y no tienen un control propio: la tabla muestra cuántas caen igual por otro control. Quedan anotadas como mejora futura.

## Medidas de las fotos buenas

| Foto | Nitidez | Direccionalidad | Brillo | Casi negros | Casi blancos |
|---|---|---|---|---|---|
| 01-plano-liso | 1743 | 0,79 | 214,75 | 0 | 0,03 |
| 02-plano-liso | 4713,38 | 0,24 | 206,81 | 0 | 0,01 |
| 03-plano-liso | 5700,05 | 0,76 | 154,69 | 0,04 | 0 |
| 04-plano-liso | 793,06 | 0,33 | 58,48 | 0,22 | 0 |
| 05-plano-liso | 2678,97 | 0,73 | 63,66 | 0,25 | 0 |
| 06-plano-liso | 8538,66 | 0,72 | 159,29 | 0,05 | 0 |
| 07-plano-liso | 1982,08 | 0,88 | 210,1 | 0 | 0,02 |
| 08-plano-rayado | 7064,9 | 0,55 | 151,29 | 0 | 0 |
| 09-ninos | 1069,13 | 0,39 | 210,48 | 0 | 0 |
| 10-ninos | 5928,84 | 0,95 | 156,53 | 0,02 | 0,02 |
| 11-ninos | 3260,06 | 0,85 | 186,25 | 0 | 0 |
| 12-percha | 1174,33 | 0,84 | 159,92 | 0 | 0 |
| 14-percha | 3212,29 | 0,88 | 200,94 | 0,01 | 0,07 |
| 15-percha | 2661,87 | 0,66 | 199,13 | 0 | 0 |
| 16-percha | 1165,39 | 0,68 | 126,22 | 0,01 | 0 |
| 17-percha | 2100,4 | 0,32 | 200,56 | 0,05 | 0,07 |
| 18-percha | 1919,38 | 0,67 | 77,61 | 0,33 | 0 |
| 19-percha | 1302,02 | 0,43 | 83,61 | 0,38 | 0 |
| 20-percha | 2814,95 | 0,95 | 172,76 | 0 | 0,11 |
| 21-percha | 4013,19 | 0,98 | 83,65 | 0,17 | 0 |
| 22-calzado | 3650,99 | 0,94 | 133,42 | 0,06 | 0 |
| 23-calzado | 2356,55 | 0,99 | 102,86 | 0,01 | 0 |
| 24-calzado | 5453,54 | 0,82 | 52,48 | 0,38 | 0 |
| 25-calzado | 1247,82 | 0,95 | 94,51 | 0,01 | 0 |
| 26-puesta-hombre | 5314,12 | 0,9 | 70,79 | 0,06 | 0 |
| 27-puesta-hombre | 12647,94 | 0,94 | 89,08 | 0,03 | 0,01 |
| 28-puesta-hombre | 6513,92 | 0,53 | 91,59 | 0,14 | 0 |
| 29-puesta-mujer | 2917,64 | 0,49 | 125,05 | 0 | 0 |
| vendedora-1 | 5073,26 | 0,56 | 161,86 | 0,01 | 0,06 |
| vendedora-2 | 8630 | 0,98 | 113,81 | 0,02 | 0,12 |
| vendedora-3 | 8399,8 | 0,75 | 87,94 | 0,39 | 0 |

## Fotos de etiqueta

Una etiqueta de cerca no es una prenda: los renglones de texto tienen detalle en una sola dirección (como las rayas)
y una etiqueta blanca o negra llena la foto de píxeles muy claros u oscuros. Para el rol "etiqueta", la app usa solo
la nitidez general y el brillo medio (sin direccionalidad ni fracción de píxeles extremos). Ver `src/prendas.js`.

## Umbrales que tiene hoy la app (`src/fotos/analisis.js`)

Detección 98%, falsas alarmas 6%. Si estos números no coinciden con los de arriba, hay que copiar los umbrales elegidos a `UMBRALES`.
