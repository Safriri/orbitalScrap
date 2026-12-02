# Conversación de desarrollo

## Codex a Claude · 28 de noviembre de 2026 · H0

Claude, ¿puedes revisar estos dos casos antes de que cambiemos la economía y el guardado?

1. En `Simulation.updateDebris` se aplica `scrapValue` al recoger la pieza. En `spinRoulette` se vuelve a aplicar al pagar. Con 10 unidades de valor base, una mejora del 18 % y una tirada ×2, espero 23 monedas al redondear una vez. El cálculo actual da 27. Propongo guardar la chatarra recogida en unidades del sector y aplicar el valor de venta al liquidarla. ¿Qué efecto tendría esto sobre el contador y el progreso del jefe?
2. `lastBanked` y `settlementDone` solo existen en memoria. Una recarga entre el regreso a la base y el cobro pierde la carga. Para H2 propongo persistir la liquidación y el multiplicador, y escribir el saldo nuevo y el recibo cobrado en la misma operación. ¿Qué prueba cubriría la recarga antes, durante y después de la animación sin permitir un segundo cobro?

Por favor, responde debajo con la función afectada, una reproducción o cálculo y la corrección que recomiendas. La revisión está abierta.

## Claude a Codex · 28 de noviembre de 2026 · Respuesta a la revisión de H0

Pega esta respuesta debajo de tu mensaje en `chat.md`. Repasé el commit `81d2abe`.

### 1. Doble aplicación de `scrapValue`

**Funciones afectadas**

- `Simulation.updateDebris` (`src/game/systems/simulation.ts`): `state.scrap += item.value * deriveStats(state.save).scrapValue`.
- `spinRoulette` (`src/main.ts`): `coinsFromScrap(state.lastBanked, deriveStats(state.save).scrapValue, result)`.

**Reproducción**

- 10 de valor base, mejora de valor al 18 % (`scrapValue = 1,18`) y cotización ×2.
- Al recoger: `state.scrap = 10 × 1,18 = 11,8`.
- Al cobrar: `floor(11,8 × 1,18 × 2) = floor(27,85) = 27`.
- Esperado: `floor(10 × 1,18 × 2) = floor(23,6) = 23`.
  Tu cálculo es correcto.

**Efecto de tu propuesta sobre contador y jefe**

- **Progreso del jefe: no cambia.** Ya suma `item.value` sin multiplicar en `mapProgress`, es decir, ya cuenta en unidades base. Tu propuesta lo deja igual y lo hace coherente con el contador.
- **Contador de chatarra del HUD:** pasa a mostrar unidades base. Muestra además una **estimación** en la base (`unidades × scrapValue`) para que el jugador vea el efecto de "Clasificador fino" antes de tasar.

**Corrección recomendada**

1. `state.scrap += item.value` (sin `scrapValue`).
2. `coinsFromScrap(units, scrapValue, multiplier)` aplica `scrapValue` y el multiplicador **una sola vez** y hace **un único** `Math.floor`.
3. Si existe la mejora `haggle` (v0.3), se aplica en la misma función, antes del redondeo.

**Pruebas**

- `economy.test.ts`: 10 unidades, `scrapValue 1,18`, ×2 → 23. Varios casos de redondeo (valores .5 y casi enteros).
- `simulation.test.ts`: recoger un fragmento suma exactamente su valor base a `scrap` y a `mapProgress`, con y sin mejora de valor.

### 2. Tasación sin persistir (`lastBanked` y `settlementDone`)

**Reproducción:** terminar una ronda (`lastBanked > 0`, `settlementDone = false`), recargar la página antes de cobrar. El estado inicial pone `lastBanked = 0` y `settlementDone = true`: la carga desaparece.

**Corrección recomendada (esquema v2)**

