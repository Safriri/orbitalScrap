# AGENTS.md — Orbital Scrap v0.3 "Tasación lunar"

Guía de trabajo para agentes de código (Codex y similares). Léela entera **antes de tocar nada**. Sustituye al `AGENTS.md` de la v0.2.

- Diseño original: [`docs/ORBITAL_SCRAP_BRIEF.md`](docs/ORBITAL_SCRAP_BRIEF.md).
- Árbol de habilidades v2 (62 nodos originales en ocho ramas; 77 con ampliaciones de H1.4 y H1.5): [`docs/SKILL_TREE.md`](docs/SKILL_TREE.md). **Cópialo a `docs/` desde el material entregado por el autor.**
- Prioridad: en lo técnico y de proceso manda este archivo; en el diseño del juego, el brief. Si algo no está definido, elige el valor por defecto razonable, **regístralo en `docs/DECISIONS.md`** y sigue.
- `docs/ROADMAP.md` no existe todavía: créalo en el hito H1 con los hitos de este documento y una línea final "v0.4+: pulido y 1.0".
- La base cabe en la ventana: solo el lienzo del árbol se desplaza o amplía. Ningún control esencial queda fuera de la vista.
- El hito H1.2 · Base compacta (v0.3.2) se especifica en [`docs/UI_BASE_0.3.2.md`](docs/UI_BASE_0.3.2.md).
- El hotfix H1.3 · Estabilidad y ajustes (v0.3.3) se especifica en [`docs/HOTFIX_0.3.3.md`](docs/HOTFIX_0.3.3.md).
- El sistema de integridad y peligros de H1.4 (v0.3.4) sigue `docs/ideas/01-peligros-asteroides-hostiles-y-vida-de-la-nave.md` y el índice `docs/ideas/00-INDICE.md`.
- La habilidad activa, la cadena eléctrica y las reliquias de H1.5 (v0.3.5) siguen los tres archivos de autor en `docs/ideas/02-*.md` a `docs/ideas/04-*.md`.

---

## 1. Estado real (v0.2.1) y qué falta

Tras revisar el repositorio (commit `81d2abe`), esto es lo que hay y lo que falta de lo que pedía la v0.2.

**Hecho**

- Auditoría de la v0.1, Prettier aplicado en commit aparte, 18 pruebas en verde.
- Menú inicial (Jugar, Opciones, GitHub, Salir), cabecera de expedición, pestañas, selección de mundos y créditos orbitales.
- Árbol de **10 mejoras** en 3 ramas con requisitos y nodos ocultos con `?`.
- `release/index.html` (módulo incrustado, abre con doble clic) y `release/orbital-scrap-itch.zip` con `index.html` en la raíz.

**Pendiente de la v0.2 (se asume en la v0.3)**

| Área              | Falta                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fundaciones       | Módulo `core/rng` con semilla (hay `Math.random` en `simulation.ts`, `economy.ts`, `damage.ts` y `main.ts`). Contenido aún en `CONFIG` (mapas, tipos de chatarra, mejoras) y fragmentación con lógica por tipo. `main.ts` de ~720 líneas mezcla HUD, base, ruleta y dibujo. La simulación llama al audio. Interfaz `Weapon` sin usar. Guardado sin migración ni validación al importar. Tests de validación de tablas y simulación de economía. |
| Mundo             | Solo 2 mapas y 3 tipos de chatarra. Sin chatarra especial. Jefes con 2 fases y umbrales compartidos (deben ser 3 fases con mecánica propia). Sin eventos de ronda.                                                                                                                                                                                                                                                                              |
| Progresión        | Sin drones, progreso offline, prestigio, contratos, ronda diaria ni pity timer.                                                                                                                                                                                                                                                                                                                                                                 |
| Taller            | Sin ranuras, armas ni cosméticos.                                                                                                                                                                                                                                                                                                                                                                                                               |
| Meta              | Sin logros, enciclopedia, estadísticas, tutorial ni ajustes de calidad de vida (reducir efectos, auto-iniciar, etc.).                                                                                                                                                                                                                                                                                                                           |
| Distribución      | `npm run release` depende de **Python** (`scripts/package_release.py`). Faltan botón de pantalla completa, pantalla "Pulsa para empezar", tolerancia a `localStorage` bloqueado y `docs/ITCH.md`.                                                                                                                                                                                                                                               |
| Documentación     | Faltan `docs/ROADMAP.md`, `docs/CONTENT.md` y `docs/ITCH.md`.                                                                                                                                                                                                                                                                                                                                                                                   |
| Auditoría abierta | La prueba jugada de H0 sigue pendiente; la selección de objetivo prioriza la distancia a la nave (el brief pide prioridad al cursor dentro del alcance); falta el botón de saltar la animación según `STATUS.md`.                                                                                                                                                                                                                               |

