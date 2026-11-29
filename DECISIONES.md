# Decisiones | Resale Studio

Registro de pedidos y decisiones del proyecto. Cada entrada tiene fecha, pedido reformulado, decisión tomada y archivos afectados. La especificación de referencia es el brief del proyecto, que se guarda fuera del repositorio porque contiene datos de la vendedora.

---

## 2026-11-29 | Arranque del proyecto

**Solicitado:** iniciar la construcción de la app a partir del brief: leer la especificación completa, validar los supuestos de la sección 0, proponer un plan para la etapa 1 (Base) y esperar aprobación antes de escribir código. Llevar un registro de pedidos y decisiones con el formato de la sección 11.

**Decisión:**
- Se leyó el brief completo y la guía de arranque, y se revisaron las 3 capturas de publicaciones de la vendedora.
- Hallazgos para validar con Lourdes (ver respuesta en el chat):
  - El rosa del logo muestreado de la captura del perfil es `#ECA2A7` a `#F5ABB9`, más claro que la semilla del brief (`#D98A95`). Ambos tienen el mismo tono; se propone mantener `#D98A95` como semilla porque genera un primario con mejor contraste.
  - Las dos historias de muestra usan cajas blancas con texto negro y un precio en caja oscura con texto turquesa, que no figuran en las plantillas de la sección 5. Se anota para la etapa 3 (Piezas).
  - Las capturas no están en la carpeta de fotos de prueba que indica el brief. Se propone moverlas ahí en la etapa 2 o 3.
  - La carpeta todavía no es un repositorio git.
- No se escribe código hasta que Lourdes confirme la sección 0 y apruebe el plan de la etapa 1.

**Archivos:** `DECISIONES.md` (nuevo).

---

## 2026-11-29 | Confirmación de la sección 0 y aprobación del plan de la etapa 1

**Solicitado:** confirmar los supuestos de la sección 0 con estos ajustes: semilla de color `#D98A95`; estilo de piezas vigente según la sección 5 (rosa claro, bordó y precio en rojo), con el estilo de cajas blancas y precio turquesa como plantilla alternativa; mover las capturas de la vendedora a la carpeta de fotos de prueba; inicializar git sin publicar nada; componentes M3 propios sin framework. Instalar dependencias y Playwright, sumar `vite-plugin-pwa` y `@material/material-color-utilities`, y versionar `package-lock.json`.

**Decisión:**
- Capturas movidas a la carpeta de fotos de prueba (excluida del repositorio por `.gitignore`).
- `git init` con rama `main`. No hay remoto ni publicación.
- La plantilla alternativa "cajas blancas, precio turquesa" queda pendiente para la etapa 3.

**Archivos:** `.gitignore`, `package.json`, `package-lock.json`.

---

## 2026-11-29 | Etapa 1: Base

**Solicitado:** construir la base de la app: PWA instalable, tokens M3, navegación responsive, barra de acciones, base de datos y copia de seguridad, verificado según la sección 11.

