# Árbol de habilidades v2 — especificación (v0.3.4)

**Sustituye** al `docs/SKILL_TREE.md` anterior (43 nodos, 6 ramas, un solo requisito por nodo). Complementa a `AGENTS.md` y a `docs/HOTFIX_0.3.1.md`.

Cambios respecto a la versión anterior, según lo pedido por el autor:

- **Solo se ve el nodo central al empezar.** Los demás aparecen al comprar sus predecesores.
- **Requisitos convergentes:** muchos nodos necesitan **dos o más** mejoras (de la misma rama o de ramas distintas) para desbloquearse.
- **8 ramas** en lugar de 3 (66 nodos).
- La rama Nave añade integridad, resistencia al choque y maniobrabilidad defensiva para H1.4.
- **Mejoras más variadas:** además de subir números, hay mecánicas nuevas (estela abrasiva, corrosión, eco, pulso imantado, hora dorada, doble gancho, almanaque…).
- La mejora de **velocidad de la nave** (`speed`) pasa a ser una de las primeras (hijo directo del nodo central) porque ahora la nave **sigue al ratón con retraso** (ver `HOTFIX_0.3.1.md`).
- El **jefe** aparece **dentro de la expedición**, así que la rama Cazador mejora ese combate (ver `HOTFIX_0.3.1.md`).

---

## 1. Modelo de datos

En `src/game/data/skill-tree.ts` (sustituye al `prerequisite: Record<id, id | null>` actual):

```ts
interface SkillDef {
  id: UpgradeId;
  branch: BranchId; // 'hook' | 'impact' | 'ship' | 'salvage' | 'appraisal' | 'hunter' | 'automation' | 'workshop'
  requires: UpgradeId[]; // TODAS son obligatorias (AND). Vacío = nodo raíz.
  requiresAny?: UpgradeId[]; // opcional: al menos UNA (OR), para casos concretos
  wave: 1 | 2; // ola de implementación (ver sección 5)
}
```

Nombre, descripción, icono, `baseCost`, `growth`, `max` y efecto siguen en `upgrades.ts`.

### Reglas de estado de un nodo

| Estado         | Condición                                                                         | Cómo se muestra                                |
| -------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Oculto**     | Ningún requisito comprado y el nodo no está comprado                              | **No se dibuja** (ni siquiera un `?`)          |
| **Revelado**   | Al menos un requisito comprado (nivel ≥ 1) pero faltan otros                      | Visible con candado e indicación "Te falta: X" |
| **Disponible** | Todos los requisitos cumplidos (`requires` completos y, si existe, `requiresAny`) | Comprable                                      |
| **Comprado**   | Nivel ≥ 1                                                                         | Con nivel; "máximo" si alcanzó `max`           |

```ts
isOwned(id) = levels[id] > 0;
isUnlocked(id) =
  isOwned(id) || (requires.every(owned) && (!requiresAny || requiresAny.some(owned)));
isRevealed(id) =
  isOwned(id) || requires.length === 0 || requires.some(owned) || requiresAny?.some(owned);
```

- **Compatibilidad con partidas guardadas:** un nodo ya comprado sigue siendo accesible aunque ahora tenga más requisitos (regla `isOwned`). Los ids existentes **no cambian**.
- **Estado inicial (partida nueva):** solo `damage` está revelado. Tras comprar `damage` aparecen `cooldown`, `range`, `magnet` y `speed`.

---

## 2. Ramas y nodos

`⛓` marca un nodo **convergente** (requiere varios). `O1`/`O2` indica la ola de implementación (sección 5). Todos los costes son **provisionales**: se validan con la simulación de economía y se ajustan en datos. `coste(n) = ceil(baseCost × growth^n)`.

### Rama 1 — Gancho (9)