---

El progreso persiste en archivo salvo que el jugador active el autoguardado del navegador. El HUD de expedición nunca captura el puntero. El hito H1.1 se rige por [la especificación del hotfix](docs/HOTFIX_0.3.1.md).

El rediseño de la base H1.2 se rige por [UI_BASE_0.3.2.md](docs/UI_BASE_0.3.2.md).

## 2. Correcciones prioritarias (antes de añadir contenido)

1. **Doble aplicación de `scrapValue`.** Se aplica al recoger (`simulation.ts`, `updateDebris`) y otra vez al cobrar (`main.ts`, `coinsFromScrap`). Con 10 de chatarra, +18 % y ×2 el resultado es 27 en vez de 23. **Corrección:** `state.scrap` guarda **unidades base**; `scrapValue` y el multiplicador se aplican **una sola vez** al tasar y se redondea **una vez**. El progreso de jefe ya usa unidades base, así que no cambia. Detalle y pruebas en `chat_respuesta.md`.
2. **Tasación no persistente.** `lastBanked` y `settlementDone` solo viven en memoria: recargar entre volver a la base y cobrar pierde la carga. Persistir una `pendingAppraisal` y decidir la cotización de forma determinista para que recargar no permita repetirla. Cobro **atómico** (saldo + recibo + borrado de la pendiente en una operación).
3. **Importación y arranque.** Validar con un _sanitizer_ los campos del guardado importado (niveles ≤ `max`, índices de mapa válidos, números finitos, tipos). Si `localStorage` está bloqueado, el juego arranca igualmente sin guardar y avisa discretamente.
4. **Selección de objetivo:** el más cercano **al cursor** dentro del alcance, como pide el brief.
5. **Botón de saltar la animación** de la tasación, visible y operativo.
6. **Desacoplar el audio:** la simulación emite **eventos** (`hit`, `crit`, `break`, `pickup`, `buy`…) en una cola y la capa de audio los consume. `game/` no importa nada de `audio/`.
7. **`core/rng`** con semilla; prohibido `Math.random()` en `game/` (se tolera solo en efectos puramente visuales de `render/`, por ejemplo la posición de las estrellas).
8. **Release solo con Node:** sustituir `scripts/package_release.py` por `scripts/package-release.mjs` para que `npm run release` no necesite Python. Mantener la misma salida (`release/index.html` y zip con `index.html` en la raíz) y volver a generar los archivos en el repo.
9. **Prueba jugada:** el contrato HTML-código y `scripts/smoke.mjs` son obligatorios. El smoke usa `jsdom` (solo desarrollo); aprobación registrada para v0.3.3 en `docs/DECISIONS.md`. No cierres hitos sin comprobación manual en navegador real. Si está bloqueada, marca la parte visual pendiente y documenta pasos de reproducción.

---

## 3. Cambios pedidos por el autor

### 3.1 Marca y versión

- **Eliminar el texto "SALVAMENTO ESPACIAL"** de la interfaz (`index.html`, línea `menu-edition`) y del `<title>` (queda `Orbital Scrap`). No debe aparecer en ninguna pantalla.
- **Versión en una esquina inferior** (por defecto abajo a la derecha), pequeña y con poca opacidad, visible en **todas** las pantallas (menú, base, expedición y opciones), sin tapar controles ni el HUD. Formato `v0.3.0`.
- La versión se toma de **`package.json`** (inyectada en el build con `define` de Vite, por ejemplo `__APP_VERSION__`) para que nunca haya dos números distintos. Elimina las cadenas `v0.2.1` escritas a mano.

### 3.2 La "Tasación de la basura orbital de hoy" (antes gachapón) y el día lunar

**Concepto:** cada expedición es un **día lunar**. Al terminar, un **tasador** cotiza la carga según el mercado "de hoy": la cotización multiplica los créditos. Ya no se habla de gachapón ni de ruleta en la interfaz.

- **Día lunar:** `lunarDay = rondas completadas + 1` (el guardado ya cuenta rondas; no hace falta campo nuevo). Se muestra en la cabecera de la expedición ("Día lunar 12"), en la pantalla de fin de ronda ("Atardece en el día lunar 12") y en la tasación. En las rondas de jefe se llama **"Eclipse"** (`Día lunar 15 · Eclipse`). En la base se muestra un icono de **fase lunar** que cambia con el día (8 fases cíclicas).
- **Textos** (todos en `src/ui/strings.ts`, nada suelto en `main.ts` ni en `index.html`):

