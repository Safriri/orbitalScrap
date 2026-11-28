# Orbital Scrap · Correcciones y cambios de la v0.3.1

Documento para Codex. Recoge nueve peticiones del autor tras probar la v0.3.0 (commit `0bf73c5`). Léelo junto con `AGENTS.md` y `docs/SKILL_TREE.md` (versión 2, que **sustituye** a la anterior). Las reglas de `AGENTS.md` siguen vigentes: todo balanceable es dato, RNG con semilla, sin `Math.random()` en `game/`, textos en `strings.ts`, paleta centralizada, tests para la lógica pura y juego **comprobado jugando**.

**Orden de trabajo:** este paquete es el hito **H1.1** y va **antes de H2**. Sube la versión a `0.3.1` en `package.json` (el menú la lee de ahí), actualiza `CHANGELOG.md`, `STATUS.md` y regenera `release/`.

| # | Petición del autor | Sección |
|---|---|---|
| 1 | Al reiniciar el servicio se conservan los puntos; el progreso debe guardarse en un archivo | 1 |
| 2 | Al principio solo debe verse la mejora central | `SKILL_TREE.md` (sección 1) |
| 3 | Mejoras más complejas: dos para desbloquear una tercera, más ramas | `SKILL_TREE.md` |
| 4 | Línea fina con el rango de disparo | 2 |
| 5 | La nave debe seguir al ratón con retraso; una mejora sube esa velocidad | 3 |
| 6 | Al principio salen pocas rocas; depende del tamaño de pantalla | 4 |
| 7 | El jefe debe aparecer dentro del tiempo de la expedición | 5 |
| 8 | Pasar el ratón por el HUD hace que la nave se pierda y se teletransporte | 6 |
| 9 | Más mejoras, diferentes | `SKILL_TREE.md` |

---

## 1. Guardado en archivo (petición 1)

### Qué pasa hoy
`loadSave` lee `localStorage` (`orbital-scrap/save/v1`) al arrancar y `persistSave` escribe ahí. `localStorage` pertenece al origen (por ejemplo `localhost:5173`), así que reiniciar el servidor de desarrollo **no** lo borra: el juego siempre vuelve con los mismos puntos.

### Interpretación adoptada
El autor quiere que **el progreso no se recupere solo** de forma invisible, sino que viva en un **archivo** que él guarda y carga con importar/exportar. Si lo que quería era lo contrario (que el navegador recuerde siempre la partida), basta con cambiar un valor por defecto (`config.persistence.browserAutosave`, ver abajo). Registra esta interpretación en `docs/DECISIONS.md`.

### Comportamiento nuevo
1. **Arranque limpio por defecto.** El menú ofrece **Nueva partida** y **Cargar partida…**. No hay "Continuar" automático.
2. **Opción "Recordar mi partida en este navegador"** (en Opciones, **desactivada por defecto**, `config.persistence.browserAutosave = false`). Si el jugador la activa, se usa la ranura de `localStorage` como hasta ahora y aparece "Continuar".
3. **Guardar en archivo:**
   - Botón **Guardar partida** (menú de pausa de la base y Opciones).
   - Si el navegador ofrece la File System Access API (`showSaveFilePicker`), pide el archivo **una vez** y se **conserva el manejador durante la sesión**: los siguientes guardados (al terminar el día lunar, tras una compra o con el botón) escriben en ese mismo archivo sin preguntar.
   - Si no existe esa API (Firefox, o dentro del iframe de itch.io), cae a **descarga de un archivo `.json`** con el nombre `orbital-scrap-dia-lunar-12.json`.
   - Tercera vía siempre disponible: **Copiar código de partida** y **Pegar código** (el mismo JSON en base64), útil cuando las descargas están bloqueadas.
4. **Cargar partida:** selector de archivo (`.json`) o pegar código. Tras cargar se muestra un resumen ("Día lunar 12 · 4.250 créditos") antes de confirmar. Se guarda una copia del estado anterior en memoria para poder **deshacer la importación** durante la sesión.
5. **Aviso de cambios sin guardar:** indicador discreto "Sin guardar" cuando hay progreso nuevo desde el último guardado en archivo, y confirmación del navegador (`beforeunload`) al cerrar con cambios pendientes (solo si el autoguardado del navegador está desactivado).
6. **Partidas antiguas en `localStorage`:** si al arrancar existe un guardado v1 y el autoguardado del navegador está desactivado, mostrar **una sola vez** un aviso: *Encontramos una partida guardada en este navegador* con tres opciones: **Exportarla a archivo**, **Cargarla** o **Descartarla**. **Nunca se borra en silencio**; conserva la copia bajo una clave `backup`.

