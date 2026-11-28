# Árbol de habilidades — especificación v0.3

Este documento define **43 habilidades en 6 ramas** (la v0.2.1 tiene 10 planas en 3 ramas). Complementa a `AGENTS.md`. Todo se implementa **como datos** en `src/game/data/skill-tree.ts` y `src/game/data/upgrades.ts` (id, rama, requisitos, coste, máximo, efecto) y se aplica a través de **un único** `deriveStats`.

## Reglas generales

1. **Compatibilidad con partidas guardadas:** los 10 ids existentes (`damage`, `cooldown`, `area`, `crit`, `range`, `speed`, `duration`, `magnet`, `value`, `roulette`) **no cambian de id ni de requisito**. Solo se renombran sus textos de interfaz (ver `AGENTS.md`, sección "Tasación"). Las partidas v1/v2 conservan sus niveles.
2. **Requisitos:** un nodo se desbloquea al comprar **al menos 1 nivel** de su predecesor (como ahora). Si un requisito indica un nivel mínimo, se escribe `id≥N`.
3. **Efectos:** `add` suma al valor base por nivel; `mult` multiplica por nivel (`valor × factor^nivel`). Los topes (por ejemplo cooldown ≥ 0,3 s, crítico ≤ 60 %) viven en `config`.
4. **Costes:** `coste(n) = ceil(baseCost × growth^n)`. Los valores de abajo son **provisionales**: se validan con la simulación de economía y se ajustan en datos.
5. **Dos oleadas:** los nodos de la columna "Sistema" marcados **Ola 1** solo tocan estadísticas ya existentes y se implementan en el hito del árbol. Los marcados **Ola 2** dependen de un sistema nuevo (drones, jefes, torretas, pity…): se añaden **junto con ese sistema**, no antes (un nodo cuyo efecto no existe no se muestra).
6. **UI:** pestañas por rama; cada nodo muestra icono, nivel, efecto actual → siguiente, coste y motivo de bloqueo. Los nodos a más de un paso del último comprado se ven como `?` (como ahora). Mayús + clic compra el máximo asequible. Un nodo "repetible" simplemente tiene `max` alto: mismo nodo, muchos niveles.
7. **Validación:** un test recorre el árbol y comprueba ids únicos, requisitos existentes, ausencia de ciclos, costes crecientes y que todo nodo es alcanzable desde una raíz.

---

## Rama 1 — Gancho (12 nodos)

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `damage` | Cable reforzado | — | +38 % del daño base | 14 | 1,34 | 30 | existente |
| `cooldown` | Bobina rápida | `damage` | ×0,93 al cooldown (suelo 0,3 s) | 22 | 1,38 | 24 | existente |
| `area` | Pulso de impacto | `cooldown` | +14 % radio y +2,5 pp de daño en área | 28 | 1,40 | 20 | existente |
| `crit` | Núcleo brillante | `area` | +3,5 pp prob. crítica (máx 60 %) y +0,12 al multiplicador | 35 | 1,45 | 15 | existente |
| `crit_power` | Lente focal | `crit` | +0,15 al multiplicador crítico | 120 | 1,42 | 20 | Ola 1 |
| `range` | Línea larga | `damage` | +18 px de alcance | 18 | 1,32 | 20 | existente |
| `range_2` | Cable telescópico | `range` | +24 px de alcance y −4 % al tiempo de viaje del gancho | 160 | 1,36 | 15 | Ola 1 |
| `finisher` | Golpe de gracia | `area` | +12 % de daño contra objetos con menos del 30 % de vida | 180 | 1,45 | 12 | Ola 1 |
| `overdrive` | Sobrecarga | `crit_power` | Cada 12 golpes, el siguiente hace +10 % de daño extra por nivel (+60 % base) | 650 | 1,60 | 8 | Ola 1 (contador en simulación) |
| `pierce` | Punta perforante | `range_2` | El golpe atraviesa y daña a +1 objeto alineado | 400 | 2,20 | 3 | Ola 2 (simulación) |
| `chain` | Gancho en cadena | `pierce` | +8 % de prob. de rebotar a otro objeto cercano con el 50 % del daño | 520 | 1,55 | 10 | Ola 2 |
| `armor_break` | Rompe-blindajes | `finisher` | Ignora un 10 % más de la reducción de daño del blindaje | 300 | 1,50 | 6 | Ola 2 (chatarra `armored`) |

## Rama 2 — Nave (6 nodos)

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `speed` | Timón sensible | `range` | +42 de velocidad de la nave | 26 | 1,38 | 18 | existente |
| `agility` | Casco ligero | `speed` | +5 % de suavizado del seguimiento (menos inercia) | 150 | 1,40 | 10 | Ola 1 |
| `duration` | Reserva de oxígeno | `speed` | +2 s de duración de ronda | 30 | 1,42 | 12 | existente |
| `duration_2` | Tanque auxiliar | `duration` | +3 s de duración de ronda | 600 | 1,55 | 10 | Ola 1 |
| `radar` | Radar de salvamento | `agility` | +8 % de detección y aura visible sobre chatarra rara o especial | 220 | 1,40 | 8 | Ola 2 (chatarra especial) |
| `afterburn` | Postcombustión | `duration_2` | En los últimos 5 s de ronda: +10 % de velocidad y −10 % de cooldown por nivel | 900 | 1,60 | 5 | Ola 1 |