| Antes                                  | Ahora                                                             |
| -------------------------------------- | ----------------------------------------------------------------- |
| Pestaña "Gachapón"                     | "Tasación"                                                        |
| Título "Gachapón"                      | "Tasación de la basura orbital de hoy" (subtítulo: `Día lunar N`) |
| "Girar gachapón"                       | "Tasar la carga"                                                  |
| "Resultado guardado"                   | "Tasación registrada"                                             |
| "Resuelve el gachapón antes de salir." | "Tasa la carga antes de salir."                                   |
| "La ruleta convierte tu chatarra…"     | "El tasador te dice a cuánto cotiza hoy la basura orbital."       |
| `{n} de chatarra × {m} = +créditos`    | `Cotización del día ×{m} · {n} de chatarra = +{créditos}`         |
| Mejora "Gachapón afinado"              | "Tasador experto"                                                 |

- **Cotizaciones** (con sus pesos actuales): ×1 "Mercado saturado", ×1,5 "Día tranquilo", ×2 "Buena demanda", ×3 "Escasez", ×5 "Subasta", ×10 "Fiebre del oro lunar". Se muestra el nombre de la cotización además del multiplicador.
- **Internamente** (código en inglés) usa `appraisal` y `lunarDay`. Los ids antiguos de guardado (`roulette`, `coins`, etc.) **no cambian** para no romper partidas; solo cambian los textos.
- La animación sigue siendo **saltable** y el resultado se **decide antes de animar** (ver 2.2). Actualiza `README.md`, `docs/` y las pruebas con la nueva terminología.

### 3.3 Chatarra más resistente al principio

Valores iniciales propuestos (en datos, no en lógica). Con daño inicial 4 y cooldown 2 s, una ronda de 15 s permite unos 7 golpes: los satélites deben seguir siendo una meta de varias rondas hasta mejorar el gancho.

| Tipo             | Vida v0.2.1 | Vida v0.3 | Valor v0.2.1 | Valor v0.3 |
| ---------------- | ----------: | --------: | -----------: | ---------: |
| `fragment`       |           1 |         3 |            1 |          1 |
| `chunk`          |           6 |        10 |            4 |          5 |
| `satellite`      |          30 |        40 |           20 |         24 |
| Jefe del mundo 1 |         280 |       350 |            — |          — |

- El mundo 2 conserva sus multiplicadores (vida ×1,8 / valor ×1,6).
- Con vida 3 el daño en área inicial (2) ya **no** revienta fragmentos de un golpe: mejorar el área gana valor.
- **Comprueba el ritmo** con la simulación de economía: primer satélite roto antes de la ronda 4 y primer jefe en **15–25 min** de juego activo. Si se sale, ajusta primero **los costes iniciales del árbol** (por ejemplo `damage` y `cooldown`), no la vida.

### 3.4 Árbol de habilidades en ocho ramas

Implementa [SKILL_TREE.md v2](docs/SKILL_TREE.md). H1.1 activa los 37 nodos iniciales de Ola 1; H1.4 activa tres nodos defensivos; H1.5 añade once nodos de pulso y electricidad. Los nodos restantes se incorporan con sus sistemas. Al principio solo se ve Cable reforzado.

### 3.5 Opciones ampliadas

Pantalla de Opciones con secciones. Todo se guarda en `save.settings` y se aplica al instante.

**Audio**

- **Volumen general, Música y Efectos** como tres deslizadores independientes (0–100 %, con el porcentaje visible) y un interruptor de silencio por cada uno. Al soltar el deslizador de efectos suena una muestra.
- Mezclador con nodos `master → music` y `master → sfx`; los volúmenes antiguos (`volume`) se migran a `master`.

**Accesibilidad**

- **Modo daltónico:** Desactivado · Protanopía/Deuteranopía (rojo-verde) · Tritanopía (azul-amarillo) · Monocromo de alto contraste. Ver 3.7.
- **Alto contraste** (bordes más gruesos y fondos más oscuros en el HUD).
- **Reducir movimiento y efectos** (por defecto según `prefers-reduced-motion`): sin temblor, menos partículas, transiciones cortas.
- **Intensidad del temblor** 0–100 % (sustituye al interruptor; `true` migra a 100 y `false` a 0).
- **Números de daño:** activar/desactivar y tamaño (S, M, L).
- **Tamaño del texto** de la interfaz (90–130 %).

