# 15 · Modo infinito con dificultad creciente

> **Resumen:** un modo de juego aparte, **sin tiempo límite**, donde la dificultad **crece por oleadas** hasta que la nave se destruye. Da rejugabilidad, récords y un uso a largo plazo de las mejoras, con recompensas controladas para no romper la economía.

## 1. Decisión del autor
- **Modo infinito con dificultad creciente.**

## 2. Objetivo y sensaciones
- Un modo para **medir cuánto has mejorado**: "¿hasta qué oleada llego?".
- Tensión creciente y **decisiones de riesgo** (esquivar, usar pulso, aguantar).
- Recompensa **proporcional pero limitada**.

## 3. Diseño detallado

### 3.1 Reglas
- Se desbloquea al **derrotar al jefe del mundo 2**. Se juega en **un mundo elegido**.
- **Una sola expedición continua** sin temporizador: termina con la **avería** (integridad 0). Es obligatorio tener el daño por choque **activado** para este modo; si el jugador lo desactivó, el modo avisa y propone activarlo para esa sesión.
- La partida se divide en **oleadas de 45 s**. Cada oleada:
  - Aumenta la **vida de la chatarra** y la **frecuencia de hostiles**.
  - Muestra el cartel "Oleada N".
- **Jefe cada 5 oleadas** (rotación de los jefes del juego con **más vida** cada vez).
- **Respiro:** al superar una oleada se cura un 10 % de integridad (hasta tope) y se ofrece una **reliquia** cada 3 oleadas (elige 1 de 2).
- **Pausa** permitida; la partida infinita se **guarda** si se abandona desde el menú (continuar una vez).

### 3.2 Curva de dificultad
| Parámetro | Fórmula por oleada `n` |
|---|---|
| Vida de la chatarra | `base × 1,07^n` |
| Frecuencia de hostiles | `+4 %` por oleada (máx ×3) |
| Velocidad de hostiles | `+1,5 %` por oleada (máx ×1,6) |
| Daño de hostiles | `+2 %` por oleada (máx ×1,8) |
| Jefes | Oleadas 5, 10, 15…; vida del jefe `×1,25` cada aparición |
- La **vida del casco** y las mejoras del jugador crecen por árbol y taller; el modo está pensado para que **cada oleada sea claramente más difícil** que la anterior.

### 3.3 Recompensas y límites
- Al terminar: **créditos** = `botín recogido × 0,5` y **núcleos de prestigio** (doc 08) = `floor(oleadasSuperadas / 5)` con tope de 6 por partida.
- **Tope de créditos** por partida: `3 × botín medio de una expedición normal del mundo` (evita explotar el modo).
- **Récords** por mundo: oleada máxima, tiempo, racha; se guardan en local.
- **Logros** específicos (oleada 10, 25, 50).

### 3.4 Modificadores opcionales
Antes de empezar se pueden activar **modificadores** (desactivados por defecto) que **suben las recompensas**:
- **Sin pulso** (+15 % créditos), **hostiles rápidos** (+15 %), **sin reliquias** (+10 %). Nada de bonus enormes.

## 4. Datos y valores iniciales
```ts
config.endless = {
  waveSeconds: 45, hpGrowth: 1.07, hostileFreqGrowth: 0.04, hostileSpeedGrowth: 0.015,
  hostileDamageGrowth: 0.02, bossEvery: 5, bossHpGrowth: 1.25,
  healPerWave: 0.10, relicEvery: 3, creditRatio: 0.5, creditCapMult: 3, coreCap: 6,
};
// save.endless = { bestWave: Record<mapId, number>, active?: { mapId, wave, hull, relics, seed } }
```

## 5. Integración con el código existente
- `Simulation.start({ mode: 'endless', mapId, modifiers })` con un `WaveDirector` (lógica pura) que ajusta tablas de aparición y estadísticas del mundo según `n`.
- Reutiliza **jefes**, **hostiles**, **reliquias** y **drones** sin cambios.
- Pantalla propia de **resultado**: oleada alcanzada, racha, botín, créditos y núcleos.
- La **semilla** de la partida se guarda para reanudar con el mismo estado de RNG.

## 6. Interfaz y feedback
- HUD: "Oleada N", temporizador de la oleada, integridad, racha y reliquias.
- Cartel de oleada con música que **intensifica capas** según la oleada (doc 17).
- Pantalla final con comparación contra el récord personal.

## 7. Accesibilidad
- Sin presión de reloj global; opciones de **pausa** frecuentes y de **daño reducido** (que cambia el título del modo a "Infinito relajado" y **no cuenta para récords** de la tabla principal).
- Cartel de oleada con texto y sonido.

## 8. Pruebas (RNG sembrado)
- Fórmulas de crecimiento por oleada y topes.
- Jefe cada 5 oleadas con vida creciente.
- Tope de créditos y de núcleos.
- Reanudar una partida guardada reproduce el estado exacto.
- Récords se actualizan solo al mejorar.

## 9. Hitos
1. `WaveDirector` y oleadas sin jefe. 2. Jefe cada 5 oleadas. 3. Recompensas y límites. 4. Récords, guardado/reanudación y pantalla final. 5. Modificadores y equilibrado.

## 10. Riesgos y decisiones abiertas
- **Explotación económica:** topes y simulación.
- **Dificultad extrema** en oleadas altas: los topes de hostiles evitan imposibles; se prueban con un bot básico.