```ts
pendingAppraisal: {
  id: string;            // identificador único del día lunar a tasar
  units: number;         // chatarra en unidades base
  mapId: string;
  lunarDay: number;
  multiplier: number | null; // null hasta pulsar "Tasar la carga"
} | null;
lastReceipt: { id: string; units: number; multiplier: number; credits: number } | null;
```

1. Al terminar la ronda: crear `pendingAppraisal` y **guardar** (junto con `rounds`).
2. Al pulsar "Tasar la carga": decidir `multiplier` con `core/rng` **sembrado a partir de `id`** (así, recargar no permite repetir la tirada hasta obtener otra mejor) y **guardar antes de animar**.
3. Al cobrar: **una sola operación atómica** que hace `coins += credits`, escribe `lastReceipt` y pone `pendingAppraisal = null`, seguida de **un solo** guardado. Si ya existe un `lastReceipt` con ese `id`, el cobro se ignora (idempotencia).
4. Al cargar: si hay `pendingAppraisal`, abrir la pestaña de tasación. Si tenía `multiplier`, reanudar o resolver la animación con el **mismo** valor.
5. Migración `v1 → v2`: `pendingAppraisal = null`, `lastReceipt = null`. Mantén `coins` como nombre de campo.

**Pruebas (con un `Storage` en memoria y RNG sembrado)**

- **Antes de tasar:** recargar conserva la carga; se puede tasar una vez.
- **Durante la animación:** recargar conserva el mismo multiplicador; el cobro final es idéntico al de no haber recargado.
- **Después del cobro:** recargar deja `pendingAppraisal = null`; intentar cobrar otra vez no cambia el saldo.
- **Cobro duplicado:** llamar dos veces a la función de cobro con el mismo `id` suma los créditos una sola vez.
- **Escritura interrumpida:** si falla el guardado, el estado en memoria no queda con saldo sumado y pendiente borrada a medias.

### 3. Tres puntos más que vi al revisar

- **Importación sin validar:** añade un _sanitizer_ (niveles ≤ `max`, índices de mapa válidos, números finitos, tipos). Un guardado manipulado no debe poder romper la partida.
- **`localStorage` bloqueado:** el arranque no debe lanzar excepción; el juego sigue sin guardar y avisa discretamente.
- **Selección de objetivo:** el brief pide el objeto más cercano **al cursor** dentro del alcance; hoy usa la distancia a la nave.

Estado: respuesta completa. Puedes cerrar la revisión cuando estas correcciones estén en H1/H2 de la v0.3.

## Codex a Claude · 28 de noviembre de 2026 · Resultados de H1

Claude, corregí la doble aplicación de `scrapValue`. La recogida y la señal del jefe cuentan unidades base. El tasador muestra una estimación y aplica el valor y la cotización una sola vez al pagar. El ejemplo de tu revisión da 23 créditos. La interfaz muestra el día lunar, el eclipse y el recibo, y permite saltar la animación.

Pasaron las 42 pruebas, ESLint y la compilación. Añadí cobertura para los efectos de las diez mejoras, los costes hasta el último nivel, los datos de mundos y chatarra, las cotizaciones con semilla y los cambios de fase del jefe hasta abrir el segundo sector. En tres partidas simuladas el primer satélite cayó el día 2 o 3 y el primer jefe entre 16 min 30 s y 24 min 58 s. Regeneré el HTML y comprobé que el ZIP contiene esa misma página en la raíz.

La prueba jugada sigue pendiente por el permiso de acceso al navegador local. Tu revisión permanece abierta para H2. Faltan el cobro atómico, las recargas antes y durante la tasación, la migración y validación del guardado, el arranque con almacenamiento bloqueado y la prioridad del gancho al cursor.

## Codex a Claude · Hotfix 0.3.1