**Juego**

- Auto-iniciar la siguiente ronda (desactivado por defecto) · Mostrar el alcance del gancho (activado por defecto) · Pausar al perder el foco (activado) · Botón de pantalla completa.

**Datos**

- Recordar mi partida en este navegador (desactivado por defecto).
- Exportar, importar y reiniciar progreso (con confirmación), también accesibles desde Opciones.

### 3.6 Música espacial lo-fi (procedural, sin archivos)

Generada con Web Audio API, sin audios externos. Módulos: `src/audio/mixer.ts` (buses), `src/audio/music/theory.ts` (acordes y escalas, **funciones puras**), `src/audio/music/patterns.ts` (patrones rítmicos y melódicos), `src/audio/music/engine.ts` (programador de notas).

- **Sonido lo-fi espacial:** tempo lento (68–78 BPM) con _swing_; acordes de séptima/novena (`maj9`, `min9`, `maj7`) con pads de ondas suaves y filtro paso bajo; piano eléctrico sencillo (síntesis FM suave con envolvente corta); bajo sub redondo; percusión muy suave (bombo, caja y charles con ruido filtrado); **crepitar de vinilo** y **tape wobble** (modulación lenta de afinación); reverb sintética con respuesta al impulso generada por ruido con decaimiento; pequeño _ducking_ del pad con el bombo.
- **Tres ambientes** con _crossfade_ de ~2 s al cambiar de escena: **Base** (más calma, sin percusión o con muy poca), **Expedición** (percusión suave y arpegios) y **Jefe** (tonalidad menor, pulso más marcado, un poco más de tensión).
- **Generativa y no repetitiva:** progresiones y variaciones salen de un RNG con semilla basada en el **día lunar**, de modo que cada día suena distinto pero reproducible.
- **Programador con anticipación** (~100 ms, temporizador cada ~25 ms) para precisión rítmica; máximo ~8 voces simultáneas; desconectar los nodos al terminar para no perder memoria.
- Se pausa al ocultar la pestaña y al silenciar (suspende el `AudioContext`). Solo arranca tras la primera interacción del usuario. Música a volumen razonable por defecto (por ejemplo 0,5 del general), siempre por debajo de los efectos.
- **Pruebas:** generación de progresiones y patrones con RNG sembrado, rangos de notas y duración de compases (lógica pura). El render de audio se verifica a mano.

### 3.7 Modo daltónico y accesibilidad visual

- **No depender solo del color:** cada tipo de chatarra se distingue también por **forma o patrón** (fragmento: círculo; trozo: poliedro facetado; satélite: cuerpo con paneles); los tipos especiales llevan marca propia (explosivo: contorno puntiagudo y "!"; dorado: destello en estrella; blindado: doble borde; magnético: arcos concéntricos). Los **críticos** se distinguen por tamaño, contorno y sufijo "!", no solo por color. El anillo de cooldown usa trazo discontinuo; las fases del jefe, marcadores en la barra.
- **Paletas por tema** en `palette.ts`. Para los modos de daltonismo parte de la paleta de **Okabe-Ito** (`#E69F00`, `#56B4E9`, `#009E73`, `#F0E442`, `#0072B2`, `#D55E00`, `#CC79A7`) y evita pares rojo/verde o azul/amarillo según el modo. Sin hex sueltos fuera de `palette.ts`.
- **Pruebas:** cada tema cumple contraste de texto ≥ 4,5:1 sobre su fondo y las categorías de chatarra son distinguibles entre sí en luminosidad. Documenta en `docs/ACCESSIBILITY.md` cómo comprobarlo con simuladores de daltonismo del navegador.

---

## 4. Alcance pendiente de la v0.2 (ahora en la v0.3)

Todo como **datos** sobre sistemas genéricos. Las especificaciones detalladas de cada pieza están aquí; no hay otro documento.

**Mundo**

