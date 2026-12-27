# Design system inicial y especificación del dashboard · Fase 0

Estado: **implementado en la Fase 1** a partir de la imagen de referencia (documento privado). Los tokens reales viven en `src/app/globals.css`; esta tabla los resume. Las secciones de motion, breakpoints y especificación del dashboard siguen vigentes como guía de las fases siguientes.

## 1. Principios

1. **Herramienta financiera, no escaparate.** Densidad compacta, jerarquía clara y cifras protagonistas.
2. **El color significa algo.** Turquesa = ingresos y acción principal. Ámbar = gastos y alertas. Rojo = vencido y error. Verde = pagado. Violeta y azul = categorías. Nada de color decorativo.
3. **Sin estética de IA.** Nada de cristal esmerilado en superficies, emojis, tarjetas gigantes ni radios exagerados. Bordes finos en lugar de sombras, salvo los paneles con profundidad del Resumen y de Análisis financiero (§2.5, D-096).
4. **Las cifras se leen sin esfuerzo.** Números tabulares, moneda siempre visible y conversiones etiquetadas.
5. **Nunca se muestra un dato inventado.** Los estados vacíos están diseñados, y un 0 real se distingue de «sin datos».

## 2. Tokens

### 2.1 Color: tema oscuro (por defecto), medido de la referencia
Grafito neutro, sin tinte azul. `--surface` es el color de **todas** las tarjetas (D-100, D-102): no se repite en componentes ni se tiñe.

| Token | Valor | Uso | Contraste sobre `--surface` |
|---|---|---|---|
| `--bg` / `--bg-rail` | `#121213` | Fondo y sidebar | — |
| `--surface` | `#191919` | Tarjetas y paneles | — |
| `--surface-2` / `-3` | `#202020` / `#282829` | Inputs, hover, popovers | — |
| `--border` / `-strong` | `#272728` / `#38383A` | Bordes de 1 px | — |
| `--text` | `#F2F2F3` | Texto principal | 14.9 |
| `--text-muted` | `#A4A4AA` | Secundario | 6.7 |
| `--text-subtle` | `#8F8F96` | Ayudas y ejes | 5.2 |
| `--accent` | `#2BD2C1` | Ingresos, foco, acento | 8.8 |
| `--expense` | `#E9A23B` | Gastos y alertas | 7.7 |
| `--violet` | `#9088F5` | Resultado y categorías | 5.6 |
| `--blue` | `#3EA8DC` | Flujo y categorías | 6.2 |
| `--success` | `#45D08A` | Pagado | 8.5 |
| `--danger` | `#F06A6A` | Vencido y error | 5.5 |
| Botón principal | `#1A76AD → #176AA0`, texto blanco | Acción principal | 4.9 (D-035) |

### 2.2 Color: tema claro

| Token | Valor | Contraste sobre blanco |
|---|---|---|
| `--bg` / `--surface` | `#F3F3F4` / `#FFFFFF` | — |
| `--text` / `--text-muted` / `--text-subtle` | `#17171A` / `#5C5C63` / `#6B6B72` | 17.9 / 6.6 / 5.3 |
| `--accent` | `#0A776D` | 5.4 |
| `--expense` | `#955706` | 5.8 |
| `--violet` | `#5A4FD4` | 6.0 |
| `--blue` | `#186D9B` | 5.7 |
| `--success` | `#167446` | 5.8 |
| `--danger` | `#C4303B` | 5.5 |
| Botón principal | `#1A76AD → #155F90` | 4.9 |

El tema «Sistema» sigue `prefers-color-scheme` solo con CSS, sin parpadeo. La elección se guarda en una cookie y en el perfil.

**Validación:** todos los textos llegan a 4.5:1 o más en su fondo, medido con la fórmula WCAG 2.x.

