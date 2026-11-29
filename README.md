# Resale Studio

**Herramienta local-first para que vendedoras de moda circular preparen y publiquen sus prendas en Instagram en minutos, y lleven el seguimiento de consultas y ventas.**

App web progresiva (PWA), instalable en el celular, que funciona sin conexión y guarda todos los datos en el dispositivo.

[Ver la demo](https://lpedaci.github.io/resale-studio/) · [Caso de estudio](#caso-de-estudio) · [Decisiones de diseño](DECISIONES.md)

![Material 3 Expressive](https://img.shields.io/badge/Design%20system-Material%203%20Expressive-6750A4)
![WCAG 2.2 AA](https://img.shields.io/badge/Accesibilidad-WCAG%202.2%20AA-2E7D32)
![PWA](https://img.shields.io/badge/PWA-offline%20first-1F5FA8)
![Local-first](https://img.shields.io/badge/Datos-100%25%20en%20el%20dispositivo-4A1F24)

> Para recorrer la app con contenido, en **Más > Datos de ejemplo** podés cargar prendas y contactos inventados, con fotos libres de Unsplash. Lo que cargues queda solo en tu navegador.

<!-- Captura principal: reemplazar por docs/capturas/portada.png -->

---

## Índice

1. [Caso de estudio](#caso-de-estudio)
2. [Usuaria y caso de uso](#usuaria-y-caso-de-uso)
3. [La solución](#la-solución)
4. [Proceso y flujo de trabajo](#proceso-y-flujo-de-trabajo)
5. [Decisiones de diseño](#decisiones-de-diseño)
6. [Accesibilidad](#accesibilidad)
7. [Privacidad](#privacidad)
8. [Arquitectura](#arquitectura)
9. [Métricas y estado](#métricas-y-estado)
10. [Cómo correrlo](#cómo-correrlo)
11. [Créditos](#créditos)

---

## Caso de estudio

### Contexto

Muchas personas venden ropa usada o nueva desde una cuenta de Instagram, con historias y posteos de cada prenda. Es un trabajo artesanal y repetitivo: cada prenda pasa por los mismos pasos, y casi todo se hace a mano desde el celular.

Este proyecto parte de un caso real: una vendedora de moda circular de Buenos Aires que publica una tanda de 5 a 10 prendas por semana. Su identidad y su marca se mantienen en reserva; participó con su consentimiento.

### Problema

Por cada prenda, la vendedora:

1. adecua la ropa (lavar, planchar, acomodar);
2. saca la foto, siempre sobre el mismo fondo;
3. revisa que la foto sirva;
4. diseña cada historia con carteles de nombre, marca, precio, talle y un dato destacado;
5. escribe el texto del posteo;
6. publica, y después responde consultas por mensaje directo o WhatsApp.

Como lo hace en ratos sueltos, **preparar una tanda le lleva la semana entera**. Las consultas quedan dispersas en los chats, sin registro de quién preguntó por qué ni de qué talles busca cada clienta.

### Pregunta de diseño

> ¿Cómo podríamos reducir el tiempo de preparación de cada prenda, sin que la vendedora pierda su estilo visual ni el control sobre lo que publica?

---

## Usuaria y caso de uso

### Usuaria principal

| | |
|---|---|
| **Quién es** | Vendedora independiente de moda circular. Trabaja sola, desde el celular (Android). |
| **Contexto de uso** | Ratos cortos a lo largo de la semana, muchas veces con una sola mano. |
| **Herramientas actuales** | Cámara del celular, una app de edición para los carteles, Instagram y WhatsApp. |
| **Lo que valora** | Que sus publicaciones se reconozcan como suyas, no perder tiempo, no depender de nadie. |
| **Lo que no quiere** | Pagar suscripciones, crear cuentas ni aprender una herramienta compleja. |

### Trabajo a resolver (Jobs to Be Done)

> Cuando tengo prendas nuevas para vender, quiero dejarlas listas para publicar con mi estilo en pocos minutos, para poder subir la tanda de la semana sin que me ocupe todos los días.

> Cuando alguien me consulta por una prenda o me dice qué talle busca, quiero anotarlo en segundos, para avisarle cuando entre algo para esa persona.

### Caso de uso principal: preparar y publicar la tanda de la semana

| | |
|---|---|
| **Actor** | Vendedora |
| **Precondición** | La app está instalada en el celular. |
| **Disparador** | Tiene una prenda lista para fotografiar. |

**Flujo principal**
1. Abre la app y toca "Cargar prenda".
2. Saca la foto de la prenda. La app revisa si está movida u oscura y, si hace falta, le propone sacar otra.
3. Saca la foto de la etiqueta. La app lee la marca y el talle, y los propone como sugerencia.
4. Confirma las sugerencias, carga el precio y elige un dato destacado.
5. La app genera la historia, la portada del feed y el texto del posteo con su estilo.
6. Repite con las demás prendas durante la semana, en sesiones cortas.
7. El día de publicación, abre la cola de la tanda y comparte cada pieza a Instagram en orden.

**Flujos alternativos**
- **Carga rápida:** en el paso 2 guarda solo la foto y completa el resto otro día. La app le muestra qué le falta a cada prenda.
- **Foto que no pasa el control:** la puede usar igual.
- **Sin Compartir en el navegador:** descarga las piezas o la tanda completa en un ZIP.

**Poscondición:** las prendas quedan como publicadas en el inventario, listas para registrar consultas, reservas y ventas.

### Casos de uso secundarios

- Registrar una consulta en segundos ("Me consultaron").
- Reservar o vender una prenda y generar la historia "VENDIDO".
- Recibir un aviso cuando entra una prenda que coincide con lo que busca una clienta, y abrir su chat con el mensaje armado.
- Exportar e importar una copia de seguridad.

---

## La solución

| Función | Qué resuelve |
|---|---|
| **Tanda de la semana** | Se arma de a poco: cada vez que abre la app, ve qué le falta a cada prenda y sigue desde ahí. |
| **Control de calidad de fotos** | Detecta fotos movidas, oscuras o quemadas antes de diseñar nada. |
| **Lectura de etiquetas** | Propone marca y talle a partir de la foto de la etiqueta. Nunca completa los datos sola. |
| **Piezas automáticas** | Historias (9:16), portada del feed (4:5), portada de anuncio y texto del posteo, con plantillas que reproducen su estilo. Los carteles se pueden mover con el dedo. |
| **Cola de publicación** | Comparte cada pieza a Instagram desde el menú del celular, en el orden de la tanda. |
| **Inventario** | Estados disponible, reservada, vendida y retirada, con historias "VENDIDO" y "RESERVADO". |
| **CRM liviano** | Contactos, consultas, reservas, ventas y talles que busca cada persona. |
| **Avisos de coincidencia** | Al cargar una prenda, muestra quién la busca y abre su chat de Instagram o WhatsApp. La app no envía nada sola. |
| **Medición del tiempo** | Registra los minutos activos por prenda, para comparar con la situación inicial. |

<!-- Capturas por pantalla: docs/capturas/ (mobile, tablet y desktop, modo claro y oscuro) -->

---

## Proceso y flujo de trabajo

El proyecto siguió un proceso de diseño centrado en la usuaria, con desarrollo asistido por IA y verificación automática en cada cambio.

```
Descubrimiento → Definición → Diseño → Construcción asistida → Verificación → Validación con la usuaria
```

### 1. Descubrimiento

- **Observación del contenido publicado:** se relevó el formato de sus historias y posteos (composición, jerarquía de los carteles, colores, tipografías, texto) para que las plantillas reproduzcan su estilo.
- **Conversación con la usuaria:** cuánto tarda, en qué momentos trabaja, por dónde recibe consultas, qué dispositivo usa.
- **Análisis de restricciones:** su tipo de cuenta de Instagram no permite publicar historias por API, lo que descartó la publicación automática y llevó a un flujo de "compartir en orden".

### 2. Definición

- Problema, pregunta de diseño, Jobs to Be Done y caso de uso principal.
- Alcance del MVP y lo que queda afuera (publicación automática, lectura de mensajes, pagos, varias usuarias).
- Métricas de éxito (ver [Métricas y estado](#métricas-y-estado)).

### 3. Diseño

- **Sistema de diseño:** Material Design 3 Expressive, con color generado a partir del rosa de la marca, superficies casi neutras para que la ropa sea protagonista, y modos claro, oscuro y de alto contraste.
- **Responsive por clases de ventana de M3:** barra de navegación inferior en compact; riel de navegación en medium; lista y detalle lado a lado en expanded.
- **Especificación escrita (brief):** cada pantalla, flujo, estado y regla quedó documentada antes de construir.

### 4. Construcción asistida por IA

- El código se construyó con **Claude Code** a partir del brief, por etapas, con aprobación de la diseñadora al cierre de cada una.
- Cada pedido y decisión quedó registrado en [`DECISIONES.md`](DECISIONES.md), reformulado como "Solicitado" y "Decisión", a modo de registro de decisiones de diseño.
- La dirección de diseño, los criterios de aceptación y la revisión de cada entrega fueron humanos.

### 5. Verificación continua

Después de cada cambio:
- capturas automáticas con Playwright en 360, 390, 768, 1024 y 1440 px, en modo claro y oscuro;
- chequeo de accesibilidad con axe-core;
- control de errores en la consola, de scroll horizontal y del orden de los botones;
- prueba del flujo completo de una tanda con datos de prueba.

### 6. Validación con la usuaria

- Prueba real: la vendedora arma una tanda completa con la app durante una semana.
- Comparación del tiempo por prenda con la situación inicial y ajustes según su experiencia.

---

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| **Local-first, sin servidor ni cuentas** | La usuaria no quiere registrarse ni pagar; sus contactos son datos personales de terceros. Todo queda en su celular. |
| **Sin IA generativa paga** | Su formato es muy repetitivo: las plantillas resuelven los carteles y el texto. Control de calidad y lectura de etiquetas corren en el dispositivo, gratis y sin enviar fotos a terceros. |
| **La app sugiere, la persona decide** | Ninguna lectura automática completa un dato sola, y la app nunca escribe a nadie: abre el chat y ella decide. Mantiene el control y la confianza. |
| **Pensada para ratos cortos** | Guardado automático en cada paso y carga rápida de un minuto, porque trabaja en momentos sueltos durante la semana. |
| **Su estilo, no un estilo genérico** | Las plantillas reproducen su forma de publicar, para que sus seguidoras reconozcan las piezas. |
| **Botón primario a la derecha, secundario a la izquierda** | Orden consistente en todas las filas de acciones; en el celular, en una barra fija al alcance del pulgar. |
| **Los textos usan todo el ancho de su contenedor** | Lectura más cómoda en pantallas chicas y carteles sin espacio desaprovechado. |
| **Compartir en lugar de publicar** | Su tipo de cuenta no permite publicar historias por API; el menú Compartir de Android lleva cada pieza directo a Instagram. |

El registro completo está en [`DECISIONES.md`](DECISIONES.md).

---

## Accesibilidad

Objetivo: **WCAG 2.2 nivel AA**.

- Contraste de 4,5:1 en texto y de 3:1 en componentes, en los modos claro, oscuro y de alto contraste.
- Áreas táctiles de 48 x 48 px como mínimo y acciones principales al alcance del pulgar.
- Navegación completa con teclado en tablet y computadora, con foco visible.
- Etiquetas visibles en todos los campos y errores asociados (`aria-describedby`, `aria-invalid`).
- Estados (disponible, reservada, vendida) con ícono y texto, nunca solo con color.
- Respeta el tamaño de letra del sistema y `prefers-reduced-motion`.
- Texto alternativo sugerido para cada pieza generada, listo para pegar en Instagram (planificado, con las piezas en la etapa 3).
- Verificación automática con axe-core en cada cambio.
- Revisión manual con teclado y con el lector de pantalla de Android (TalkBack) al cierre de cada etapa (planificado).

---

## Privacidad

- Las fotos y los datos (prendas, contactos, consultas, ventas) se guardan solo en el dispositivo, en IndexedDB.
- No hay servidor, analítica ni cookies de terceros.
- Lo único que sale del dispositivo es lo que la usuaria comparte o exporta.
- Copia de seguridad en un archivo ZIP que guarda ella.

---

## Arquitectura

| Capa | Tecnología |
|---|---|
| App | HTML, CSS y JavaScript con módulos ES, sin framework; componentes propios sobre tokens de M3 |
| Build | Vite 8 |
| Instalación y modo sin conexión | PWA con `vite-plugin-pwa` (Workbox). La app, las tipografías y los íconos quedan guardados al instalarla; el motor de lectura de etiquetas se guarda la primera vez que se usa |
| Datos | IndexedDB con `idb`; fotos como Blob (foto de 2160 px en WebP y miniatura de 480 px) |
| Color | Tokens de M3 generados con `@material/material-color-utilities` (script de desarrollo) |
| Tipografía de la interfaz | Plus Jakarta Sans, incluida en la app |
| Íconos | Material Symbols Rounded, como SVG incluidos en la app |
| Fotos | Web Worker con OffscreenCanvas: orientación, control de calidad calibrado, ajuste automático y compresión |
| Lectura de etiquetas | Tesseract.js 7 (español e inglés), en el dispositivo y sin conexión |
| Piezas | Canvas 2D en el dispositivo (etapa 3, pendiente) |
| Copia de seguridad y descarga | JSZip |
| Compartir | Web Share API con archivos (etapa 4, pendiente) |
| Pruebas | Playwright, axe-core y sharp |
| Publicación de la demo | GitHub Pages, sitio estático (todavía no publicada) |

```
resale-studio/
├── index.html
├── vite.config.js          (build, PWA y service worker)
├── src/
│   ├── main.js, app.js     (arranque y rutas)
│   ├── db.js, copia.js     (IndexedDB y copia de seguridad)
│   ├── prendas.js          (tandas, prendas y carga)
│   ├── sugerencias.js      (sugerencias por frecuencia y punto de extensión para IA)
│   ├── tiempo.js           (medición del tiempo por prenda)
│   ├── ejemplo/            (datos de ejemplo de la demo)
│   ├── fotos/              (compresión y control de calidad, en un worker)
│   ├── ocr/                (lectura de etiquetas y extracción de marca y talle)
│   ├── pantallas/          (Tanda, Cargar prenda, Inventario, Contactos, Más)
│   └── ui/                 (componentes M3, diálogos, avisos e íconos)
├── css/                    (tokens, tipografías y estilos)
├── assets/fonts/           (Plus Jakarta Sans)
├── public/
│   ├── iconos/             (íconos de la PWA)
│   └── ejemplo/            (fotos de la demo, de Unsplash)
├── scripts/                (generación de tokens, íconos y fotos de la demo; copia de Tesseract)
├── test/                   (verificación, calibración de fotos y acierto del OCR)
├── docs/FUENTES.md         (autor, enlace y licencia de cada foto)
├── DECISIONES.md
├── LICENSE
└── README.md
```

Las carpetas `src/piezas/` (plantillas y render) y `src/crm/` (contactos, consultas y coincidencias) se suman en las etapas 3 y 5.

---

## Métricas y estado

### Métricas de éxito

| Métrica | Situación inicial | Con la app |
|---|---|---|
| Minutos activos por prenda | *A medir* | *A medir* |
| Días entre la primera prenda cargada y la tanda publicada | Alrededor de 7 | *A medir* |
| Piezas publicadas sin retoques fuera de la app | No aplica (hoy diseña en otra app) | *A medir* |
| Consultas registradas que terminan en venta | Sin registro | *A medir* |

### Estado

| Etapa | Estado |
|---|---|
| 1. Base: PWA, sistema de diseño, navegación, datos y copia de seguridad | Terminada |
| 2. Carga de prenda: cámara, control de calidad, lectura de etiquetas | Terminada, en revisión |
| 3. Piezas: plantillas y texto del posteo | Pendiente |
| 4. Tanda y cola de publicación | Pendiente |
| 5. Inventario y CRM | Pendiente |
| 6. Prueba real con la usuaria | Pendiente |

Resultados medidos en la etapa 2 con fotos de prueba: el control de calidad detecta el 98% de las fotos movidas, fuera de foco, oscuras o quemadas, con 6% de falsas alarmas ([`test/calibracion.md`](test/calibracion.md)); la lectura de etiquetas sugiere bien el 96% de las marcas y el 88% de los talles, sin sugerencias equivocadas ([`test/ocr.md`](test/ocr.md)).

---

## Cómo correrlo

Requisitos: Node.js 20.19 o superior (o 22.12 o superior), que es lo que pide Vite 8, y npm.

```bash
git clone https://github.com/lpedaci/resale-studio.git
cd resale-studio
npm install
npm run dev        # http://localhost:3000/resale-studio/
```

Build de producción:

```bash
npm run build      # sitio estático en dist/
npm run preview    # http://localhost:4173/resale-studio/
```

Antes de `dev` y de `build` se copia Tesseract (motor e idiomas) de `node_modules` a `public/tesseract/`. Esa carpeta no se versiona.

### Pruebas

```bash
npx playwright install chromium
npm run build
npm run verificar        # 5 anchos, claro y oscuro: capturas, axe-core, orden de botones, textos, copia de seguridad y modo sin conexión
```

El informe queda en `test/capturas/informe.md`.

Pruebas de fotos y de lectura de etiquetas. Necesitan el set de fotos de prueba, que se baja aparte:

```bash
npm run fotos-prueba     # baja las fotos libres (Unsplash) a test/fotos/libres/ y escribe FUENTES.md
npm run variantes        # genera variantes malas: movida, oscura, quemada, torcida, cortada
npm run calibrar         # calibra el control de calidad y escribe test/calibracion.md
npm run probar-ocr       # etiquetas sintéticas y reales: acierto del OCR en test/ocr.md
npm run verificar-carga  # flujo completo de carga en el navegador (después de npm run build)
```

`test/fotos/` está en `.gitignore`: las fotos de prueba nunca se suben al repositorio ni se usan en la app publicada.

### Scripts de generación (solo en desarrollo)

- `npm run tokens`: genera `css/tokens.css` (color, tipografía, formas y movimiento de M3).
- `npm run simbolos`: genera `src/ui/iconos.js` con los Material Symbols que usa la app.
- `npm run iconos`: genera los íconos de la PWA en `public/iconos/`.
- `npm run ejemplo`: genera las fotos de la demo en `public/ejemplo/` y `docs/FUENTES.md` (necesita el set de fotos de prueba).

### En el celular

Cuando la demo esté publicada, abrila en Chrome para Android y elegí "Instalar app".

---

## Créditos

**Diseño, investigación y dirección de producto:** Lourdes Pedaci, Experience Designer (Learning Experience Design y UX/UI).

**Desarrollo:** asistido por IA con Claude Code, a partir de la especificación y con revisión de la diseñadora.

**Fotos de la demo:** [Unsplash](https://unsplash.com), bajo la [Unsplash License](https://unsplash.com/license). Autores y enlaces de cada foto en [`docs/FUENTES.md`](docs/FUENTES.md).

**Tipografías:** Plus Jakarta Sans en la interfaz. Para las plantillas de las piezas: DM Serif Display, Dancing Script y Oswald (se suman en la etapa 3). Todas de Google Fonts, bajo la [SIL Open Font License 1.1](https://openfontlicense.org).

**Íconos:** Material Symbols Rounded, de Google, bajo la [licencia Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).

---

© 2026 Lourdes Pedaci. Código bajo licencia [MIT](LICENSE).