## Rama 3 — Recolección (6 nodos)

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `magnet` | Imán de rescate | `damage` | +15 px de radio del imán | 20 | 1,35 | 20 | existente |
| `magnet_2` | Campo gravitatorio | `magnet` | +10 % de velocidad de atracción de las piezas | 140 | 1,38 | 15 | Ola 1 |
| `compactor` | Compactador | `magnet_2` | +8 % de valor de los fragmentos recogidos | 210 | 1,42 | 15 | Ola 1 |
| `net` | Red de captura | `magnet_2` | Las piezas de objetos rotos se atraen solas desde +30 px | 260 | 1,42 | 10 | Ola 1 |
| `scavenger` | Rebusca | `net` | +6 % de prob. de que un objeto roto suelte un fragmento extra | 380 | 1,50 | 10 | Ola 1 |
| `treasure` | Cazador de tesoros | `scavenger` | +10 % de peso de aparición de chatarra rara o dorada | 500 | 1,55 | 8 | Ola 2 (chatarra `golden`) |

## Rama 4 — Tasación (9 nodos)

La antigua ruleta pasa a llamarse **tasación** (ver `AGENTS.md`). Los nodos mejoran la **cotización del día**.

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `value` | Clasificador fino | `magnet` | +18 % de valor de la chatarra (se aplica **una sola vez**, al tasar) | 40 | 1,48 | 20 | existente |
| `roulette` | Tasador experto | `value` | Inclina las probabilidades hacia cotizaciones altas | 48 | 1,50 | 10 | existente |
| `haggle` | Regateo | `value` | +4 % de créditos finales | 250 | 1,50 | 20 | Ola 1 |
| `discount` | Proveedores locales | `haggle` | −2 % al coste de todas las mejoras (no a sí misma; tope −30 %) | 1000 | 1,70 | 15 | Ola 1 |
| `appraisal_floor` | Mercado estable | `roulette` | Sube el multiplicador mínimo: nivel 1 → ×1,2; nivel 2 → ×1,5; nivel 3 → ×2 | 900 | 3,00 | 3 | Ola 1 |
| `reroll` | Segunda opinión | `roulette` | +1 repetición de tasación por día lunar | 1200 | 2,50 | 3 | Ola 2 (tasación ampliada) |
| `jackpot` | Contactos en el mercado | `appraisal_floor` | Añade una cotización extrema (×20 / ×35 / ×50 según nivel) | 1500 | 3,50 | 3 | Ola 2 |
| `insurance` | Seguro de día lunar | `reroll` | El pity timer garantiza el mínimo un giro antes por nivel | 1800 | 2,20 | 4 | Ola 2 (pity) |
| `boss_bounty` | Recompensa de jefe | `haggle` | +15 % de créditos al derrotar jefes | 700 | 1,50 | 8 | Ola 2 (jefes) |

## Rama 5 — Automatización (6 nodos)

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `drone_1` | Dron recolector | `magnet_2` | Desbloquea un dron que recoge piezas sueltas | 800 | — | 1 | Ola 2 (drones) |
| `drone_speed` | Motores de dron | `drone_1` | +8 % de velocidad de los drones | 600 | 1,45 | 15 | Ola 2 |
| `drone_range` | Radio de patrulla | `drone_1` | +12 % de radio de acción de los drones | 600 | 1,45 | 15 | Ola 2 |
| `drone_2` | Flota de drones | `drone_speed` | +1 dron (hasta 4 en total) | 4000 | 3,00 | 3 | Ola 2 |
| `drone_gunner` | Dron artillero | `drone_2` | Los drones golpean con +15 % del daño del gancho por nivel | 6000 | 1,70 | 10 | Ola 2 |
| `offline_cap` | Paneles solares | `drone_1` | +1 h de tope de progreso offline y +5 % de rendimiento | 2500 | 1,80 | 8 | Ola 2 (offline) |

## Rama 6 — Taller (4 nodos)

| id | Nombre | Requiere | Efecto por nivel | Coste base | Crec. | Máx | Sistema |
|---|---|---|---|---:|---:|---:|---|
| `slot_1` | Ranura de torreta I | `finisher` y `duration_2` | Desbloquea la primera ranura de arma | 3000 | — | 1 | Ola 2 (Taller) |
| `slot_2` | Ranura de torreta II | `slot_1` | Segunda ranura | 12000 | — | 1 | Ola 2 |
| `slot_3` | Ranura de torreta III | `slot_2` | Tercera ranura | 50000 | — | 1 | Ola 2 |
| `turret_calibration` | Calibración | `slot_1` | +6 % de daño de todas las torretas | 1500 | 1,50 | 20 | Ola 2 |

---

## Resumen

- **43 nodos**: 12 + 6 + 6 + 9 + 6 + 4. De ellos **10 ya existen**; **16 son Ola 1** (solo estadísticas, se hacen en el hito del árbol); **17 son Ola 2** (llegan con su sistema).
- Hay nodos "repetibles" por diseño: la misma idea escala en varios niveles (`damage`, `range` → `range_2`, `duration` → `duration_2`, `magnet` → `magnet_2`, `drone_*`).
- Fórmulas nuevas para `deriveStats` (además de las actuales): `criticalMultiplier += crit_power × 0,15`; `hookTravelTime × 0,96^range_2`; `damage × (1 + finisher × 0,12)` si la vida del objetivo < 30 %; `agility` modifica el factor de seguimiento de la nave; `roundSeconds += duration_2 × 3`; `afterburn` aplica modificadores solo en los últimos 5 s; `pickupSpeed × (1 + magnet_2 × 0,10)`; `fragmentValue × (1 + compactor × 0,08)`; `creditsMultiplier × (1 + haggle × 0,04)`; `upgradeCostMultiplier × max(0,70, 1 − discount × 0,02)`; `minAppraisalMultiplier` según `appraisal_floor`.
- **Balance:** ejecuta la simulación de economía (ver `AGENTS.md`) y ajusta costes en datos. El árbol completo no debería poder terminarse sin pasar por prestigio.