### 2.3 Paleta de categorías (dona del Resumen y gastos)
`--exp-1` … `--exp-6`, en orden fijo: turquesa, ámbar, violeta, cian, naranja y azul, con pasos propios para cada tema. Validados entre vecinos (visión normal y daltonismo) sobre las dos superficies. Hasta seis partes; con más, cinco y «Otros» en neutro, que al señalarla dice cuáles son.

**Clientes (`--cat-1` … `--cat-7`):** un color por cliente en orden fijo, validado entre vecinos (visión normal y daltonismo) sobre las dos superficies. Más de siete clientes: seis y «Otros» en neutro. El nombre siempre va escrito junto a su parte; el color nunca es la única pista.

**Cristal (`.glass`, `--glass*`):** solo para menús desplegados. Translúcido con desenfoque, brillo arriba y borde de luz; opaco con «reducir transparencia» o «más contraste» (D-077).

### 2.4 Tipografía
- **Geist Sans** para la interfaz y **Geist Mono** para identificadores (números de factura y referencias). Se cargan con `next/font`, con subconjunto latino y `display: swap`.
- Cifras con `font-variant-numeric: tabular-nums`.

| Estilo | Tamaño / interlineado | Peso |
|---|---|---|
| KPI | 28 / 32 | 600 |
| Título de página | 20 / 28 | 600 |
| Título de panel | 14 / 20 | 600 |
| Cuerpo | 14 / 20 | 400 |
| Tabla | 13 / 18 | 400 (importes 500) |
| Etiqueta / eje | 12 / 16 | 500 |

### 2.5 Espaciado, radios y elevación
- Escala de 4 px: 4, 8, 12, 16, 20, 24, 32, 40.
- Separación entre paneles: 16 px en escritorio y 12 px en móvil. Relleno interno: 16–20 px.
- Radios (según la referencia): 10 px en controles e inputs, 6 px en badges, 16 px en paneles y tarjetas, 18 px en hojas móviles.
- Elevación: en oscuro, borde de 1 px más `--surface-*`. Sombra solo en popovers y modales: `0 8px 24px rgba(0,0,0,.35)`.
- **Profundidad (`.depth`, `Panel deep`):** el color de tarjeta sin degradado, borde de luz (`--edge-hi`/`--edge-lo`), sombra neutra `--depth-shadow` y trama de puntos en la esquina (`.depth-dots`). `.icon-box` es la placa de los iconos y `.tip` el aviso de los gráficos. **Nada de color sale de la tarjeta:** el fondo es uniforme (D-099). Al imprimir quedan planos.

### 2.6 Iconos
Menú y barra del teléfono: Phosphor, trazo fino (`light`) en reposo y dos tonos (`duotone`) en el módulo abierto, 20 px (D-105). El resto: Lucide, trazo de 1.5 px, 16 px en tablas y botones (D-020).

### 2.7 Badges de estado

| Estado | Estilo |
|---|---|
| Sin enviar (borrador) | Texto `--text-muted`, borde `--border-strong` |
| Pendiente | Texto `--text`, punto `--text-muted` |
| Parcial | Texto y punto `--accent` sobre `--accent-soft` |
| Pagada | Texto y punto `--success` sobre fondo suave |
| Vencida | Texto y punto `--danger`. Se combina: «Vencida · Parcial» |
| Anulada | Texto `--text-subtle` tachado, sin fondo |

El estado nunca se comunica solo con color: el badge siempre lleva texto.

## 3. Motion

El movimiento explica un cambio, dura menos de un segundo y no se repite: valores en `src/lib/motion.ts` (Motion) y en `globals.css` (`--dur-*`, `--ease-*`, `--stagger`). No hay luz ni partículas de fondo (D-099).

| Token | Valor | Uso |
|---|---|---|
| `DUR.fast` | 120 ms | Salidas, hover, pulsación |
| `DUR.base` | 200 ms | Menús, filtros, avisos |
| `DUR.slow` | 340 ms | Contenido que se pliega, diálogos |
| `DUR.chart` | 720 ms | Trazado de gráficos y medidores |
| `DUR.count` | 950 ms | Contador de entrada de las tarjetas |
| `--stagger` | 45 ms | Separación entre elementos de una secuencia (`.rise` con `--i`) |
| `SLIDE` | resorte de 320 ms | Indicador de menú, pestañas y segmentos |

