# Orbital Scrap · Detalles de la v0.3.3

Documento para Codex. Define el hito **H1.3 · Estabilidad y ajustes (v0.3.3)**, que va **después de H1.2 (v0.3.2)** y **antes de H2**. Complementa a `AGENTS.md`, `docs/UI_BASE_0.3.2.md` y `docs/SKILL_TREE.md`. Sube la versión a `0.3.3` en `package.json`, actualiza `CHANGELOG.md`, `STATUS.md` y regenera `release/`.

La v0.3.2 llegó al autor **rota**: tras la primera expedición el reloj se queda en 15,0 s y la pantalla en negro, la base aparece con huecos enormes, un botón estirado y la tasación atascada en "Tasando…". Este documento explica la causa, la corrección ya verificada y lo que falta.

---

## 1. Diagnóstico

### 1.1 Causa raíz
`renderBase()` (`src/main.ts`) busca `el('credits-chip')`, pero **`index.html` no contiene ese elemento**. El commit `fda7d9a` cambió `main.ts`, `station.css` y `tree.ts` y **no actualizó `index.html`**. El helper `el()` lanza `Falta el elemento #credits-chip` y toda la cadena posterior falla:

1. `renderBase()` se interrumpe antes de `drawTree(...)`: **el árbol no se dibuja** (0 nodos) y los paneles quedan a medio rellenar.
2. `showBase()` lanza dentro de `renderFrame()` **antes** de la línea final `requestAnimationFrame(renderFrame)`: **el bucle de render muere para siempre**. La siguiente expedición arranca con la lógica parada: reloj fijo en 15,0 s, nada se mueve. Si el canvas se redimensiona (pantalla completa) se borra y queda **negro**.
3. La animación de la tasación (`animate`) también llama a `renderBase()`: lanza al final y el botón se queda en **"Tasando…"** deshabilitado.

### 1.2 Fallo de maquetación (segundo problema)
El CSS nuevo define `.base-panel` como rejilla de **4 filas** (`auto auto minmax(0,1fr) auto`) y `.station-header` con **3 columnas** (título · chips de estado · botón). El HTML antiguo tenía el bloque `.station-status` **fuera** de la cabecera. Resultado: el estado ocupaba la fila 2, las pestañas heredaban la fila `1fr` (el hueco enorme entre cabecera y pestañas), el contenido caía en una fila `auto` y el pie desbordaba el panel. Además el botón **Preparar expedición** ocupaba la columna ancha (`2fr`) y se veía estirado.

### 1.3 Por qué no se detectó
Los 86 tests y el `build` pasaban: ninguno ejecuta la página. `STATUS.md` ya anotaba que la prueba jugada estaba pendiente. **El hito se cerró sin haber abierto el juego.** Es la lección principal de esta versión (ver sección 4).

### 1.4 Cómo se reprodujo
Se ejecutó el `dist/` en jsdom con un canvas simulado: nueva partida → expedición → fin → tasación → segunda expedición. Con el código de `fda7d9a`: 0 nodos en el árbol, error `#credits-chip`, reloj fijo en 15,0 s y botón "Tasando…". Con el elemento añadido: sin errores, árbol dibujado, la segunda expedición avanza.

---

## 2. Corrección ya preparada y verificada

Se entrega el parche **`hotfix-0.3.2.patch`** (aplica limpio sobre `fda7d9a`: `git apply hotfix-0.3.2.patch`) y un ZIP de itch.io reconstruido con él. Si prefieres reescribirlo, el resultado debe ser equivalente. Contenido:

1. **`index.html`:** el bloque de estado pasa **dentro** de `.station-header`, entre el título y el botón, con los chips `credits-chip` (nuevo `id`), `day-chip` (`#station-day`) y `world-chip` (`#sector-control`), con las clases `status-chip` que ya esperaba el CSS.
2. **`src/main.ts`:** el cuerpo del bucle pasa a `frame()` y `renderFrame()` lo envuelve en `try/catch/finally`. **Un error en un fotograma se registra y el bucle sigue**; se muestra un único aviso al jugador (`appraisalText.internalError`).
3. **`src/ui/strings.ts`:** texto `internalError`.
4. **`src/ui/dom-contract.test.ts`** (prueba nueva, sin dependencias): comprueba que todo `id` que busca el código (`el('x')`, `getElementById`, `querySelector('#x')`) existe en `index.html`, que el estado vive dentro de la cabecera y que la estructura del panel de la base es la que espera el CSS. Se comprobó que **falla con el HTML antiguo** y pasa con el nuevo.

Verificación realizada: `npm run lint`, `npm test` (89 tests) y `npm run build` en verde; simulación jsdom sin errores, con tasación completada ("Tasación registrada") y segunda expedición en marcha.

**Lo que NO se ha podido verificar:** el aspecto visual real en un navegador. Debes comprobarlo tú (sección 3) y anotar en `STATUS.md` navegador, tamaño y resultado.