**Decisión:**
- **Stack:** HTML, CSS y JavaScript con módulos ES, sin framework. Vite 8 como build, con la ruta base del sitio de GitHub Pages (hoy `/resale-studio/`). Rutas con `#` para que funcionen en Pages sin configurar el servidor.
- **Color:** `scripts/generar-tokens.mjs` genera `css/tokens.css` con `@material/material-color-utilities` (esquema Tonal Spot, spec 2025, semilla `#D98A95`), en claro y oscuro con contraste estándar, medio y alto. Las paletas neutras se bajaron a croma 3 y 6 porque las superficies salían demasiado rosadas; el brief pide superficies casi neutras para que se vea la ropa. La librería 0.4 tiene imports sin extensión que Node no resuelve: se agregó `scripts/resolver-extensiones.mjs`, que solo se usa en desarrollo.
- **Tipografía:** Roboto Flex variable, solo los subconjuntos latino y latino extendido, copiada en `assets/fonts/` con su licencia OFL. La escala M3 está en `rem` para respetar el tamaño de letra del sistema. Label small se subió de 11 a 12 px para no tener textos de menos de 12 px.
- **Movimiento:** los springs de M3 Expressive (espaciales y de efectos, en tres velocidades) se convierten a curvas CSS `linear()` con su duración. Con `prefers-reduced-motion`, las duraciones pasan a 1 ms.
- **Íconos:** Material Symbols Rounded como trazados SVG. `scripts/generar-simbolos.mjs` incluye solo los íconos usados, sin fuente de íconos. Son decorativos (`aria-hidden`) y siempre van con texto o con `aria-label`.
- **Íconos de la PWA:** provisorios: un monograma sobre rosa (`scripts/generar-iconos.mjs`). Hoy es "RS", de Resale Studio.
- **Componentes:** botones (relleno, tonal, delineado, de texto y de peligro; tamaños S de 40 px y M de 56 px; al presionarlos, la forma pasa de redonda a esquinas medianas), botón de ícono de 48 px, grupo de botones conectados (con radios nativos para teclado y lector de pantalla; con 4 opciones en un ancho chico pasa a 2 x 2), campo de 56 px con etiqueta visible encima y error asociado, chips, tarjetas, listas segmentadas, estado vacío con forma orgánica, indicador de carga que cambia de forma, progreso lineal, diálogo sobre `<dialog>` nativo (de pantalla completa en compact) y snackbar con acción.
- **Botones:** el orden del DOM coincide con el visual: secundario primero y primario último, a la derecha. En compact, las acciones de cada pantalla van en una barra fija sobre la navegación. Con dos botones, se reparten el ancho, sin íconos y con el texto partido en dos líneas si no entra (nunca cortado con puntos suspensivos). En medium y más, las acciones se alinean a la derecha.
- **Navegación:** barra inferior en compact; riel desde 600 px; riel expandido con texto desde 1200 px. Lista y detalle lado a lado desde 840 px (Inventario, Contactos y Más). Al navegar, el foco va al título de la pantalla o del detalle.
- **Pantallas:** Tanda (avance, prendas con lo que les falta y recordatorio de copia), Inventario (buscador, filtro de estado y detalle), Contactos (buscador y ficha), Más (Resumen, Ajustes, Copia de seguridad, Almacenamiento y Ayuda). "Cargar prenda" y "Me consultaron" muestran por ahora en qué etapa llegan (2 y 5).
- **Base de datos:** `idb`, versión de esquema 1, con todos los almacenes de la sección 3. Fotos y piezas van como Blob en almacenes aparte. Se pide almacenamiento persistente al abrir, y en Almacenamiento se muestran el espacio usado y la protección.
- **Copia de seguridad:** un ZIP con `datos.json`, `fotos/` y `piezas/`, sin recomprimir, con JSZip cargado solo cuando se usa. La importación valida todo antes de tocar los datos. "Combinar" agrega lo que no existe y conserva los ajustes actuales; "Reemplazar" pide una segunda confirmación. Recordatorio en Tanda si hay datos y pasaron más de 30 días desde la última copia.
- **Ajustes:** tema (sistema, claro u oscuro), contraste (estándar, medio o alto) y formato de precio (`$25000` o `$25.000`). Se guardan solos y se aplican antes del primer pintado para evitar un destello.
- **PWA:** `vite-plugin-pwa` (Workbox) genera `sw.js` y `manifest.webmanifest`, con caché previa de la app, las tipografías y los íconos. Si hay una versión nueva, la app avisa con "Actualizar" en lugar de recargarse sola.
- **Verificación:** `test/verificar.mjs` corre sobre el build de producción. Captura 13 pantallas en 360, 390, 768, 1024 y 1440 px, en modo claro y oscuro. Controla axe-core (WCAG 2.2 AA), errores de consola, scroll horizontal, orden y rol de los botones, botones de igual ancho en la barra fija, textos al ancho completo, textos cortados o palabras partidas y áreas táctiles de 48 px. También hace la ida y vuelta de la copia (importar, exportar, borrar, reemplazar, combinar y archivo inválido) y prueba la app sin conexión. Las fotos de prueba son siluetas sintéticas: el set real de la sección 6.3 se arma en la etapa 2.
- **Correcciones encontradas al verificar:** textos de botones cortados en la barra fija a 360 px; título partido a mitad de palabra en 1024 px; separación faltante en las secciones de Más; foto del detalle demasiado grande en expanded; acciones de Copia y Almacenamiento que no iban en la barra fija en compact. Se agregaron controles automáticos para los dos primeros.