- Se animan `transform` y `opacity`. La altura solo en `Collapse`, un bloque a la vez.
- Menús, diálogos y avisos entran y salen; la salida es más corta.
- Listas: entran con desfase las primeras 24 filas; el resto aparece sin animar.
- Los gráficos se trazan al llegar a ellos (`data-seen`) y pasan de un valor a otro al filtrar, solo entre los mismos meses. Con otro tramo se dibujan de nuevo: un punto nunca parece el importe de un mes que no es el suyo.
- `Amount` anima del valor anterior al nuevo; con `intro` cuenta una vez desde cero. Termina siempre en el texto exacto de la base. Sin código, la cifra aparece a los 1.1 s.
- Mientras llega un filtro, los paneles se atenúan; no se vacían.
- **Dona:** el segmento señalado crece y brilla, los demás se atenúan y el centro cambia con un fundido corto.
- **Entrada del Resumen:** controles, cuatro tarjetas, flujo financiero, generado por cliente y movimientos. Se repite solo al volver a abrir la pantalla.
- El último punto de la línea late despacio dentro de su gráfico. Es lo único que se repite.
- Una acción solo se muestra como hecha cuando el servidor la confirma.
- `prefers-reduced-motion`: sin desplazamientos, trazados ni contadores (comprobado: 0 animaciones en marcha).

## 4. Puntos de corte

| Ancho | Diseño |
|---|---|
| < 768 px (se prueba a 360 px) | Navegación inferior (Inicio, Facturas, botón «+», Pagos, Más); KPI apilados en carrusel de 2; formularios de una columna; tablas como lista de tarjetas; modales como hojas inferiores |
| 768–1023 px | Sidebar de iconos; KPI 2 × 2; Flujo y Desglose apilados; tabla con columnas prioritarias y desplazamiento horizontal controlado |
| ≥ 1024 px | Dashboard completo (§5), con el menú en iconos |
| ≥ 1024 px con ratón | Medida base de 14 px en vez de 16: controles, separaciones y títulos más compactos (D-103). Al tacto no cambia |
| ≥ 1280 px | El menú se abre con sus nombres (186 px) |
| ≥ 2430 px | Ancho máximo del contenido: 2200 px, centrado (D-098) |

El Resumen y Análisis financiero se reparten con consultas de contenedor (`@container`): cuentan con el espacio que deja el menú.

## 5. Dashboard (`/overview`)

**Vigente desde el rediseño del 2026-12-26.** El boceto y los apartados 5.1 a 5.6 son la propuesta inicial y quedan como referencia.

1. Una sola fila de controles: base, período y moneda. A la izquierda, lo que te deben y lo vencido.
2. Cuatro tarjetas (D-096): Generado, Gastos, Beneficio neto y Flujo neto. Solo nombre, importe, medidor y variación (D-100). En Generado y Gastos el medidor compara con el período anterior; en las otras dos dice qué parte queda.
3. **Flujo financiero** (65 %): ingresos y gastos por mes en curvas que pasan por cada dato sin inventar picos (`smoothPath`), con rangos 3M, 6M, 1A y Todo, y tabla.
4. **Generado por cliente** (35 %): dona sin leyenda (D-097, D-101) y tabla.
5. **Movimientos recientes:** los diez últimos. Buscar y filtrar recorre todo el historial; ordenar solo reacomoda lo que se ve.

**Análisis financiero** (`/analytics/financial`): Resultado, Facturación y caja, Pendiente y «Generado por cliente».

### Reportes: gráfico de entrada, tabla a un clic (D-090)
`ChartPanel` muestra el gráfico y el botón «Tabla» con los mismos datos. La elección se recuerda por panel en el navegador (`useView`).

