# AGENTS.md — Orbital Scrap v0.2 "Gran expansión"

Guía de trabajo para agentes de código (Codex y similares). Léela entera **antes de tocar nada**. Sustituye al `AGENTS.md` de la v0.1.

- Diseño original del juego: [`docs/ORBITAL_SCRAP_BRIEF.md`](docs/ORBITAL_SCRAP_BRIEF.md).
- Hoja de ruta: [`docs/ROADMAP.md`](docs/ROADMAP.md). **Cambio de alcance:** todo lo que ese documento reparte entre las versiones 0.2, 0.3, 0.4 y 0.5 pasa a ser la **v0.2**. Sus secciones 2.1 a 2.5 (boss con fases, mapa 2, chatarra especial, eventos de ronda y juice) siguen siendo la especificación detallada de esas piezas. En el Hito A2 reescribe `docs/ROADMAP.md` para reflejar este nuevo reparto (la v0.3 pasa a ser "pulido y 1.0").
- Prioridad de documentos: en lo técnico y de proceso manda este archivo; en el diseño del juego manda el brief; si algo no está definido, elige el valor por defecto razonable, **regístralo en `docs/DECISIONS.md`** y sigue.

---

## 1. Estado actual (v0.1) y qué cambia

La v0.1 ya existe y funciona: Vite + TypeScript estricto + Canvas 2D, ronda con gancho automático, chatarra con fragmentación, base con gachapón y árbol de 10 mejoras planas, 2 mapas con boss de 2 fases, guardado versionado en `localStorage` (con copia ante JSON dañado), exportar/importar partida y sonido procedural. Son unas 780 líneas de código repartidas en `core/`, `game/` (`config.ts`, `state.ts`, `data/upgrades.ts`, `systems/{simulation,damage,economy}.ts`), `render/palette.ts`, `audio/synth.ts` y un `main.ts` de ~290 líneas que mezcla bucle, render y UI.

**Limitaciones que hay que resolver antes de añadir contenido en masa** (la v0.2 multiplica el contenido por 5 o más y la estructura actual no lo soporta):

1. **Todo el contenido vive en `CONFIG` con `as const`** (mapas, tipos de chatarra, mejoras). Añadir cosas ahí no escala. Hay que pasar a **tablas de datos tipadas** en `src/game/data/`.
2. **La fragmentación y la selección de tipos están en el código** (`chooseKind`, `breakDebris` con `if` por tipo). Debe ser **dato** (`breaksInto`, tablas de *spawn* por mapa).
3. **`Math.random` se usa como valor por defecto** en varias funciones y no hay módulo de RNG con semilla. La ronda diaria, los eventos, los contratos y los tests reproducibles lo necesitan.
4. **`main.ts` es un monolito.** Hay que separarlo en bucle/escenas, render y UI antes de crecer.
5. **Para jugar hace falta `npm install && npm run dev`.** El autor quiere un juego que se abra **con doble clic** y se suba a **itch.io**. No existe todavía build autocontenido ni carpeta `release/`.
6. **Guardado `v1` con campos fijos.** La v0.2 añade mucho estado nuevo: necesita `v2` con **migración** desde `v1` sin perder progreso.
7. **El estilo del código es muy denso** (líneas larguísimas, varias sentencias por línea). Aplica Prettier con la configuración existente en un **commit separado** (solo formato, sin cambios de lógica) antes de refactorizar.
8. Existe una interfaz `Weapon` y `shipSlots` vacío, pero el gancho no la usa. La v0.2 incluye el Taller de nave, así que hay que **hacerla real**.

---

## 2. Alcance de la v0.2

La v0.2 es una **gran expansión de contenido** sobre una base técnica reforzada. Todo se implementa **como datos** sobre sistemas genéricos.