**Archivos:** `index.html`, `vite.config.js`, `package.json`, `src/` (`main.js`, `app.js`, `db.js`, `ajustes.js`, `copia.js`, `prendas.js`, `ui/`, `pantallas/`), `css/` (`tokens.css`, `fuentes.css`, `app.css`), `assets/fonts/`, `public/iconos/`, `scripts/`, `test/datos-prueba.mjs`, `test/verificar.mjs`, `README.md`.

---

## 2026-11-29 | Paleta neutra con color complementario y tipografía con más presencia

**Solicitado:** reducir el ruido visual de la interfaz. Reemplazar la paleta rosada por superficies blancas aptas para web, grises neutros, un color complementario al de la marca y colores de estado (atención, error, información y éxito), con el error claramente distinto del rosa de la marca. Cambiar Roboto Flex por una tipografía sans con más presencia visual, del estilo de Poppins.

**Decisión:**
- **Primario:** verde azulado `#00696A` (tono HCT 198), complementario del rosa del logo (tono HCT 6 a 14). Se usa en acciones principales, foco visible, progreso y prendas vendidas.
- **Rosa de la marca** (`#F5ABB9` como origen): queda como acento de selección (indicador de navegación, opción elegida en los grupos conectados, elemento elegido de una lista). No se usa para estados.
- **Neutros:** grises sin tinte (croma 0) y superficies blancas `#FFFFFF` en modo claro; `#131313` en oscuro.
- **Error:** bermellón (`#A8390C` en claro), con un tono bien distinto del rosa de la marca. Se usa solo para errores y acciones destructivas.
- **Estados extra** (tokens `--md-sys-color-warning`, `info` y `success`, con sus `on-` y `-container`): atención en ámbar, información en azul y éxito en verde. Los contenedores tienen croma bajo para no hacer ruido, y sus tonos suben con los niveles de contraste medio y alto.
- **Esquema:** se pasó de la spec 2025 a la 2021 de material-color-utilities, porque la 2025 genera contenedores muy saturados (cian y naranja intensos).
- **Uso semántico corregido:**
  - un dato que falta en una prenda es "atención", no error;
  - "Lista" y "Disponible" usan éxito; "Reservada" usa información; "Vendida" usa el primario;
  - el aviso de copia de seguridad va en ámbar con un botón relleno;
  - la pista de la barra de progreso es gris.
- **Tipografía:** Plus Jakarta Sans variable (200 a 800, latino y latino extendido, licencia OFL), incluida en la app. Se eligió frente a Poppins porque tiene una presencia parecida y se lee mejor en tamaños chicos (talles, precios, ayudas). Los títulos de pantalla pasan a peso 700. Se quitaron Roboto Flex y su paquete. Esto cambia lo que la sección 8 del brief pedía para la interfaz (Roboto Flex); las tipografías de las piezas (sección 5) no cambian.
- **Verificación:** sin fallas en 360, 390, 768, 1024 y 1440 px, modo claro y oscuro, y contraste medio y alto (axe-core, orden de botones, textos, áreas táctiles, copia de seguridad y uso sin conexión). Una corrida se cortó por un servidor de prueba que había quedado abierto en el puerto 4173. Se cerró y las dos corridas siguientes pasaron.

**Archivos:** `scripts/generar-tokens.mjs`, `css/tokens.css`, `css/fuentes.css`, `css/app.css`, `assets/fonts/` (Plus Jakarta Sans en lugar de Roboto Flex), `src/pantallas/mas.js`, `src/pantallas/tanda.js`, `index.html`, `vite.config.js`, `package.json`, `package-lock.json`.

---

## 2026-11-29 | Estilo visual tomado de las referencias (tarjeta principal, tarjetas y navegación flotante)