### Formato del archivo
```json
{
  "game": "orbital-scrap",
  "format": 1,
  "saveVersion": 2,
  "savedAt": "2026-11-28T10:30:00.000Z",
  "checksum": "…",
  "data": { }
}
```
- `checksum` detecta archivos truncados o editados por error (no es anti-trampas).
- Se rechaza con un mensaje claro cualquier archivo con `game` distinto, `format` desconocido o `saveVersion` mayor que la actual. Las versiones menores pasan por la **migración** (ver H2).
- `data` pasa por el *sanitizer* (niveles ≤ `max`, índices válidos, números finitos, tipos).

### Código sugerido
- `src/save/file-save.ts`: `exportSave`, `importSave`, `encodeCode`, `decodeCode`, `checksum` (lógica pura, testeable).
- `src/save/session.ts`: manejador de archivo de la sesión y `startupDecision(storage, settings)` (función pura que devuelve qué mostrar al arrancar).
- La UI de guardar/cargar vive en `src/ui/` y no toca la lógica.

### Pruebas
- Ida y vuelta: exportar → importar produce el mismo estado.
- Checksum alterado, `game` ajeno, `format` o `saveVersion` desconocidos → rechazo con mensaje.
- Importar valores fuera de rango o `NaN` → quedan saneados.
- `startupDecision`: sin autoguardado y con guardado antiguo → pide decisión; con autoguardado activo → continuar; sin nada → partida nueva.
- Código base64 ida y vuelta, incluidos caracteres no ASCII.

---

## 2. Línea fina con el rango de disparo (petición 4)

Hoy el rango (`stats.range`) solo se usa en la lógica; no se dibuja.

- Dibuja una **circunferencia fina centrada en la nave** con radio `stats.range`: `lineWidth` de 1 píxel de pantalla (ajústalo con `devicePixelRatio`), color `PALETTE.cool` con alfa ~0,35, **debajo** de la nave y de las piezas.
- Se actualiza al instante con las mejoras de alcance (`range`, `range_2`) y se mueve con la nave.
- **Estado del gancho:** con el gancho listo la línea es algo más visible (alfa ~0,5); en recarga se atenúa (~0,2). No dependas solo del color: el trazo es **continuo** cuando está listo y **discontinuo** en recarga.
- Respeta la opción **"Mostrar alcance del gancho"** (por defecto **activada**) y el modo daltónico/alto contraste (más grosor en alto contraste).
- Dibuja también una **pequeña mira** (círculo de ~6 px) en la posición real del puntero para que se vea la separación con la nave (ver sección 3).
- **Pruebas:** función pura `rangeRingStyle(stats, hookReady, settings)` con casos de grosor y trazo; el dibujo se verifica jugando.

---

## 3. La nave sigue al ratón con retraso (petición 5)

### Qué pasa hoy
`Simulation.tick` mueve la nave a velocidad constante `shipSpeed` (620 px/s de base) hacia el puntero. A esa velocidad parece pegada al cursor y cualquier salto del ratón se ve como un teletransporte.

### Comportamiento nuevo
Persecución **suavizada** con aceleración limitada:

```
objetivo   = puntero (limitado al área de juego)
distancia  = |objetivo − nave|
velDeseada = min(velMáx, distancia × ganancia)      // acelera lejos, frena cerca
vel        = acercar(vel, velDeseada, aceleración × dt)
posición  += vel × dt
```
Valores base (en `config`, provisionales):

| Parámetro | Base | Efecto de mejora |
|---|---:|---|
| `shipSpeed` (velocidad máxima) | **240 px/s** | `speed` (Propulsores): **+34 px/s por nivel** |
| `shipFollowGain` | 3,2 1/s | `agility` (Casco ligero): +8 % por nivel |
| `shipAcceleration` | 900 px/s² | `agility`: +8 % por nivel |