### Bloque A — Fundaciones (obligatorio y primero)
- **A1. Auditoría:** compara el repo con el brief, comprueba jugando qué funciona y escribe `docs/STATUS.md` (hecho y verificado / a medias / pendiente).
- **A2. Estructura y datos:** formato con Prettier (commit aparte), `core/rng.ts` con semilla, separar `main.ts`, mover contenido de `CONFIG` a `src/game/data/` (debris, maps, bosses, upgrades, roulette, events, contracts, achievements, turrets, cosmetics), sistemas genéricos de fragmentación y *spawn* guiados por datos. Reescribir `docs/ROADMAP.md`.
- **A3. Guardado v2:** nuevo esquema, migración `v1 → v2` con tests, copia de seguridad automática antes de migrar.
- **A4. Distribución sin npm:** build **autocontenido** y carpeta `release/` (ver sección 6).

### Bloque B — Mundo (mapas, chatarra, bosses, eventos)
- **Mapas:** de 2 a **4 mapas** (mínimo 3, el cuarto si el tiempo lo permite), cada uno con paleta, fondo y siluetas propias, multiplicadores de vida/valor, tabla de *spawn*, jefe y **una mecánica propia** definida por parámetros (por ejemplo campo magnético que arrastra, agujero de gusano que teletransporta, zona de gravedad que hace orbitar).
- **Chatarra especial:** `explosive` (daño en cadena con profundidad máxima), `magnetic`, `golden`, `armored`, más **al menos 6 tipos nuevos de basura** distribuidos entre los mapas (restos de casco, tanques, contenedores, paneles, núcleos, etc.), con aspecto y sonido reconocibles.
- **Bosses:** un jefe por mapa con **3 fases**, comportamiento por datos y una mecánica distinta en cada uno (por ejemplo núcleo que solo recibe daño completo con críticos, escudos que se rompen por zonas, invocación de oleadas). Pantalla de victoria con resumen y recompensa.
- **Eventos de ronda:** mínimo **6** (lluvia de meteoritos, tormenta solar que reduce el cooldown, cometa dorado, nube magnética, chatarra congelada, marea de fragmentos…), con probabilidad por ronda, cartel de aviso y nunca en rondas de boss.

### Bloque C — Progresión incremental
- **Árbol de habilidades ampliado:** pasar de 10 mejoras planas a un **árbol por ramas** (Gancho, Nave, Economía, Automatización, Taller) con **30 o más nodos**, requisitos entre nodos, niveles máximos y efectos `add`/`mult` sobre stats.
- **Gachapón ampliado:** casillas especiales (ficha extra de giro, jackpot raro, "doble o nada") y **pity timer** (tras varios giros flojos, el siguiente garantiza un mínimo). El resultado se sigue decidiendo antes de animar y la animación sigue siendo saltable.
- **Drones recolectores:** ayudantes automáticos que recogen piezas sueltas y/o golpean, con varios tipos y su propia rama de mejoras.
- **Progreso offline:** al volver a la base se acumula chatarra por el tiempo ausente, con **tope** configurable para no romper la economía, y un mensaje de resumen.
- **Prestigio ("Reciclar la estación"):** reinicia monedas, mejoras y progreso de mapas a cambio de **puntos permanentes** que multiplican la economía y desbloquean mejoras exclusivas. Debe haber confirmación clara y mostrar cuánto se gana antes de reciclar.
- **Contratos y misiones:** objetivos del tipo "recoge 50 paneles solares" con recompensa, contratos que se renuevan y un **contrato diario**.
- **Ronda diaria con semilla:** la misma chatarra para todos los jugadores ese día (semilla derivada de la fecha), con mejor marca guardada en local.

### Bloque D — Taller de nave
- **Interfaz `Weapon` real:** el gancho pasa a implementarla; la nave tiene **ranuras** (`slots`) que se desbloquean con progresión.
- **Torretas y armas:** mínimo **4 tipos** (por ejemplo torreta láser de objetivo único, torreta de ráfaga, mina orbital de área, pulso que empuja piezas hacia la nave), cada uno con mejoras propias y reglas de daño por `source`/tipo.
- **Cosméticos:** colores y estelas de la nave, aspecto del cable/gancho y pegatinas, desbloqueables por logros, contratos o prestigio.
- **Pestaña "Taller"** en la base para equipar y mejorar.