**Solicitado:** aplicar al sistema el estilo de dos referencias visuales (una app móvil oscura con tarjeta principal de color, métricas en tarjetas y navegación flotante, y un panel de escritorio con barra lateral, tarjeta de bienvenida con accesos rápidos y fila de métricas). Usar el color de la marca de la vendedora y ajustar el primario, porque el verde azulado se confundía con el verde de éxito. Títulos en una tipografía coherente con Plus Jakarta Sans, navegación en píldora con texto y modo claro u oscuro según el sistema.

**Decisión:**
- **Primario:** ciruela `#8B4773` (tono HCT 345), de la familia del rosa de la marca de la vendedora. Queda lejos del verde de éxito, del bermellón de error y del ámbar de atención. La tarjeta principal usa un ciruela más profundo (`#702F5B` en claro, `#8B4773` en oscuro) con texto blanco. Nuevos tokens: `fondo`, `tarjeta`, `tarjeta-alta`, `hero`, `on-hero` y `hero-acento`.
- **Títulos:** Plus Jakarta Sans en ExtraBold (800) con interletrado -0,02 em, que es la opción A que eligió Lourdes. La base de datos de diseño no tiene ninguna serif registrada para combinar con Plus Jakarta Sans; recomienda la misma familia en 800.
- **Superficies:** fondo de la app gris muy claro (`#F3F3F3`) con tarjetas blancas; en oscuro, `#131313` con tarjetas grafito. Tarjetas, filas de listas, métricas, campos y panel de detalle con esquinas de 20 a 32 px.
- **Navegación:**
  - compact: píldora flotante con ícono y texto, y el destino activo en rosa de marca;
  - medium: riel dentro de una tarjeta flotante;
  - expanded (desde 1200 px): barra lateral en tarjeta, con marca y el destino activo relleno en ciruela.
- **Tanda:**
  - tarjeta principal con el nombre de la tanda, la cantidad de prendas, el resumen de lo que falta, el progreso y "Cargar prenda" (botón blanco);
  - desde medium, accesos rápidos en círculo ("Completar pendientes" y "Me consultaron");
  - debajo, cuatro métricas del inventario (disponibles, reservadas, vendidas este mes y disponibles hace más de 30 días): 2 x 2 en compact y 4 en una fila desde expanded.
- **Excepción a la regla de la barra fija:** en Tanda, "Cargar prenda" vive en la tarjeta principal. En compact, la barra fija lleva solo "Completar pendientes" (cuando hay pendientes), para no repetir la acción. El resto de las pantallas mantiene la barra fija con el primario a la derecha.
- **Barra de acciones en compact:** flota sobre la píldora, con un degradado al color de fondo en lugar de una franja.
- **Verificación:** sin fallas en 360, 390, 768, 1024 y 1440 px, en claro y oscuro, con contraste medio y alto (axe-core, orden de botones, textos, áreas táctiles, copia de seguridad y uso sin conexión). Al revisar las capturas se corrigió el aviso de copia, que había perdido su color ámbar.

**Archivos:** `scripts/generar-tokens.mjs`, `css/tokens.css`, `css/app.css` (navegación nueva y capa "Estilo de la app"), `src/pantallas/tanda.js`, `src/ui/componentes.js`.

---

## 2026-11-29 | Cierre de la etapa 1

**Solicitado:** aprobar la etapa 1 (Base) con el estilo visual vigente y avanzar a la etapa 2 (Carga de prenda).

**Decisión:** la etapa 1 queda cerrada en el commit `597d487`. Antes de construir la etapa 2, se propone su plan y se pide permiso para descargar el set de fotos de prueba (sección 6.3).

**Archivos:** `DECISIONES.md`.

---

## 2026-11-29 | Etapa 2: Carga de prenda

**Solicitado:** aprobar el plan de la etapa 2 (carga de prenda: cámara, compresión, control de calidad, datos con sugerencias y lectura de etiqueta) y autorizar la descarga del set de fotos de prueba de bancos libres.