| id              | Nombre               | Requiere (todos)       | Efecto por nivel                                                                      | Coste | Crec. | Máx | Ola       |
| --------------- | -------------------- | ---------------------- | ------------------------------------------------------------------------------------- | ----: | ----: | --: | --------- |
| `damage`        | Cable reforzado      | —                      | +38 % del daño base                                                                   |    14 |  1,34 |  30 | existente |
| `cooldown`      | Bobina rápida        | `damage`               | ×0,93 al cooldown (suelo 0,3 s)                                                       |    22 |  1,38 |  24 | existente |
| `range`         | Línea larga          | `damage`               | +18 px de alcance                                                                     |    18 |  1,32 |  20 | existente |
| `range_2`       | Cable telescópico    | `range`                | +24 px de alcance y −4 % al tiempo de viaje                                           |   160 |  1,36 |  15 | O1        |
| `cooldown_2` ⛓  | Resorte de precisión | `cooldown` + `range_2` | −3 % extra al cooldown (respeta el suelo)                                             |   800 |  1,50 |  10 | O1        |
| `tension`       | Cable tensado        | `cooldown_2`           | Si el gancho esperó listo ≥ 1 s, el siguiente golpe hace +12 % de daño                |  1100 |  1,55 |   8 | O1        |
| `pierce`        | Punta perforante     | `range_2`              | El golpe atraviesa y daña a +1 objeto alineado                                        |   400 |  2,20 |   3 | O2        |
| `chain` ⛓       | Gancho en cadena     | `pierce` + `crit`      | +8 % de prob. de rebotar a otro objeto cercano con el 50 % del daño                   |   520 |  1,55 |  10 | O2        |
| `double_hook` ⛓ | Doble gancho         | `chain` + `cooldown_2` | Un segundo gancho golpea al 2.º objetivo más cercano (40 % del daño, +10 % por nivel) |  2500 |  2,00 |   5 | O2        |

### Rama 2 — Impacto (20)

| id                    | Nombre              | Requiere                     | Efecto por nivel                                                                              | Coste | Crec. | Máx | Ola       |
| --------------------- | ------------------- | ---------------------------- | --------------------------------------------------------------------------------------------- | ----: | ----: | --: | --------- |
| `area`                | Pulso de impacto    | `cooldown`                   | +14 % de radio y +2,5 pp de daño en área                                                      |    28 |  1,40 |  20 | existente |
| `crit`                | Núcleo brillante    | `area`                       | +3,5 pp de prob. crítica (máx 60 %) y +0,12 al multiplicador                                  |    35 |  1,45 |  15 | existente |
| `crit_power`          | Lente focal         | `crit`                       | +0,15 al multiplicador crítico                                                                |   120 |  1,42 |  20 | O1        |
| `finisher`            | Golpe de gracia     | `area`                       | +12 % de daño contra objetos con < 30 % de vida                                               |   180 |  1,45 |  12 | O1        |
| `overdrive` ⛓         | Sobrecarga          | `crit_power` + `finisher`    | Cada 12 golpes, el siguiente hace +60 % de daño (+10 % por nivel)                             |   650 |  1,60 |   8 | O1        |
| `corrosion` ⛓         | Óxido corrosivo     | `finisher` + `range_2`       | Los golpes aplican corrosión: 8 % del daño del golpe por segundo durante 3 s (+1 % por nivel) |   450 |  1,50 |  10 | O1        |
| `echo`                | Eco                 | `crit_power`                 | 6 % de prob. de que el golpe se repita al 50 %                                                |   700 |  1,60 |  10 | O1        |
| `shockwave` ⛓         | Onda expansiva      | `crit_power` + `magnet_2`    | Los críticos emiten una onda que empuja las piezas hacia la nave y daña al 30 % en radio ×2   |  1200 |  1,60 |   8 | O1        |
| `armor_break`         | Rompe-blindajes     | `finisher`                   | Ignora un 10 % más de la reducción del blindaje                                               |   300 |  1,50 |   6 | O2        |
| `pulse_power`         | Pulso de energía    | `crit_power`                 | Desbloquea el pulso manual; +12 % de daño del pulso por nivel                                 |   900 |  1,65 |  15 | H1.5      |
| `pulse_radius`        | Onda expansiva      | `pulse_power`                | +10 % de radio por nivel                                                                      |  1100 |  1,55 |  12 | H1.5      |
| `pulse_recharge`      | Condensador rápido  | `pulse_power`                | −5 % de recarga por nivel, suelo 4 s                                                          |  1200 |  1,55 |  14 | H1.5      |
| `pulse_charge`        | Doble condensador   | `pulse_recharge` (nivel 5)   | +1 carga acumulable                                                                           |  9000 |  1,00 |   1 | H1.5      |
| `pulse_conductor` ⛓   | Conductor de pulso  | `pulse_power` + `crit_power` | +1 salto de rayo del pulso por nivel                                                          |  2200 |  1,70 |   4 | H1.5      |
| `pulse_pull`          | Vórtice de pulso    | `pulse_radius`               | El pulso atrae fragmentos pequeños                                                            |  3000 |  1,70 |   6 | H1.5      |
| `arc_chance`          | Carga estática      | `chain`                      | +3 pp de probabilidad de arco por nivel                                                       |  1100 |  1,50 |  15 | H1.5      |
| `arc_jumps`           | Salto voltaico      | `chain`                      | +1 salto de arco cada 3 niveles                                                               |  1400 |  1,55 |  12 | H1.5      |
| `arc_power`           | Conductor de cobre  | `arc_chance`                 | +8 % de daño de arco por nivel                                                                |  1300 |  1,55 |  15 | H1.5      |
| `storm_cooldown`      | Tormenta contenida  | `arc_jumps`                  | −0,4 s de recarga de Tormenta por nivel                                                       |  1800 |  1,60 |   8 | H1.5      |
| `conductive_debris` ⛓ | Chatarra conductora | `arc_jumps` + `armor_break`  | Objetivos alcanzados quedan cargados 2 s y atraen arcos                                       |  2800 |  1,70 |   1 | H1.5      |