### Bloque E — Meta y calidad de vida
- **Logros** (30 o más, con recompensas pequeñas) y **enciclopedia de chatarra** (cada objeto nuevo se registra con una descripción breve y con humor; completarla da un bonus).
- **Estadísticas:** totales, récords por mapa, gráfica de monedas por minuto, resumen al final de cada ronda.
- **Ajustes:** volumen, temblor, **reducir efectos**, auto-iniciar ronda, "comprar máx" en todo el árbol.
- **Tutorial** breve en la primera ronda y mensajes de ayuda contextuales.
- **Pasada de juice:** temblor, partículas, sonidos de golpe/crítico/rotura/recogida, transiciones.

### Bloque F — Publicación
- Versión visible en el menú (`v0.2.0`), `CHANGELOG.md`, texto y capturas para itch.io (ver sección 6).

### Fuera de alcance de la v0.2
Soporte táctil/móvil, multijugador, cuentas, ranking online, frameworks de juego, assets externos. Si crees que algo mejora el juego y no está aquí, **propónlo en la sección "Propuestas" de `docs/DECISIONS.md`** y no lo implementes sin aprobación.

---

## 3. Orden de trabajo y puertas de calidad

Trabaja **por hitos**, en orden. No empieces un hito sin cerrar el anterior. Cada hito termina con: `npm run lint`, `npm test` y `npm run build` en verde, el juego **comprobado jugando**, `docs/STATUS.md` actualizado y commits pequeños.

| Hito | Contenido | Criterio de aceptación |
|---|---|---|
| **H0** | A1 + formato Prettier (commit aparte) | `docs/STATUS.md` creado; el formato no cambia el comportamiento. |
| **H1** | A2: RNG, separación de `main.ts`, datos fuera de `CONFIG`, fragmentación y *spawn* por datos | El juego se comporta igual que en v0.1; añadir un tipo de chatarra nuevo = solo añadir datos (demuéstralo con uno). |
| **H2** | A3 + A4: guardado v2 con migración y release sin npm | Una partida v1 se migra sin perder nada; doble clic en `release/index.html` funciona completo. |
| **H3** | Mapas, chatarra especial y bosses (Bloque B, sin eventos) | Se puede jugar y completar todos los mapas con sus jefes. |
| **H4** | Eventos de ronda + árbol ampliado + gachapón ampliado (Bloque C, primera parte) | Los eventos funcionan y se anuncian; el árbol tiene 30+ nodos con requisitos. |
| **H5** | Drones, offline, contratos, ronda diaria, prestigio (Bloque C, segunda parte) | El ciclo completo de prestigio funciona y está cubierto por tests. |
| **H6** | Taller de nave: armas, torretas, cosméticos (Bloque D) | Se pueden equipar y mejorar ≥4 armas/torretas. |
| **H7** | Logros, enciclopedia, estadísticas, tutorial, ajustes (Bloque E) | Todo se guarda y persiste entre sesiones. |
| **H8** | Juice, balance y publicación (Bloque F) | Sesión de 20 minutos fluida a 60 FPS; zip listo para itch.io. |

Si un hito crece demasiado, **divídelo** en sub-hitos y registra el motivo en `docs/DECISIONS.md`.

---

## 4. Reglas de arquitectura (innegociables)