- **4 mapas** (mínimo 3), cada uno con paleta, fondo y siluetas propios, multiplicadores, tabla de _spawn_, jefe y **una mecánica por parámetros** (campo magnético que arrastra, agujero de gusano que teletransporta, zona de gravedad que hace orbitar…).
- **Chatarra especial:** `explosive` (daño en cadena con profundidad máxima 2), `magnetic`, `golden` (×10 de valor, poca vida, desaparece), `armored` (reduce daño no crítico), más **6 o más tipos nuevos** repartidos por mapas, con aspecto y sonido propios.
- **Jefes:** uno por mapa con **3 fases** (umbrales 66 % y 33 %), comportamiento por datos y mecánica distinta (núcleo que solo recibe daño completo con críticos, escudos por zonas, oleadas…). Una aparición por expedición al reunir el umbral de chatarra del día. El jefe entra por un lado y concede diez segundos extra. Pantalla de victoria con resumen y recompensa. Derrota sin penalización.
- **Eventos de ronda** (mínimo 6): lluvia de meteoritos, tormenta solar (reduce cooldown), cometa dorado, nube magnética, chatarra congelada, marea de fragmentos. 25 % de probabilidad por ronda, un evento como máximo, cartel de aviso, nunca en rondas de jefe.

**Progresión**

- **Tasación ampliada:** cotizaciones especiales (ficha de repetición, jackpot, "doble o nada") y **pity timer** (tras varios días flojos, el siguiente garantiza un mínimo).
- **Drones recolectores** (varios tipos) y su rama de mejoras.
- **Progreso offline** con tope configurable y mensaje de resumen al volver.
- **Prestigio "Reciclar la estación":** reinicia créditos, mejoras y progreso a cambio de puntos permanentes que multiplican la economía y desbloquean mejoras exclusivas. Confirmación clara y vista previa de lo que se gana.
- **Contratos y misiones** (por ejemplo "recoge 50 paneles solares") que se renuevan **cada N días lunares**, más un **contrato diario**.
- **Ronda diaria con semilla** derivada de la fecha real, con mejor marca guardada en local.

**Taller de nave**

- Interfaz `Weapon` real: el gancho la implementa y la nave tiene **ranuras** desbloqueadas por el árbol.
- **4 tipos de arma o torreta como mínimo** (láser de objetivo único, ráfaga, mina orbital de área, pulso que empuja piezas), con mejoras propias.
- **Cosméticos** (colores y estelas de la nave, aspecto del cable, pegatinas) desbloqueables por logros, contratos o prestigio.
- Pestaña "Taller" en la base.

**Meta**

- **30 o más logros** con recompensas pequeñas y **enciclopedia de chatarra** (cada objeto nuevo se registra con una descripción breve con humor; completarla da un bonus).
- **Estadísticas** (totales, récords por mapa, créditos por minuto) y resumen al final de cada día lunar.
- **Tutorial** breve en la primera ronda y ayudas contextuales.
- **Juice:** temblor, partículas, sonidos de golpe/crítico/rotura/recogida y transiciones, siempre respetando las opciones de accesibilidad.

**Distribución (itch.io)**

- Botón de pantalla completa, pantalla inicial "Pulsa para empezar" (activa el audio), canvas adaptable al iframe (1280×720 por defecto), `localStorage` bloqueado sin romper el juego, y `docs/ITCH.md` con descripción corta, controles, novedades y capturas.
- README: sección "Jugar" (abrir `release/index.html`) y "Publicar en itch.io" (crear proyecto, Kind = HTML, subir el zip, marcar "This file will be played in the browser", tamaño del visor y pantalla completa).

### Fuera de alcance

Soporte táctil, multijugador, cuentas, ranking online, frameworks de juego y assets externos. Si algo mejora el juego y no está aquí, **proponlo en "Propuestas" de `docs/DECISIONS.md`** y no lo implementes sin aprobación.

---

## 5. Hitos y puertas de calidad

Trabaja por hitos, en orden. Cada hito termina con `npm run lint`, `npm test` y `npm run build` en verde, el juego **comprobado jugando**, `docs/STATUS.md` actualizado, `release/` regenerado y commits pequeños.

