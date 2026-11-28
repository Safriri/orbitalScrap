# Orbital Scrap · Rediseño de la base (v0.3.2)

Documento para Codex. Define el hito **H1.2 · Base compacta**, que va **después de H1.1 (v0.3.1)** y **antes de H2**. Complementa a `AGENTS.md`, `docs/HOTFIX_0.3.1.md` y `docs/SKILL_TREE.md`. Sube la versión a `0.3.2` en `package.json`, actualiza `CHANGELOG.md`, `STATUS.md` y regenera `release/`.

El autor probó la v0.3.1 y no le gusta la pantalla de la base (pestaña **Árbol de habilidades**): hay partes que se cortan o que quedan por debajo del borde de la pantalla.

---

## 1. Problemas observados

En una ventana de unos 1020 × 630 px (captura del autor):

1. **El panel hace scroll interno** (barra a la derecha) y el **panel de detalle con el botón de comprar queda fuera de la vista**. Para comprar una mejora hay que bajar el scroll.
2. **Presupuesto vertical excedido.** Suma aproximada de alturas: relleno superior del overlay 104 + relleno del panel 32 + cabecera ~110 + estado ~44 + pestañas ~46 + barra de zoom ~44 + filtros de rama ~44 + árbol 290 + detalle 96 + rellenos inferiores ~74 ≈ **880 px**, en una pantalla de 630.
3. **La línea de estado se parte en varias líneas:** "Créditos orbitales 0 ◈" deja el símbolo ◈ en la línea siguiente, "Luna nueva · Día lunar 1" y "Cementerio de satélites · Umbral del jefe por expedición · 37" también se parten. Son tres `span` en un `flex` con `justify-content: space-between` y sin `nowrap`.
3. **Controles apilados:** los botones `−`, `+`, `Centrar` y el filtro de rama ("Gancho") ocupan dos filas encima del árbol y le quitan altura.
4. **El árbol arranca pequeño y vacío:** un solo nodo diminuto en el centro de un lienzo enorme (zoom fijo 0,8). Cuando hay pocos nodos revelados, se desperdicia casi todo el espacio.
5. **Compra poco visible:** "comprar máximo" solo existe con Mayús + clic, sin botón.

Causas en el código: `.overlay { padding: 104px 24px 48px; overflow-y: auto }`, `.base-panel { max-height: 100%; overflow-y: auto; padding: 32px 38px 26px }`, `.constellation { height: clamp(290px, 43vh, 440px) }` y `.station-status` en `src/style.css` y `src/ui/station.css`.

---

## 2. Principios del rediseño

1. **La base cabe en la ventana.** Sin scroll de la página ni del panel en ≥ 1024 × 600. Lo único que se desplaza o amplía es el **lienzo del árbol** (arrastrar y zoom), nunca la estructura.
2. **El botón de comprar siempre es visible.** El detalle de la mejora nunca queda por debajo del borde.
3. **Nada se parte ni se corta.** Los chips de estado no hacen salto de línea; si falta sitio se abrevian de forma controlada.
4. **El árbol se ajusta a su contenido:** al abrir la pestaña y al revelarse nodos nuevos, la vista se centra y se amplía para mostrarlos todos.
5. **Mismas reglas para las tres pestañas** (Árbol, Tasación, Mundos): ninguna debe desbordarse.

---

## 3. Estructura nueva

### 3.1 Rejilla de la pantalla
Usa `100dvh` y una rejilla con filas fijas y una fila central flexible:

```
┌───────────────────────────────────────────────────────────────────────┐
│ ← Menú   Base de salvamento      ◈ 0   ☾ Día lunar 1   ⌖ Cementerio    [ Preparar expedición ] │  ← cabecera (1 fila)
├───────────────────────────────────────────────────────────────────────┤
│ Árbol de habilidades │ Tasación │ Mundos                               │  ← pestañas
├──────────────────────────────────────────────┬────────────────────────┤
│                                              │ Cable reforzado        │
│  [Gancho][Impacto][Nave]…  (filtros flotantes)│ Nivel 0/30             │
│                                              │ Efecto: +38 % daño      │
│            ( lienzo del árbol )              │ Requisitos: ninguno     │
│                                    [−][+][⌖] │ [ Comprar · 14 ◈ ]     │
│                                              │ [ Comprar máx. ]       │
└──────────────────────────────────────────────┴────────────────────────┘
```
- **Cabecera de una sola fila:** botón volver (icono `←` con la etiqueta "Menú" a su lado), título, **chips de estado** y el botón principal **Preparar expedición**. Desaparece la fila de estado independiente.
- **Dos columnas en pantallas anchas (≥ 900 px):** lienzo del árbol a la izquierda (ocupa todo el alto disponible) y **panel lateral de detalle** a la derecha, de 300 a 340 px, con el botón de compra fijo abajo.
- **Pantallas estrechas (< 900 px):** el detalle pasa a una **hoja inferior fija** de alto máximo ~34 % de la ventana; el lienzo ocupa el resto. Nunca hay que bajar el scroll para comprar.
- **Alturas:** quita el relleno superior de 104 px del `.overlay` (la barra superior del juego ya es parte de la rejilla o se reserva con una variable `--topbar-h`). Reduce los rellenos del panel a `clamp(12px, 2vh, 24px)`. La fila central es `minmax(0, 1fr)` y es la única con `overflow` (solo para el lienzo, que usa su propio desplazamiento).

### 3.2 Chips de estado (sin saltos de línea)
- Tres chips con icono y `white-space: nowrap`: **créditos** (`◈ 1,2K`), **día lunar** (`☾ Día lunar 1 · Luna nueva`) y **mundo** (`⌖ Cementerio de satélites`).
- El símbolo `◈` va **dentro** del chip, junto a la cifra, y nunca en línea aparte.
- **Abreviar de forma controlada:** `text-overflow: ellipsis` con `title` y `aria-label` completos. El umbral del jefe sale de la cabecera y pasa al detalle del mundo (pestaña Mundos) y al tooltip del chip de mundo.
- En ventanas estrechas se ocultan las etiquetas y se dejan icono y cifra; los créditos usan formato compacto (`core/bignum`: 1,2K, 4,5M…).

### 3.3 Controles integrados en el lienzo
- **Zoom (`−`, `+`) y `Centrar`:** botones flotantes en la esquina inferior derecha **dentro** del lienzo (ya no ocupan una fila propia). Atajos: rueda del ratón para ampliar, arrastrar para mover, tecla `0` para centrar.
- **Filtros de rama:** una fila **única, flotante, arriba a la izquierda del lienzo**, con desplazamiento horizontal si no caben. Solo aparecen las ramas que ya tienen algún nodo revelado (al empezar, solo "Gancho"; el resto se añade al revelarse). Cada rama lleva icono además de color.
- **Mini-mapa** (opcional) cuando haya más de ~25 nodos revelados, abajo a la izquierda del lienzo.

### 3.4 Árbol: ajuste automático y estado vacío
- Función pura `fitView(bounds, viewport, padding, minZoom, maxZoom)` en `src/ui/tree-layout.ts` que devuelve `{ panX, panY, zoom }` para mostrar **todos los nodos revelados** con un margen del 12 %.
- Se aplica **al abrir la pestaña**, al **cambiar de tamaño la ventana**, al **revelarse nodos nuevos** (con una transición corta, desactivada con "Reducir movimiento") y con el botón **Centrar**. Si el jugador ya movió o amplió manualmente la vista, no se reajusta sola salvo con **Centrar** o cuando aparecen nodos fuera de la vista.
- Límites de zoom: mínimo 0,35 (grafo completo) y máximo 1,6. Con pocos nodos el zoom inicial **sube** (el nodo central no debe verse diminuto): tamaño mínimo de nodo en pantalla de ~56 px.
- **Etiquetas:** siempre visibles para los nodos revelados; a zoom bajo (< 0,6) se ocultan y se dejan solo los iconos.
- **Estado vacío / inicial:** con un solo nodo visible, mostrar un texto breve junto a él ("Compra *Cable reforzado* para revelar más mejoras") y una flecha tenue, para que el área no parezca rota.

### 3.5 Panel de detalle
- Contenido: icono, nombre, `Nivel n / máx`, descripción, **efecto actual → siguiente**, coste y **requisitos con ✓ o ✗**.
- Botones visibles: **Comprar · coste ◈** y **Comprar máx.** (muestra cuántos niveles compra y el coste total). Mayús + clic sigue funcionando como atajo. El motivo de bloqueo ("Faltan 12 ◈", "Te falta: Cable telescópico") aparece justo encima de los botones.
- **Selección por defecto:** al abrir la pestaña, el nodo seleccionado es el primer nodo asequible (o `damage` si no hay).
- El panel es la **única** zona que puede desplazarse en vertical si la descripción es larga, con los botones **fijos abajo** (`position: sticky`).