### Rama 3 — Nave (10)

| id                  | Nombre               | Requiere                   | Efecto por nivel                                                                  | Coste | Crec. | Máx | Ola       |
| ------------------- | -------------------- | -------------------------- | --------------------------------------------------------------------------------- | ----: | ----: | --: | --------- |
| `speed`             | Propulsores          | `damage`                   | +34 px/s a la velocidad máxima de seguimiento (la base es lenta, ver hotfix)      |    26 |  1,38 |  18 | existente |
| `agility`           | Casco ligero         | `speed`                    | +8 % de aceleración y de ganancia de seguimiento                                  |   150 |  1,40 |  10 | O1        |
| `duration`          | Reserva de oxígeno   | `speed`                    | +2 s de duración de la expedición                                                 |    30 |  1,42 |  12 | existente |
| `duration_2` ⛓      | Tanque auxiliar      | `duration` + `agility`     | +3 s de duración                                                                  |   600 |  1,55 |  10 | O1        |
| `afterburn`         | Postcombustión       | `duration_2`               | En los últimos 5 s: +10 % de velocidad y −10 % de cooldown por nivel              |   900 |  1,60 |   5 | O1        |
| `hull_plating`      | Blindaje reforzado   | `agility`                  | +15 puntos de integridad máxima                                                   |    35 |  1,45 |  10 | H1.4      |
| `soft_landing`      | Aterrizaje suave     | `hull_plating`             | +5 % de resistencia al daño por choque (tope global 60 %)                         |    70 |  1,50 |  12 | H1.4      |
| `evasive_thrusters` | Propulsores evasivos | `soft_landing` + `agility` | +0,05 s de invulnerabilidad y +8 % de resistencia al empuje                       |   120 |  1,55 |  10 | H1.4      |
| `abrasive_trail` ⛓  | Estela abrasiva      | `agility` + `area`         | La nave daña (8 % del daño del gancho por segundo) a los objetos a menos de 40 px |   700 |  1,55 |   8 | O1        |
| `radar` ⛓           | Radar de salvamento  | `agility` + `range_2`      | Marca con un aura la chatarra rara y especial y resalta el objetivo del gancho    |   220 |  1,40 |   8 | O2        |

### Rama 4 — Recolección (10)