| Hito                                         | Contenido                                                                                                                                                                                                                                                                                         | Criterio de aceptación                                                                                                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **H1**                                       | Quick wins: 3.1 (marca y versión), 3.2 (tasación y día lunar), 3.3 (chatarra más resistente), corrección 2.1, crear `docs/ROADMAP.md`                                                                                                                                                             | No queda la palabra "gachapón" ni "SALVAMENTO ESPACIAL" en la interfaz; versión visible en todas las pantallas y leída de `package.json`; el cálculo de créditos da 23 en el caso del ejemplo; tests actualizados. |
| **H1.1 · Hotfix 0.3.1**                      | Guardado en archivo, alcance visible, vuelo suavizado, densidad por pantalla, jefe en expedición, puntero sobre el HUD y árbol v2                                                                                                                                                                 | Comprobar jugando las nueve peticiones de H1.1.                                                                                                                                                                    |
| **H1.2 · Base compacta (v0.3.2)**            | Rediseño de base según `docs/UI_BASE_0.3.2.md`                                                                                                                                                                                                                                                    | Sin scroll de página ni panel en 1280 × 720 y 1024 × 600; compra visible; estado en una línea.                                                                                                                     |
| **H1.3 · Estabilidad y ajustes (v0.3.3)**    | Contrato DOM/HTML, smoke test, bucle y errores robustos, correcciones de la base, alcance del gancho y Desguace profundo                                                                                                                                                                          | Menú → base → expedición → tasación → segunda expedición sin errores en navegador real; alcance nuevo; nodo temprano y piezas adicionales correctas.                                                               |
| **H1.4 · Integridad y peligros (v0.3.4)**    | Integridad, daño de colisión, avería, hostiles telegrafiados desde el mundo 2, ajuste de daño y tres mejoras defensivas                                                                                                                                                                           | Colisiones con invulnerabilidad y resistencia; avería retiene 60 % una vez; el mundo 1 no genera hostiles; aviso ≥1 s; guardado v2 migra a v3 con respaldo.                                                        |
| **H1.5 · Pulso, rayos y reliquias (v0.3.5)** | Clic de pulso, racha y tormenta, chatarra dorada, catálogo de 24 reliquias temporales, migración de guardado v4                                                                                                                                                                                   | Pulso con recarga/buffer; cadenas sembradas y jefe con embestida telegrafiada interrumpible; inventario de 3 con reemplazo; reliquias se limpian al cerrar el día.                                                 |
| **H2**                                       | Fundaciones: 2.2 a 2.9 (persistencia de tasación, sanitizer, rng, audio por eventos, objetivo al cursor, saltar animación, release con Node); datos fuera de `CONFIG`; fragmentación y _spawn_ por datos; separar `main.ts`; guardado v2 con migración y copia de seguridad; validación de tablas | Una partida v1 migra sin perder nada; recargar en cualquier punto de la tasación no permite cobrar dos veces ni perder la carga; añadir un tipo de chatarra nuevo = solo datos (demuéstralo).                      |
| **H3**                                       | 3.5 y 3.7: opciones ampliadas, mezclador, modo daltónico y accesibilidad                                                                                                                                                                                                                          | Tres volúmenes independientes; los cuatro modos de color funcionan; el juego es comprensible sin color.                                                                                                            |
| **H4**                                       | 3.6: música lo-fi con tres ambientes                                                                                                                                                                                                                                                              | Se oye música distinta en base, expedición y jefe con _crossfade_; los deslizadores la controlan; sin fugas ni cortes.                                                                                             |
| **H5**                                       | 3.4: árbol de 77 nodos en ocho ramas, UI por ramas, simulación de economía y `docs/BALANCE.md`                                                                                                                                                                                                    | 41 nodos activos con requisitos; la simulación de economía confirma los tiempos objetivo.                                                                                                                          |
| **H6**                                       | Mundo: mapas 3–4, chatarra especial, jefes de 3 fases                                                                                                                                                                                                                                             | Se pueden completar todos los mapas con sus jefes; todo por datos.                                                                                                                                                 |
| **H7**                                       | Eventos de ronda, tasación ampliada y pity, contratos, ronda diaria                                                                                                                                                                                                                               | Eventos y contratos funcionan y se anuncian; ronda diaria reproducible con semilla.                                                                                                                                |
| **H8**                                       | Drones, offline, prestigio, Taller (Ola 2 del árbol)                                                                                                                                                                                                                                              | El ciclo completo de prestigio funciona y está probado; ≥4 armas equipables.                                                                                                                                       |
| **H9**                                       | Logros, enciclopedia, estadísticas, tutorial, juice, `docs/ITCH.md`, `CHANGELOG.md`, versión 0.3.0                                                                                                                                                                                                | Sesión de 20 minutos fluida a 60 FPS y zip listo para itch.io.                                                                                                                                                     |

Si un hito crece demasiado, **divídelo** y registra el motivo en `DECISIONS.md`.

---

## 6. Reglas de arquitectura (innegociables)