---

## 3. Trabajo pendiente en la interfaz

Comprueba jugando, en **1280 × 720** (tamaño del visor de itch.io), **1920 × 1080**, **1366 × 768** y **1024 × 600**, en las tres pestañas, que se cumple lo de `docs/UI_BASE_0.3.2.md`. Corrige además lo visto en las capturas del autor:

1. **Pie de la base:** los botones de archivo (Guardar, Cargar, Copiar, Pegar, Reiniciar) no deben solaparse con el borde del panel ni con otros elementos. Si no caben, desplazamiento horizontal dentro del pie.
2. **Marca "Sin guardar" y versión:** hoy `#dirty-mark` está fijo abajo a la izquierda y la versión (`#app-version`) abajo a la derecha. En itch.io el botón de **pantalla completa** de la propia plataforma tapa la esquina inferior derecha (unos 56 × 56 px). Corrige así:
   - La **versión** va en la **esquina inferior izquierda**, pequeña y con poca opacidad.
   - "Sin guardar" pasa a ser un **chip dentro de la cabecera de la base** (junto al día lunar), no un elemento fijo suelto.
   - Reserva una zona libre de 64 × 64 px en la esquina inferior derecha en todas las pantallas.
3. **Tasación:** tras cobrar, el botón muestra "Tasación registrada" y el título/etiquetas cambian de día de forma coherente (en la captura el título decía "Día lunar 1" y la cabecera "Día lunar 2").
4. **Cabecera en una fila:** título, chips y botón sin que el botón se estire ni los chips se partan.

---

## 4. Proceso: nada se cierra sin abrir el juego

Estas reglas se añaden a `AGENTS.md` (secciones de calidad y definición de "hecho"):

1. **Prueba de contrato HTML-código** (`dom-contract.test.ts`): obligatoria y siempre en verde.
2. **Prueba de humo** `scripts/smoke.mjs` (se entrega hecho y probado): arranca el `dist/` en jsdom, juega dos expediciones, completa una tasación y comprueba que no hay errores, que el árbol se dibuja y que el reloj de la segunda expedición avanza (el bucle sigue vivo). Se ejecuta con `npm run build && node scripts/smoke.mjs`. Añade `"smoke": "npm run build && node scripts/smoke.mjs"` a `package.json`.
   - **Requiere la dependencia de desarrollo `jsdom`.** Propónla en `docs/DECISIONS.md` y **espera la aprobación del autor** antes de instalarla (regla de dependencias de `AGENTS.md`). Mientras tanto, sigue exigiendo la prueba de contrato y la comprobación manual.
3. **Manejo global de errores:** añade `window.addEventListener('error', …)` y `'unhandledrejection'` que muestren un aviso discreto con un botón **Guardar partida** (para no perder el progreso) y registren el error en consola. El bucle ya no muere por un error de un fotograma.
4. **`npm run release`** ejecuta `lint`, `test` y `smoke` **antes** de empaquetar y se detiene si algo falla.
5. **`STATUS.md`** distingue siempre "verificado en navegador real" de "verificado solo por tests". Un hito con la parte visual sin comprobar **no se marca como cerrado**.

---

## 5. Gancho: menos rango a nivel 1

**Problema:** `CONFIG.hookRange` es **260 px** a nivel 1 y el círculo de alcance cubre una parte enorme de la pantalla.

**Cambio (en datos, no en la lógica):**

| Parámetro | v0.3.2 | v0.3.3 |
|---|---:|---:|
| `hookRange` base (`src/game/config.ts`) | 260 px | **150 px** |
| `range` (Línea larga), por nivel | +18 px (máx 20) | **+16 px** (máx 20) |
| `range_2` (Cable telescópico), por nivel | +24 px (máx 15) | **+22 px** (máx 15) |
| Alcance máximo teórico | ≈ 980 px | ≈ 800 px |

- Actualiza `deriveStats` (`src/game/data/upgrades.ts`) con los nuevos incrementos y las descripciones de `skills.ts` ("+16 px de alcance", "+22 px…").
- El radio del imán de recogida **no cambia**.
- Con menos alcance y la nave lenta, el jugador debe **moverse hacia la chatarra**. Comprueba con una simulación de economía con un **bot sencillo** (la nave persigue la pieza más cercana) que en la **primera expedición** se rompe el primer fragmento en menos de 3 s y se recogen **al menos 6 piezas**. Si no, ajusta primero la densidad inicial o la ráfaga inicial de `config.spawn`, no el rango.
- Ajusta los tests y `docs/BALANCE.md` con los valores nuevos. La función `rangeRingStyle` y su prueba no cambian (reciben el radio como parámetro).

---

## 6. Mejora nueva: "Desguace profundo" (más chatarra al romper bloques)

El árbol ya tiene `scavenger` (Rebusca) y `recycler`, pero están lejos del centro y solo añaden fragmentos sueltos. El autor quiere una mejora **temprana y clara** que haga aparecer **más chatarra orbital al romper bloques**.