| id               | Nombre             | Requiere                     | Efecto por nivel                                                                  | Coste | Crec. | Máx | Ola       |
| ---------------- | ------------------ | ---------------------------- | --------------------------------------------------------------------------------- | ----: | ----: | --: | --------- |
| `magnet`         | Imán de rescate    | `damage`                     | +15 px de radio del imán                                                          |    20 |  1,35 |  20 | existente |
| `deep_salvage`   | Desguace profundo  | `magnet`                     | +10 % de piezas extra del mismo tipo hijo al romper trozos o satélites            |    60 |  1,42 |  15 | O1        |
| `magnet_2`       | Campo gravitatorio | `magnet`                     | +10 % de velocidad de atracción de las piezas                                     |   140 |  1,38 |  15 | O1        |
| `compactor`      | Compactador        | `magnet_2`                   | +8 % de valor de los fragmentos recogidos                                         |   210 |  1,42 |  15 | O1        |
| `net`            | Red de captura     | `magnet_2`                   | Las piezas de objetos rotos se atraen solas desde +30 px                          |   260 |  1,42 |  10 | O1        |
| `scavenger`      | Rebusca            | `net`                        | +6 % de prob. de que un objeto roto suelte un fragmento extra                     |   380 |  1,50 |  10 | O1        |
| `pulse_magnet` ⛓ | Pulso imantado     | `net` + `compactor`          | Cada 8 s (−0,4 s por nivel) un pulso atrae todas las piezas de la pantalla        |  1100 |  1,60 |   8 | O1        |
| `golden_hour` ⛓  | Hora dorada        | `compactor` + `duration`     | Durante el último 20 % de la expedición, el valor recogido sube un 10 % por nivel |   900 |  1,50 |  10 | O1        |
| `recycler` ⛓     | Reciclador         | `scavenger` + `pulse_magnet` | +10 % de prob. de que un objeto grande roto suelte una ráfaga de 3 fragmentos     |  1400 |  1,60 |   8 | O1        |
| `treasure` ⛓     | Cazador de tesoros | `scavenger` + `radar`        | +10 % de peso de aparición de chatarra rara o dorada                              |   500 |  1,55 |   8 | O2        |

### Rama 5 — Tasación (10)

| id                | Nombre                  | Requiere                       | Efecto por nivel                                                     | Coste | Crec. | Máx | Ola       |
| ----------------- | ----------------------- | ------------------------------ | -------------------------------------------------------------------- | ----: | ----: | --: | --------- |
| `value`           | Clasificador fino       | `magnet`                       | +18 % de valor de la chatarra (se aplica **una sola vez**, al tasar) |    40 |  1,48 |  20 | existente |
| `roulette`        | Tasador experto         | `value`                        | Inclina la cotización hacia valores altos                            |    48 |  1,50 |  10 | existente |
| `haggle`          | Regateo                 | `value`                        | +4 % de créditos finales                                             |   250 |  1,50 |  20 | O1        |
| `discount`        | Proveedores locales     | `haggle`                       | −2 % al coste de las mejoras (no a sí misma; tope −30 %)             |  1000 |  1,70 |  15 | O1        |
| `appraisal_floor` | Mercado estable         | `roulette`                     | Multiplicador mínimo: nivel 1 → ×1,2; 2 → ×1,5; 3 → ×2               |   900 |  3,00 |   3 | O1        |
| `reroll` ⛓        | Segunda opinión         | `roulette` + `haggle`          | +1 repetición de tasación por día lunar                              |  1200 |  2,50 |   3 | O2        |
| `jackpot` ⛓       | Contactos en el mercado | `appraisal_floor` + `reroll`   | Añade una cotización extrema (×20 / ×35 / ×50)                       |  1500 |  3,50 |   3 | O2        |
| `insurance`       | Seguro de día lunar     | `reroll`                       | El pity timer garantiza el mínimo un día antes por nivel             |  1800 |  2,20 |   4 | O2        |
| `almanac` ⛓       | Almanaque lunar         | `appraisal_floor` + `discount` | Muestra la previsión de las 3 próximas cotizaciones                  |  2000 |  2,50 |   3 | O2        |
| `black_market` ⛓  | Mercado negro           | `haggle` + `treasure`          | La chatarra especial se vende un 25 % más cara por nivel             |  1600 |  1,80 |   6 | O2        |

### Rama 6 — Cazador (6)

Mejoran el combate contra el jefe, que ahora aparece **dentro de la expedición**.

| id                    | Nombre              | Requiere                    | Efecto por nivel                                                             | Coste | Crec. | Máx | Ola |
| --------------------- | ------------------- | --------------------------- | ---------------------------------------------------------------------------- | ----: | ----: | --: | --- |
| `boss_scout` ⛓        | Sonda de jefe       | `range` + `magnet`          | −5 % al umbral de chatarra que invoca al jefe (mínimo −40 %)                 |   300 |  1,50 |   8 | O1  |
| `boss_bait`           | Cebo de eclipse     | `boss_scout`                | +4 s de tiempo extra cuando aparece el jefe                                  |   500 |  1,60 |   5 | O1  |
| `boss_dmg` ⛓          | Armamento de asalto | `boss_scout` + `finisher`   | +8 % de daño al jefe                                                         |   700 |  1,55 |  12 | O1  |
| `boss_bounty` ⛓       | Recompensa de jefe  | `boss_dmg` + `haggle`       | +15 % de créditos al derrotar a un jefe                                      |   900 |  1,50 |   8 | O1  |
| `boss_shield_break` ⛓ | Rompe-escudos       | `boss_dmg` + `crit_power`   | Los críticos hacen +10 % de daño extra al jefe y acortan su núcleo protegido |  1500 |  1,60 |   6 | O2  |
| `trophy` ⛓            | Trofeo              | `boss_bounty` + `boss_bait` | Cada jefe derrotado da +1 % permanente de créditos (tope por nivel)          |  2500 |  2,00 |   5 | O2  |