**Decisión:**
- **Set de prueba:** 40 fotos con Unsplash License (29 de prendas y 11 de etiquetas), elegidas desde las páginas públicas de búsqueda de Unsplash (sin fotos de Unsplash+), con autor, enlace y licencia en `test/fotos/FUENTES.md`. Pesan 19 MB, un poco más de lo estimado (10 a 15 MB). No se usó el buscador interno de Unsplash porque no es una API pública. La lista queda versionada en `test/fuentes-fotos.json`; las fotos no se suben (`test/fotos/` en `.gitignore`).
- **Variantes:** `test/generar-variantes.js` crea 174 variantes malas (movida, fuera de foco, oscura, quemada, torcida y cortada) con el resultado esperado en el nombre. La foto 13 viene desenfocada de origen y se cuenta como mala.
- **Control de calidad** (`src/fotos/analisis.js`, funciones puras que usan la app y la calibración):
  - nitidez: varianza del laplaciano en el 10% de bloques más nítidos, así un fondo liso no parece movido;
  - direccionalidad del detalle, para las fotos movidas;
  - brillo medio y fracción de píxeles casi negros o casi blancos.
- **Calibración** (`test/calibracion.md`): 98% de las variantes malas detectadas y 6% de falsas alarmas en 31 fotos buenas, dentro del objetivo del brief (90% / 10%). Ajustes que salieron de las pruebas:
  - la direccionalidad solo cuenta si la nitidez general no es alta, porque las rayas (la tela de fondo de la vendedora) tienen detalle en una sola dirección;
  - los píxeles casi blancos solo cuentan si la foto es clara en general, porque la captura real de la vendedora sobre su tela rayada daba falsa alarma de "quemada";
  - las 3 capturas de la vendedora se suman a las fotos buenas;
  - se elige la combinación de umbrales con menos falsas alarmas entre las que detectan casi lo mismo, para dejar margen con fotos reales.
- **Torcida y cortada** (opcionales en el MVP): no tienen control propio. Se detectan el 17% y el 7%; quedan como mejora futura.
- **Etiquetas:** solo nitidez general y brillo medio. El texto tiene detalle en una sola dirección y una etiqueta blanca o negra llena la foto de píxeles extremos; con las reglas de prendas, las etiquetas daban "movida" o "quemada" y el OCR no arrancaba.
- **Procesamiento:**
  - en un worker con OffscreenCanvas, o en la página si el navegador no lo soporta;
  - orientación EXIF, ajuste automático suave (niveles por percentiles y balance de blancos limitado a ±8%), que se puede desactivar en Ajustes;
  - foto de 2160 px de lado mayor en WebP (o JPEG) a 0,85, más una miniatura de 480 px para las listas. Ejemplo medido: 97 KB la foto y 6 KB la miniatura.
- **OCR:**
  - Tesseract.js 7 con español e inglés (modelos `best_int`, 5 MB), copiado a `public/tesseract/` y servido por la app;
  - no se baja al instalar: el service worker lo guarda la primera vez que se lee una etiqueta, y los idiomas quedan en el navegador;
  - lectura en tres pasadas (1600 px, 800 px y modo de texto disperso), usando solo las palabras con confianza de 70 o más;
  - la resolución se fija en 300 dpi.
- **Extracción** (`src/ocr/extraer.js`):
  - marca: parecido con las marcas que ella usó más 70 marcas frecuentes en Argentina; las marcas de 3 letras o menos solo con coincidencia exacta; gana la marca más larga;
  - talle: con contexto (TALLE, SIZE, T., ARG, EUR), infantil (8 años, 6 meses), único o letras sueltas;
  - un "5" con contexto de talle se descarta, porque suele ser una "S" mal leída;
  - por debajo de 0,8 de confianza no se sugiere nada.
- **Acierto del OCR** (`test/ocr.md`): en 24 etiquetas sintéticas, 96% de marcas y 88% de talles bien sugeridos, **sin ninguna sugerencia equivocada**. En 11 etiquetas reales, 9 resultados correctos y 0 equivocados; en las otras 2 (Gap y Zara sobre tela con textura) no sugiere nada. En el navegador, una etiqueta se leyó en 1 segundo.
- **Flujo de carga** (`src/pantallas/cargar.js`):
  - 5 pasos con indicador: foto principal, etiqueta, fotos extra, datos y revisión;
  - con la primera foto se crea la prenda en borrador y, si no hay, la tanda (para el domingo siguiente);
  - cada paso se guarda solo, y al reabrir la app se sigue en la carga a medias;
  - si la foto falla: "Sacar otra" o "Usar igual", con el aviso arriba de la foto;
  - la etiqueta se lee en segundo plano y aparece como "Leído en la etiqueta: …"; nunca se completa sola.