### 3.6 Pestañas Tasación y Mundos
- Misma rejilla: cabecera y pestañas fijas; el contenido ocupa la fila central y **se ajusta a ella** (sin scroll de página).
- **Tasación:** el cuadro de la cotización, la animación, "Tasar la carga" y "Saltar animación" caben a 1024 × 600; si no, la lista de cotizaciones pasa a una segunda columna o a una fila horizontal.
- **Mundos:** tarjetas en cuadrícula adaptable (`repeat(auto-fit, minmax(240px, 1fr))`) con el umbral de jefe por expedición dentro de cada tarjeta.

### 3.7 Tipografía y estilo
- Fuente de estado y chips: no monoespaciada pequeña de 0,78 rem; usa el tamaño base de la interfaz con `font-variant-numeric: tabular-nums` para las cifras.
- Respeta las opciones de accesibilidad previstas: **tamaño de texto** (90–130 %), **alto contraste** y **modo daltónico**. Con el texto al 130 %, la cabecera pasa a dos filas pero **sigue sin cortar nada**.

---

## 4. Tamaños de ventana soportados

Debe verse bien, sin scroll de la estructura, en: **1280 × 720** (tamaño por defecto en itch.io), **1920 × 1080**, **1366 × 768**, **1024 × 600**. En **800 × 600** puede usar la versión estrecha (hoja inferior). Por debajo de 720 × 480 se permite un aviso discreto "Amplía la ventana o usa pantalla completa", sin romper nada.

---

## 5. Pruebas y verificación

- `fitView`: casos con 1 nodo, con varios, con límites de zoom, con viewport muy ancho y muy estrecho; el resultado deja todos los nodos dentro con margen.
- Función de abreviación de chips (si se implementa en JavaScript) con textos largos.
- **Comprobación manual** en los cuatro tamaños de la sección 4, en las **tres pestañas**, con el texto al 100 % y al 130 %: ninguna parte se corta, ni el panel ni la página tienen barra de desplazamiento, y el botón de comprar se ve siempre. Anota en `STATUS.md` navegador, tamaño y resultado.
- **Verificación automática (propuesta):** si el autor aprueba una dependencia de desarrollo (Playwright), añade una prueba que abra la base a esos tamaños y compruebe que `scrollHeight <= clientHeight` en el contenedor principal y que el botón de comprar está dentro del viewport. Si no se aprueba, deja la lista de comprobación manual.

---

## 6. Cambios en `AGENTS.md`

1. Inserta tras **H1.1** la fila **H1.2 · Base compacta (v0.3.2)**: rediseño de la base según este documento. Criterio: sin scroll de página ni de panel en 1280 × 720 y 1024 × 600; botón de comprar siempre visible; estado sin saltos de línea.
2. Añade a las reglas de interfaz: "La base cabe en la ventana: solo el lienzo del árbol se desplaza o amplía. Ningún control esencial queda fuera de la vista."
3. Añade este documento a la lista de documentación y registra en `docs/DECISIONS.md` las decisiones de diseño (dos columnas, hoja inferior en pantallas estrechas, chips abreviados, ajuste automático del árbol).

---

## 7. Lista de comprobación del hito

- [ ] `npm run lint`, `npm test` y `npm run build` pasan sin errores ni *warnings*.
- [ ] A 1280 × 720 y 1024 × 600 la base no tiene scroll y se ve el botón de comprar.
- [ ] La cabecera tiene una sola fila (o dos solo con el texto al 130 %) y ningún chip se parte.
- [ ] El árbol se centra y se amplía solo; con un único nodo no se ve diminuto y aparece la ayuda.
- [ ] `−`, `+`, `Centrar` y los filtros de rama están dentro del lienzo y no ocupan filas propias.
- [ ] El detalle muestra requisitos con ✓/✗, **Comprar** y **Comprar máx.**
- [ ] Las pestañas Tasación y Mundos se ajustan al mismo contenedor sin desbordarse.
- [ ] `release/` regenerado con `npm run release` (ZIP con 1 archivo) y comprobado con doble clic.
- [ ] `STATUS.md`, `DECISIONS.md`, `README.md` y `CHANGELOG.md` actualizados.