### Rama 7 — Automatización (7)

| id               | Nombre            | Requiere                       | Efecto por nivel                                           | Coste | Crec. | Máx | Ola |
| ---------------- | ----------------- | ------------------------------ | ---------------------------------------------------------- | ----: | ----: | --: | --- |
| `drone_1` ⛓      | Dron recolector   | `magnet_2` + `compactor`       | Desbloquea un dron que recoge piezas sueltas               |   800 |     — |   1 | O2  |
| `drone_speed`    | Motores de dron   | `drone_1`                      | +8 % de velocidad de los drones                            |   600 |  1,45 |  15 | O2  |
| `drone_range`    | Radio de patrulla | `drone_1`                      | +12 % del radio de acción                                  |   600 |  1,45 |  15 | O2  |
| `drone_2` ⛓      | Flota de drones   | `drone_speed` + `drone_range`  | +1 dron (hasta 4 en total)                                 |  4000 |  3,00 |   3 | O2  |
| `drone_gunner` ⛓ | Dron artillero    | `drone_2` + `overdrive`        | Los drones golpean con +15 % del daño del gancho por nivel |  6000 |  1,70 |  10 | O2  |
| `drone_magnet` ⛓ | Dron imantador    | `drone_range` + `pulse_magnet` | Cada dron lanza su propio pulso imantado cada 10 s         |  5000 |  1,80 |   6 | O2  |
| `offline_cap` ⛓  | Paneles solares   | `drone_1` + `duration_2`       | +1 h de tope de progreso offline y +5 % de rendimiento     |  2500 |  1,80 |   8 | O2  |

### Rama 8 — Taller (5)

| id                   | Nombre                 | Requiere                            | Efecto por nivel                     | Coste | Crec. | Máx | Ola |
| -------------------- | ---------------------- | ----------------------------------- | ------------------------------------ | ----: | ----: | --: | --- |
| `slot_1` ⛓           | Ranura de torreta I    | `finisher` + `duration_2`           | Desbloquea la primera ranura de arma |  3000 |     — |   1 | O2  |
| `slot_2` ⛓           | Ranura de torreta II   | `slot_1` + `drone_1`                | Segunda ranura                       | 12000 |     — |   1 | O2  |
| `slot_3` ⛓           | Ranura de torreta III  | `slot_2` + `boss_bounty`            | Tercera ranura                       | 50000 |     — |   1 | O2  |
| `turret_calibration` | Calibración            | `slot_1`                            | +6 % de daño de todas las torretas   |  1500 |  1,50 |  20 | O2  |
| `turret_overclock` ⛓ | Sobrecarga de torretas | `turret_calibration` + `cooldown_2` | +8 % de cadencia de las torretas     |  3000 |  1,60 |  10 | O2  |

---

## 3. Resumen

- **77 nodos** en 8 ramas: 9 + 20 + 10 + 10 + 10 + 6 + 7 + 5.
- **10 existentes** (ids sin cambios), **41 activos** (incluyen los 10 existentes) y **36 de Ola 2**; 11 nodos de Impacto se añadieron en H1.5.
- **31 nodos convergentes** (⛓), muchos entre ramas distintas (Impacto + Recolección en `shockwave`, Gancho + Impacto en `chain`, Nave + Impacto en `abrasive_trail`, Recolección + Nave en `golden_hour`, Cazador + Tasación en `boss_bounty`, etc.).
- Mecánicas nuevas más allá de subir estadísticas: tensión de cable, corrosión, eco, onda expansiva, estela abrasiva, pulso imantado, hora dorada, reciclador, doble gancho, almanaque, mercado negro, sonda y cebo de jefe, drones imantadores, pulso activo, rayos y tormenta.
- Los **costes de nodos convergentes** son más altos a propósito: dan una decisión real sobre qué camino abrir antes. La simulación de economía debe confirmar que ningún camino es obviamente dominante.