| Panel | Gráfico |
|---|---|
| Cifras de Rendimiento | `Sparkline` de los mismos meses que la evolución |
| Clientes y agencias, Gastos por categoría | `ShareChart`: dona y lista ordenada |
| Por negocio | `BarList` agrupada: ingreso y gasto |
| Servicios | `BarList` |
| Quién te debe | `BarList` apilada: vencida, pendiente y sin enviar |
| Antigüedad | `Columns` |
| Por moneda original | `BarList` apilada, un color fijo por moneda |
| Detalle | `Columns` por mes (cada columna lleva a su mes) o por antigüedad; la lista de operaciones sigue debajo |

La dona de gastos está en Reportes. El menú tiene Resumen, Facturas, Clientes, Gastos, Movimientos y Reportes; lo demás vive en Configuración.

**Piezas compartidas:** `StatStrip` (sumas sobre una lista), `UrlFilters` y `PeriodPicker` (filtros en la URL), `Collapse`, `Amount`, `MovementTable`, `InvoiceTable`, `InvoiceLines`.

### Editar en el sitio (D-091, D-092)
| Pieza | Uso |
|---|---|
| `EditableCell` | Cifra de la tabla que se cambia al tocarla o al empezar a escribir un dígito. Fondo al pasar el puntero |
| `CellEditor` | Un solo editor por tabla, anclado a la celda. Enter guarda, Escape cierra y el foco vuelve a la celda |
| `StatusMenu` | La etiqueta de estado como menú, en la tabla y en la vista. Sin permiso es solo la etiqueta |
| `Disclosure` | Sección plegada con su resumen a la derecha. Lo opcional empieza cerrado |

Un diálogo abierto desde un menú espera a que el menú se cierre (`onCloseAutoFocus`); si no, el menú le quita el foco al campo.

### Boceto inicial

```
┌──┬──────────────────────────────────────────────────────────────────────┐
│  │ Resumen   [Negocio ▾ Consolidado] [Este mes ▾] [USD ▾]  ⌕ Buscar  ⤓ ⤴ │ 56 px
│S ├────────────────┬────────────────┬────────────────┬────────────────────┤
│i │ Cobrado        │ Gastos         │ Resultado oper.│ Flujo neto         │ 120 px
│d │ $ 4,820.00     │ $ 1,240.00     │ $ 3,410.00     │ $ 3,580.00         │
│e │ ▲ 12 % vs ant. │ ▼ 4 %          │ estimado       │ ▲ 9 %              │
│b │ ▁▂▃▅▆ (spark)  │ devengado      │                │                    │
│a ├────────────────┴────────────────┴───────────┬────┴────────────────────┤
│r │ Flujo financiero      5D 1M 3M 1Y All [📅] │ Desglose de gastos      │ 340 px
│  │ ── Ingresos (turquesa)  ── Gastos (ámbar)  │      (donut)            │
│64│  [línea temporal, tooltip detallado]       │ Software    $420  34 %  │
│px│  Caja | Devengado                          │ Colaborad.  $380  31 %  │
│  ├────────────────────────────────────────────┴─────────────────────────┤
│  │ Transacciones recientes   ⌕  [Tipo ▾] [Estado ▾] [Categoría ▾]       │
│  │ ID        Descripción          Fecha     Categoría   Importe  Estado │
│  │ PAY-0142  Acme · INV-174       12 ene    Cobro      +$375.00  Aplic. │
│  │ ...                                         ‹ 1 2 3 › · 10 por pág.  │
└──┴──────────────────────────────────────────────────────────────────────┘
```
(Los importes del boceto ilustran el formato, no son datos.)

### 5.1 Sidebar
- 64 px, `--bg-rail`, con el logotipo de la organización arriba.
- Iconos con tooltip: Resumen, Facturas, Clientes, Pagos, Gastos, Analítica. Abajo: Negocios, Ajustes y el avatar.
- Estado activo: barra de 2 px en `--accent` a la izquierda, icono en `--text` y fondo `--surface-2`. La barra se desliza entre elementos en 220 ms.
- Contadores discretos (por ejemplo, facturas vencidas) en un punto `--danger`.