- **Datos:**
  - campos con etiqueta visible y autoguardado;
  - sugerencias de nombres, marcas y destacados por frecuencia;
  - precio con teclado numérico, que acepta "25.000" y avisa junto al campo si hay letras;
  - categoría y condición en grupos de botones;
  - hasta 2 destacados, con la opción de agregar uno propio.
- **Autoguardado:** una actualización de la prenda lee y escribe en la misma transacción, y las escrituras de la pantalla de datos van en fila. La verificación encontró que dos guardados simultáneos se pisaban con datos viejos.
- **"Completar pendientes"** (`#/pendientes`): lleva al próximo dato que falta, con el foco en ese campo, prenda por prenda. Las tarjetas de la tanda abren la carga de esa prenda.
- **Medición del tiempo** (`src/tiempo.js`): segundos activos por prenda, sin contar pausas de más de 2 minutos. Incluye un resumen en Más, la exportación a CSV con ";" para Excel en español y un interruptor en Ajustes.
- **`sugerirDestacados(prenda, foto)`** en `src/sugerencias.js`: punto de extensión para IA. Hoy devuelve los destacados más usados para ese tipo de prenda.
- **Copia de seguridad:** cada registro guarda varios archivos (foto y miniatura). Importa también las copias con el formato de la etapa 1.
- **Router:** rutas con parámetros (`?campo=precio`). Si la pantalla ya puso el foco en un campo, el router no lo mueve al título.
- **Verificación:**
  - `test/verificar-carga.mjs` hace el flujo completo con fotos reales en 390 px claro y 1024 px oscuro, con axe-core, controles de diseño y aserciones de cada paso: sin fallas;
  - `test/verificar.mjs` (5 anchos, claro y oscuro): sin fallas;
  - durante la verificación se corrigieron:
    - el resultado viejo que seguía visible mientras se procesaba otra foto;
    - el foco que el router sacaba del campo pendiente;
    - el aviso de calidad tapado por la barra en compact;
    - el precio que se perdía al redibujar;
    - la carrera entre guardados;
    - el aviso de Tesseract en la consola.
- **Pendiente para la etapa 3:** la vista previa de las piezas en la revisión.

**Archivos:** `src/fotos/` (`analisis.js`, `nucleo.js`, `procesar.js`, `procesar.worker.js`), `src/ocr/` (`extraer.js`, `leer.js`, `preparar.js`, `ocr.js`), `src/pantallas/cargar.js`, `src/pantallas/pendientes.js`, `src/pantallas/tanda.js`, `src/pantallas/mas.js`, `src/prendas.js`, `src/sugerencias.js`, `src/tiempo.js`, `src/copia.js`, `src/app.js`, `css/app.css`, `vite.config.js`, `package.json`, `scripts/copiar-tesseract.mjs`, `test/` (`fuentes-fotos.json`, `descargar-fotos.mjs`, `generar-variantes.js`, `calibrar.mjs`, `calibracion.md`, `probar-ocr.mjs`, `ocr.md`, `chequeos.mjs`, `verificar-carga.mjs`, `verificar.mjs`), `README.md`, `.gitignore`.

---

## 2026-11-29 | README del proyecto como caso de estudio (Resale Studio)

**Solicitado:** reemplazar el README técnico por el README de caso de estudio redactado por Lourdes (proyecto presentado como "Resale Studio", repositorio `lpedaci/resale-studio`). Antes, pasar a "Cómo correrlo" los datos técnicos del README anterior que no estuvieran en el nuevo, y hacer coincidir "Arquitectura", "Cómo correrlo" y la tabla de "Estado" con el proyecto real. Sin commit ni push hasta su confirmación.