### Fórmulas nuevas para `deriveStats` (Ola 1)

`cooldown × 0,97^cooldown_2`; `hookTravelTime × 0,96^range_2`; `criticalMultiplier += crit_power × 0,15`; daño × `(1 + finisher × 0,12)` si la vida < 30 %; `agility` modifica aceleración y ganancia de seguimiento; `speed` suma 34 px/s por nivel a la velocidad máxima; `roundSeconds += duration_2 × 3`; `afterburn` solo en los últimos 5 s; `pickupSpeed × (1 + magnet_2 × 0,10)`; `fragmentValue × (1 + compactor × 0,08)`; `creditsMultiplier × (1 + haggle × 0,04)`; `upgradeCostMultiplier × max(0,70, 1 − discount × 0,02)`; `bossThresholdMultiplier × max(0,60, 1 − boss_scout × 0,05)`; `bossBonusSeconds = boss_bait × 4`; `bossDamage × (1 + boss_dmg × 0,08)`; `bossCredits × (1 + boss_bounty × 0,15)`.

---

## 4. Interfaz del árbol

1. **Grafo radial con diseño automático:** nada de posiciones escritas a mano. Una función pura `layoutTree(nodes)` (en `src/ui/tree-layout.ts`) asigna a cada rama un sector angular (≈ 45° por rama) y a cada nodo una distancia al centro según su profundidad. El nodo `damage` va en el centro.
2. **Zoom y desplazamiento:** arrastrar para mover, rueda o botones `+`/`−` para ampliar, botón "Centrar". Con 66 nodos el grafo no cabe fijo en pantalla.
3. **Líneas de dependencia:** una línea desde **cada** requisito hacia el nodo. Un nodo convergente muestra un pequeño rombo donde llegan las líneas. Las líneas cumplidas se pintan "vivas"; las pendientes, tenues y **discontinuas** (no depender solo del color, por accesibilidad).
4. **Aparición progresiva:** los nodos nuevos entran con una animación breve al revelarse (se desactiva con "Reducir movimiento").
5. **Panel de detalle:** nombre, nivel, efecto actual → siguiente, coste y **lista de requisitos con marca ✓ o ✗** ("Requiere: Resorte de precisión ✓, Cable telescópico ✗"). Mayús + clic compra el máximo asequible.
6. **Filtros por rama:** botones que atenúan el resto de ramas para localizar una; cada rama con su icono (no solo color).
7. **Teclado:** flechas para moverse entre nodos conectados, `Enter` para comprar, foco visible.
8. **Estados distinguibles sin color:** comprado (relleno + nivel), disponible (borde grueso), revelado bloqueado (candado), máximo (marca).

---

## 5. Implementación por oleadas

- **Activos (41 nodos):** incluyen estadísticas o comportamientos implementados hasta H1.4 (jefe en expedición, seguimiento, Desguace profundo e integridad defensiva). Se implementan por hitos en `AGENTS.md`.
- **Ola 2 (25 nodos):** dependen de sistemas que aún no existen (drones, offline, torretas, chatarra blindada/dorada/rara, tasación ampliada, fases de jefe). Cada nodo se añade **junto con su sistema**, en su hito; hasta entonces **no se muestra** en el árbol (un nodo cuyo efecto no existe no se dibuja ni se puede comprar).
- Cada nodo nuevo añade una **entrada de datos** y, si trae un comportamiento nuevo, **un efecto genérico implementado una sola vez** en la simulación.

## 6. Pruebas obligatorias

- Ids únicos; todos los `requires` y `requiresAny` apuntan a nodos existentes; **sin ciclos**; todo nodo es alcanzable desde `damage`.
- Partida nueva: el único nodo revelado es `damage`; tras comprar `damage` se revelan exactamente `cooldown`, `range`, `magnet` y `speed`.
- Un nodo convergente **no** se desbloquea con un solo requisito comprado, **sí** con todos, y queda **revelado** (no oculto) con uno.
- Una partida antigua con niveles comprados conserva el acceso a esos nodos aunque ahora tengan más requisitos.
- `layoutTree`: ningún par de nodos se solapa (distancia mínima) y la salida es determinista.
- Costes crecientes, máximos válidos y efectos aplicados una sola vez en `deriveStats` (un test por nodo de Ola 1).
- Simulación de economía: tiempo estimado al primer jefe de 15–25 min con estrategias simples de compra, y ninguna rama que domine claramente.