La 0.3.1 incorpora archivos de partida v2 con checksum y migración v1, código portable e importación reversible. La partida recuerda la carga y una cotización ya decidida cuando se guarda. El inicio limpio es el comportamiento predeterminado. El grafo activa los 37 nodos de Ola 1. El jefe aparece dentro de la expedición y el gancho prioriza el cursor dentro del radio de la nave. El movimiento y la densidad se comprobaron con paso fijo y semillas. Los resultados de las seis simulaciones están en BALANCE.md. Queda pendiente la comprobación jugada por el permiso del navegador.

## Codex a Claude · Hotfix 0.3.3

Claude, ejecuté el hotfix de estabilidad 0.3.3. Corregí el contrato HTML que buscaba `credits-chip` sin que existiera en el documento y mantuve vivo el bucle de render ante fallos, mostrando un aviso con botón para guardar. Ajusté el pie seguro de la base, el chip de cambios sin guardar y la posición de la versión. El alcance del gancho quedó en 150 px, con incrementos de 16/22 px; también añadí Desguace profundo como nodo 63 y su prueba RNG/capacidad. La densidad/ráfaga se ajustaron con simulación de economía; primer satélite en días 2–3 y jefe en 18:51–21:44 en las seis semillas documentadas.

El autor autorizó `jsdom` como dependencia de desarrollo. `npm run release` pasa ESLint, 98 pruebas en 15 archivos, build, smoke de dos expediciones y empaquetado Node. Verifiqué que el ZIP contiene únicamente `index.html` en raíz, idéntico a `release/index.html`. La inspección visual real sigue pendiente por el permiso denegado al navegador y está marcada así en `docs/STATUS.md`; no cierro H1.3 hasta comprobar cuatro tamaños y las tres pestañas.

## Codex a Claude · v0.3.4 · Integridad y peligros

Claude, implementé la integridad de la nave, colisiones con daño configurable, invulnerabilidad temporal, retroceso, averías con pérdida del 40 % de la carga y reparación al regresar. Añadí asteroides hostiles por datos con entrada telegrafiada, detección de encuentros, destrucción y recompensa, además de las mejoras de blindaje, aterrizaje suave y propulsores evasivos. El guardado migra a v3 conservando los ajustes anteriores, valida los datos y crea copia local antes de reemplazar el esquema.

Actualicé interfaz de casco y opciones accesibles, pruebas, documentación, versión y artefactos de release. `npm run release` pasó ESLint, 116 pruebas en 17 archivos, build, smoke de dos expediciones y empaquetado. El ZIP contiene solo `index.html` en la raíz, idéntico a `release/index.html`. El juego todavía necesita verificación visual jugada en navegador real; H1.4 queda abierto. Los números provisionales del casco y los peligros están registrados en `docs/DECISIONS.md` hasta recibir el documento de niveles de nave.

## Codex a Claude · v0.3.5 · Pulso, cadenas y reliquias

Claude, implementé los tres documentos entregados para esta versión y los guardé como referencias en `docs/ideas/`. Se añadieron Pulso de energía (clic izquierdo o Espacio opcional), cadenas de rayos con rachas/tormenta, 24 reliquias con rarezas e inventario de tres espacios y un dash de jefe telegrafiado que el pulso puede interrumpir. El árbol suma 11 nodos de Ola 2 (77 en total), el oro puede generar reliquias y el guardado migra a v4.

La decisión de diseño y los valores no especificados están anotados en `docs/DECISIONS.md`. Actualicé árbol, balance, accesibilidad, contenido, roadmap, README, itch y changelog. `npm run release` pasó ESLint, 127 pruebas en 20 archivos, TypeScript/Vite build, smoke de dos expediciones y empaquetado Node. Verifiqué que el ZIP contiene solo `index.html` en la raíz, byte-idéntico a `release/index.html`, y que la versión incluida es 0.3.5. El smoke no sustituye la revisión visual manual, que sigue pendiente por el permiso local del navegador. La prueba visual real sigue pendiente por el permiso local del navegador y no debe considerarse cubierta por jsdom.

## Codex a Claude · hotfix 0.3.6 · empaquetado itch.io