- La nave **nunca** salta: la velocidad máxima y la aceleración acotan cualquier movimiento, incluso tras cambiar de pestaña o salir del HUD.
- Al empezar la expedición, la nave aparece **abajo en el centro** y vuela hacia el puntero (hoy usa la posición anterior). Revisa `main.ts` (cerca de la línea donde se asigna `xTarget`/`yTarget` al empezar la ronda).
- El ángulo de la nave apunta en la dirección del movimiento, con giro suavizado.
- La mejora **Propulsores** (`speed`) es hija directa del nodo central del árbol (ver `SKILL_TREE.md`).
- Con la nave lenta, el gancho elige el objetivo **más cercano al cursor dentro del alcance de la nave** (ya previsto en `AGENTS.md`).
- **Pruebas** (simulación con `dt` fijo y RNG sembrado): tras un salto del puntero de 600 px, la nave nunca supera `velMáx` ni la aceleración; la distancia al objetivo decrece de forma monótona; con más niveles de `speed` el tiempo en alcanzar el puntero baja; con el puntero parado la nave converge sin oscilar.

---

## 4. Más chatarra al principio y densidad según la pantalla (petición 6)

### Qué pasa hoy
`targetDensity` es 12 fijo, el *spawn* ocurre a ±30 px **fuera** de los bordes y las piezas se mueven a 18–68 px/s. En una pantalla grande tardan 15–25 s en entrar y la expedición dura 15 s: se ve vacía.

### Comportamiento nuevo (todo en `config.spawn`)
1. **Densidad según el área de juego:** `targetDensity = clamp(round(áreaEnMegapíxeles × densidadPorMP), mín, máx)` con `densidadPorMP = 16`, `mín = 10`, `máx = 40`. En 1000×700 sale ≈ 11 (casi como ahora); en 1920×1080 sale ≈ 33. Escala también `maxDebris` (por ejemplo `targetDensity × 2,5`).
2. **Aparición cerca:** las piezas nacen **dentro de la pantalla**, en una banda entre el 8 % y el 30 % de la dimensión menor desde el borde, con **fundido de entrada** de 0,4 s (para que no "salten"). Distancia mínima a la nave de 140 px y sin solaparse con otras piezas.
3. **Ráfaga inicial:** al empezar la expedición se generan de golpe el **60 %** de `targetDensity`, repartidas por la pantalla (respetando la distancia mínima a la nave), para que el primer segundo ya tenga acción.
4. **Reposición más rápida:** `spawnInterval` base de 0,35 s; si hay menos del 50 % de la densidad objetivo, se generan **2 piezas** por ciclo. Velocidad de deriva de 24–72 px/s.
5. **Mezcla inicial:** más fragmentos al principio (la tabla de probabilidades de `chooseKind` pasa a datos y no cambia con la pantalla).
6. La densidad objetivo **no** baja a 7 fija en rondas de jefe: usa un porcentaje (`bossEscortDensityRatio = 0,6`).
7. Recalcula la densidad al **redimensionar la ventana** durante la expedición.

**Pruebas** (RNG sembrado): densidad esperada para varios tamaños; tras 2 s simulados hay ≥ 80 % de la densidad objetivo; ninguna pieza nace a menos de 140 px de la nave ni solapada; el resultado es determinista con la misma semilla.

---

## 5. El jefe aparece dentro de la expedición (petición 7)

### Qué pasa hoy
`mapProgress` acumula chatarra de **todas** las expediciones. Al superar `bossThreshold`, `Simulation.start` genera el jefe **al comienzo** de la siguiente ronda y alarga todo el tiempo (`bossTimeMultiplier`).

### Comportamiento nuevo
- El jefe se invoca por la **chatarra recogida en la expedición actual** (`state.scrap`, unidades base), no por el total acumulado.
- Cuando `state.scrap ≥ bossRunThreshold(mapa)` y aún no ha aparecido en esta expedición:
  1. Cartel breve ("Eclipse: llega *El Chatarrero*") y efecto de sonido.
  2. El jefe **entra desde un lado** en ~1,5 s (no aparece de golpe en el centro).
  3. **El reloj sigue corriendo**: el combate ocurre dentro del tiempo de la expedición. Se suma un **tiempo extra** `bossTimeBonus` (por defecto **+10 s**, más `boss_bait × 4` s; ponlo en `0` si el autor lo prefiere) para que el combate sea posible.
  4. La densidad de chatarra normal baja al `bossEscortDensityRatio`.