**Decisión:**
- `README.md` toma el contenido del borrador. Fuera de las tres secciones pedidas, el texto es idéntico al borrador. Se borró `README-nuevo.md`.
- **Arquitectura:**
  - se sumaron las capas que faltaban: tipografía (Plus Jakarta Sans), íconos (Material Symbols como SVG) y procesamiento de fotos en un Web Worker;
  - se precisaron versiones (Vite 8, Tesseract.js 7) y el formato de las fotos;
  - Piezas y Compartir figuran como pendientes (etapas 3 y 4), y la demo como todavía no publicada;
  - el árbol de carpetas refleja lo que existe hoy (no hay `docs/`; `src/piezas/` y `src/crm/` llegan en las etapas 3 y 5);
  - se agregaron `src/pantallas/`, `scripts/`, `assets/fonts/`, `public/iconos/` y el brief.
- **Estado:** etapa 1 terminada; etapa 2 terminada y en revisión; etapas 3 a 6 pendientes. Se sumaron los resultados medidos de calibración y OCR con enlace a sus informes.
- **Cómo correrlo:**
  - Node.js 20.19 o superior (o 22.12 o superior), que es lo que exige Vite 8;
  - URL de desarrollo con la ruta base de ese momento;
  - build y preview, y la copia de Tesseract a `public/tesseract/`;
  - `npm test` no existía: se reemplazó por `npm run verificar` (después de `npm run build`);
  - se pasaron del README anterior las pruebas de fotos y OCR, los scripts de generación y la regla de privacidad de las fotos de prueba;
  - la instalación en el celular queda para cuando la demo esté publicada.
- **Diferencias encontradas fuera de las tres secciones, sin tocar y señaladas a Lourdes para que decida:**
  - la ruta base del build y del manifest no coincidía con el repositorio `resale-studio`: la demo de GitHub Pages no habría cargado;
  - el README dice que la identidad y la marca de la vendedora se mantienen en reserva, pero el repositorio la nombraba en el brief, en la guía de arranque, en `DECISIONES.md`, en la descripción de `index.html` y en el manifest;
  - Créditos menciona Roboto Flex (hoy la interfaz usa Plus Jakarta Sans), fotos de Pexels (solo se usó Unsplash) y `docs/FUENTES.md` y `LICENSE`, que no existen;
  - Accesibilidad menciona una revisión con TalkBack y el texto alternativo de las piezas, que todavía no están hechos;
  - la demo todavía no tiene datos ni fotos de ejemplo.

**Archivos:** `README.md` (reemplazado), `README-nuevo.md` (borrado), `DECISIONES.md`.

---

## 2026-11-29 | Preparación para publicar: nombre, privacidad de la vendedora, créditos y demo

**Solicitado:** dejar el proyecto listo para publicarlo:
- renombrarlo a "Resale Studio" con la ruta base `/resale-studio/`;
- sacar toda mención a la vendedora de lo que se sube, con el brief y la guía de arranque en una carpeta privada fuera del repositorio;
- revisar el historial de git y prever uno limpio;
- completar los créditos (tipografías y fotos de Unsplash), crear `docs/FUENTES.md` y `LICENSE`;
- marcar como planificado lo que todavía no existe y sumar datos de ejemplo para la demo.

Sin commit ni push hasta su confirmación.

**Decisión:**
- **Nombre y ruta:** "Resale Studio" en la interfaz, el título, el manifest y el paquete. La ruta base de Vite y el `id`, `start_url` y `scope` del manifest pasan a `/resale-studio/`. También se renombran:
  - la base de datos (`resale-studio`);
  - la preferencia de apariencia en localStorage;
  - la caché de Tesseract;
  - el identificador y el nombre de las copias de seguridad;
  - el CSV de tiempos.

  Las copias hechas antes de este cambio ya no se pueden importar; no hay usuarias reales todavía.
- **Ícono provisorio:** monograma "RS".
- **Privacidad de la vendedora:**
  - el brief, la guía de arranque y las 3 capturas de sus publicaciones se movieron a `privado/` (en `.gitignore`);
  - el código, los comentarios, las pruebas, los informes, el README y este registro la mencionan como "la vendedora" o "la usuaria";
  - la calibración usa sus capturas si `privado/fotos-vendedora/` existe y figuran como "vendedora-1" a "vendedora-3";
  - los datos de prueba tenían dos usuarios reales de Instagram (tomados de su lista de seguidores) y sus nombres: se reemplazaron por inventados.