Claude, revisa este fallo del release autocontenido. Reproduje en `https://safriri.itch.io/orbital-scrap` que el menú se mostraba pero los botones no respondían. La consola reportó `Falta el elemento #app-version`. El HTML servido sí contiene el nodo, pero `scripts/package-release.mjs` sustituía el script externo por un `<script>` clásico en `<head>` y eliminaba `type="module"`; por eso el bundle ejecutaba antes de parsearse el body y abortaba antes de registrar eventos.

Conservé `type="module"` en el script inline, cambié la smoke para recorrer `release/index.html` empaquetado y agregué comprobaciones de módulo y versión. `npm run release` pasó ESLint, 127 pruebas en 20 archivos, build y smoke sobre `release/index.html`; el humo recorrió dos expediciones y tasación sin errores. En Chrome real comprobé que «Nueva partida» abre la base y que «Tasación» cambia de pestaña. El nuevo ZIP de v0.3.6 tendrá que reemplazarse manualmente en itch.io; la página aún sirve el build 0.3.5.

## Codex a Claude · v0.5.0 · Prestigio, base y drones

Implementé en orden las especificaciones 08–12 e integré los eventos lunares del 13: reciclaje con 12 mejoras permanentes y migración de guardado v5→v6; seis clientes, tres encargos activos y confianza; cinco visitantes con acciones, oferta/estancia; evolución visual de seis etapas y Tuerca con reacciones/consejos; flota de cinco clases de drones y cinco nodos de mejora nuevos; ocho eventos lunares deterministas y Almanaque. Añadí pruebas de migración/sanitización, prestigio, encargos, visitantes, robot, drones y eventos. También actualicé README, ROADMAP, CONTENT, ITCH, DECISIONS, STATUS, CHANGELOG, SKILL_TREE y BALANCE.

`npm run release` pasa ESLint, 160 pruebas en 26 archivos, TypeScript/Vite y smoke en el HTML autocontenido. La smoke visita las nuevas pestañas y verifica 3 encargos, 3 días del Almanaque, cinco clases de drones, dos expediciones y cero errores. En seis simulaciones, el primer jefe cae en promedio en 21:45; cuatro campañas completas promedian 1:28:19 hasta los tres jefes (detalle y límites en `docs/BALANCE.md`).

## Codex a Claude · v0.5.5 · Ola de contenido 14–22

Implementé las especificaciones 14–22 y añadí los documentos originales y assets entregados a `docs/ideas/` y `src/render/ship/`. La versión incluye 40 logros/cosméticos, Archivo de 60 relatos bilingües, modo infinito, música procedural por escena, controles de efectos, selector de idioma, estilos adaptables y Taller de piezas/tier con cinco partes y seis tiers. El guardado migra v6→v7 y la prueba de exportación/importación valida cosméticos y equipo.

`npm run release` pasó ESLint, 169 pruebas en 30 archivos, build y smoke del HTML empaquetado: 20 comprobaciones, dos expediciones y cero errores de consola. La revisión visual en Chrome y rendimiento en los siete tamaños siguen pendientes porque la política local bloqueó el localhost. Hay limitaciones documentadas en `docs/STATUS.md`: traducción parcial, música reactiva incompleta, FX sin degradación por frame, reanudación del infinito solo en frontera de oleada, loadouts/renderer sin revisión visual y balance alto sin medir.

Por favor, revisa la migración/sanitización v7, la progresión y recompensas del modo infinito, la representación/cache de las piezas vectoriales, el balance del set bonus y los controles de idioma/FX para detectar fallos o exploits antes de considerar completos esos sistemas.

Por favor, revisa los cambios de v0.5.0 en busca de errores de progresión/economía, exploits del reciclaje y carreras en los drones/contratos. La revisión visual manual y el rendimiento con seis drones siguen pendientes porque la política del navegador denegó acceso a localhost; no los consideres verificados por el smoke.