- **Una aparición por expedición como máximo.** Si el tiempo se acaba con el jefe vivo, "el jefe se retira": la expedición termina normalmente, **no hay penalización ni progreso que arrastrar**.
- **Umbrales provisionales** (en `config.maps`, campo nuevo `bossRunThreshold`): mundo 1 → **30** unidades; mundo 2 → **60**. Deben calibrarse con la simulación de economía para que, con mejoras moderadas, el jefe aparezca hacia el 55–65 % de la expedición. El nodo `boss_scout` reduce el umbral (mínimo −40 %).
- **Recompensas:** derrotar al jefe por **primera vez** desbloquea el mundo siguiente y paga el 100 % del premio actual; derrotarlo de nuevo paga el **40 %** (`bossRepeatReward`). Guarda qué jefes se han derrotado (`defeatedBosses: string[]`).
- **Retirar lo viejo:** `bossTimeMultiplier`, la lógica de `Simulation.start` que genera el jefe al inicio y el uso de `mapProgress` como disparador. El campo `mapProgress` se **deja de usar** en la lógica; en la migración v1 → v2 se reinicia a 0 o se sustituye por `bestRunScrap` por mapa (récord de chatarra en una expedición, útil para estadísticas). El progreso persistente no debe volver a aparecer.
- **Interfaz:**
  - HUD de la expedición: barra "Jefe: 12 / 30" que se llena con la chatarra de la expedición y, al aparecer el jefe, es sustituida por la barra de vida del jefe.
  - Base y selector de mundos: eliminar la barra de progreso acumulado y mostrar "Umbral del jefe por expedición: 30".
  - El nombre **"Eclipse"** del día lunar solo se muestra **mientras el jefe está presente** (hoy se asigna a toda la ronda de jefe). Actualiza `lunar-day.test.ts` y `strings.ts`.
- **Cambios de nombres:** `bossPending` pasa a `bossSpawned` (o equivalente) y `bossId` se conserva.
- **Pruebas** (RNG sembrado, `dt` fijo): tres expediciones de 10 unidades con umbral 30 **no** invocan al jefe; una expedición que alcanza 30 lo invoca **una sola vez**, en ese momento, y suma el tiempo extra; derrotarlo la primera vez desbloquea el mundo siguiente y las siguientes pagan el 40 %; si el tiempo termina con el jefe vivo no se guarda ningún progreso; `boss_scout` reduce el umbral con tope.
- Actualiza `docs/ORBITAL_SCRAP_BRIEF.md` (sección de jefe y mapas), `README.md`, `STATUS.md` y `BALANCE.md`.

---

## 6. El puntero sobre el HUD no debe perder a la nave (petición 8)

### Causa
Los listeners `pointermove` y `pointerleave` están registrados **solo en el `canvas`** (`src/main.ts`). Al pasar el ratón por una cápsula del HUD (tiempo, recogido…), esa capa recibe el puntero: el canvas dispara `pointerleave`, `state.pointer.inside` pasa a `false` y la nave deja de actualizar su objetivo. Al salir del HUD vuelve a `true` y la nave recorre la distancia a 620 px/s, lo que se ve como un teletransporte.

### Corrección
1. Registra `pointermove` en **`window`** (o `document`) y actualiza `state.pointer` siempre, con `clientX/Y` convertidos a coordenadas del canvas mediante `canvas.getBoundingClientRect()` (función pura `pointerToCanvas`).
2. Los contenedores del HUD de la expedición (`.game-hud`, cápsulas, barra de jefe, pista) llevan `pointer-events: none`. Solo los botones que deban poder pulsarse conservan `pointer-events: auto`.
3. Cuando el cursor **sale de la ventana** del navegador, **conserva el último objetivo** (la nave se queda donde apunta por última vez) en lugar de poner `inside = false`. `inside` solo controla si se dibuja la mira.
4. Gestiona `pointercancel` y `blur` de la ventana sin perder el último objetivo.
5. Inicializa el puntero en el **centro del canvas** al empezar si todavía no se ha movido.
6. Con el seguimiento suavizado de la sección 3, aunque ocurra algo parecido en el futuro, la nave no puede teletransportarse.