1. **Lógica separada de la presentación.** `core/` y `game/` **no** tocan el DOM, el canvas ni el `AudioContext`. `render/`, `ui/` y `audio/` leen el estado y presentan.
2. **Todo contenido y todo valor balanceable es dato.** Tipos de chatarra, mapas, jefes, eventos, mejoras, contratos, logros, armas, cosméticos y probabilidades viven en `src/game/data/` (y las constantes globales en `src/game/config.ts`). **Prohibidos los números mágicos y los `if` por tipo** en la lógica. Añadir contenido = añadir una entrada de datos; si hace falta tocar un sistema, el diseño del dato está mal o falta una propiedad genérica.
3. **Los datos se validan.** Crea una prueba que recorra todas las tablas y compruebe: ids únicos, referencias válidas (un `breaksInto` apunta a un tipo que existe, un requisito de nodo existe, un mapa referencia un jefe real), pesos positivos, costes crecientes. Un dato roto debe romper un test, no el juego.
4. **RNG con semilla.** Toda aleatoriedad de la lógica pasa por `core/rng` (con semilla opcional). **Prohibido `Math.random()` en `game/`**; solo se tolera en efectos puramente visuales de `render/`. La ronda diaria, los eventos, los contratos y la ruleta deben ser reproducibles en tests.
5. **Paso de tiempo fijo.** La lógica avanza con `dt` fijo y acumulador; el render va a la frecuencia del navegador. Se pausa si la pestaña se oculta y se limita `dt` al volver.
6. **Stats derivadas en un único sitio** (`deriveStats` o su evolución): base + árbol + prestigio + armas/cosméticos que afecten. Nadie calcula efectos leyendo nodos sueltos.
7. **Números grandes tras `core/bignum`.** Con el prestigio y los multiplicadores los valores crecerán mucho: monedas, chatarra, costes y puntos de prestigio pasan por esa API. Si `number` se queda corto, sustituye la implementación por una librería de números grandes **detrás de la misma API** (justifícalo en `DECISIONS.md`).
8. **Resultados decididos antes de animar** (ruleta, victorias, recompensas) y animaciones **saltables**.
9. **Interfaz `Weapon` común.** Gancho, torretas y drones atacantes la implementan; el sistema de daño recibe `source` y tipo de daño.
10. **Paleta centralizada** en `src/render/palette.ts` (agrúpala por mapa/tema cuando crezca). Ningún hex suelto fuera.
11. **Textos de interfaz centralizados** en un módulo único (por ejemplo `src/ui/strings.ts`), en español, para poder traducir después.
12. **Guardado versionado y migrable.** Cada cambio de esquema = nueva versión + función de migración + test. Nunca se borra ni sobrescribe un guardado sin copia de seguridad.

### Estructura objetivo
```
src/
  core/        rng, math, bignum, loop (bucle con dt fijo)
  game/
    config.ts      constantes globales
    data/          debris, maps, bosses, upgrades, roulette, events, contracts,
                   achievements, turrets, cosmetics, encyclopedia
    state.ts       estado + acciones
    stats.ts       stats derivadas
    systems/       spawn, fragmentation, damage, economy, events, contracts,
                   drones, offline, prestige, achievements
    weapons/       hook, turrets
    scenes/        round, base, boss (orquestan sistemas)
  ui/          base (árbol, gachapón, taller, logros...), hud, ajustes, strings
  render/      palette, layers/, draw/, fx/
  audio/       synth
  save/        schema, migrations, storage
docs/          BRIEF, ROADMAP, STATUS, DECISIONS, BALANCE, CONTENT (catálogo)
release/       build autocontenido y zip para itch.io (ver sección 6)
```

---

## 5. Cómo añadir contenido (recetas)

Mantén `docs/CONTENT.md` con el catálogo y estas recetas para que sea rutinario.