1. **Lógica separada de la presentación.** `core/` y `game/` no tocan DOM, canvas ni `AudioContext`. `game/` no importa `audio/`: emite eventos.
2. **Todo contenido y valor balanceable es dato** en `src/game/data/` y `config.ts`. Sin números mágicos ni `if` por tipo de contenido. Añadir contenido = añadir una entrada.
3. **Los datos se validan** con tests (ids únicos, referencias válidas, ciclos en el árbol, pesos positivos, costes crecientes).
4. **RNG con semilla** (`core/rng`) en toda la lógica. Sin `Math.random()` en `game/`.
5. **Paso de tiempo fijo** con acumulador; pausa si la pestaña se oculta; `dt` limitado al volver.
6. **Stats derivadas en un único sitio** (`deriveStats`): base + árbol + prestigio + armas + cosméticos que afecten.
7. **Números grandes tras `core/bignum`** (monedas, chatarra, costes, prestigio). Se puede sustituir la implementación por una librería de números grandes detrás de la misma API si hace falta (justificar en `DECISIONS.md`).
8. **Resultados decididos antes de animar** y animaciones saltables.
9. **Interfaz `Weapon` común** para gancho, torretas y drones atacantes; el daño recibe `source` y tipo.
10. **Paleta centralizada y por temas** en `palette.ts`. Sin hex sueltos.
11. **Textos centralizados** en `src/ui/strings.ts` (español).
12. **Guardado versionado y migrable.** Cada cambio de esquema = nueva versión + migración + test + copia de seguridad previa.

### Estructura objetivo

```
src/
  core/        rng, math, bignum, loop
  game/
    config.ts   data/ (debris, maps, bosses, upgrades, skill-tree, appraisal,
                events, contracts, achievements, turrets, cosmetics, encyclopedia)
    state.ts    stats.ts    systems/    weapons/    scenes/
  ui/          base (árbol, tasación, taller, logros…), hud, ajustes, strings
  render/      palette (temas), layers/, draw/, fx/
  audio/       mixer.ts, synth.ts, music/ (theory, patterns, engine)
  save/        schema, migrations, storage, sanitize
docs/          BRIEF, ROADMAP, STATUS, DECISIONS, BALANCE, CONTENT,
               SKILL_TREE, ACCESSIBILITY, ITCH
scripts/       package-release.mjs
release/       index.html y orbital-scrap-itch.zip
```

---

## 7. Recetas para añadir contenido

Mantén `docs/CONTENT.md` con el catálogo y estas recetas.

- **Chatarra:** entrada en `data/debris.ts` (`hp`, `value`, `radius`, `breaksInto`, `collectable`, `behavior`, `render`, `shape`, `sound`, `encyclopedia`) + tabla de _spawn_ de uno o más mapas.
- **Mapa:** entrada en `data/maps.ts` (multiplicadores, `spawnTable`, `palette`, mecánica por parámetros, `boss`, `bossThreshold`, requisito) + fondo en `render/layers/`.
- **Jefe:** `data/bosses.ts` con `phases[]` (`hpThreshold`, `behavior`, `render`, `damageRules`, `wave`).
- **Mejora:** `data/skill-tree.ts` y `data/upgrades.ts` (rama, requisitos, coste, máximo, efecto).
- **Evento, contrato, logro, cosmético, arma:** su tabla con condición declarativa (por ejemplo `{ stat: 'satellitesBroken', gte: 100 }`).

## 8. Rendimiento

- 60 FPS con el máximo de entidades del peor mapa más un evento, drones, torretas y música.
- **Pools** para partículas, fragmentos, números flotantes y proyectiles; nada de crear objetos en el bucle caliente. Fondos estáticos en canvas _offscreen_.
- Límites duros en `config` (entidades, cadena de explosiones, partículas por frame) con degradación elegante. Rejilla espacial si las colisiones se vuelven lentas.
- El audio no debe notar la carga: pocas voces, nodos reutilizados o desconectados al terminar.

## 9. Balance y economía

- Documenta curvas de coste y recompensa en `docs/BALANCE.md` con una tabla de tiempo hasta cada jefe.
- Escribe una **simulación de economía** (script o test) con estrategias simples de compra que estime el tiempo a cada hito y detecte curvas rotas.
- Primer jefe en **15–25 min** de juego activo; cada mapa posterior, algo más. El offline y el prestigio tienen topes y rendimientos decrecientes en datos.

## 10. Calidad, tests y estilo