**Pruebas:** `pointerToCanvas` con distintos desplazamientos y escalas; prueba de componente o simulación que emite eventos de puntero sobre elementos del HUD y comprueba que el objetivo se actualiza. Verifica jugando que pasar el ratón por el tiempo y el recogido no afecta a la nave.

---

## 7. Árbol de habilidades (peticiones 2, 3 y 9)

Implementa `docs/SKILL_TREE.md` v2 (**62 nodos**, 8 ramas, requisitos convergentes, solo se ve el nodo central al empezar). Para este hotfix basta con:
- El **nuevo modelo de requisitos** (`requires` con AND, `requiresAny` opcional) y las reglas oculto/revelado/disponible/comprado.
- El **diseño automático radial con zoom y desplazamiento**, las líneas de dependencia y el panel de requisitos con ✓/✗.
- Los **37 nodos de Ola 1** que no dependan de sistemas inexistentes. Los nodos que dependen del jefe en expedición (`boss_scout`, `boss_bait`, `boss_dmg`, `boss_bounty`) se activan en cuanto terminas la sección 5.
- Los 25 nodos de Ola 2 **no se dibujan** hasta que exista su sistema.

---

## 8. Cambios que debes aplicar en `AGENTS.md`

1. **Hitos:** inserta antes de H2 la fila **H1.1 · Hotfix 0.3.1**: guardado en archivo, rango visible, seguimiento de la nave, densidad de chatarra, jefe en expedición, puntero sobre el HUD y modelo del árbol v2 (criterio: las nueve peticiones de este documento comprobadas jugando).
2. **Sección 3.4 (árbol):** sustituye "43 nodos" por "62 nodos en 8 ramas con requisitos convergentes" y apunta a `docs/SKILL_TREE.md` v2. En el hito H5, "26 nodos activos" pasa a "37 nodos activos (Ola 1)".
3. **Sección 4 (jefes):** sustituye "tiempo de ronda de jefe ×2" y el progreso acumulado por el comportamiento de la sección 5 de este documento (jefe invocado por chatarra de la expedición, tiempo extra, una aparición por expedición).
4. **Sección 2 (correcciones) y reglas:** añade "El progreso del jugador solo persiste en archivo salvo que active el autoguardado del navegador" y "El HUD de la expedición nunca captura el puntero".
5. **Sección de opciones (3.5):** añade "Recordar mi partida en este navegador" (desactivada por defecto) y confirma "Mostrar alcance del gancho" activada por defecto.
6. **Documentación:** añade `docs/HOTFIX_0.3.1.md` a la lista de documentos y crea `docs/DECISIONS.md` entradas para: interpretación del guardado en archivo, `bossTimeBonus` por defecto de 10 s, umbrales iniciales de jefe y valores base del seguimiento de la nave.

---

## 9. Lista de comprobación del hito

- [ ] `npm run lint`, `npm test` y `npm run build` pasan sin errores ni *warnings*.
- [ ] Reiniciar el servidor de desarrollo deja el juego en **partida nueva**; guardar a archivo y cargar restaura el progreso.
- [ ] Al empezar solo se ve el nodo central; al comprarlo aparecen cuatro nodos más; un nodo convergente exige todos sus requisitos.
- [ ] Se ve la circunferencia fina del rango y cambia con las mejoras y con el estado del gancho.
- [ ] La nave sigue al ratón con retraso y `speed` la hace notablemente más rápida.
- [ ] En 1920×1080 la expedición tiene chatarra desde el primer segundo y nada nace encima de la nave.
- [ ] El jefe aparece **durante** la expedición al llegar al umbral y no existe progreso acumulado entre expediciones.
- [ ] Pasar el ratón por el HUD no desplaza ni teletransporta a la nave.
- [ ] `release/` regenerado con `npm run release` y comprobado con doble clic.
- [ ] `STATUS.md`, `DECISIONS.md`, `README.md`, `BALANCE.md`, `CHANGELOG.md` y `docs/ORBITAL_SCRAP_BRIEF.md` actualizados.