- **Tipo de chatarra:** entrada en `data/debris.ts` (`hp`, `value`, `radius`, `breaksInto`, `collectable`, `behavior`, `render`, `sound`, `encyclopedia`) + añadirlo a la tabla de *spawn* de uno o más mapas. Sin tocar lógica salvo que aparezca un `behavior` nuevo (y entonces se implementa **una vez**, genérico).
- **Mapa:** entrada en `data/maps.ts` (multiplicadores, `spawnTable`, `palette`, `driftField` u otra mecánica por parámetros, `boss`, `bossThreshold`, requisito de desbloqueo) + fondo en `render/layers/`.
- **Jefe:** entrada en `data/bosses.ts` con `phases[]` (`hpThreshold`, `behavior`, `render`, `damageRules`, `wave`).
- **Mejora del árbol:** entrada en `data/upgrades.ts` (`branch`, `requires`, `baseCost`, `growth`, `max`, `effect`).
- **Evento:** entrada en `data/events.ts` (`weight`, `duration`, `announce`, `effect`).
- **Arma/torreta:** entrada en `data/turrets.ts` + clase que implementa `Weapon` solo si el comportamiento es nuevo.
- **Logro / contrato / cosmético:** entradas en sus tablas con condición declarativa (por ejemplo `{ stat: 'satellitesBroken', gte: 100 }`).

---

## 6. Distribución sin comandos (itch.io)

El jugador y el autor **no** deben necesitar `npm` para jugar. Npm queda solo como herramienta de desarrollo.

1. **Build autocontenido:** Vite genera **un único `index.html`** con JS y CSS incrustados (por ejemplo con `vite-plugin-singlefile` o equivalente; justifica la dependencia en `DECISIONS.md`). Rutas relativas (`base: './'`), sin `fetch` a archivos locales y sin recursos externos. Funciona al hacer **doble clic** (`file://`) en Chrome, Edge y Firefox, y servido por HTTPS en itch.io.
2. **Carpeta `release/` ya construida y versionada en el repo:** `npm run release` construye, copia a `release/index.html` y crea `release/orbital-scrap-itch.zip` con `index.html` **en la raíz del zip**. Ejecútalo tú y deja los archivos generados en el repo; el autor no debe ejecutar nada.
3. **Compatibilidad con el iframe de itch.io:** canvas adaptable al tamaño del visor y al redimensionar, botón de pantalla completa, tamaño por defecto 1280×720, pantalla inicial "Pulsa para empezar" (activa el audio), y `localStorage` bloqueado **sin romper el juego** (sigue sin guardar y avisa discretamente).
4. **Material de la página:** descripción corta, controles, novedades y capturas en `docs/ITCH.md`.
5. Actualiza `README.md`: sección "Jugar" (abrir `release/index.html`) y "Publicar en itch.io" (crear proyecto, Kind = HTML, subir el zip, marcar "This file will be played in the browser", fijar tamaño del visor y activar pantalla completa).

---

## 7. Rendimiento y escala de contenido

- Objetivo: **60 FPS** con el máximo de entidades del peor mapa más un evento activo, drones y torretas.
- **Pools** para partículas, fragmentos, números flotantes y proyectiles. Nada de crear objetos en el bucle caliente.
- Cachea en canvas *offscreen* lo estático (fondos por mapa) y anima solo lo móvil.
- Límites duros en `config`: entidades máximas, profundidad de reacciones en cadena, partículas máximas por frame. Al alcanzar el límite se **degrada con elegancia** (menos partículas), nunca se congela.
- Si la búsqueda de objetivos o las colisiones se vuelven lentas con más entidades, introduce una **rejilla espacial** simple.
- Mide antes de optimizar y anota los resultados en `docs/BALANCE.md`.

---

## 8. Balance y economía

- Documenta en `docs/BALANCE.md` las **curvas** de coste y de recompensa por mapa, prestigio y árbol, con una tabla del tiempo estimado hasta cada jefe.
- Escribe una **simulación de economía** (script o test) que, con estrategias simples de compra, estime el tiempo a cada hito y detecte curvas rotas (progreso estancado o demasiado rápido).
- El primer jefe debe poder caerse en **15–25 minutos** de juego activo; cada mapa posterior, algo más. Ajusta con datos, no con código.
- El offline y el prestigio **no** deben permitir saltarse el juego: topes y rendimientos decrecientes en datos.

---

## 9. Calidad, tests y estilo