**Nodo nuevo (Ola 1):**

| Campo | Valor |
|---|---|
| `id` | `deep_salvage` |
| Nombre | **Desguace profundo** |
| Rama | Recolección (`salvage`) |
| Requiere | `magnet` (aparece al comprar *Imán de rescate*) |
| Efecto por nivel | +10 % de piezas extra al romper un bloque: `esperadas = 0,10 × nivel` |
| Coste base / crecimiento / máximo | 60 / 1,42 / 15 |
| Icono | `⌖` (igual que el resto de la rama) |

**Reglas de funcionamiento** (en `src/game/systems/debris.ts`, función que rompe el objeto y genera los hijos):
1. Se aplica **solo al romper satélites y trozos** (los que tienen `child`). **No** se aplica al jefe ni a fragmentos.
2. Las piezas extra son **del mismo tipo hijo** que las normales (satélite → trozo; trozo → fragmento), con el mismo impulso radial. Es "más chatarra de verdad", no solo fragmentos sueltos.
3. Cálculo con el RNG sembrado: `extra = floor(esperadas) + (random() < esperadas − floor(esperadas) ? 1 : 0)`. Nivel 10 = +1 pieza asegurada; nivel 15 = +1 asegurada y 50 % de una segunda.
4. **Tope total** de piezas extra por rotura sumando todas las fuentes (`deep_salvage`, `scavenger`, `recycler`): `CONFIG.maxExtraPieces = 4`.
5. Respeta el límite de entidades (`capacity(state)`): si no cabe, no se generan.
6. `deriveStats` expone `extraPieces` (nuevo) junto a `extraFragment` y `recycleChance`. Añade el texto a `strings.ts` ("Piezas extra al romper bloques").
7. Actualiza `docs/SKILL_TREE.md`: **63 nodos**, Recolección con **10** nodos, **38** de Ola 1, y la fila de `deep_salvage` en su tabla.

**Pruebas (RNG sembrado):**
- Nivel 0: las piezas son 2–3, como antes.
- Nivel 5 (media +0,5) y nivel 10 (+1 exacto): el promedio sobre muchas semillas coincide con lo esperado.
- El tope `maxExtraPieces` se respeta combinando varios nodos.
- El jefe y los fragmentos no reciben piezas extra.
- Validación del árbol: `deep_salvage` existe, requiere `magnet`, es alcanzable y su coste crece.
- En una partida nueva, tras comprar `damage` y `magnet`, `deep_salvage` pasa a estar **revelado**.

---

## 7. Cambios que debes aplicar en `AGENTS.md`

1. **Hitos:** inserta tras H1.2 la fila **H1.3 · Estabilidad y ajustes (v0.3.3)**: parche del bucle y del HTML, UI pendiente, prueba de contrato y de humo, rango del gancho y `deep_salvage`. Criterio: el juego completo (menú → base → expedición → tasación → segunda expedición) funciona **en un navegador real** a 1280 × 720 y 1920 × 1080 sin errores.
2. **Reglas de calidad:** añade las del apartado 4 de este documento (contrato HTML-código, prueba de humo, manejo global de errores, `release` con comprobaciones previas, `STATUS.md` honesto).
3. **Definición de "hecho":** "el juego se ha **abierto y jugado** en un navegador real; si no es posible, el hito se marca como *pendiente de verificación visual*".
4. **Dependencias:** anota `jsdom` (solo desarrollo) como **pendiente de aprobación**.
5. **Documentos:** añade este archivo a la lista y registra en `docs/DECISIONS.md` el rango base de 150 px, los incrementos de `range`/`range_2`, el diseño de `deep_salvage` y el tope `maxExtraPieces`.

---

## 8. Lista de comprobación del hito

- [ ] Parche aplicado (o equivalente) y `dom-contract.test.ts` en verde.
- [ ] `npm run lint`, `npm test` y `npm run build` sin errores ni *warnings*.
- [ ] El juego se ha abierto en un navegador real: menú, base, expedición, tasación y **segunda expedición** funcionan; el árbol se ve; no hay huecos ni botones estirados.
- [ ] Probado a 1280 × 720, 1920 × 1080, 1366 × 768 y 1024 × 600 en las tres pestañas.
- [ ] Versión abajo a la izquierda; "Sin guardar" como chip en la cabecera; esquina inferior derecha libre.
- [ ] Rango a nivel 1 de 150 px y la primera expedición cumple la comprobación del bot.
- [ ] `deep_salvage` implementado, con pruebas y documentado; `SKILL_TREE.md` con 63 nodos.
- [ ] Manejo global de errores con botón de guardar.
- [ ] `release/` regenerado (ZIP con 1 archivo) y comprobado con doble clic.
- [ ] `STATUS.md`, `DECISIONS.md`, `README.md`, `BALANCE.md` y `CHANGELOG.md` actualizados.
