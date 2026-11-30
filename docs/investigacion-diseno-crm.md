# Investigación de diseño: CRM y herramientas para vendedoras

> **Nota (29/11/2026):** la paleta marfil y cereza que propone este análisis se reemplazó en el prototipo por una paleta de azules con toques de rosa suave y superficies sin blanco puro (pedido por migraña). Los patrones de layout, gráficos e iconografía siguen vigentes. Ver la entrada "Rediseño completo" en `DECISIONES.md`.

Análisis para el rediseño visual de Resale Studio (noviembre de 2026). Objetivo: un sistema visual en modo claro, cálido y con "pop" de color, que use el cereza actual, con íconos que se entiendan solos y sin bloques de un mismo color que recarguen la pantalla.

## 1. Qué hace hoy el mercado

### CRM modernos (Attio, folk, Twenty)

- Se parecen más a Notion o Linear que a HubSpot o Salesforce: fondo claro, tarjetas y filas blancas, mucho aire, y el color reservado para lo que significa algo (estado, tipo de dato, acción) ([Whalesync](https://www.whalesync.com/blog/attio-vs-folk), [TechRadar](https://www.techradar.com/pro/software-services/attio-crm-review)).
- Los usuarios valoran que sean "limpios, rápidos y fáciles de adoptar", y se quejan cuando la estructura de datos es confusa ([G2, Attio](https://www.g2.com/products/attio/reviews), [G2, comparación](https://www.g2.com/compare/attio-vs-folk-folk)).
- Las personas se muestran con iniciales de color, no con un ícono genérico de persona. Cada dato (empresa, etiqueta, estado) tiene un color propio y estable.

### Dashboards de CRM (prácticas de agencias y plantillas)

Son fuentes de práctica profesional, no investigación académica:
- Pocas métricas clave en tarjetas, con contexto (una tendencia o un estado), fondo neutro y acentos de color controlados ([Lazarev](https://www.lazarev.agency/articles/crm-dashboard-design), [Contra](https://contra.com/p/A2PPe6ek-architecting-the-enterprise-sales-dashboard-for-the-modern-era)).
- Nunca codificar solo con color: sumar ícono, forma o texto ([Lazarev](https://www.lazarev.agency/articles/crm-dashboard-design)).
- Listas para los registros y gráficos para las tendencias ([AdminLTE](https://adminlte.io/blog/crm-dashboard-examples/)).

### Apps para vendedoras (Shopify, Depop, Vinted)

- **Shopify:** las comerciantes se quejaron cuando el inicio dejó de mostrar ventas, pedidos y visitas "de un vistazo"; en el celular extrañan ver cuántas clientas tienen. Shopify respondió dejando elegir las métricas del inicio ([foro de Shopify](https://community.shopify.com/t/why-did-the-admin-home-dashboard-remove-the-store-summary/248918), [changelog](https://changelog.shopify.com/posts/customizable-home-metrics-now-available-on-the-shopify-app)).
- **Depop:** el panel de la vendedora junta ventas, ganancias posibles y publicaciones en una sola vista, con la grilla de prendas como protagonista ([Depop](https://depophelp.zendesk.com/hc/en-gb/articles/360019016817-Shop-Stats), [lanzamiento 2025](https://www.depop.com/blog/depop-product-release-june-2025/)).
- **Vinted:** la app es simple para comprar y vender; el análisis lo resuelven herramientas aparte ([Pratt IxD](https://ixd.prattsi.org/2026/09/design-critique-vinted-mobile-app/)).

### Conclusiones para Resale Studio

1. **De un vistazo:** el inicio muestra lo que importa hoy (la tanda y el estado del inventario) sin abrir nada.
2. **Las fotos de las prendas son el contenido:** se ven en la tarjeta principal y en grillas grandes.
3. **Color con significado:** cada tipo de dato tiene su color, siempre con ícono y texto.
4. **Personas con iniciales de color**, no un ícono de búsqueda.
5. **Neutro cálido de base y un solo color de acción** (el cereza) para que el botón importante se vea.

## 2. Referencia visual elegida

Página de un estudio de pilates en modo claro (aportada por Lourdes):
- **Marfil** `#F4EFEB` de fondo, en lugar de gris o blanco puro;
- **marrón oscuro** `#4D3E37` para el texto, en lugar de negro;
- **rosa coral** `#FF7C80` como "pop" en el botón de acción y en algún detalle.

Lo que funciona: el fondo cálido baja el contraste áspero, el marrón es más amable que el negro, y el color fuerte aparece en pocos lugares, por eso destaca.

Aplicación: la misma estructura con el **cereza** actual en el lugar del coral.

## 3. Diagnóstico de la app actual

| Dónde | Qué pasa | Por qué no funciona |
|---|---|---|
| Panel "Elegí una sección" (Más) | Mancha ciruela con tres puntos | Los tres puntos no dicen nada y la mancha ocupa lugar sin informar |
| Tarjetas livianas en oscuro (Más, Inventario, Contactos) | Rosa sobre ciruela sobre ciruela | Monocromía: todo del mismo tono, se ve cargado y nada destaca |
| Métricas de Tanda | Cuatro tarjetas blancas iguales, solo número y texto | No se distingue qué es cada una sin leerla |
| Lista de contactos | El mismo ícono de "buscar persona" en cada contacto | No identifica a nadie; las iniciales sí |
| Más: Copia de seguridad | Ícono de nube | Sugiere que se sube a internet, y la copia es un archivo que se descarga |
| Más: Datos de ejemplo | Ícono de portapapeles con tilde | No se relaciona con "probar" |
| Navegación: Tanda | Percha | La percha es "prenda", no "tanda" (un grupo de prendas de la semana) |
| Navegación: Inventario | Caja de archivo | Sugiere "archivados", no "mis prendas" |
| Estados vacíos | La misma mancha ciruela en todas las pantallas | Mucho peso visual para un estado sin contenido |

## 4. Sistema propuesto

### Color

| Rol | Color | Uso |
|---|---|---|
| Fondo | Marfil `#F6F1EC` | Fondo de todas las pantallas |
| Superficie | Blanco `#FFFFFF`, borde `#EDE3DA` | Tarjetas, listas y campos |
| Texto | Marrón `#3B2C26` | Títulos y texto principal |
| Texto secundario | `#75655D` | Ayudas y datos secundarios |
| Acción (pop) | Cereza `#8B4773`, texto blanco | Solo el botón principal de cada pantalla y el destino activo |
| Tarjeta principal | Rubor `#FBE3E8` con texto marrón y cereza | Tanda, con fotos de la tanda a la derecha |

**Acentos por tipo de dato.** Siempre como fondo claro con ícono y texto oscuro de la misma familia, nunca como bloque grande:

| Familia | Fondo / texto | Significa |
|---|---|---|
| Salvia | `#E4EEDF` / `#3D6B37` | Disponible, lista, éxito |
| Durazno | `#FBE3D2` / `#8B4A1E` | Reservada, en espera |
| Cereza suave | `#F6E0EA` / `#7A2F5C` | Vendida, ventas |
| Manteca | `#FAEFCC` / `#6E5300` | Atención: pendientes, más de 30 días, copia vieja |
| Lavanda | `#ECE7F7` / `#55468A` | Contactos, preferencias |
| Niebla | `#E1EDF4` / `#2A5C7C` | Información, datos del dispositivo |

**Reglas para evitar la monocromía:**
- Un solo bloque de color fuerte por pantalla (la tarjeta principal o el botón principal).
- Los colores de acento van en fichas chicas (ícono, insignia, punto), sobre tarjetas blancas.
- Dos elementos vecinos de distinto tipo no comparten color.
- En oscuro se usan las mismas familias, con superficies grafito cálidas y fondos de acento oscuros.

**Contraste medido (WCAG 2.2 AA):**
- Texto marrón sobre marfil: 11,9 a 1.
- Texto secundario sobre marfil: 5,0 a 1.
- Botón cereza con texto blanco: 6,5 a 1.
- Las seis familias de acento: de 5,2 a 7,0 a 1.
- Para cumplir 3 a 1 en controles, la flecha de las listas pasa a `#8A776D` (4,3 a 1) y el borde de los campos a `#93807A` (3,7 a 1).

### Íconos (Material Symbols Rounded, con el mismo significado en toda la app)

| Lugar | Antes | Propuesta |
|---|---|---|
| Navegación: Tanda | Percha | Pila (`stacks`): un grupo de prendas |
| Navegación: Inventario | Caja | Percha (`checkroom`): tus prendas |
| Navegación: Contactos | Grupo | Libreta (`contacts`) |
| Navegación: Más | Tres puntos | Menú (`menu`) |
| Disponibles | (sin ícono) | Etiqueta de precio (`sell`), salvia |
| Reservadas | Marcador | Reloj de arena (`hourglass_top`), durazno |
| Vendidas | Etiqueta | Bolsa (`shopping_bag`), cereza suave |
| Más de 30 días | (sin ícono) | Historial (`history`), manteca |
| Copia de seguridad | Nube | Archivo que se guarda (`file_save`), salvia |
| Ajustes | Engranaje | Controles (`tune`), lavanda |
| Datos de ejemplo | Portapapeles | Probeta (`science`), durazno |
| Resumen | Barras | Gráfico (`monitoring`), niebla |
| Contacto en la lista | Buscar persona | Iniciales con color estable por persona |
| Canal del contacto | (sin ícono) | Instagram o WhatsApp, para escribirle |

### Tarjetas y pantallas

- **Tanda:** tarjeta principal en rubor con la fecha, la cantidad de prendas, el avance en cereza, "Cargar prenda" (cereza) y "Completar N" (blanco), más las fotos de la tanda superpuestas. Debajo, cuatro métricas blancas con ficha de color.
- **Inventario:** sin tarjeta grande arriba. Filtros con punto de color y cantidad ("Disponibles 12"), y grilla de fotos grandes con la insignia de estado sobre la foto y el precio en cereza.
- **Contactos:** aviso en manteca cuando hay personas que buscan algo que tenés; lista con iniciales de color, lo que busca cada una como insignia y el ícono del canal.
- **Más:** una tarjeta "Tus datos están en este celular" con el aviso de copia en manteca; secciones agrupadas en una sola tarjeta con filas, cada una con su ficha de color.
- **Estados vacíos:** ficha de ícono chica con el color de la sección, título y una acción. En pantallas anchas no se muestra un segundo estado vacío al lado.

## 5. Lo que no se toma

La recomendación automática de la base de diseño (azul corporativo con verde, Poppins y Open Sans) no se adopta: no tiene relación con la marca ni con la referencia elegida. Se conservan de ella los principios de diseño plano, sin sombras pesadas y con contraste accesible.