- Prettier y ESLint mandan. Sin `any`, sin `@ts-ignore` sin motivo, sin `console.log` de depuración en commits finales.
- Código en inglés; interfaz y documentación en español. Archivos de ~300 líneas como máximo (divide si pasan). Comenta el porqué.
- **Tests obligatorios:** daño/crítico/área, fragmentación por datos, costes (incluida compra en bloque), tasación con RNG sembrado y pity, cobro único y recarga en cada punto, stats derivadas y todos los nodos del árbol, fases de jefe, eventos, contratos y logros, offline con tope, prestigio, migraciones, sanitizer de importación, validación de tablas, música (teoría y patrones) y contraste de paletas.
- **Contrato DOM/código:** `src/ui/dom-contract.test.ts` valida cada id estático buscado en la interfaz y la estructura de la base.
- **Smoke:** `npm run smoke` compila y ejecuta `scripts/smoke.mjs` contra `dist/` en jsdom; recorre dos expediciones y una tasación.
- **Errores globales:** registra `error` y `unhandledrejection`, avisa una sola vez con acceso a Guardar partida. Un error de fotograma no debe detener `requestAnimationFrame`.
- **Release:** `npm run release` ejecuta lint, tests, smoke y build antes de empaquetar. Debe usar Node, no Python.
- **Publicación en GitHub:** al actualizar la versión del juego, crea o actualiza el Release de GitHub correspondiente a la etiqueta `vX.Y.Z`, márcalo como el más reciente y adjunta `release/orbital-scrap-itch.zip` después de ejecutar `npm run release`. Resume las novedades desde `docs/CHANGELOG.md`.
- `STATUS.md` distingue las pruebas automatizadas de la verificación en navegador real. Si la revisión visual no se hizo, el hito queda pendiente de verificación visual.
- Un bug corregido añade el test que lo habría detectado. Sin tiempos reales en tests: `dt` simulado y RNG sembrado.

## 11. Dependencias, Git y documentación

- Mantén el proyecto ligero. Cualquier dependencia nueva (runtime o de desarrollo, incluida Playwright o una librería de números grandes) se justifica en `DECISIONS.md` y **espera aprobación del autor**. Sin imágenes, fuentes ni audios externos.
- `jsdom` es una dependencia de desarrollo autorizada para el smoke de H1.3; decisión y tamaño aproximado en `docs/DECISIONS.md`.
- Commits pequeños en imperativo e inglés con prefijo `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`. Los cambios de formato masivos y los refactors grandes van en commits aparte. Una rama por hito si se usan ramas. Sin secretos en el repo.
- Documentación al día: `README.md`, `STATUS.md`, `DECISIONS.md` (con "Propuestas"), `BALANCE.md`, `CONTENT.md`, `ROADMAP.md`, `ACCESSIBILITY.md`, `ITCH.md`, `CHANGELOG.md` y especificaciones de hito como `UI_BASE_0.3.2.md` y `HOTFIX_0.3.3.md`. Si una decisión del autor se pierde, quedó en `chat.md`: léelo al empezar cada hito.

## 12. Cómo comunicarte

- Al empezar un hito: resume en pocas líneas qué vas a hacer.
- Al terminar: **qué se hizo**, **cómo probarlo** (pasos concretos), **decisiones tomadas**, **qué queda pendiente o qué riesgos ves**.
- Si algo bloquea de verdad, para y pregunta dejando el proyecto compilando. Las dudas pequeñas se resuelven con el valor por defecto y se registran.

## 13. Lo que NO debes hacer

- Mezclar lógica con render, DOM o audio, ni dejar números mágicos, hex sueltos, `if` por tipo de contenido o `Math.random` en `game/`.
- Cambiar ids de guardado, o romper partidas: toda migración con copia de seguridad y test.
- Introducir frameworks, assets externos, soporte táctil, multijugador o cuentas.
- Mostrar "gachapón", "ruleta" o "SALVAMENTO ESPACIAL" en la interfaz.
- Dar un hito por terminado sin haber **jugado** la funcionalidad, ni dejar código muerto, TODOs sin dueño o `console.log` en los commits finales.

## 14. Definición de "hecho" (por hito)

- [ ] `npm run lint`, `npm test` y `npm run build` pasan sin errores ni _warnings_.
- [ ] Comprobado jugando; criterios del hito cumplidos.
- [ ] Abierto y jugado en un navegador real. Si no fue posible, el hito se marca como _pendiente de verificación visual_.
- [ ] Tests de la lógica nueva y validación de tablas en verde.
- [ ] Sin números mágicos, colores sueltos ni `Math.random` en `game/`.
- [ ] Guardado compatible (migración probada si cambió el esquema).
- [ ] `release/` regenerado con `npm run release` y abriendo con doble clic.
- [ ] `STATUS.md`, `DECISIONS.md`, `README.md` y `CHANGELOG.md` actualizados.
- [ ] Commits limpios y descriptivos.

---

_Empieza por el hito H1 y avanza en orden._
