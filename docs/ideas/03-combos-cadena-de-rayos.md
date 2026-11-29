# 03 · Combos: cadena de rayos (chain lightning)

> **Resumen:** cada golpe puede disparar **arcos eléctricos** que saltan entre objetos cercanos. Una **racha** de golpes seguidos aumenta el número de saltos y el daño. Es el combo clásico del género, visual y escalable con el árbol.

## 1. Decisión del autor

- Combo tipo **"chain lightning"** (el clásico).

## 2. Objetivo y sensaciones

- Premiar el **ritmo y la densidad**: más objetos cerca = más espectáculo.
- Crecimiento visible: de un pequeño chispazo a una **tormenta** que recorre la pantalla.
- Sin romper la economía: el combo da **daño y cadenas**, no créditos directos.

## 3. Diseño detallado

### 3.1 Arco básico

- Al impactar el gancho, hay probabilidad `p_arc` (base **30 %**, sube con la racha) de generar un arco.
- El arco salta al **objeto más cercano** (no repetido) dentro de `arcRange` (**140 px**), con `jumps` saltos (base **1**).
- Daño del arco: `35 %` del daño del golpe, con **caída del 20 %** por cada salto adicional.
- Pueden recibir arcos los objetos pacíficos, los hostiles y el jefe (con daño reducido al 50 % contra jefes).

### 3.2 Racha (combo)

- Cada golpe del gancho, arco o pulso suma **1 punto de racha**. Si pasan **2,0 s** sin sumar, la racha **decae** (−1 cada 0,25 s en vez de caer a cero de golpe).
- **Umbrales** (en datos):
  | Racha | Efecto |
  |---:|---|
  | 5 | +1 salto de arco |
  | 10 | +10 % de daño de arcos y +1 salto |
  | 20 | "**Tormenta**": un rayo golpea a todos los objetos en pantalla (una vez, enfriamiento 6 s) |
  | 40 | +1 salto y arcos más anchos (`arcRange` +40 px) |
- Se muestra un **contador de racha** con barra de decaimiento.

### 3.3 Relación con el árbol existente

- El nodo `chain` ("Gancho en cadena", rebote) **se redefine** como el desbloqueo de los arcos: pasa a llamarse **"Rayo en cadena"**: activa `p_arc` y 1 salto. Mantiene id y requisitos para no romper partidas.
- Nodos nuevos (rama Impacto): `arc_chance` (+3 pp de prob.), `arc_jumps` (+1 salto cada 3 niveles), `arc_power` (+8 % daño), `storm_cooldown` (−0,4 s a la tormenta), `conductive_debris` ⛓ (los objetos golpeados quedan "cargados" 2 s y atraen arcos; requiere `arc_jumps` y `armor_break`).
- El **pulso de energía** (doc 02) genera arcos al tocar objetos (nodo `pulse_conductor`).

## 4. Datos y valores iniciales

```ts
config.lightning = {
  baseChance: 0.3,
  range: 140,
  jumps: 1,
  damageRatio: 0.35,
  falloff: 0.2,
  bossRatio: 0.5,
  comboWindow: 2.0,
  decayStep: 0.25,
  stormCooldown: 6,
  maxArcsPerFrame: 24,
};
```

- `maxArcsPerFrame` protege el rendimiento: si se supera, los arcos extra se resuelven **sin dibujo**.

## 5. Integración con el código existente

- `src/game/systems/damage.ts`: después de aplicar un golpe, llamar a `resolveArcs(state, source, random)` (lógica pura, RNG sembrado).
- Estado: `state.combo = { points, timer }` y lista de arcos activos para el render (`state.arcs`, con vida corta de 0,18 s).
- `deriveStats`: `arcChance`, `arcJumps`, `arcPower`, `arcRange`, `stormCooldown`.
- Eventos: `arc` (con cantidad de saltos), `storm`.

## 6. Interfaz y feedback

- **Dibujo del rayo:** polilínea con 4–6 quiebros aleatorios (jitter ±6 px), trazo doble (núcleo claro + halo del color de acento) y destello breve al impactar.
- **Sonido:** crepitar corto cuyo tono sube con el número de saltos; la tormenta con trueno suave.
- **HUD:** contador "Racha ×12" con barra de decaimiento.
- Los rayos se pueden **atenuar** o desactivar en Ajustes de efectos (doc 18); la lógica no cambia, solo el dibujo.

## 7. Accesibilidad

- No depender del color: el rayo es una línea quebrada gruesa con destello; en daltonismo se usan blanco y el acento de la paleta segura.
- Límite de destellos: sin más de 3 por segundo en conjunto.
- Opción "Mostrar números de racha" siempre disponible.

## 8. Pruebas (RNG sembrado)

- Con 1 salto y objetivos alineados, el arco golpea al más cercano no repetido.
- La caída de daño por salto y la reducción contra jefes son exactas.
- La racha decae por pasos y respeta los umbrales.
- La tormenta golpea una vez a cada objeto en pantalla y respeta su enfriamiento.
- `maxArcsPerFrame` limita el dibujo sin cambiar el daño aplicado.
- Compatibilidad: una partida con `chain` comprado conserva su nivel con la nueva descripción.

## 9. Hitos

1. Arco básico y daño. 2. Racha, decaimiento y umbrales. 3. Dibujo y sonido. 4. Nodos del árbol y rediseño de `chain`. 5. Tormenta y equilibrado.

## 10. Riesgos y decisiones abiertas

- **Rendimiento** con mucha chatarra: usar pools y el límite por fotograma.
- **Desequilibrio** si los arcos hacen demasiado daño en jefes: la reducción al 50 % y los umbrales se ajustan con la simulación de economía.
- Decidir si la racha también se muestra en el resumen de la expedición (propuesto: sí, "racha máxima").