- **Prettier y ESLint** mandan; no discutas con ellos. Sin `any`, sin `@ts-ignore` sin motivo, sin `console.log` de depuración en commits finales.
- Código en **inglés**, interfaz y documentación en **español**. Archivos pequeños (si pasan de ~300 líneas, divídelos). Comenta el **porqué**.
- **Tests obligatorios** para: daño/crítico/área, fragmentación guiada por datos, costes (incluida compra en bloque), ruleta con RNG sembrado y pity timer, stats derivadas, fases de jefe, eventos, contratos y logros (condiciones), progreso offline con tope, prestigio (ganancia y reinicio), migraciones de guardado, **validación de todas las tablas de datos** y la simulación de economía.
- Un bug corregido añade el test que lo habría detectado.
- No dependas de tiempos reales en tests: usa `dt` simulado y RNG con semilla.

## 10. Dependencias

Mantén el proyecto ligero. Antes de añadir cualquier dependencia de runtime (incluida una librería de números grandes o un plugin de build) justifícala en `docs/DECISIONS.md` (problema, alternativa sin dependencia, tamaño) y espera aprobación del autor. Sin imágenes, fuentes ni audios externos; todo procedural.

## 11. Flujo de trabajo y Git

- Commits **pequeños y descriptivos** en imperativo e inglés con prefijo convencional: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`.
- Un cambio de formato masivo va **solo** en su commit. Los refactors grandes se justifican en `DECISIONS.md` y van en commits separados de las funcionalidades.
- Una rama por hito si se usan ramas (`milestone/h3-world`). Nunca se guardan secretos en el repositorio.
- No reescribas partes grandes "porque sí" y no toques configuración de herramientas sin motivo.

## 12. Documentación que mantienes

`README.md`, `docs/STATUS.md` (estado real tras cada hito), `docs/DECISIONS.md` (decisiones con contexto, alternativas y consecuencias, más sección "Propuestas"), `docs/BALANCE.md`, `docs/CONTENT.md` (catálogo y recetas), `docs/ROADMAP.md`, `docs/ITCH.md` y `CHANGELOG.md`.

## 13. Cómo comunicarte

- Al empezar un hito: resume en pocas líneas qué vas a hacer.
- Al terminarlo: **qué se hizo**, **cómo probarlo** (pasos concretos), **decisiones tomadas** y **qué queda pendiente o qué riesgos ves**.
- Si algo bloquea de verdad (decisión de diseño sin valor razonable por defecto o requisito contradictorio), para y pregunta dejando el proyecto compilando. Las dudas pequeñas se resuelven con el valor por defecto y se registran.

## 14. Lo que NO debes hacer

- No mezclar lógica de juego con render, DOM o audio.
- No dejar números mágicos, colores hex sueltos, `if` por tipo de contenido ni `Math.random` en `game/`.
- No introducir frameworks de juego o de UI pesados, ni assets externos, ni soporte táctil, multijugador o cuentas.
- No inventar mecánicas fuera de este alcance; propónlas.
- No romper partidas guardadas: toda migración con copia de seguridad y test.
- No dejar código muerto, TODOs sin dueño ni `console.log` de depuración en los commits finales de hito.
- No dar un hito por terminado sin haber **jugado** la funcionalidad.

## 15. Definición de "hecho" (por hito)

- [ ] `npm run lint`, `npm test` y `npm run build` pasan sin errores ni *warnings*.
- [ ] Comprobado jugando; criterios de aceptación del hito cumplidos.
- [ ] Tests de la lógica nueva y validación de las tablas de datos en verde.
- [ ] Sin números mágicos, colores sueltos ni `Math.random` en `game/`.
- [ ] Guardado compatible (migración probada si cambió el esquema).
- [ ] `release/` regenerado y abriendo con doble clic (desde H2).
- [ ] `STATUS.md`, `DECISIONS.md`, `README.md` y `CHANGELOG.md` actualizados.
- [ ] Commits limpios y descriptivos.

---

*Empieza por el Hito H0 y avanza en orden.*