- **Búsqueda final** del nombre de la marca de la vendedora y de su usuario de Instagram (en minúsculas y mayúsculas, en el contenido y en los nombres de archivo): sin resultados en lo que se sube al repositorio ni en el resto del proyecto, salvo `privado/` y las carpetas que se generan o se instalan (`node_modules/`, `dist/`, `public/tesseract/`).
- **Historial de git:** los 4 commits anteriores contienen menciones a la vendedora. Antes de cualquier push se arma un historial nuevo con un solo commit inicial (rama huérfana) y se borra el anterior. No se hizo todavía porque implica un commit: queda pendiente de confirmación.
- **Créditos:**
  - tipografías: Plus Jakarta Sans en la interfaz; DM Serif Display, Dancing Script y Oswald para las plantillas (etapa 3), todas con SIL Open Font License 1.1;
  - íconos: Material Symbols Rounded, con licencia Apache 2.0;
  - fotos: solo Unsplash.
- **`docs/FUENTES.md`:** autor, enlace y licencia de las 6 fotos de la demo y de las 40 del set de prueba. Lo genera `scripts/generar-ejemplo.mjs`.
- **`LICENSE`:** MIT, 2026, Lourdes Pedaci.
- **Textos que no eran ciertos:** en Accesibilidad, la revisión con TalkBack y el texto alternativo de las piezas figuran como "planificado". La nota de la demo explica dónde cargar los datos de ejemplo.
- **Datos de ejemplo:**
  - en Más > Datos de ejemplo hay un botón "Cargar datos de ejemplo";
  - carga 6 prendas inventadas (3 en la tanda en curso, una de ellas incompleta; 3 publicadas antes: disponible, reservada y vendida), 3 contactos inventados, 3 consultas y 1 venta;
  - las fotos son 6 de Unsplash a 1080 px en WebP (360 KB en total), en `public/ejemplo/`, con crédito en la misma pantalla;
  - todo queda marcado como ejemplo, y "Borrar datos de ejemplo" lo saca sin tocar lo que cargó la usuaria (verificado).
  - Esto cambia una regla del brief: las fotos de prueba no se usaban en la app publicada. Estas 6 se publican con licencia y crédito, por pedido de Lourdes.
- **Verificación:** las dos verificaciones dan sin fallas.
  - `test/verificar.mjs`: 14 pantallas en 5 anchos, claro y oscuro, con la nueva pantalla de datos de ejemplo, el manifest con el nombre nuevo y el uso sin conexión con la ruta nueva.
  - `test/verificar-carga.mjs`: el flujo de carga, más cargar y borrar los datos de ejemplo en 1440 px claro y 390 px oscuro.
  - La calibración da el mismo resultado (98% de detección, 6% de falsas alarmas).
- **Pendiente de decisión:** los barrios por defecto del texto del posteo (`src/ajustes.js`) son los de la bio de la vendedora. No la nombran, pero combinados con otros datos podrían ayudar a identificarla.

**Archivos:** `index.html`, `vite.config.js`, `package.json`, `package-lock.json`, `src/db.js`, `src/ajustes.js`, `src/app.js`, `src/copia.js`, `src/pantallas/mas.js`, `src/ejemplo/` (nuevo), `css/app.css`, `css/tokens.css`, `scripts/` (`generar-tokens.mjs`, `generar-iconos.mjs`, `generar-ejemplo.mjs` nuevo), `public/iconos/`, `public/ejemplo/` (nuevo), `test/` (`calibrar.mjs`, `calibracion.md`, `datos-prueba.mjs`, `verificar.mjs`, `verificar-carga.mjs`), `docs/FUENTES.md` (nuevo), `LICENSE` (nuevo), `README.md`, `.gitignore`, `DECISIONES.md`. Movidos a `privado/` (fuera del repositorio): el brief, la guía de arranque y las capturas de la vendedora.