### 5.2 Topbar
- Título de la página.
- **Selector de negocio**: Consolidado, Nuxe Productions, Estrategia de Contenido. Cada negocio con su punto de color de marca.
- **Período**: Este mes, Mes anterior, Trimestre, Año, Personalizado.
- **Moneda de visualización**. Cuando hay conversión aparece un icono de información con la etiqueta del §7.7 de las reglas financieras.
- Búsqueda global (Ctrl/Cmd K): facturas, clientes, pagos y gastos.
- Exportar (CSV o PDF de la vista, con sus filtros) y Compartir (solo donde aplica, por ejemplo en una factura).
- Los filtros se guardan en la URL (`?b=nuxe&p=2027-01&c=USD`), así que la vista se puede compartir y se restaura al recargar.

### 5.3 Tarjetas KPI (cuatro)

| Tarjeta | Valor | Microindicador | Clic abre |
|---|---|---|---|
| Cobrado | Cobros del período (caja) | Sparkline diaria más «Facturado: X» | Pagos filtrados |
| Gastos | Gasto devengado | «Pagado: X» | Gastos filtrados |
| Resultado operativo | Ingresos reconocidos − gasto devengado, con la etiqueta «estimado» | Margen estimado en % | Analítica › Resultado |
| Flujo neto | Cobrado − gasto pagado | Barra entrada/salida | Analítica › Flujo de caja |

- Variación frente al período comparable: ▲ o ▼ con porcentaje. Turquesa si mejora y ámbar o rojo si empeora; en gastos la lógica se invierte. Sin período comparable se muestra «Sin comparación».
- Tooltip con el valor exacto, la definición en una línea y la nota de conversión.

### 5.4 Flujo financiero
- Línea temporal con dos series: Ingresos (`--accent`) y Gastos (`--expense`). Área muy tenue (8 %) solo bajo Ingresos.
- Rangos 5D, 1M, 3M, 1Y, All y un selector de fechas. Agrupación automática: diaria hasta 1M, semanal en 3M y mensual en 1Y y All.
- Selector de modo **Caja** (cobros y desembolsos, por defecto) o **Devengado** (reconocido y gasto devengado).
- Tooltip con la fecha o el intervalo, los ingresos, los gastos, el neto y el número de operaciones. Si hay conversión, la indica.
- Accesible: tabla equivalente oculta para lectores de pantalla y navegación por teclado entre puntos.

### 5.5 Desglose de gastos
- Donut con el total en el centro. Leyenda con nombre, importe y porcentaje.
- Al pasar sobre un segmento se resalta y los demás bajan al 40 %. Al hacer clic se abre Gastos filtrado por esa categoría.
- Hay un selector Directo/General.

### 5.6 Transacciones recientes
- Cobros (+) y desembolsos (−) de `v_cash_movements`.
- Columnas: ID (`PAY-…`, `DSB-…`), descripción (cliente o proveedor · factura o gasto), fecha, categoría, importe con signo y moneda original (y convertido en gris si aplica) y estado.
- Búsqueda con debounce de 250 ms, filtros (tipo, estado, categoría), orden por columna y paginación en el servidor (10, 25 o 50 por página).
- Clic en una fila: detalle en un panel lateral.

### 5.7 Estados
- **Sin datos en la organización**: tarjeta de bienvenida con tres acciones (crear un cliente, crear una factura, registrar un gasto). No se muestran tarjetas KPI con ceros.
- **Período sin movimientos**: las tarjetas muestran `—` y «Sin movimientos en este período», y el gráfico muestra un mensaje centrado.
- **Conversión incompleta**: un aviso en ámbar sobre las tarjetas: «3 operaciones sin tasa de cambio quedaron fuera del total».
- **Cargando**: skeletons con las dimensiones exactas.
- **Error**: un panel con el mensaje y el botón Reintentar, sin perder los filtros.
